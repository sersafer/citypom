import * as THREE from "three";
import { BlockContext, Cardinal, edgeConnectsRoad, getActiveWaterDirs } from "@/lib/topology";
import { EUROPEAN_PALETTE } from "./palette";
import { EuropeanTextureSet } from "./textures";
import {
  INTERNAL_ROAD_Y,
  PLAZA_JUNCTION_EDGE,
  PLAZA_LANE_Y,
  ROAD_CURB_Y,
  ROAD_JUNCTION_EDGE,
  addAO,
  addArchedFootbridge,
  addBlockBase,
  addBox,
  addCarvedRiverBase,
  addContextRoundabout,
  addCurvedRibbon,
  addDiagonalTangentRoad,
  addMicroLamp,
  addMicroPine,
  addMicroTree,
  addMiniBuilding,
  addMiniGable,
  addSpringGrotto,
  addWispySmoke,
  attachCurveTraffic,
  attachOrbitTraffic,
  distToPolyline,
  distToSegment,
  facadeMat,
  makeLanternMat,
  matte,
  texMat,
} from "./blockPrimitives";

const PAL = EUROPEAN_PALETTE;

// ═════════════════════════════════════════════════════════════════════════════
// TIER 1 · MICRO (7 Neighborhoods) — Green Lungs, Plazas & Scenic Routes
// ═════════════════════════════════════════════════════════════════════════════

export function buildUrbanArboretum(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  addBlockBase(g, tex, true);
  const pathMat = texMat(tex.plaza, 0.92);

  addCurvedRibbon(g, [[-0.4, -0.4], [0, 0], [0.4, 0.4]], 0.075, pathMat, 0.035);
  addCurvedRibbon(g, [[-0.4, 0.4], [0, 0], [0.4, -0.4]], 0.075, pathMat, 0.035);

  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.022, 10), texMat(tex.stone));
  pondRim.position.set(0.18, 0.038, 0.14);
  g.add(pondRim);
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.025, 10),
    new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.14, metalness: 0.15 })
  );
  pond.position.set(0.18, 0.039, 0.14);
  g.add(pond);

  const spots: Array<[number, number, number, "pine" | "leaf" | "blossom"]> = [
    [-0.31, -0.31, 1.15, "pine"], [-0.21, -0.34, 0.9, "leaf"], [-0.34, -0.17, 1.0, "leaf"],
    [-0.14, -0.24, 0.82, "blossom"], [0.08, -0.32, 1.1, "pine"], [0.24, -0.28, 1.05, "leaf"],
    [0.34, -0.17, 0.85, "pine"], [0.32, -0.33, 0.78, "blossom"], [-0.33, 0.08, 0.95, "pine"],
    [-0.26, 0.24, 1.12, "leaf"], [-0.15, 0.34, 0.88, "pine"], [-0.34, 0.32, 0.8, "leaf"],
    [-0.04, 0.22, 0.75, "blossom"], [0.34, 0.08, 0.9, "leaf"], [0.33, 0.31, 1.02, "pine"],
    [0.14, 0.35, 0.82, "leaf"], [-0.18, -0.05, 0.85, "pine"], [0.12, -0.12, 0.78, "leaf"],
  ];
  for (const [tx, tz, sc, k] of spots) {
    if (k === "pine") addMicroPine(g, tx, 0.032, tz, sc, PAL.treeDark);
    else if (k === "blossom") addMicroTree(g, tx, 0.032, tz, sc, PAL.blossom);
    else addMicroTree(g, tx, 0.032, tz, sc, PAL.treeMid);
  }
  for (const [lx, lz] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) {
    addMicroLamp(g, lx, 0.032, lz);
  }
  return g;
}

export function buildPorticoSquare(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.65, 0.18);
  addBlockBase(g, tex, false);

  addBox(g, 0.68, 0.012, 0.68, 0, 0.036, 0, stoneMat);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.045, 8), stoneMat);
  basin.position.y = 0.062;
  g.add(basin);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.018, 8),
    new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.12, metalness: 0.15 })
  );
  water.position.y = 0.082;
  g.add(water);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.11, 8), stoneMat);
  spire.position.y = 0.12;
  g.add(spire);
  const jet = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.09, 6),
    new THREE.MeshStandardMaterial({ color: PAL.waterFoam, transparent: true, opacity: 0.8 })
  );
  jet.position.y = 0.19;
  jet.rotation.x = Math.PI;
  jet.userData.animType = "water";
  g.add(jet);

  addBox(g, 0.42, 0.025, 0.13, 0, 0.052, -0.31, stoneMat);
  for (const cx of [-0.17, -0.055, 0.055, 0.17]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.11, 6), stoneMat);
    col.position.set(cx, 0.115, -0.31);
    g.add(col);
  }
  addBox(g, 0.44, 0.022, 0.15, 0, 0.175, -0.31, copperMat);

  for (const sx of [-0.33, 0.33]) {
    for (const sz of [-0.33, 0.06, 0.33]) {
      addBox(g, 0.08, 0.025, 0.08, sx, 0.044, sz, stoneMat);
      addMicroTree(g, sx, 0.05, sz, 0.85, PAL.treeLight);
    }
  }
  addMicroLamp(g, -0.2, 0.04, 0.22);
  addMicroLamp(g, 0.2, 0.04, 0.22);
  return g;
}

export function buildTerracedGardens(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, true);

  addBox(g, 0.72, 0.04, 0.44, 0, 0.052, -0.14, stoneMat);
  addBox(g, 0.68, 0.015, 0.4, 0, 0.075, -0.14, texMat(tex.meadow, 0.9));
  addBox(g, 0.12, 0.03, 0.1, 0, 0.048, 0.1, stoneMat);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad2d9,
    transparent: true,
    opacity: 0.46,
    roughness: 0.12,
    metalness: 0.15,
  });
  addBox(g, 0.28, 0.04, 0.16, 0, 0.1, -0.18, stoneMat);
  addBox(g, 0.26, 0.07, 0.14, 0, 0.15, -0.18, glassMat);
  addMiniGable(g, 0.27, 0.06, 0.15, 0, 0.185, -0.18, glassMat, 0);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), makeLanternMat());
  core.position.set(0, 0.13, -0.18);
  core.userData.noShadow = true;
  g.add(core);

  const hedgeMat = matte(PAL.treeDark, 0.9);
  for (const hx of [-0.24, 0.24]) {
    addBox(g, 0.22, 0.035, 0.05, hx, 0.05, 0.24, hedgeMat);
    addBox(g, 0.22, 0.035, 0.05, hx, 0.05, 0.34, hedgeMat);
    addMicroPine(g, hx - 0.06, 0.082, -0.22, 0.9, PAL.treeDark);
    addMicroPine(g, hx + 0.06, 0.082, -0.06, 0.78, PAL.treeMid);
  }
  addMicroTree(g, -0.32, 0.032, 0.18, 0.8, PAL.blossom);
  addMicroTree(g, 0.32, 0.032, 0.18, 0.8, PAL.blossom);
  addMicroLamp(g, -0.1, 0.032, 0.28);
  addMicroLamp(g, 0.1, 0.032, 0.28);
  return g;
}

/** NEW MICRO #4 — Star Roundabout: circular stone rotary orbiting an obelisk (spokes ONLY on connected sides, flush to ±0.50!) */
export function buildStarRoundabout(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  addBlockBase(g, tex, true);

  addContextRoundabout(g, 0.19, 0.31, tex, stoneMat, ctx, INTERNAL_ROAD_Y);

  // Central green island with slender limestone obelisk
  const island = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.195, 0.03, 16), stoneMat);
  island.position.y = 0.044;
  g.add(island);
  const turf = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.015, 16), texMat(tex.meadow));
  turf.position.y = 0.06;
  g.add(turf);

  addBox(g, 0.085, 0.045, 0.085, 0, 0.085, 0, stoneMat);
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.034, 0.32, 4), stoneMat);
  obelisk.rotation.y = Math.PI / 4;
  obelisk.position.y = 0.265;
  g.add(obelisk);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.045, 4), matte(PAL.brass, 0.4, 0.45));
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 0.445;
  g.add(tip);

  // Corner wedge park groves & street lamps
  for (const [cx, cz] of [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]]) {
    addMicroTree(g, cx, 0.032, cz, 0.92, PAL.treeMid);
    addMicroPine(g, cx * 0.85, 0.032, cz * 0.96, 0.72, PAL.treeDark);
    addMicroLamp(g, cx * 0.68, 0.032, cz * 0.68);
  }

  attachOrbitTraffic(g, 0.25, 3, 0.58, 0.047);
  return g;
}

const DIR_VEC: Record<Cardinal, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

/**
 * NEW MICRO #5 — Riverside Bend: Townscaper-style adaptive carved sunken river park!
 *  - 0 water outlets → natural sunken European pond park + arched stone footbridge
 *  - 1 water outlet  → mossy rocky spring grotto feeding a curved creek out to cliff/canal
 *  - 2 opposite      → gentle S-curve sunken river with central arched stone footbridge
 *  - 2 adjacent (L)  → sweeping 90° curved river bend with diagonal arched footbridge
 *  - 3 or 4 outlets  → lush sunken river confluence joining every active branch!
 * All trees, pines & lamps check exact waterSDF clearance — ZERO trees can EVER stand in water!
 */
export function buildRiversideBend(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.88);
  const waterDirs = getActiveWaterDirs(ctx);
  const halfChannel = 0.088;

  let waterSDF: (x: number, z: number) => number;
  let bridgeSpec: { x: number; z: number; rotY: number; span: number } | null = null;
  let springCenter: [number, number] | null = null;

  if (waterDirs.length === 0) {
    // Case 0: Isolated natural lake park — serene sunken oval lake with NO bridge cutting across it!
    waterSDF = (x, z) => distToSegment(x, z, -0.09, -0.04, 0.09, 0.04) - 0.16;
    bridgeSpec = null;
    // Tiny timber lakeside rowboat dock on the southern shore
    const dock = addBox(g, 0.048, 0.012, 0.095, 0.04, 0.032, 0.16, matte(PAL.wood, 0.88));
    dock.rotation.y = -0.25;
  } else if (waterDirs.length === 1) {
    // Case 1: Spring-fed creek originating in a sculpted rocky grotto and flowing out the 1 connected edge!
    const [dx, dz] = DIR_VEC[waterDirs[0]];
    const px = -dz;
    const pz = dx;
    const sx = -dx * 0.16;
    const sz = -dz * 0.16;
    springCenter = [sx, sz];

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0, sz),
      new THREE.Vector3(px * 0.06, 0, pz * 0.06),
      new THREE.Vector3(dx * 0.24, 0, dz * 0.24),
      new THREE.Vector3(dx * 0.48, 0, dz * 0.48),
    ]);
    const poly = curve.getPoints(16).map((p): [number, number] => [p.x, p.z]);
    waterSDF = (x, z) => {
      const dPool = Math.hypot(x - sx, z - sz) - 0.115;
      const dStream = distToPolyline(x, z, poly) - halfChannel;
      return Math.min(dPool, dStream);
    };
    addSpringGrotto(g, stoneMat, sx, sz, Math.atan2(dx, dz));
    bridgeSpec = {
      x: dx * 0.16 + px * 0.02,
      z: dz * 0.16 + pz * 0.02,
      rotY: Math.atan2(dx, dz) + Math.PI / 2,
      span: 0.25,
    };
  } else if (waterDirs.length === 2) {
    const [ax, az] = DIR_VEC[waterDirs[0]];
    const [bx, bz] = DIR_VEC[waterDirs[1]];
    const isOpposite = ax + bx === 0 && az + bz === 0;

    if (isOpposite) {
      // Case 2A: Straight-through gentle S-curve entering & exiting perpendicularly
      const px = -az;
      const pz = ax;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax * 0.48, 0, az * 0.48),
        new THREE.Vector3(ax * 0.34, 0, az * 0.34),
        new THREE.Vector3(ax * 0.14 + px * 0.09, 0, az * 0.14 + pz * 0.09),
        new THREE.Vector3(bx * 0.14 - px * 0.09, 0, bz * 0.14 - pz * 0.09),
        new THREE.Vector3(bx * 0.34, 0, bz * 0.34),
        new THREE.Vector3(bx * 0.48, 0, bz * 0.48),
      ]);
      const poly = curve.getPoints(20).map((p): [number, number] => [p.x, p.z]);
      waterSDF = (x, z) => distToPolyline(x, z, poly) - halfChannel;
      bridgeSpec = { x: 0, z: 0, rotY: Math.atan2(bx - ax, bz - az) + Math.PI / 2, span: 0.26 };
    } else {
      // Case 2B: Smooth sweeping 90° L-bend connecting two adjacent water sides!
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ax * 0.48, 0, az * 0.48),
        new THREE.Vector3(ax * 0.32, 0, az * 0.32),
        new THREE.Vector3((ax + bx) * 0.11, 0, (az + bz) * 0.11),
        new THREE.Vector3(bx * 0.32, 0, bz * 0.32),
        new THREE.Vector3(bx * 0.48, 0, bz * 0.48),
      ]);
      const poly = curve.getPoints(20).map((p): [number, number] => [p.x, p.z]);
      waterSDF = (x, z) => distToPolyline(x, z, poly) - halfChannel;
      const mx = (ax + bx) * 0.12;
      const mz = (az + bz) * 0.12;
      bridgeSpec = { x: mx, z: mz, rotY: Math.atan2(bx - ax, bz - az) + Math.PI / 2, span: 0.26 };
    }
  } else {
    // Case 3/4: Multi-branch River Confluence meeting at a central sunken basin
    const branches = waterDirs.map((d): Array<[number, number]> => {
      const [dx, dz] = DIR_VEC[d];
      return [[0, 0], [dx * 0.48, dz * 0.48]];
    });
    waterSDF = (x, z) => {
      let best = Math.hypot(x, z) - 0.13;
      for (const br of branches) {
        const d = distToPolyline(x, z, br) - halfChannel;
        if (d < best) best = d;
      }
      return best;
    };
  }

  // Carve the true sunken valley & water plane!
  addCarvedRiverBase(g, tex, waterSDF, waterDirs);

  // Add charming arched stone footbridge cleanly landing on dry banks (zero floating beige paths!)
  if (bridgeSpec) {
    addArchedFootbridge(g, stoneMat, bridgeSpec.x, bridgeSpec.z, bridgeSpec.rotY, bridgeSpec.span);
  }

  // Place trees, pines & street lamps ONLY on guaranteed dry meadow banks (strict SDF clearance!)
  const candidates: Array<[number, number, number, boolean]> = [
    [-0.31, -0.31, 0.96, false],
    [-0.08, -0.33, 0.85, true],
    [0.14, -0.32, 0.88, false],
    [0.32, -0.3, 0.94, true],
    [-0.33, -0.1, 0.84, true],
    [0.33, -0.1, 0.86, false],
    [-0.33, 0.12, 0.88, false],
    [0.33, 0.12, 0.82, true],
    [-0.31, 0.31, 0.95, true],
    [-0.1, 0.33, 0.86, false],
    [0.12, 0.33, 0.82, false],
    [0.31, 0.31, 0.92, false],
  ];

  for (const [tx, tz, sc, isPine] of candidates) {
    if (waterSDF(tx, tz) < 0.085) continue;
    if (springCenter && Math.hypot(tx - springCenter[0], tz - springCenter[1]) < 0.22) continue;
    if (bridgeSpec && Math.hypot(tx - bridgeSpec.x, tz - bridgeSpec.z) < 0.18) continue;
    if (isPine) addMicroPine(g, tx, 0.032, tz, sc, PAL.treeDark);
    else addMicroTree(g, tx, 0.032, tz, sc, PAL.treeLight);
  }

  // Add subtle natural shoreline stones right along the bank edge
  const rockCandidates: Array<[number, number]> = [
    [-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18],
    [0, -0.22], [0, 0.22], [-0.24, 0], [0.24, 0],
  ];
  for (const [rx, rz] of rockCandidates) {
    const d = waterSDF(rx, rz);
    if (d > 0.012 && d < 0.065) {
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.024, 0), stoneMat);
      pebble.position.set(rx, 0.026, rz);
      pebble.scale.set(1.2, 0.65, 1.0);
      g.add(pebble);
    }
  }

  // Warm riverside park lamps strictly on dry ground
  const lampCandidates: Array<[number, number]> = [
    [-0.22, 0.24], [0.22, -0.24], [-0.22, -0.24], [0.22, 0.24],
  ];
  let lampsPlaced = 0;
  for (const [lx, lz] of lampCandidates) {
    if (lampsPlaced >= 2) break;
    if (waterSDF(lx, lz) < 0.095) continue;
    if (springCenter && Math.hypot(lx - springCenter[0], lz - springCenter[1]) < 0.22) continue;
    addMicroLamp(g, lx, 0.032, lz);
    lampsPlaced++;
  }

  return g;
}

/** NEW MICRO #6 — Orchard Cloister: winding lane through blossoming orchard & tiny chapel */
export function buildOrchardCloister(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.88);
  const roofMat = texMat(tex.roofTerracotta, 0.8);
  addBlockBase(g, tex, true);

  addCurvedRibbon(
    g,
    [[-0.42, 0.28], [-0.14, 0.08], [0.14, -0.06], [0.42, -0.26]],
    0.075,
    texMat(tex.plaza, 0.92),
    0.036,
    undefined,
    18
  );

  // Small stone garden chapel / pavilion
  addMiniBuilding(g, 0.18, 0.15, 0.24, -0.22, -0.22, stoneMat, roofMat, "gable");
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.08, 6), stoneMat);
  bell.position.set(-0.22, 0.27, -0.28);
  g.add(bell);

  // Rows of blossoming orchard trees
  for (const [tx, tz] of [
    [0.14, -0.3], [0.3, -0.28], [0.24, -0.12],
    [-0.3, 0.06], [-0.12, 0.26], [0.08, 0.28], [0.26, 0.22], [0.32, 0.06],
  ]) {
    addMicroTree(g, tx, 0.032, tz, 0.88, PAL.blossom);
  }
  addBox(g, 0.78, 0.03, 0.025, 0, 0.046, -0.4, stoneMat);
  addMicroLamp(g, -0.04, 0.032, 0.02);
  return g;
}

/** NEW MICRO #7 — Cypress Memorial: formal cypress sanctuary & reflecting pool */
export function buildCypressMemorial(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const waterMat = new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.1, metalness: 0.2 });
  addBlockBase(g, tex, true);

  // Long stone-framed reflecting basin
  addBox(g, 0.22, 0.024, 0.62, 0, 0.04, 0, stoneMat);
  addBox(g, 0.16, 0.028, 0.56, 0, 0.041, 0, waterMat);

  // Classical stone memorial portico at north end
  addBox(g, 0.44, 0.03, 0.14, 0, 0.05, -0.35, stoneMat);
  for (const cx of [-0.16, -0.055, 0.055, 0.16]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.13, 6), stoneMat);
    col.position.set(cx, 0.12, -0.35);
    g.add(col);
  }
  addMiniGable(g, 0.44, 0.055, 0.15, 0, 0.185, -0.35, stoneMat, 0);

  // Tall slender cypress alleys flanking the reflecting pool
  for (const sz of [-0.22, -0.08, 0.06, 0.2, 0.34]) {
    addMicroPine(g, -0.22, 0.032, sz, 1.05, PAL.treeDark);
    addMicroPine(g, 0.22, 0.032, sz, 1.05, PAL.treeDark);
  }
  addMicroLamp(g, -0.14, 0.032, 0.34);
  addMicroLamp(g, 0.14, 0.032, 0.34);
  return g;
}

// ═════════════════════════════════════════════════════════════════════════════
// TIER 2 · STANDARD (8 Neighborhoods) — Old Town, Winding & Diagonal Streets
// ═════════════════════════════════════════════════════════════════════════════

export function buildOldTownQuarter(tex: EuropeanTextureSet, ctx: BlockContext): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const plazaMat = texMat(tex.plaza, 0.9);
  addBlockBase(g, tex, false);

  // Subtle cobbled lane aprons reaching cleanly to the outer asphalt edge (±0.459, never into asphalt!)
  if (edgeConnectsRoad(ctx, "W")) {
    addBox(g, 0.1, 0.005, 0.14, -0.409, PLAZA_LANE_Y - 0.0025, 0, plazaMat);
  }
  if (edgeConnectsRoad(ctx, "E")) {
    addBox(g, 0.1, 0.005, 0.14, 0.409, PLAZA_LANE_Y - 0.0025, 0, plazaMat);
  }

  const northRow: Array<[number, number, number, number, boolean, boolean]> = [
    [-0.3, 0.16, 0.24, 0.24, true, true],
    [-0.12, 0.17, 0.2, 0.22, false, false],
    [0.06, 0.16, 0.27, 0.25, true, true],
    [0.25, 0.18, 0.22, 0.23, false, true],
  ];
  for (const [x, w, h, d, useA, useRoofA] of northRow) {
    addAO(g, tex, w + 0.05, d + 0.05, x, -0.22);
    addMiniBuilding(g, w, h, d, x, -0.22, useA ? wallA : wallB, useRoofA ? roofA : roofB, "gable");
  }

  const southRow: Array<[number, number, number, number, boolean, boolean]> = [
    [-0.29, 0.17, 0.21, 0.23, false, true],
    [-0.1, 0.16, 0.26, 0.24, true, false],
    [0.14, 0.18, 0.23, 0.22, true, true],
    [0.31, 0.14, 0.19, 0.23, false, true],
  ];
  for (const [x, w, h, d, useA, useRoofA] of southRow) {
    addAO(g, tex, w + 0.05, d + 0.05, x, 0.23);
    addMiniBuilding(g, w, h, d, x, 0.23, useA ? wallA : wallB, useRoofA ? roofA : roofB, "gable");
  }

  addBox(g, 0.026, 0.08, 0.026, 0.08, 0.36, -0.25, texMat(tex.stone));
  addWispySmoke(g, 0.08, 0.41, -0.25);
  addMicroTree(g, 0.02, 0.032, 0.01, 0.85, PAL.treeMid);
  addMicroLamp(g, -0.18, 0.032, 0.0);
  addMicroLamp(g, 0.24, 0.032, 0.01);
  return g;
}

export function buildMarketStreet(tex: EuropeanTextureSet, ctx: BlockContext): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const awningA = matte(PAL.wood, 0.88);
  const awningB = matte(0xece4d5, 0.9);
  const plazaMat = texMat(tex.plaza, 0.9);
  addBlockBase(g, tex, false);

  if (edgeConnectsRoad(ctx, "N")) {
    addBox(g, 0.15, 0.005, 0.1, 0, PLAZA_LANE_Y - 0.0025, -0.409, plazaMat);
  }
  if (edgeConnectsRoad(ctx, "S")) {
    addBox(g, 0.15, 0.005, 0.1, 0, PLAZA_LANE_Y - 0.0025, 0.409, plazaMat);
  }

  for (let i = 0; i < 3; i++) {
    const z = -0.28 + i * 0.26;
    const h = i === 1 ? 0.2 : 0.25;
    addMiniBuilding(g, 0.22, h, 0.22, -0.28, z, i % 2 === 0 ? wallA : wallB, i % 2 === 0 ? roofA : roofB, "gableZ");
    const aw = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.17), i % 2 === 0 ? awningA : awningB);
    aw.position.set(-0.15, 0.11, z);
    aw.rotation.z = -0.25;
    g.add(aw);
  }
  for (let i = 0; i < 3; i++) {
    const z = -0.27 + i * 0.27;
    addMiniBuilding(g, 0.21, i === 1 ? 0.27 : 0.21, 0.22, 0.28, z, i % 2 === 1 ? wallA : wallB, i === 1 ? roofB : roofA, "gableZ");
  }
  for (const sz of [-0.26, -0.09, 0.09, 0.26]) {
    addBox(g, 0.075, 0.04, 0.11, 0, 0.052, sz, matte(PAL.wood));
    addBox(g, 0.095, 0.015, 0.125, 0, 0.088, sz, sz > 0 ? awningB : roofA);
  }
  addMicroTree(g, 0, 0.032, 0, 0.85, PAL.treeMid);
  addMicroLamp(g, -0.1, 0.032, -0.35);
  addMicroLamp(g, 0.1, 0.032, 0.35);
  return g;
}

export function buildGardenVillas(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeMidB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const hedgeMat = matte(PAL.treeDark, 0.9);
  addBlockBase(g, tex, true);

  const pathMat = texMat(tex.plaza, 0.92);
  addBox(g, 0.075, 0.008, 0.86, 0, 0.035, 0, pathMat);
  addBox(g, 0.86, 0.008, 0.075, 0, 0.035, 0, pathMat);

  const quads: Array<[number, number, number, boolean]> = [
    [-0.22, -0.22, 0.2, true], [0.22, -0.22, 0.23, false],
    [-0.22, 0.22, 0.22, false], [0.22, 0.22, 0.19, true],
  ];
  for (const [qx, qz, h, alt] of quads) {
    addAO(g, tex, 0.24, 0.22, qx, qz);
    addMiniBuilding(g, 0.19, h, 0.17, qx, qz, alt ? wallA : wallB, alt ? roofA : roofB, "hip");
    addBox(g, 0.32, 0.025, 0.022, qx, 0.044, qz > 0 ? 0.4 : -0.4, hedgeMat);
    addMicroTree(g, qx + (qx > 0 ? 0.13 : -0.13), 0.032, qz + (qz > 0 ? 0.11 : -0.11), 0.78, alt ? PAL.blossom : PAL.treeMid);
  }
  addMicroLamp(g, 0.055, 0.032, 0.055);
  return g;
}

/** NEW STANDARD #4 — Hillside Alfama: S-curved street perpendicular at S(0,0.50) ↔ N(0,-0.50)! */
export function buildHillsideAlfama(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const wallC = facadeMat(tex.facadeLowC);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.82);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  // Split elevated limestone terraces flanking the S-curved road cut (never burying the street!)
  addBox(g, 0.24, 0.055, 0.42, -0.3, 0.056, -0.21, stoneMat);
  addBox(g, 0.28, 0.055, 0.42, 0.28, 0.056, -0.21, stoneMat);

  const sConn = edgeConnectsRoad(ctx, "S");
  const nConn = edgeConnectsRoad(ctx, "N");
  const pts: Array<[number, number]> = [];
  if (sConn) pts.push([0, ROAD_JUNCTION_EDGE], [0, 0.37]);
  else pts.push([0, 0.35]);
  pts.push([0.11, 0.16], [-0.07, -0.16]);
  if (nConn) pts.push([0, -0.37], [0, -ROAD_JUNCTION_EDGE]);
  else pts.push([0, -0.35]);

  const curve = addCurvedRibbon(
    g,
    pts,
    0.13,
    texMat(tex.avenue, 0.92),
    INTERNAL_ROAD_Y,
    stoneMat,
    28
  );

  addMiniBuilding(g, 0.18, 0.24, 0.16, -0.3, -0.27, wallC, roofA, "gable", 0.083, 0.24);
  addMiniBuilding(g, 0.16, 0.29, 0.15, 0.26, -0.29, wallA, roofA, "gable", 0.083, -0.22);
  addMiniBuilding(g, 0.16, 0.22, 0.16, -0.3, 0.06, wallB, roofA, "gable", 0.032, -0.28);
  addMiniBuilding(g, 0.16, 0.2, 0.15, 0.31, 0.04, wallA, roofA, "gable", 0.032, 0.3);
  addMiniBuilding(g, 0.17, 0.21, 0.16, 0.28, 0.28, wallC, roofB, "gable", 0.032, -0.22);
  addMiniBuilding(g, 0.17, 0.19, 0.16, -0.28, 0.29, wallA, roofA, "gable", 0.032, 0.2);

  addMicroTree(g, -0.15, 0.032, 0.32, 0.85, PAL.treeMid);
  addMicroPine(g, 0.36, 0.083, -0.1, 0.78, PAL.treeDark);
  addMicroLamp(g, 0.15, 0.036, 0.06);
  addMicroLamp(g, 0.15, 0.083, -0.2);

  attachCurveTraffic(g, curve, { count: 2, speed: 0.075, y: 0.05 });
  return g;
}

/** NEW STANDARD #5 — Diagonal Arcade: 45° diagonal road linking S(0,0.50) ↔ E(0.50,0) perpendicularly! */
export function buildDiagonalArcade(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  const curve = addDiagonalTangentRoad(g, 0.14, texMat(tex.avenue, 0.92), stoneMat, ctx, INTERNAL_ROAD_Y);

  // NW main block buildings aligned cleanly along the 45° diagonal frontage
  addMiniBuilding(g, 0.24, 0.26, 0.16, -0.1, -0.1, wallA, roofA, "gable", 0.032, Math.PI / 4);
  addMiniBuilding(g, 0.2, 0.23, 0.17, -0.29, -0.26, wallB, roofB, "gable", 0.032, 0);
  addMiniBuilding(g, 0.2, 0.21, 0.16, 0.12, -0.3, wallA, roofA, "gable", 0.032, 0);
  addMiniBuilding(g, 0.17, 0.24, 0.2, -0.3, 0.14, wallB, roofA, "gableZ", 0.032, 0);

  // SE triangular chamfered shopfront block
  addMiniBuilding(g, 0.2, 0.22, 0.16, 0.28, 0.28, wallA, roofB, "hip", 0.032, Math.PI / 4);

  addMicroTree(g, -0.18, 0.032, 0.3, 0.82, PAL.treeLight);
  addMicroTree(g, 0.3, 0.032, -0.22, 0.82, PAL.treeLight);
  addMicroLamp(g, 0.06, 0.036, 0.22);
  addMicroLamp(g, 0.22, 0.036, 0.06);

  attachCurveTraffic(g, curve, { count: 2, speed: 0.09, y: 0.048 });
  return g;
}

/** NEW STANDARD #6 — Cobble Mews: dead-end cul-de-sac entering flush from S(0,0.50)! */
export function buildCobbleMews(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowC);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, true);

  const roadMat = texMat(tex.avenue, 0.92);
  const plainRoad = texMat(tex.asphaltPlain, 0.92);
  plainRoad.polygonOffset = true;
  plainRoad.polygonOffsetFactor = -1;
  plainRoad.polygonOffsetUnits = -1;
  const sConn = edgeConnectsRoad(ctx, "S");
  const sLen = sConn ? ROAD_JUNCTION_EDGE : 0.35;

  const curbPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.16, Math.min(0.435, sLen)), stoneMat);
  curbPlane.rotation.x = -Math.PI / 2;
  curbPlane.position.set(0, ROAD_CURB_Y - 0.0008, Math.min(0.435, sLen) / 2);
  g.add(curbPlane);

  const lane = new THREE.Mesh(new THREE.PlaneGeometry(0.13, sLen), roadMat);
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(0, INTERNAL_ROAD_Y, sLen / 2);
  lane.receiveShadow = true;
  g.add(lane);

  const courtCurb = new THREE.Mesh(new THREE.CircleGeometry(0.195, 22), stoneMat);
  courtCurb.rotation.x = -Math.PI / 2;
  courtCurb.position.set(0, ROAD_CURB_Y - 0.0005, -0.02);
  g.add(courtCurb);
  const court = new THREE.Mesh(new THREE.CircleGeometry(0.18, 22), plainRoad);
  court.rotation.x = -Math.PI / 2;
  court.position.set(0, INTERNAL_ROAD_Y + 0.0006, -0.02);
  court.receiveShadow = true;
  g.add(court);

  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 0.026, 12), stoneMat);
  planter.position.set(0, 0.044, -0.02);
  g.add(planter);
  addMicroTree(g, 0, 0.055, -0.02, 0.95, PAL.blossom);

  const ringHomes: Array<[number, number, number, boolean]> = [
    [-0.28, -0.24, 0.55, true],
    [0.0, -0.32, 0, false],
    [0.28, -0.24, -0.55, true],
    [-0.31, 0.04, Math.PI / 2, false],
    [0.31, 0.04, -Math.PI / 2, true],
    [-0.25, 0.29, 0, true],
  ];
  for (const [hx, hz, rot, alt] of ringHomes) {
    addMiniBuilding(g, 0.18, alt ? 0.22 : 0.25, 0.15, hx, hz, alt ? wallA : wallB, alt ? roofA : roofB, "gable", 0.032, rot);
  }
  addMicroTree(g, 0.25, 0.032, 0.29, 0.92, PAL.treeMid);
  addMicroLamp(g, -0.09, 0.036, 0.25);
  addMicroLamp(g, 0.09, 0.036, -0.18);
  return g;
}

/** NEW STANDARD #7 — Stone Winery Row: curving country lane perpendicular at W(-0.50,0) ↔ E(+0.50,0)! */
export function buildStoneWineryRow(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowC);
  const wallB = facadeMat(tex.facadeLowA);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, true);

  const wConn = edgeConnectsRoad(ctx, "W");
  const eConn = edgeConnectsRoad(ctx, "E");
  const pts: Array<[number, number]> = [];
  if (wConn) pts.push([-PLAZA_JUNCTION_EDGE, 0], [-0.36, 0]);
  else pts.push([-0.35, 0]);
  pts.push([-0.14, 0.11], [0.14, -0.06]);
  if (eConn) pts.push([0.36, 0], [PLAZA_JUNCTION_EDGE, 0]);
  else pts.push([0.35, 0]);

  const curve = addCurvedRibbon(
    g,
    pts,
    0.11,
    texMat(tex.plaza, 0.92),
    PLAZA_LANE_Y,
    stoneMat,
    24
  );

  addMiniBuilding(g, 0.22, 0.19, 0.16, -0.24, -0.24, wallA, roofA, "gable", 0.032, 0.15);
  addMiniBuilding(g, 0.18, 0.23, 0.15, 0.02, -0.27, wallB, roofA, "gable", 0.032, -0.1);
  addMiniBuilding(g, 0.2, 0.17, 0.15, 0.26, -0.29, wallA, roofA, "hip", 0.032, -0.2);

  const vineMat = matte(PAL.vine, 0.9);
  for (let r = 0; r < 4; r++) {
    addBox(g, 0.38, 0.028, 0.024, 0.1, 0.046, 0.18 + r * 0.058, vineMat, -0.14);
  }
  for (const [tx, tz] of [[-0.36, -0.24], [-0.32, 0.3], [-0.16, 0.34], [0.36, 0.22]]) {
    addMicroPine(g, tx, 0.032, tz, 0.92, PAL.treeDark);
  }
  addMicroLamp(g, -0.06, 0.036, 0.12);
  attachCurveTraffic(g, curve, { count: 1, speed: 0.065, y: 0.046 });
  return g;
}

/** NEW STANDARD #8 — Artisan Corner: sweeping 90° street bend perpendicular at S(0,0.50) ↔ E(0.50,0)! */
export function buildArtisanCorner(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  const sConn = edgeConnectsRoad(ctx, "S");
  const eConn = edgeConnectsRoad(ctx, "E");
  const pts: Array<[number, number]> = [];
  if (sConn) pts.push([0, ROAD_JUNCTION_EDGE], [0, 0.35]);
  else pts.push([0, 0.35]);
  pts.push([0.02, 0.16], [0.16, 0.02]);
  if (eConn) pts.push([0.35, 0], [ROAD_JUNCTION_EDGE, 0]);
  else pts.push([0.35, 0]);

  const curve = addCurvedRibbon(
    g,
    pts,
    0.14,
    texMat(tex.avenue, 0.92),
    INTERNAL_ROAD_Y,
    stoneMat,
    24
  );

  addMiniBuilding(g, 0.24, 0.28, 0.24, -0.22, -0.22, wallA, roofB, "hip", 0.032, 0);
  const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.34, 10), wallB);
  turret.position.set(-0.08, 0.2, -0.08);
  g.add(turret);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.12, 10), texMat(tex.roofCopper));
  cone.position.set(-0.08, 0.43, -0.08);
  g.add(cone);

  addMiniBuilding(g, 0.18, 0.23, 0.22, -0.28, 0.16, wallB, roofA, "gableZ");
  addMiniBuilding(g, 0.22, 0.24, 0.18, 0.16, -0.28, wallA, roofA, "gable");

  addMicroTree(g, 0.28, 0.032, 0.26, 0.92, PAL.treeLight);
  addMicroTree(g, 0.34, 0.032, 0.16, 0.78, PAL.blossom);
  addMicroLamp(g, 0.18, 0.036, 0.18);
  addMicroLamp(g, -0.1, 0.036, 0.28);

  attachCurveTraffic(g, curve, { count: 2, speed: 0.085, y: 0.048 });
  return g;
}
