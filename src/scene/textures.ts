import * as THREE from "three";

export interface ProceduralTextureSet {
  terracottaRoof: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  copperRoof: THREE.CanvasTexture;
  plasterCream: THREE.CanvasTexture;
  plasterWarm: THREE.CanvasTexture;
  plasterSage: THREE.CanvasTexture;
  plasterSlate: THREE.CanvasTexture;
  plasterOchre: THREE.CanvasTexture;
  ashlarStone: THREE.CanvasTexture;
  cobblestone: THREE.CanvasTexture;
  meadowGrass: THREE.CanvasTexture;
  cliffRock: THREE.CanvasTexture;
  woodPlanks: THREE.CanvasTexture;
  contactAO: THREE.CanvasTexture;
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Seeded pseudo-random so textures look identical and crisp every reload */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hand-crafted scalloped terracotta/slate roof shingles */
function createShingleTexture(
  baseHex: string,
  darkHex: string,
  lightHex: string,
  seed: number
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 8;
  const rh = 256 / rows;
  const cw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;

      // Subtle per-tile tonal variation
      const v = rand();
      ctx.fillStyle = v > 0.68 ? lightHex : v < 0.3 ? darkHex : baseHex;
      ctx.beginPath();
      ctx.rect(x + 1, y + 1, cw - 2, rh - 4);
      ctx.fill();

      // Curved shingle lower lip
      ctx.beginPath();
      ctx.arc(x + cw / 2, y + rh - 4, cw * 0.44, 0, Math.PI);
      ctx.fill();

      // Under-shingle shadow ridge
      ctx.strokeStyle = "rgba(28, 16, 10, 0.28)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x + cw / 2, y + rh - 3, cw * 0.45, 0.12, Math.PI - 0.12);
      ctx.stroke();

      // Subtle sunlit highlight near top edge
      ctx.strokeStyle = "rgba(255, 248, 232, 0.15)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 3, y + 3);
      ctx.lineTo(x + cw - 3, y + 3);
      ctx.stroke();
    }
  }

  return toTexture(canvas, 2, 2);
}

/** Tactile lime plaster / stucco with baked vertical ambient occlusion gradient */
function createPlasterTexture(baseHex: string, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stucco grain flecks
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1 + rand() * 2.4;
    ctx.fillStyle =
      rand() > 0.5 ? "rgba(255,250,240,0.08)" : "rgba(55,40,28,0.06)";
    ctx.fillRect(x, y, s, s);
  }

  // Subtle baked AO near roof eaves (top) and foundation plinth (bottom)
  const topAO = ctx.createLinearGradient(0, 0, 0, 42);
  topAO.addColorStop(0, "rgba(38, 28, 20, 0.18)");
  topAO.addColorStop(1, "rgba(38, 28, 20, 0)");
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, 256, 42);

  const botAO = ctx.createLinearGradient(0, 210, 0, 256);
  botAO.addColorStop(0, "rgba(38, 28, 20, 0)");
  botAO.addColorStop(1, "rgba(38, 28, 20, 0.2)");
  ctx.fillStyle = botAO;
  ctx.fillRect(0, 210, 256, 46);

  return toTexture(canvas, 1, 1);
}

/** Dressed limestone / ashlar cut stone masonry */
function createAshlarStoneTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);

  ctx.fillStyle = "#cfc3b0"; // mortar
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rh = 256 / rows;
  const tones = ["#e7dfd1", "#ded4c3", "#d8ccb8", "#ece5d8", "#d2c5b0"];

  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -24;
    while (x < 256) {
      const w = 44 + Math.floor(rand() * 34);
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)];
      ctx.fillRect(x + 2, r * rh + 2, w - 3, rh - 3);

      // Subtle bevel highlight
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(x + 2, r * rh + 2, w - 3, 2);
      x += w;
    }
  }

  return toTexture(canvas, 1.5, 1.5);
}

/** Interlocking warm cobblestone plaza & road texture */
function createCobbleTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);

  ctx.fillStyle = "#9d9180"; // recessed sandy grout
  ctx.fillRect(0, 0, 256, 256);

  const rows = 10;
  const cols = 10;
  const rh = 256 / rows;
  const cw = 256 / cols;
  const stones = ["#d8cec0", "#cfc3b2", "#c6b9a6", "#e0d7ca", "#bfb29f"];

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw * 0.48);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift + 2;
      const y = r * rh + 2;
      const w = cw - 4;
      const h = rh - 4;
      ctx.fillStyle = stones[Math.floor(rand() * stones.length)];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 4);
      ctx.fill();
    }
  }

  return toTexture(canvas, 1.4, 1.4);
}

/** Painterly sunlit meadow grass with subtle clover & soil warmth */
function createMeadowTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  const rand = mulberry32(seed);

  ctx.fillStyle = "#7ea466";
  ctx.fillRect(0, 0, 512, 512);

  // Soft painterly sunlight & moss patches
  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 24 + rand() * 58;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const warm = rand() > 0.45;
    grad.addColorStop(0, warm ? "rgba(154, 188, 108, 0.28)" : "rgba(88, 128, 76, 0.24)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine grass blade stipples
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    ctx.fillStyle =
      rand() > 0.5 ? "rgba(182, 212, 132, 0.22)" : "rgba(62, 98, 56, 0.18)";
    ctx.fillRect(x, y, 2, 4);
  }

  return toTexture(canvas, 2, 2);
}

/** Stratified geological terracotta & sandstone cliff rock */
function createCliffTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);

  const bands = [
    { y: 0, h: 36, c: "#6b503b" },
    { y: 36, h: 52, c: "#b47858" },
    { y: 88, h: 40, c: "#c6946e" },
    { y: 128, h: 58, c: "#9c6248" },
    { y: 186, h: 70, c: "#784d3b" },
  ];
  for (const b of bands) {
    ctx.fillStyle = b.c;
    ctx.fillRect(0, b.y, 256, b.h);
  }

  // Horizontal sedimentary seams
  for (let i = 0; i < 160; i++) {
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,232,205,0.1)" : "rgba(38,20,12,0.14)";
    ctx.fillRect(0, y, 256, 1 + rand() * 3);
  }

  return toTexture(canvas, 2, 1);
}

/** Warm weathered timber planks */
function createWoodTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const rand = mulberry32(seed);
  ctx.fillStyle = "#8d6342";
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,230,200,0.08)" : "rgba(30,18,8,0.12)";
    ctx.fillRect(0, y, 128, 15);
    ctx.fillStyle = "rgba(30,18,8,0.28)";
    ctx.fillRect(0, y + 15, 128, 1);
  }
  return toTexture(canvas, 1, 1);
}

/** Soft contact ambient occlusion decal to ground buildings physically on terrain */
function createContactAOTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 16, 64, 64, 60);
  grad.addColorStop(0, "rgba(22, 18, 14, 0.42)");
  grad.addColorStop(0.55, "rgba(22, 18, 14, 0.2)");
  grad.addColorStop(1, "rgba(22, 18, 14, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(canvas, 1, 1, false);
}

let cachedTextures: ProceduralTextureSet | null = null;

export function getProceduralTextures(): ProceduralTextureSet {
  if (cachedTextures) return cachedTextures;

  cachedTextures = {
    terracottaRoof: createShingleTexture("#c56647", "#9f4b32", "#d87d5c", 101),
    slateRoof: createShingleTexture("#4d6272", "#394b59", "#60788a", 202),
    copperRoof: createShingleTexture("#589687", "#3f7367", "#70b0a0", 303),
    plasterCream: createPlasterTexture("#f3eadc", 401),
    plasterWarm: createPlasterTexture("#ebd6bc", 402),
    plasterSage: createPlasterTexture("#9eb398", 403),
    plasterSlate: createPlasterTexture("#668599", 404),
    plasterOchre: createPlasterTexture("#dda24b", 405),
    ashlarStone: createAshlarStoneTexture(505),
    cobblestone: createCobbleTexture(606),
    meadowGrass: createMeadowTexture(707),
    cliffRock: createCliffTexture(808),
    woodPlanks: createWoodTexture(909),
    contactAO: createContactAOTexture(),
  };

  return cachedTextures;
}
