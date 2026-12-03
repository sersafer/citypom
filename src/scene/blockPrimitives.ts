import * as THREE from "three";
import { Cardinal, ResolvedEdges } from "@/lib/topology";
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

// ─── Topologically Coherent Road, Waterway & Edge-Termination Primitives ──────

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
 * Topologically clean 45° diagonal boulevard that enters smoothly at S (0, 0.44)
 * and exits cleanly at E (0.44, 0) — joining orthogonal avenues with ZERO dead corners or overlap!
 */
export function addDiagonalTangentRoad(
  parent: THREE.Object3D,
  width: number,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  localEdges: ResolvedEdges,
  y = 0.037
): THREE.CatmullRomCurve3 {
  const sEnd = localEdges.S === "road-link" || localEdges.S === "bridge" ? 0.45 : 0.36;
  const eEnd = localEdges.E === "road-link" || localEdges.E === "bridge" ? 0.45 : 0.36;
  return addCurvedRibbon(
    parent,
    [
      [0, sEnd],
      [0.02, 0.24],
      [0.14, 0.14],
      [0.24, 0.02],
      [eEnd, 0],
    ],
    width,
    roadMat,
    y,
    curbMat,
    24
  );
}

/**
 * Context-aware European roundabout: ONLY emits approach spokes toward edges
 * that actually connect to a neighboring road or bridge — zero dangling asphalt stubs!
 */
export function addContextRoundabout(
  parent: THREE.Object3D,
  innerR: number,
  outerR: number,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  localEdges: ResolvedEdges,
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

  const spokeW = outerR - innerR;
  const spokeLen = 0.45 - innerR;
  const mid = innerR + spokeLen / 2;

  const isConn = (dir: Cardinal) =>
    localEdges[dir] === "road-link" || localEdges[dir] === "bridge";

  if (isConn("N")) {
    addBox(parent, spokeW + 0.03, 0.003, spokeLen, 0, y - 0.002, -mid, curbMat);
    addBox(parent, spokeW, 0.004, spokeLen, 0, y - 0.001, -mid, roadMat);
  }
  if (isConn("S")) {
    addBox(parent, spokeW + 0.03, 0.003, spokeLen, 0, y - 0.002, mid, curbMat);
    addBox(parent, spokeW, 0.004, spokeLen, 0, y - 0.001, mid, roadMat);
  }
  if (isConn("E")) {
    addBox(parent, spokeLen, 0.003, spokeW + 0.03, mid, y - 0.002, 0, curbMat);
    addBox(parent, spokeLen, 0.004, spokeW, mid, y - 0.001, 0, roadMat);
  }
  if (isConn("W")) {
    addBox(parent, spokeLen, 0.003, spokeW + 0.03, -mid, y - 0.002, 0, curbMat);
    addBox(parent, spokeLen, 0.004, spokeW, -mid, y - 0.001, 0, roadMat);
  }
}

/**
 * Renders physically coherent architectural terminations on every active block edge:
 *  - "culdesac": paved turnaround plaza + stone bollards (no cut-off asphalt!)
 *  - "water-cap": rounded stone springhead / lock basin (no water running into walls/roads!)
 *  - "waterfall": stone spillway over the island cliff edge + animated turquoise cascade!
 */
export function addEdgeTerminations(
  parent: THREE.Object3D,
  tex: EuropeanTextureSet,
  localEdges: ResolvedEdges,
  skipCuldesac = false
): void {
  const stoneMat = texMat(tex.stone, 0.88);
  const plazaMat = texMat(tex.plaza, 0.9);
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
    { dir: "N", x: 0, z: -0.4, rotY: Math.PI },
    { dir: "S", x: 0, z: 0.4, rotY: 0 },
    { dir: "E", x: 0.4, z: 0, rotY: Math.PI / 2 },
    { dir: "W", x: -0.4, z: 0, rotY: -Math.PI / 2 },
  ];

  for (const { dir, x, z, rotY } of dirs) {
    const res = localEdges[dir];

    if (res === "culdesac" && !skipCuldesac) {
      // Crisp stone turnaround / overlook pad with twin stone bollards
      const cap = new THREE.Group();
      cap.position.set(x, 0.039, z);
      cap.rotation.y = rotY;
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.008, 12), plazaMat);
      cap.add(disk);
      for (const bx of [-0.045, 0, 0.045]) {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.03, 6), stoneMat);
        bollard.position.set(bx, 0.018, 0.055);
        cap.add(bollard);
      }
      parent.add(cap);
    } else if (res === "water-cap") {
      // Rounded limestone springhead / canal lock bulkhead
      const basin = new THREE.Group();
      basin.position.set(x, 0.036, z);
      basin.rotation.y = rotY;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.042), stoneMat);
      wall.position.set(0, 0.006, 0.035);
      basin.add(wall);
      const capPool = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.014, 12), waterMat);
      capPool.position.set(0, 0.002, -0.02);
      basin.add(capPool);
      parent.add(basin);
    } else if (res === "waterfall") {
      // Sculpted limestone spillway + tapered misty cascade dissolving under the floating rim
      const wf = new THREE.Group();
      wf.position.set(x * 1.12, 0.03, z * 1.12);
      wf.rotation.y = rotY;

      // Stone flume walls & projecting aqueduct spout lip over the parapet
      addBox(wf, 0.032, 0.044, 0.38, -0.095, 0.002, 0.17, stoneMat);
      addBox(wf, 0.032, 0.044, 0.38, 0.095, 0.002, 0.17, stoneMat);
      addBox(wf, 0.19, 0.022, 0.06, 0, -0.014, 0.35, stoneMat);
      addBox(wf, 0.16, 0.016, 0.38, 0, -0.003, 0.175, waterMat);

      // Tapered waterfall ribbon hugging the island rim and dissolving into mist
      const fallGeo = new THREE.CylinderGeometry(0.072, 0.032, 0.56, 6);
      const sheet = new THREE.Mesh(fallGeo, waterMat);
      sheet.scale.set(1.15, 1, 0.42);
      sheet.position.set(0, -0.29, 0.365);
      sheet.userData.noShadow = true;
      wf.add(sheet);

      // White foam crest right at the spill lip
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.022, 0.045), mistMat);
      crest.position.set(0, -0.012, 0.365);
      crest.userData.noShadow = true;
      wf.add(crest);

      // Animated falling mist puffs dissolving cleanly beneath the cliff
      for (let m = 0; m < 4; m++) {
        const drop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), mistMat);
        drop.position.set(((m % 3) - 1) * 0.045, -0.25, 0.385);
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
