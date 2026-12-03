import * as THREE from "three";
import { EUROPEAN_PALETTE } from "./palette";
import { EuropeanTextureSet } from "./textures";
import {
  addAO,
  addBlockBase,
  addBox,
  addCurvedRibbon,
  addDiagonalRoad,
  addMicroLamp,
  addMicroPine,
  addMicroTree,
  addMiniBuilding,
  addMiniGable,
  addRoundabout,
  addWispySmoke,
  attachCurveTraffic,
  attachOrbitTraffic,
  facadeMat,
  makeLanternMat,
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

export function buildCanalQuarter(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const lowA = facadeMat(tex.facadeLowA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  const canal = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.022, 0.2),
    new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.14, metalness: 0.16 })
  );
  canal.position.set(0, 0.026, 0);
  g.add(canal);

  addBox(g, 0.9, 0.036, 0.03, 0, 0.024, -0.11, stoneMat);
  addBox(g, 0.9, 0.036, 0.03, 0, 0.024, 0.11, stoneMat);
  addBox(g, 0.12, 0.022, 0.26, 0, 0.06, 0, stoneMat);
  addBox(g, 0.015, 0.032, 0.25, -0.055, 0.078, 0, stoneMat);
  addBox(g, 0.015, 0.032, 0.25, 0.055, 0.078, 0, stoneMat);

  const specs: Array<[number, number, number, number, THREE.Material, THREE.Material]> = [
    [-0.28, -0.27, 0.18, 0.42, midA, roofA],
    [-0.08, -0.27, 0.17, 0.48, lowB, roofB],
    [0.14, -0.27, 0.19, 0.38, lowA, roofA],
    [0.32, -0.27, 0.14, 0.45, midA, roofB],
    [-0.26, 0.27, 0.18, 0.44, lowB, roofB],
    [0.24, 0.27, 0.2, 0.4, midA, roofA],
  ];
  for (const [x, z, w, h, wm, rm] of specs) {
    addMiniBuilding(g, w, h, 0.21, x, z, wm, rm, "gable");
  }
  addMicroTree(g, -0.04, 0.032, 0.27, 0.85, PAL.treeMid);
  addMicroTree(g, 0.07, 0.032, 0.29, 0.75, PAL.blossom);
  addMicroLamp(g, -0.24, 0.038, -0.115);
  addMicroLamp(g, 0.24, 0.038, 0.115);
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

/** NEW DEEP #5 — Haussmann Boulevard: wide Parisian 45° diagonal boulevard + 5-story mansard wedges! */
export function buildHaussmannBoulevard(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const midB = facadeMat(tex.facadeMidB);
  const slateRoof = texMat(tex.roofSlate, 0.78);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  const curve = addDiagonalRoad(g, 0.21, texMat(tex.avenue, 0.92), stoneMat, 0.037);

  // NW & SE monumental Haussmann 5-story chamfered apartment wedges along the diagonal!
  addMiniBuilding(g, 0.42, 0.44, 0.17, -0.18, -0.18, midA, slateRoof, "hip", 0.032, Math.PI / 4);
  addMiniBuilding(g, 0.18, 0.41, 0.18, -0.32, -0.32, midB, slateRoof, "flat", 0.032, 0);

  addMiniBuilding(g, 0.42, 0.46, 0.17, 0.18, 0.18, midB, slateRoof, "hip", 0.032, Math.PI / 4);
  addMiniBuilding(g, 0.18, 0.42, 0.18, 0.32, 0.32, midA, slateRoof, "flat", 0.032, 0);

  // Twin boulevard linden rows & Parisian streetlamps along both curbs
  for (const d of [-0.26, -0.06, 0.14]) {
    addMicroTree(g, d - 0.12, 0.032, -d - 0.12, 0.76, PAL.treeMid);
    addMicroTree(g, d + 0.12, 0.032, -d + 0.12, 0.76, PAL.treeMid);
  }
  addMicroLamp(g, -0.18, 0.036, 0.04);
  addMicroLamp(g, 0.04, 0.036, -0.18);
  addMicroLamp(g, 0.18, 0.036, -0.04);

  attachCurveTraffic(g, curve, { count: 3, speed: 0.1, y: 0.048 });
  return g;
}

/** NEW DEEP #6 — Tramway Avenue: central through-boulevard with moving vintage red/cream tram! */
export function buildTramwayAvenue(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  const ironMat = matte(PAL.iron, 0.5, 0.4);
  addBlockBase(g, tex, false);

  // Wide central through-boulevard slicing straight North-South!
  const curve = addCurvedRibbon(
    g,
    [[0, -0.44], [0, 0], [0, 0.44]],
    0.24,
    texMat(tex.avenue, 0.92),
    0.037,
    stoneMat,
    10
  );

  // Twin embedded steel tram rails down the center of the avenue
  addBox(g, 0.008, 0.004, 0.88, -0.022, 0.04, 0, ironMat);
  addBox(g, 0.008, 0.004, 0.88, 0.022, 0.04, 0, ironMat);

  // Twin 4-story arcaded European apartment rows framing the tramway
  for (const sx of [-0.28, 0.28]) {
    addMiniBuilding(g, 0.24, 0.36, 0.26, sx, -0.26, midA, roofA, "gableZ");
    addMiniBuilding(g, 0.24, 0.41, 0.26, sx, 0.01, lowB, roofB, "gableZ");
    addMiniBuilding(g, 0.24, 0.34, 0.24, sx, 0.27, midA, roofA, "gableZ");
  }

  addMicroLamp(g, -0.13, 0.036, -0.28);
  addMicroLamp(g, 0.13, 0.036, 0.28);
  addMicroLamp(g, -0.13, 0.036, 0.14);

  // Animated miniature vintage European tramcar gliding smoothly along the tracks!
  attachCurveTraffic(g, curve, { count: 1, speed: 0.09, isTram: true, y: 0.04 });
  return g;
}

/** NEW DEEP #7 — Canal Basin: curved harbor quay with miniature wooden sailboats! */
export function buildCanalBasin(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const midA = facadeMat(tex.facadeMidA);
  const brickMat = facadeMat(tex.facadeBrick);
  const roofA = texMat(tex.roofTerracotta, 0.8);
  const roofB = texMat(tex.roofSlate, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  // Recessed wide harbor basin in south-east quadrant
  const basin = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.022, 0.56),
    new THREE.MeshStandardMaterial({ color: PAL.water, roughness: 0.12, metalness: 0.18 })
  );
  basin.position.set(0.16, 0.026, 0.16);
  g.add(basin);

  // Curving waterfront road wrapping around the harbor quay
  const curve = addCurvedRibbon(
    g,
    [[-0.43, 0.06], [-0.18, 0.04], [-0.14, -0.16], [0.06, -0.18], [0.43, -0.16]],
    0.11,
    texMat(tex.avenue, 0.92),
    0.038,
    stoneMat,
    20
  );

  // Waterfront merchant warehouses along north & west quays
  addMiniBuilding(g, 0.24, 0.36, 0.16, -0.26, -0.32, brickMat, roofA, "gable");
  addMiniBuilding(g, 0.22, 0.42, 0.16, 0.02, -0.32, midA, roofB, "gable");
  addMiniBuilding(g, 0.2, 0.34, 0.16, 0.28, -0.32, brickMat, roofA, "gable");
  addMiniBuilding(g, 0.16, 0.32, 0.24, -0.32, 0.26, midA, roofB, "gableZ");

  // Wooden pier & 3 miniature sailboats docked in the harbor!
  addBox(g, 0.26, 0.015, 0.055, 0.06, 0.044, 0.22, matte(PAL.wood));
  const sailMat = matte(0xf6f2e8, 0.9);
  for (const [bx, bz, rot] of [[0.14, 0.1, 0.3], [0.3, 0.24, -0.4], [0.08, 0.34, 0.15]]) {
    const boat = new THREE.Group();
    boat.position.set(bx, 0.042, bz);
    boat.rotation.y = rot;
    addBox(boat, 0.045, 0.016, 0.1, 0, 0, 0, matte(PAL.wood));
    addBox(boat, 0.006, 0.11, 0.006, 0, 0.055, 0, matte(PAL.iron));
    const sail = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 3), sailMat);
    sail.position.set(0, 0.06, 0.012);
    boat.add(sail);
    g.add(boat);
  }
  addMicroLamp(g, -0.1, 0.038, -0.1);
  addMicroLamp(g, -0.1, 0.038, 0.26);
  attachCurveTraffic(g, curve, { count: 2, speed: 0.075, y: 0.049 });
  return g;
}

/** NEW DEEP #8 — Civic Conservatory: symmetrical stone pavilions + central glass hall & entry drive */
export function buildCivicConservatory(tex: EuropeanTextureSet): THREE.Group {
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

  // Curved semi-circular arrival driveway in front of the conservatory
  const curve = addCurvedRibbon(
    g,
    [[-0.36, 0.42], [-0.18, 0.22], [0, 0.18], [0.18, 0.22], [0.36, 0.42]],
    0.09,
    texMat(tex.avenue, 0.92),
    0.036,
    stoneMat,
    20
  );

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

  for (const [tx, tz] of [[-0.28, 0.22], [0.28, 0.22], [0, 0.32], [-0.12, -0.36], [0.12, -0.36]]) {
    addMicroTree(g, tx, 0.032, tz, 0.85, PAL.treeMid);
  }
  addMicroLamp(g, -0.1, 0.036, 0.12);
  addMicroLamp(g, 0.1, 0.036, 0.12);
  attachCurveTraffic(g, curve, { count: 1, speed: 0.07, y: 0.048 });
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

export function buildObservatoryPark(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.56, 0.24);
  const midA = facadeMat(tex.facadeMidA);
  addBlockBase(g, tex, true);

  // Curving hillside access lane ascending around the observatory base
  addCurvedRibbon(
    g,
    [[-0.4, 0.36], [-0.1, 0.34], [0.24, 0.24], [0.34, -0.08]],
    0.08,
    texMat(tex.plaza, 0.92),
    0.036,
    stoneMat,
    18
  );

  const hillA = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.09, 10), stoneMat);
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

  const auxDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.15, 10), stoneMat);
  auxDrum.position.set(0.14, 0.24, 0.06);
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
    addBox(g, 0.018, 0.01, 0.24, rx, 0.038, -0.34, ironMat);
  }
  addMicroTree(g, -0.34, 0.032, 0.35, 0.8, PAL.treeMid);
  addMicroTree(g, 0.08, 0.032, 0.35, 0.8, PAL.treeLight);
  addMicroLamp(g, -0.16, 0.032, 0.36);
  return g;
}

/** NEW HYPER #5 — Triumphal Rotary: monumental limestone Triumphal Arch inside a circular rotary! */
export function buildTriumphalRotary(tex: EuropeanTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.stone, 0.85);
  const midA = facadeMat(tex.facadeMidA);
  const slateRoof = texMat(tex.roofSlate, 0.78);
  addBlockBase(g, tex, false);

  addRoundabout(g, 0.18, 0.3, texMat(tex.avenue, 0.92), stoneMat, 0.037);

  // Central stone roundabout island + Monumental Triumphal Arch (Arc de Triomphe!)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.032, 18), stoneMat);
  plinth.position.y = 0.045;
  g.add(plinth);
  // Twin limestone piers + entablature attic (leaving open triumphal vault!)
  addBox(g, 0.06, 0.28, 0.11, -0.068, 0.2, 0, stoneMat);
  addBox(g, 0.06, 0.28, 0.11, 0.068, 0.2, 0, stoneMat);
  addBox(g, 0.21, 0.12, 0.12, 0, 0.38, 0, stoneMat);
  addBox(g, 0.23, 0.025, 0.14, 0, 0.33, 0, stoneMat);
  addBox(g, 0.23, 0.025, 0.14, 0, 0.445, 0, stoneMat);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), makeLanternMat());
  flame.position.set(0, 0.075, 0);
  flame.userData.noShadow = true;
  g.add(flame);

  // 4 corner Haussmann wedges framing the star plaza
  for (const [cx, cz, rot] of [
    [-0.34, -0.34, Math.PI / 4],
    [0.34, -0.34, -Math.PI / 4],
    [-0.34, 0.34, -Math.PI / 4],
    [0.34, 0.34, Math.PI / 4],
  ]) {
    addMiniBuilding(g, 0.19, 0.38, 0.16, cx, cz, midA, slateRoof, "flat", 0.032, rot);
  }

  attachOrbitTraffic(g, 0.24, 4, 0.65, 0.048);
  return g;
}

/** NEW HYPER #6 — Opera & Galleria: grand copper-domed Opera House + glass galleria on a 45° diagonal! */
export function buildOperaDistrict(tex: EuropeanTextureSet): THREE.Group {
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

  const curve = addDiagonalRoad(g, 0.18, texMat(tex.avenue, 0.92), stoneMat, 0.037);

  // Grand Opera House on NW diagonal frontage (rotated 45° to face the grand diagonal boulevard!)
  const opera = new THREE.Group();
  opera.position.set(-0.21, 0.032, -0.21);
  opera.rotation.y = Math.PI / 4;
  addBox(opera, 0.42, 0.3, 0.24, 0, 0.15, 0, stoneMat);
  addBox(opera, 0.38, 0.06, 0.18, 0, 0.33, -0.02, midA);
  const opDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  opDome.position.set(0, 0.35, -0.01);
  opera.add(opDome);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), matte(PAL.brass, 0.35, 0.5));
  finial.position.set(0, 0.49, -0.01);
  opera.add(finial);
  // Warm illuminated grand portico loggia
  addBox(opera, 0.32, 0.12, 0.03, 0, 0.18, 0.122, makeLanternMat());
  g.add(opera);

  // Glass-roofed shopping Galleria opposite the Opera House on SE side
  const gal = new THREE.Group();
  gal.position.set(0.21, 0.032, 0.21);
  gal.rotation.y = Math.PI / 4;
  addMiniBuilding(gal, 0.42, 0.32, 0.18, 0, 0, midA, texMat(tex.roofSlate), "flat", 0, 0);
  const vault = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.4, 10, 1, false, 0, Math.PI),
    glassMat
  );
  vault.rotation.z = Math.PI / 2;
  vault.position.y = 0.34;
  gal.add(vault);
  g.add(gal);

  addMicroLamp(g, -0.06, 0.036, 0.12);
  addMicroLamp(g, 0.12, 0.036, -0.06);
  addMicroTree(g, -0.34, 0.032, 0.14, 0.85, PAL.treeMid);
  addMicroTree(g, 0.14, 0.032, -0.34, 0.85, PAL.treeMid);

  attachCurveTraffic(g, curve, { count: 3, speed: 0.095, y: 0.048 });
  return g;
}

/** NEW HYPER #7 — Citadel Acropolis: fortified limestone terrace, zigzag ramp & watchtower! */
export function buildCitadelTerrace(tex: EuropeanTextureSet): THREE.Group {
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

  // Zigzag switchback stone ramp winding up to the citadel gate
  addCurvedRibbon(
    g,
    [[0.36, 0.38], [0.02, 0.24], [0.24, 0.08], [0.02, -0.04]],
    0.07,
    texMat(tex.plaza, 0.92),
    0.045,
    stoneMat,
    18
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
  addMicroLamp(g, 0.02, 0.045, 0.24);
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
