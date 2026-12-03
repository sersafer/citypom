"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  Building,
  GridState,
  PendingDraft,
  Position,
  TimeOfDay,
} from "@/lib/types";
import { isRuinType } from "@/lib/buildings";
import { cellKey, evaluateSynergiesAt, hasRoadConnection } from "@/lib/gameLogic";
import { LIGHTING_MOODS, MATERIALS } from "./palette";
import {
  createBuildingMesh,
  createConstructionSiteMesh,
  createGhostMesh,
  syncWindowEmissive,
} from "./buildingMeshes";

export interface IslandDioramaHandle {
  capturePostcard: () => string | null;
  resetCamera: () => void;
}

interface Props {
  grid: GridState;
  timeOfDay: TimeOfDay;
  pendingDraft: PendingDraft | null;
  constructionSite: Position | null;
  constructionProgress: number; // 0..1 while timer running
  isTimerRunning: boolean;
  selectedPlot: Position | null;
  onTileClick: (pos: Position) => void;
  onTileHover: (pos: Position | null) => void;
}

const TILE_PITCH = 1.12;
const TILE_W = 1.02;

function tileWorldPos(row: number, col: number, size: number): [number, number] {
  const half = (size - 1) / 2;
  return [(col - half) * TILE_PITCH, (row - half) * TILE_PITCH];
}

interface DustPuff {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
}

interface DropAnim {
  group: THREE.Group;
  age: number;
  duration: number;
}

export const IslandDiorama = forwardRef<IslandDioramaHandle, Props>(function IslandDiorama(
  {
    grid,
    timeOfDay,
    pendingDraft,
    constructionSite,
    constructionProgress,
    isTimerRunning,
    selectedPlot,
    onTileClick,
    onTileHover,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Latest props in refs so event listeners & animation loop stay fresh without recreating WebGL context
  const propsRef = useRef({
    grid,
    timeOfDay,
    pendingDraft,
    constructionSite,
    constructionProgress,
    isTimerRunning,
    selectedPlot,
    onTileClick,
    onTileHover,
  });
  propsRef.current = {
    grid,
    timeOfDay,
    pendingDraft,
    constructionSite,
    constructionProgress,
    isTimerRunning,
    selectedPlot,
    onTileClick,
    onTileHover,
  };

  // Three.js scene objects stored in refs
  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    islandRoot: THREE.Group;
    terrainGroup: THREE.Group;
    tilesGroup: THREE.Group;
    roadsGroup: THREE.Group;
    buildingsGroup: THREE.Group;
    overlayGroup: THREE.Group;
    cloudsGroup: THREE.Group;
    starsPoints: THREE.Points;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    tileMeshes: Map<string, THREE.Mesh>;
    buildingMeshes: Map<string, { id: string; group: THREE.Group }>;
    hoveredKey: string | null;
    ghostGroup: THREE.Group | null;
    ghostRing: THREE.Mesh | null;
    constructionGroup: THREE.Group | null;
    lastConstructionBucket: number;
    selectionRing: THREE.Mesh;
    dustPuffs: DustPuff[];
    dropAnims: DropAnim[];
    dustGroup: THREE.Group;
    builtSize: number;
  } | null>(null);

  const spawnDustBurst = (x: number, z: number, color = 0xf4ece1) => {
    const eng = engineRef.current;
    if (!eng) return;
    const mat = new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      roughness: 1,
    });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.6 + Math.random() * 0.7;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.065 + Math.random() * 0.04, 0),
        mat.clone()
      );
      mesh.position.set(x + Math.cos(angle) * 0.25, 0.12, z + Math.sin(angle) * 0.25);
      eng.dustGroup.add(mesh);
      eng.dustPuffs.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * speed,
          0.9 + Math.random() * 0.6,
          Math.sin(angle) * speed
        ),
        age: 0,
        maxAge: 0.55 + Math.random() * 0.25,
      });
    }
  };

  // Expose imperative actions for Postcard Studio & Reset Camera button
  useImperativeHandle(ref, () => ({
    capturePostcard: () => {
      const eng = engineRef.current;
      if (!eng) return null;
      // Render one crisp frame right before capture
      eng.renderer.render(eng.scene, eng.camera);
      return eng.renderer.domElement.toDataURL("image/png");
    },
    resetCamera: () => {
      const eng = engineRef.current;
      if (!eng) return;
      const s = propsRef.current.grid.size;
      const dist = s === 3 ? 8.4 : s === 5 ? 12.2 : 15.6;
      eng.camera.position.set(dist * 0.76, dist * 0.62, dist * 0.76);
      eng.controls.target.set(0, -0.5, 0);
      eng.controls.update();
    },
  }));

  // ─── Initialize Three.js WebGL Engine once ──────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true, // Enables instant 3D Postcard capture!
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 140);
    const initSize = propsRef.current.grid.size;
    const initDist = initSize === 3 ? 8.4 : initSize === 5 ? 12.2 : 15.6;
    camera.position.set(initDist * 0.76, initDist * 0.62, initDist * 0.76);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, -0.5, 0);
    controls.minDistance = 4.8;
    controls.maxDistance = 21;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.8;

    // Lights
    const mood = LIGHTING_MOODS[propsRef.current.timeOfDay];
    const hemiLight = new THREE.HemisphereLight(mood.hemiSky, mood.hemiGround, mood.hemiIntensity);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(mood.sunColor, mood.sunIntensity);
    sunLight.position.set(...mood.sunPos);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 42;
    const shadowBound = 7.5;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(mood.fillColor, mood.fillIntensity);
    fillLight.position.set(-10, 6, -8);
    scene.add(fillLight);

    // Hierarchy
    const islandRoot = new THREE.Group();
    scene.add(islandRoot);

    const terrainGroup = new THREE.Group();
    const tilesGroup = new THREE.Group();
    const roadsGroup = new THREE.Group();
    const buildingsGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const dustGroup = new THREE.Group();
    islandRoot.add(terrainGroup, tilesGroup, roadsGroup, buildingsGroup, overlayGroup, dustGroup);

    // Selection highlight ring
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.5, 4),
      new THREE.MeshBasicMaterial({
        color: 0xffdf8c,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.rotation.z = Math.PI / 4;
    selectionRing.visible = false;
    overlayGroup.add(selectionRing);

    // Drifting low-poly clouds around the floating island
    const cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: mood.cloudColor,
      transparent: true,
      opacity: mood.cloudOpacity,
      roughness: 1,
      flatShading: true,
    });
    for (let i = 0; i < 8; i++) {
      const cloud = new THREE.Group();
      const angle = (i / 8) * Math.PI * 2;
      const radius = 6.2 + (i % 3) * 2.1;
      const y = -1.6 + (i % 4) * 1.35;
      cloud.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      cloud.userData.orbitRadius = radius;
      cloud.userData.orbitAngle = angle;
      cloud.userData.orbitSpeed = 0.015 + (i % 3) * 0.006;
      cloud.userData.baseY = y;

      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.45 + (p === 1 ? 0.22 : 0), 0),
          cloudMat
        );
        puff.position.set((p - 1) * 0.48, p === 1 ? 0.14 : 0, (p % 2) * 0.15);
        puff.scale.set(1.2, 0.68, 0.9);
        cloud.add(puff);
      }
      cloudsGroup.add(cloud);
    }
    scene.add(cloudsGroup);

    // Starfield across full background sphere (visible from elevated camera angle in Night mode!)
    const starCount = 340;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 24 + Math.random() * 14;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starsPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xfff3d4,
        size: 0.28,
        sizeAttenuation: true,
        transparent: true,
        opacity: mood.showStars ? 0.92 : 0,
      })
    );
    scene.add(starsPoints);

    engineRef.current = {
      renderer,
      scene,
      camera,
      controls,
      islandRoot,
      terrainGroup,
      tilesGroup,
      roadsGroup,
      buildingsGroup,
      overlayGroup,
      cloudsGroup,
      starsPoints,
      sunLight,
      hemiLight,
      fillLight,
      tileMeshes: new Map(),
      buildingMeshes: new Map(),
      hoveredKey: null,
      ghostGroup: null,
      ghostRing: null,
      constructionGroup: null,
      lastConstructionBucket: -1,
      selectionRing,
      dustPuffs: [],
      dropAnims: [],
      dustGroup,
      builtSize: 0,
    };

    // ─── Raycasting & Pointer Interactions ───────────────────────────────────
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const pickTile = (clientX: number, clientY: number): Position | null => {
      const eng = engineRef.current;
      if (!eng) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects(Array.from(eng.tileMeshes.values()), false);
      if (hits.length === 0) return null;
      const { row, col } = hits[0].object.userData as { row: number; col: number };
      return { row, col };
    };

    const updateGhostForHover = (pos: Position | null) => {
      const eng = engineRef.current;
      if (!eng) return;

      // Clear previous ghost
      if (eng.ghostGroup) {
        eng.overlayGroup.remove(eng.ghostGroup);
        eng.ghostGroup = null;
      }
      if (eng.ghostRing) {
        eng.overlayGroup.remove(eng.ghostRing);
        eng.ghostRing = null;
      }

      const { pendingDraft: draft, grid: g } = propsRef.current;
      if (!pos || !draft) return;

      const key = cellKey(pos.row, pos.col);
      const existing = g.cells[key];
      const placingRuin = isRuinType(draft.selectedType);
      const isRestore = Boolean(existing && isRuinType(existing.type) && !placingRuin);
      if (existing && !isRestore) return;

      const synergies = evaluateSynergiesAt(g, pos, draft.selectedType, isRestore);
      const hasSynergy = synergies.length > 0;
      const [wx, wz] = tileWorldPos(pos.row, pos.col, g.size);

      const ghost = createGhostMesh(draft.selectedType, hasSynergy);
      ghost.position.set(wx, 0.04, wz);
      eng.overlayGroup.add(ghost);
      eng.ghostGroup = ghost;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.53, 4),
        new THREE.MeshBasicMaterial({
          color: hasSynergy ? 0x67e8a8 : 0xffdf8c,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.9,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = Math.PI / 4;
      ring.position.set(wx, 0.055, wz);
      eng.overlayGroup.add(ring);
      eng.ghostRing = ring;
    };

    const onPointerMove = (e: PointerEvent) => {
      const eng = engineRef.current;
      if (!eng) return;
      const hit = pickTile(e.clientX, e.clientY);
      const nextKey = hit ? cellKey(hit.row, hit.col) : null;

      if (nextKey !== eng.hoveredKey) {
        eng.hoveredKey = nextKey;
        renderer.domElement.style.cursor = hit ? "pointer" : "grab";
        propsRef.current.onTileHover(hit);
        updateGhostForHover(hit);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Was an orbit drag, not a click
      const hit = pickTile(e.clientX, e.clientY);
      if (hit) {
        propsRef.current.onTileClick(hit);
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    // Resize observer
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // ─── Animation Loop ──────────────────────────────────────────────────────
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const eng = engineRef.current;
      if (!eng) return;

      controls.update();

      // Gentle floating island buoyancy
      islandRoot.position.y = Math.sin(elapsed * 0.7) * 0.055;

      // Drift clouds slowly around the sky
      for (const child of cloudsGroup.children) {
        const r = child.userData.orbitRadius as number;
        const speed = child.userData.orbitSpeed as number;
        const nextAngle = (child.userData.orbitAngle as number) + speed * dt;
        child.userData.orbitAngle = nextAngle;
        child.position.x = Math.cos(nextAngle) * r;
        child.position.z = Math.sin(nextAngle) * r;
        child.position.y = (child.userData.baseY as number) + Math.sin(elapsed * 0.5 + r) * 0.08;
      }

      // Animate building subparts (windmill sails, fountain jets, chimney smoke, beacons, swaying trees)
      eng.buildingsGroup.traverse((obj) => {
        const anim = obj.userData.animType as string | undefined;
        if (!anim) return;
        if (anim === "windmill") {
          obj.rotation.z -= dt * 1.1;
        } else if (anim === "water") {
          obj.scale.y = 0.88 + Math.sin(elapsed * 7) * 0.16;
        } else if (anim === "sway") {
          const phase = (obj.userData.phase as number) || 0;
          obj.rotation.z = Math.sin(elapsed * 1.6 + phase) * 0.03;
        } else if (anim === "smoke") {
          for (const puff of obj.children) {
            const idx = (puff.userData.smokeIndex as number) || 0;
            const cycle = (elapsed * 0.55 + idx * 0.33) % 1;
            puff.position.y = cycle * 0.34;
            puff.position.x = Math.sin(elapsed * 1.4 + idx) * 0.035;
            const s = 0.5 + cycle * 0.9;
            puff.scale.setScalar(s);
            if (puff instanceof THREE.Mesh && puff.material instanceof THREE.MeshStandardMaterial) {
              puff.material.opacity = (1 - cycle) * 0.52;
            }
          }
        } else if (anim === "beacon") {
          obj.scale.setScalar(0.92 + Math.sin(elapsed * 3.2) * 0.16);
        }
      });

      // Animate construction crane gently
      if (eng.constructionGroup) {
        eng.constructionGroup.traverse((obj) => {
          if (obj.userData.animType === "crane") {
            obj.rotation.y = Math.sin(elapsed * 0.55) * 0.45;
          }
        });
      }

      // Ghost bobbing
      if (eng.ghostGroup) {
        eng.ghostGroup.position.y = 0.08 + Math.sin(elapsed * 4.5) * 0.03;
      }

      // Hover elevation feedback on tiles
      eng.tileMeshes.forEach((tile, key) => {
        const isHovered = eng.hoveredKey === key;
        const targetY = isHovered ? 0.03 : 0;
        tile.position.y += (targetY - tile.position.y) * Math.min(1, dt * 14);

        const bEntry = eng.buildingMeshes.get(key);
        if (bEntry && !eng.dropAnims.some((d) => d.group === bEntry.group)) {
          const bTargetY = isHovered ? 0.05 : 0.02;
          bEntry.group.position.y += (bTargetY - bEntry.group.position.y) * Math.min(1, dt * 14);
        }
      });

      // Spring drop-in animations for newly placed buildings
      for (let i = eng.dropAnims.length - 1; i >= 0; i--) {
        const anim = eng.dropAnims[i];
        anim.age += dt;
        const t = Math.min(1, anim.age / anim.duration);
        // Overshoot elastic ease-out
        const bounce =
          t < 0.6
            ? 1 - Math.pow(1 - t / 0.6, 3)
            : 1 + Math.sin(((t - 0.6) / 0.4) * Math.PI) * 0.12;
        anim.group.scale.set(
          1 + (1 - bounce) * 0.18,
          Math.max(0.05, bounce),
          1 + (1 - bounce) * 0.18
        );
        anim.group.position.y = 0.02 + Math.max(0, (1 - t * 1.45) * 1.1);
        if (t >= 1) {
          anim.group.scale.set(1, 1, 1);
          anim.group.position.y = 0.02;
          eng.dropAnims.splice(i, 1);
        }
      }

      // Dust puffs physics
      for (let i = eng.dustPuffs.length - 1; i >= 0; i--) {
        const puff = eng.dustPuffs[i];
        puff.age += dt;
        const t = puff.age / puff.maxAge;
        puff.mesh.position.addScaledVector(puff.vel, dt);
        puff.vel.multiplyScalar(0.94);
        puff.mesh.scale.setScalar(1 + t * 0.6);
        if (puff.mesh.material instanceof THREE.MeshStandardMaterial) {
          puff.mesh.material.opacity = (1 - t) * 0.72;
        }
        if (t >= 1) {
          eng.dustGroup.remove(puff.mesh);
          eng.dustPuffs.splice(i, 1);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  // ─── Rebuild Island Terrain whenever grid.size changes ─────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const size = grid.size;
    if (eng.builtSize === size) return;
    eng.builtSize = size;

    // Clear old terrain & tiles
    eng.terrainGroup.clear();
    eng.tilesGroup.clear();
    eng.tileMeshes.clear();

    const span = size * TILE_PITCH + 0.55;

    // 1. Lush grassy upper meadow rim
    const topRim = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.24, span),
      new THREE.MeshStandardMaterial({
        color: MATERIALS.grassEdge,
        roughness: 0.9,
        flatShading: true,
      })
    );
    topRim.position.y = -0.14;
    topRim.receiveShadow = true;
    topRim.castShadow = true;
    eng.terrainGroup.add(topRim);

    // 2. Sculpted multi-layered floating cliff underside (Monument Valley / Sky Island)
    const soilLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(span * 0.705, span * 0.6, 0.48, 4),
      new THREE.MeshStandardMaterial({
        color: MATERIALS.soilRim,
        roughness: 0.92,
        flatShading: true,
      })
    );
    soilLayer.rotation.y = Math.PI / 4;
    soilLayer.position.y = -0.42;
    soilLayer.castShadow = true;
    eng.terrainGroup.add(soilLayer);

    const cliffUpper = new THREE.Mesh(
      new THREE.CylinderGeometry(span * 0.6, span * 0.36, 1.05, 4),
      new THREE.MeshStandardMaterial({
        color: MATERIALS.cliffWarm,
        roughness: 0.94,
        flatShading: true,
      })
    );
    cliffUpper.rotation.y = Math.PI / 4;
    cliffUpper.position.y = -1.14;
    cliffUpper.castShadow = true;
    eng.terrainGroup.add(cliffUpper);

    const cliffTip = new THREE.Mesh(
      new THREE.ConeGeometry(span * 0.34, 1.15, 4),
      new THREE.MeshStandardMaterial({
        color: MATERIALS.cliffDeep,
        roughness: 0.95,
        flatShading: true,
      })
    );
    cliffTip.rotation.x = Math.PI;
    cliffTip.rotation.y = Math.PI / 4;
    cliffTip.position.y = -2.18;
    eng.terrainGroup.add(cliffTip);

    // Floating mini-rocks beneath the island
    const rockMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.cliffWarm,
      roughness: 0.92,
      flatShading: true,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.08, 0),
        rockMat
      );
      rock.position.set(
        Math.cos(a) * (span * 0.42),
        -1.5 - (i % 3) * 0.4,
        Math.sin(a) * (span * 0.42)
      );
      eng.terrainGroup.add(rock);
    }

    // 3. Individual interactive plot tiles
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const [wx, wz] = tileWorldPos(row, col, size);
        const checker = (row + col) % 2 === 0;
        const tileMat = new THREE.MeshStandardMaterial({
          color: checker ? MATERIALS.grassTop : MATERIALS.grassAlt,
          roughness: 0.9,
          flatShading: true,
        });
        const tile = new THREE.Mesh(new THREE.BoxGeometry(TILE_W, 0.08, TILE_W), tileMat);
        tile.position.set(wx, 0, wz);
        tile.receiveShadow = true;
        tile.userData = { row, col };
        eng.tilesGroup.add(tile);
        eng.tileMeshes.set(cellKey(row, col), tile);
      }
    }

    // Smoothly pull camera out to frame the new island size & floating cliffs above the HUD
    const dist = size === 3 ? 8.4 : size === 5 ? 12.2 : 15.6;
    eng.camera.position.set(dist * 0.76, dist * 0.62, dist * 0.76);
    eng.controls.target.set(0, -0.5, 0);
    eng.controls.update();
  }, [grid.size]);

  // ─── Sync Buildings & Contextual Roads whenever grid changes ───────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const mood = LIGHTING_MOODS[timeOfDay];
    const desiredKeys = new Set(Object.keys(grid.cells));

    // Remove demolished or replaced buildings
    for (const [key, entry] of eng.buildingMeshes.entries()) {
      const current: Building | undefined = grid.cells[key];
      if (!current || current.id !== entry.id) {
        eng.buildingsGroup.remove(entry.group);
        eng.buildingMeshes.delete(key);
      }
    }

    // Add new buildings (with spring drop-in & dust puff!)
    for (const key of desiredKeys) {
      const b = grid.cells[key];
      if (eng.buildingMeshes.has(key)) continue;

      const mesh = createBuildingMesh(b.type, b.variant);
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);
      mesh.position.set(wx, 0.02, wz);
      syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
      eng.buildingsGroup.add(mesh);
      eng.buildingMeshes.set(key, { id: b.id, group: mesh });

      // Trigger cozy spring drop animation if placed recently (within last 2 seconds)
      if (Date.now() - b.placedAt < 2500) {
        eng.dropAnims.push({ group: mesh, age: 0, duration: 0.48 });
        spawnDustBurst(wx, wz, isRuinType(b.type) ? 0xb7aca0 : 0xf6eedf);
      }
    }

    // Rebuild contextual cobblestone pathways connecting adjacent non-ruin buildings!
    eng.roadsGroup.clear();
    const roadMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.cobble,
      roughness: 0.92,
      flatShading: true,
    });
    const borderMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.cobbleBorder,
      roughness: 0.95,
      flatShading: true,
    });

    for (const b of Object.values(grid.cells)) {
      if (isRuinType(b.type)) continue;
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);

      // Connect East (col + 1)
      if (hasRoadConnection(grid, b.position, { row: 0, col: 1 })) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.24), roadMat);
        bridge.position.set(wx + TILE_PITCH / 2, 0.036, wz);
        bridge.receiveShadow = true;
        eng.roadsGroup.add(bridge);

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.3), borderMat);
        curb.position.set(wx + TILE_PITCH / 2, 0.026, wz);
        eng.roadsGroup.add(curb);
      }

      // Connect South (row + 1)
      if (hasRoadConnection(grid, b.position, { row: 1, col: 0 })) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.32), roadMat);
        bridge.position.set(wx, 0.036, wz + TILE_PITCH / 2);
        bridge.receiveShadow = true;
        eng.roadsGroup.add(bridge);

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.32), borderMat);
        curb.position.set(wx, 0.026, wz + TILE_PITCH / 2);
        eng.roadsGroup.add(curb);
      }
    }

    // Clear ghost after placement if draft cleared
    if (!pendingDraft) {
      if (eng.ghostGroup) {
        eng.overlayGroup.remove(eng.ghostGroup);
        eng.ghostGroup = null;
      }
      if (eng.ghostRing) {
        eng.overlayGroup.remove(eng.ghostRing);
        eng.ghostRing = null;
      }
    }
  }, [grid, pendingDraft, timeOfDay]);

  // ─── Sync Live Construction Site during active focus session ───────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const bucket = Math.floor(constructionProgress * 12); // Smooth 12-stage growth without over-rebuilding
    const shouldShow =
      isTimerRunning &&
      constructionSite !== null &&
      !grid.cells[cellKey(constructionSite.row, constructionSite.col)];

    if (!shouldShow) {
      if (eng.constructionGroup) {
        eng.overlayGroup.remove(eng.constructionGroup);
        eng.constructionGroup = null;
        eng.lastConstructionBucket = -1;
      }
      return;
    }

    if (eng.constructionGroup && eng.lastConstructionBucket === bucket) {
      const [wx, wz] = tileWorldPos(constructionSite.row, constructionSite.col, grid.size);
      eng.constructionGroup.position.set(wx, 0.02, wz);
      return;
    }

    if (eng.constructionGroup) {
      eng.overlayGroup.remove(eng.constructionGroup);
    }

    const mesh = createConstructionSiteMesh(constructionProgress);
    const [wx, wz] = tileWorldPos(constructionSite.row, constructionSite.col, grid.size);
    mesh.position.set(wx, 0.02, wz);
    const mood = LIGHTING_MOODS[timeOfDay];
    syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
    eng.overlayGroup.add(mesh);
    eng.constructionGroup = mesh;
    eng.lastConstructionBucket = bucket;
  }, [constructionSite, constructionProgress, isTimerRunning, grid, timeOfDay]);

  // ─── Sync Selected Plot Ring ───────────────────────────────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const plot = selectedPlot ?? (!isTimerRunning && !pendingDraft ? constructionSite : null);
    if (!plot) {
      eng.selectionRing.visible = false;
      return;
    }
    const [wx, wz] = tileWorldPos(plot.row, plot.col, grid.size);
    eng.selectionRing.position.set(wx, 0.055, wz);
    eng.selectionRing.visible = true;
  }, [selectedPlot, constructionSite, isTimerRunning, pendingDraft, grid.size]);

  // ─── Sync Time-of-Day Lighting & Window Glow ───────────────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const mood = LIGHTING_MOODS[timeOfDay];

    eng.sunLight.color.setHex(mood.sunColor);
    eng.sunLight.intensity = mood.sunIntensity;
    eng.sunLight.position.set(...mood.sunPos);

    eng.hemiLight.color.setHex(mood.hemiSky);
    eng.hemiLight.groundColor.setHex(mood.hemiGround);
    eng.hemiLight.intensity = mood.hemiIntensity;

    eng.fillLight.color.setHex(mood.fillColor);
    eng.fillLight.intensity = mood.fillIntensity;

    eng.cloudsGroup.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.color.setHex(mood.cloudColor);
        child.material.opacity = mood.cloudOpacity;
      }
    });

    if (eng.starsPoints.material instanceof THREE.PointsMaterial) {
      eng.starsPoints.material.opacity = mood.showStars ? 0.88 : 0;
    }

    syncWindowEmissive(
      eng.buildingsGroup,
      mood.windowEmissiveIntensity,
      mood.lanternEmissiveIntensity
    );
    if (eng.constructionGroup) {
      syncWindowEmissive(
        eng.constructionGroup,
        mood.windowEmissiveIntensity,
        mood.lanternEmissiveIntensity
      );
    }
  }, [timeOfDay]);

  // ─── Re-sync ghost when player switches chosen blueprint in draft tray ─────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !eng.hoveredKey || !pendingDraft) return;
    const [r, c] = eng.hoveredKey.split(",").map(Number);
    const pos = { row: r, col: c };
    const existing = grid.cells[eng.hoveredKey];
    const placingRuin = isRuinType(pendingDraft.selectedType);
    const isRestore = Boolean(existing && isRuinType(existing.type) && !placingRuin);
    if (existing && !isRestore) return;

    if (eng.ghostGroup) eng.overlayGroup.remove(eng.ghostGroup);
    const synergies = evaluateSynergiesAt(grid, pos, pendingDraft.selectedType, isRestore);
    const ghost = createGhostMesh(pendingDraft.selectedType, synergies.length > 0);
    const [wx, wz] = tileWorldPos(pos.row, pos.col, grid.size);
    ghost.position.set(wx, 0.08, wz);
    eng.overlayGroup.add(ghost);
    eng.ghostGroup = ghost;
  }, [pendingDraft?.selectedType, pendingDraft, grid]);

  const mood = LIGHTING_MOODS[timeOfDay];

  return (
    <div
      ref={containerRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100dvh",
        background: `linear-gradient(180deg, ${mood.skyTop} 0%, ${mood.skyBottom} 100%)`,
        transition: "background 0.9s ease",
        touchAction: "none",
      }}
      aria-label="Interactive 3D floating city diorama"
    />
  );
});
