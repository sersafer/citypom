import * as THREE from "three";
import { BlockContext, edgeConnectsRoad, getActiveWaterDirs } from "@/lib/topology";
import { EUROPEAN_PALETTE } from "./palette";
import { EuropeanTextureSet } from "./textures";
import {
  INTERNAL_ROAD_Y,
  PLAZA_JUNCTION_EDGE,
  PLAZA_LANE_Y,
  ROAD_CURB_Y,
  ROAD_JUNCTION_EDGE,
  WATER_SURFACE_Y,
  addAO,
  addArchedFootbridge,
  addBlockBase,
  addBox,
  addContextRoundabout,
  addCurvedRibbon,
  addDiagonalTangentRoad,
  addMicroLamp,
  addMicroPine,
  addMicroTree,
  addMiniBuilding,
  addMiniGable,
  addWispySmoke,
  attachCurveTraffic,
  attachOrbitTraffic,
  facadeMat,
  makeLanternMat,
  makeWaterMaterial,
  matte,
  texMat,
} from "./blockPrimitives";

const PAL = EUROPEAN_PALETTE;

// ═════════════════════════════════════════════════════════════════════════════
// TIER 3 · DEEP WORK (8 Neighborhoods) — Boulevards, Mid-Rise & Waterfronts
// ═════════════════════════════════════════════════════════════════════════════

export function buildCourtyardBlock(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const midB = facadeMat(tex.facadeMidB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  addBlockBase(g, tex, false);

  addBox(g, 0.42, 0.01, 0.42, 0, 0.036, 0, texMat(tex.meadow, 0.92));
  addAO(g, tex, 0.84, 0.84, 0, 0);

  addMiniBuilding(g, 0.4, 0.39, 0.2, -0.19, -0.3, midA, roofA, "gable");
  addMiniBuilding(g, 0.38, 0.43, 0.2, 0.2, -0.3, midB, roofB, "flat");
  addMiniBuilding(g, 0.32, 0.37, 0.2, -0.23, 0.3, midB, roofA, "gable");
  addMiniBuilding(g, 0.32, 0.41, 0.2, 0.23, 0.3, midA, roofB, "gable");
  addMiniBuilding(g, 0.2, 0.4, 0.42, -0.29, 0, midA, roofB, "gableZ");
  addMiniBuilding(g, 0.2, 0.36, 0.42, 0.29, 0, midB, roofA, "gableZ");

  for (const [tx, tz, sc] of [
    [-0.1, -0.09, 0.88], [0.1, -0.1, 0.78], [-0.11, 0.09, 0.82],
    [0.11, 0.1, 0.92], [0, -0.02, 0.72],
  ]) {
    addMicroTree(g, tx, 0.04, tz, sc, tx > 0 ? PAL.treeLight : PAL.treeMid);
  }
  addMicroLamp(g, 0, 0.04, 0.13);
  return g;
}

/**
 * DEEP #2 — Canal Quarter (Bruges / Amsterdam): true sunken stone-walled canal (WATER_SURFACE_Y = 0.023)
 * dynamically routing water to ALL active N/E/S/W water neighbors & cliff edges:
 *  - 0 outlets → enclosed Bruges stone reflecting-pool square flanked by gabled townhouses
 *  - 1 outlet  → canal turning basin + quay townhouses on 3 sides
 *  - 2 outlets → straight or 90° L-bend stone-walled canal + arched footbridge
 *  - 3/4 outlets → grand European canal crossroads with 4 corner townhouse blocks!
 */
export function buildCanalQuarter(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const lowA = facadeMat(tex.facadeLowA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  const plazaMat = texMat(tex.plaza, 0.9);
  const waterMat = makeWaterMaterial();

  const waterDirs = getActiveWaterDirs(ctx);
  const openN = waterDirs.includes("N");
  const openE = waterDirs.includes("E");
  const openS = waterDirs.includes("S");
  const openW = waterDirs.includes("W");

  // Sunken canal bed + continuous water surface plane at WATER_SURFACE_Y (0.023)
  addBox(g, 0.86, 0.01, 0.86, 0, 0.005, 0, stoneMat);
  const waterPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.y = WATER_SURFACE_Y;
  waterPlane.receiveShadow = true;
  g.add(waterPlane);

  // Flush water outlet tongues extending to ±0.505 on every connected water/waterfall arm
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
    g.add(tongue);
  }

  // 4 permanent corner cobbled quay slabs (0.33 × 0.33 each, top at 0.032, leaving 0.20 central canal corridor)
  const cornerCoords: Array<[number, number, boolean]> = [
    [-0.265, -0.265, true],
    [0.265, -0.265, false],
    [-0.265, 0.265, false],
    [0.265, 0.265, true],
  ];
  for (const [cx, cz, alt] of cornerCoords) {
    addBox(g, 0.33, 0.032, 0.33, cx, 0.016, cz, plazaMat);
    // Non-overlapping limestone embankment coping lining the inner canal edges of each corner quay
    addBox(g, 0.31, 0.035, 0.022, cx + (cx < 0 ? -0.01 : 0.01), 0.0175, cz > 0 ? 0.105 : -0.105, stoneMat);
    addBox(g, 0.022, 0.035, 0.33, cx > 0 ? 0.105 : -0.105, 0.0175, cz, stoneMat);

    // Tall narrow gabled Amsterdam/Bruges townhouses on each dry corner
    addMiniBuilding(
      g,
      0.19,
      alt ? 0.44 : 0.39,
      0.2,
      cx + (cx < 0 ? -0.02 : 0.02),
      cz + (cz < 0 ? -0.02 : 0.02),
      alt ? midA : lowB,
      alt ? roofA : roofB,
      "gable"
    );
  }

  // Close every NON-water cardinal arm cleanly (exact 0.20 span matching ±0.10 corners — zero Z-fighting!)
  if (!openN) {
    addBox(g, 0.2, 0.032, 0.33, 0, 0.016, -0.265, plazaMat);
    addBox(g, 0.19, 0.035, 0.024, 0, 0.0175, -0.105, stoneMat);
    addMiniBuilding(g, 0.16, 0.41, 0.19, 0, -0.28, lowA, roofA, "gable");
  }
  if (!openS) {
    addBox(g, 0.2, 0.032, 0.33, 0, 0.016, 0.265, plazaMat);
    addBox(g, 0.19, 0.035, 0.024, 0, 0.0175, 0.105, stoneMat);
    addMicroTree(g, -0.05, 0.032, 0.28, 0.82, PAL.treeMid);
    addMicroTree(g, 0.06, 0.032, 0.3, 0.74, PAL.blossom);
  }
  if (!openW) {
    addBox(g, 0.33, 0.032, 0.2, -0.265, 0.016, 0, plazaMat);
    addBox(g, 0.024, 0.035, 0.19, -0.105, 0.0175, 0, stoneMat);
    addMiniBuilding(g, 0.18, 0.37, 0.16, -0.29, 0, lowB, roofB, "gableZ");
  }
  if (!openE) {
    addBox(g, 0.33, 0.032, 0.2, 0.265, 0.016, 0, plazaMat);
    addBox(g, 0.024, 0.035, 0.19, 0.105, 0.0175, 0, stoneMat);
    addMiniBuilding(g, 0.18, 0.42, 0.16, 0.29, 0, midA, roofA, "gableZ");
  }

  // Arched stone canal footbridge oriented cleanly across the main open canal channel
  if (openW && openE && !openN && !openS) {
    addArchedFootbridge(g, stoneMat, 0, 0, 0, 0.25);
  } else if (openN && openS && !openW && !openE) {
    addArchedFootbridge(g, stoneMat, 0, 0, Math.PI / 2, 0.25);
  } else if (openE && openS && !openN && !openW) {
    addArchedFootbridge(g, stoneMat, 0.04, 0.04, -Math.PI / 4, 0.25);
  } else if (openW && openS && !openN && !openE) {
    addArchedFootbridge(g, stoneMat, -0.04, 0.04, Math.PI / 4, 0.25);
  } else if (openW && openN && !openS && !openE) {
    addArchedFootbridge(g, stoneMat, -0.04, -0.04, -Math.PI / 4, 0.25);
  } else if (openE && openN && !openS && !openW) {
    addArchedFootbridge(g, stoneMat, 0.04, -0.04, Math.PI / 4, 0.25);
  } else if (waterDirs.length === 1) {
    const rot = openN || openS ? Math.PI / 2 : 0;
    addArchedFootbridge(
      g,
      stoneMat,
      openE ? 0.2 : openW ? -0.2 : 0,
      openS ? 0.2 : openN ? -0.2 : 0,
      rot,
      0.24
    );
  }

  addMicroLamp(g, -0.13, 0.034, -0.13);
  addMicroLamp(g, 0.13, 0.034, 0.13);
  return g;
}

export function buildUniversityQuad(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const copperMat = texMat(tex.roofCopper, 0.62, 0.22);
  const roofB = texMat(tex.roofSlate, 0.8);
  addBlockBase(g, tex, false);

  addBox(g, 0.44, 0.01, 0.44, 0, 0.036, 0.08, texMat(tex.meadow, 0.92));
  addMiniBuilding(g, 0.72, 0.32, 0.2, 0, -0.28, midA, roofB, "gable");
  addMiniBuilding(g, 0.18, 0.28, 0.44, -0.28, 0.05, midA, roofB, "gableZ");
  addMiniBuilding(g, 0.18, 0.28, 0.44, 0.28, 0.05, midA, roofB, "gableZ");

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 12), stoneMat);
  drum.position.set(0, 0.39, -0.28);
  g.add(drum);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  dome.position.set(0, 0.44, -0.28);
  g.add(dome);

  addBox(g, 0.055, 0.012, 0.48, 0, 0.038, 0.1, stoneMat);
  for (const [tx, tz] of [[-0.12, 0.02], [0.12, 0.02], [-0.12, 0.22], [0.12, 0.22]]) {
    addMicroTree(g, tx, 0.04, tz, 0.82, PAL.treeMid);
  }
  addMicroLamp(g, -0.06, 0.038, 0.34);
  addMicroLamp(g, 0.06, 0.038, 0.34);
  return g;
}

export function buildAtelierDistrict(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const brickMat = facadeMat(tex.facadeBrick);
  const roofMat = texMat(tex.roofSlate, 0.8);
  const skylightMat = new THREE.MeshStandardMaterial({
    color: 0xaad0db,
    emissive: new THREE.Color(PAL.lanternGlow),
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  skylightMat.userData.isWindow = true;
  addBlockBase(g, tex, false);

  for (let i = 0; i < 3; i++) {
    const z = -0.26 + i * 0.17;
    addBox(g, 0.48, 0.22, 0.16, -0.14, 0.142, z, brickMat);
    addMiniGable(g, 0.16, 0.07, 0.48, -0.14, 0.252, z, roofMat, Math.PI / 2);
    addBox(g, 0.44, 0.03, 0.02, -0.14, 0.28, z + 0.045, skylightMat);
  }
  addMiniBuilding(g, 0.22, 0.36, 0.44, 0.27, -0.12, brickMat, roofMat, "flat");
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.044, 0.62, 10),
    texMat(tex.stone, 0.9)
  );
  stack.position.set(0.27, 0.34, 0.24);
  g.add(stack);
  addWispySmoke(g, 0.27, 0.67, 0.24);

  addMicroTree(g, -0.26, 0.032, 0.28, 0.86, PAL.treeMid);
  addMicroTree(g, -0.06, 0.032, 0.3, 0.78, PAL.treeLight);
  addMicroLamp(g, 0.08, 0.032, 0.25);
  return g;
}

/** NEW DEEP #5 — Haussmann Boulevard: wide Parisian 45° diagonal linking S(0,0.50) ↔ E(0.50,0) perpendicularly! */
export function buildHaussmannBoulevard(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const midB = facadeMat(tex.facadeMidB);
  const slateRoof = texMat(tex.roofSlate, 0.78);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  const curve = addDiagonalTangentRoad(g, 0.17, texMat(tex.avenue, 0.92), stoneMat, ctx, INTERNAL_ROAD_Y);

  // NW grand 5-story Haussmann chamfered apartment wedge facing the diagonal boulevard!
  addMiniBuilding(g, 0.36, 0.44, 0.17, -0.12, -0.12, midA, slateRoof, "hip", 0.032, Math.PI / 4);
  addMiniBuilding(g, 0.2, 0.41, 0.19, -0.31, -0.29, midB, slateRoof, "flat", 0.032, 0);
  addMiniBuilding(g, 0.22, 0.39, 0.17, 0.16, -0.31, midA, slateRoof, "flat", 0.032, 0);
  addMiniBuilding(g, 0.17, 0.4, 0.22, -0.31, 0.16, midB, slateRoof, "flat", 0.032, 0);

  // SE triangular corner Haussmann block
  addMiniBuilding(g, 0.22, 0.42, 0.18, 0.28, 0.28, midB, slateRoof, "hip", 0.032, Math.PI / 4);

  addMicroTree(g, -0.15, 0.032, 0.3, 0.78, PAL.treeMid);
  addMicroTree(g, 0.3, 0.032, -0.16, 0.78, PAL.treeMid);
  addMicroLamp(g, 0.06, 0.036, 0.24);
  addMicroLamp(g, 0.24, 0.036, 0.06);

  attachCurveTraffic(g, curve, { count: 3, speed: 0.1, y: 0.048 });
  return g;
}

/** NEW DEEP #6 — Tramway Avenue: central through-boulevard N ↔ S flush to ±0.50 with moving vintage tram! */
export function buildTramwayAvenue(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  const ironMat = matte(PAL.iron, 0.5, 0.4);
  addBlockBase(g, tex, false);

  const nConn = edgeConnectsRoad(ctx, "N");
  const sConn = edgeConnectsRoad(ctx, "S");
  const nEnd = nConn ? -ROAD_JUNCTION_EDGE : -0.35;
  const sEnd = sConn ? ROAD_JUNCTION_EDGE : 0.35;
  const len = sEnd - nEnd;
  const midZ = (sEnd + nEnd) / 2;

  const curve = addCurvedRibbon(
    g,
    [[0, nEnd], [0, midZ], [0, sEnd]],
    0.19,
    texMat(tex.avenue, 0.92),
    INTERNAL_ROAD_Y,
    stoneMat,
    12
  );

  // Twin steel tram rails + bumper stops at dead ends!
  addBox(g, 0.008, 0.004, len - 0.04, -0.022, INTERNAL_ROAD_Y + 0.002, midZ, ironMat);
  addBox(g, 0.008, 0.004, len - 0.04, 0.022, INTERNAL_ROAD_Y + 0.002, midZ, ironMat);
  if (!nConn) {
    addBox(g, 0.08, 0.022, 0.02, 0, 0.048, nEnd + 0.02, ironMat);
  }
  if (!sConn) {
    addBox(g, 0.08, 0.022, 0.02, 0, 0.048, sEnd - 0.02, ironMat);
  }

  for (const sx of [-0.28, 0.28]) {
    addMiniBuilding(g, 0.24, 0.36, 0.26, sx, -0.26, midA, roofA, "gableZ");
    addMiniBuilding(g, 0.24, 0.41, 0.26, sx, 0.01, lowB, roofB, "gableZ");
    addMiniBuilding(g, 0.24, 0.34, 0.24, sx, 0.27, midA, roofA, "gableZ");
  }

  addMicroLamp(g, -0.13, 0.036, -0.28);
  addMicroLamp(g, 0.13, 0.036, 0.28);
  addMicroLamp(g, -0.13, 0.036, 0.14);

  attachCurveTraffic(g, curve, { count: 1, speed: 0.09, isTram: true, y: 0.04 });
  return g;
}

/**
 * NEW DEEP #7 — Canal Basin: sunken European harbor dock (WATER_SURFACE_Y = 0.023) with sailboats,
 * dynamically opening water mouths to ANY adjacent water neighbor or cliff edge, and connecting its
 * curving quay road cleanly to bordering avenues!
 */
export function buildCanalBasin(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const brickMat = facadeMat(tex.facadeBrick);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  const plazaMat = texMat(tex.plaza, 0.9);
  const waterMat = makeWaterMaterial();

  const waterDirs = getActiveWaterDirs(ctx);
  const openN = waterDirs.includes("N");
  const openE = waterDirs.includes("E");
  const openS = waterDirs.includes("S");
  const openW = waterDirs.includes("W");

  // Sunken harbor floor & unified sunken water plane (WATER_SURFACE_Y = 0.023)
  addBox(g, 0.86, 0.01, 0.86, 0, 0.005, 0, stoneMat);
  const basinWater = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), waterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = WATER_SURFACE_Y;
  basinWater.receiveShadow = true;
  g.add(basinWater);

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

  // L-shaped stone quay deck wrapping NW corner (leaving SE open sunken harbor basin at WATER_SURFACE_Y = 0.023!)
  // Split North / West quays cleanly whenever N or W opens to a neighboring water channel so inlets stay truly sunken!
  if (openN) {
    addBox(g, 0.34, 0.032, 0.34, -0.26, 0.016, -0.26, plazaMat);
    addBox(g, 0.34, 0.032, 0.34, 0.26, 0.016, -0.26, plazaMat);
    addBox(g, 0.024, 0.035, 0.34, -0.1, 0.0175, -0.26, stoneMat);
    addBox(g, 0.024, 0.035, 0.34, 0.1, 0.0175, -0.26, stoneMat);
  } else {
    addBox(g, 0.86, 0.032, 0.34, 0, 0.016, -0.26, plazaMat);
  }
  if (openW) {
    addBox(g, 0.34, 0.032, 0.34, -0.26, 0.016, 0.26, plazaMat);
    addBox(g, 0.34, 0.035, 0.024, -0.26, 0.0175, -0.1, stoneMat);
    addBox(g, 0.34, 0.035, 0.024, -0.26, 0.0175, 0.1, stoneMat);
  } else {
    // Starts cleanly at z = -0.09 (exact edge of North quay slab — zero Z-fighting!)
    addBox(g, 0.34, 0.032, 0.52, -0.26, 0.016, 0.17, plazaMat);
  }
  // Crisp limestone seawall coping framing the harbor edge (flush, non-overlapping)
  if (!openN) addBox(g, 0.52, 0.035, 0.026, 0.17, 0.0175, -0.095, stoneMat);
  if (!openW) addBox(g, 0.026, 0.035, 0.52, -0.095, 0.0175, 0.17, stoneMat);

  // Outer quay retaining rim on E / S if those edges do NOT open to water/waterfall
  if (!openE) {
    addBox(g, 0.06, 0.034, 0.52, 0.4, 0.017, 0.17, stoneMat);
  }
  if (!openS) {
    addBox(g, 0.52, 0.034, 0.06, 0.17, 0.017, 0.4, stoneMat);
  }

  // Waterfront quay road ONLY if at least one of W / N connects to an avenue (and isn't a water inlet)
  const wRoad = !openW && edgeConnectsRoad(ctx, "W");
  const nRoad = !openN && edgeConnectsRoad(ctx, "N");
  if (wRoad || nRoad) {
    const pts: Array<[number, number]> = [];
    if (wRoad) pts.push([-ROAD_JUNCTION_EDGE, 0.02], [-0.34, 0.02]);
    else pts.push([-0.22, 0.06]);
    pts.push([-0.19, -0.06], [-0.15, -0.17], [-0.04, -0.19]);
    if (nRoad) pts.push([0, -0.34], [0, -ROAD_JUNCTION_EDGE]);
    else pts.push([0.07, -0.19]);

    const curve = addCurvedRibbon(
      g,
      pts,
      0.11,
      texMat(tex.avenue, 0.92),
      INTERNAL_ROAD_Y,
      stoneMat,
      24
    );
    attachCurveTraffic(g, curve, { count: 1, speed: 0.075, y: 0.048 });
  }

  // Brick waterfront warehouses strictly on dry NW quays
  addMiniBuilding(g, 0.22, 0.36, 0.16, -0.29, -0.31, brickMat, roofA, "gable");
  if (!openN) addMiniBuilding(g, 0.22, 0.34, 0.16, 0.26, -0.31, midA, roofB, "gable");
  if (!openW) addMiniBuilding(g, 0.16, 0.32, 0.24, -0.31, 0.26, midA, roofB, "gableZ");

  // Wooden harbor jetty & miniature sailboats floating cleanly at WATER_SURFACE_Y (0.023)!
  addBox(g, 0.24, 0.014, 0.052, 0.04, WATER_SURFACE_Y + 0.008, 0.2, matte(PAL.wood));
  const sailMat = matte(0xf6f2e8, 0.9);
  for (const [bx, bz, rot] of [[0.14, 0.08, 0.3], [0.28, 0.23, -0.4], [0.08, 0.31, 0.15]]) {
    const boat = new THREE.Group();
    boat.position.set(bx, WATER_SURFACE_Y + 0.006, bz);
    boat.rotation.y = rot;
    addBox(boat, 0.044, 0.015, 0.095, 0, 0, 0, matte(PAL.wood));
    addBox(boat, 0.006, 0.105, 0.006, 0, 0.052, 0, matte(PAL.iron));
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.088, 3), sailMat);
    sail.position.set(0, 0.058, 0.012);
    boat.add(sail);
    g.add(boat);
  }
  addMicroLamp(g, -0.1, 0.036, -0.1);
  addMicroLamp(g, -0.1, 0.036, 0.24);
  return g;
}

/** NEW DEEP #8 — Civic Conservatory: symmetrical stone pavilions + glass hall + context-adaptive carriage drive! */
export function buildCivicConservatory(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const copperMat = texMat(tex.roofCopper, 0.6, 0.22);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad5de,
    transparent: true,
    opacity: 0.48,
    roughness: 0.14,
    metalness: 0.2,
  });
  addBlockBase(g, tex, true);

  const sConn = edgeConnectsRoad(ctx, "S");
  const eConn = edgeConnectsRoad(ctx, "E");
  const wConn = edgeConnectsRoad(ctx, "W");

  if (sConn) {
    // Grand symmetrical horseshoe carriage drive kissing the South avenue cleanly at z=+0.466!
    const curve = addCurvedRibbon(
      g,
      [
        [-0.24, ROAD_JUNCTION_EDGE],
        [-0.24, 0.36],
        [-0.17, 0.22],
        [0, 0.17],
        [0.17, 0.22],
        [0.24, 0.36],
        [0.24, ROAD_JUNCTION_EDGE],
      ],
      0.1,
      texMat(tex.asphaltPlain, 0.92),
      INTERNAL_ROAD_Y,
      stoneMat,
      30
    );
    attachCurveTraffic(g, curve, { count: 1, speed: 0.07, y: 0.048 });
    // Sculpted stone basin in the landscaped lawn inside the horseshoe
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.024, 14), stoneMat);
    basin.position.set(0, 0.044, 0.32);
    g.add(basin);
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.052, 0.012, 14),
      new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.14, metalness: 0.16 })
    );
    pool.position.set(0, 0.054, 0.32);
    g.add(pool);
  } else if (eConn || wConn) {
    // Adapts gracefully to an adjacent East or West avenue via a clean perpendicular sweep into a circular forecourt!
    const side = eConn ? 1 : -1;
    const curve = addCurvedRibbon(
      g,
      [
        [side * ROAD_JUNCTION_EDGE, 0.24],
        [side * 0.34, 0.24],
        [side * 0.16, 0.22],
        [0, 0.22],
      ],
      0.1,
      texMat(tex.asphaltPlain, 0.92),
      INTERNAL_ROAD_Y,
      stoneMat,
      18
    );
    const courtCurb = new THREE.Mesh(new THREE.CircleGeometry(0.145, 20), stoneMat);
    courtCurb.rotation.x = -Math.PI / 2;
    courtCurb.position.set(0, ROAD_CURB_Y - 0.0005, 0.22);
    g.add(courtCurb);
    const courtMat = texMat(tex.asphaltPlain, 0.92);
    courtMat.polygonOffset = true;
    courtMat.polygonOffsetFactor = -1;
    courtMat.polygonOffsetUnits = -1;
    const court = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), courtMat);
    court.rotation.x = -Math.PI / 2;
    court.position.set(0, INTERNAL_ROAD_Y + 0.0006, 0.22);
    court.receiveShadow = true;
    g.add(court);
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.026, 12), stoneMat);
    planter.position.set(0, 0.045, 0.22);
    g.add(planter);
    attachCurveTraffic(g, curve, { count: 1, speed: 0.065, y: 0.048 });
  } else {
    // Isolated conservatory: formal stone parterre court with central fountain (zero cut-off road stubs!)
    const plazaDisk = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), texMat(tex.plaza, 0.9));
    plazaDisk.rotation.x = -Math.PI / 2;
    plazaDisk.position.set(0, 0.0345, 0.22);
    g.add(plazaDisk);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.078, 0.026, 12), stoneMat);
    basin.position.set(0, 0.045, 0.22);
    g.add(basin);
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.012, 12),
      new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.14, metalness: 0.16 })
    );
    pool.position.set(0, 0.055, 0.22);
    g.add(pool);
  }

  // Twin symmetrical stone flanking pavilions
  addMiniBuilding(g, 0.22, 0.3, 0.28, -0.28, -0.18, midA, copperMat, "hip");
  addMiniBuilding(g, 0.22, 0.3, 0.28, 0.28, -0.18, midA, copperMat, "hip");

  // Central luminous arched glass conservatory wing linking them!
  addBox(g, 0.34, 0.12, 0.22, 0, 0.092, -0.18, stoneMat);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat
  );
  dome.position.set(0, 0.15, -0.18);
  dome.scale.set(1.15, 0.95, 0.78);
  g.add(dome);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), makeLanternMat());
  glow.position.set(0, 0.18, -0.18);
  glow.userData.noShadow = true;
  g.add(glow);

  for (const [tx, tz] of [[-0.33, 0.26], [0.33, 0.26], [-0.12, -0.36], [0.12, -0.36]]) {
    addMicroTree(g, tx, 0.032, tz, 0.85, PAL.treeMid);
  }
  addMicroLamp(g, -0.11, 0.036, 0.12);
  addMicroLamp(g, 0.11, 0.036, 0.12);
  return g;
}

// ═════════════════════════════════════════════════════════════════════════════
// TIER 4 · HYPER-FOCUS (7 Neighborhoods) — Metropolitan Cores & Grand Axes
// ═════════════════════════════════════════════════════════════════════════════

export function buildFinancialSkyline(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const towerMat = facadeMat(tex.facadeTower, 0.42, 0.22);
  const stoneMid = facadeMat(tex.facadeMidA, 0.82);
  const stoneMat = texMat(tex.stone, 0.84);
  const roofDark = texMat(tex.roofSlate, 0.75);
  addBlockBase(g, tex, false);

  addBox(g, 0.76, 0.08, 0.76, 0, 0.072, 0, stoneMat);
  addAO(g, tex, 0.86, 0.86, 0, 0);

  const towers: Array<[number, number, number, number, number, boolean]> = [
    [-0.18, -0.16, 0.22, 1.38, 0.22, true],
    [0.16, -0.18, 0.2, 1.04, 0.2, false],
    [0.18, 0.14, 0.18, 0.78, 0.18, true],
    [-0.2, 0.18, 0.19, 0.62, 0.17, false],
    [0, 0.02, 0.16, 0.92, 0.16, true],
  ];
  for (const [x, z, w, h, d, glass] of towers) {
    addMiniBuilding(g, w, h, d, x, z, glass ? towerMat : stoneMid, roofDark, "flat", 0.112);
    if (h > 1.0) {
      addMiniBuilding(g, w * 0.68, 0.18, d * 0.68, x, z, glass ? towerMat : stoneMid, roofDark, "flat", 0.112 + h);
    }
  }

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.22, 6), matte(PAL.iron));
  mast.position.set(-0.18, 1.78, -0.16);
  g.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), makeLanternMat());
  beacon.position.set(-0.18, 1.9, -0.16);
  beacon.userData.animType = "beacon";
  beacon.userData.noShadow = true;
  g.add(beacon);

  for (const [tx, tz] of [[-0.36, 0.36], [0.36, 0.36], [0.36, -0.36], [-0.36, -0.36], [0, 0.37]]) {
    addMicroTree(g, tx, 0.032, tz, 0.72, PAL.treeMid);
  }
  return g;
}

export function buildCathedralSquare(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.6, 0.22);
  const lowA = facadeMat(tex.facadeLowA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  addBlockBase(g, tex, false);

  const cx = -0.06;
  const cz = -0.08;
  addBox(g, 0.22, 0.34, 0.56, cx, 0.202, cz, stoneMat);
  addMiniGable(g, 0.23, 0.12, 0.56, cx, 0.372, cz, copperMat, 0);
  addBox(g, 0.44, 0.3, 0.18, cx, 0.182, cz - 0.04, stoneMat);
  addMiniGable(g, 0.19, 0.1, 0.44, cx, 0.332, cz - 0.04, copperMat, Math.PI / 2);

  for (const sx of [-0.085, 0.085]) {
    addBox(g, 0.085, 0.54, 0.085, cx + sx, 0.302, cz + 0.24, stoneMat);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.26, 4), copperMat);
    sp.rotation.y = Math.PI / 4;
    sp.position.set(cx + sx, 0.7, cz + 0.24);
    g.add(sp);
  }
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.52, 6), copperMat);
  fleche.position.set(cx, 0.74, cz - 0.04);
  g.add(fleche);

  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.015, 10), makeLanternMat());
  rose.rotation.x = Math.PI / 2;
  rose.position.set(cx, 0.3, cz + 0.285);
  g.add(rose);

  addMiniBuilding(g, 0.13, 0.15, 0.14, 0.31, -0.3, lowA, roofA, "gable");
  addMiniBuilding(g, 0.13, 0.13, 0.14, 0.31, -0.14, lowB, roofA, "gable");
  addMiniBuilding(g, 0.13, 0.16, 0.14, 0.31, 0.03, lowA, roofA, "gable");
  addMiniBuilding(g, 0.14, 0.14, 0.13, 0.3, 0.24, lowB, roofA, "gable");

  addMicroTree(g, -0.34, 0.032, 0.28, 0.85, PAL.treeMid);
  addMicroTree(g, 0.14, 0.032, 0.34, 0.78, PAL.treeLight);
  addMicroLamp(g, -0.18, 0.032, 0.32);
  addMicroLamp(g, 0.06, 0.032, 0.32);
  return g;
}

export function buildObservatoryPark(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.56, 0.24);
  const midA = facadeMat(tex.facadeMidA);
  addBlockBase(g, tex, true);

  // Context-aware hillside access lane skirting cleanly outside hillA from S (0, 0.459) to E (0.459, 0)!
  const sConn = edgeConnectsRoad(ctx, "S");
  const eConn = edgeConnectsRoad(ctx, "E");
  const lanePts: Array<[number, number]> = [];
  if (sConn) lanePts.push([0, PLAZA_JUNCTION_EDGE], [0, 0.36]);
  else lanePts.push([0, 0.35]);
  lanePts.push([0.2, 0.3], [0.3, 0.2]);
  if (eConn) lanePts.push([0.36, 0], [PLAZA_JUNCTION_EDGE, 0]);
  else lanePts.push([0.35, 0]);

  addCurvedRibbon(g, lanePts, 0.095, texMat(tex.plaza, 0.92), PLAZA_LANE_Y, stoneMat, 22);

  const hillA = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.09, 10), stoneMat);
  hillA.position.set(-0.04, 0.075, -0.06);
  g.add(hillA);
  const hillB = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 10), texMat(tex.meadow, 0.92));
  hillB.position.set(-0.04, 0.155, -0.06);
  g.add(hillB);

  const mainDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.155, 0.22, 14), stoneMat);
  mainDrum.position.set(-0.06, 0.3, -0.08);
  g.add(mainDrum);
  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  mainDome.position.set(-0.06, 0.41, -0.08);
  g.add(mainDome);
  const scope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.028, 0.2, 8),
    matte(PAL.brass, 0.35, 0.48)
  );
  scope.position.set(0.03, 0.52, -0.02);
  scope.rotation.z = -0.58;
  scope.rotation.x = 0.3;
  g.add(scope);

  // Ground auxDrum solidly down to hillA (y = 0.11 → 0.315) so it never floats!
  const auxDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.205, 10), stoneMat);
  auxDrum.position.set(0.14, 0.2125, 0.06);
  g.add(auxDrum);
  const auxDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  auxDome.position.set(0.14, 0.315, 0.06);
  g.add(auxDome);
  addMiniBuilding(g, 0.22, 0.14, 0.12, -0.12, 0.12, midA, copperMat, "flat", 0.12);

  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const r = 0.36;
    if (a > 0.3 && a < 1.3) continue; // keep curving access lane clear
    addMicroPine(g, Math.cos(a) * r, 0.032, Math.sin(a) * r, 0.82 + (i % 3) * 0.12, PAL.treeDark);
  }
  return g;
}

export function buildGrandStation(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const ironMat = matte(PAL.iron, 0.5, 0.4);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad2dd,
    transparent: true,
    opacity: 0.48,
    roughness: 0.15,
    metalness: 0.2,
  });
  addBlockBase(g, tex, false);

  const shedGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.56, 14, 1, false, 0, Math.PI);
  shedGeo.rotateZ(Math.PI / 2);
  shedGeo.rotateY(Math.PI / 2);
  const shed = new THREE.Mesh(shedGeo, glassMat);
  shed.position.set(-0.08, 0.13, -0.14);
  g.add(shed);

  for (const rz of [-0.36, -0.22, -0.07, 0.08]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.009, 6, 16, Math.PI), ironMat);
    rib.position.set(-0.08, 0.13, rz);
    g.add(rib);
  }
  addBox(g, 0.34, 0.03, 0.54, -0.08, 0.05, -0.14, makeLanternMat());
  addMiniBuilding(g, 0.52, 0.26, 0.16, -0.04, 0.22, midA, texMat(tex.roofCopper), "flat");

  addBox(g, 0.11, 0.58, 0.11, 0.27, 0.32, 0.22, stoneMat);
  const clockDial = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 10), makeLanternMat());
  clockDial.rotation.x = Math.PI / 2;
  clockDial.position.set(0.27, 0.52, 0.278);
  g.add(clockDial);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), texMat(tex.roofCopper));
  cap.rotation.y = Math.PI / 4;
  cap.position.set(0.27, 0.69, 0.22);
  g.add(cap);

  for (const rx of [-0.15, -0.01]) {
    addBox(g, 0.018, 0.01, 0.2, rx, 0.038, -0.32, ironMat);
  }
  addMicroTree(g, -0.34, 0.032, 0.35, 0.8, PAL.treeMid);
  addMicroTree(g, 0.08, 0.032, 0.35, 0.8, PAL.treeLight);
  addMicroLamp(g, -0.16, 0.032, 0.36);
  return g;
}

/** NEW HYPER #5 — Triumphal Rotary: monumental limestone Triumphal Arch inside a context-aware rotary! */
export function buildTriumphalRotary(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.85);
  const midA = facadeMat(tex.facadeMidA);
  const slateRoof = texMat(tex.roofSlate, 0.78);
  addBlockBase(g, tex, false);

  addContextRoundabout(g, 0.18, 0.3, tex, stoneMat, ctx, INTERNAL_ROAD_Y);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.032, 18), stoneMat);
  plinth.position.y = 0.045;
  g.add(plinth);
  addBox(g, 0.06, 0.28, 0.11, -0.068, 0.2, 0, stoneMat);
  addBox(g, 0.06, 0.28, 0.11, 0.068, 0.2, 0, stoneMat);
  addBox(g, 0.21, 0.12, 0.12, 0, 0.38, 0, stoneMat);
  addBox(g, 0.23, 0.025, 0.14, 0, 0.33, 0, stoneMat);
  addBox(g, 0.23, 0.025, 0.14, 0, 0.445, 0, stoneMat);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), makeLanternMat());
  flame.position.set(0, 0.075, 0);
  flame.userData.noShadow = true;
  g.add(flame);

  for (const [cx, cz, rot] of [
    [-0.315, -0.315, Math.PI / 4],
    [0.315, -0.315, -Math.PI / 4],
    [-0.315, 0.315, -Math.PI / 4],
    [0.315, 0.315, Math.PI / 4],
  ]) {
    addMiniBuilding(g, 0.16, 0.38, 0.14, cx, cz, midA, slateRoof, "flat", 0.032, rot);
  }

  attachOrbitTraffic(g, 0.24, 4, 0.65, 0.048);
  return g;
}

/** NEW HYPER #6 — Opera & Galleria: grand copper-domed Opera House on tangential 45° diagonal S ↔ E! */
export function buildOperaDistrict(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.84);
  const midA = facadeMat(tex.facadeMidA);
  const copperMat = texMat(tex.roofCopper, 0.56, 0.25);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad2dd,
    transparent: true,
    opacity: 0.5,
    roughness: 0.12,
    metalness: 0.2,
  });
  addBlockBase(g, tex, false);

  const curve = addDiagonalTangentRoad(g, 0.16, texMat(tex.avenue, 0.92), stoneMat, ctx, INTERNAL_ROAD_Y);

  // Grand Opera House on NW frontage angled 45° cleanly toward the diagonal boulevard
  const opera = new THREE.Group();
  opera.position.set(-0.14, 0.032, -0.14);
  opera.rotation.y = Math.PI / 4;
  // Classical multi-window limestone opera house with cornice & colonnade loggia
  addBox(opera, 0.44, 0.045, 0.28, 0, 0.022, 0.01, stoneMat); // grand stepped plinth
  addBox(opera, 0.42, 0.26, 0.24, 0, 0.17, 0, midA); // fenestrated main volume
  addBox(opera, 0.44, 0.025, 0.26, 0, 0.305, 0, stoneMat); // classical cornice
  addBox(opera, 0.36, 0.055, 0.18, 0, 0.34, -0.02, midA); // upper attic stage house
  const opDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  opDome.position.set(0, 0.36, -0.01);
  opera.add(opDome);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), matte(PAL.brass, 0.35, 0.5));
  finial.position.set(0, 0.5, -0.01);
  opera.add(finial);
  // Recessed warm-lit grand foyer behind a 5-column limestone portico
  addBox(opera, 0.24, 0.095, 0.016, 0, 0.125, 0.122, makeLanternMat());
  for (const cx of [-0.14, -0.07, 0, 0.07, 0.14]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.14, 6), stoneMat);
    col.position.set(cx, 0.115, 0.142);
    opera.add(col);
  }
  addBox(opera, 0.33, 0.026, 0.048, 0, 0.195, 0.138, stoneMat); // portico entablature
  const pedGeo = new THREE.CylinderGeometry(0, 0.16, 0.045, 3);
  pedGeo.rotateY(Math.PI / 6);
  const pediment = new THREE.Mesh(pedGeo, stoneMat);
  pediment.scale.set(1.05, 1, 0.28);
  pediment.position.set(0, 0.228, 0.138);
  opera.add(pediment);
  g.add(opera);

  // Glass-roofed shopping Galleria opposite on SE corner
  const gal = new THREE.Group();
  gal.position.set(0.27, 0.032, 0.27);
  gal.rotation.y = Math.PI / 4;
  addMiniBuilding(gal, 0.28, 0.3, 0.17, 0, 0, midA, texMat(tex.roofSlate), "flat", 0, 0);
  const vault = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.26, 10, 1, false, 0, Math.PI),
    glassMat
  );
  vault.rotation.z = Math.PI / 2;
  vault.position.y = 0.32;
  gal.add(vault);
  g.add(gal);

  addMicroLamp(g, 0.08, 0.036, 0.24);
  addMicroLamp(g, 0.24, 0.036, 0.08);
  addMicroTree(g, -0.3, 0.032, 0.24, 0.85, PAL.treeMid);
  addMicroTree(g, 0.24, 0.032, -0.3, 0.85, PAL.treeMid);

  attachCurveTraffic(g, curve, { count: 3, speed: 0.095, y: 0.048 });
  return g;
}

/** NEW HYPER #7 — Citadel Acropolis: fortified limestone terrace, zigzag ramp entering flush from S & watchtower! */
export function buildCitadelTerrace(
  tex: EuropeanTextureSet,
  ctx: BlockContext
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.88);
  const lowA = facadeMat(tex.facadeLowA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const copperMat = texMat(tex.roofCopper, 0.6, 0.2);
  addBlockBase(g, tex, true);

  // Stepped fortified limestone citadel bastion on upper half
  addBox(g, 0.62, 0.14, 0.46, -0.08, 0.1, -0.16, stoneMat);
  addBox(g, 0.48, 0.12, 0.34, -0.1, 0.23, -0.18, stoneMat);

  // Zigzag switchback stone ramp meeting the S avenue cleanly at 0.459 without entering dark asphalt!
  const sConn = edgeConnectsRoad(ctx, "S");
  const rampPts: Array<[number, number]> = sConn
    ? [[0, PLAZA_JUNCTION_EDGE], [0, 0.36], [0.22, 0.24], [0.16, 0.12]]
    : [[0, 0.35], [0.22, 0.24], [0.16, 0.12]];
  addCurvedRibbon(
    g,
    rampPts,
    0.085,
    texMat(tex.plaza, 0.92),
    PLAZA_LANE_Y,
    stoneMat,
    22
  );

  // Citadel palace keep + slender tall watchtower rising high above!
  addMiniBuilding(g, 0.34, 0.22, 0.2, -0.14, -0.2, stoneMat, roofA, "gable", 0.29);
  addBox(g, 0.11, 0.56, 0.11, 0.08, 0.57, -0.22, stoneMat);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 4), copperMat);
  cap.rotation.y = Math.PI / 4;
  cap.position.set(0.08, 0.94, -0.22);
  g.add(cap);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), makeLanternMat());
  beacon.position.set(0.08, 1.04, -0.22);
  beacon.userData.animType = "beacon";
  beacon.userData.noShadow = true;
  g.add(beacon);

  // Clustered tiny medieval roofs hugging the lower slopes (scale contrast!)
  addMiniBuilding(g, 0.14, 0.14, 0.13, -0.32, 0.26, lowA, roofA, "gable");
  addMiniBuilding(g, 0.13, 0.16, 0.14, -0.16, 0.3, lowB, roofA, "gable");
  addMiniBuilding(g, 0.14, 0.13, 0.13, 0.31, -0.28, lowA, roofA, "gable");

  addMicroPine(g, 0.28, 0.032, -0.06, 0.9, PAL.treeDark);
  addMicroPine(g, -0.34, 0.032, 0.08, 0.95, PAL.treeDark);
  addMicroLamp(g, 0.02, 0.032, 0.24);
  return g;
}

// ═════════════════════════════════════════════════════════════════════════════
// PENALTY / RESTORABLE BLOCKS (2)
// ═════════════════════════════════════════════════════════════════════════════

export function buildExcavationSite(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.92);
  const ironMat = matte(PAL.iron, 0.6, 0.35);
  const craneMat = matte(PAL.crane, 0.7);
  addBlockBase(g, tex, false);

  addBox(g, 0.64, 0.02, 0.64, 0, 0.034, 0, matte(0x7c6754, 0.96));
  addBox(g, 0.36, 0.05, 0.28, -0.06, 0.06, -0.06, stoneMat);
  addBox(g, 0.16, 0.04, 0.12, 0.22, 0.052, 0.18, matte(PAL.wood));

  addBox(g, 0.028, 0.64, 0.028, 0.2, 0.35, -0.2, craneMat);
  addBox(g, 0.56, 0.024, 0.024, -0.02, 0.66, -0.2, craneMat);
  addBox(g, 0.07, 0.045, 0.045, 0.24, 0.66, -0.2, stoneMat);
  addBox(g, 0.84, 0.03, 0.01, 0, 0.048, 0.41, ironMat);
  addBox(g, 0.84, 0.03, 0.01, 0, 0.048, -0.41, ironMat);
  return g;
}

export function buildOvergrownBlock(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.95);
  addBlockBase(g, tex, true);

  addBox(g, 0.44, 0.07, 0.04, -0.1, 0.065, -0.22, stoneMat);
  addBox(g, 0.04, 0.09, 0.34, -0.3, 0.075, -0.05, stoneMat);
  addBox(g, 0.26, 0.06, 0.04, 0.16, 0.06, 0.18, stoneMat);
  addBox(g, 0.04, 0.08, 0.22, 0.28, 0.07, 0.08, stoneMat);

  for (const [tx, tz, sc] of [
    [-0.18, -0.1, 0.85], [0.14, -0.18, 0.72], [0.05, 0.12, 0.95],
    [-0.22, 0.26, 0.78], [0.24, 0.28, 0.68],
  ]) {
    addMicroTree(g, tx, 0.032, tz, sc, PAL.treeMid);
  }
  return g;
}
