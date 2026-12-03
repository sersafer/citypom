import * as THREE from "three";
import { EUROPEAN_PALETTE } from "./palette";
import { EuropeanTextureSet, FacadeTexturePair } from "./textures";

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
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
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
  addBox(parent, 0.88, 0.032, 0.88, 0, 0.016, 0, slabMat);
  addBox(parent, 0.9, 0.018, 0.9, 0, 0.009, 0, texMat(tex.stone, 0.88));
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

// ─── Organic Non-Grid Road & Waterway Primitives ──────────────────────────────

/**
 * Builds a smooth curved road, cobblestone lane, or winding river ribbon along control points!
 * Automatically adds subtle raised stone curbs on both sides when `curbMat` is passed.
 */
export function addCurvedRibbon(
  parent: THREE.Object3D,
  pts2D: Array<[number, number]>,
  width: number,
  mat: THREE.Material,
  y = 0.036,
  curbMat?: THREE.Material,
  segments = 24
): THREE.CatmullRomCurve3 {
  const curve = new THREE.CatmullRomCurve3(
    pts2D.map(([x, z]) => new THREE.Vector3(x, y, z))
  );
  const pts = curve.getPoints(segments);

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
      uvs.push(0, v * 3, 1, v * 3);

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
    buildStrip(width + 0.036, y - 0.002, curbMat);
  }
  buildStrip(width, y, mat);
  return curve;
}

/**
 * Adds a crisp 45° diagonal boulevard cutting cleanly across the block!
 */
export function addDiagonalRoad(
  parent: THREE.Object3D,
  width: number,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  y = 0.036
): THREE.CatmullRomCurve3 {
  // Diagonal from (-0.44, 0.44) to (0.44, -0.44) trimmed inside the 0.88 block
  return addCurvedRibbon(
    parent,
    [
      [-0.43, 0.43],
      [-0.14, 0.14],
      [0.14, -0.14],
      [0.43, -0.43],
    ],
    width,
    roadMat,
    y,
    curbMat,
    12
  );
}

/**
 * Adds a circular European stone/asphalt roundabout rotary with 4 cardinal approach spokes!
 */
export function addRoundabout(
  parent: THREE.Object3D,
  innerR: number,
  outerR: number,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  y = 0.037
): void {
  const curbRing = new THREE.Mesh(
    new THREE.RingGeometry(innerR - 0.015, outerR + 0.016, 28),
    curbMat
  );
  curbRing.rotation.x = -Math.PI / 2;
  curbRing.position.y = y - 0.002;
  parent.add(curbRing);

  const ring = new THREE.Mesh(new THREE.RingGeometry(innerR, outerR, 28), roadMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = y;
  ring.receiveShadow = true;
  parent.add(ring);

  // 4 cardinal approach spokes connecting the rotary to outer avenues!
  const spokeW = outerR - innerR;
  addBox(parent, spokeW, 0.004, 0.9, 0, y - 0.001, 0, roadMat);
  addBox(parent, 0.9, 0.004, spokeW, 0, y - 0.001, 0, roadMat);
}

/**
 * Attaches animated micro-traffic (or a vintage European tram!) gliding along any curve or circle inside a block.
 * Animated automatically by IslandDiorama's RAF loop!
 */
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
      const headLight = new THREE.Mesh(
        new THREE.SphereGeometry(0.01, 6, 6),
        makeLanternMat()
      );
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
