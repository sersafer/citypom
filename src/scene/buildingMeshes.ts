import * as THREE from "three";
import { BuildingTypeId } from "@/lib/types";
import { MATERIALS } from "./palette";
import { getProceduralTextures, ProceduralTextureSet } from "./textures";

// ─── Material Helpers ─────────────────────────────────────────────────────────

function texMat(
  map: THREE.Texture,
  roughness = 0.86,
  metalness = 0.03,
  tint?: number
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map,
    color: tint ?? 0xffffff,
    roughness,
    metalness,
  });
}

function matte(color: number, roughness = 0.85, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
  });
}

function makeWindowMat(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: MATERIALS.windowDay,
    emissive: new THREE.Color(MATERIALS.windowGlow),
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.12,
  });
  m.userData.isWindow = true;
  return m;
}

function makeLanternMat(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: 0xfff4d2,
    emissive: new THREE.Color(MATERIALS.lanternGlow),
    emissiveIntensity: 1.35,
    roughness: 0.18,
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

/** Soft baked ambient-occlusion contact shadow beneath every building */
function addContactAO(parent: THREE.Object3D, tex: ProceduralTextureSet, size = 0.92): void {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({
      map: tex.contactAO,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.008;
  plane.userData.noShadow = true;
  parent.add(plane);
}

/** Framed architectural window with wooden sill, optional shutters & tiny flowerbox */
function addFramedWindow(
  parent: THREE.Object3D,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  face: "front" | "back" | "right" | "left",
  winMat: THREE.Material,
  opts?: { shutters?: number; flowerbox?: boolean }
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (face === "right") g.rotation.y = Math.PI / 2;
  else if (face === "left") g.rotation.y = -Math.PI / 2;
  else if (face === "back") g.rotation.y = Math.PI;

  const frameMat = matte(MATERIALS.limestone, 0.8);
  // Outer surround frame
  addBox(g, w + 0.032, h + 0.032, 0.022, 0, 0, 0.006, frameMat);
  // Glowing glass pane
  addBox(g, w, h, 0.026, 0, 0, 0.009, winMat);
  // Mullion crossbars
  addBox(g, w + 0.005, 0.012, 0.03, 0, 0, 0.011, frameMat);
  addBox(g, 0.012, h + 0.005, 0.03, 0, 0, 0.011, frameMat);
  // Projecting stone sill
  addBox(g, w + 0.052, 0.022, 0.045, 0, -h / 2 - 0.014, 0.018, frameMat);

  if (opts?.shutters !== undefined) {
    const shutMat = matte(opts.shutters, 0.82);
    const sw = w * 0.42;
    addBox(g, sw, h + 0.016, 0.018, -w / 2 - sw / 2 - 0.016, 0, 0.012, shutMat);
    addBox(g, sw, h + 0.016, 0.018, w / 2 + sw / 2 + 0.016, 0, 0.012, shutMat);
  }

  if (opts?.flowerbox) {
    addBox(g, w + 0.03, 0.028, 0.042, 0, -h / 2 - 0.035, 0.025, matte(MATERIALS.terracotta));
    const foliage = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.024, 0),
      matte(MATERIALS.pineLight)
    );
    foliage.position.set(-w * 0.22, -h / 2 - 0.014, 0.028);
    g.add(foliage);
    const bloom = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.02, 0),
      matte(MATERIALS.blossom)
    );
    bloom.position.set(w * 0.2, -h / 2 - 0.012, 0.03);
    g.add(bloom);
  }

  parent.add(g);
}

/** Textured pitched gable roof with crisp overhanging fascia eaves & ridge beam */
function addGableRoof(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  y: number,
  roofMat: THREE.Material,
  gableWallMat: THREE.Material,
  x = 0,
  z = 0
): void {
  // Triangular gable core
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(0, height);
  shape.lineTo(width / 2, 0);
  shape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth: depth - 0.05, bevelEnabled: false });
  gableGeo.translate(0, 0, -(depth - 0.05) / 2);
  const gable = new THREE.Mesh(gableGeo, gableWallMat);
  gable.position.set(x, y, z);
  parent.add(gable);

  // Two thick shingled roof slopes overhanging the gable cleanly
  const slopeLen = Math.hypot(width / 2, height) + 0.075;
  const slopeAngle = Math.atan2(height, width / 2);

  const leftSlope = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen, 0.048, depth + 0.07),
    roofMat
  );
  leftSlope.position.set(x - width / 4 - 0.01, y + height / 2 + 0.018, z);
  leftSlope.rotation.z = slopeAngle;
  parent.add(leftSlope);

  const rightSlope = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen, 0.048, depth + 0.07),
    roofMat
  );
  rightSlope.position.set(x + width / 4 + 0.01, y + height / 2 + 0.018, z);
  rightSlope.rotation.z = -slopeAngle;
  parent.add(rightSlope);

  // Terracotta ridge cap along apex
  addBox(parent, 0.062, 0.052, depth + 0.08, x, y + height + 0.025, z, roofMat);
}

export function addPineTree(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  color: number = MATERIALS.pineMid
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.042, 0.16, 6),
    matte(MATERIALS.wood)
  );
  trunk.position.y = 0.08;
  g.add(trunk);

  const foliageMat = matte(color, 0.88);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.25, 7), foliageMat);
  c1.position.y = 0.24;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.22, 7), foliageMat);
  c2.position.y = 0.37;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.18, 7), foliageMat);
  c3.position.y = 0.48;
  g.add(c3);

  g.userData.animType = "sway";
  g.userData.phase = x * 4 + z * 3;
  parent.add(g);
  return g;
}

export function addBlossomTree(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  foliageColor: number = MATERIALS.blossom
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.038, 0.19, 6),
    matte(MATERIALS.wood)
  );
  trunk.position.y = 0.095;
  g.add(trunk);

  const puffMat = matte(foliageColor, 0.9);
  const offsets: Array<[number, number, number, number]> = [
    [0, 0.27, 0, 0.12],
    [0.075, 0.23, 0.045, 0.088],
    [-0.065, 0.24, -0.04, 0.092],
    [0.02, 0.31, -0.05, 0.078],
  ];
  for (const [ox, oy, oz, r] of offsets) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), puffMat);
    puff.position.set(ox, oy, oz);
    g.add(puff);
  }

  g.userData.animType = "sway";
  g.userData.phase = x * 5 - z * 2;
  parent.add(g);
  return g;
}

export function addLampPost(parent: THREE.Object3D, x: number, y: number, z: number): void {
  const ironMat = matte(MATERIALS.iron, 0.55, 0.35);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.05, 6), ironMat);
  base.position.set(x, y + 0.025, z);
  parent.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.018, 0.27, 6), ironMat);
  post.position.set(x, y + 0.16, z);
  parent.add(post);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.035, 6), ironMat);
  cap.position.set(x, y + 0.335, z);
  parent.add(cap);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), makeLanternMat());
  bulb.position.set(x, y + 0.3, z);
  parent.add(bulb);
}

function addSmokeStackPuffs(parent: THREE.Object3D, x: number, y: number, z: number): void {
  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(x, y, z);
  smokeGroup.userData.animType = "smoke";
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.52,
    roughness: 1,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.038 + i * 0.012, 0), smokeMat);
    puff.position.set(0, i * 0.11, 0);
    puff.userData.smokeIndex = i;
    puff.userData.noShadow = true;
    smokeGroup.add(puff);
  }
  parent.add(smokeGroup);
}

// ─── Individual Handcrafted Architectural Models ──────────────────────────────

function buildPark(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const stoneMat = texMat(tex.ashlarStone, 0.88);
  const woodMat = texMat(tex.woodPlanks, 0.85);

  // Subtle low garden wall border along two back sides
  addBox(g, 0.84, 0.075, 0.055, 0, 0.04, -0.4, stoneMat);
  addBox(g, 0.055, 0.075, 0.84, -0.4, 0.04, 0, stoneMat);

  // Winding stepping-stone path
  addBox(g, 0.22, 0.025, 0.78, 0.02, 0.015, 0.04, cobbleMat);
  addBox(g, 0.42, 0.025, 0.2, 0.18, 0.015, 0.04, cobbleMat);

  // Clustered multi-tone conifers + flowering shrub
  addPineTree(g, -0.23, 0.01, -0.22, 1.15, MATERIALS.pineDark);
  addPineTree(g, -0.24, 0.01, 0.18, 0.86, MATERIALS.pineMid);
  addPineTree(g, 0.24, 0.01, -0.22, 1.0, MATERIALS.pineLight);
  addBlossomTree(g, 0.26, 0.01, 0.25, 0.65, MATERIALS.pineLight);

  // Wooden bench with armrests
  addBox(g, 0.2, 0.026, 0.075, -0.1, 0.07, 0.06, woodMat);
  addBox(g, 0.2, 0.055, 0.02, -0.1, 0.105, 0.025, woodMat);
  addBox(g, 0.025, 0.06, 0.07, -0.18, 0.04, 0.06, matte(MATERIALS.iron));
  addBox(g, 0.025, 0.06, 0.07, -0.02, 0.04, 0.06, matte(MATERIALS.iron));

  addLampPost(g, 0.15, 0.01, -0.07);
  return g;
}

function buildFountain(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const stoneMat = texMat(tex.ashlarStone, 0.84);

  addContactAO(g, tex, 0.96);
  // Paved limestone square plaza
  addBox(g, 0.92, 0.045, 0.92, 0, 0.024, 0, cobbleMat);
  addBox(g, 0.72, 0.025, 0.72, 0, 0.055, 0, stoneMat);

  // Sculpted octagonal limestone basin
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.15, 8), stoneMat);
  rim.position.y = 0.135;
  g.add(rim);

  const waterMat = new THREE.MeshStandardMaterial({
    color: MATERIALS.water,
    roughness: 0.12,
    metalness: 0.15,
  });
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 8), waterMat);
  pool.position.y = 0.205;
  g.add(pool);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.08, 0.26, 8), stoneMat);
  stem.position.y = 0.29;
  g.add(stem);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.07, 0.07, 8), stoneMat);
  bowl.position.y = 0.41;
  g.add(bowl);

  const jet = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.22, 7),
    new THREE.MeshStandardMaterial({
      color: MATERIALS.waterFoam,
      transparent: true,
      opacity: 0.8,
      roughness: 0.1,
    })
  );
  jet.position.y = 0.54;
  jet.rotation.x = Math.PI;
  jet.userData.animType = "water";
  g.add(jet);

  // Corner boxwood planters + twin lamps
  const hedgeMat = matte(MATERIALS.pineMid);
  for (const [sx, sz] of [[-0.34, -0.34], [0.34, 0.34]]) {
    addBox(g, 0.13, 0.08, 0.13, sx, 0.08, sz, stoneMat);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.072, 0), hedgeMat);
    bush.position.set(sx, 0.155, sz);
    g.add(bush);
  }
  addLampPost(g, 0.34, 0.045, -0.34);
  addLampPost(g, -0.34, 0.045, 0.34);
  return g;
}

function buildGazebo(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.ashlarStone, 0.86);
  const woodMat = texMat(tex.woodPlanks, 0.84);
  const roofMat = texMat(tex.terracottaRoof, 0.78);

  addContactAO(g, tex, 0.85);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.34, 0.09, 6), stoneMat);
  base.position.y = 0.048;
  g.add(base);

  // 6 cedar pillars + railings
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.3, 6), woodMat);
    p.position.set(Math.cos(a) * 0.22, 0.24, Math.sin(a) * 0.22);
    g.add(p);
  }

  // Tiered shingled pagoda-style roof
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.39, 0.16, 6), roofMat);
  lowerRoof.position.y = 0.45;
  g.add(lowerRoof);

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.15, 6), roofMat);
  upperRoof.position.y = 0.56;
  g.add(upperRoof);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), matte(MATERIALS.brass, 0.4, 0.4));
  finial.position.y = 0.65;
  g.add(finial);

  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), makeLanternMat());
  lantern.position.y = 0.32;
  g.add(lantern);

  addBlossomTree(g, -0.31, 0.01, -0.27, 1.08);
  addBlossomTree(g, 0.32, 0.01, 0.26, 0.9);
  return g;
}

function buildCottage(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const wallMat = texMat(tex.plasterCream, 0.88);
  const roofMat = texMat(tex.terracottaRoof, 0.78);
  const stoneMat = texMat(tex.ashlarStone, 0.9);
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const woodMat = texMat(tex.woodPlanks, 0.85);

  addContactAO(g, tex, 0.94);
  // Warm stone terrace yard
  addBox(g, 0.88, 0.04, 0.88, 0, 0.02, 0, cobbleMat);
  // Dressed stone foundation plinth
  addBox(g, 0.58, 0.09, 0.5, -0.02, 0.085, -0.02, stoneMat);
  // Cream plaster house body
  addBox(g, 0.54, 0.36, 0.46, -0.02, 0.31, -0.02, wallMat);
  // Textured overhanging pitched shingle roof
  addGableRoof(g, 0.58, 0.3, 0.5, 0.49, roofMat, wallMat, -0.02, -0.02);

  // Recessed timber front door + stone entry step
  addBox(g, 0.14, 0.04, 0.08, -0.02, 0.06, 0.24, stoneMat);
  addBox(g, 0.11, 0.2, 0.03, -0.02, 0.21, 0.21, woodMat);
  addBox(g, 0.16, 0.025, 0.09, -0.02, 0.32, 0.24, roofMat); // Porch overhang

  // Framed windows with painted sage shutters & flowerboxes
  addFramedWindow(g, 0.09, 0.1, -0.17, 0.3, 0.212, "front", winMat, {
    shutters: MATERIALS.sageWall,
    flowerbox: true,
  });
  addFramedWindow(g, 0.09, 0.1, 0.13, 0.3, 0.212, "front", winMat, {
    shutters: MATERIALS.sageWall,
    flowerbox: true,
  });
  addFramedWindow(g, 0.11, 0.11, 0.252, 0.31, -0.02, "right", winMat, {
    shutters: MATERIALS.sageWall,
  });
  addFramedWindow(g, 0.08, 0.08, -0.02, 0.58, 0.212, "front", winMat); // Attic gable window

  // Stone chimney + rising hearth smoke
  addBox(g, 0.1, 0.28, 0.1, 0.14, 0.66, -0.11, stoneMat);
  addBox(g, 0.125, 0.03, 0.125, 0.14, 0.81, -0.11, matte(MATERIALS.terracottaDark));
  addSmokeStackPuffs(g, 0.14, 0.86, -0.11);

  // Cozy yard cypress & low wooden garden fence
  addPineTree(g, 0.33, 0.04, 0.26, 0.72, MATERIALS.pineMid);
  addBox(g, 0.24, 0.06, 0.025, -0.26, 0.07, 0.36, woodMat);
  return g;
}

function buildCafe(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const wallMat = texMat(tex.plasterWarm, 0.86);
  const roofMat = texMat(tex.terracottaRoof, 0.78);
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const stoneMat = texMat(tex.ashlarStone, 0.88);
  const woodMat = texMat(tex.woodPlanks, 0.84);

  addContactAO(g, tex, 0.96);
  addBox(g, 0.92, 0.045, 0.92, 0, 0.024, 0, cobbleMat);
  addBox(g, 0.62, 0.07, 0.5, -0.04, 0.08, -0.08, stoneMat);
  addBox(g, 0.6, 0.52, 0.48, -0.04, 0.37, -0.08, wallMat);
  addGableRoof(g, 0.64, 0.24, 0.52, 0.63, roofMat, wallMat, -0.04, -0.08);

  // Ground floor timber shopfront with warm glowing glass
  addBox(g, 0.44, 0.22, 0.04, -0.08, 0.21, 0.165, woodMat);
  addBox(g, 0.36, 0.16, 0.045, -0.08, 0.21, 0.17, winMat);
  // Door on right
  addBox(g, 0.11, 0.21, 0.04, 0.17, 0.2, 0.165, woodMat);

  // Upper framed windows with wrought iron balcony rail
  addFramedWindow(g, 0.1, 0.12, -0.18, 0.48, 0.165, "front", winMat, {
    shutters: MATERIALS.slateBlue,
    flowerbox: true,
  });
  addFramedWindow(g, 0.1, 0.12, 0.09, 0.48, 0.165, "front", winMat, {
    shutters: MATERIALS.slateBlue,
    flowerbox: true,
  });
  addFramedWindow(g, 0.1, 0.12, 0.265, 0.48, -0.08, "right", winMat);

  // Striped café awning slats
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.082, 0.026, 0.22),
      matte(i % 2 === 0 ? MATERIALS.ochre : MATERIALS.plasterCream)
    );
    stripe.position.set(-0.26 + i * 0.082, 0.34, 0.25);
    stripe.rotation.x = 0.28;
    g.add(stripe);
  }

  // Two cozy terrace bistro tables with tiny chairs & espresso mugs
  for (const tx of [-0.2, 0.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.1, 6), matte(MATERIALS.iron));
    leg.position.set(tx, 0.095, 0.32);
    g.add(leg);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.016, 8), matte(MATERIALS.plasterCream));
    top.position.set(tx, 0.15, 0.32);
    g.add(top);
    // Tiny chairs
    addBox(g, 0.042, 0.06, 0.042, tx - 0.08, 0.075, 0.32, woodMat);
    addBox(g, 0.042, 0.06, 0.042, tx + 0.08, 0.075, 0.32, woodMat);
  }

  addLampPost(g, 0.33, 0.045, 0.26);
  return g;
}

function buildBookshop(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const wallMat = texMat(tex.plasterSlate, 0.86);
  const roofMat = texMat(tex.slateRoof, 0.78);
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const stoneMat = texMat(tex.ashlarStone, 0.88);
  const woodMat = texMat(tex.woodPlanks, 0.82);

  addContactAO(g, tex, 0.96);
  addBox(g, 0.92, 0.045, 0.92, 0, 0.024, 0, cobbleMat);
  addBox(g, 0.58, 0.08, 0.52, 0, 0.085, -0.04, stoneMat);
  addBox(g, 0.56, 0.54, 0.48, 0, 0.39, -0.04, wallMat);

  // Mansard slate roof with ridge cap & tiny dormer
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.43, 0.25, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 0.785, -0.04);
  g.add(roof);
  addBox(g, 0.32, 0.03, 0.32, 0, 0.915, -0.04, matte(MATERIALS.iron));

  // Dormer sticking out of mansard roof
  addBox(g, 0.14, 0.13, 0.12, 0, 0.74, 0.16, matte(MATERIALS.plasterCream));
  addBox(g, 0.09, 0.08, 0.03, 0, 0.74, 0.222, winMat);
  addBox(g, 0.17, 0.03, 0.15, 0, 0.82, 0.16, roofMat);

  // Projecting warm reading bay window
  addBox(g, 0.31, 0.22, 0.11, -0.08, 0.22, 0.23, woodMat);
  addBox(g, 0.25, 0.15, 0.04, -0.08, 0.22, 0.28, winMat);
  addBox(g, 0.34, 0.03, 0.13, -0.08, 0.34, 0.23, roofMat);

  addBox(g, 0.11, 0.22, 0.03, 0.17, 0.21, 0.205, woodMat);
  addFramedWindow(g, 0.1, 0.12, -0.12, 0.52, 0.205, "front", winMat);
  addFramedWindow(g, 0.1, 0.12, 0.13, 0.52, 0.205, "front", winMat);
  addFramedWindow(g, 0.11, 0.12, 0.285, 0.48, -0.04, "right", winMat);

  // Hanging lantern sign bracket
  addBox(g, 0.09, 0.015, 0.015, 0.29, 0.37, 0.21, matte(MATERIALS.iron));
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), makeLanternMat());
  lantern.position.set(0.32, 0.34, 0.21);
  g.add(lantern);

  addBlossomTree(g, -0.35, 0.045, 0.26, 0.72);
  return g;
}

function buildTownhouse(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const sageMat = texMat(tex.plasterSage, 0.88);
  const ochreMat = texMat(tex.plasterOchre, 0.86);
  const terraRoof = texMat(tex.terracottaRoof, 0.78);
  const slateRoof = texMat(tex.slateRoof, 0.78);
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const stoneMat = texMat(tex.ashlarStone, 0.88);

  addContactAO(g, tex, 0.98);
  addBox(g, 0.94, 0.045, 0.94, 0, 0.024, 0, cobbleMat);

  // Left sage tall European townhouse
  addBox(g, 0.36, 0.08, 0.52, -0.19, 0.08, -0.02, stoneMat);
  addBox(g, 0.35, 0.78, 0.5, -0.19, 0.5, -0.02, sageMat);
  addGableRoof(g, 0.37, 0.26, 0.52, 0.89, terraRoof, sageMat, -0.19, -0.02);
  for (const wy of [0.27, 0.5, 0.73]) {
    addFramedWindow(g, 0.08, 0.11, -0.27, wy, 0.232, "front", winMat);
    addFramedWindow(g, 0.08, 0.11, -0.11, wy, 0.232, "front", winMat);
  }

  // Right warm ochre stepped-gable canal townhouse
  addBox(g, 0.36, 0.08, 0.48, 0.18, 0.08, 0.03, stoneMat);
  addBox(g, 0.35, 0.94, 0.46, 0.18, 0.58, 0.03, ochreMat);
  addGableRoof(g, 0.37, 0.26, 0.48, 1.05, slateRoof, ochreMat, 0.18, 0.03);
  // Iconic Dutch/Townscaper stepped facade parapet!
  addBox(g, 0.28, 0.09, 0.055, 0.18, 1.09, 0.26, ochreMat);
  addBox(g, 0.17, 0.09, 0.055, 0.18, 1.18, 0.26, ochreMat);
  addBox(g, 0.08, 0.07, 0.055, 0.18, 1.26, 0.26, stoneMat);
  for (const wy of [0.28, 0.54, 0.8]) {
    addFramedWindow(g, 0.08, 0.11, 0.1, wy, 0.262, "front", winMat, {
      flowerbox: wy === 0.54,
    });
    addFramedWindow(g, 0.08, 0.11, 0.26, wy, 0.262, "front", winMat);
  }
  addFramedWindow(g, 0.09, 0.11, 0.358, 0.54, 0.03, "right", winMat);
  addFramedWindow(g, 0.09, 0.11, 0.358, 0.8, 0.03, "right", winMat);

  addBox(g, 0.08, 0.24, 0.08, -0.26, 1.06, -0.12, stoneMat);
  addSmokeStackPuffs(g, -0.26, 1.2, -0.12);
  addLampPost(g, -0.35, 0.045, 0.34);
  return g;
}

function buildBakery(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const stoneMat = texMat(tex.ashlarStone, 0.88);
  const roofMat = texMat(tex.terracottaRoof, 0.78);
  const wallMat = texMat(tex.plasterWarm, 0.88);
  const cobbleMat = texMat(tex.cobblestone, 0.9);
  const woodMat = texMat(tex.woodPlanks, 0.84);

  addContactAO(g, tex, 0.96);
  addBox(g, 0.92, 0.045, 0.92, 0, 0.024, 0, cobbleMat);

  // Tapered dressed-stone mill tower + wooden walkway ring
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.28, 0.84, 12), stoneMat);
  tower.position.set(-0.08, 0.46, -0.05);
  g.add(tower);

  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.28, 0.04, 12), woodMat);
  balcony.position.set(-0.08, 0.42, -0.05);
  g.add(balcony);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.29, 12), roofMat);
  cap.position.set(-0.08, 1.02, -0.05);
  g.add(cap);

  // Warm bakery annex with glowing oven hearth window
  addBox(g, 0.35, 0.34, 0.38, 0.22, 0.21, 0.08, wallMat);
  addGableRoof(g, 0.38, 0.17, 0.4, 0.38, roofMat, wallMat, 0.22, 0.08);
  addFramedWindow(g, 0.13, 0.12, 0.22, 0.22, 0.272, "front", winMat, { flowerbox: true });
  addSmokeStackPuffs(g, 0.32, 0.56, -0.04);

  // Rotating wooden lattice windmill sails
  const sailHub = new THREE.Group();
  sailHub.position.set(-0.08, 0.78, 0.18);
  sailHub.userData.animType = "windmill";

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.09, 8), woodMat);
  hub.rotation.x = Math.PI / 2;
  sailHub.add(hub);

  const clothMat = texMat(tex.plasterCream, 0.95);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.44, 0.02), woodMat);
    spar.position.y = 0.22;
    blade.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.01), clothMat);
    sail.position.set(0.055, 0.26, 0.008);
    blade.add(sail);
    sailHub.add(blade);
  }
  g.add(sailHub);
  return g;
}

function buildLibrary(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const stoneMat = texMat(tex.ashlarStone, 0.86);
  const creamMat = texMat(tex.plasterCream, 0.85);
  const copperMat = texMat(tex.copperRoof, 0.62, 0.22);
  const cobbleMat = texMat(tex.cobblestone, 0.9);

  addContactAO(g, tex, 0.98);
  addBox(g, 0.94, 0.045, 0.94, 0, 0.024, 0, cobbleMat);
  // Stepped classical podium
  addBox(g, 0.78, 0.06, 0.68, 0, 0.075, 0, stoneMat);
  addBox(g, 0.72, 0.06, 0.62, 0, 0.135, -0.02, stoneMat);
  // Sandstone reading hall
  addBox(g, 0.64, 0.48, 0.5, 0, 0.4, -0.05, stoneMat);
  // Entablature cornice
  addBox(g, 0.72, 0.075, 0.62, 0, 0.67, -0.02, creamMat);

  // 4 fluted classical columns
  for (const cx of [-0.25, -0.085, 0.085, 0.25]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.48, 8), creamMat);
    col.position.set(cx, 0.4, 0.24);
    g.add(col);
  }

  for (const wx of [-0.19, 0, 0.19]) {
    addFramedWindow(g, 0.11, 0.24, wx, 0.41, 0.202, "front", winMat);
  }
  addFramedWindow(g, 0.12, 0.22, 0.322, 0.41, -0.05, "right", winMat);
  addFramedWindow(g, 0.12, 0.22, -0.322, 0.41, -0.05, "left", winMat);

  // Rotunda drum + patinated copper dome + lantern cupola
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.13, 14), creamMat);
  drum.position.set(0, 0.77, -0.04);
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  dome.position.set(0, 0.83, -0.04);
  g.add(dome);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeLanternMat());
  finial.position.set(0, 1.08, -0.04);
  g.add(finial);

  addLampPost(g, -0.36, 0.045, 0.36);
  addLampPost(g, 0.36, 0.045, 0.36);
  return g;
}

function buildClocktower(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const stoneMat = texMat(tex.ashlarStone, 0.86);
  const creamMat = texMat(tex.plasterCream, 0.86);
  const copperMat = texMat(tex.copperRoof, 0.58, 0.25);
  const cobbleMat = texMat(tex.cobblestone, 0.9);

  addContactAO(g, tex, 0.94);
  addBox(g, 0.92, 0.045, 0.92, 0, 0.024, 0, cobbleMat);
  addBox(g, 0.52, 0.16, 0.52, 0, 0.12, 0, stoneMat);
  addBox(g, 0.38, 0.9, 0.38, 0, 0.65, 0, stoneMat);
  // Corner buttress strips
  for (const bx of [-0.19, 0.19]) {
    for (const bz of [-0.19, 0.19]) {
      addBox(g, 0.055, 0.9, 0.055, bx, 0.65, bz, creamMat);
    }
  }
  addBox(g, 0.45, 0.075, 0.45, 0, 1.12, 0, creamMat);

  // Glowing golden clock dials with dark clock hands on all 4 sides!
  const dialGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.026, 14);
  const rimGeo = new THREE.TorusGeometry(0.118, 0.012, 6, 16);
  const brassMat = matte(MATERIALS.brass, 0.4, 0.45);
  const handMat = matte(MATERIALS.iron);

  const sides: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [
    { pos: [0, 0.9, 0.195], rot: [Math.PI / 2, 0, 0] },
    { pos: [0, 0.9, -0.195], rot: [Math.PI / 2, 0, Math.PI] },
    { pos: [0.195, 0.9, 0], rot: [0, 0, Math.PI / 2] },
    { pos: [-0.195, 0.9, 0], rot: [0, 0, Math.PI / 2] },
  ];
  for (const s of sides) {
    const dial = new THREE.Mesh(dialGeo, makeLanternMat());
    dial.position.set(...s.pos);
    dial.rotation.set(...s.rot);
    g.add(dial);
  }
  const frontRim = new THREE.Mesh(rimGeo, brassMat);
  frontRim.position.set(0, 0.9, 0.21);
  g.add(frontRim);
  addBox(g, 0.014, 0.075, 0.01, 0, 0.925, 0.215, handMat);
  addBox(g, 0.055, 0.014, 0.01, 0.022, 0.9, 0.215, handMat);

  addFramedWindow(g, 0.08, 0.22, 0, 0.48, 0.192, "front", winMat);
  addFramedWindow(g, 0.08, 0.22, 0.192, 0.48, 0, "right", winMat);

  // Open belfry lantern & copper spire
  addBox(g, 0.26, 0.2, 0.26, 0, 1.25, 0, creamMat);
  const bellGlow = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), makeLanternMat());
  bellGlow.position.set(0, 1.25, 0);
  g.add(bellGlow);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.48, 4), copperMat);
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 1.59;
  g.add(spire);

  addPineTree(g, -0.32, 0.045, 0.3, 0.72, MATERIALS.pineDark);
  addLampPost(g, 0.32, 0.045, 0.3);
  return g;
}

function buildObservatory(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const stoneMat = texMat(tex.ashlarStone, 0.86);
  const creamMat = texMat(tex.plasterCream, 0.85);
  const copperMat = texMat(tex.copperRoof, 0.55, 0.25);
  const cobbleMat = texMat(tex.cobblestone, 0.9);

  addContactAO(g, tex, 0.98);
  addBox(g, 0.94, 0.045, 0.94, 0, 0.024, 0, cobbleMat);
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.47, 0.15, 14), stoneMat);
  terrace.position.y = 0.115;
  g.add(terrace);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.36, 0.58, 16), creamMat);
  drum.position.y = 0.48;
  g.add(drum);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.15, 0.04), winMat);
    w.position.set(Math.cos(a) * 0.34, 0.49, Math.sin(a) * 0.34);
    w.rotation.y = -a + Math.PI / 2;
    g.add(w);
  }

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    copperMat
  );
  dome.position.y = 0.77;
  g.add(dome);

  // Brass telescope protruding through slit
  const scope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.075, 0.48, 12),
    matte(MATERIALS.brass, 0.35, 0.5)
  );
  scope.position.set(0.19, 1.05, 0.14);
  scope.rotation.z = -0.58;
  scope.rotation.x = 0.32;
  g.add(scope);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), makeLanternMat());
  beacon.position.set(-0.27, 0.87, 0.22);
  beacon.userData.animType = "beacon";
  g.add(beacon);

  addPineTree(g, -0.35, 0.045, -0.34, 0.75, MATERIALS.pineDark);
  return g;
}

function buildCathedral(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const stoneMat = texMat(tex.ashlarStone, 0.86);
  const creamMat = texMat(tex.plasterCream, 0.84);
  const warmMat = texMat(tex.plasterWarm, 0.86);
  const roofMat = texMat(tex.terracottaRoof, 0.76);
  const cobbleMat = texMat(tex.cobblestone, 0.9);

  addContactAO(g, tex, 0.98);
  addBox(g, 0.94, 0.045, 0.94, 0, 0.024, 0, cobbleMat);
  // Monument Valley stepped sanctuary plinth
  addBox(g, 0.84, 0.12, 0.76, 0, 0.105, 0, stoneMat);
  // Central sanctuary nave
  addBox(g, 0.44, 0.74, 0.6, 0, 0.54, -0.02, creamMat);
  addGableRoof(g, 0.48, 0.28, 0.62, 0.91, roofMat, creamMat, 0, -0.02);

  // Glowing rose window with brass bezel
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.032, 16), makeLanternMat());
  rose.rotation.x = Math.PI / 2;
  rose.position.set(0, 0.7, 0.285);
  g.add(rose);
  const roseRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.015, 6, 16),
    matte(MATERIALS.brass, 0.4, 0.45)
  );
  roseRim.position.set(0, 0.7, 0.302);
  g.add(roseRim);

  addFramedWindow(g, 0.15, 0.28, 0, 0.33, 0.282, "front", winMat);

  // Twin slender Monument Valley spires
  for (const sx of [-0.28, 0.28]) {
    addBox(g, 0.19, 1.0, 0.21, sx, 0.66, 0.14, warmMat);
    addFramedWindow(g, 0.065, 0.22, sx, 0.86, 0.246, "front", winMat);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.46, 4), roofMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(sx, 1.39, 0.14);
    g.add(spire);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), makeLanternMat());
    tip.position.set(sx, 1.64, 0.14);
    g.add(tip);
  }
  return g;
}

function buildSpire(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();
  const stoneMat = texMat(tex.ashlarStone, 0.84);
  const creamMat = texMat(tex.plasterCream, 0.82);
  const slateMat = texMat(tex.plasterSlate, 0.5, 0.2);
  const cobbleMat = texMat(tex.cobblestone, 0.9);

  addContactAO(g, tex, 0.98);
  addBox(g, 0.94, 0.045, 0.94, 0, 0.024, 0, cobbleMat);
  addBox(g, 0.68, 0.36, 0.68, 0, 0.22, 0, stoneMat);
  addBox(g, 0.5, 0.72, 0.5, 0, 0.76, 0, creamMat);
  addBox(g, 0.34, 0.58, 0.34, 0, 1.41, 0, slateMat);

  for (const offset of [-0.13, 0, 0.13]) {
    addBox(g, 0.045, 0.58, 0.025, offset, 0.76, 0.255, winMat);
    addBox(g, 0.025, 0.58, 0.045, 0.255, 0.76, offset, winMat);
    addBox(g, 0.045, 0.58, 0.025, offset, 0.76, -0.255, winMat);
    addBox(g, 0.025, 0.58, 0.045, -0.255, 0.76, offset, winMat);
  }
  for (const offset of [-0.075, 0.075]) {
    addBox(g, 0.04, 0.44, 0.025, offset, 1.41, 0.175, winMat);
    addBox(g, 0.025, 0.44, 0.04, 0.175, 1.41, offset, winMat);
  }

  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.19, 0.44, 4),
    matte(MATERIALS.brass, 0.35, 0.5)
  );
  crown.rotation.y = Math.PI / 4;
  crown.position.y = 1.92;
  g.add(crown);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), makeLanternMat());
  beacon.position.y = 2.17;
  beacon.userData.animType = "beacon";
  g.add(beacon);

  return g;
}

function buildConservatory(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.ashlarStone, 0.86);

  addContactAO(g, tex, 0.94);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.42, 0.18, 8), stoneMat);
  wall.position.y = 0.095;
  g.add(wall);

  const glassMat = new THREE.MeshStandardMaterial({
    color: MATERIALS.glassTint,
    transparent: true,
    opacity: 0.42,
    roughness: 0.12,
    metalness: 0.18,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat
  );
  dome.position.y = 0.185;
  g.add(dome);

  const ribMat = matte(MATERIALS.iron, 0.45, 0.45);
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.384, 0.012, 6, 20, Math.PI), ribMat);
    rib.position.y = 0.185;
    rib.rotation.y = (i * Math.PI) / 4;
    g.add(rib);
  }

  addPineTree(g, -0.09, 0.05, -0.05, 0.74, MATERIALS.pineLight);
  addPineTree(g, 0.11, 0.05, 0.07, 0.64, MATERIALS.pineMid);
  addBlossomTree(g, 0, 0.05, -0.1, 0.68);

  const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), makeLanternMat());
  coreGlow.position.y = 0.4;
  g.add(coreGlow);

  return g;
}

function buildScaffold(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.ashlarStone, 0.9);
  const woodMat = texMat(tex.woodPlanks, 0.88);

  addContactAO(g, tex, 0.88);
  addBox(g, 0.46, 0.18, 0.38, -0.05, 0.09, -0.05, stoneMat);
  addBox(g, 0.22, 0.12, 0.2, 0.19, 0.06, 0.15, stoneMat);

  for (const px of [-0.28, 0.22]) {
    for (const pz of [-0.26, 0.18]) {
      addBox(g, 0.03, 0.5, 0.03, px, 0.25, pz, woodMat);
    }
  }
  addBox(g, 0.54, 0.025, 0.12, -0.03, 0.34, -0.26, woodMat);
  addBox(g, 0.54, 0.025, 0.12, -0.03, 0.46, 0.18, woodMat);
  return g;
}

function buildRuins(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = texMat(tex.ashlarStone, 0.92, 0.02, 0xcac0b3);

  addContactAO(g, tex, 0.88);
  addBox(g, 0.12, 0.44, 0.12, -0.2, 0.22, -0.14, stoneMat);
  addBox(g, 0.12, 0.28, 0.12, 0.16, 0.14, -0.14, stoneMat);
  addBox(g, 0.44, 0.09, 0.12, -0.04, 0.39, -0.14, stoneMat);

  const rubble = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), stoneMat);
  rubble.position.set(0.08, 0.06, 0.16);
  rubble.rotation.set(0.15, 0.5, 0.2);
  g.add(rubble);

  const mossMat = matte(MATERIALS.pineMid);
  for (const [mx, my, mz, r] of [
    [-0.18, 0.44, -0.13, 0.075],
    [-0.08, 0.08, 0.1, 0.08],
    [0.18, 0.29, -0.12, 0.068],
  ]) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mossMat);
    m.position.set(mx, my, mz);
    g.add(m);
  }
  return g;
}

// ─── Public Factories ─────────────────────────────────────────────────────────

export function createBuildingMesh(type: BuildingTypeId, variant = 0): THREE.Group {
  const tex = getProceduralTextures();
  let group: THREE.Group;
  switch (type) {
    case "park":
      group = buildPark(tex);
      break;
    case "fountain":
      group = buildFountain(tex);
      break;
    case "gazebo":
      group = buildGazebo(tex);
      break;
    case "cottage":
      group = buildCottage(tex);
      break;
    case "cafe":
      group = buildCafe(tex);
      break;
    case "bookshop":
      group = buildBookshop(tex);
      break;
    case "townhouse":
      group = buildTownhouse(tex);
      break;
    case "bakery":
      group = buildBakery(tex);
      break;
    case "library":
      group = buildLibrary(tex);
      break;
    case "clocktower":
      group = buildClocktower(tex);
      break;
    case "observatory":
      group = buildObservatory(tex);
      break;
    case "cathedral":
      group = buildCathedral(tex);
      break;
    case "spire":
      group = buildSpire(tex);
      break;
    case "conservatory":
      group = buildConservatory(tex);
      break;
    case "scaffold":
      group = buildScaffold(tex);
      break;
    case "ruins":
      group = buildRuins(tex);
      break;
  }

  group.rotation.y = (variant % 4) * (Math.PI / 2);
  enableShadows(group);
  return group;
}

export function createGhostMesh(type: BuildingTypeId, hasSynergy: boolean): THREE.Group {
  const group = createBuildingMesh(type, 0);
  const tint = hasSynergy ? 0x62d99b : 0xf4c869;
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
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.62,
        roughness: 0.45,
      });
    }
  });
  return group;
}

export function createConstructionSiteMesh(progress: number): THREE.Group {
  const tex = getProceduralTextures();
  const p = Math.max(0.05, Math.min(1, progress));
  const g = new THREE.Group();

  addContactAO(g, tex, 0.9);
  addBox(g, 0.86, 0.04, 0.86, 0, 0.02, 0, texMat(tex.cobblestone, 0.9));

  const wallH = 0.1 + p * 0.56;
  addBox(g, 0.48, wallH, 0.44, 0, 0.04 + wallH / 2, 0, texMat(tex.ashlarStone, 0.88));

  const scaffH = 0.3 + p * 0.6;
  const woodMat = texMat(tex.woodPlanks, 0.88);
  for (const px of [-0.3, 0.3]) {
    for (const pz of [-0.28, 0.28]) {
      addBox(g, 0.028, scaffH, 0.028, px, 0.04 + scaffH / 2, pz, woodMat);
    }
  }
  addBox(g, 0.64, 0.022, 0.06, 0, 0.04 + scaffH * 0.65, 0.28, woodMat);
  addBox(g, 0.64, 0.022, 0.06, 0, 0.04 + scaffH * 0.65, -0.28, woodMat);

  const craneH = scaffH + 0.24;
  addBox(g, 0.032, craneH, 0.032, 0.32, 0.04 + craneH / 2, -0.3, matte(MATERIALS.ochre));

  const jib = new THREE.Group();
  jib.position.set(0.32, 0.04 + craneH, -0.3);
  jib.userData.animType = "crane";
  addBox(g, 0.48, 0.03, 0.03, -0.19, 0, 0, matte(MATERIALS.ochre));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeLanternMat());
  beacon.position.set(-0.4, -0.04, 0);
  beacon.userData.animType = "beacon";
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
