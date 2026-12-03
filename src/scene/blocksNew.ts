import * as THREE from "three";
import { BlockContext, Cardinal, edgeConnectsRoad, getActiveWaterDirs } from "@/lib/topology";
import { EUROPEAN_PALETTE } from "./palette";
import { EuropeanTextureSet } from "./textures";
import {
  PLAZA_JUNCTION_EDGE,
  PLAZA_LANE_Y,
  WATER_SURFACE_Y,
  addAO,
  addArchedFootbridge,
  addBlockBase,
  addBox,
  addCarvedRiverBase,
  addCurvedRibbon,
  addMicroLamp,
  addMicroPine,
  addMicroTree,
  addMiniBuilding,
  addSpringGrotto,
  addWispySmoke,
  distToPolyline,
  distToSegment,
  facadeMat,
  makeLanternMat,
  makeWaterMaterial,
  matte,
  texMat,
} from "./blockPrimitives";

const PAL = EUROPEAN_PALETTE;

const DIR_VEC: Record<Cardinal, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

// ─── Shared Mountain / Rocky Crag Primitives (1:500 Faceted European Geology) ─

function addRockMass(
  parent: THREE.Object3D,
  rTop: number,
  rBot: number,
  h: number,
  x: number,
  yBase: number,
  z: number,
  mat: THREE.Material,
  sides = 7,
  rotY = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, sides), mat);
  m.position.set(x, yBase + h / 2, z);
  m.rotation.y = rotY;
  parent.add(m);
  return m;
}

function addSnowPeak(
  parent: THREE.Object3D,
  rBot: number,
  h: number,
  x: number,
  yBase: number,
  z: number,
  rockMat: THREE.Material,
  snowMat: THREE.Material,
  sides = 6,
  rotY = 0
): void {
  const lowerH = h * 0.62;
  const rMid = rBot * 0.42;
  addRockMass(parent, rMid, rBot, lowerH, x, yBase, z, rockMat, sides, rotY);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(rMid * 1.04, h * 0.44, sides), snowMat);
  cap.position.set(x, yBase + lowerH + h * 0.22 - 0.01, z);
  cap.rotation.y = rotY;
  parent.add(cap);
}

// ═════════════════════════════════════════════════════════════════════════════
// MICRO NEW (3) — Buildings + Hills + Super-Rare Crag Chapel
// ═════════════════════════════════════════════════════════════════════════════

/** MICRO #7 (Common) — Corner Bakery Row: Micro tier WITH cozy buildings & pocket courtyard! */
export function buildCornerBakeryRow(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallC = facadeMat(tex.facadeLowC);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.82);
  const plazaMat = texMat(tex.plaza, 0.9);
  addBlockBase(g, tex, false);

  if (edgeConnectsRoad(ctx, "S")) {
    addBox(g, 0.16, 0.005, 0.1, 0, PLAZA_LANE_Y - 0.0025, 0.409, plazaMat);
  }

  // Three intimate 1:500 European houses forming a sunny L-shaped corner patio
  addAO(g, tex, 0.28, 0.24, -0.22, -0.22);
  addMiniBuilding(g, 0.24, 0.24, 0.2, -0.22, -0.22, wallC, roofA, "gable");
  addMiniBuilding(g, 0.22, 0.2, 0.19, 0.04, -0.24, wallA, roofB, "gable");
  addMiniBuilding(g, 0.2, 0.22, 0.24, -0.26, 0.06, wallA, roofA, "gableZ");

  // Warm bakery linen awning + tiny chimney wisp
  const awning = addBox(g, 0.19, 0.014, 0.07, -0.21, 0.11, -0.09, matte(0xd96b4e, 0.88));
  awning.rotation.x = 0.28;
  addBox(g, 0.024, 0.06, 0.024, -0.18, 0.34, -0.24, texMat(tex.stone));
  addWispySmoke(g, -0.18, 0.38, -0.24);

  // Sunny cobbled terrace with two flowering courtyard trees & bistro tables
  for (const [bx, bz] of [[0.14, 0.08], [0.24, 0.18]]) {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.016, 0.026, 8), matte(PAL.wood));
    tbl.position.set(bx, 0.045, bz);
    g.add(tbl);
  }
  addMicroTree(g, 0.27, 0.032, -0.22, 0.92, PAL.blossom);
  addMicroTree(g, 0.26, 0.032, 0.28, 0.86, PAL.treeMid);
  addMicroTree(g, -0.04, 0.032, 0.26, 0.78, PAL.treeLight);
  addMicroLamp(g, 0.02, 0.032, 0.04);
  addMicroLamp(g, -0.1, 0.032, 0.3);
  return g;
}

/** MICRO #9 (Rare) — Alpine Pine Knoll: sculpted wooded rocky hillock & timber belvedere! */
export function buildAlpinePineKnoll(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x8e867a, 0.94);
  const mossMat = texMat(tex.meadow, 0.92);
  const woodMat = matte(PAL.wood, 0.88);
  const roofMat = texMat(tex.roofTerracotta, 0.82);
  addBlockBase(g, tex, true);

  // Layered organic rocky limestone knoll + mossy grass cap
  addRockMass(g, 0.32, 0.4, 0.12, -0.02, 0.032, -0.03, rockMat, 7, 0.3);
  addRockMass(g, 0.24, 0.31, 0.11, -0.04, 0.145, -0.05, mossMat, 7, 0.6);
  addRockMass(g, 0.14, 0.21, 0.1, -0.06, 0.245, -0.06, rockMat, 6, 0.2);
  addRockMass(g, 0.11, 0.14, 0.04, -0.06, 0.34, -0.06, mossMat, 6, 0.2);

  // Small shoulder crag on the east slope
  addRockMass(g, 0.08, 0.16, 0.16, 0.22, 0.032, 0.12, rockMat, 6, 0.9);

  // Miniature timber mountain lookout shelter perched on the summit
  const hut = new THREE.Group();
  hut.position.set(-0.06, 0.38, -0.06);
  for (const [px, pz] of [[-0.045, -0.045], [0.045, -0.045], [-0.045, 0.045], [0.045, 0.045]]) {
    addBox(hut, 0.012, 0.07, 0.012, px, 0.035, pz, woodMat);
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.055, 4), roofMat);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = 0.095;
  hut.add(cap);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), makeLanternMat());
  lantern.position.y = 0.05;
  lantern.userData.noShadow = true;
  hut.add(lantern);
  g.add(hut);

  // Dense alpine pine forest standing cleanly on exposed ledges (never clipped inside rock tiers)
  const pines: Array<[number, number, number, number]> = [
    [-0.25, 0.032, -0.24, 0.96],
    [0.24, 0.032, -0.24, 0.9],
    [-0.2, 0.255, 0.1, 0.82],
    [0.14, 0.255, 0.06, 0.78],
    [-0.33, 0.032, 0.24, 1.05],
    [-0.14, 0.032, 0.33, 0.94],
    [0.12, 0.032, 0.32, 0.9],
    [0.33, 0.032, -0.26, 0.98],
    [0.34, 0.032, 0.04, 0.88],
    [-0.32, 0.032, -0.3, 1.0],
  ];
  for (const [px, py, pz, sc] of pines) {
    addMicroPine(g, px, py, pz, sc, PAL.treeDark);
  }
  addMicroTree(g, 0.22, 0.032, 0.28, 0.85, PAL.treeMid);
  addMicroLamp(g, 0.04, 0.032, 0.34);
  return g;
}

/** MICRO #10 (Super Rare) — Hilltop Chapel Crag: dramatic limestone crag + whitewashed chapel & copper spire! */
export function buildHilltopChapel(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x948b7e, 0.94);
  const stoneMat = texMat(tex.stone, 0.86);
  const plasterMat = matte(0xf2ebe0, 0.9);
  const copperMat = texMat(tex.roofCopper, 0.58, 0.22);
  addBlockBase(g, tex, true);

  // Dramatic 3-stepped limestone crag peak rising toward NW (leaving clear SE approach apron)
  addRockMass(g, 0.29, 0.36, 0.14, -0.05, 0.032, -0.07, rockMat, 7, 0.4);
  addRockMass(g, 0.21, 0.28, 0.15, -0.06, 0.165, -0.09, rockMat, 7, 0.8);
  addRockMass(g, 0.17, 0.2, 0.12, -0.07, 0.31, -0.11, stoneMat, 8, 0.2);

  // Winding stone pilgrimage path skirting cleanly outside Tier 1 rock and stopping at the asphalt edge!
  const sConn = edgeConnectsRoad(ctx, "S");
  addCurvedRibbon(
    g,
    sConn
      ? [[0, PLAZA_JUNCTION_EDGE], [0, 0.36], [0.18, 0.31], [0.29, 0.19]]
      : [[0, 0.35], [0.18, 0.31], [0.29, 0.19]],
    0.075,
    texMat(tex.plaza, 0.92),
    PLAZA_LANE_Y,
    stoneMat,
    18
  );

  // Luminous whitewashed European hilltop chapel perched at y = 0.43!
  const chapel = new THREE.Group();
  chapel.position.set(-0.07, 0.43, -0.11);
  chapel.rotation.y = 0.25;
  addMiniBuilding(chapel, 0.15, 0.14, 0.22, 0, 0, plasterMat, copperMat, "gable", 0);
  // Slender bell turret + glowing belfry lantern + copper needle spire
  addBox(chapel, 0.065, 0.22, 0.065, 0, 0.11, -0.08, plasterMat);
  addBox(chapel, 0.042, 0.038, 0.07, 0, 0.18, -0.08, makeLanternMat());
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.14, 4), copperMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 0.29, -0.08);
  chapel.add(spire);
  g.add(chapel);

  // Sentinel cypresses framing the crag slopes cleanly outside upper tiers
  for (const [cx, cy, cz, sc] of [
    [-0.27, 0.032, -0.28, 0.95],
    [0.24, 0.032, -0.26, 0.92],
    [-0.31, 0.032, 0.22, 1.0],
    [-0.14, 0.032, 0.33, 0.88],
    [0.32, 0.032, -0.06, 0.9],
    [0.32, 0.032, 0.28, 0.86],
  ]) {
    addMicroPine(g, cx, cy, cz, sc, PAL.treeDark);
  }
  addMicroLamp(g, 0.08, 0.032, 0.33);
  return g;
}

// ═════════════════════════════════════════════════════════════════════════════
// STANDARD NEW (2) — Adaptive Watermill Creek + Super-Rare Mountain Hamlet
// ═════════════════════════════════════════════════════════════════════════════

/** STANDARD #9 (Rare · ADAPTIVE WATER) — Millstream Hamlet: sunken stream + animated waterwheel! */
export function buildMillstreamHamlet(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const wallA = facadeMat(tex.facadeLowA);
  const wallC = facadeMat(tex.facadeLowC);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.82);
  const stoneMat = texMat(tex.stone, 0.88);
  const woodMat = matte(PAL.wood, 0.88);

  const waterDirs = getActiveWaterDirs(ctx);
  const halfChannel = 0.085;

  let waterSDF: (x: number, z: number) => number;
  let springCenter: [number, number] | null = null;
  let bridgeSpec: { x: number; z: number; rotY: number } | null = null;

  if (waterDirs.length === 0) {
    // Isolated millpond on southern half leaving dry north bank for the watermill!
    waterSDF = (x, z) => distToSegment(x, z, -0.14, 0.12, 0.16, 0.14) - 0.135;
  } else if (waterDirs.length === 1) {
    const [dx, dz] = DIR_VEC[waterDirs[0]];
    const sx = -dx * 0.14;
    const sz = -dz * 0.14;
    springCenter = [sx, sz];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0, sz),
      new THREE.Vector3(dx * 0.16, 0, dz * 0.16),
      new THREE.Vector3(dx * 0.48, 0, dz * 0.48),
    ]);
    const poly = curve.getPoints(14).map((p): [number, number] => [p.x, p.z]);
    waterSDF = (x, z) => Math.min(Math.hypot(x - sx, z - sz) - 0.1, distToPolyline(x, z, poly) - halfChannel);
    addSpringGrotto(g, stoneMat, sx, sz, Math.atan2(dx, dz));
  } else if (waterDirs.length === 2) {
    const [ax, az] = DIR_VEC[waterDirs[0]];
    const [bx, bz] = DIR_VEC[waterDirs[1]];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax * 0.48, 0, az * 0.48),
      new THREE.Vector3(ax * 0.3, 0, az * 0.3),
      new THREE.Vector3((ax + bx) * 0.1, 0, (az + bz) * 0.1),
      new THREE.Vector3(bx * 0.3, 0, bz * 0.3),
      new THREE.Vector3(bx * 0.48, 0, bz * 0.48),
    ]);
    const poly = curve.getPoints(18).map((p): [number, number] => [p.x, p.z]);
    waterSDF = (x, z) => distToPolyline(x, z, poly) - halfChannel;
    bridgeSpec = {
      x: (ax + bx) * 0.12,
      z: (az + bz) * 0.12,
      rotY: Math.atan2(bx - ax, bz - az) + Math.PI / 2,
    };
  } else {
    const branches = waterDirs.map((d): Array<[number, number]> => {
      const [dx, dz] = DIR_VEC[d];
      return [[0, 0], [dx * 0.48, dz * 0.48]];
    });
    waterSDF = (x, z) => {
      let best = Math.hypot(x, z) - 0.12;
      for (const br of branches) {
        const d = distToPolyline(x, z, br) - halfChannel;
        if (d < best) best = d;
      }
      return best;
    };
  }

  addCarvedRiverBase(g, tex, waterSDF, waterDirs);
  if (bridgeSpec) {
    addArchedFootbridge(g, stoneMat, bridgeSpec.x, bridgeSpec.z, bridgeSpec.rotY, 0.25);
  }

  // Pick the best dry bank corner for the iconic stone Watermill + rotating wooden wheel!
  const millSlots: Array<[number, number, number, number]> = [
    [-0.24, -0.24, 0.12, 0.08],
    [0.24, -0.24, -0.12, 0.08],
    [-0.24, 0.24, 0.12, -0.08],
    [0.24, 0.24, -0.12, -0.08],
  ];
  let millSlot = millSlots[0];
  let bestMillClear = -Infinity;
  for (const s of millSlots) {
    const clear = waterSDF(s[0], s[1]);
    if (clear > bestMillClear) {
      bestMillClear = clear;
      millSlot = s;
    }
  }

  // Stone Millhouse + animated wooden waterwheel dipping right toward the creek!
  const [mx, mz, wxOff, wzOff] = millSlot;
  addMiniBuilding(g, 0.23, 0.25, 0.2, mx, mz, wallC, roofA, "gable");
  addBox(g, 0.024, 0.06, 0.024, mx - 0.04, 0.36, mz - 0.02, stoneMat);
  addWispySmoke(g, mx - 0.04, 0.4, mz - 0.02);

  const wheel = new THREE.Group();
  wheel.position.set(mx + wxOff, 0.082, mz + wzOff);
  wheel.userData.animType = "waterwheel";
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 14), woodMat);
  rim.rotation.y = Math.PI / 2;
  wheel.add(rim);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.135, 0.01), woodMat);
    spoke.rotation.x = (i / 6) * Math.PI;
    wheel.add(spoke);
  }
  g.add(wheel);

  // Second dry miller's cottage on an opposite dry corner (strict bank clearance so corners stay dry!)
  for (const [cx, cz] of millSlots) {
    if (cx === mx && cz === mz) continue;
    if (waterSDF(cx, cz) > 0.135 && (!springCenter || Math.hypot(cx - springCenter[0], cz - springCenter[1]) > 0.24)) {
      addMiniBuilding(g, 0.2, 0.21, 0.18, cx, cz, wallA, roofB, "gable");
      break;
    }
  }

  // Strictly dry riverbank trees & warm lamp
  for (const [tx, tz, sc, pine] of [
    [-0.34, 0.02, 0.85, false],
    [0.34, 0.02, 0.85, true],
    [0.02, -0.34, 0.88, false],
    [0.02, 0.34, 0.88, true],
    [-0.31, 0.31, 0.9, false],
    [0.31, 0.31, 0.9, true],
    [0.31, -0.31, 0.88, false],
  ] as Array<[number, number, number, boolean]>) {
    if (waterSDF(tx, tz) < 0.09) continue;
    if (Math.hypot(tx - mx, tz - mz) < 0.22) continue;
    if (springCenter && Math.hypot(tx - springCenter[0], tz - springCenter[1]) < 0.2) continue;
    if (pine) addMicroPine(g, tx, 0.032, tz, sc, PAL.treeDark);
    else addMicroTree(g, tx, 0.032, tz, sc, PAL.treeLight);
  }
  // Place lamp only on guaranteed dry ground
  const lampPts: Array<[number, number]> = [
    [mx * 0.55, mz * 0.55],
    [mx * 0.85, mz * 0.35],
    [mx * 0.35, mz * 0.85],
  ];
  for (const [lx, lz] of lampPts) {
    if (waterSDF(lx, lz) > 0.085) {
      addMicroLamp(g, lx, 0.032, lz);
      break;
    }
  }
  return g;
}

/** STANDARD #10 (Super Rare · MOUNTAIN) — Alpine Ridge Hamlet: terraced granite mountain & stone chalets! */
export function buildAlpineRidgeHamlet(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x888178, 0.94);
  const darkRock = matte(0x726c64, 0.95);
  const snowMat = matte(0xf0eee8, 0.92);
  const wallA = facadeMat(tex.facadeLowA);
  const wallC = facadeMat(tex.facadeLowC);
  const roofA = texMat(tex.roofTerracotta, 0.82);
  const roofB = texMat(tex.roofSlate, 0.82);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, true);

  // Steep granite mountain ridge rising along the northern half (with snow-dusted crest!)
  addRockMass(g, 0.34, 0.4, 0.16, -0.02, 0.032, -0.14, rockMat, 7, 0.3);
  addRockMass(g, 0.21, 0.26, 0.16, -0.08, 0.185, -0.2, darkRock, 6, 0.7);
  addSnowPeak(g, 0.18, 0.42, -0.14, 0.24, -0.24, darkRock, snowMat, 6, 0.4);
  addRockMass(g, 0.14, 0.19, 0.22, 0.2, 0.18, -0.2, rockMat, 6, 0.1);

  // Approach village lane entering from S when connected (clear of Tier 1 rock and asphalt!)
  if (edgeConnectsRoad(ctx, "S")) {
    addCurvedRibbon(
      g,
      [[0, PLAZA_JUNCTION_EDGE], [0, 0.38], [0.04, 0.3]],
      0.1,
      texMat(tex.plaza, 0.92),
      PLAZA_LANE_Y,
      stoneMat,
      14
    );
  }

  // 5 cozy alpine chalets stepped cleanly on exposed terraces at 3 distinct elevations!
  addMiniBuilding(g, 0.16, 0.17, 0.14, 0.2, -0.2, wallC, roofB, "gable", 0.4, -0.2);
  addMiniBuilding(g, 0.15, 0.16, 0.13, -0.26, 0.04, wallA, roofA, "gable", 0.192, 0.28);
  addMiniBuilding(g, 0.15, 0.17, 0.13, 0.14, 0.06, wallC, roofA, "gable", 0.192, -0.22);
  addMiniBuilding(g, 0.17, 0.17, 0.15, -0.22, 0.28, wallA, roofB, "gable", 0.032, 0.12);
  addMiniBuilding(g, 0.16, 0.16, 0.15, 0.25, 0.28, wallC, roofA, "gable", 0.032, -0.18);

  addWispySmoke(g, 0.2, 0.62, -0.2);
  addWispySmoke(g, -0.22, 0.26, 0.28);

  for (const [px, py, pz, sc] of [
    [-0.34, 0.032, -0.28, 0.95],
    [0.34, 0.032, -0.26, 0.9],
    [-0.04, 0.192, 0.08, 0.76],
    [-0.35, 0.032, 0.18, 0.92],
    [0.35, 0.032, 0.12, 0.88],
    [0.06, 0.032, 0.34, 0.84],
  ]) {
    addMicroPine(g, px, py, pz, sc, PAL.treeDark);
  }
  addMicroLamp(g, -0.05, 0.032, 0.3);
  return g;
}

// ═════════════════════════════════════════════════════════════════════════════
// DEEP WORK NEW (2) — Cliffside Abbey + Super-Rare Roman Aqueduct Gorge
// ═════════════════════════════════════════════════════════════════════════════

/** DEEP #9 (Rare · MOUNTAIN) — Cliffside Abbey: stratified granite cliff crowned by a Romanesque monastery! */
export function buildCliffsideAbbey(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x827a70, 0.95);
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const copperMat = texMat(tex.roofCopper, 0.58, 0.24);
  addBlockBase(g, tex, true);

  // Towering stratified cliff massif with dramatic vertical stone buttresses supporting all 4 bastion corners
  addRockMass(g, 0.35, 0.4, 0.22, 0, 0.032, -0.09, rockMat, 7, 0.35);
  addRockMass(g, 0.31, 0.35, 0.2, 0, 0.245, -0.09, rockMat, 7, 0.55);
  addBox(g, 0.52, 0.08, 0.44, 0, 0.46, -0.09, stoneMat); // Fortified abbey terrace bastion!
  for (const [bx, bz] of [[-0.22, -0.27], [0.22, -0.27], [-0.22, 0.09], [0.22, 0.09]]) {
    addBox(g, 0.075, 0.42, 0.075, bx, 0.242, bz, stoneMat);
  }

  // Connecting stone ramp at base when South connects to an avenue (skirting cleanly outside Tier 1!)
  if (edgeConnectsRoad(ctx, "S")) {
    addCurvedRibbon(
      g,
      [[0, PLAZA_JUNCTION_EDGE], [0, 0.38], [0.16, 0.32]],
      0.09,
      texMat(tex.plaza, 0.92),
      PLAZA_LANE_Y,
      stoneMat,
      14
    );
  }

  // Romanesque Abbey Complex atop the cliff (y = 0.50!)
  const topY = 0.5;
  addMiniBuilding(g, 0.44, 0.2, 0.14, 0, -0.2, midA, roofA, "gable", topY);
  addMiniBuilding(g, 0.12, 0.17, 0.26, -0.17, -0.03, midA, roofA, "gableZ", topY);
  addMiniBuilding(g, 0.12, 0.17, 0.26, 0.17, -0.03, midA, roofA, "gableZ", topY);
  // Cloister green court + twin Romanesque bell tower
  addBox(g, 0.18, 0.012, 0.18, 0, topY + 0.006, -0.02, texMat(tex.meadow, 0.9));
  addBox(g, 0.095, 0.38, 0.095, -0.16, topY + 0.19, -0.2, stoneMat);
  addBox(g, 0.055, 0.05, 0.1, -0.16, topY + 0.32, -0.2, makeLanternMat());
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.054, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  dome.position.set(-0.16, topY + 0.38, -0.2);
  g.add(dome);

  // Hillside cypresses hugging the cliff base
  for (const [cx, cy, cz, sc] of [
    [-0.33, 0.032, 0.24, 1.0],
    [-0.18, 0.032, 0.33, 0.92],
    [0.24, 0.032, 0.3, 0.95],
    [0.34, 0.032, 0.16, 0.88],
    [-0.34, 0.032, -0.28, 0.92],
    [0.34, 0.032, -0.28, 0.92],
  ]) {
    addMicroPine(g, cx, cy, cz, sc, PAL.treeDark);
  }
  addMicroLamp(g, 0, 0.036, 0.34);
  return g;
}

/** DEEP #10 (Super Rare · MOUNTAIN + ADAPTIVE WATER) — Roman Aqueduct Gorge: sunken river + 2-tier Pont du Gard! */
export function buildAqueductValley(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x8f877a, 0.94);
  const stoneMat = texMat(tex.stone, 0.86);
  const waterMat = makeWaterMaterial();

  const waterDirs = getActiveWaterDirs(ctx);
  const halfChannel = 0.088;

  // Determine main river axis (default W ↔ E, or N ↔ S if connected vertically!)
  const verticalFlow =
    (waterDirs.includes("N") || waterDirs.includes("S")) &&
    !waterDirs.includes("E") &&
    !waterDirs.includes("W");

  let waterSDF: (x: number, z: number) => number;
  if (waterDirs.length === 0) {
    // Serene rocky gorge lagoon
    waterSDF = (x, z) => distToSegment(x, z, -0.16, 0, 0.16, 0) - 0.125;
  } else if (waterDirs.length === 1) {
    const [dx, dz] = DIR_VEC[waterDirs[0]];
    const sx = -dx * 0.16;
    const sz = -dz * 0.16;
    waterSDF = (x, z) =>
      Math.min(
        Math.hypot(x - sx, z - sz) - 0.11,
        distToSegment(x, z, sx, sz, dx * 0.48, dz * 0.48) - halfChannel
      );
    addSpringGrotto(g, stoneMat, sx, sz, Math.atan2(dx, dz));
  } else if (waterDirs.length === 2) {
    const [ax, az] = DIR_VEC[waterDirs[0]];
    const [bx, bz] = DIR_VEC[waterDirs[1]];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax * 0.48, 0, az * 0.48),
      new THREE.Vector3(ax * 0.25, 0, az * 0.25),
      new THREE.Vector3((ax + bx) * 0.08, 0, (az + bz) * 0.08),
      new THREE.Vector3(bx * 0.25, 0, bz * 0.25),
      new THREE.Vector3(bx * 0.48, 0, bz * 0.48),
    ]);
    const poly = curve.getPoints(16).map((p): [number, number] => [p.x, p.z]);
    waterSDF = (x, z) => distToPolyline(x, z, poly) - halfChannel;
  } else {
    const branches = waterDirs.map((d): Array<[number, number]> => {
      const [dx, dz] = DIR_VEC[d];
      return [[0, 0], [dx * 0.48, dz * 0.48]];
    });
    waterSDF = (x, z) => {
      let best = Math.hypot(x, z) - 0.12;
      for (const br of branches) {
        const d = distToPolyline(x, z, br) - halfChannel;
        if (d < best) best = d;
      }
      return best;
    };
  }

  addCarvedRiverBase(g, tex, waterSDF, waterDirs);

  // Monumental Two-Tier Roman Limestone Aqueduct spanning perpendicular over the sunken gorge!
  const aq = new THREE.Group();
  aq.rotation.y = verticalFlow ? Math.PI / 2 : 0;

  // Flanking rocky limestone gorge shoulders placed ONLY on dry ground (never plugging L-bend/confluence water arms!)
  const shoulderCoords: Array<[number, number, number]> = verticalFlow
    ? [[-0.3, 0, 0.3], [0.3, 0, 0.7]]
    : [[0, -0.3, 0.3], [0, 0.3, 0.7]];
  for (const [sx, sz, rot] of shoulderCoords) {
    if (waterSDF(sx, sz) > 0.11) {
      addRockMass(g, 0.16, 0.22, 0.26, sx, 0.032, sz, rockMat, 6, rot);
    }
  }

  // Tier 1 piers (4 tall stone piers creating 3 bold arches across the gorge)
  for (const pz of [-0.33, -0.11, 0.11, 0.33]) {
    addBox(aq, 0.075, 0.24, 0.055, 0, 0.14, pz, stoneMat);
  }
  addBox(aq, 0.08, 0.042, 0.78, 0, 0.275, 0, stoneMat); // Mid-tier entablature cornice

  // Tier 2 arcade (6 slender upper piers creating 5 upper arches)
  for (let i = 0; i < 6; i++) {
    const pz = -0.35 + i * 0.14;
    addBox(aq, 0.056, 0.15, 0.038, 0, 0.37, pz, stoneMat);
  }
  // Upper aqueduct stone water conduit with gleaming turquoise water channel along the crest!
  addBox(aq, 0.068, 0.046, 0.82, 0, 0.465, 0, stoneMat);
  addBox(aq, 0.032, 0.012, 0.8, 0, 0.49, 0, waterMat);
  g.add(aq);

  // Strictly dry Mediterranean pines along the gorge slopes
  for (const [tx, tz, sc] of [
    [-0.31, -0.3, 0.92],
    [0.31, -0.3, 0.88],
    [-0.31, 0.3, 0.9],
    [0.31, 0.3, 0.94],
  ]) {
    if (waterSDF(tx, tz) > 0.09) {
      addMicroPine(g, tx, 0.032, tz, sc, PAL.treeDark);
    }
  }
  addMicroLamp(g, 0.26, 0.032, -0.24);
  return g;
}

// ═════════════════════════════════════════════════════════════════════════════
// HYPER-FOCUS NEW (3) — Venetian Water Palace + Summit Funicular + Mont-Saint Peak
// ═════════════════════════════════════════════════════════════════════════════

/** HYPER #8 (Rare · HYPER WITH ADAPTIVE WATER) — Venetian Water Palace: sunken grand lagoon + Rialto bridge! */
export function buildVenetianWaterPalace(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.85);
  const plazaMat = texMat(tex.plaza, 0.9);
  const midA = facadeMat(tex.facadeMidA);
  const copperMat = texMat(tex.roofCopper, 0.56, 0.25);
  const waterMat = makeWaterMaterial();

  const waterDirs = getActiveWaterDirs(ctx);
  const openN = waterDirs.includes("N");
  const openE = waterDirs.includes("E");
  const openS = waterDirs.includes("S");
  const openW = waterDirs.includes("W");

  // Sunken grand lagoon waterbed & unified water surface (WATER_SURFACE_Y = 0.023)
  addBox(g, 0.86, 0.01, 0.86, 0, 0.005, 0, stoneMat);
  const lagoon = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), waterMat);
  lagoon.rotation.x = -Math.PI / 2;
  lagoon.position.y = WATER_SURFACE_Y;
  lagoon.receiveShadow = true;
  g.add(lagoon);

  // Flush water outlet tongues to ±0.505 on every connected water/waterfall edge
  for (const dir of waterDirs) {
    const isNS = dir === "N" || dir === "S";
    const sign = dir === "S" || dir === "E" ? 1 : -1;
    const tongue = new THREE.Mesh(
      new THREE.PlaneGeometry(isNS ? 0.2 : 0.09, isNS ? 0.09 : 0.2),
      waterMat
    );
    tongue.rotation.x = -Math.PI / 2;
    tongue.position.set(isNS ? 0 : sign * 0.462, WATER_SURFACE_Y, isNS ? sign * 0.462 : 0);
    tongue.receiveShadow = true;
    g.add(tongue);
  }

  // Grand Marble Waterfront Quay Platform on the North half (splits cleanly if North opens to water)
  if (!openN) {
    addBox(g, 0.86, 0.034, 0.42, 0, 0.017, -0.22, plazaMat);
    addBox(g, 0.86, 0.037, 0.028, 0, 0.0185, -0.01, stoneMat);
  } else {
    addBox(g, 0.34, 0.034, 0.42, -0.26, 0.017, -0.22, plazaMat);
    addBox(g, 0.34, 0.034, 0.42, 0.26, 0.017, -0.22, plazaMat);
  }

  // South marble embankment promenade (leaves open center channel if South opens to water!)
  if (!openS) {
    addBox(g, 0.86, 0.034, 0.14, 0, 0.017, 0.36, plazaMat);
    addBox(g, 0.86, 0.037, 0.024, 0, 0.0185, 0.295, stoneMat);
  } else {
    addBox(g, 0.32, 0.034, 0.14, -0.27, 0.017, 0.36, plazaMat);
    addBox(g, 0.32, 0.034, 0.14, 0.27, 0.017, 0.36, plazaMat);
  }
  if (!openW) addBox(g, 0.06, 0.035, 0.46, -0.4, 0.0175, 0.14, stoneMat);
  if (!openE) addBox(g, 0.06, 0.035, 0.46, 0.4, 0.0175, 0.14, stoneMat);

  // Grand Venetian / Renaissance Water Palace rising on the North marble quay!
  const palaceY = 0.034;
  if (!openN) {
    addBox(g, 0.64, 0.04, 0.3, 0, palaceY + 0.02, -0.2, stoneMat);
    addBox(g, 0.6, 0.32, 0.26, 0, palaceY + 0.2, -0.2, midA);
    addBox(g, 0.62, 0.026, 0.28, 0, palaceY + 0.37, -0.2, stoneMat);

    // 7 slender waterfront arcade columns along the palace loggia + warm foyer glow
    addBox(g, 0.46, 0.11, 0.02, 0, palaceY + 0.12, -0.068, makeLanternMat());
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.16, 6), stoneMat);
      col.position.set(i * 0.08, palaceY + 0.12, -0.05);
      g.add(col);
    }

    // Triple verdigris copper domes (central grand dome + twin flanking cupolas)
    const bigDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      copperMat
    );
    bigDome.position.set(0, palaceY + 0.38, -0.2);
    g.add(bigDome);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), matte(PAL.brass, 0.35, 0.5));
    finial.position.set(0, palaceY + 0.515, -0.2);
    g.add(finial);
    for (const dx of [-0.21, 0.21]) {
      const sub = new THREE.Mesh(
        new THREE.SphereGeometry(0.072, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        copperMat
      );
      sub.position.set(dx, palaceY + 0.38, -0.2);
      g.add(sub);
    }
  } else {
    // Twin symmetrical marble palace wings flanking a North grand canal entrance!
    addMiniBuilding(g, 0.24, 0.34, 0.3, -0.27, -0.22, midA, copperMat, "hip", palaceY);
    addMiniBuilding(g, 0.24, 0.34, 0.3, 0.27, -0.22, midA, copperMat, "hip", palaceY);
  }

  // Arched white marble Rialto-style bridge spanning the grand lagoon when South quay is continuous
  if (!openS) {
    addArchedFootbridge(g, stoneMat, 0, 0.14, 0, 0.34);
  }

  // Miniature dark-wood Venetian gondolas gliding on the sunken lagoon (y = 0.028)
  const gondolaMat = matte(0x2a2623, 0.8);
  for (const [gx, gz, rot] of [[-0.22, 0.14, 0.25], [0.22, 0.16, -0.35]]) {
    const boat = new THREE.Group();
    boat.position.set(gx, WATER_SURFACE_Y + 0.005, gz);
    boat.rotation.y = rot;
    addBox(boat, 0.024, 0.012, 0.11, 0, 0, 0, gondolaMat);
    addBox(boat, 0.02, 0.014, 0.032, 0, 0.01, 0, matte(0xb84a36));
    g.add(boat);
  }

  addMicroLamp(g, -0.28, palaceY, -0.02);
  addMicroLamp(g, 0.28, palaceY, -0.02);
  addMicroLamp(g, -0.24, palaceY, 0.33);
  addMicroLamp(g, 0.24, palaceY, 0.33);
  return g;
}

/** HYPER #9 (Rare · MOUNTAIN + ANIMATED TRANSIT) — Summit Funicular: granite peak + climbing cable car! */
export function buildSummitFunicular(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x827b72, 0.94);
  const darkRock = matte(0x6b665f, 0.95);
  const snowMat = matte(0xf0eee8, 0.92);
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const copperMat = texMat(tex.roofCopper, 0.58, 0.24);
  const ironMat = matte(PAL.iron, 0.5, 0.4);
  addBlockBase(g, tex, true);

  // Dramatic alpine mountain massif nestled in NW half, leaving a clean open SE granite face for the viaduct!
  addRockMass(g, 0.29, 0.36, 0.22, -0.08, 0.032, -0.1, rockMat, 7, 0.25);
  addRockMass(g, 0.23, 0.29, 0.23, -0.11, 0.245, -0.14, darkRock, 7, 0.6);
  addRockMass(g, 0.17, 0.22, 0.21, -0.13, 0.465, -0.17, rockMat, 6, 0.15);
  // Grounded snow-dusted flanking crag peak behind the summit lodge (rises from Tier 1 so it never floats)
  addSnowPeak(g, 0.15, 0.56, -0.25, 0.24, -0.25, darkRock, snowMat, 6, 0.8);

  // Lower stone valley station on the SE base (completely clear of Tier 1 rock) + flush street apron
  if (edgeConnectsRoad(ctx, "S")) {
    addBox(g, 0.16, 0.005, 0.1, 0.22, PLAZA_LANE_Y - 0.0025, 0.409, texMat(tex.plaza, 0.9));
  }
  addMiniBuilding(g, 0.18, 0.13, 0.14, 0.24, 0.28, midA, copperMat, "gable", 0.032);

  // Panoramic copper-roofed Summit Hotel + cantilevered arrival deck at y = 0.688!
  addBox(g, 0.26, 0.032, 0.22, -0.11, 0.688, -0.17, stoneMat);
  addMiniBuilding(g, 0.2, 0.17, 0.14, -0.13, -0.2, midA, copperMat, "hip", 0.704);
  addBox(g, 0.12, 0.024, 0.12, 0.04, 0.682, -0.07, stoneMat); // Cantilevered upper funicular landing
  addBox(g, 0.046, 0.65, 0.046, 0.04, 0.357, -0.07, stoneMat); // Tall masonry pier supporting arrival deck
  addMicroLamp(g, -0.01, 0.704, -0.09);

  // Inclined stone viaduct & twin steel rails running STRICTLY OUTSIDE the SE mountain slope!
  const pStart = new THREE.Vector3(0.2, 0.1, 0.23);
  const pEnd = new THREE.Vector3(0.04, 0.69, -0.07);
  const midP = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
  const trackLen = pStart.distanceTo(pEnd);
  const trackGroup = new THREE.Group();
  trackGroup.position.copy(midP);
  trackGroup.lookAt(pEnd);
  addBox(trackGroup, 0.064, 0.022, trackLen, 0, -0.012, 0, stoneMat);
  addBox(trackGroup, 0.007, 0.008, trackLen, -0.019, 0.004, 0, ironMat);
  addBox(trackGroup, 0.007, 0.008, trackLen, 0.019, 0.004, 0, ironMat);
  g.add(trackGroup);

  // Vertical stone trestle viaduct piers grounding the inclined railway onto the slope
  for (const frac of [0.26, 0.54, 0.8]) {
    const px = pStart.x + (pEnd.x - pStart.x) * frac;
    const py = pStart.y + (pEnd.y - pStart.y) * frac;
    const pz = pStart.z + (pEnd.z - pStart.z) * frac;
    const pierH = Math.max(0.04, py - 0.044);
    addBox(g, 0.044, pierH, 0.044, px, 0.032 + pierH / 2, pz, stoneMat);
  }

  // Animated vintage crimson European funicular car locked to the track's LOCAL quaternion!
  const car = new THREE.Group();
  car.position.copy(midP);
  car.quaternion.copy(trackGroup.quaternion);
  addBox(car, 0.042, 0.034, 0.082, 0, 0.025, 0, matte(PAL.tramRed, 0.8));
  addBox(car, 0.044, 0.015, 0.072, 0, 0.041, 0, matte(PAL.tramCream, 0.85));
  const headGlow = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), makeLanternMat());
  headGlow.position.set(0, 0.024, 0.042);
  headGlow.userData.noShadow = true;
  car.add(headGlow);
  car.userData.animType = "funicular";
  car.userData.pStart = pStart;
  car.userData.pEnd = pEnd;
  g.add(car);

  // Alpine pine groves on the mountain slopes (cleanly outside rock cylinders & viaduct)
  for (const [px, py, pz, sc] of [
    [-0.33, 0.032, 0.25, 1.0],
    [-0.14, 0.032, 0.33, 0.92],
    [0.34, 0.032, 0.08, 0.95],
    [0.28, 0.032, -0.26, 0.9],
    [-0.34, 0.032, -0.02, 0.88],
    [0.18, 0.032, -0.34, 0.85],
  ]) {
    addMicroPine(g, px, py, pz, sc, PAL.treeDark);
  }
  return g;
}

/** HYPER #10 (Super Rare · ULTIMATE MOUNTAIN) — Mont-Saint Peak: snow-dusted granite mountain & fairytale castle! */
export function buildAlpineCastle(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const rockMat = matte(0x7e7a74, 0.94);
  const darkRock = matte(0x63605b, 0.95);
  const snowMat = matte(0xf3f1ec, 0.9);
  const stoneMat = texMat(tex.stone, 0.85);
  const midA = facadeMat(tex.facadeMidA);
  const slateRoof = texMat(tex.roofSlate, 0.78);
  const copperMat = texMat(tex.roofCopper, 0.56, 0.26);
  addBlockBase(g, tex, true);

  // Soaring multi-faceted alpine mountain massif + grounded snow-dusted twin granite crags!
  addRockMass(g, 0.35, 0.4, 0.22, 0, 0.032, -0.05, rockMat, 7, 0.2);
  addRockMass(g, 0.28, 0.34, 0.24, -0.02, 0.24, -0.06, darkRock, 7, 0.65);
  addRockMass(g, 0.22, 0.27, 0.24, -0.02, 0.47, -0.06, rockMat, 6, 0.35);

  // Grounded snow-dusted granite shoulder spires rising from Tier 1 (never floating in mid-air!)
  addSnowPeak(g, 0.15, 0.56, -0.22, 0.19, -0.2, darkRock, snowMat, 6, 0.3);
  addSnowPeak(g, 0.14, 0.48, 0.22, 0.19, -0.18, rockMat, snowMat, 6, 0.9);
  // Crisp snow ledges dusting the upper mountain plateau
  addBox(g, 0.34, 0.022, 0.3, -0.02, 0.71, -0.06, snowMat, 0.2);

  if (edgeConnectsRoad(ctx, "S")) {
    addCurvedRibbon(
      g,
      [[0, PLAZA_JUNCTION_EDGE], [0, 0.39], [0.14, 0.34]],
      0.085,
      texMat(tex.plaza, 0.92),
      PLAZA_LANE_Y,
      stoneMat,
      14
    );
  }

  // Fairytale European Mountain Castle crowning the peak (base y = 0.72 → spire tip y = 1.48!)
  const cy = 0.72;
  const castle = new THREE.Group();
  castle.position.set(-0.02, cy, -0.06);
  castle.rotation.y = 0.18;

  // Curtain walls & central keep with warm glowing windows
  addBox(castle, 0.28, 0.12, 0.24, 0, 0.06, 0, stoneMat);
  addMiniBuilding(castle, 0.2, 0.28, 0.18, 0, 0, midA, slateRoof, "gable", 0.1);

  // 4 corner cylindrical fairy-tale turrets with conical slate/copper spires!
  const turrets: Array<[number, number, number, boolean]> = [
    [-0.12, -0.1, 0.34, false],
    [0.12, -0.1, 0.32, false],
    [-0.12, 0.1, 0.26, true],
    [0.12, 0.1, 0.28, true],
  ];
  for (const [tx, tz, th, useCopper] of turrets) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, th, 10), stoneMat);
    shaft.position.set(tx, th / 2, tz);
    castle.add(shaft);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(0.044, 0.13, 10),
      useCopper ? copperMat : slateRoof
    );
    roof.position.set(tx, th + 0.065, tz);
    castle.add(roof);
  }

  // Soaring central royal spire + golden beacon!
  const mainTower = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.44, 10), midA);
  mainTower.position.set(0, 0.34, -0.02);
  castle.add(mainTower);
  const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.22, 10), copperMat);
  mainSpire.position.set(0, 0.67, -0.02);
  castle.add(mainSpire);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), makeLanternMat());
  beacon.position.set(0, 0.79, -0.02);
  beacon.userData.animType = "beacon";
  beacon.userData.noShadow = true;
  castle.add(beacon);

  g.add(castle);

  // Dense alpine conifers ringing the lower granite slopes cleanly outside Tier 1/2
  for (const [px, py, pz, sc] of [
    [-0.34, 0.032, 0.26, 1.02],
    [-0.16, 0.032, 0.36, 0.92],
    [0.24, 0.032, 0.33, 0.96],
    [0.36, 0.032, 0.12, 0.9],
    [0.35, 0.032, -0.28, 0.95],
    [-0.35, 0.032, -0.28, 0.95],
    [-0.35, 0.032, 0.06, 0.88],
    [0.35, 0.032, -0.06, 0.86],
  ]) {
    addMicroPine(g, px, py, pz, sc, PAL.treeDark);
  }
  addMicroLamp(g, 0.06, 0.032, 0.36);
  return g;
}
