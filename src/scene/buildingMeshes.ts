import * as THREE from "three";
import { BuildingTypeId, CityStyle } from "@/lib/types";
import { FacadeTexturePair, getThemeTextures, ThemeTextureSet } from "./textures";

// ─── Material Helpers (1:500 Architectural Scale) ─────────────────────────────

function facadeMat(pair: FacadeTexturePair, roughness = 0.85, metalness = 0.04): THREE.MeshStandardMaterial {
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

function texMat(map: THREE.Texture, roughness = 0.86, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map, roughness, metalness });
}

function matte(color: number, roughness = 0.86, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
}

function makeLanternMat(glowColor: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: 0xfff5dc,
    emissive: new THREE.Color(glowColor),
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  m.userData.isLantern = true;
  return m;
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh && !child.userData.noShadow) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Crisp urban sidewalk block slab (leaves clean 0.16 avenue strip around block!) */
function addBlockBase(parent: THREE.Object3D, tex: ThemeTextureSet, grassTop = false): void {
  const slabMat = grassTop ? texMat(tex.meadow, 0.92) : texMat(tex.plaza, 0.9);
  addBox(parent, 0.88, 0.032, 0.88, 0, 0.016, 0, slabMat);
  // Crisp stone sidewalk curb rim
  const curbMat = texMat(tex.stone, 0.88);
  addBox(parent, 0.9, 0.018, 0.9, 0, 0.009, 0, curbMat);
}

/** Soft baked ambient-occlusion contact shadow beneath building clusters */
function addAO(parent: THREE.Object3D, tex: ThemeTextureSet, w: number, d: number, x = 0, z = 0, y = 0.034): void {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: tex.contactAO,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  plane.userData.noShadow = true;
  parent.add(plane);
}

/** Finely scaled 1:500 architectural pitched gable roof */
function addMiniGable(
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

/** 1:500 miniature architectural house/building block with faceted roof + optional flat parapet */
function addMiniBuilding(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  wallMat: THREE.Material,
  roofMat: THREE.Material,
  roofStyle: "gable" | "hip" | "flat" | "gableZ" = "gable",
  baseY = 0.032
): void {
  // Body with multi-story facade on sides and plain roof cap
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.set(x, baseY + h / 2, z);
  parent.add(body);

  const topY = baseY + h;
  if (roofStyle === "gable") {
    addMiniGable(parent, w + 0.016, Math.min(0.11, w * 0.45), d + 0.014, x, topY, z, roofMat, 0);
  } else if (roofStyle === "gableZ") {
    addMiniGable(parent, d + 0.016, Math.min(0.11, d * 0.45), w + 0.014, x, topY, z, roofMat, Math.PI / 2);
  } else if (roofStyle === "hip") {
    const hip = new THREE.Mesh(
      new THREE.CylinderGeometry(Math.min(w, d) * 0.16, Math.max(w, d) * 0.72, Math.min(0.1, w * 0.4), 4),
      roofMat
    );
    hip.rotation.y = Math.PI / 4;
    hip.position.set(x, topY + Math.min(0.05, w * 0.2), z);
    parent.add(hip);
  } else {
    // Architectural flat roof with recessed dark gravel terrace & parapet rim
    addBox(parent, w + 0.01, 0.018, d + 0.01, x, topY + 0.009, z, roofMat);
  }
}

/** True 1:500 scale miniature conifer (0.09–0.16 tall) */
export function addMicroPine(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  color: number = 0x4b6e50
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.013, 0.045, 5),
    matte(0x6b503c)
  );
  trunk.position.y = 0.022;
  g.add(trunk);

  const mat = matte(color, 0.9);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.08, 6), mat);
  c1.position.y = 0.07;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 6), mat);
  c2.position.y = 0.115;
  g.add(c2);

  g.userData.animType = "sway";
  g.userData.phase = x * 11 + z * 7;
  parent.add(g);
  return g;
}

/** True 1:500 scale miniature broadleaf street/park tree (0.09–0.14 tall) */
export function addMicroTree(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  color: number = 0x62845e
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.008, 0.011, 0.055, 5),
    matte(0x6e5440)
  );
  trunk.position.y = 0.027;
  g.add(trunk);

  const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.044, 0), matte(color, 0.92));
  crown.position.y = 0.082;
  crown.scale.set(1, 0.92, 1);
  g.add(crown);

  g.userData.animType = "sway";
  g.userData.phase = x * 9 - z * 6;
  parent.add(g);
  return g;
}

/** True 1:500 scale slender miniature street lamp (0.11 tall) */
export function addMicroLamp(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ironColor = 0x3b4046,
  glowColor = 0xffe09c
): void {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.007, 0.105, 5),
    matte(ironColor, 0.6, 0.3)
  );
  post.position.set(x, y + 0.052, z);
  parent.add(post);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.014, 6, 6),
    makeLanternMat(glowColor)
  );
  bulb.position.set(x, y + 0.108, z);
  bulb.userData.noShadow = true;
  parent.add(bulb);
}

function addWispySmoke(parent: THREE.Object3D, x: number, y: number, z: number): void {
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
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.016 + i * 0.005, 0), mat);
    puff.userData.smokeIndex = i;
    puff.userData.noShadow = true;
    smokeGroup.add(puff);
  }
  parent.add(smokeGroup);
}

// ─── TIER 1: MICRO (10–15m) — Public Spaces & Green Lungs ─────────────────────

function buildUrbanArboretum(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  addBlockBase(g, tex, true);

  // Intersecting diagonal gravel park footpaths
  const pathMat = texMat(tex.plaza, 0.92);
  const pathA = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.008, 0.86), pathMat);
  pathA.position.set(0, 0.035, 0);
  pathA.rotation.y = Math.PI / 4;
  const pathB = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.008, 0.86), pathMat);
  pathB.position.set(0, 0.035, 0);
  pathB.rotation.y = -Math.PI / 4;
  g.add(pathA, pathB);

  // Serene miniature stone-rimmed pond in one quadrant
  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.022, 10), texMat(tex.stone));
  pondRim.position.set(0.17, 0.038, 0.14);
  g.add(pondRim);
  const pondWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.125, 0.125, 0.025, 10),
    new THREE.MeshStandardMaterial({ color: pal.water, roughness: 0.14, metalness: 0.15 })
  );
  pondWater.position.set(0.17, 0.039, 0.14);
  g.add(pondWater);

  // 18 delicate 1:500 varied trees creating a lush miniature city park!
  const treeSpots: Array<[number, number, number, "pine" | "leaf" | "blossom"]> = [
    [-0.31, -0.31, 1.15, "pine"],
    [-0.22, -0.34, 0.9, "leaf"],
    [-0.34, -0.18, 1.0, "leaf"],
    [-0.14, -0.24, 0.82, "blossom"],
    [0.08, -0.32, 1.1, "pine"],
    [0.24, -0.28, 1.05, "leaf"],
    [0.34, -0.18, 0.85, "pine"],
    [0.32, -0.33, 0.78, "blossom"],
    [-0.33, 0.08, 0.95, "pine"],
    [-0.26, 0.24, 1.12, "leaf"],
    [-0.15, 0.34, 0.88, "pine"],
    [-0.34, 0.32, 0.8, "leaf"],
    [-0.04, 0.22, 0.75, "blossom"],
    [0.34, 0.08, 0.9, "leaf"],
    [0.33, 0.31, 1.02, "pine"],
    [0.14, 0.35, 0.82, "leaf"],
    [-0.18, -0.05, 0.85, "pine"],
    [0.12, -0.12, 0.78, "leaf"],
  ];
  for (const [tx, tz, sc, kind] of treeSpots) {
    if (kind === "pine") addMicroPine(g, tx, 0.032, tz, sc, pal.treeDark);
    else if (kind === "blossom") addMicroTree(g, tx, 0.032, tz, sc, pal.blossom);
    else addMicroTree(g, tx, 0.032, tz, sc, pal.treeMid);
  }

  // 4 fine park lamps framing the crossing
  for (const [lx, lz] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) {
    addMicroLamp(g, lx, 0.032, lz, pal.iron, pal.lanternGlow);
  }
  return g;
}

function buildPorticoSquare(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.65, 0.18);
  addBlockBase(g, tex, false);

  // Subtle recessed inner plaza apron
  addBox(g, 0.68, 0.012, 0.68, 0, 0.036, 0, stoneMat);

  // Slender architectural tiered fountain at plaza center
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.045, 8), stoneMat);
  basin.position.y = 0.062;
  g.add(basin);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.115, 0.018, 8),
    new THREE.MeshStandardMaterial({ color: pal.water, roughness: 0.12, metalness: 0.15 })
  );
  water.position.y = 0.082;
  g.add(water);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.11, 8), stoneMat);
  spire.position.y = 0.12;
  g.add(spire);
  const jet = new THREE.Mesh(
    new THREE.ConeGeometry(0.022, 0.09, 6),
    new THREE.MeshStandardMaterial({ color: pal.waterFoam, transparent: true, opacity: 0.8 })
  );
  jet.position.y = 0.19;
  jet.rotation.x = Math.PI;
  jet.userData.animType = "water";
  g.add(jet);

  // Delicate open colonnade pavilion along the back edge
  addBox(g, 0.42, 0.025, 0.13, 0, 0.052, -0.31, stoneMat);
  for (const cx of [-0.17, -0.055, 0.055, 0.17]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.11, 6), stoneMat);
    col.position.set(cx, 0.115, -0.31);
    g.add(col);
  }
  addBox(g, 0.44, 0.022, 0.15, 0, 0.175, -0.31, copperMat);

  // Symmetrical linden street trees in stone planters
  for (const sx of [-0.33, 0.33]) {
    for (const sz of [-0.33, 0.06, 0.33]) {
      addBox(g, 0.08, 0.025, 0.08, sx, 0.044, sz, stoneMat);
      addMicroTree(g, sx, 0.05, sz, 0.85, pal.treeLight);
    }
  }
  addMicroLamp(g, -0.2, 0.04, 0.22, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.2, 0.04, 0.22, pal.iron, pal.lanternGlow);
  return g;
}

function buildTerracedGardens(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, true);

  // Two-stepped stone retaining terraces
  addBox(g, 0.72, 0.04, 0.44, 0, 0.052, -0.14, stoneMat);
  addBox(g, 0.68, 0.015, 0.4, 0, 0.075, -0.14, texMat(tex.meadow, 0.9));
  // Central stone stair connecting lower and upper gardens
  addBox(g, 0.12, 0.03, 0.1, 0, 0.048, 0.1, stoneMat);

  // Miniature Victorian glass greenhouse on upper terrace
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
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), makeLanternMat(pal.lanternGlow));
  core.position.set(0, 0.13, -0.18);
  core.userData.noShadow = true;
  g.add(core);

  // Formal hedgerows & slender cypresses
  const hedgeMat = matte(pal.treeDark, 0.9);
  for (const hx of [-0.24, 0.24]) {
    addBox(g, 0.22, 0.035, 0.05, hx, 0.05, 0.24, hedgeMat);
    addBox(g, 0.22, 0.035, 0.05, hx, 0.05, 0.34, hedgeMat);
    addMicroPine(g, hx - 0.06, 0.082, -0.22, 0.9, pal.treeDark);
    addMicroPine(g, hx + 0.06, 0.082, -0.06, 0.78, pal.treeMid);
  }
  addMicroTree(g, -0.32, 0.032, 0.18, 0.8, pal.blossom);
  addMicroTree(g, 0.32, 0.032, 0.18, 0.8, pal.blossom);
  addMicroLamp(g, -0.1, 0.032, 0.28, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.1, 0.032, 0.28, pal.iron, pal.lanternGlow);
  return g;
}

// ─── TIER 2: STANDARD (25–30m) — Residential & Local Street Fabric ────────────

function buildOldTownQuarter(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofPrimary, 0.8);
  const roofB = texMat(tex.roofSecondary, 0.8);
  addBlockBase(g, tex, false);

  // 8 narrow attached rowhouses in two rows framing a cozy pedestrian alley!
  const northRow: Array<[number, number, number, number, boolean, boolean]> = [
    [-0.3, 0.16, 0.24, 0.24, true, true],
    [-0.12, 0.17, 0.2, 0.22, false, false],
    [0.06, 0.16, 0.27, 0.25, true, true],
    [0.25, 0.18, 0.22, 0.23, false, true],
  ];
  for (const [x, w, h, d, useA, useRoofA] of northRow) {
    addAO(g, tex, w + 0.06, d + 0.06, x, -0.22);
    addMiniBuilding(g, w, h, d, x, -0.22, useA ? wallA : wallB, useRoofA ? roofA : roofB, "gable");
  }

  const southRow: Array<[number, number, number, number, boolean, boolean]> = [
    [-0.29, 0.17, 0.21, 0.23, false, true],
    [-0.1, 0.16, 0.26, 0.24, true, false],
    [0.14, 0.18, 0.23, 0.22, true, true],
    [0.31, 0.14, 0.19, 0.23, false, true],
  ];
  for (const [x, w, h, d, useA, useRoofA] of southRow) {
    addAO(g, tex, w + 0.06, d + 0.06, x, 0.23);
    addMiniBuilding(g, w, h, d, x, 0.23, useA ? wallA : wallB, useRoofA ? roofA : roofB, "gable");
  }

  // Tiny slender chimney + subtle smoke on one roof
  addBox(g, 0.028, 0.08, 0.028, 0.08, 0.36, -0.25, texMat(tex.stone));
  addWispySmoke(g, 0.08, 0.41, -0.25);

  // Courtyard pocket tree + alley street lamps
  addMicroTree(g, 0.02, 0.032, 0.01, 0.85, pal.treeMid);
  addMicroTree(g, -0.34, 0.032, 0.02, 0.72, pal.treeLight);
  addMicroLamp(g, -0.18, 0.032, 0.0, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.24, 0.032, 0.01, pal.iron, pal.lanternGlow);
  return g;
}

function buildMarketStreet(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofPrimary, 0.8);
  const roofB = texMat(tex.roofSecondary, 0.8);
  const awningA = matte(pal.wood, 0.88);
  const awningB = matte(0xece4d5, 0.9);
  addBlockBase(g, tex, false);

  // West & East shopfront rows facing a central market lane
  const westShops: Array<[number, number, number]> = [
    [-0.28, 0.22, 0.24],
    [-0.04, 0.21, 0.2],
    [0.22, 0.24, 0.25],
  ];
  for (let i = 0; i < westShops.length; i++) {
    const [z, d, h] = westShops[i];
    addAO(g, tex, 0.26, d + 0.04, -0.28, z);
    addMiniBuilding(g, 0.22, h, d, -0.28, z, i % 2 === 0 ? wallA : wallB, i % 2 === 0 ? roofA : roofB, "gableZ");
    // Tiny shopfront awning facing the market lane
    const aw = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, d * 0.78), i % 2 === 0 ? awningA : awningB);
    aw.position.set(-0.15, 0.11, z);
    aw.rotation.z = -0.25;
    g.add(aw);
  }

  // East shopfront row
  for (let i = 0; i < 3; i++) {
    const z = -0.27 + i * 0.27;
    const h = i === 1 ? 0.27 : 0.21;
    addAO(g, tex, 0.25, 0.24, 0.28, z);
    addMiniBuilding(g, 0.21, h, 0.22, 0.28, z, i % 2 === 1 ? wallA : wallB, i === 1 ? roofB : roofA, "gableZ");
  }

  // 4 miniature covered market stalls in the central pedestrian square
  for (const sz of [-0.26, -0.09, 0.09, 0.26]) {
    addBox(g, 0.075, 0.04, 0.11, 0, 0.052, sz, matte(pal.wood));
    addBox(g, 0.095, 0.015, 0.125, 0, 0.088, sz, sz > 0 ? awningB : roofA);
  }

  addMicroTree(g, 0, 0.032, 0, 0.85, pal.treeMid);
  addMicroLamp(g, -0.1, 0.032, -0.35, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.1, 0.032, 0.35, pal.iron, pal.lanternGlow);
  return g;
}

function buildGardenVillas(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const wallA = facadeMat(tex.facadeLowA);
  const wallB = facadeMat(tex.facadeMidB);
  const roofA = texMat(tex.roofPrimary, 0.8);
  const roofB = texMat(tex.roofSecondary, 0.8);
  const hedgeMat = matte(pal.treeDark, 0.9);
  addBlockBase(g, tex, true);

  // Narrow stone footpaths quartering the garden block
  const pathMat = texMat(tex.plaza, 0.92);
  addBox(g, 0.075, 0.008, 0.86, 0, 0.035, 0, pathMat);
  addBox(g, 0.86, 0.008, 0.075, 0, 0.035, 0, pathMat);

  // 4 detached 1:500 town villas inside private hedged plots
  const quads: Array<[number, number, number, boolean]> = [
    [-0.22, -0.22, 0.2, true],
    [0.22, -0.22, 0.23, false],
    [-0.22, 0.22, 0.22, false],
    [0.22, 0.22, 0.19, true],
  ];
  for (const [qx, qz, h, alt] of quads) {
    addAO(g, tex, 0.24, 0.22, qx, qz);
    addMiniBuilding(g, 0.19, h, 0.17, qx, qz, alt ? wallA : wallB, alt ? roofA : roofB, "hip");
    // Garden boundary hedge & miniature tree per villa
    addBox(g, 0.32, 0.025, 0.022, qx, 0.044, qz > 0 ? 0.4 : -0.4, hedgeMat);
    addMicroTree(g, qx + (qx > 0 ? 0.13 : -0.13), 0.032, qz + (qz > 0 ? 0.11 : -0.11), 0.78, alt ? pal.blossom : pal.treeMid);
  }
  addMicroLamp(g, 0.055, 0.032, 0.055, pal.iron, pal.lanternGlow);
  return g;
}

// ─── TIER 3: DEEP WORK (45–60m) — Mid-Rise Urban Districts ────────────────────

function buildCourtyardBlock(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const midA = facadeMat(tex.facadeMidA);
  const midB = facadeMat(tex.facadeMidB);
  const roofA = texMat(tex.roofPrimary, 0.8);
  const roofB = texMat(tex.roofSecondary, 0.8);
  addBlockBase(g, tex, false);

  // Inner sunlit garden courtyard lawn!
  addBox(g, 0.42, 0.01, 0.42, 0, 0.036, 0, texMat(tex.meadow, 0.92));

  // Classic European perimeter courtyard block (Eixample / Berlin / Paris 4–5 stories!)
  addAO(g, tex, 0.84, 0.84, 0, 0);
  // North wing (2 articulated segments)
  addMiniBuilding(g, 0.4, 0.39, 0.2, -0.19, -0.3, midA, roofA, "gable");
  addMiniBuilding(g, 0.38, 0.43, 0.2, 0.2, -0.3, midB, roofB, "flat");
  // South wing (with subtle central archway gap into the courtyard!)
  addMiniBuilding(g, 0.32, 0.37, 0.2, -0.23, 0.3, midB, roofA, "gable");
  addMiniBuilding(g, 0.32, 0.41, 0.2, 0.23, 0.3, midA, roofB, "gable");
  // West & East closing wings
  addMiniBuilding(g, 0.2, 0.4, 0.42, -0.29, 0, midA, roofB, "gableZ");
  addMiniBuilding(g, 0.2, 0.36, 0.42, 0.29, 0, midB, roofA, "gableZ");

  // Lush inner courtyard grove (6 tiny trees + central courtyard lamp!)
  for (const [tx, tz, sc] of [
    [-0.1, -0.09, 0.88],
    [0.1, -0.1, 0.78],
    [-0.11, 0.09, 0.82],
    [0.11, 0.1, 0.92],
    [0.0, -0.02, 0.72],
  ]) {
    addMicroTree(g, tx, 0.04, tz, sc, tx > 0 ? pal.treeLight : pal.treeMid);
  }
  addMicroLamp(g, 0, 0.04, 0.13, pal.iron, pal.lanternGlow);
  return g;
}

function buildCanalQuarter(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const midA = facadeMat(tex.facadeMidA);
  const lowA = facadeMat(tex.facadeLowA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofPrimary, 0.8);
  const roofB = texMat(tex.roofSecondary, 0.8);
  const stoneMat = texMat(tex.stone, 0.88);
  addBlockBase(g, tex, false);

  // Recessed turquoise canal running across the entire block!
  const canal = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.022, 0.2),
    new THREE.MeshStandardMaterial({ color: pal.water, roughness: 0.14, metalness: 0.16 })
  );
  canal.position.set(0, 0.026, 0);
  g.add(canal);

  // Stone canal quay embankments
  addBox(g, 0.9, 0.036, 0.03, 0, 0.024, -0.11, stoneMat);
  addBox(g, 0.9, 0.036, 0.03, 0, 0.024, 0.11, stoneMat);

  // Arched miniature stone footbridge crossing the canal!
  addBox(g, 0.12, 0.022, 0.26, 0, 0.06, 0, stoneMat);
  addBox(g, 0.015, 0.032, 0.25, -0.055, 0.078, 0, stoneMat);
  addBox(g, 0.015, 0.032, 0.25, 0.055, 0.078, 0, stoneMat);

  // 6 tall narrow Amsterdam/Bruges canal houses flanking north & south embankments!
  const specs: Array<[number, number, number, number, THREE.Material, THREE.Material]> = [
    [-0.28, -0.27, 0.18, 0.42, midA, roofA],
    [-0.08, -0.27, 0.17, 0.48, lowB, roofB],
    [0.14, -0.27, 0.19, 0.38, lowA, roofA],
    [0.32, -0.27, 0.14, 0.45, midA, roofB],
    [-0.26, 0.27, 0.18, 0.44, lowB, roofB],
    [0.24, 0.27, 0.2, 0.4, midA, roofA],
  ];
  for (const [x, z, w, h, wm, rm] of specs) {
    addAO(g, tex, w + 0.04, 0.24, x, z);
    addMiniBuilding(g, w, h, 0.21, x, z, wm, rm, "gable");
  }

  // Quay pocket trees & warm embankment lamps
  addMicroTree(g, -0.04, 0.032, 0.27, 0.85, pal.treeMid);
  addMicroTree(g, 0.07, 0.032, 0.29, 0.75, pal.blossom);
  addMicroLamp(g, -0.24, 0.038, -0.115, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.24, 0.038, 0.115, pal.iron, pal.lanternGlow);
  return g;
}

function buildUniversityQuad(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const copperMat = texMat(tex.roofCopper, 0.62, 0.22);
  const roofB = texMat(tex.roofSecondary, 0.8);
  addBlockBase(g, tex, false);

  // Manicured central academic quad lawn
  addBox(g, 0.44, 0.01, 0.44, 0, 0.036, 0.08, texMat(tex.meadow, 0.92));

  // U-shaped collegiate limestone cloister wings
  addMiniBuilding(g, 0.72, 0.32, 0.2, 0, -0.28, midA, roofB, "gable");
  addMiniBuilding(g, 0.18, 0.28, 0.44, -0.28, 0.05, midA, roofB, "gableZ");
  addMiniBuilding(g, 0.18, 0.28, 0.44, 0.28, 0.05, midA, roofB, "gableZ");

  // Patinated copper library rotunda rising cleanly from the central north hall
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.1, 12), stoneMat);
  drum.position.set(0, 0.39, -0.28);
  g.add(drum);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  dome.position.set(0, 0.44, -0.28);
  g.add(dome);

  // Quad walkways & formal trees
  addBox(g, 0.055, 0.012, 0.48, 0, 0.038, 0.1, stoneMat);
  for (const [tx, tz] of [[-0.12, 0.02], [0.12, 0.02], [-0.12, 0.22], [0.12, 0.22]]) {
    addMicroTree(g, tx, 0.04, tz, 0.82, pal.treeMid);
  }
  addMicroLamp(g, -0.06, 0.038, 0.34, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.06, 0.038, 0.34, pal.iron, pal.lanternGlow);
  return g;
}

function buildAtelierDistrict(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const brickMat = facadeMat(tex.facadeBrick);
  const roofMat = texMat(tex.roofSecondary, 0.8);
  const skylightMat = new THREE.MeshStandardMaterial({
    color: 0xaad0db,
    emissive: new THREE.Color(pal.lanternGlow),
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  skylightMat.userData.isWindow = true;
  addBlockBase(g, tex, false);

  // 3 restored craft workshop halls with authentic sawtooth skylight roofs!
  for (let i = 0; i < 3; i++) {
    const z = -0.26 + i * 0.17;
    addBox(g, 0.48, 0.22, 0.16, -0.14, 0.142, z, brickMat);
    // Sawtooth pitched ridge + skylight strip
    addMiniGable(g, 0.16, 0.07, 0.48, -0.14, 0.252, z, roofMat, Math.PI / 2);
    addBox(g, 0.44, 0.03, 0.02, -0.14, 0.28, z + 0.045, skylightMat);
  }

  // Adjacent studio loft block on east side
  addMiniBuilding(g, 0.22, 0.36, 0.44, 0.27, -0.12, brickMat, roofMat, "flat");

  // Slender historic brick chimney stack + subtle wispy smoke
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.044, 0.62, 10),
    texMat(tex.stone, 0.9)
  );
  stack.position.set(0.27, 0.34, 0.24);
  g.add(stack);
  addWispySmoke(g, 0.27, 0.67, 0.24);

  // Creative courtyard with trees & lamps
  addMicroTree(g, -0.26, 0.032, 0.28, 0.86, pal.treeMid);
  addMicroTree(g, -0.06, 0.032, 0.3, 0.78, pal.treeLight);
  addMicroLamp(g, 0.08, 0.032, 0.25, pal.iron, pal.lanternGlow);
  return g;
}

// ─── TIER 4: HYPER-FOCUS (90m+) — Metropolitan Core & Landmarks ───────────────

function buildFinancialSkyline(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const towerMat = facadeMat(tex.facadeTower, 0.42, 0.22);
  const stoneMid = facadeMat(tex.facadeMidA, 0.82);
  const stoneMat = texMat(tex.stone, 0.84);
  const roofDark = texMat(tex.roofSecondary, 0.75);
  addBlockBase(g, tex, false);

  // Landscaped granite podium base
  addBox(g, 0.76, 0.08, 0.76, 0, 0.072, 0, stoneMat);
  addAO(g, tex, 0.86, 0.86, 0, 0);

  // Cluster of 5 slender stepped towers at dramatically varied heights (true 1:500 Manhattan scale!)
  const towers: Array<[number, number, number, number, number, boolean]> = [
    [-0.18, -0.16, 0.22, 1.38, 0.22, true],  // Hero spire tower
    [0.16, -0.18, 0.2, 1.04, 0.2, false],    // Tall limestone high-rise
    [0.18, 0.14, 0.18, 0.78, 0.18, true],    // Mid glass tower
    [-0.2, 0.18, 0.19, 0.62, 0.17, false],   // Secondary office tower
    [0.0, 0.02, 0.16, 0.92, 0.16, true],     // Slender central shaft
  ];
  for (const [x, z, w, h, d, glass] of towers) {
    addMiniBuilding(g, w, h, d, x, z, glass ? towerMat : stoneMid, roofDark, "flat", 0.112);
    // Stepped crown setback on the two tallest towers
    if (h > 1.0) {
      addMiniBuilding(g, w * 0.68, 0.18, d * 0.68, x, z, glass ? towerMat : stoneMid, roofDark, "flat", 0.112 + h);
    }
  }

  // Slender antenna mast + gentle beacon on tallest tower
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.22, 6), matte(pal.iron));
  mast.position.set(-0.18, 1.78, -0.16);
  g.add(mast);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), makeLanternMat(pal.lanternGlow));
  beacon.position.set(-0.18, 1.9, -0.16);
  beacon.userData.animType = "beacon";
  beacon.userData.noShadow = true;
  g.add(beacon);

  // Tiny perimeter plaza trees that emphasize the soaring height!
  for (const [tx, tz] of [[-0.36, 0.36], [0.36, 0.36], [0.36, -0.36], [-0.36, -0.36], [0, 0.37]]) {
    addMicroTree(g, tx, 0.032, tz, 0.72, pal.treeMid);
  }
  return g;
}

function buildCathedralSquare(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.6, 0.22);
  const lowA = facadeMat(tex.facadeLowA);
  const lowB = facadeMat(tex.facadeLowB);
  const roofA = texMat(tex.roofPrimary, 0.8);
  addBlockBase(g, tex, false);

  // Monumental Cruciform Basilica (slender realistic Gothic/Romanesque proportions)
  const cx = -0.06;
  const cz = -0.08;
  // Nave
  addBox(g, 0.22, 0.34, 0.56, cx, 0.202, cz, stoneMat);
  addMiniGable(g, 0.23, 0.12, 0.56, cx, 0.372, cz, copperMat, 0);
  // Transept
  addBox(g, 0.44, 0.3, 0.18, cx, 0.182, cz - 0.04, stoneMat);
  addMiniGable(g, 0.19, 0.1, 0.44, cx, 0.332, cz - 0.04, copperMat, Math.PI / 2);

  // Twin front bell towers + needle crossing spire
  for (const sx of [-0.085, 0.085]) {
    addBox(g, 0.085, 0.54, 0.085, cx + sx, 0.302, cz + 0.24, stoneMat);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.26, 4), copperMat);
    sp.rotation.y = Math.PI / 4;
    sp.position.set(cx + sx, 0.7, cz + 0.24);
    g.add(sp);
  }
  // Slender central crossing fleche rising to 1.05
  const fleche = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.52, 6), copperMat);
  fleche.position.set(cx, 0.74, cz - 0.04);
  g.add(fleche);

  // Warm rose window glow
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.015, 10), makeLanternMat(pal.lanternGlow));
  rose.rotation.x = Math.PI / 2;
  rose.position.set(cx, 0.3, cz + 0.285);
  g.add(rose);

  // 4 TINY 2-story Old-Town houses tucked along the eastern corner — creates breathtaking scale contrast!
  addMiniBuilding(g, 0.13, 0.15, 0.14, 0.31, -0.3, lowA, roofA, "gable");
  addMiniBuilding(g, 0.13, 0.13, 0.14, 0.31, -0.14, lowB, roofA, "gable");
  addMiniBuilding(g, 0.13, 0.16, 0.14, 0.31, 0.03, lowA, roofA, "gable");
  addMiniBuilding(g, 0.14, 0.14, 0.13, 0.3, 0.24, lowB, roofA, "gable");

  // Trees & lamps framing the cathedral forecourt
  addMicroTree(g, -0.34, 0.032, 0.28, 0.85, pal.treeMid);
  addMicroTree(g, 0.14, 0.032, 0.34, 0.78, pal.treeLight);
  addMicroLamp(g, -0.18, 0.032, 0.32, pal.iron, pal.lanternGlow);
  addMicroLamp(g, 0.06, 0.032, 0.32, pal.iron, pal.lanternGlow);
  return g;
}

function buildObservatoryPark(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.86);
  const copperMat = texMat(tex.roofCopper, 0.56, 0.24);
  const midA = facadeMat(tex.facadeMidA);
  addBlockBase(g, tex, true);

  // Stepped landscaped hilltop stone terraces
  const hillA = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.09, 10), stoneMat);
  hillA.position.y = 0.075;
  g.add(hillA);
  const hillB = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 10), texMat(tex.meadow, 0.92));
  hillB.position.y = 0.155;
  g.add(hillB);

  // Primary astronomical dome rotunda
  const mainDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.155, 0.22, 14), stoneMat);
  mainDrum.position.set(-0.04, 0.3, -0.04);
  g.add(mainDrum);
  const mainDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  mainDome.position.set(-0.04, 0.41, -0.04);
  g.add(mainDome);
  const scope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.028, 0.2, 8),
    matte(pal.brass, 0.35, 0.48)
  );
  scope.position.set(0.05, 0.52, 0.02);
  scope.rotation.z = -0.58;
  scope.rotation.x = 0.3;
  g.add(scope);

  // Auxiliary smaller telescope dome + stone research wing
  const auxDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.15, 10), stoneMat);
  auxDrum.position.set(0.16, 0.24, 0.1);
  g.add(auxDrum);
  const auxDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  auxDome.position.set(0.16, 0.315, 0.1);
  g.add(auxDome);
  addMiniBuilding(g, 0.22, 0.14, 0.12, -0.1, 0.14, midA, copperMat, "flat", 0.12);

  // 12 surrounding miniature alpine pines
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r = 0.35 + (i % 2) * 0.05;
    addMicroPine(g, Math.cos(a) * r, 0.032, Math.sin(a) * r, 0.8 + (i % 3) * 0.15, pal.treeDark);
  }
  return g;
}

function buildGrandStation(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.86);
  const midA = facadeMat(tex.facadeMidA);
  const ironMat = matte(pal.iron, 0.5, 0.4);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xaad2dd,
    transparent: true,
    opacity: 0.48,
    roughness: 0.15,
    metalness: 0.2,
  });
  addBlockBase(g, tex, false);

  // Vaulted iron-and-glass barrel-roof train shed!
  const shedGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.56, 14, 1, false, 0, Math.PI);
  shedGeo.rotateZ(Math.PI / 2);
  shedGeo.rotateY(Math.PI / 2);
  const shed = new THREE.Mesh(shedGeo, glassMat);
  shed.position.set(-0.08, 0.13, -0.14);
  g.add(shed);

  // Arched iron structural ribs over the glass vault
  for (const rz of [-0.36, -0.22, -0.07, 0.08]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.009, 6, 16, Math.PI), ironMat);
    rib.position.set(-0.08, 0.13, rz);
    g.add(rib);
  }
  // Glowing warm platform strip inside shed
  addBox(g, 0.34, 0.03, 0.54, -0.08, 0.05, -0.14, makeLanternMat(pal.lanternGlow));

  // Classical station headhouse fronting the plaza
  addMiniBuilding(g, 0.52, 0.26, 0.16, -0.04, 0.22, midA, texMat(tex.roofCopper), "flat");

  // Slender station clocktower on corner
  addBox(g, 0.11, 0.58, 0.11, 0.27, 0.32, 0.22, stoneMat);
  const clockDial = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.014, 10), makeLanternMat(pal.lanternGlow));
  clockDial.rotation.x = Math.PI / 2;
  clockDial.position.set(0.27, 0.52, 0.278);
  g.add(clockDial);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 4), texMat(tex.roofCopper));
  cap.rotation.y = Math.PI / 4;
  cap.position.set(0.27, 0.69, 0.22);
  g.add(cap);

  // Parallel miniature rail tracks leaving rear of shed
  for (const rx of [-0.15, -0.01]) {
    addBox(g, 0.018, 0.01, 0.24, rx, 0.038, -0.34, ironMat);
  }

  addMicroTree(g, -0.34, 0.032, 0.35, 0.8, pal.treeMid);
  addMicroTree(g, 0.08, 0.032, 0.35, 0.8, pal.treeLight);
  addMicroLamp(g, -0.16, 0.032, 0.36, pal.iron, pal.lanternGlow);
  return g;
}

// ─── PENALTY / UNFINISHED BLOCKS (Restorable!) ───────────────────────────────

function buildExcavationSite(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.92);
  const ironMat = matte(pal.iron, 0.6, 0.35);
  const craneMat = matte(pal.crane, 0.7);
  addBlockBase(g, tex, false);

  // Recessed earth excavation pit & retaining wall
  addBox(g, 0.64, 0.02, 0.64, 0, 0.034, 0, matte(0x7c6754, 0.96));
  // Partially poured concrete floor slab + stacked materials
  addBox(g, 0.36, 0.05, 0.28, -0.06, 0.06, -0.06, stoneMat);
  addBox(g, 0.16, 0.04, 0.12, 0.22, 0.052, 0.18, matte(pal.wood));

  // Razor-thin realistic 1:500 tower crane!
  addBox(g, 0.028, 0.64, 0.028, 0.2, 0.35, -0.2, craneMat);
  addBox(g, 0.56, 0.024, 0.024, -0.02, 0.66, -0.2, craneMat);
  addBox(g, 0.07, 0.045, 0.045, 0.24, 0.66, -0.2, stoneMat); // counterweight
  // Perimeter site fence bars
  addBox(g, 0.84, 0.03, 0.01, 0, 0.048, 0.41, ironMat);
  addBox(g, 0.84, 0.03, 0.01, 0, 0.048, -0.41, ironMat);
  return g;
}

function buildOvergrownBlock(tex: ThemeTextureSet): THREE.Group {
  const g = new THREE.Group();
  const pal = tex.palette;
  const stoneMat = texMat(tex.stone, 0.95);
  addBlockBase(g, tex, true);

  // Weathered low stone foundation outlines of a former city block
  addBox(g, 0.44, 0.07, 0.04, -0.1, 0.065, -0.22, stoneMat);
  addBox(g, 0.04, 0.09, 0.34, -0.3, 0.075, -0.05, stoneMat);
  addBox(g, 0.26, 0.06, 0.04, 0.16, 0.06, 0.18, stoneMat);
  addBox(g, 0.04, 0.08, 0.22, 0.28, 0.07, 0.08, stoneMat);

  // Wild saplings reclaiming the block
  for (const [tx, tz, sc] of [
    [-0.18, -0.1, 0.85],
    [0.14, -0.18, 0.72],
    [0.05, 0.12, 0.95],
    [-0.22, 0.26, 0.78],
    [0.24, 0.28, 0.68],
  ]) {
    addMicroTree(g, tx, 0.032, tz, sc, pal.treeMid);
  }
  return g;
}

// ─── Public Factories ─────────────────────────────────────────────────────────

export function createBuildingMesh(
  type: BuildingTypeId,
  variant = 0,
  cityStyle: CityStyle = "european"
): THREE.Group {
  const tex = getThemeTextures(cityStyle);
  let group: THREE.Group;

  switch (type) {
    case "park":
      group = buildUrbanArboretum(tex);
      break;
    case "fountain":
      group = buildPorticoSquare(tex);
      break;
    case "gazebo":
      group = buildTerracedGardens(tex);
      break;
    case "cottage":
      group = buildOldTownQuarter(tex);
      break;
    case "cafe":
      group = buildMarketStreet(tex);
      break;
    case "bookshop":
      group = buildGardenVillas(tex);
      break;
    case "townhouse":
      group = buildCourtyardBlock(tex);
      break;
    case "bakery":
      group = buildCanalQuarter(tex);
      break;
    case "library":
      group = buildUniversityQuad(tex);
      break;
    case "clocktower":
      group = buildAtelierDistrict(tex);
      break;
    case "spire":
      group = buildFinancialSkyline(tex);
      break;
    case "cathedral":
      group = buildCathedralSquare(tex);
      break;
    case "observatory":
      group = buildObservatoryPark(tex);
      break;
    case "conservatory":
      group = buildGrandStation(tex);
      break;
    case "scaffold":
      group = buildExcavationSite(tex);
      break;
    case "ruins":
      group = buildOvergrownBlock(tex);
      break;
  }

  group.rotation.y = (variant % 4) * (Math.PI / 2);
  enableShadows(group);
  return group;
}

export function createGhostMesh(
  type: BuildingTypeId,
  hasSynergy: boolean,
  cityStyle: CityStyle = "european"
): THREE.Group {
  const group = createBuildingMesh(type, 0, cityStyle);
  const tint = hasSynergy ? 0x52c788 : 0xe59c4d;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      if (child.userData.noShadow) {
        child.visible = false;
        return;
      }
      child.castShadow = false;
      child.receiveShadow = false;
      child.material = new THREE.MeshStandardMaterial({
        color: tint,
        emissive: new THREE.Color(tint),
        emissiveIntensity: 0.3,
        transparent: true,
        opacity: 0.58,
        roughness: 0.5,
      });
    }
  });
  return group;
}

/** 1:500 live rising urban block construction site during active focus */
export function createConstructionSiteMesh(
  progress: number,
  cityStyle: CityStyle = "european"
): THREE.Group {
  const tex = getThemeTextures(cityStyle);
  const pal = tex.palette;
  const p = Math.max(0.05, Math.min(1, progress));
  const g = new THREE.Group();

  addBlockBase(g, tex, false);
  const stoneMat = texMat(tex.stone, 0.88);
  const craneMat = matte(pal.crane, 0.7);
  const scaffMat = matte(pal.wood, 0.85);

  // Two rising miniature cores inside the city block
  const h1 = 0.06 + p * 0.36;
  const h2 = 0.04 + p * 0.24;
  addBox(g, 0.34, h1, 0.28, -0.14, 0.032 + h1 / 2, -0.1, stoneMat);
  addBox(g, 0.24, h2, 0.28, 0.2, 0.032 + h2 / 2, 0.14, stoneMat);

  // Fine perimeter scaffolding bars
  const sh = h1 + 0.06;
  for (const [px, pz] of [[-0.33, -0.26], [0.05, -0.26], [-0.33, 0.06], [0.05, 0.06]]) {
    addBox(g, 0.012, sh, 0.012, px, 0.032 + sh / 2, pz, scaffMat);
  }

  // Slender slewing 1:500 tower crane
  const craneH = 0.42 + p * 0.36;
  addBox(g, 0.024, craneH, 0.024, 0.24, 0.032 + craneH / 2, -0.22, craneMat);

  const jib = new THREE.Group();
  jib.position.set(0.24, 0.032 + craneH, -0.22);
  jib.userData.animType = "crane";
  addBox(g, 0.56, 0.022, 0.022, -0.18, 0, 0, craneMat);
  addBox(g, 0.07, 0.04, 0.04, 0.08, 0, 0, stoneMat);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.018, 6, 6),
    makeLanternMat(pal.lanternGlow)
  );
  beacon.position.set(-0.44, -0.02, 0);
  beacon.userData.animType = "beacon";
  beacon.userData.noShadow = true;
  jib.add(beacon);
  g.add(jib);

  enableShadows(g);
  return g;
}

export function syncWindowEmissive(
  root: THREE.Object3D,
  windowIntensity: number,
  lanternIntensity: number
): void {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
      if (child.material.userData.isWindow) {
        child.material.emissiveIntensity = windowIntensity;
      } else if (child.material.userData.isLantern) {
        child.material.emissiveIntensity = lanternIntensity;
      }
    }
  });
}
