import * as THREE from "three";
import { BuildingTypeId } from "@/lib/types";
import { MATERIALS } from "./palette";

// ─── Material Helpers ─────────────────────────────────────────────────────────

function matte(color: number, roughness = 0.84, metalness = 0.04): THREE.MeshStandardMaterial {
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
    roughness: 0.3,
    metalness: 0.1,
  });
  m.userData.isWindow = true;
  return m;
}

function makeLanternMat(): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color: 0xfff4d2,
    emissive: new THREE.Color(MATERIALS.lanternGlow),
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  m.userData.isLantern = true;
  return m;
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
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

function addPineTree(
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
    new THREE.CylinderGeometry(0.032, 0.045, 0.16, 6),
    matte(MATERIALS.wood)
  );
  trunk.position.y = 0.08;
  g.add(trunk);

  const foliageMat = matte(color, 0.88);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 7), foliageMat);
  c1.position.y = 0.25;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.23, 7), foliageMat);
  c2.position.y = 0.38;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 7), foliageMat);
  c3.position.y = 0.49;
  g.add(c3);

  g.userData.animType = "sway";
  g.userData.phase = x * 4 + z * 3;
  parent.add(g);
  return g;
}

function addBlossomTree(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.04, 0.18, 6),
    matte(MATERIALS.wood)
  );
  trunk.position.y = 0.09;
  g.add(trunk);

  const puffMat = matte(MATERIALS.blossom, 0.9);
  const offsets: Array<[number, number, number, number]> = [
    [0, 0.26, 0, 0.12],
    [0.07, 0.23, 0.04, 0.085],
    [-0.06, 0.24, -0.04, 0.09],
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

function addLampPost(parent: THREE.Object3D, x: number, y: number, z: number): void {
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.02, 0.28, 6),
    matte(MATERIALS.iron, 0.6, 0.3)
  );
  post.position.set(x, y + 0.14, z);
  parent.add(post);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeLanternMat());
  bulb.position.set(x, y + 0.29, z);
  parent.add(bulb);
}

function addSmokeStackPuffs(parent: THREE.Object3D, x: number, y: number, z: number): void {
  const smokeGroup = new THREE.Group();
  smokeGroup.position.set(x, y, z);
  smokeGroup.userData.animType = "smoke";
  const smokeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.55,
    roughness: 1,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042 + i * 0.012, 0), smokeMat);
    puff.position.set(0, i * 0.11, 0);
    puff.userData.smokeIndex = i;
    smokeGroup.add(puff);
  }
  parent.add(smokeGroup);
}

function addPitchedRoof(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  y: number,
  color: number,
  x = 0,
  z = 0
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(0, height);
  shape.lineTo(width / 2, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -depth / 2);

  const mesh = new THREE.Mesh(geo, matte(color, 0.78));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// ─── Individual Building Builders ─────────────────────────────────────────────

function buildPark(): THREE.Group {
  const g = new THREE.Group();
  // Soft lawn plinth
  addBox(g, 0.88, 0.05, 0.88, 0, 0.025, 0, matte(MATERIALS.grassAlt));
  // Curved stone path
  addBox(g, 0.22, 0.02, 0.78, 0.02, 0.052, 0, matte(MATERIALS.cobble));
  addBox(g, 0.45, 0.02, 0.18, 0.14, 0.052, 0.05, matte(MATERIALS.cobble));
  // Clustered alpine pines
  addPineTree(g, -0.24, 0.05, -0.22, 1.08, MATERIALS.pineDark);
  addPineTree(g, -0.22, 0.05, 0.2, 0.88, MATERIALS.pineMid);
  addPineTree(g, 0.24, 0.05, -0.22, 0.96, MATERIALS.pineLight);
  addPineTree(g, 0.26, 0.05, 0.24, 0.72, MATERIALS.pineDark);
  // Park bench
  addBox(g, 0.18, 0.03, 0.07, -0.08, 0.09, 0.06, matte(MATERIALS.wood));
  addBox(g, 0.18, 0.05, 0.02, -0.08, 0.125, 0.03, matte(MATERIALS.wood));
  // Lantern
  addLampPost(g, 0.14, 0.05, -0.06);
  return g;
}

function buildFountain(): THREE.Group {
  const g = new THREE.Group();
  // Paved limestone square
  addBox(g, 0.86, 0.06, 0.86, 0, 0.03, 0, matte(MATERIALS.cobble));
  addBox(g, 0.72, 0.02, 0.72, 0, 0.065, 0, matte(MATERIALS.limestone));

  // Octagonal stone basin
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, 0.14, 8),
    matte(MATERIALS.limestone)
  );
  rim.position.y = 0.14;
  g.add(rim);

  // Water pool
  const waterMat = new THREE.MeshStandardMaterial({
    color: MATERIALS.water,
    roughness: 0.18,
    metalness: 0.1,
  });
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 8), waterMat);
  pool.position.y = 0.205;
  g.add(pool);

  // Center pedestal + upper bowl
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.08, 0.24, 8),
    matte(MATERIALS.sandstone)
  );
  stem.position.y = 0.28;
  g.add(stem);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.07, 0.07, 8),
    matte(MATERIALS.limestone)
  );
  bowl.position.y = 0.39;
  g.add(bowl);

  // Animated water jet
  const jet = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.2, 6),
    new THREE.MeshStandardMaterial({
      color: MATERIALS.waterFoam,
      transparent: true,
      opacity: 0.78,
      roughness: 0.1,
    })
  );
  jet.position.y = 0.51;
  jet.rotation.x = Math.PI;
  jet.userData.animType = "water";
  g.add(jet);

  // Corner hedges
  const hedgeMat = matte(MATERIALS.pineMid);
  for (const sx of [-0.32, 0.32]) {
    for (const sz of [-0.32, 0.32]) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.075, 0), hedgeMat);
      bush.position.set(sx, 0.11, sz);
      g.add(bush);
    }
  }
  return g;
}

function buildGazebo(): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.86, 0.05, 0.86, 0, 0.025, 0, matte(MATERIALS.grassAlt));

  // Stone platform
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.09, 6),
    matte(MATERIALS.limestone)
  );
  base.position.y = 0.09;
  g.add(base);

  // 6 timber pillars
  const pillarMat = matte(MATERIALS.wood);
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.28, 6), pillarMat);
    p.position.set(Math.cos(angle) * 0.21, 0.27, Math.sin(angle) * 0.21);
    g.add(p);
  }

  // Flared terracotta roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.36, 0.22, 6),
    matte(MATERIALS.terracotta)
  );
  roof.position.y = 0.51;
  g.add(roof);

  // Warm hanging paper lantern inside
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), makeLanternMat());
  lantern.position.y = 0.35;
  g.add(lantern);

  // Cherry blossom trees framing the tea pavilion
  addBlossomTree(g, -0.29, 0.05, -0.26, 1.05);
  addBlossomTree(g, 0.3, 0.05, 0.24, 0.9);
  return g;
}

function buildCottage(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  // Garden plinth
  addBox(g, 0.86, 0.05, 0.86, 0, 0.025, 0, matte(MATERIALS.cobble));
  // Stone foundation
  addBox(g, 0.56, 0.08, 0.48, -0.02, 0.09, 0, matte(MATERIALS.cliffStone));
  // Cream plaster walls
  addBox(g, 0.52, 0.34, 0.44, -0.02, 0.3, 0, matte(MATERIALS.plasterCream));
  // Pitched terracotta roof
  addPitchedRoof(g, 0.62, 0.28, 0.52, 0.46, MATERIALS.terracotta, -0.02, 0);

  // Door & glowing windows
  addBox(g, 0.1, 0.18, 0.03, -0.02, 0.22, 0.22, matte(MATERIALS.wood));
  addBox(g, 0.1, 0.1, 0.03, -0.17, 0.31, 0.22, winMat);
  addBox(g, 0.1, 0.1, 0.03, 0.13, 0.31, 0.22, winMat);
  addBox(g, 0.03, 0.1, 0.12, 0.24, 0.31, 0, winMat);

  // Brick chimney + gentle smoke
  addBox(g, 0.09, 0.26, 0.09, 0.14, 0.62, -0.1, matte(MATERIALS.terracottaDark));
  addSmokeStackPuffs(g, 0.14, 0.78, -0.1);

  // Tiny cypress tree beside cottage
  addPineTree(g, 0.32, 0.05, 0.24, 0.68, MATERIALS.pineMid);
  return g;
}

function buildCafe(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.88, 0.06, 0.88, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Main 2-story warm stucco block
  addBox(g, 0.58, 0.5, 0.46, -0.05, 0.31, -0.08, matte(MATERIALS.plasterWarm));
  // Low terracotta roof
  addPitchedRoof(g, 0.66, 0.22, 0.52, 0.55, MATERIALS.terracotta, -0.05, -0.08);

  // Warm glowing cafe storefront window
  addBox(g, 0.36, 0.18, 0.03, -0.08, 0.18, 0.155, winMat);
  // Upper windows
  addBox(g, 0.11, 0.11, 0.03, -0.18, 0.42, 0.155, winMat);
  addBox(g, 0.11, 0.11, 0.03, 0.06, 0.42, 0.155, winMat);

  // Striped awning (ochre + cream slats)
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.03, 0.19),
      matte(i % 2 === 0 ? MATERIALS.ochre : MATERIALS.plasterCream)
    );
    stripe.position.set(-0.22 + i * 0.086, 0.3, 0.22);
    stripe.rotation.x = 0.28;
    g.add(stripe);
  }

  // Outdoor bistro tables + tiny umbrellas
  for (const tx of [-0.18, 0.12]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.1, 6), matte(MATERIALS.iron));
    leg.position.set(tx, 0.11, 0.3);
    g.add(leg);
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.016, 8),
      matte(MATERIALS.plasterCream)
    );
    top.position.set(tx, 0.16, 0.3);
    g.add(top);
  }

  addLampPost(g, 0.31, 0.06, 0.24);
  return g;
}

function buildBookshop(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.88, 0.06, 0.88, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Slate-blue wooden facade
  addBox(g, 0.54, 0.54, 0.48, 0, 0.33, -0.04, matte(MATERIALS.slateBlue));
  // Mansard dark-slate roof
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.42, 0.22, 4),
    matte(MATERIALS.slateRoof)
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.set(0, 0.71, -0.04);
  g.add(roof);

  // Projecting warm bay window
  addBox(g, 0.3, 0.2, 0.1, -0.08, 0.19, 0.22, matte(MATERIALS.woodLight));
  addBox(g, 0.24, 0.14, 0.04, -0.08, 0.2, 0.265, winMat);

  // Door + upper windows
  addBox(g, 0.11, 0.2, 0.03, 0.16, 0.18, 0.205, matte(MATERIALS.wood));
  addBox(g, 0.12, 0.12, 0.03, -0.12, 0.46, 0.205, winMat);
  addBox(g, 0.12, 0.12, 0.03, 0.12, 0.46, 0.205, winMat);

  // Hanging lantern sign
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), makeLanternMat());
  lantern.position.set(0.28, 0.33, 0.24);
  g.add(lantern);

  addBlossomTree(g, -0.34, 0.06, 0.24, 0.65);
  return g;
}

function buildTownhouse(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.9, 0.06, 0.9, 0, 0.03, 0, matte(MATERIALS.cobble));

  // Left sage tall townhouse
  addBox(g, 0.34, 0.78, 0.48, -0.18, 0.45, -0.02, matte(MATERIALS.sageWall));
  addPitchedRoof(g, 0.38, 0.24, 0.52, 0.84, MATERIALS.terracotta, -0.18, -0.02);
  // Windows left
  for (const wy of [0.24, 0.46, 0.68]) {
    addBox(g, 0.09, 0.11, 0.03, -0.25, wy, 0.225, winMat);
    addBox(g, 0.09, 0.11, 0.03, -0.11, wy, 0.225, winMat);
  }

  // Right warm ochre stepped-gable townhouse (slightly taller!)
  addBox(g, 0.34, 0.92, 0.46, 0.17, 0.52, 0.02, matte(MATERIALS.ochre));
  addPitchedRoof(g, 0.38, 0.24, 0.5, 0.98, MATERIALS.slateRoof, 0.17, 0.02);
  // Stepped gable facade accents
  addBox(g, 0.24, 0.09, 0.05, 0.17, 1.02, 0.25, matte(MATERIALS.ochre));
  addBox(g, 0.12, 0.08, 0.05, 0.17, 1.1, 0.25, matte(MATERIALS.ochre));
  for (const wy of [0.26, 0.5, 0.74]) {
    addBox(g, 0.09, 0.11, 0.03, 0.1, wy, 0.255, winMat);
    addBox(g, 0.09, 0.11, 0.03, 0.24, wy, 0.255, winMat);
  }

  addSmokeStackPuffs(g, -0.24, 1.06, -0.1);
  return g;
}

function buildBakery(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.88, 0.06, 0.88, 0, 0.03, 0, matte(MATERIALS.cobble));

  // Tapered limestone mill tower
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.26, 0.78, 10),
    matte(MATERIALS.limestone)
  );
  tower.position.set(-0.08, 0.45, -0.05);
  g.add(tower);

  // Conical terracotta roof cap
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.23, 0.26, 10),
    matte(MATERIALS.terracotta)
  );
  cap.position.set(-0.08, 0.97, -0.05);
  g.add(cap);

  // Warm annex workshop
  addBox(g, 0.34, 0.32, 0.36, 0.22, 0.22, 0.08, matte(MATERIALS.plasterWarm));
  addPitchedRoof(g, 0.38, 0.16, 0.4, 0.38, MATERIALS.terracottaDark, 0.22, 0.08);
  addBox(g, 0.14, 0.12, 0.03, 0.22, 0.22, 0.265, winMat);

  // Animated wooden windmill sails!
  const sailHub = new THREE.Group();
  sailHub.position.set(-0.08, 0.74, 0.17);
  sailHub.userData.animType = "windmill";

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.08, 8),
    matte(MATERIALS.wood)
  );
  hub.rotation.x = Math.PI / 2;
  sailHub.add(hub);

  const sparMat = matte(MATERIALS.wood);
  const clothMat = matte(MATERIALS.plasterCream, 0.92);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Group();
    blade.rotation.z = (i * Math.PI) / 2;
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.4, 0.02), sparMat);
    spar.position.y = 0.2;
    blade.add(spar);
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.28, 0.01), clothMat);
    sail.position.set(0.05, 0.24, 0.008);
    blade.add(sail);
    sailHub.add(blade);
  }

  g.add(sailHub);
  return g;
}

function buildLibrary(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.9, 0.06, 0.9, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Elevated classical steps
  addBox(g, 0.74, 0.09, 0.62, 0, 0.105, 0, matte(MATERIALS.limestone));
  // Sandstone reading hall
  addBox(g, 0.64, 0.46, 0.5, 0, 0.38, -0.04, matte(MATERIALS.sandstone));
  // Pediment roof slab
  addBox(g, 0.7, 0.07, 0.58, 0, 0.64, -0.02, matte(MATERIALS.limestone));

  // 4 colonnade columns in front
  const colMat = matte(MATERIALS.plasterCream);
  for (const cx of [-0.24, -0.08, 0.08, 0.24]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.44, 8), colMat);
    col.position.set(cx, 0.37, 0.24);
    g.add(col);
  }

  // Tall glowing arched windows
  for (const wx of [-0.18, 0, 0.18]) {
    addBox(g, 0.11, 0.24, 0.03, wx, 0.38, 0.215, winMat);
  }

  // Copper dome + cupola
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.23, 0.12, 12),
    matte(MATERIALS.limestone)
  );
  drum.position.set(0, 0.73, -0.04);
  g.add(drum);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    matte(MATERIALS.copper, 0.65, 0.18)
  );
  dome.position.set(0, 0.78, -0.04);
  g.add(dome);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), makeLanternMat());
  finial.position.set(0, 1.01, -0.04);
  g.add(finial);
  return g;
}

function buildClocktower(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.88, 0.06, 0.88, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Plinth
  addBox(g, 0.48, 0.14, 0.48, 0, 0.13, 0, matte(MATERIALS.sandstone));
  // Main campanile shaft
  addBox(g, 0.36, 0.86, 0.36, 0, 0.63, 0, matte(MATERIALS.limestone));
  // Belfry cornice
  addBox(g, 0.42, 0.07, 0.42, 0, 1.07, 0, matte(MATERIALS.sandstone));

  // Clock faces (front & right)
  const dialGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.025, 12);
  const dialFront = new THREE.Mesh(dialGeo, makeLanternMat());
  dialFront.rotation.x = Math.PI / 2;
  dialFront.position.set(0, 0.86, 0.185);
  g.add(dialFront);

  const dialSide = new THREE.Mesh(dialGeo, makeLanternMat());
  dialSide.rotation.z = Math.PI / 2;
  dialSide.position.set(0.185, 0.86, 0);
  g.add(dialSide);

  // Tall glowing lancet windows
  addBox(g, 0.08, 0.24, 0.03, 0, 0.48, 0.182, winMat);
  addBox(g, 0.03, 0.24, 0.08, 0.182, 0.48, 0, winMat);

  // Belfry + slender copper spire
  addBox(g, 0.26, 0.18, 0.26, 0, 1.19, 0, matte(MATERIALS.plasterCream));
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.44, 4),
    matte(MATERIALS.copper, 0.6, 0.2)
  );
  spire.rotation.y = Math.PI / 4;
  spire.position.set(0, 1.49, 0);
  g.add(spire);

  addPineTree(g, -0.31, 0.06, 0.28, 0.65, MATERIALS.pineDark);
  addLampPost(g, 0.3, 0.06, 0.28);
  return g;
}

function buildObservatory(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.92, 0.06, 0.92, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Stepped terrace plinth
  const terrace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.46, 0.14, 12),
    matte(MATERIALS.sandstone)
  );
  terrace.position.y = 0.13;
  g.add(terrace);

  // Rotunda drum
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, 0.56, 14),
    matte(MATERIALS.plasterCream)
  );
  drum.position.y = 0.48;
  g.add(drum);

  // Glowing horizontal gallery windows
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.04), winMat);
    w.position.set(Math.cos(a) * 0.33, 0.48, Math.sin(a) * 0.33);
    w.rotation.y = -a + Math.PI / 2;
    g.add(w);
  }

  // Observatory copper dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    matte(MATERIALS.copper, 0.55, 0.24)
  );
  dome.position.y = 0.75;
  g.add(dome);

  // Protruding brass telescope barrel!
  const scope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.07, 0.44, 10),
    matte(MATERIALS.brass, 0.4, 0.45)
  );
  scope.position.set(0.18, 1.02, 0.14);
  scope.rotation.z = -0.58;
  scope.rotation.x = 0.32;
  g.add(scope);

  // Subtle sky beacon on side
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeLanternMat());
  beacon.position.set(-0.26, 0.85, 0.22);
  beacon.userData.animType = "beacon";
  g.add(beacon);
  return g;
}

function buildCathedral(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.92, 0.06, 0.92, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Monument Valley stepped pedestal
  addBox(g, 0.8, 0.12, 0.72, 0, 0.12, 0, matte(MATERIALS.sandstone));
  // Central sanctuary nave
  addBox(g, 0.44, 0.72, 0.58, 0, 0.54, -0.02, matte(MATERIALS.plasterCream));
  addPitchedRoof(g, 0.5, 0.26, 0.62, 0.9, MATERIALS.terracotta, 0, -0.02);

  // Glowing rose window
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), makeLanternMat());
  rose.rotation.x = Math.PI / 2;
  rose.position.set(0, 0.68, 0.275);
  g.add(rose);

  // Tall sanctuary portal
  addBox(g, 0.16, 0.28, 0.04, 0, 0.32, 0.275, winMat);

  // Twin ivory Monument Valley spires!
  for (const sx of [-0.27, 0.27]) {
    addBox(g, 0.18, 0.96, 0.2, sx, 0.66, 0.14, matte(MATERIALS.plasterWarm));
    addBox(g, 0.07, 0.22, 0.03, sx, 0.84, 0.245, winMat);
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.44, 4),
      matte(MATERIALS.terracotta)
    );
    spire.rotation.y = Math.PI / 4;
    spire.position.set(sx, 1.36, 0.14);
    g.add(spire);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), makeLanternMat());
    tip.position.set(sx, 1.6, 0.14);
    g.add(tip);
  }

  return g;
}

function buildSpire(): THREE.Group {
  const g = new THREE.Group();
  const winMat = makeWindowMat();

  addBox(g, 0.92, 0.06, 0.92, 0, 0.03, 0, matte(MATERIALS.cobble));
  // Art-deco stepped skyscraper tiers
  addBox(g, 0.66, 0.34, 0.66, 0, 0.23, 0, matte(MATERIALS.limestone));
  addBox(g, 0.48, 0.68, 0.48, 0, 0.74, 0, matte(MATERIALS.plasterCream));
  addBox(g, 0.32, 0.56, 0.32, 0, 1.36, 0, matte(MATERIALS.slateBlue, 0.45, 0.2));

  // Glowing vertical window strips on all 4 sides
  for (const offset of [-0.12, 0, 0.12]) {
    addBox(g, 0.045, 0.56, 0.025, offset, 0.74, 0.245, winMat);
    addBox(g, 0.025, 0.56, 0.045, 0.245, 0.74, offset, winMat);
    addBox(g, 0.045, 0.56, 0.025, offset, 0.74, -0.245, winMat);
    addBox(g, 0.025, 0.56, 0.045, -0.245, 0.74, offset, winMat);
  }
  for (const offset of [-0.07, 0.07]) {
    addBox(g, 0.04, 0.42, 0.025, offset, 1.36, 0.165, winMat);
    addBox(g, 0.025, 0.42, 0.04, 0.165, 1.36, offset, winMat);
  }

  // Crown & sky beacon
  const crown = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.42, 4),
    matte(MATERIALS.brass, 0.4, 0.45)
  );
  crown.rotation.y = Math.PI / 4;
  crown.position.y = 1.85;
  g.add(crown);

  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), makeLanternMat());
  beacon.position.y = 2.09;
  beacon.userData.animType = "beacon";
  g.add(beacon);

  return g;
}

function buildConservatory(): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.92, 0.06, 0.92, 0, 0.03, 0, matte(MATERIALS.grassAlt));

  // Octagonal stone dwarf wall
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.41, 0.18, 8),
    matte(MATERIALS.limestone)
  );
  wall.position.y = 0.15;
  g.add(wall);

  // Translucent glass geodesic dome
  const glassMat = new THREE.MeshStandardMaterial({
    color: MATERIALS.glassTint,
    transparent: true,
    opacity: 0.46,
    roughness: 0.15,
    metalness: 0.15,
  });
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.37, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    glassMat
  );
  dome.position.y = 0.24;
  g.add(dome);

  // Delicate iron ribs
  const ribMat = matte(MATERIALS.iron, 0.5, 0.4);
  for (let i = 0; i < 4; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.372, 0.012, 6, 20, Math.PI), ribMat);
    rib.position.y = 0.24;
    rib.rotation.y = (i * Math.PI) / 4;
    g.add(rib);
  }

  // Lush miniature trees glowing softly inside!
  addPineTree(g, -0.09, 0.08, -0.05, 0.72, MATERIALS.pineLight);
  addPineTree(g, 0.1, 0.08, 0.06, 0.62, MATERIALS.pineMid);
  addBlossomTree(g, 0.0, 0.08, -0.1, 0.65);

  const coreGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), makeLanternMat());
  coreGlow.position.y = 0.42;
  g.add(coreGlow);

  return g;
}

function buildScaffold(): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.86, 0.05, 0.86, 0, 0.025, 0, matte(MATERIALS.ruinStone));
  // Unfinished masonry blocks
  addBox(g, 0.44, 0.18, 0.36, -0.05, 0.14, -0.05, matte(MATERIALS.sandstone));
  addBox(g, 0.22, 0.12, 0.2, 0.18, 0.11, 0.15, matte(MATERIALS.limestone));

  // Timber scaffold poles & crossbars
  const poleMat = matte(MATERIALS.wood);
  for (const px of [-0.28, 0.22]) {
    for (const pz of [-0.26, 0.18]) {
      addBox(g, 0.03, 0.48, 0.03, px, 0.29, pz, poleMat);
    }
  }
  addBox(g, 0.54, 0.025, 0.12, -0.03, 0.36, -0.26, matte(MATERIALS.woodLight));
  addBox(g, 0.54, 0.025, 0.12, -0.03, 0.48, 0.18, matte(MATERIALS.woodLight));
  return g;
}

function buildRuins(): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.86, 0.05, 0.86, 0, 0.025, 0, matte(MATERIALS.ruinStone));
  const stoneMat = matte(MATERIALS.cliffStone);

  // Broken stone pillars & half-arch
  addBox(g, 0.12, 0.42, 0.12, -0.2, 0.26, -0.14, stoneMat);
  addBox(g, 0.12, 0.28, 0.12, 0.16, 0.19, -0.14, stoneMat);
  addBox(g, 0.44, 0.09, 0.12, -0.04, 0.42, -0.14, stoneMat);

  // Fallen rubble
  const rubble = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), stoneMat);
  rubble.position.set(0.08, 0.1, 0.16);
  rubble.rotation.set(0.15, 0.5, 0.2);
  g.add(rubble);

  // Soft green ivy & moss reclaiming the ruin
  const mossMat = matte(MATERIALS.pineMid);
  for (const [mx, my, mz, r] of [
    [-0.18, 0.47, -0.13, 0.075],
    [-0.08, 0.11, 0.1, 0.08],
    [0.18, 0.32, -0.12, 0.065],
  ]) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mossMat);
    m.position.set(mx, my, mz);
    g.add(m);
  }
  return g;
}

// ─── Public Factory ───────────────────────────────────────────────────────────

export function createBuildingMesh(type: BuildingTypeId, variant = 0): THREE.Group {
  let group: THREE.Group;
  switch (type) {
    case "park":
      group = buildPark();
      break;
    case "fountain":
      group = buildFountain();
      break;
    case "gazebo":
      group = buildGazebo();
      break;
    case "cottage":
      group = buildCottage();
      break;
    case "cafe":
      group = buildCafe();
      break;
    case "bookshop":
      group = buildBookshop();
      break;
    case "townhouse":
      group = buildTownhouse();
      break;
    case "bakery":
      group = buildBakery();
      break;
    case "library":
      group = buildLibrary();
      break;
    case "clocktower":
      group = buildClocktower();
      break;
    case "observatory":
      group = buildObservatory();
      break;
    case "cathedral":
      group = buildCathedral();
      break;
    case "spire":
      group = buildSpire();
      break;
    case "conservatory":
      group = buildConservatory();
      break;
    case "scaffold":
      group = buildScaffold();
      break;
    case "ruins":
      group = buildRuins();
      break;
  }

  // Deterministic 90-degree orientation variety so towns feel hand-placed
  group.rotation.y = (variant % 4) * (Math.PI / 2);
  enableShadows(group);
  return group;
}

/**
 * Creates a translucent glowing ghost preview mesh for blueprint placement.
 */
export function createGhostMesh(type: BuildingTypeId, hasSynergy: boolean): THREE.Group {
  const group = createBuildingMesh(type, 0);
  const tint = hasSynergy ? 0x67e8a8 : 0xffdfa0;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = false;
      child.receiveShadow = false;
      child.material = new THREE.MeshStandardMaterial({
        color: tint,
        emissive: new THREE.Color(tint),
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.62,
        roughness: 0.5,
      });
    }
  });
  return group;
}

/**
 * Live rising construction site mesh that evolves with focus timer progress (0..1)!
 */
export function createConstructionSiteMesh(progress: number): THREE.Group {
  const p = Math.max(0.05, Math.min(1, progress));
  const g = new THREE.Group();

  // Surveyed earth foundation
  addBox(g, 0.84, 0.05, 0.84, 0, 0.025, 0, matte(MATERIALS.cobble));

  // Rising masonry core
  const wallH = 0.1 + p * 0.52;
  addBox(g, 0.48, wallH, 0.44, 0, 0.05 + wallH / 2, 0, matte(MATERIALS.sandstone));

  // Timber scaffolding rising around the core
  const scaffH = 0.28 + p * 0.58;
  const poleMat = matte(MATERIALS.wood);
  for (const px of [-0.3, 0.3]) {
    for (const pz of [-0.28, 0.28]) {
      addBox(g, 0.028, scaffH, 0.028, px, 0.05 + scaffH / 2, pz, poleMat);
    }
  }
  addBox(g, 0.64, 0.022, 0.06, 0, 0.05 + scaffH * 0.65, 0.28, matte(MATERIALS.woodLight));
  addBox(g, 0.64, 0.022, 0.06, 0, 0.05 + scaffH * 0.65, -0.28, matte(MATERIALS.woodLight));

  // Warm work lantern beacon on top of crane mast
  const craneH = scaffH + 0.22;
  addBox(g, 0.032, craneH, 0.032, 0.32, 0.05 + craneH / 2, -0.3, matte(MATERIALS.ochre));

  const jib = new THREE.Group();
  jib.position.set(0.32, 0.05 + craneH, -0.3);
  jib.userData.animType = "crane";
  addBox(g, 0.46, 0.03, 0.03, -0.18, 0, 0, matte(MATERIALS.ochre));
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeLanternMat());
  beacon.position.set(-0.38, -0.04, 0);
  beacon.userData.animType = "beacon";
  jib.add(beacon);
  g.add(jib);

  enableShadows(g);
  return g;
}

/**
 * Applies current lighting mood to all window and lantern materials in a subtree.
 */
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
