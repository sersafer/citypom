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
  AmbientSoundscape,
  Building,
  CaptureAnglePreset,
  CustomCameraSpec,
  GridState,
  PendingDraft,
  Position,
  Season,
  TimeOfDay,
} from "@/lib/types";
import { isRuinType } from "@/lib/buildings";
import { cellKey, evaluateSynergiesAt } from "@/lib/gameLogic";
import {
  findBestOrientation,
  getBoundaryLinkType,
  isNaturalWaterBlock,
  resolveLocalBlockContext,
} from "@/lib/topology";
import { EUROPEAN_PALETTE, LIGHTING_MOODS } from "./palette";
import { getEuropeanTextures } from "./textures";
import {
  AVENUE_TOP_Y,
  BLOCK_SLAB_TOP_Y,
  ROAD_CURB_Y,
  WATER_SURFACE_Y,
  setActiveRenderSeason,
} from "./blockPrimitives";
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
  capturePostcard: (
    preset?: CaptureAnglePreset,
    custom?: CustomCameraSpec
  ) => string | null;
  getCurrentCameraAngles: () => CustomCameraSpec;
  resetCamera: () => void;
  focusTile: (pos: Position) => void;
}

interface Props {
  grid: GridState;
  timeOfDay: TimeOfDay;
  season: Season;
  ambient: AmbientSoundscape;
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
    targetY: -0.35,
  };
}

/** Disposes geometries and materials of a subtree while preserving shared cached canvas textures. */
function disposeSubtree(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
      if (obj.geometry) geometries.add(obj.geometry);
      const mat = obj.material;
      if (Array.isArray(mat)) {
        for (const m of mat) materials.add(m);
      } else if (mat) {
        materials.add(mat);
      }
    }
  });

  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
}

function clearAndDisposeGroup(group: THREE.Group): void {
  for (const child of [...group.children]) {
    disposeSubtree(child);
  }
  group.clear();
}

interface WeatherParticle {
  mesh: THREE.Mesh;
  speedY: number;
  driftX: number;
  driftZ: number;
  spin: number;
  phase: number;
  span: number;
}

export const IslandDiorama = forwardRef<IslandDioramaHandle, Props>(function IslandDiorama(
  {
    grid,
    timeOfDay,
    season,
    ambient,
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
    season,
    ambient,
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
    season,
    ambient,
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
    controls: OrbitControls;
    islandRoot: THREE.Group;
    terrainGroup: THREE.Group;
    tilesGroup: THREE.Group;
    roadsGroup: THREE.Group;
    trafficGroup: THREE.Group;
    buildingsGroup: THREE.Group;
    overlayGroup: THREE.Group;
    synergyArcsGroup: THREE.Group;
    weatherGroup: THREE.Group;
    cloudsGroup: THREE.Group;
    birdsGroup: THREE.Group;
    firefliesGroup: THREE.Group;
    starsPoints: THREE.Points;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    nightGlowLight: THREE.PointLight;
    tileMeshes: Map<string, THREE.Mesh>;
    buildingMeshes: Map<string, { id: string; sig: string; group: THREE.Group }>;
    animatedBuildingIds: Set<string>;
    trafficAgents: TrafficAgent[];
    weatherParticles: WeatherParticle[];
    hoveredKey: string | null;
    ghostGroup: THREE.Group | null;
    ghostRing: THREE.LineLoop | null;
    constructionGroup: THREE.Group | null;
    lastConstructionBucket: number;
    selectionRing: THREE.LineLoop;
    dustPuffs: DustPuff[];
    dropAnims: DropAnim[];
    dustGroup: THREE.Group;
    builtTerrainSig: string;
  } | null>(null);

  const spawnDustBurst = (x: number, z: number, color = 0xf0e9dc) => {
    const eng = engineRef.current;
    if (!eng) return;
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 0.5 + Math.random() * 0.55;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.042 + Math.random() * 0.025, 0),
        new THREE.MeshStandardMaterial({
          color,
          transparent: true,
          opacity: 0.72,
          roughness: 1,
        })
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

  /** Draws luminous 3D curved synergy arcs + partner rings connecting `origin` to its exact synergy partner tiles */
  const renderSynergyArcs = (
    origin: Position | null,
    partnerKeys: string[],
    accentColor = 0x52c788
  ) => {
    const eng = engineRef.current;
    if (!eng) return;
    clearAndDisposeGroup(eng.synergyArcsGroup);
    if (!origin || partnerKeys.length === 0) return;

    const size = propsRef.current.grid.size;
    const [ox, oz] = tileWorldPos(origin.row, origin.col, size);
    const arcMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.78,
    });
    const dotMat = new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.92,
    });

    const uniqueKeys = Array.from(new Set(partnerKeys));
    for (const key of uniqueKeys) {
      const [pr, pc] = key.split(",").map(Number);
      if (!Number.isInteger(pr) || !Number.isInteger(pc)) continue;
      const [px, pz] = tileWorldPos(pr, pc, size);

      const start = new THREE.Vector3(ox, 0.16, oz);
      const end = new THREE.Vector3(px, 0.16, pz);
      const mid = new THREE.Vector3((ox + px) / 2, 0.72, (oz + pz) / 2);
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.012, 6, false), arcMat);
      tube.userData.noShadow = true;
      eng.synergyArcsGroup.add(tube);

      // Luminous jewel node at arc apex
      const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), dotMat);
      jewel.position.copy(curve.getPoint(0.5));
      jewel.userData.noShadow = true;
      jewel.userData.animType = "beacon";
      eng.synergyArcsGroup.add(jewel);

      // Highlight square frame around each contributing neighbor
      const ring = createSharpSquareOutline(0.49, accentColor);
      ring.position.set(px, 0.044, pz);
      eng.synergyArcsGroup.add(ring);
    }
  };

  useImperativeHandle(ref, () => ({
    getCurrentCameraAngles: () => {
      const eng = engineRef.current;
      const { dist: baseDist, targetY } = getCameraFraming(propsRef.current.grid.size);
      if (!eng) return { azimuthDeg: 45, elevationDeg: 34, zoom: 1 };
      const rel = eng.perspCam.position.clone().sub(new THREE.Vector3(0, targetY, 0));
      const r = Math.max(0.1, rel.length());
      const az = ((Math.atan2(rel.x, rel.z) * 180) / Math.PI + 360) % 360;
      const el = Math.max(12, Math.min(84, (Math.asin(Math.max(-1, Math.min(1, rel.y / r))) * 180) / Math.PI));
      const baseR = baseDist * 1.24;
      const zoom = Math.max(0.6, Math.min(1.8, baseR / r));
      return {
        azimuthDeg: Math.round(az),
        elevationDeg: Math.round(el),
        zoom: Number(zoom.toFixed(2)),
      };
    },
    capturePostcard: (preset: CaptureAnglePreset = "current", custom?: CustomCameraSpec) => {
      const eng = engineRef.current;
      if (!eng) return null;

      const prevPos = eng.perspCam.position.clone();
      const prevTarget = eng.controls.target.clone();
      const prevSelVis = eng.selectionRing.visible;
      const prevOverlayVis = eng.overlayGroup.visible;

      // Hide transient UI outlines & synergy arcs for museum-clean prints
      const prevArcsVis = eng.synergyArcsGroup.visible;
      eng.selectionRing.visible = false;
      eng.overlayGroup.visible = false;
      eng.synergyArcsGroup.visible = false;

      if (preset !== "current") {
        const { dist: baseDist, targetY } = getCameraFraming(propsRef.current.grid.size);
        let azDeg = 45;
        let elDeg = 34;
        let zoom = 1.0;
        let aimY = targetY;

        if (preset === "classic") {
          azDeg = 45;
          elDeg = 34;
          zoom = 1.0;
        } else if (preset === "topdown") {
          azDeg = 45;
          elDeg = 82;
          zoom = 1.05;
          aimY = 0;
        } else if (preset === "skyline") {
          azDeg = 36;
          elDeg = 14;
          zoom = 0.92;
          aimY = 0.12;
        } else if (preset === "reverse") {
          azDeg = 225;
          elDeg = 34;
          zoom = 1.0;
        } else if (preset === "free" && custom) {
          azDeg = custom.azimuthDeg;
          elDeg = custom.elevationDeg;
          zoom = Math.max(0.55, Math.min(1.9, custom.zoom));
          aimY = elDeg < 22 ? 0.08 : targetY;
        }

        const az = (azDeg * Math.PI) / 180;
        const el = (elDeg * Math.PI) / 180;
        const r = (baseDist * 1.24) / zoom;
        eng.perspCam.position.set(
          Math.sin(az) * Math.cos(el) * r,
          aimY + Math.sin(el) * r,
          Math.cos(az) * Math.cos(el) * r
        );
        eng.perspCam.lookAt(0, aimY, 0);
        eng.perspCam.updateMatrixWorld();
      }

      eng.renderer.render(eng.scene, eng.perspCam);
      const dataUrl = eng.renderer.domElement.toDataURL("image/png");

      // Synchronously restore live camera & overlays (zero visible flicker!)
      eng.perspCam.position.copy(prevPos);
      eng.perspCam.lookAt(prevTarget);
      eng.controls.target.copy(prevTarget);
      eng.selectionRing.visible = prevSelVis;
      eng.overlayGroup.visible = prevOverlayVis;
      eng.synergyArcsGroup.visible = prevArcsVis;
      eng.renderer.render(eng.scene, eng.perspCam);
      return dataUrl;
    },
    resetCamera: () => {
      const eng = engineRef.current;
      if (!eng) return;
      const { dist, targetY } = getCameraFraming(propsRef.current.grid.size);
      const pos = new THREE.Vector3(dist * 0.78, dist * 0.62, dist * 0.78);
      eng.perspCam.position.copy(pos);
      eng.controls.target.set(0, targetY, 0);
      eng.controls.update();
    },
    focusTile: (tilePos: Position) => {
      const eng = engineRef.current;
      if (!eng) return;
      const size = propsRef.current.grid.size;
      const [wx, wz] = tileWorldPos(tilePos.row, tilePos.col, size);
      const focusDist = size === 3 ? 5.6 : size === 5 ? 7.2 : 8.4;
      eng.perspCam.position.set(wx + focusDist * 0.68, focusDist * 0.56, wz + focusDist * 0.68);
      eng.controls.target.set(wx * 0.55, 0.05, wz * 0.55);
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

    const { dist, targetY } = getCameraFraming(propsRef.current.grid.size);
    const startPos = new THREE.Vector3(dist * 0.78, dist * 0.62, dist * 0.78);

    const perspCam = new THREE.PerspectiveCamera(32, aspect, 0.1, 140);
    perspCam.position.copy(startPos);

    const controls = new OrbitControls(perspCam, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, targetY, 0);
    controls.minDistance = 4.2;
    controls.maxDistance = 22;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;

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

    const islandRoot = new THREE.Group();
    scene.add(islandRoot);

    const terrainGroup = new THREE.Group();
    const tilesGroup = new THREE.Group();
    const roadsGroup = new THREE.Group();
    const trafficGroup = new THREE.Group();
    const buildingsGroup = new THREE.Group();
    const overlayGroup = new THREE.Group();
    const synergyArcsGroup = new THREE.Group();
    const weatherGroup = new THREE.Group();
    const dustGroup = new THREE.Group();
    islandRoot.add(
      terrainGroup,
      tilesGroup,
      roadsGroup,
      trafficGroup,
      buildingsGroup,
      overlayGroup,
      synergyArcsGroup,
      weatherGroup,
      dustGroup
    );

    const selectionRing = createSharpSquareOutline(0.49, 0xcf4a22);
    selectionRing.visible = false;
    overlayGroup.add(selectionRing);

    // Atmospheric drifting clouds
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

    // Subtle circling birds in daytime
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

    // Warm night fireflies
    const firefliesGroup = new THREE.Group();
    const fireflyMat = new THREE.MeshBasicMaterial({
      color: 0xffe49c,
      transparent: true,
      opacity: 0.88,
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
    const starCount = 360;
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
        color: 0xfff5dc,
        size: 1.8,
        sizeAttenuation: false,
        transparent: true,
        opacity: mood.showStars ? 0.92 : 0,
      })
    );
    scene.add(starsPoints);

    engineRef.current = {
      renderer,
      scene,
      perspCam,
      controls,
      islandRoot,
      terrainGroup,
      tilesGroup,
      roadsGroup,
      trafficGroup,
      buildingsGroup,
      overlayGroup,
      synergyArcsGroup,
      weatherGroup,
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
      animatedBuildingIds: new Set(),
      trafficAgents: [],
      weatherParticles: [],
      hoveredKey: null,
      ghostGroup: null,
      ghostRing: null,
      constructionGroup: null,
      lastConstructionBucket: -1,
      selectionRing,
      dustPuffs: [],
      dropAnims: [],
      dustGroup,
      builtTerrainSig: "",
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
      raycaster.setFromCamera(pointer, eng.perspCam);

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
        disposeSubtree(eng.ghostGroup);
        eng.ghostGroup = null;
      }
      if (eng.ghostRing) {
        eng.overlayGroup.remove(eng.ghostRing);
        disposeSubtree(eng.ghostRing);
        eng.ghostRing = null;
      }

      const { pendingDraft: draft, grid: g, season: curSeason } = propsRef.current;
      if (!pos || !draft) {
        if (!propsRef.current.selectedPlot) clearAndDisposeGroup(eng.synergyArcsGroup);
        return;
      }

      const key = cellKey(pos.row, pos.col);
      const existing = g.cells[key];
      const placingRuin = isRuinType(draft.selectedType);
      const isRestore = Boolean(existing && isRuinType(existing.type) && !placingRuin);
      if (existing && !isRestore) {
        clearAndDisposeGroup(eng.synergyArcsGroup);
        return;
      }

      const synergies = evaluateSynergiesAt(g, pos, draft.selectedType, isRestore);
      const hasSynergy = synergies.length > 0;
      const [wx, wz] = tileWorldPos(pos.row, pos.col, g.size);

      const ghostVariant =
        draft.rotationOverride ?? findBestOrientation(g, pos, draft.selectedType);
      const localCtx = resolveLocalBlockContext(g, pos, draft.selectedType, ghostVariant);

      const ghost = createGhostMesh(
        draft.selectedType,
        hasSynergy,
        ghostVariant,
        localCtx,
        curSeason
      );
      ghost.position.set(wx, 0.03, wz);
      eng.overlayGroup.add(ghost);
      eng.ghostGroup = ghost;

      const ring = createSharpSquareOutline(0.5, hasSynergy ? 0x3eb879 : 0xcf4a22);
      ring.position.set(wx, 0.043, wz);
      eng.overlayGroup.add(ring);
      eng.ghostRing = ring;

      // Render glowing 3D arcs to every contributing synergy neighbor!
      const partnerKeys = synergies.flatMap((s) => s.partnerKeys ?? []);
      renderSynergyArcs(pos, partnerKeys, 0x52c788);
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
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // ─── Animation Loop ──────────────────────────────────────────────────────
    let rafId = 0;
    const clock = new THREE.Clock();
    const tmpPoint = new THREE.Vector3();
    const tmpTangent = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const eng = engineRef.current;
      if (!eng) return;

      eng.controls.update();

      islandRoot.position.y = Math.sin(elapsed * 0.55) * 0.032;

      const isBreezy = propsRef.current.ambient === "breeze";
      const windMult = isBreezy ? 2.15 : 1.0;

      // Drifting clouds (livelier when Breeze soundscape is active!)
      for (const child of cloudsGroup.children) {
        const r = child.userData.orbitRadius as number;
        const speed = (child.userData.orbitSpeed as number) * windMult;
        const nextAngle = (child.userData.orbitAngle as number) + speed * dt;
        child.userData.orbitAngle = nextAngle;
        child.position.x = Math.cos(nextAngle) * r;
        child.position.z = Math.sin(nextAngle) * r;
      }

      // Live 3D weather particles (Rain streaks, Winter snow, Autumn leaves)
      for (const wp of eng.weatherParticles) {
        wp.mesh.position.y -= wp.speedY * dt;
        wp.mesh.position.x += (wp.driftX * windMult + Math.sin(elapsed * 1.4 + wp.phase) * 0.14) * dt;
        wp.mesh.position.z += (wp.driftZ * windMult + Math.cos(elapsed * 1.2 + wp.phase) * 0.14) * dt;
        if (wp.spin !== 0) {
          wp.mesh.rotation.x += wp.spin * dt;
          wp.mesh.rotation.y += wp.spin * 0.7 * dt;
        }
        if (wp.mesh.position.y < 0.05) {
          wp.mesh.position.y = 3.2 + Math.random() * 1.4;
          wp.mesh.position.x = (Math.random() - 0.5) * wp.span;
          wp.mesh.position.z = (Math.random() - 0.5) * wp.span;
        }
      }

      // Gentle jewel pulse on 3D synergy arcs
      for (const child of eng.synergyArcsGroup.children) {
        if (child.userData.animType === "beacon") {
          child.scale.setScalar(0.92 + Math.sin(elapsed * 3.4) * 0.16);
          child.rotation.y = elapsed * 1.6;
        }
      }

      // Gliding daytime birds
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

      // Outer avenue micro-traffic
      for (const agent of eng.trafficAgents) {
        agent.t = (agent.t + agent.speed * dt) % 1;
        const ping = agent.t < 0.5 ? agent.t * 2 : (1 - agent.t) * 2;
        agent.mesh.position.x = agent.ax + (agent.bx - agent.ax) * ping;
        agent.mesh.position.z = agent.az + (agent.bz - agent.az) * ping;
      }

      // Internal neighborhood animations: curved road traffic, trams, roundabouts, fountains, smoke, trees!
      eng.buildingsGroup.traverse((obj) => {
        const anim = obj.userData.animType as string | undefined;
        if (!anim) return;

        if (anim === "curveAgent") {
          const curve = obj.userData.curve as THREE.CatmullRomCurve3;
          const speed = (obj.userData.speed as number) || 0.08;
          const phase = (obj.userData.phase as number) || 0;
          const yOff = (obj.userData.yOffset as number) || 0.048;
          const raw = (elapsed * speed + phase) % 1;
          const u = raw < 0.5 ? raw * 2 : (1 - raw) * 2;
          const uFinal = obj.userData.reverse ? 1 - u : u;
          const movingBackward = (raw >= 0.5) !== Boolean(obj.userData.reverse);
          curve.getPoint(uFinal, tmpPoint);
          curve.getTangent(uFinal, tmpTangent);
          if (movingBackward) tmpTangent.negate();
          obj.position.set(tmpPoint.x, yOff, tmpPoint.z);
          obj.rotation.y = Math.atan2(tmpTangent.x, tmpTangent.z);
        } else if (anim === "orbitAgent") {
          const r = (obj.userData.orbitR as number) || 0.24;
          const speed = (obj.userData.speed as number) || 0.6;
          const phase = (obj.userData.phase as number) || 0;
          const yOff = (obj.userData.yOffset as number) || 0.048;
          const a = elapsed * speed + phase;
          obj.position.set(Math.cos(a) * r, yOff, Math.sin(a) * r);
          obj.rotation.y = -a;
        } else if (anim === "waterfallMist") {
          const idx = (obj.userData.mistIdx as number) || 0;
          const cyc = (elapsed * 1.05 + idx * 0.25) % 1;
          obj.position.y = -0.06 - cyc * 0.56;
          obj.scale.setScalar(0.35 + Math.sin(cyc * Math.PI) * 0.85);
        } else if (anim === "water") {
          obj.scale.y = 0.88 + Math.sin(elapsed * 6.5) * 0.14;
        } else if (anim === "sway") {
          const phase = (obj.userData.phase as number) || 0;
          obj.rotation.z = Math.sin(elapsed * (isBreezy ? 2.5 : 1.4) + phase) * (isBreezy ? 0.048 : 0.022);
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
        } else if (anim === "waterwheel") {
          obj.rotation.x = elapsed * 1.45;
        } else if (anim === "funicular") {
          const pStart = obj.userData.pStart as THREE.Vector3;
          const pEnd = obj.userData.pEnd as THREE.Vector3;
          const cyc = (elapsed * 0.11) % 1;
          const tri = cyc < 0.5 ? cyc * 2 : (1 - cyc) * 2;
          const clamped = Math.max(0, Math.min(1, (tri - 0.12) / 0.76));
          const s = clamped * clamped * (3 - 2 * clamped);
          // Car already carries the track's exact LOCAL quaternion — lerp cleanly along the rails!
          obj.position.lerpVectors(pStart, pEnd, s);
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
          disposeSubtree(puff.mesh);
          eng.dustPuffs.splice(i, 1);
        }
      }

      renderer.render(scene, eng.perspCam);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      disposeSubtree(scene);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
  }, []);

  // ─── Rebuild Refined Floating Island whenever grid.size or season changes ──
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const size = grid.size;
    const terrainSig = `${size}:${season}`;
    if (eng.builtTerrainSig === terrainSig) return;
    const prevSize = eng.builtTerrainSig ? Number(eng.builtTerrainSig.split(":")[0]) : 0;
    eng.builtTerrainSig = terrainSig;

    setActiveRenderSeason(season);
    const tex = getEuropeanTextures(season);
    const pal = EUROPEAN_PALETTE;
    clearAndDisposeGroup(eng.terrainGroup);
    clearAndDisposeGroup(eng.tilesGroup);
    eng.tileMeshes.clear();
    eng.hoveredKey = null;

    const innerSpan = size * TILE_PITCH;
    const span = innerSpan + 0.62;
    const halfS = span / 2;

    const meadowTop = new THREE.Mesh(
      new THREE.BoxGeometry(span, 0.2, span),
      new THREE.MeshStandardMaterial({ map: tex.meadow, roughness: 0.92 })
    );
    meadowTop.position.y = -0.1;
    meadowTop.receiveShadow = true;
    meadowTop.castShadow = true;
    eng.terrainGroup.add(meadowTop);

    const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.88 });
    const rimT = 0.08;
    // Coping top at y = +0.019 (< WATER_SURFACE_Y 0.023) so cliff waterfall spillways pour uninterrupted over the rim!
    const northRim = new THREE.Mesh(new THREE.BoxGeometry(span + 0.05, 0.11, rimT), stoneMat);
    northRim.position.set(0, -0.036, -halfS);
    northRim.receiveShadow = true;
    northRim.castShadow = true;
    const southRim = northRim.clone();
    southRim.position.z = halfS;
    const westRim = new THREE.Mesh(new THREE.BoxGeometry(rimT, 0.11, span + 0.05), stoneMat);
    westRim.position.set(-halfS, -0.036, 0);
    westRim.receiveShadow = true;
    westRim.castShadow = true;
    const eastRim = westRim.clone();
    eastRim.position.x = halfS;
    eng.terrainGroup.add(northRim, southRim, westRim, eastRim);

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

    const edge = halfS - 0.14;
    addMicroPine(eng.terrainGroup, -edge, 0.01, -edge, 1.05, pal.treeDark);
    addMicroTree(eng.terrainGroup, -edge + 0.16, 0.01, -edge + 0.02, 0.88, pal.treeMid);
    addMicroTree(eng.terrainGroup, edge, 0.01, -edge, 0.95, pal.blossom);
    addMicroPine(eng.terrainGroup, -edge, 0.01, edge, 0.95, pal.treeDark);
    addMicroTree(eng.terrainGroup, edge, 0.01, edge, 0.9, pal.treeLight);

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

    if (prevSize !== size) {
      const { dist, targetY } = getCameraFraming(size);
      const pos = new THREE.Vector3(dist * 0.78, dist * 0.62, dist * 0.78);
      eng.perspCam.position.copy(pos);
      eng.controls.target.set(0, targetY, 0);
      eng.controls.update();
    }
  }, [grid.size, season]);

  // ─── Sync Live 3D Weather (Rain streaks, Winter snow, Autumn falling leaves) ──
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    clearAndDisposeGroup(eng.weatherGroup);
    eng.weatherParticles = [];

    const span = grid.size * TILE_PITCH + 0.9;
    if (ambient === "rain") {
      const rainGeo = new THREE.BoxGeometry(0.006, 0.16, 0.006);
      const rainMat = new THREE.MeshBasicMaterial({
        color: 0xcbe2f0,
        transparent: true,
        opacity: 0.45,
      });
      for (let i = 0; i < 85; i++) {
        const drop = new THREE.Mesh(rainGeo, rainMat);
        drop.position.set(
          (Math.random() - 0.5) * span,
          0.2 + Math.random() * 4.2,
          (Math.random() - 0.5) * span
        );
        drop.rotation.z = 0.08;
        drop.userData.noShadow = true;
        eng.weatherGroup.add(drop);
        eng.weatherParticles.push({
          mesh: drop,
          speedY: 3.4 + Math.random() * 1.4,
          driftX: -0.25,
          driftZ: 0.08,
          spin: 0,
          phase: Math.random() * Math.PI * 2,
          span,
        });
      }
    } else if (season === "winter") {
      const snowGeo = new THREE.DodecahedronGeometry(0.016, 0);
      const snowMat = new THREE.MeshBasicMaterial({
        color: 0xf4f8fc,
        transparent: true,
        opacity: 0.78,
      });
      for (let i = 0; i < 65; i++) {
        const flake = new THREE.Mesh(snowGeo, snowMat);
        flake.position.set(
          (Math.random() - 0.5) * span,
          0.2 + Math.random() * 4.0,
          (Math.random() - 0.5) * span
        );
        flake.userData.noShadow = true;
        eng.weatherGroup.add(flake);
        eng.weatherParticles.push({
          mesh: flake,
          speedY: 0.36 + Math.random() * 0.22,
          driftX: 0.08,
          driftZ: 0.05,
          spin: 0.8,
          phase: Math.random() * Math.PI * 2,
          span,
        });
      }
    } else if (season === "autumn") {
      const leafGeo = new THREE.BoxGeometry(0.028, 0.005, 0.018);
      const leafMats = [
        new THREE.MeshBasicMaterial({ color: 0xc96b38, transparent: true, opacity: 0.85 }),
        new THREE.MeshBasicMaterial({ color: 0xd9a145, transparent: true, opacity: 0.85 }),
        new THREE.MeshBasicMaterial({ color: 0xa64d32, transparent: true, opacity: 0.82 }),
      ];
      for (let i = 0; i < 32; i++) {
        const leaf = new THREE.Mesh(leafGeo, leafMats[i % leafMats.length]);
        leaf.position.set(
          (Math.random() - 0.5) * span,
          0.2 + Math.random() * 3.8,
          (Math.random() - 0.5) * span
        );
        leaf.userData.noShadow = true;
        eng.weatherGroup.add(leaf);
        eng.weatherParticles.push({
          mesh: leaf,
          speedY: 0.32 + Math.random() * 0.18,
          driftX: 0.16,
          driftZ: 0.1,
          spin: 2.2 + Math.random(),
          phase: Math.random() * Math.PI * 2,
          span,
        });
      }
    }
  }, [ambient, season, grid.size]);

  // ─── Sync 40 European Neighborhoods, Topologically Coherent Avenues, Bridges & Waterways ─
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const tex = getEuropeanTextures(season);
    const pal = EUROPEAN_PALETTE;
    const mood = LIGHTING_MOODS[propsRef.current.timeOfDay];
    const desiredKeys = new Set(Object.keys(grid.cells));

    // Precompute full local context (edges + adjacent avenues) so every neighbor adapts live (Townscaper-style!)
    const ctxCache = new Map<
      string,
      { sig: string; ctx: ReturnType<typeof resolveLocalBlockContext> }
    >();
    for (const key of desiredKeys) {
      const b = grid.cells[key];
      const ctx = resolveLocalBlockContext(grid, b.position, b.type, b.variant);
      const e = ctx.edges;
      const a = ctx.hasAvenue;
      const sig = `${grid.size}:${season}:${b.type}:${b.variant}:${e.N},${e.E},${e.S},${e.W}|${a.N ? 1 : 0}${a.E ? 1 : 0}${a.S ? 1 : 0}${a.W ? 1 : 0}`;
      ctxCache.set(key, { sig, ctx });
    }

    for (const [key, entry] of eng.buildingMeshes.entries()) {
      const current: Building | undefined = grid.cells[key];
      const cached = ctxCache.get(key);
      if (!current || current.id !== entry.id || !cached || cached.sig !== entry.sig) {
        eng.buildingsGroup.remove(entry.group);
        disposeSubtree(entry.group);
        eng.buildingMeshes.delete(key);
      }
    }

    for (const key of desiredKeys) {
      const b = grid.cells[key];
      if (eng.buildingMeshes.has(key)) continue;

      const { sig, ctx } = ctxCache.get(key)!;
      const mesh = createBuildingMesh(b.type, b.variant, ctx, season);
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);
      mesh.position.set(wx, 0, wz);
      syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
      eng.buildingsGroup.add(mesh);
      eng.buildingMeshes.set(key, { id: b.id, sig, group: mesh });

      if (Date.now() - b.placedAt < 2500 && !eng.animatedBuildingIds.has(b.id)) {
        eng.animatedBuildingIds.add(b.id);
        eng.dropAnims.push({ group: mesh, age: 0, duration: 0.45 });
        spawnDustBurst(wx, wz, isRuinType(b.type) ? 0xb5aba0 : 0xf2ece0);
      }
    }

    // Rebuild topologically coherent boundary seams:
    //  - Unified road height (AVENUE_TOP_Y = 0.0355) flush with internal roads (0.0362)!
    //  - Properly oriented lane dashes (never sideways!) + plain asphalt intersection pads!
    //  - Rounded curbed cul-de-sac turnaround bulbs at outer degree-1 street endings (ZERO cut-off asphalt!)
    clearAndDisposeGroup(eng.roadsGroup);
    clearAndDisposeGroup(eng.trafficGroup);
    eng.trafficAgents = [];

    const roadDashedMat = new THREE.MeshStandardMaterial({ map: tex.avenue, roughness: 0.92 });
    const roadPlainMat = new THREE.MeshStandardMaterial({
      map: tex.asphaltPlain,
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stone, roughness: 0.88 });
    const meadowMat = new THREE.MeshStandardMaterial({ map: tex.meadow, roughness: 0.92 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: pal.water,
      roughness: 0.14,
      metalness: 0.16,
    });
    const trafficMatWarm = new THREE.MeshBasicMaterial({ color: 0xffe9aa });
    const trafficMatTail = new THREE.MeshBasicMaterial({ color: 0xe87150 });

    const addTrafficLine = (ax: number, az: number, bx: number, bz: number, count: number) => {
      const isNS = Math.abs(bz - az) > Math.abs(bx - ax);
      const carW = isNS ? 0.017 : 0.024;
      const carD = isNS ? 0.024 : 0.017;
      for (let i = 0; i < count; i++) {
        const dot = new THREE.Mesh(
          new THREE.BoxGeometry(carW, 0.013, carD),
          i % 2 === 0 ? trafficMatWarm : trafficMatTail
        );
        dot.position.set(ax, AVENUE_TOP_Y + 0.008, az);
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

    interface AvenueSeg {
      axis: "NS" | "EW"; // NS runs along Z (east seam of a tile); EW runs along X (south seam)
      cx: number;
      cz: number;
      startKey: string;
      endKey: string;
    }

    const avenueSegs: AvenueSeg[] = [];
    const cornerNodes = new Map<string, { x: number; z: number; degree: number }>();
    const cornerKey = (x: number, z: number) => `${x.toFixed(2)},${z.toFixed(2)}`;
    const bumpCorner = (cx: number, cz: number): string => {
      const k = cornerKey(cx, cz);
      const prev = cornerNodes.get(k);
      if (prev) prev.degree++;
      else cornerNodes.set(k, { x: cx, z: cz, degree: 1 });
      return k;
    };

    for (const b of Object.values(grid.cells)) {
      if (isRuinType(b.type)) continue;
      const [wx, wz] = tileWorldPos(b.position.row, b.position.col, grid.size);

      // ── Shared EAST seam (between col and col+1) ───────────────────────────
      const linkE = getBoundaryLinkType(grid, b.position, "E");
      const ex = wx + TILE_PITCH / 2;

      if (linkE === "water-channel") {
        const nbE = grid.cells[cellKey(b.position.row, b.position.col + 1)];
        const bothNatural = Boolean(nbE && isNaturalWaterBlock(b.type) && isNaturalWaterBlock(nbE.type));
        // Continuous sunken waterway flush at WATER_SURFACE_Y (0.023) with ZERO asphalt!
        const bed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.2), stoneMat);
        bed.position.set(ex, 0.004, wz);
        const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.185), waterMat);
        ch.rotation.x = -Math.PI / 2;
        ch.position.set(ex, WATER_SURFACE_Y, wz);
        ch.receiveShadow = true;
        eng.roadsGroup.add(bed, ch);

        if (bothNatural) {
          // Lush green meadow banks seamlessly joining two natural river parks!
          const bankN = new THREE.Mesh(new THREE.BoxGeometry(0.15, BLOCK_SLAB_TOP_Y, 0.34), meadowMat);
          bankN.position.set(ex, BLOCK_SLAB_TOP_Y / 2, wz - 0.26);
          bankN.receiveShadow = true;
          const bankS = bankN.clone();
          bankS.position.z = wz + 0.26;
          eng.roadsGroup.add(bankN, bankS);
        } else {
          // Crisp limestone canal embankment walls joining urban canals/harbors!
          const curbN = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.034, 0.028), stoneMat);
          curbN.position.set(ex, 0.017, wz - 0.105);
          const curbS = curbN.clone();
          curbS.position.z = wz + 0.105;
          eng.roadsGroup.add(curbN, curbS);
        }
      } else if (linkE === "avenue") {
        const startKey = bumpCorner(ex, wz - TILE_PITCH / 2);
        const endKey = bumpCorner(ex, wz + TILE_PITCH / 2);
        avenueSegs.push({ axis: "NS", cx: ex, cz: wz, startKey, endKey });
      }

      // ── Shared SOUTH seam (between row and row+1) ──────────────────────────
      const linkS = getBoundaryLinkType(grid, b.position, "S");
      const sz = wz + TILE_PITCH / 2;

      if (linkS === "water-channel") {
        const nbS = grid.cells[cellKey(b.position.row + 1, b.position.col)];
        const bothNatural = Boolean(nbS && isNaturalWaterBlock(b.type) && isNaturalWaterBlock(nbS.type));
        const bed = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.008, 0.18), stoneMat);
        bed.position.set(wx, 0.004, sz);
        const ch = new THREE.Mesh(new THREE.PlaneGeometry(0.185, 0.18), waterMat);
        ch.rotation.x = -Math.PI / 2;
        ch.position.set(wx, WATER_SURFACE_Y, sz);
        ch.receiveShadow = true;
        eng.roadsGroup.add(bed, ch);

        if (bothNatural) {
          const bankW = new THREE.Mesh(new THREE.BoxGeometry(0.34, BLOCK_SLAB_TOP_Y, 0.15), meadowMat);
          bankW.position.set(wx - 0.26, BLOCK_SLAB_TOP_Y / 2, sz);
          bankW.receiveShadow = true;
          const bankE = bankW.clone();
          bankE.position.x = wx + 0.26;
          eng.roadsGroup.add(bankW, bankE);
        } else {
          const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.034, 0.16), stoneMat);
          curbW.position.set(wx - 0.105, 0.017, sz);
          const curbE = curbW.clone();
          curbE.position.x = wx + 0.105;
          eng.roadsGroup.add(curbW, curbE);
        }
      } else if (linkS === "avenue") {
        const startKey = bumpCorner(wx - TILE_PITCH / 2, sz);
        const endKey = bumpCorner(wx + TILE_PITCH / 2, sz);
        avenueSegs.push({ axis: "EW", cx: wx, cz: sz, startKey, endKey });
      }
    }

    const addAvenueEndBulb = (bx: number, bz: number, outDirX: number, outDirZ: number) => {
      const bulb = new THREE.Group();
      bulb.position.set(bx, 0, bz);
      const curbH = ROAD_CURB_Y - 0.0006;
      const curbDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.102, curbH, 18), stoneMat);
      curbDisk.position.y = curbH / 2;
      bulb.add(curbDisk);

      const diskH = AVENUE_TOP_Y + 0.0008;
      const roadDisk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.082, diskH, 18),
        roadPlainMat
      );
      roadDisk.position.y = diskH / 2;
      roadDisk.receiveShadow = true;
      bulb.add(roadDisk);

      const baseAngle = Math.atan2(outDirX, outDirZ);
      for (const da of [-0.6, 0, 0.6]) {
        const a = baseAngle + da;
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.028, 6), stoneMat);
        bollard.position.set(Math.sin(a) * 0.086, AVENUE_TOP_Y + 0.014, Math.cos(a) * 0.086);
        bulb.add(bollard);
      }
      eng.roadsGroup.add(bulb);
    };

    // Render every perimeter avenue segment with exact endpoint adaptation:
    //  - Connected corner (degree >= 2): extends all the way to ±0.50 into the plain-asphalt intersection pad!
    //  - Outer dead-end (degree === 1): trims to ±0.40 and terminates in a rounded curbed turnaround bulb!
    for (const seg of avenueSegs) {
      const startDeg = cornerNodes.get(seg.startKey)?.degree ?? 1;
      const endDeg = cornerNodes.get(seg.endKey)?.degree ?? 1;
      const startExt = startDeg >= 2 ? 0.5 : 0.4;
      const endExt = endDeg >= 2 ? 0.5 : 0.4;
      const segLen = startExt + endExt;
      const offset = (endExt - startExt) / 2;

      const curbMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.168, ROAD_CURB_Y, segLen),
        stoneMat
      );
      const roadMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, AVENUE_TOP_Y, segLen),
        roadDashedMat
      );
      roadMesh.receiveShadow = true;

      if (seg.axis === "NS") {
        curbMesh.position.set(seg.cx, ROAD_CURB_Y / 2, seg.cz + offset);
        roadMesh.position.set(seg.cx, AVENUE_TOP_Y / 2, seg.cz + offset);
        eng.roadsGroup.add(curbMesh, roadMesh);

        addMicroLamp(eng.roadsGroup, seg.cx - 0.078, ROAD_CURB_Y, seg.cz - 0.24);
        addMicroLamp(eng.roadsGroup, seg.cx + 0.078, ROAD_CURB_Y, seg.cz + 0.24);
        addTrafficLine(seg.cx - 0.022, seg.cz - startExt + 0.06, seg.cx - 0.022, seg.cz + endExt - 0.06, 2);

        if (startDeg === 1) addAvenueEndBulb(seg.cx, seg.cz - startExt, 0, -1);
        if (endDeg === 1) addAvenueEndBulb(seg.cx, seg.cz + endExt, 0, 1);
      } else {
        // Rotate by 90° so lane dashes ALWAYS run parallel along the EW street!
        curbMesh.rotation.y = Math.PI / 2;
        roadMesh.rotation.y = Math.PI / 2;
        curbMesh.position.set(seg.cx + offset, ROAD_CURB_Y / 2, seg.cz);
        roadMesh.position.set(seg.cx + offset, AVENUE_TOP_Y / 2, seg.cz);
        eng.roadsGroup.add(curbMesh, roadMesh);

        addMicroLamp(eng.roadsGroup, seg.cx - 0.24, ROAD_CURB_Y, seg.cz - 0.078);
        addMicroLamp(eng.roadsGroup, seg.cx + 0.24, ROAD_CURB_Y, seg.cz + 0.078);
        addTrafficLine(seg.cx - startExt + 0.06, seg.cz + 0.022, seg.cx + endExt - 0.06, seg.cz + 0.022, 2);

        if (startDeg === 1) addAvenueEndBulb(seg.cx - startExt, seg.cz, -1, 0);
        if (endDeg === 1) addAvenueEndBulb(seg.cx + endExt, seg.cz, 1, 0);
      }
    }

    // Place crisp plain-asphalt curbed intersection pads wherever ≥2 avenue segments meet at a corner!
    // Degree === 2 (L-turns / straight joins) use exact-tangent circular bends (R=0.07 / curb R=0.084)
    // so outer L-turns curve smoothly instead of sticking out as pointy black squares!
    for (const c of cornerNodes.values()) {
      const bendCurbH = ROAD_CURB_Y - 0.0006;
      const bendPadH = AVENUE_TOP_Y + 0.0008;
      if (c.degree === 2) {
        const curbBend = new THREE.Mesh(
          new THREE.CylinderGeometry(0.084, 0.084, bendCurbH, 18),
          stoneMat
        );
        curbBend.position.set(c.x, bendCurbH / 2, c.z);

        const padBend = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.07, bendPadH, 18),
          roadPlainMat
        );
        padBend.position.set(c.x, bendPadH / 2, c.z);
        padBend.receiveShadow = true;
        eng.roadsGroup.add(curbBend, padBend);
      } else if (c.degree >= 3) {
        const curbPad = new THREE.Mesh(
          new THREE.BoxGeometry(0.172, bendCurbH, 0.172),
          stoneMat
        );
        curbPad.position.set(c.x, bendCurbH / 2, c.z);

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(0.144, bendPadH, 0.144),
          roadPlainMat
        );
        pad.position.set(c.x, bendPadH / 2, c.z);
        pad.receiveShadow = true;
        eng.roadsGroup.add(curbPad, pad);
      }
    }

    syncWindowEmissive(eng.roadsGroup, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
  }, [grid, season]);

  // ─── Clear ghost overlay & synergy arcs when draft ends ────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || pendingDraft) return;
    if (eng.ghostGroup) {
      eng.overlayGroup.remove(eng.ghostGroup);
      disposeSubtree(eng.ghostGroup);
      eng.ghostGroup = null;
    }
    if (eng.ghostRing) {
      eng.overlayGroup.remove(eng.ghostRing);
      disposeSubtree(eng.ghostRing);
      eng.ghostRing = null;
    }
    if (!selectedPlot) {
      clearAndDisposeGroup(eng.synergyArcsGroup);
    }
  }, [pendingDraft, selectedPlot]);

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
        disposeSubtree(eng.constructionGroup);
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

    if (eng.constructionGroup) {
      eng.overlayGroup.remove(eng.constructionGroup);
      disposeSubtree(eng.constructionGroup);
    }

    const mesh = createConstructionSiteMesh(constructionProgress, season);
    const [wx, wz] = tileWorldPos(constructionSite.row, constructionSite.col, grid.size);
    mesh.position.set(wx, 0, wz);
    const mood = LIGHTING_MOODS[timeOfDay];
    syncWindowEmissive(mesh, mood.windowEmissiveIntensity, mood.lanternEmissiveIntensity);
    eng.overlayGroup.add(mesh);
    eng.constructionGroup = mesh;
    eng.lastConstructionBucket = bucket;
  }, [constructionSite, constructionProgress, isTimerRunning, grid, timeOfDay, season]);

  // ─── Sync Selected Plot Outline & 3D Synergy Arcs ──────────────────────────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const plot = selectedPlot ?? (!isTimerRunning && !pendingDraft ? constructionSite : null);
    if (!plot) {
      eng.selectionRing.visible = false;
      if (!pendingDraft) clearAndDisposeGroup(eng.synergyArcsGroup);
      return;
    }
    const [wx, wz] = tileWorldPos(plot.row, plot.col, grid.size);
    eng.selectionRing.position.set(wx, 0.043, wz);
    eng.selectionRing.visible = true;

    // Show golden 3D synergy arcs when inspecting an already-built neighborhood!
    if (selectedPlot && !pendingDraft) {
      const b = grid.cells[cellKey(selectedPlot.row, selectedPlot.col)];
      if (b && !isRuinType(b.type)) {
        const synergies = evaluateSynergiesAt(grid, b.position, b.type, b.restoredFromRuin);
        const partnerKeys = synergies.flatMap((s) => s.partnerKeys ?? []);
        renderSynergyArcs(selectedPlot, partnerKeys, 0xe8b548);
      } else {
        clearAndDisposeGroup(eng.synergyArcsGroup);
      }
    }
  }, [selectedPlot, constructionSite, isTimerRunning, pendingDraft, grid]);

  // ─── Sync Time-of-Day Lighting ─────────────────────────────────────────────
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
      eng.starsPoints.material.opacity = mood.showStars ? 0.92 : 0;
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

  // ─── Re-sync ghost when player switches blueprint or rotates with [R] ──────
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng || !eng.hoveredKey || !pendingDraft) return;
    const [r, c] = eng.hoveredKey.split(",").map(Number);
    if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= grid.size || c < 0 || c >= grid.size) {
      eng.hoveredKey = null;
      return;
    }
    const pos = { row: r, col: c };
    const existing = grid.cells[eng.hoveredKey];
    const placingRuin = isRuinType(pendingDraft.selectedType);
    const isRestore = Boolean(existing && isRuinType(existing.type) && !placingRuin);
    if (existing && !isRestore) return;

    if (eng.ghostGroup) {
      eng.overlayGroup.remove(eng.ghostGroup);
      disposeSubtree(eng.ghostGroup);
      eng.ghostGroup = null;
    }
    if (eng.ghostRing) {
      eng.overlayGroup.remove(eng.ghostRing);
      disposeSubtree(eng.ghostRing);
      eng.ghostRing = null;
    }

    const synergies = evaluateSynergiesAt(grid, pos, pendingDraft.selectedType, isRestore);
    const hasSynergy = synergies.length > 0;
    const ghostVariant =
      pendingDraft.rotationOverride ??
      findBestOrientation(grid, pos, pendingDraft.selectedType);
    const localCtx = resolveLocalBlockContext(grid, pos, pendingDraft.selectedType, ghostVariant);
    const ghost = createGhostMesh(
      pendingDraft.selectedType,
      hasSynergy,
      ghostVariant,
      localCtx,
      season
    );
    const [wx, wz] = tileWorldPos(pos.row, pos.col, grid.size);
    ghost.position.set(wx, 0.055, wz);
    eng.overlayGroup.add(ghost);
    eng.ghostGroup = ghost;

    const ring = createSharpSquareOutline(0.5, hasSynergy ? 0x3eb879 : 0xcf4a22);
    ring.position.set(wx, 0.043, wz);
    eng.overlayGroup.add(ring);
    eng.ghostRing = ring;

    const partnerKeys = synergies.flatMap((s) => s.partnerKeys ?? []);
    renderSynergyArcs(pos, partnerKeys, 0x52c788);
  }, [pendingDraft?.selectedType, pendingDraft?.rotationOverride, pendingDraft, grid, season]);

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
      aria-label="Interactive 3D 1:500 European floating city diorama"
    />
  );
});
