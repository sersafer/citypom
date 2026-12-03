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
  CityStyle,
  GridState,
  PendingDraft,
  Position,
  TimeOfDay,
} from "@/lib/types";
import { isRuinType } from "@/lib/buildings";
import { cellKey, evaluateSynergiesAt, hasRoadConnection } from "@/lib/gameLogic";
import { LIGHTING_MOODS } from "./palette";
import { getThemeTextures } from "./textures";
import {
  addMicroLamp,
  addMicroPine,
  addMicroTree,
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
  cityStyle: CityStyle;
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

interface TrafficAgent {
  mesh: THREE.Mesh;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  t: number;
  speed: number;
}

function getCameraFraming(size: number) {
  return {
    dist: size === 3 ? 7.9 : size === 5 ? 11.8 : 15.2,
    orthoHalf: size === 3 ? 3.55 : size === 5 ? 5.25 : 6.85,
    targetY: -0.42,
  };
}

export const IslandDiorama = forwardRef<IslandDioramaHandle, Props>(function IslandDiorama(
  {
    grid,
    cityStyle,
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
    cityStyle,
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
    cityStyle,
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
    trafficGroup: THREE.Group;
    buildingsGroup: THREE.Group;
    overlayGroup: THREE.Group;
    cloudsGroup: THREE.Group;
    birdsGroup: THREE.Group;
    firefliesGroup: THREE.Group;
    starsPoints: THREE.Points;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    nightGlowLight: THREE.PointLight;
    tileMeshes: Map<string, THREE.Mesh>;
    buildingMeshes: Map<string, { id: string; style: CityStyle; group: THREE.Group }>;
    trafficAgents: TrafficAgent[];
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
    builtTerrainStyle: CityStyle | null;
  } | null>(null);

  const spawnDustBurst = (x: number, z: number, color = 0xf0e9dc) => {
    const eng = engineRef.current;
    if (!eng) return;
    const mat = new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.72,
      roughness: 1,
    });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.5 + Math.random() * 0.55;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.042 + Math.random() * 0.025, 0),
        mat.clone()
      );
      mesh.position.set(x + Math.cos(angle) * 0.28, 0.08, z + Math.sin(angle) * 0.28);
      eng.dustGroup.add(mesh);
      eng.dustPuffs.push({
        mesh,
        vel: new THREE.Vector3(
          Math.cos(angle) * speed,
          0.65 + Math.random() * 0.45,
          Math.sin(angle) * speed
        ),
        age: 0,
        maxAge: 0.5 + Math.random() * 0.22,
      });
    }
  };

  const createSharpSquareOutline = (half: number, color: number): THREE.LineLoop => {
    const pts = [
      new THREE.Vector3(-half, 0, -half),
      new THREE.Vector3(half, 0, -half),
      new THREE.Vector3(half, 0, half),
      new THREE.Vector3(-half, 0, half),
    ];
    return new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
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
      const asp =
        eng.renderer.domElement.clientWidth / (eng.renderer.domElement.clientHeight || 1);
      eng.orthoCam.left = -orthoHalf * asp;
      eng.orthoCam.right = orthoHalf * asp;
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
    renderer.toneMappingExposure = 1.03;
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
    controls.minDistance = 4.2;
    controls.maxDistance = 22;
    controls.minZoom = 0.55;
    controls.maxZoom = 2.8;
    controls.minPolarAngle = 0.35;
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

    const nightGlowLight = new THREE.PointLight(0xffbe73, mood.showStars ? 2.4 : 0, 12, 1.8);
    nightGlowLight.position.set(0, 1.4, 0);
    scene.add(nightGlowLight);

    // Hierarchy
    const islandRoot = new THREE.Group();
    scene.add(islandRoot);

    const terrainGroup = new THREE.Group();
    const tilesGroup = new THREE.Group();
    const roadsGroup = new THREE.Group();
    const trafficGroup = new THREE.Group();
    const buildingsGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const dustGroup = new THREE.Group();
    islandRoot.add(
      terrainGroup,
      tilesGroup,
      roadsGroup,
      trafficGroup,
      buildingsGroup,
      overlayGroup,
      dustGroup
    );

    const selectionRing = createSharpSquareOutline(0.49, 0xcf4a22);
    selectionRing.visible = false;
    overlayGroup.add(selectionRing);

    // Soft atmospheric clouds drifting quietly below & around the sky island
    const cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: mood.cloudColor,
      transparent: true,
      opacity: mood.cloudOpacity * 0.82,
      roughness: 1,
      flatShading: true,
    });
    for (let i = 0; i < 7; i++) {
      const cloud = new THREE.Group();
      const angle = (i / 7) * Math.PI * 2;
      const radius = 7.4 + (i % 3) * 2.2;
      const y = -2.1 + (i % 3) * 1.1;
      cloud.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      cloud.userData.orbitRadius = radius;
      cloud.userData.orbitAngle = angle;
      cloud.userData.orbitSpeed = 0.011 + (i % 3) * 0.004;
      cloud.userData.baseY = y;

      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.38 + (p === 1 ? 0.18 : 0), 0),
          cloudMat
        );
        puff.position.set((p - 1) * 0.44, p === 1 ? 0.1 : 0, (p % 2) * 0.12);
        puff.scale.set(1.35, 0.52, 0.85);
        cloud.add(puff);
      }
      cloudsGroup.add(cloud);
    }
    scene.add(cloudsGroup);

    // Subtle high-altitude birds circling gently in daylight
    const birdsGroup = new THREE.Group();
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x3b3530, side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const bird = new THREE.Group();
      const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.025), birdMat);
      leftWing.position.x = -0.04;
      leftWing.rotation.x = -Math.PI / 2;
      const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.025), birdMat);
      rightWing.position.x = 0.04;
      rightWing.rotation.x = -Math.PI / 2;
      bird.add(leftWing, rightWing);
      bird.userData = {
        orbitR: 2.4 + i * 0.6,
        angle: i * 1.5,
        speed: 0.21 + (i % 2) * 0.05,
        height: 2.3 + (i % 3) * 0.45,
        leftWing,
        rightWing,
        phase: i * 1.7,
      };
      birdsGroup.add(bird);
    }
    birdsGroup.visible = !mood.showStars;
    scene.add(birdsGroup);

    // Subtle glowing fireflies over parks at night
    const firefliesGroup = new THREE.Group();
    const fireflyMat = new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.85,
    });
    for (let i = 0; i < 14; i++) {
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), fireflyMat);
      const a = (i / 14) * Math.PI * 2;
      const r = 0.7 + (i % 4) * 0.65;
      fly.userData = {
        baseX: Math.cos(a) * r,
        baseZ: Math.sin(a) * r,
        baseY: 0.28 + (i % 4) * 0.2,
        phase: i * 0.9,
      };
      firefliesGroup.add(fly);
    }
    firefliesGroup.visible = mood.showStars;
    islandRoot.add(firefliesGroup);

    // Crisp night starfield
    const starCount = 300;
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
        size: 0.22,
        sizeAttenuation: false,
        transparent: true,
        opacity: mood.showStars ? 0.85 : 0,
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
      trafficGroup,
      buildingsGroup,
      overlayGroup,
      cloudsGroup,
      birdsGroup,
      firefliesGroup,
      starsPoints,
      sunLight,
      hemiLight,
      fillLight,
      nightGlowLight,
      tileMeshes: new Map(),
      buildingMeshes: new Map(),
      trafficAgents: [],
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
      builtTerrainStyle: null,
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

      const { pendingDraft: draft, grid: g, cityStyle: st } = propsRef.current;
      if (!pos || !draft) return;

      const key = cellKey(pos.row, pos.col);
      const existing = g.cells[key];
      const placingRuin = isRuinType(draft.selectedType);
      const isRestore = Boolean(existing && isRuinType(existing.type) && !placingRuin);
      if (existing && !isRestore) return;

      const synergies = evaluateSynergiesAt(g, pos, draft.selectedType, isRestore);
      const hasSynergy = synergies.length > 0;
      const [wx, wz] = tileWorldPos(pos.row, pos.col, g.size);

      const ghost = createGhostMesh(draft.selectedType, hasSynergy, st);
      ghost.position.set(wx, 0.03, wz);
      eng.overlayGroup.add(ghost);
      eng.ghostGroup = ghost;

      const ring = createSharpSquareOutline(0.5, hasSynergy ? 0x3eb879 : 0xcf4a22);
      ring.position.set(wx, 0.04, wz);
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

      // Subtle architectural floating suspension
      islandRoot.position.y = Math.sin(elapsed * 0.55) * 0.032;

      // Drifting clouds
      for (const child of cloudsGroup.children) {
        const r = child.userData.orbitRadius as number;
        const speed = child.userData.orbitSpeed as number;
        const nextAngle = (child.userData.orbitAngle as number) + speed * dt;
        child.userData.orbitAngle = nextAngle;
        child.position.x = Math.cos(nextAngle) * r;
        child.position.z = Math.sin(nextAngle) * r;
      }

      // Gliding birds
      if (birdsGroup.visible) {
        for (const bird of birdsGroup.children) {
          const d = bird.userData;
          d.angle += d.speed * dt;
          bird.position.set(
            Math.cos(d.angle) * d.orbitR,
            d.height + Math.sin(elapsed * 1.3 + d.phase) * 0.12,
            Math.sin(d.angle) * d.orbitR
          );
          bird.rotation.y = -d.angle;
          const flap = Math.sin(elapsed * 7 + d.phase) * 0.4;
          (d.leftWing as THREE.Mesh).rotation.z = flap;
          (d.rightWing as THREE.Mesh).rotation.z = -flap;
        }
      }

      // Night fireflies
      if (firefliesGroup.visible) {
        for (const fly of firefliesGroup.children) {
          const d = fly.userData;
          fly.position.set(
            d.baseX + Math.sin(elapsed * 0.8 + d.phase) * 0.2,
            d.baseY + Math.sin(elapsed * 1.5 + d.phase * 1.2) * 0.1,
            d.baseZ + Math.cos(elapsed * 0.75 + d.phase) * 0.2
          );
        }
      }

      // Micro-traffic beads gliding calmly down connected urban avenues!
      for (const agent of eng.trafficAgents) {
        agent.t = (agent.t + agent.speed * dt) % 1;
        const ping = agent.t < 0.5 ? agent.t * 2 : (1 - agent.t) * 2;
        agent.mesh.position.x = agent.ax + (agent.bx - agent.ax) * ping;
        agent.mesh.position.z = agent.az + (agent.bz - agent.az) * ping;
      }

      // Micro-animations inside neighborhoods (fountain jets, chimney smoke, beacons, trees)
      eng.buildingsGroup.traverse((obj) => {
        const anim = obj.userData.animType as string | undefined;
        if (!anim) return;
        if (anim === "water") {
          obj.scale.y = 0.88 + Math.sin(elapsed * 6.5) * 0.14;
        } else if (anim === "sway") {
          const phase = (obj.userData.phase as number) || 0;
          obj.rotation.z = Math.sin(elapsed * 1.4 + phase) * 0.022;
        } else if (anim === "smoke") {
          for (const puff of obj.children) {
            const idx = (puff.userData.smokeIndex as number) || 0;
            const cycle = (elapsed * 0.48 + idx * 0.33) % 1;
            puff.position.y = cycle * 0.22;
            puff.position.x = Math.sin(elapsed * 1.3 + idx) * 0.02;
            puff.scale.setScalar(0.5 + cycle * 0.85);
            if (puff instanceof THREE.Mesh && puff.material instanceof THREE.MeshStandardMaterial) {
              puff.material.opacity = (1 - cycle) * 0.42;
            }
          }
        } else if (anim === "beacon") {
          obj.scale.setScalar(0.9 + Math.sin(elapsed * 3.0) * 0.18);
        }
      });

      if (eng.constructionGroup) {
        eng.constructionGroup.traverse((obj) => {
          if (obj.userData.animType === "crane") {
            obj.rotation.y = Math.sin(elapsed * 0.48) * 0.45;
          }
        });
      }

      if (eng.ghostGroup) {
        eng.ghostGroup.position.y = 0.055 + Math.sin(elapsed * 4.0) * 0.02;
      }

      // Elastic drop-in
      for (let i = eng.dropAnims.length - 1; i >= 0; i--) {
        const anim = eng.dropAnims[i];
        anim.age += dt;
        const t = Math.min(1, anim.age / anim.duration);
        const bounce =
          t < 0.62
            ? 1 - Math.pow(1 - t / 0.62, 3)
            : 1 + Math.sin(((t - 0.62) / 0.38) * Math.PI) * 0.08;
        anim.group.scale.set(
          1 + (1 - bounce) * 0.12,
          Math.max(0.05, bounce),
          1 + (1 - bounce) * 0.12
        );
        anim.group.position.y = Math.max(0, (1 - t * 1.45) * 0.8);
        if (t >= 1) {
          anim.group.scale.set(1, 1, 1);
          anim.group.position.y = 0;
          eng.dropAnims.splice(i, 1);
        }
      }

      // Dust puffs
      for (let i = eng.dustPuffs.length - 1; i >= 0; i--) {
        const puff = eng.dustPuffs[i];
        puff.age += dt;
        const t = puff.age / puff.maxAge;
        puff.mesh.position.addScaledVector(puff.vel, dt);
        puff.vel.multiplyScalar(0.93);
        puff.mesh.scale.setScalar(1 + t * 0.5);
        if (puff.mesh.material instanceof THREE.MeshStandardMaterial) {
          puff.mesh.material.opacity = (1 - t) * 0.68;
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

  // ─── Switch ISO ↔ 3D Lens ──────────────────────────────────────────────────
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

  // ─── Rebuild Refined Floating Island whenever grid.size or cityStyle changes ─
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const size = grid.size;
    if (eng.builtSize === size && eng.builtTerrainStyle === cityStyle) return;
    const sizeChanged = eng.builtSize !== size;
    eng.builtSize = size;
    eng.builtTerrainStyle = cityStyle;

    const tex = getThemeTextures(cityStyle);
    const pal = tex.palette;
    eng.terrainGroup.clear();
    eng.tilesGroup.clear();
    eng.tileMeshes.clear();

    const innerSpan = size * TILE_PITCH;
    const span = innerSpan + 0.62;
    const halfS = span / 2;

    // 1. Continuous architectural meadow plateau
    const meadowTop = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.2, span),
      new THREE.MeshStandardMaterial({ map: tex.meadow, roughness: 0.92 })
    );
    meadowTop.position.y = -0.1;
    meadowTop.receiveShadow = true;
    meadowTop.castShadow = true;
    eng.terrainGroup.add(meadowTop);

    // 2. Clean dressed-stone retaining cornice around the floating slab
    const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.88 });
    const rimT = 0.08;
    const northRim = new THREE.Mesh(new THREE.BoxGeometry(span + 0.05, 0.13, rimT), stoneMat);
    northRim.position.set(0, -0.025, -halfS);
    northRim.receiveShadow = true;
    northRim.castShadow = true;
    const southRim = northRim.clone();
    southRim.position.z = halfS;
    const westRim = new THREE.Mesh(new THREE.BoxGeometry(rimT, 0.13, span + 0.05), stoneMat);
    westRim.position.set(-halfS, -0.025, 0);
    westRim.receiveShadow = true;
    westRim.castShadow = true;
    const eastRim = westRim.clone();
    eastRim.position.x = halfS;
    eng.terrainGroup.add(northRim, southRim, westRim, eastRim);

    // 3. Clean Architectural Floating Cliff Underside (refined stepped pyramid strata, flush with slab!)
    const cliffMat = new THREE.MeshStandardMaterial({
      map: tex.cliff,
      roughness: 0.94,
      flatShading: true,
    });
    const upperStratum = new THREE.Mesh(
      new THREE.CylinderGeometry(span * 0.707, span * 0.56, 0.55, 4),
      cliffMat
    );
    upperStratum.rotation.y = Math.PI / 4;
    upperStratum.position.y = -0.475;
    upperStratum.castShadow = true;
    eng.terrainGroup.add(upperStratum);

    const midStratum = new THREE.Mesh(
      new THREE.CylinderGeometry(span * 0.56, span * 0.31, 0.82, 4),
      cliffMat
    );
    midStratum.rotation.y = Math.PI / 4;
    midStratum.position.y = -1.16;
    midStratum.castShadow = true;
    eng.terrainGroup.add(midStratum);

    const tipStratum = new THREE.Mesh(
      new THREE.ConeGeometry(span * 0.31, 0.72, 4),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(pal.cliffBands[3]),
        roughness: 0.96,
        flatShading: true,
      })
    );
    tipStratum.rotation.x = Math.PI;
    tipStratum.rotation.y = Math.PI / 4;
    tipStratum.position.y = -1.93;
    eng.terrainGroup.add(tipStratum);

    // Subtle miniature perimeter trees tucked neatly in outer corners (true 1:500 scale!)
    const edge = halfS - 0.14;
    addMicroPine(eng.terrainGroup, -edge, 0.01, -edge, 1.05, pal.treeDark);
    addMicroTree(eng.terrainGroup, -edge + 0.16, 0.01, -edge + 0.02, 0.88, pal.treeMid);
    addMicroTree(eng.terrainGroup, edge, 0.01, -edge, 0.95, pal.blossom);
    addMicroPine(eng.terrainGroup, -edge, 0.01, edge, 0.95, pal.treeDark);
    addMicroTree(eng.terrainGroup, edge, 0.01, edge, 0.9, pal.treeLight);

    // Subtle urban survey block lines + invisible raycast hitboxes
    const surveyMat = new THREE.LineBasicMaterial({
      color: 0xf4efe3,
      transparent: true,
      opacity: 0.22,
    });

    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const [wx, wz] = tileWorldPos(row, col, size);
        const h = TILE_W / 2 - 0.04;
        const pts = [
          new THREE.Vector3(wx - h, 0.006, wz - h),
          new THREE.Vector3(wx + h, 0.006, wz - h),
          new THREE.Vector3(wx + h, 0.006, wz + h),
          new THREE.Vector3(wx - h, 0.006, wz + h),
        ];
        eng.terrainGroup.add(
          new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), surveyMat)
        );

        const hitMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(TILE_W, TILE_W),
          new THREE.MeshBasicMaterial({ visible: false })
        );
        hitMesh.rotation.x = -Math.PI / 2;
        hitMesh.position.set(wx, 0.008, wz);
        hitMesh.userData = { row, col };
        eng.tilesGroup.add(hitMesh);
        eng.tileMeshes.set(cellKey(row, col), hitMesh);
      }
    }

    if (sizeChanged) {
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
    }
  }, [grid.size, cityStyle]);

  // ─── Sync 1:500 Neighborhoods, Avenue Network & Micro-Traffic ──────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const tex = getThemeTextures(cityStyle);
    const pal = tex.palette;
    const mood = LIGHTING_MOODS[timeOfDay];
    const desiredKeys = new Set(Object.keys(grid.cells));

    // Remove deleted, replaced, or style-changed blocks
    for (const [key, entry] of eng.buildingMeshes.entries()) {
      const current: Building | undefined = grid.cells[key];
      if (!current || current.id !== entry.id || entry.style !== cityStyle) {
        eng.buildingsGroup.remove(entry.group);
        eng.buildingMeshes.delete(key);
      }
    }

    // Add blocks
    for (const key of desiredKeys) {
      const b = grid.cells[key];
      if (eng.buildingMeshes.has(key)) continue;

      const mesh = createBuildingMesh(b.type, b.variant, cityStyle);
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);
      mesh.position.set(wx, 0, wz);
      syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
      eng.buildingsGroup.add(mesh);
      eng.buildingMeshes.set(key, { id: b.id, style: cityStyle, group: mesh });

      if (Date.now() - b.placedAt < 2500) {
        eng.dropAnims.push({ group: mesh, age: 0, duration: 0.45 });
        spawnDustBurst(wx, wz, isRuinType(b.type) ? 0xb5aba0 : 0xf2ece0);
      }
    }

    // Rebuild Automatic Urban Avenue Network & Micro-Traffic Streams!
    eng.roadsGroup.clear();
    eng.trafficGroup.clear();
    eng.trafficAgents = [];

    const roadMat = new THREE.MeshStandardMaterial({ map: tex.avenue, roughness: 0.92 });
    const trafficMatWarm = new THREE.MeshBasicMaterial({ color: 0xffe49e });
    const trafficMatTail = new THREE.MeshBasicMaterial({ color: 0xe36b4b });

    const addTrafficLine = (ax: number, az: number, bx: number, bz: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const dot = new THREE.Mesh(
          new THREE.BoxGeometry(0.024, 0.012, 0.014),
          i % 2 === 0 ? trafficMatWarm : trafficMatTail
        );
        dot.position.set(ax, 0.024, az);
        eng.trafficGroup.add(dot);
        eng.trafficAgents.push({
          mesh: dot,
          ax,
          az,
          bx,
          bz,
          t: (i / count + Math.random() * 0.2) % 1,
          speed: 0.08 + (i % 3) * 0.02,
        });
      }
    };

    for (const b of Object.values(grid.cells)) {
      if (isRuinType(b.type)) continue;
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);

      // East-West avenue corridor between adjacent blocks (North/South running street!)
      if (hasRoadConnection(grid, b.position, { row: 0, col: 1 })) {
        const ax = wx + TILE_PITCH / 2;
        const street = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, TILE_PITCH), roadMat);
        street.position.set(ax, 0.008, wz);
        street.receiveShadow = true;
        eng.roadsGroup.add(street);

        // Street lamp & avenue tree along the boulevard
        addMicroLamp(eng.roadsGroup, ax - 0.075, 0.014, wz - 0.26, pal.iron, pal.lanternGlow);
        addMicroLamp(eng.roadsGroup, ax + 0.075, 0.014, wz + 0.26, pal.iron, pal.lanternGlow);
        addTrafficLine(ax - 0.022, wz - 0.48, ax - 0.022, wz + 0.48, 2);
      }

      // North-South avenue corridor between vertically adjacent blocks (East/West running street!)
      if (hasRoadConnection(grid, b.position, { row: 1, col: 0 })) {
        const az = wz + TILE_PITCH / 2;
        const street = new THREE.Mesh(new THREE.BoxGeometry(TILE_PITCH, 0.014, 0.16), roadMat);
        street.position.set(wx, 0.008, az);
        street.receiveShadow = true;
        eng.roadsGroup.add(street);

        addMicroLamp(eng.roadsGroup, wx - 0.26, 0.014, az - 0.075, pal.iron, pal.lanternGlow);
        addMicroLamp(eng.roadsGroup, wx + 0.26, 0.014, az + 0.075, pal.iron, pal.lanternGlow);
        addTrafficLine(wx - 0.48, az + 0.022, wx + 0.48, az + 0.022, 2);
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
  }, [grid, cityStyle, pendingDraft, timeOfDay]);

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
      eng.constructionGroup.position.set(wx, 0, wz);
      return;
    }

    if (eng.constructionGroup) eng.overlayGroup.remove(eng.constructionGroup);

    const mesh = createConstructionSiteMesh(constructionProgress, cityStyle);
    const [wx, wz] = tileWorldPos(constructionSite.row, constructionSite.col, grid.size);
    mesh.position.set(wx, 0, wz);
    const mood = LIGHTING_MOODS[timeOfDay];
    syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
    eng.overlayGroup.add(mesh);
    eng.constructionGroup = mesh;
    eng.lastConstructionBucket = bucket;
  }, [constructionSite, constructionProgress, isTimerRunning, grid, cityStyle, timeOfDay]);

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
    eng.selectionRing.position.set(wx, 0.04, wz);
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

    eng.nightGlowLight.intensity = mood.showStars ? 2.4 : 0;
    eng.birdsGroup.visible = !mood.showStars;
    eng.firefliesGroup.visible = mood.showStars;

    eng.cloudsGroup.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.color.setHex(mood.cloudColor);
        child.material.opacity = mood.cloudOpacity * 0.82;
      }
    });

    if (eng.starsPoints.material instanceof THREE.PointsMaterial) {
      eng.starsPoints.material.opacity = mood.showStars ? 0.85 : 0;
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

  // ─── Re-sync ghost when player switches blueprint or style ─────────────────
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
    const ghost = createGhostMesh(pendingDraft.selectedType, synergies.length > 0, cityStyle);
    const [wx, wz] = tileWorldPos(pos.row, pos.col, grid.size);
    ghost.position.set(wx, 0.055, wz);
    eng.overlayGroup.add(ghost);
    eng.ghostGroup = ghost;
  }, [pendingDraft?.selectedType, pendingDraft, grid, cityStyle]);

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
      aria-label="Interactive 3D 1:500 floating city diorama"
    />
  );
});
