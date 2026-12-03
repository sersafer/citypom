import * as THREE from "three";
import { Season } from "@/lib/types";
import { BlockContext, Cardinal, edgeConnectsRoad } from "@/lib/topology";
import { EUROPEAN_PALETTE, mapFoliageColorForSeason } from "./palette";
import { EuropeanTextureSet, FacadeTexturePair } from "./textures";

let activeRenderSeason: Season = "summer";

export function setActiveRenderSeason(season: Season): void {
  activeRenderSeason = season;
}

// ─── Unified City Elevation Constants (Clean separation prevents all Z-fighting) ──
export const BLOCK_SLAB_TOP_Y = 0.032;
export const ROAD_CURB_Y = 0.034;
export const PLAZA_LANE_Y = 0.0352;
export const AVENUE_TOP_Y = 0.0365;
export const INTERNAL_ROAD_Y = 0.0372;
export const WATER_BED_Y = 0.008;
export const WATER_SURFACE_Y = 0.023;

/** Exact perimeter asphalt outer edge is 0.460 (TILE_PITCH/2 - 0.07):
 *  - Cobblestone/plaza paths stop cleanly at 0.459 (never entering dark asphalt!)
 *  - Internal dark asphalt roads kiss 0.006 into the dark asphalt at 0.466 (never cutting across centerline dashes!)
 */
export const PLAZA_JUNCTION_EDGE = 0.459;
export const ROAD_JUNCTION_EDGE = 0.466;

// ─── Material Helpers (Unified European 1:500 Scale) ──────────────────────────

export function facadeMat(
  pair: FacadeTexturePair,
  roughness = 0.85,
  metalness = 0.04
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map: pair.map,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: pair.emissiveMap,
    emissiveIntensity: 0.72,
    roughness,
    metalness,
  });
  m.userData.isWindow = true;
  return m;
}

export function texMat(
  map: THREE.Texture,
  roughness = 0.86,
  metalness = 0.04
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map, roughness, metalness });
}

export function matte(
  color: number,
  roughness = 0.86,
  metalness = 0.04
): THREE.MeshStandardMaterial {
  const mapped = mapFoliageColorForSeason(color, activeRenderSeason);
  return new THREE.MeshStandardMaterial({ color: mapped, roughness, metalness, flatShading: true });
}

export function makeLanternMat(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(EUROPEAN_PALETTE.lanternGlow),
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  m.userData.isLantern = true;
  return m;
}

export function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh && !child.userData.noShadow) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

export function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  rotY = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rotY !== 0) mesh.rotation.y = rotY;
  parent.add(mesh);
  return mesh;
}

export function addBlockBase(
  parent: THREE.Object3D,
  tex: EuropeanTextureSet,
  grassTop = false
): void {
  const slabMat = grassTop ? texMat(tex.meadow, 0.92) : texMat(tex.plaza, 0.9);
  // 0.86 slab reaches ±0.43 — kissing the 0.14-wide perimeter avenue [0.43..0.57] with zero gap!
  addBox(parent, 0.86, 0.032, 0.86, 0, 0.016, 0, slabMat);
  addBox(parent, 0.88, 0.018, 0.88, 0, 0.009, 0, texMat(tex.stone, 0.88));
}

// ─── Sunken Hydrological Terrain & River Primitives ───────────────────────────

export function makeWaterMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: EUROPEAN_PALETTE.water,
    roughness: 0.14,
    metalness: 0.16,
  });
}

export function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function distToPolyline(px: number, pz: number, pts: Array<[number, number]>): number {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = distToSegment(px, pz, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Builds a TRUE carved sunken river/pond terrain mesh (22×22 grid over ±0.43) using `waterSDF`:
 *  - `waterSDF(x, z) < 0` → carved riverbed at `WATER_BED_Y` (0.008), submerged under `WATER_SURFACE_Y` (0.023)
 *  - `waterSDF(x, z) > 0` → raised meadow bank at `BLOCK_SLAB_TOP_Y` (0.032) casting real shadows onto the water!
 *  - Active water outlets (`waterDirs`) open cleanly at ±0.43 with a flush water tongue to ±0.505!
 */
export function addCarvedRiverBase(
  parent: THREE.Object3D,
  tex: EuropeanTextureSet,
  waterSDF: (x: number, z: number) => number,
  waterDirs: Cardinal[]
): void {
  const half = 0.43;
  const N = 22;
  const step = (half * 2) / N;

  const smoothstep = (e0: number, e1: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= N; iz++) {
    const z = -half + iz * step;
    for (let ix = 0; ix <= N; ix++) {
      const x = -half + ix * step;
      const d = waterSDF(x, z);
      const t = smoothstep(-0.022, 0.042, d);
      const y = WATER_BED_Y + t * (BLOCK_SLAB_TOP_Y - WATER_BED_Y);
      positions.push(x, y, z);
      uvs.push(ix / N, iz / N);
    }
  }

  for (let iz = 0; iz < N; iz++) {
    for (let ix = 0; ix < N; ix++) {
      const a = iz * (N + 1) + ix;
      const b = a + 1;
      const c = a + (N + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const terrain = new THREE.Mesh(geo, texMat(tex.meadow, 0.92));
  terrain.receiveShadow = true;
  terrain.castShadow = true;
  parent.add(terrain);

  // Subtle solid stone plinth base under the carved terrain (height 0.010, well below water surface 0.023)
  const stoneMat = texMat(tex.stone, 0.88);
  addBox(parent, 0.86, 0.01, 0.86, 0, 0.005, 0, stoneMat);

  // Clean outer rim strips on sides that do NOT have a water outlet so edges match standard blocks
  const hasDir = (dir: Cardinal) => waterDirs.includes(dir);
  if (!hasDir("N")) addBox(parent, 0.87, 0.026, 0.018, 0, 0.013, -0.431, stoneMat);
  if (!hasDir("S")) addBox(parent, 0.87, 0.026, 0.018, 0, 0.013, 0.431, stoneMat);
  if (!hasDir("W")) addBox(parent, 0.018, 0.026, 0.87, -0.431, 0.013, 0, stoneMat);
  if (!hasDir("E")) addBox(parent, 0.018, 0.026, 0.87, 0.431, 0.013, 0, stoneMat);

  // Single sunken water surface plane inside the carved basin (strictly inside ±0.425 so it never pokes through grass edges)
  const waterMat = makeWaterMaterial();
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.848, 0.848), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = WATER_SURFACE_Y;
  waterPlane.receiveShadow = true;
  parent.add(waterPlane);

  // Flush water outlet tongues extending smoothly to ±0.505 on every connected water/waterfall edge!
  for (const dir of waterDirs) {
    const isNS = dir === "N" || dir === "S";
    const sign = dir === "S" || dir === "E" ? 1 : -1;
    const tongue = new THREE.Mesh(
      new THREE.PlaneGeometry(isNS ? 0.18 : 0.09, isNS ? 0.09 : 0.18),
      waterMat
    );
    tongue.rotation.x = -Math.PI / 2;
    tongue.position.set(isNS ? 0 : sign * 0.462, WATER_SURFACE_Y, isNS ? sign * 0.462 : 0);
    tongue.receiveShadow = true;
    parent.add(tongue);
  }
}

/** Sculpted miniature European stone arched footbridge spanning cleanly across a sunken river/canal */
export function addArchedFootbridge(
  parent: THREE.Object3D,
  stoneMat: THREE.Material,
  x: number,
  z: number,
  rotY: number,
  span = 0.27
): void {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  b.rotation.y = rotY;

  // Gently arched 3-segment stone deck landing solidly on both dry banks (y = 0.032 → 0.052 → 0.032)
  addBox(b, 0.092, 0.016, span * 0.44, 0, 0.05, 0, stoneMat);
  const rampA = addBox(b, 0.09, 0.014, span * 0.34, 0, 0.04, -span * 0.34, stoneMat);
  rampA.rotation.x = 0.24;
  const rampB = addBox(b, 0.09, 0.014, span * 0.34, 0, 0.04, span * 0.34, stoneMat);
  rampB.rotation.x = -0.24;

  // Low twin limestone parapets + end posts
  for (const side of [-0.042, 0.042]) {
    addBox(b, 0.012, 0.022, span * 0.46, side, 0.066, 0, stoneMat);
    const pA = addBox(b, 0.012, 0.02, span * 0.34, side, 0.056, -span * 0.34, stoneMat);
    pA.rotation.x = 0.24;
    const pB = addBox(b, 0.012, 0.02, span * 0.34, side, 0.056, span * 0.34, stoneMat);
    pB.rotation.x = -0.24;
    addBox(b, 0.018, 0.028, 0.018, side, 0.046, -span * 0.48, stoneMat);
    addBox(b, 0.018, 0.028, 0.018, side, 0.046, span * 0.48, stoneMat);
  }
  parent.add(b);
}

/** Natural mossy limestone rockery springhead where a 1-branch stream bubbles to life! */
export function addSpringGrotto(
  parent: THREE.Object3D,
  stoneMat: THREE.Material,
  x: number,
  z: number,
  facingAngle: number
): void {
  const g = new THREE.Group();
  g.position.set(x, 0.024, z);
  g.rotation.y = facingAngle;

  const mossMat = matte(EUROPEAN_PALETTE.treeMid, 0.92);
  const rockSpecs: Array<[number, number, number, number]> = [
    [0, 0.036, -0.095, 0.068],
    [-0.075, 0.028, -0.065, 0.052],
    [0.075, 0.026, -0.06, 0.05],
    [-0.105, 0.018, -0.01, 0.038],
    [0.105, 0.018, -0.01, 0.036],
  ];
  for (const [rx, ry, rz, r] of rockSpecs) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stoneMat);
    rock.position.set(rx, ry, rz);
    rock.scale.set(1.15, 0.72, 1.0);
    g.add(rock);
  }
  const mossCap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 0), mossMat);
  mossCap.position.set(0, 0.068, -0.095);
  mossCap.scale.set(1.25, 0.45, 1.0);
  g.add(mossCap);

  // Subtle white spring ripple foam bubbling out of the rocks
  const foam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.042, 0.008, 10),
    new THREE.MeshStandardMaterial({
      color: EUROPEAN_PALETTE.waterFoam,
      transparent: true,
      opacity: 0.72,
      roughness: 0.5,
    })
  );
  foam.position.set(0, 0.002, -0.025);
  foam.userData.animType = "water";
  g.add(foam);

  parent.add(g);
}

export function addAO(
  parent: THREE.Object3D,
  tex: EuropeanTextureSet,
  w: number,
  d: number,
  x = 0,
  z = 0,
  y = 0.034
): void {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: tex.contactAO,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  plane.userData.noShadow = true;
  parent.add(plane);
}

export function addMiniGable(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  roofMat: THREE.Material,
  rotY = 0
): void {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(0, h);
  shape.lineTo(w / 2, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const mesh = new THREE.Mesh(geo, roofMat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  parent.add(mesh);
}

export function addMiniBuilding(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  roofStyle: "gable" | "hip" | "flat" | "gableZ" = "gable",
  baseY = 0.032,
  rotY = 0
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.rotation.y = rotY;

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h / 2;
  g.add(body);

  if (roofStyle === "gable") {
    addMiniGable(g, w + 0.014, Math.min(0.1, w * 0.44), d + 0.012, 0, h, 0, roofMat, 0);
  } else if (roofStyle === "gableZ") {
    addMiniGable(g, d + 0.014, Math.min(0.1, d * 0.44), w + 0.012, 0, h, 0, roofMat, Math.PI / 2);
  } else if (roofStyle === "hip") {
    const hip = new THREE.Mesh(
      new THREE.CylinderGeometry(
        Math.min(w, d) * 0.16,
        Math.max(w, d) * 0.72,
        Math.min(0.095, w * 0.38),
        4
      ),
      roofMat
    );
    hip.rotation.y = Math.PI / 4;
    hip.position.y = h + Math.min(0.048, w * 0.19);
    g.add(hip);
  } else {
    addBox(g, w + 0.01, 0.016, d + 0.01, 0, h + 0.008, 0, roofMat);
  }

  parent.add(g);
}

export function addMicroPine(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  color: number = EUROPEAN_PALETTE.treeDark
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.042, 5), matte(0x6b503c));
  trunk.position.y = 0.021;
  g.add(trunk);

  const mat = matte(color, 0.9);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.075, 6), mat);
  c1.position.y = 0.068;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.065, 6), mat);
  c2.position.y = 0.11;
  g.add(c2);

  g.userData.animType = "sway";
  g.userData.phase = x * 11 + z * 7;
  parent.add(g);
  return g;
}

export function addMicroTree(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  color: number = EUROPEAN_PALETTE.treeMid
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.052, 5), matte(0x6e5440));
  trunk.position.y = 0.026;
  g.add(trunk);

  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), matte(color, 0.92));
  crown.position.y = 0.078;
  crown.scale.set(1, 0.9, 1);
  g.add(crown);

  g.userData.animType = "sway";
  g.userData.phase = x * 9 - z * 6;
  parent.add(g);
  return g;
}

export function addMicroLamp(parent: THREE.Object3D, x: number, y: number, z: number): void {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.007, 0.1, 5),
    matte(EUROPEAN_PALETTE.iron, 0.6, 0.3)
  );
  post.position.set(x, y + 0.05, z);
  parent.add(post);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), makeLanternMat());
  bulb.position.set(x, y + 0.104, z);
  bulb.userData.noShadow = true;
  parent.add(bulb);
}

export function addWispySmoke(parent: THREE.Object3D, x: number, y: number, z: number): void {
  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(x, y, z);
  smokeGroup.userData.animType = "smoke";
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    roughness: 1,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.015 + i * 0.005, 0), mat);
    puff.userData.smokeIndex = i;
    puff.userData.noShadow = true;
    smokeGroup.add(puff);
  }
  parent.add(smokeGroup);
}

// ─── Topologically Coherent Road, Waterway & Edge-Termination Primitives ──────

export function addCurvedRibbon(
  parent: THREE.Object3D,
  pts2D: Array<[number, number]>,
  width: number,
  mat: THREE.Material,
  y = INTERNAL_ROAD_Y,
  curbMat?: THREE.Material,
  segments = 28
): THREE.CatmullRomCurve3 {
  const curve = new THREE.CatmullRomCurve3(
    pts2D.map(([x, z]) => new THREE.Vector3(x, y, z))
  );
  const pts = curve.getPoints(segments);
  const uvRepeat = Math.max(1.2, curve.getLength() * 2.6);

  const buildStrip = (w: number, heightY: number, material: THREE.Material) => {
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const halfW = w / 2;

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const tangent = new THREE.Vector3().subVectors(next, prev).normalize();
      const perpX = -tangent.z;
      const perpZ = tangent.x;

      positions.push(p.x - perpX * halfW, heightY, p.z - perpZ * halfW);
      positions.push(p.x + perpX * halfW, heightY, p.z + perpZ * halfW);
      const v = i / (pts.length - 1);
      uvs.push(0, v * uvRepeat, 1, v * uvRepeat);

      if (i < pts.length - 1) {
        const idx = i * 2;
        indices.push(idx, idx + 1, idx + 2, idx + 1, idx + 3, idx + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    parent.add(mesh);
  };

  if (curbMat) {
    // Sit cleanly BELOW perimeter ROAD_CURB_Y (0.034) so internal curbs never Z-fight with avenue curbs!
    buildStrip(width + 0.034, Math.min(ROAD_CURB_Y - 0.0008, y - 0.0018), curbMat);
  }
  if (mat instanceof THREE.MeshStandardMaterial) {
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = -1;
    mat.polygonOffsetUnits = -1;
  }
  buildStrip(width, y, mat);
  return curve;
}

/**
 * Topologically clean 45° diagonal boulevard that enters PERPENDICULARLY at S (0, 0.466)
 * and exits PERPENDICULARLY at E (0.466, 0) — kissing the perimeter asphalt edge with zero flicker!
 */
export function addDiagonalTangentRoad(
  parent: THREE.Object3D,
  width: number,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  ctx: BlockContext,
  y = INTERNAL_ROAD_Y
): THREE.CatmullRomCurve3 {
  const sConn = edgeConnectsRoad(ctx, "S");
  const eConn = edgeConnectsRoad(ctx, "E");
  const pts: Array<[number, number]> = [];
  if (sConn) {
    pts.push([0, ROAD_JUNCTION_EDGE], [0, 0.36]);
  } else {
    pts.push([0, 0.34]);
  }
  pts.push([0.04, 0.22], [0.13, 0.13], [0.22, 0.04]);
  if (eConn) {
    pts.push([0.36, 0], [ROAD_JUNCTION_EDGE, 0]);
  } else {
    pts.push([0.34, 0]);
  }
  return addCurvedRibbon(parent, pts, width, roadMat, y, curbMat, 28);
}

/**
 * Context-aware European roundabout: ONLY emits approach spokes toward edges
 * that actually connect to a neighboring road, avenue, or bridge — kissing the asphalt cleanly at ±0.466!
 */
export function addContextRoundabout(
  parent: THREE.Object3D,
  innerR: number,
  outerR: number,
  tex: EuropeanTextureSet,
  curbMat: THREE.Material,
  ctx: BlockContext,
  y = INTERNAL_ROAD_Y
): void {
  const plainRoad = texMat(tex.asphaltPlain, 0.92);
  plainRoad.polygonOffset = true;
  plainRoad.polygonOffsetFactor = -1;
  plainRoad.polygonOffsetUnits = -1;
  const dashedRoad = texMat(tex.avenue, 0.92);

  const curbRing = new THREE.Mesh(
    new THREE.RingGeometry(innerR - 0.016, outerR + 0.017, 32),
    curbMat
  );
  curbRing.rotation.x = -Math.PI / 2;
  curbRing.position.y = ROAD_CURB_Y - 0.0005;
  parent.add(curbRing);

  const ring = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 32), plainRoad);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = y + 0.0005;
  ring.receiveShadow = true;
  parent.add(ring);

  const spokeW = Math.min(0.14, outerR - innerR + 0.012);
  const spokeLen = ROAD_JUNCTION_EDGE - innerR;
  const mid = innerR + spokeLen / 2;
  const curbLen = 0.435 - innerR;
  const curbMid = innerR + curbLen / 2;

  const addSpoke = (dir: Cardinal) => {
    if (!edgeConnectsRoad(ctx, dir)) return;
    const isNS = dir === "N" || dir === "S";
    const sign = dir === "S" || dir === "E" ? 1 : -1;

    // Curb runs strictly inside the block up to ±0.435 so it never overlaps the perimeter curb
    const curb = new THREE.Mesh(new THREE.PlaneGeometry(spokeW + 0.032, curbLen), curbMat);
    curb.rotation.x = -Math.PI / 2;
    if (!isNS) curb.rotation.z = Math.PI / 2;
    curb.position.set(isNS ? 0 : sign * curbMid, ROAD_CURB_Y - 0.0008, isNS ? sign * curbMid : 0);
    parent.add(curb);

    // Asphalt reaches ±0.466, kissing the perimeter avenue asphalt cleanly without overlapping dashes!
    const road = new THREE.Mesh(new THREE.PlaneGeometry(spokeW, spokeLen), dashedRoad);
    road.rotation.x = -Math.PI / 2;
    if (!isNS) road.rotation.z = Math.PI / 2;
    road.position.set(isNS ? 0 : sign * mid, y - 0.0002, isNS ? sign * mid : 0);
    road.receiveShadow = true;
    parent.add(road);
  };

  addSpoke("N");
  addSpoke("S");
  addSpoke("E");
  addSpoke("W");
}

/**
 * Renders physically coherent architectural terminations on every active block edge:
 *  - "culdesac": flush rounded asphalt turnaround bulb + stone curb & bollards (NEVER cut-off asphalt!)
 *  - "water-cap": rounded stone springhead / lock basin (NEVER water running into walls/roads!)
 *  - "waterfall": stone spillway over the island cliff edge + tapered misty cascade!
 */
export function addEdgeTerminations(
  parent: THREE.Object3D,
  tex: EuropeanTextureSet,
  ctx: BlockContext,
  skipCuldesac = false,
  plazaCuldesac = false
): void {
  const stoneMat = texMat(tex.stone, 0.88);
  const culdesacMat = texMat(plazaCuldesac ? tex.plaza : tex.asphaltPlain, 0.92);
  culdesacMat.polygonOffset = true;
  culdesacMat.polygonOffsetFactor = -2;
  culdesacMat.polygonOffsetUnits = -2;
  const waterMat = new THREE.MeshStandardMaterial({
    color: EUROPEAN_PALETTE.water,
    transparent: true,
    opacity: 0.86,
    roughness: 0.14,
    metalness: 0.14,
  });
  const mistMat = new THREE.MeshStandardMaterial({
    color: EUROPEAN_PALETTE.waterFoam,
    transparent: true,
    opacity: 0.72,
    roughness: 1,
  });

  const dirs: Array<{ dir: Cardinal; x: number; z: number; rotY: number }> = [
    { dir: "N", x: 0, z: -0.35, rotY: Math.PI },
    { dir: "S", x: 0, z: 0.35, rotY: 0 },
    { dir: "E", x: 0.35, z: 0, rotY: Math.PI / 2 },
    { dir: "W", x: -0.35, z: 0, rotY: -Math.PI / 2 },
  ];

  for (const { dir, x, z, rotY } of dirs) {
    const res = ctx.edges[dir];

    if (res === "culdesac" && !ctx.hasAvenue[dir] && !skipCuldesac) {
      // Flush rounded turnaround bulb (matching plaza stone or dark asphalt) + stone curb & bollards!
      const cap = new THREE.Group();
      cap.position.set(x, 0, z);
      cap.rotation.y = rotY;

      const curbDisk = new THREE.Mesh(new THREE.CircleGeometry(0.105, 18), stoneMat);
      curbDisk.rotation.x = -Math.PI / 2;
      curbDisk.position.y = ROAD_CURB_Y - 0.0005;
      cap.add(curbDisk);

      const surfaceDisk = new THREE.Mesh(new THREE.CircleGeometry(0.088, 18), culdesacMat);
      surfaceDisk.rotation.x = -Math.PI / 2;
      surfaceDisk.position.y = (plazaCuldesac ? PLAZA_LANE_Y : INTERNAL_ROAD_Y) + 0.0005;
      surfaceDisk.receiveShadow = true;
      cap.add(surfaceDisk);

      for (const a of [-0.55, 0, 0.55]) {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.028, 6), stoneMat);
        bollard.position.set(Math.sin(a) * 0.092, ROAD_CURB_Y + 0.015, Math.cos(a) * 0.092);
        cap.add(bollard);
      }
      parent.add(cap);
    } else if (res === "water-cap") {
      // Rounded limestone springhead / canal lock bulkhead
      const basin = new THREE.Group();
      basin.position.set(x * 1.12, WATER_SURFACE_Y, z * 1.12);
      basin.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.042), stoneMat);
      wall.position.set(0, 0.008, 0.035);
      basin.add(wall);
      const capPool = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.014, 12), waterMat);
      capPool.position.set(0, 0.002, -0.02);
      basin.add(capPool);
      parent.add(basin);
    } else if (res === "waterfall") {
      // Sculpted flush limestone spillway projecting cleanly past the island rim (0.434 + 0.466 = 0.90 > halfS + rimT/2 = 0.88)
      const wf = new THREE.Group();
      wf.position.set(x * 1.24, 0, z * 1.24);
      wf.rotation.y = rotY;

      // Flush bank walls matching BLOCK_SLAB_TOP_Y (0.032) spanning cleanly across the meadow apron to the stone rim
      addBox(wf, 0.034, 0.032, 0.46, -0.105, 0.016, 0.23, stoneMat);
      addBox(wf, 0.034, 0.032, 0.46, 0.105, 0.016, 0.23, stoneMat);
      // Recessed stone riverbed + projecting weir spout lip overhanging the outer cliff rim
      addBox(wf, 0.18, 0.012, 0.47, 0, 0.006, 0.235, stoneMat);
      // Continuous water plane flush at WATER_SURFACE_Y (0.023)
      const flumeWater = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.47), makeWaterMaterial());
      flumeWater.rotation.x = -Math.PI / 2;
      flumeWater.position.set(0, WATER_SURFACE_Y, 0.235);
      flumeWater.receiveShadow = true;
      wf.add(flumeWater);

      // Tapered waterfall ribbon pouring cleanly outside the stone coping edge (z = 0.466 → world +0.90)
      const fallGeo = new THREE.CylinderGeometry(0.072, 0.03, 0.58, 6);
      const sheet = new THREE.Mesh(fallGeo, waterMat);
      sheet.scale.set(1.15, 1, 0.4);
      sheet.position.set(0, -0.27, 0.468);
      sheet.userData.noShadow = true;
      wf.add(sheet);

      // White foam crest right at the outer spill lip
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.042), mistMat);
      crest.position.set(0, 0.016, 0.466);
      crest.userData.noShadow = true;
      wf.add(crest);

      // Animated falling mist puffs dissolving cleanly outside the cliff wall
      for (let m = 0; m < 4; m++) {
        const drop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.04, 0), mistMat);
        drop.position.set(((m % 3) - 1) * 0.042, -0.24, 0.488);
        drop.userData.animType = "waterfallMist";
        drop.userData.mistIdx = m;
        drop.userData.noShadow = true;
        wf.add(drop);
      }

      parent.add(wf);
    }
  }
}

export function attachCurveTraffic(
  parent: THREE.Object3D,
  curve: THREE.CatmullRomCurve3,
  opts?: { count?: number; speed?: number; isTram?: boolean; y?: number }
): void {
  const count = opts?.count ?? 2;
  const speed = opts?.speed ?? 0.085;
  const y = opts?.y ?? 0.048;

  for (let i = 0; i < count; i++) {
    let agent: THREE.Object3D;
    if (opts?.isTram) {
      const tram = new THREE.Group();
      addBox(tram, 0.036, 0.034, 0.115, 0, 0.02, 0, matte(EUROPEAN_PALETTE.tramRed));
      addBox(tram, 0.038, 0.016, 0.105, 0, 0.034, 0, matte(EUROPEAN_PALETTE.tramCream));
      const headLight = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), makeLanternMat());
      headLight.position.set(0, 0.018, 0.06);
      headLight.userData.noShadow = true;
      tram.add(headLight);
      agent = tram;
    } else {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffe9aa : 0xe87150,
      });
      const car = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.013, 0.03), mat);
      car.userData.noShadow = true;
      agent = car;
    }

    agent.userData.animType = "curveAgent";
    agent.userData.curve = curve;
    agent.userData.phase = i / count;
    agent.userData.speed = speed;
    agent.userData.yOffset = y;
    agent.userData.reverse = i % 2 === 1;
    parent.add(agent);
  }
}

export function attachOrbitTraffic(
  parent: THREE.Object3D,
  radius: number,
  count = 3,
  speed = 0.55,
  y = 0.048
): void {
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffe9aa : 0xe87150,
    });
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.013, 0.03), mat);
    car.userData.noShadow = true;
    car.userData.animType = "orbitAgent";
    car.userData.orbitR = radius;
    car.userData.phase = (i / count) * Math.PI * 2;
    car.userData.speed = speed;
    car.userData.yOffset = y;
    parent.add(car);
  }
}
