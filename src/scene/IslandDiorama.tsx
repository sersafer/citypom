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
  CameraLens,
  GridState,
  PendingDraft,
  Position,
  TimeOfDay,
} from "@/lib/types";
import { isRuinType } from "@/lib/buildings";
import { cellKey, evaluateSynergiesAt, hasRoadConnection } from "@/lib/gameLogic";
import { LIGHTING_MOODS, MATERIALS } from "./palette";
import { getProceduralTextures } from "./textures";
import {
  addBlossomTree,
  addLampPost,
  addPineTree,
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
  cameraLens: CameraLens;
  pendingDraft: PendingDraft | null;
  constructionSite: Position | null;
  constructionProgress: number;
  isTimerRunning: boolean;
  selectedPlot: Position | null;
  onTileClick: (pos: Position) => void;
  onTileHover: (pos: Position | null) => void;
}

const TILE_PITCH = 1.06;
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

function getCameraFraming(size: number) {
  return {
    dist: size === 3 ? 8.2 : size === 5 ? 12.0 : 15.6,
    orthoHalf: size === 3 ? 3.65 : size === 5 ? 5.4 : 7.0,
    targetY: -0.45,
  };
}

export const IslandDiorama = forwardRef<IslandDioramaHandle, Props>(function IslandDiorama(
  {
    grid,
    timeOfDay,
    cameraLens,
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

  const propsRef = useRef({
    grid,
    timeOfDay,
    cameraLens,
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
    cameraLens,
    pendingDraft,
    constructionSite,
    constructionProgress,
    isTimerRunning,
    selectedPlot,
    onTileClick,
    onTileHover,
  };

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    perspCam: THREE.PerspectiveCamera;
    orthoCam: THREE.OrthographicCamera;
    activeCam: THREE.Camera;
    controls: OrbitControls;
    islandRoot: THREE.Group;
    terrainGroup: THREE.Group;
    tilesGroup: THREE.Group;
    roadsGroup: THREE.Group;
    buildingsGroup: THREE.Group;
    overlayGroup: THREE.Group;
    cloudsGroup: THREE.Group;
    birdsGroup: THREE.Group;
    firefliesGroup: THREE.Group;
    waterfallMistGroup: THREE.Group;
    starsPoints: THREE.Points;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    nightGlowLight: THREE.PointLight;
    tileMeshes: Map<string, THREE.Mesh>;
    buildingMeshes: Map<string, { id: string; group: THREE.Group }>;
    hoveredKey: string | null;
    ghostGroup: THREE.Group | null;
    ghostRing: THREE.LineLoop | null;
    constructionGroup: THREE.Group | null;
    lastConstructionBucket: number;
    selectionRing: THREE.LineLoop;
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
      opacity: 0.78,
      roughness: 1,
    });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.55 + Math.random() * 0.65;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.058 + Math.random() * 0.036, 0),
        mat.clone()
      );
      mesh.position.set(x + Math.cos(angle) * 0.24, 0.1, z + Math.sin(angle) * 0.24);
      eng.dustGroup.add(mesh);
      eng.dustPuffs.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * speed,
          0.85 + Math.random() * 0.55,
          Math.sin(angle) * speed
        ),
        age: 0,
        maxAge: 0.55 + Math.random() * 0.25,
      });
    }
  };

  /** Sharp architectural corner square selection outline (0px AI slop!) */
  const createSharpSquareOutline = (half: number, color: number): THREE.LineLoop => {
    const pts = [
      new THREE.Vector3(-half, 0, -half),
      new THREE.Vector3(half, 0, -half),
      new THREE.Vector3(half, 0, half),
      new THREE.Vector3(-half, 0, half),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.LineLoop(
      geo,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 })
    );
  };

  useImperativeHandle(ref, () => ({
    capturePostcard: () => {
      const eng = engineRef.current;
      if (!eng) return null;
      eng.renderer.render(eng.scene, eng.activeCam);
      return eng.renderer.domElement.toDataURL("image/png");
    },
    resetCamera: () => {
      const eng = engineRef.current;
      if (!eng) return;
      const { dist, orthoHalf, targetY } = getCameraFraming(propsRef.current.grid.size);
      const pos = new THREE.Vector3(dist * 0.78, dist * 0.62, dist * 0.78);
      eng.perspCam.position.copy(pos);
      eng.orthoCam.position.copy(pos);
      eng.orthoCam.zoom = 1;
      const aspect = eng.renderer.domElement.clientWidth / (eng.renderer.domElement.clientHeight || 1);
      eng.orthoCam.left = -orthoHalf * aspect;
      eng.orthoCam.right = orthoHalf * aspect;
      eng.orthoCam.top = orthoHalf;
      eng.orthoCam.bottom = -orthoHalf;
      eng.orthoCam.updateProjectionMatrix();
      eng.controls.target.set(0, targetY, 0);
      eng.controls.update();
    },
  }));

  // ─── Initialize Three.js WebGL Engine once ──────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const { dist, orthoHalf, targetY } = getCameraFraming(propsRef.current.grid.size);
    const startPos = new THREE.Vector3(dist * 0.78, dist * 0.62, dist * 0.78);

    const perspCam = new THREE.PerspectiveCamera(34, aspect, 0.1, 140);
    perspCam.position.copy(startPos);

    const orthoCam = new THREE.OrthographicCamera(
      -orthoHalf * aspect,
      orthoHalf * aspect,
      orthoHalf,
      -orthoHalf,
      -40,
      140
    );
    orthoCam.position.copy(startPos);

    const activeCam: THREE.Camera =
      propsRef.current.cameraLens === "iso" ? orthoCam : perspCam;

    const controls = new OrbitControls(activeCam, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, targetY, 0);
    controls.minDistance = 4.6;
    controls.maxDistance = 22;
    controls.minZoom = 0.55;
    controls.maxZoom = 2.4;
    controls.minPolarAngle = 0.38;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;

    // Lights
    const mood = LIGHTING_MOODS[propsRef.current.timeOfDay];
    const hemiLight = new THREE.HemisphereLight(mood.hemiSky, mood.hemiGround, mood.hemiIntensity);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(mood.sunColor, mood.sunIntensity);
    sunLight.position.set(...mood.sunPos);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 48;
    const shadowBound = 8.5;
    sunLight.shadow.camera.left = -shadowBound;
    sunLight.shadow.camera.right = shadowBound;
    sunLight.shadow.camera.top = shadowBound;
    sunLight.shadow.camera.bottom = -shadowBound;
    sunLight.shadow.bias = -0.0004;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(mood.fillColor, mood.fillIntensity);
    fillLight.position.set(-10, 6, -8);
    scene.add(fillLight);

    // Warm golden ambient glow pool in the heart of town at night
    const nightGlowLight = new THREE.PointLight(0xffb866, mood.showStars ? 2.6 : 0, 11, 1.8);
    nightGlowLight.position.set(0, 1.5, 0);
    scene.add(nightGlowLight);

    // Hierarchy
    const islandRoot = new THREE.Group();
    scene.add(islandRoot);

    const terrainGroup = new THREE.Group();
    const tilesGroup = new THREE.Group();
    const roadsGroup = new THREE.Group();
    const buildingsGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const dustGroup = new THREE.Group();
    const waterfallMistGroup = new THREE.Group();
    islandRoot.add(
      terrainGroup,
      tilesGroup,
      roadsGroup,
      buildingsGroup,
      overlayGroup,
      dustGroup,
      waterfallMistGroup
    );

    // Sharp square selection outline
    const selectionRing = createSharpSquareOutline(0.49, 0xd85a32);
    selectionRing.visible = false;
    overlayGroup.add(selectionRing);

    // Stylized drifting low-poly clouds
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
      const radius = 6.8 + (i % 3) * 2.4;
      const y = -1.9 + (i % 4) * 1.25;
      cloud.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      cloud.userData.orbitRadius = radius;
      cloud.userData.orbitAngle = angle;
      cloud.userData.orbitSpeed = 0.014 + (i % 3) * 0.005;
      cloud.userData.baseY = y;

      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.42 + (p === 1 ? 0.2 : 0), 0),
          cloudMat
        );
        puff.position.set((p - 1) * 0.46, p === 1 ? 0.14 : 0, (p % 2) * 0.14);
        puff.scale.set(1.25, 0.62, 0.88);
        cloud.add(puff);
      }
      cloudsGroup.add(cloud);
    }
    scene.add(cloudsGroup);

    // Tiny gliding birds soaring calmly above the town (Morning & Golden Hour!)
    const birdsGroup = new THREE.Group();
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x3b3530, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const bird = new THREE.Group();
      const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.035), birdMat);
      leftWing.position.x = -0.055;
      leftWing.rotation.x = -Math.PI / 2;
      const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.035), birdMat);
      rightWing.position.x = 0.055;
      rightWing.rotation.x = -Math.PI / 2;
      bird.add(leftWing, rightWing);
      bird.userData = {
        orbitR: 2.2 + i * 0.55,
        angle: i * 1.3,
        speed: 0.24 + (i % 3) * 0.05,
        height: 2.3 + (i % 3) * 0.55,
        leftWing,
        rightWing,
        phase: i * 1.7,
      };
      birdsGroup.add(bird);
    }
    birdsGroup.visible = !mood.showStars;
    scene.add(birdsGroup);

    // Warm floating fireflies drifting above the island at night!
    const firefliesGroup = new THREE.Group();
    const fireflyMat = new THREE.MeshBasicMaterial({
      color: 0xffe08a,
      transparent: true,
      opacity: 0.9,
    });
    for (let i = 0; i < 18; i++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), fireflyMat);
      const a = (i / 18) * Math.PI * 2;
      const r = 0.8 + (i % 4) * 0.72;
      fly.userData = {
        baseX: Math.cos(a) * r,
        baseZ: Math.sin(a) * r,
        baseY: 0.35 + (i % 5) * 0.26,
        phase: i * 0.9,
      };
      firefliesGroup.add(fly);
    }
    firefliesGroup.visible = mood.showStars;
    islandRoot.add(firefliesGroup);

    // Starfield across full background sphere
    const starCount = 320;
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
        size: 0.24,
        sizeAttenuation: false, // stays crisp in both Ortho & Persp lenses!
        transparent: true,
        opacity: mood.showStars ? 0.88 : 0,
      })
    );
    scene.add(starsPoints);

    engineRef.current = {
      renderer,
      scene,
      perspCam,
      orthoCam,
      activeCam,
      controls,
      islandRoot,
      terrainGroup,
      tilesGroup,
      roadsGroup,
      buildingsGroup,
      overlayGroup,
      cloudsGroup,
      birdsGroup,
      firefliesGroup,
      waterfallMistGroup,
      starsPoints,
      sunLight,
      hemiLight,
      fillLight,
      nightGlowLight,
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
      raycaster.setFromCamera(pointer, eng.activeCam);

      const hits = raycaster.intersectObjects(Array.from(eng.tileMeshes.values()), false);
      if (hits.length === 0) return null;
      const { row, col } = hits[0].object.userData as { row: number; col: number };
      return { row, col };
    };

    const updateGhostForHover = (pos: Position | null) => {
      const eng = engineRef.current;
      if (!eng) return;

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

      const ring = createSharpSquareOutline(0.5, hasSynergy ? 0x3eb879 : 0xe07b39);
      ring.position.set(wx, 0.045, wz);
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
      const distMoved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (distMoved > 6) return;
      const hit = pickTile(e.clientX, e.clientY);
      if (hit) propsRef.current.onTileClick(hit);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      const eng = engineRef.current;
      if (!eng) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / h;
      eng.perspCam.aspect = asp;
      eng.perspCam.updateProjectionMatrix();

      const { orthoHalf: oh } = getCameraFraming(propsRef.current.grid.size);
      eng.orthoCam.left = -oh * asp;
      eng.orthoCam.right = oh * asp;
      eng.orthoCam.top = oh;
      eng.orthoCam.bottom = -oh;
      eng.orthoCam.updateProjectionMatrix();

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

      eng.controls.update();

      // Gentle island float
      islandRoot.position.y = Math.sin(elapsed * 0.65) * 0.045;

      // Drifting clouds
      for (const child of cloudsGroup.children) {
        const r = child.userData.orbitRadius as number;
        const speed = child.userData.orbitSpeed as number;
        const nextAngle = (child.userData.orbitAngle as number) + speed * dt;
        child.userData.orbitAngle = nextAngle;
        child.position.x = Math.cos(nextAngle) * r;
        child.position.z = Math.sin(nextAngle) * r;
        child.position.y = (child.userData.baseY as number) + Math.sin(elapsed * 0.5 + r) * 0.07;
      }

      // Soaring daytime birds
      if (birdsGroup.visible) {
        for (const bird of birdsGroup.children) {
          const d = bird.userData;
          d.angle += d.speed * dt;
          bird.position.set(
            Math.cos(d.angle) * d.orbitR,
            d.height + Math.sin(elapsed * 1.4 + d.phase) * 0.14,
            Math.sin(d.angle) * d.orbitR
          );
          bird.rotation.y = -d.angle;
          const flap = Math.sin(elapsed * 7.5 + d.phase) * 0.42;
          (d.leftWing as THREE.Mesh).rotation.z = flap;
          (d.rightWing as THREE.Mesh).rotation.z = -flap;
        }
      }

      // Drifting night fireflies
      if (firefliesGroup.visible) {
        for (const fly of firefliesGroup.children) {
          const d = fly.userData;
          fly.position.set(
            d.baseX + Math.sin(elapsed * 0.9 + d.phase) * 0.22,
            d.baseY + Math.sin(elapsed * 1.6 + d.phase * 1.3) * 0.14,
            d.baseZ + Math.cos(elapsed * 0.8 + d.phase) * 0.22
          );
          const s = 0.75 + Math.sin(elapsed * 3.5 + d.phase) * 0.35;
          fly.scale.setScalar(s);
        }
      }

      // Waterfall mist & shimmering water drop puffs
      for (const mist of waterfallMistGroup.children) {
        const idx = (mist.userData.mistIdx as number) || 0;
        const cyc = (elapsed * 0.9 + idx * 0.25) % 1;
        mist.position.y = -0.22 - cyc * 1.25;
        const sc = 0.55 + Math.sin(cyc * Math.PI) * 0.72;
        mist.scale.setScalar(sc);
      }

      // Building sub-animations
      eng.buildingsGroup.traverse((obj) => {
        const anim = obj.userData.animType as string | undefined;
        if (!anim) return;
        if (anim === "windmill") {
          obj.rotation.z -= dt * 1.1;
        } else if (anim === "water") {
          obj.scale.y = 0.88 + Math.sin(elapsed * 7) * 0.16;
        } else if (anim === "sway") {
          const phase = (obj.userData.phase as number) || 0;
          obj.rotation.z = Math.sin(elapsed * 1.5 + phase) * 0.025;
        } else if (anim === "smoke") {
          for (const puff of obj.children) {
            const idx = (puff.userData.smokeIndex as number) || 0;
            const cycle = (elapsed * 0.52 + idx * 0.33) % 1;
            puff.position.y = cycle * 0.34;
            puff.position.x = Math.sin(elapsed * 1.4 + idx) * 0.035;
            puff.scale.setScalar(0.5 + cycle * 0.9);
            if (puff instanceof THREE.Mesh && puff.material instanceof THREE.MeshStandardMaterial) {
              puff.material.opacity = (1 - cycle) * 0.52;
            }
          }
        } else if (anim === "beacon") {
          obj.scale.setScalar(0.92 + Math.sin(elapsed * 3.2) * 0.16);
        }
      });

      if (eng.constructionGroup) {
        eng.constructionGroup.traverse((obj) => {
          if (obj.userData.animType === "crane") {
            obj.rotation.y = Math.sin(elapsed * 0.55) * 0.45;
          }
        });
      }

      if (eng.ghostGroup) {
        eng.ghostGroup.position.y = 0.07 + Math.sin(elapsed * 4.2) * 0.025;
      }

      // Subtle hover lift on occupied buildings
      eng.buildingMeshes.forEach((bEntry, key) => {
        if (!eng.dropAnims.some((d) => d.group === bEntry.group)) {
          const bTargetY = eng.hoveredKey === key ? 0.045 : 0.005;
          bEntry.group.position.y += (bTargetY - bEntry.group.position.y) * Math.min(1, dt * 14);
        }
      });

      // Elastic spring drop-in
      for (let i = eng.dropAnims.length - 1; i >= 0; i--) {
        const anim = eng.dropAnims[i];
        anim.age += dt;
        const t = Math.min(1, anim.age / anim.duration);
        const bounce =
          t < 0.6
            ? 1 - Math.pow(1 - t / 0.6, 3)
            : 1 + Math.sin(((t - 0.6) / 0.4) * Math.PI) * 0.11;
        anim.group.scale.set(
          1 + (1 - bounce) * 0.16,
          Math.max(0.05, bounce),
          1 + (1 - bounce) * 0.16
        );
        anim.group.position.y = 0.005 + Math.max(0, (1 - t * 1.45) * 1.05);
        if (t >= 1) {
          anim.group.scale.set(1, 1, 1);
          anim.group.position.y = 0.005;
          eng.dropAnims.splice(i, 1);
        }
      }

      // Dust puffs
      for (let i = eng.dustPuffs.length - 1; i >= 0; i--) {
        const puff = eng.dustPuffs[i];
        puff.age += dt;
        const t = puff.age / puff.maxAge;
        puff.mesh.position.addScaledVector(puff.vel, dt);
        puff.vel.multiplyScalar(0.94);
        puff.mesh.scale.setScalar(1 + t * 0.6);
        if (puff.mesh.material instanceof THREE.MeshStandardMaterial) {
          puff.mesh.material.opacity = (1 - t) * 0.7;
        }
        if (t >= 1) {
          eng.dustGroup.remove(puff.mesh);
          eng.dustPuffs.splice(i, 1);
        }
      }

      renderer.render(scene, eng.activeCam);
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

  // ─── Switch Orthographic (ISO) ↔ Perspective (3D) Lens smoothly ────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const prevPos = eng.activeCam.position.clone();
    const prevTarget = eng.controls.target.clone();
    const nextCam: THREE.Camera = cameraLens === "iso" ? eng.orthoCam : eng.perspCam;

    nextCam.position.copy(prevPos);
    if (nextCam instanceof THREE.OrthographicCamera) {
      const asp =
        eng.renderer.domElement.clientWidth / (eng.renderer.domElement.clientHeight || 1);
      const { orthoHalf } = getCameraFraming(grid.size);
      nextCam.left = -orthoHalf * asp;
      nextCam.right = orthoHalf * asp;
      nextCam.top = orthoHalf;
      nextCam.bottom = -orthoHalf;
      nextCam.zoom = 1;
      nextCam.updateProjectionMatrix();
    }

    eng.activeCam = nextCam;
    eng.controls.object = nextCam;
    eng.controls.target.copy(prevTarget);
    eng.controls.update();
  }, [cameraLens, grid.size]);

  // ─── Rebuild Sculpted Living Island whenever grid.size changes ─────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const size = grid.size;
    if (eng.builtSize === size) return;
    eng.builtSize = size;

    const tex = getProceduralTextures();
    eng.terrainGroup.clear();
    eng.tilesGroup.clear();
    eng.waterfallMistGroup.clear();
    eng.tileMeshes.clear();

    const innerSpan = size * TILE_PITCH;
    const span = innerSpan + 0.72; // Generous lush border for flora, wall & waterfall!

    // 1. Seamless lush textured meadow plateau (no sterile separated squares!)
    const meadowMat = new THREE.MeshStandardMaterial({
      map: tex.meadowGrass,
      roughness: 0.92,
      metalness: 0.02,
    });
    const meadowTop = new THREE.Mesh(new THREE.BoxGeometry(span, 0.22, span), meadowMat);
    meadowTop.position.y = -0.11;
    meadowTop.receiveShadow = true;
    meadowTop.castShadow = true;
    eng.terrainGroup.add(meadowTop);

    // 2. Crisp dressed-stone retaining cornice ringing the meadow edge
    const stoneMat = new THREE.MeshStandardMaterial({
      map: tex.ashlarStone,
      roughness: 0.88,
    });
    const rimThickness = 0.09;
    const halfS = span / 2;
    const northRim = new THREE.Mesh(new THREE.BoxGeometry(span + 0.06, 0.14, rimThickness), stoneMat);
    northRim.position.set(0, -0.02, -halfS);
    northRim.receiveShadow = true;
    northRim.castShadow = true;
    const southRim = northRim.clone();
    southRim.position.z = halfS;
    const westRim = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.14, span + 0.06), stoneMat);
    westRim.position.set(-halfS, -0.02, 0);
    westRim.receiveShadow = true;
    westRim.castShadow = true;
    const eastRim = westRim.clone();
    eastRim.position.x = halfS;
    eng.terrainGroup.add(northRim, southRim, westRim, eastRim);

    // 3. Sculpted stratified floating island cliff underside (flush with stone coping!)
    const cliffMat = new THREE.MeshStandardMaterial({
      map: tex.cliffRock,
      roughness: 0.94,
      flatShading: true,
    });
    const soilGeo = new THREE.CylinderGeometry(span * 0.707, span * 0.54, 0.62, 4);
    soilGeo.rotateY(Math.PI / 4);
    const soilMesh = new THREE.Mesh(soilGeo, cliffMat);
    soilMesh.position.y = -0.52;
    soilMesh.castShadow = true;
    eng.terrainGroup.add(soilMesh);

    const cliffMid = new THREE.Mesh(
      new THREE.CylinderGeometry(span * 0.54, span * 0.3, 0.95, 4),
      cliffMat
    );
    cliffMid.rotation.y = Math.PI / 4;
    cliffMid.position.y = -1.28;
    cliffMid.castShadow = true;
    eng.terrainGroup.add(cliffMid);

    const cliffTip = new THREE.Mesh(
      new THREE.ConeGeometry(span * 0.3, 0.9, 4),
      new THREE.MeshStandardMaterial({ color: MATERIALS.cliffDeep, roughness: 0.96, flatShading: true })
    );
    cliffTip.rotation.x = Math.PI;
    cliffTip.rotation.y = Math.PI / 4;
    cliffTip.position.y = -2.18;
    eng.terrainGroup.add(cliffTip);

    // Floating mossy satellite rocks beneath the cliff
    const rockMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.cliffWarm,
      roughness: 0.94,
      flatShading: true,
    });
    const mossCapMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.pineMid,
      roughness: 0.9,
      flatShading: true,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const r = span * (0.44 + (i % 2) * 0.14);
      const ry = -1.25 - (i % 3) * 0.45;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.08, 0), rockMat);
      rock.position.set(Math.cos(a) * r, ry, Math.sin(a) * r);
      eng.terrainGroup.add(rock);

      const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), mossCapMat);
      moss.position.set(Math.cos(a) * r, ry + 0.14, Math.sin(a) * r);
      moss.scale.set(1.2, 0.45, 1.2);
      eng.terrainGroup.add(moss);
    }

    // 4. Perimeter living nature: corner pines, blossom saplings, boulders & wildflower tufts!
    const edge = halfS - 0.16;
    addPineTree(eng.terrainGroup, -edge, 0.02, -edge, 0.72, MATERIALS.pineDark);
    addPineTree(eng.terrainGroup, -edge + 0.24, 0.02, -edge + 0.04, 0.54, MATERIALS.pineMid);
    addBlossomTree(eng.terrainGroup, edge, 0.02, -edge, 0.68);
    addPineTree(eng.terrainGroup, -edge, 0.02, edge, 0.66, MATERIALS.pineLight);

    // Wildflower clusters & mossy boulders along borders
    const flowerColors = [0xf7d56c, 0xf2a7ae, 0xffffff, 0xc3b4ef];
    for (let i = 0; i < size * 4; i++) {
      const side = i % 4;
      const t = ((i / (size * 4)) - 0.5) * (span - 0.6);
      const fx = side === 0 ? t : side === 1 ? t : side === 2 ? -edge : edge;
      const fz = side === 0 ? -edge : side === 1 ? edge : t;
      // Skip waterfall corner
      if (fx > edge - 0.5 && fz > edge - 0.5) continue;

      const tuft = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.038, 0),
        new THREE.MeshStandardMaterial({
          color: flowerColors[i % flowerColors.length],
          roughness: 0.9,
          flatShading: true,
        })
      );
      tuft.position.set(fx, 0.04, fz);
      eng.terrainGroup.add(tuft);
    }

    // 5. Miniature Crystal Spring & Animated Waterfall cascading off front-right edge!
    const wfX = edge - 0.12;
    const wfZ = halfS + 0.02;
    const waterMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.water,
      transparent: true,
      opacity: 0.84,
      roughness: 0.12,
      metalness: 0.1,
    });
    const springPool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 8), waterMat);
    springPool.position.set(wfX, 0.025, edge - 0.12);
    eng.terrainGroup.add(springPool);

    const cascade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 0.065), waterMat);
    cascade.position.set(wfX, -0.74, wfZ);
    eng.terrainGroup.add(cascade);

    const mistMat = new THREE.MeshStandardMaterial({
      color: MATERIALS.waterFoam,
      transparent: true,
      opacity: 0.72,
      roughness: 1,
    });
    for (let m = 0; m < 4; m++) {
      const drop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), mistMat);
      drop.position.set(wfX + (m % 2 === 0 ? -0.04 : 0.04), -0.5, wfZ + 0.05);
      drop.userData.mistIdx = m;
      eng.waterfallMistGroup.add(drop);
    }

    // 6. Subtle engraved plot markers + invisible crisp raycast hitboxes
    const markerMat = new THREE.LineBasicMaterial({
      color: 0xf4efe3,
      transparent: true,
      opacity: 0.26,
    });

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const [wx, wz] = tileWorldPos(row, col, size);

        // Subtle architectural survey hairline square
        const h = TILE_W / 2 - 0.02;
        const pts = [
          new THREE.Vector3(wx - h, 0.008, wz - h),
          new THREE.Vector3(wx + h, 0.008, wz - h),
          new THREE.Vector3(wx + h, 0.008, wz + h),
          new THREE.Vector3(wx - h, 0.008, wz + h),
        ];
        const outline = new THREE.LineLoop(
          new THREE.BufferGeometry().setFromPoints(pts),
          markerMat
        );
        eng.terrainGroup.add(outline);

        // Transparent hitbox plane for crisp raycasting
        const hitMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(TILE_W, TILE_W),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.rotation.x = -Math.PI / 2;
        hitMesh.position.set(wx, 0.01, wz);
        hitMesh.userData = { row, col };
        eng.tilesGroup.add(hitMesh);
        eng.tileMeshes.set(cellKey(row, col), hitMesh);
      }
    }

    // Update camera framing for new island size
    const { dist, orthoHalf, targetY } = getCameraFraming(size);
    const pos = new THREE.Vector3(dist * 0.78, dist * 0.62, dist * 0.78);
    eng.perspCam.position.copy(pos);
    eng.orthoCam.position.copy(pos);
    const asp =
      eng.renderer.domElement.clientWidth / (eng.renderer.domElement.clientHeight || 1);
    eng.orthoCam.left = -orthoHalf * asp;
    eng.orthoCam.right = orthoHalf * asp;
    eng.orthoCam.top = orthoHalf;
    eng.orthoCam.bottom = -orthoHalf;
    eng.orthoCam.zoom = 1;
    eng.orthoCam.updateProjectionMatrix();
    eng.controls.target.set(0, targetY, 0);
    eng.controls.update();
  }, [grid.size]);

  // ─── Sync Buildings, Contextual Roads & Street Lanterns ────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const tex = getProceduralTextures();
    const mood = LIGHTING_MOODS[timeOfDay];
    const desiredKeys = new Set(Object.keys(grid.cells));

    for (const [key, entry] of eng.buildingMeshes.entries()) {
      const current: Building | undefined = grid.cells[key];
      if (!current || current.id !== entry.id) {
        eng.buildingsGroup.remove(entry.group);
        eng.buildingMeshes.delete(key);
      }
    }

    for (const key of desiredKeys) {
      const b = grid.cells[key];
      if (eng.buildingMeshes.has(key)) continue;

      const mesh = createBuildingMesh(b.type, b.variant);
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);
      mesh.position.set(wx, 0.005, wz);
      syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
      eng.buildingsGroup.add(mesh);
      eng.buildingMeshes.set(key, { id: b.id, group: mesh });

      if (Date.now() - b.placedAt < 2500) {
        eng.dropAnims.push({ group: mesh, age: 0, duration: 0.48 });
        spawnDustBurst(wx, wz, isRuinType(b.type) ? 0xb7aca0 : 0xf6eedf);
      }
    }

    // Contextual cobblestone streets + warm miniature street lamps connecting adjacent buildings!
    eng.roadsGroup.clear();
    const roadMat = new THREE.MeshStandardMaterial({
      map: tex.cobblestone,
      roughness: 0.9,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      map: tex.ashlarStone,
      roughness: 0.92,
    });

    for (const b of Object.values(grid.cells)) {
      if (isRuinType(b.type)) continue;
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);

      if (hasRoadConnection(grid, b.position, { row: 0, col: 1 })) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.26), roadMat);
        bridge.position.set(wx + TILE_PITCH / 2, 0.018, wz);
        bridge.receiveShadow = true;
        eng.roadsGroup.add(bridge);

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.33), curbMat);
        curb.position.set(wx + TILE_PITCH / 2, 0.012, wz);
        eng.roadsGroup.add(curb);

        if ((b.position.row + b.position.col) % 2 === 0) {
          addLampPost(eng.roadsGroup, wx + TILE_PITCH / 2, 0.018, wz + 0.19);
        }
      }

      if (hasRoadConnection(grid, b.position, { row: 1, col: 0 })) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.28), roadMat);
        bridge.position.set(wx, 0.018, wz + TILE_PITCH / 2);
        bridge.receiveShadow = true;
        eng.roadsGroup.add(bridge);

        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.022, 0.28), curbMat);
        curb.position.set(wx, 0.012, wz + TILE_PITCH / 2);
        eng.roadsGroup.add(curb);
      }
    }

    syncWindowEmissive(eng.roadsGroup, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);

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

  // ─── Sync Live Construction Site ───────────────────────────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const bucket = Math.floor(constructionProgress * 12);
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
      eng.constructionGroup.position.set(wx, 0.005, wz);
      return;
    }

    if (eng.constructionGroup) eng.overlayGroup.remove(eng.constructionGroup);

    const mesh = createConstructionSiteMesh(constructionProgress);
    const [wx, wz] = tileWorldPos(constructionSite.row, constructionSite.col, grid.size);
    mesh.position.set(wx, 0.005, wz);
    const mood = LIGHTING_MOODS[timeOfDay];
    syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
    eng.overlayGroup.add(mesh);
    eng.constructionGroup = mesh;
    eng.lastConstructionBucket = bucket;
  }, [constructionSite, constructionProgress, isTimerRunning, grid, timeOfDay]);

  // ─── Sync Selected Plot Outline ────────────────────────────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const plot = selectedPlot ?? (!isTimerRunning && !pendingDraft ? constructionSite : null);
    if (!plot) {
      eng.selectionRing.visible = false;
      return;
    }
    const [wx, wz] = tileWorldPos(plot.row, plot.col, grid.size);
    eng.selectionRing.position.set(wx, 0.042, wz);
    eng.selectionRing.visible = true;
  }, [selectedPlot, constructionSite, isTimerRunning, pendingDraft, grid.size]);

  // ─── Sync Time-of-Day Lighting, Stars, Birds & Fireflies ───────────────────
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

    eng.nightGlowLight.intensity = mood.showStars ? 2.6 : 0;
    eng.birdsGroup.visible = !mood.showStars;
    eng.firefliesGroup.visible = mood.showStars;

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
    syncWindowEmissive(
      eng.roadsGroup,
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

  // ─── Re-sync ghost when player switches blueprint ──────────────────────────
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
    ghost.position.set(wx, 0.07, wz);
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
        transition: "background 0.8s ease",
        touchAction: "none",
      }}
      aria-label="Interactive 3D floating city diorama"
    />
  );
});
