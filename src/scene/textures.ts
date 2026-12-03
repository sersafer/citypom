import * as THREE from "three";
import { CityStyle } from "@/lib/types";
import { CITY_STYLE_PALETTES, CityStylePalette } from "./palette";

export interface FacadeTexturePair {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export interface ThemeTextureSet {
  palette: CityStylePalette;
  facadeLowA: FacadeTexturePair;
  facadeLowB: FacadeTexturePair;
  facadeMidA: FacadeTexturePair;
  facadeMidB: FacadeTexturePair;
  facadeTower: FacadeTexturePair;
  facadeBrick: FacadeTexturePair;
  roofPrimary: THREE.CanvasTexture;
  roofSecondary: THREE.CanvasTexture;
  roofCopper: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  plaza: THREE.CanvasTexture;
  avenue: THREE.CanvasTexture;
  meadow: THREE.CanvasTexture;
  cliff: THREE.CanvasTexture;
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
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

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

/**
 * Generates paired color + organic emissive window textures for 1:500 architectural facades.
 * ~65% of tiny windows light up organically in varied warm tones at Golden Hour & Night!
 */
function createFacadePair(
  wallHex: string,
  pal: CityStylePalette,
  floors: number,
  cols: number,
  style: "residential" | "courtyard" | "tower" | "atelier",
  seed: number
): FacadeTexturePair {
  const [colCanvas, ctx] = makeCanvas(256);
  const [emCanvas, emCtx] = makeCanvas(256);
  const rand = mulberry32(seed);

  // Base wall + dark emissive background
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 256);
  emCtx.fillStyle = "#000000";
  emCtx.fillRect(0, 0, 256, 256);

  // Subtle architectural plaster/concrete surface grain
  for (let i = 0; i < 900; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(25,20,15,0.05)";
    ctx.fillRect(x, y, 2, 2);
  }

  const floorH = 256 / floors;
  const colW = 256 / cols;

  // Ground-floor stone plinth & subtle eaves AO
  if (style !== "tower") {
    ctx.fillStyle = "rgba(35, 30, 25, 0.14)";
    ctx.fillRect(0, 256 - floorH * 0.95, 256, floorH * 0.95);
  }

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;

    // Fine stone cornice / floor slab line
    ctx.fillStyle =
      style === "tower" ? "rgba(255,255,255,0.16)" : "rgba(40,32,24,0.12)";
    ctx.fillRect(0, fy, 256, style === "tower" ? 2 : 1.5);

    for (let c = 0; c < cols; c++) {
      const fx = c * colW;
      const padX = style === "tower" ? colW * 0.14 : colW * 0.24;
      const padY = style === "tower" ? floorH * 0.2 : floorH * 0.22;
      const ww = colW - padX * 2;
      const wh = floorH - padY * 2;

      const isGround = f === floors - 1;
      // Leave small ground doorway variation
      if (isGround && style === "residential" && c === Math.floor(cols / 2)) {
        ctx.fillStyle = "rgba(45, 34, 24, 0.65)";
        ctx.fillRect(fx + padX, fy + padY * 0.6, ww, floorH - padY * 0.6);
        continue;
      }

      // Window recess & pane
      ctx.fillStyle = pal.windowGlass;
      ctx.fillRect(fx + padX, fy + padY, ww, wh);

      // Crisp pale sill below each window
      if (style !== "tower") {
        ctx.fillStyle = "rgba(255, 252, 244, 0.42)";
        ctx.fillRect(fx + padX - 1, fy + padY + wh, ww + 2, 2);
      }

      // Organic ~64% window illumination in emissive map!
      const litChance = style === "tower" ? 0.58 : 0.66;
      if (rand() < litChance) {
        const bright = 0.45 + rand() * 0.55;
        emCtx.fillStyle = rand() > 0.4 ? pal.windowGlowWarm : pal.windowGlowSoft;
        emCtx.globalAlpha = bright;
        emCtx.fillRect(fx + padX + 0.5, fy + padY + 0.5, Math.max(1, ww - 1), Math.max(1, wh - 1));
        emCtx.globalAlpha = 1;
      }
    }
  }

  // Soft vertical AO near top roof overhang and base
  const topAO = ctx.createLinearGradient(0, 0, 0, 26);
  topAO.addColorStop(0, "rgba(28,22,18,0.22)");
  topAO.addColorStop(1, "rgba(28,22,18,0)");
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, 256, 26);

  const botAO = ctx.createLinearGradient(0, 224, 0, 256);
  botAO.addColorStop(0, "rgba(28,22,18,0)");
  botAO.addColorStop(1, "rgba(28,22,18,0.24)");
  ctx.fillStyle = botAO;
  ctx.fillRect(0, 224, 256, 32);

  return {
    map: toTexture(colCanvas, 1, 1, true),
    emissiveMap: toTexture(emCanvas, 1, 1, true),
  };
}

/** Fine 1:500 roof texture (scalloped shingles for EUR, standing-seam ribs for NRD, subtle grain for MAQ) */
function createRoofTexture(baseHex: string, style: CityStyle, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (style === "nordic") {
    // Crisp architectural standing-seam metal ribs
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x, 0, 2, 256);
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(x + 2, 0, 1, 256);
    }
  } else {
    // Fine 1:500 tile courses
    const rows = 14;
    const cols = 14;
    const rh = 256 / rows;
    const cw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const delta = rand();
        ctx.fillStyle =
          delta > 0.65
            ? "rgba(255,248,235,0.09)"
            : delta < 0.35
            ? "rgba(25,15,10,0.12)"
            : "rgba(0,0,0,0)";
        ctx.fillRect(c * cw, r * rh, cw, rh);
      }
      ctx.fillStyle = "rgba(22, 14, 10, 0.22)";
      ctx.fillRect(0, (r + 1) * rh - 1.5, 256, 1.5);
    }
  }

  return toTexture(canvas, 2, 2, true);
}

function createStoneTexture(baseHex: string, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 12;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = r % 2 === 0 ? 0 : -16;
    while (x < 256) {
      const w = 28 + Math.floor(rand() * 24);
      ctx.fillStyle =
        rand() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(35,28,22,0.08)";
      ctx.fillRect(x + 1, r * rh + 1, w - 2, rh - 2);
      x += w;
    }
    ctx.fillStyle = "rgba(35, 28, 22, 0.14)";
    ctx.fillRect(0, r * rh, 256, 1);
  }
  return toTexture(canvas, 2, 2, true);
}

function createPlazaTexture(pal: CityStylePalette, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);
  ctx.fillStyle = pal.plazaGrout;
  ctx.fillRect(0, 0, 256, 256);

  const step = 16;
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * (step / 2);
    for (let c = -1; c <= 16; c++) {
      ctx.fillStyle = pal.plazaLight;
      ctx.globalAlpha = 0.82 + rand() * 0.18;
      ctx.fillRect(c * step + off + 1, r * step + 1, step - 2, step - 2);
    }
  }
  ctx.globalAlpha = 1;
  return toTexture(canvas, 2, 2, true);
}

function createAvenueTexture(pal: CityStylePalette, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const rand = mulberry32(seed);
  ctx.fillStyle = pal.avenueBase;
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)";
    ctx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  // Subtle pale centerline dashes
  ctx.fillStyle = "rgba(245, 240, 228, 0.28)";
  for (let y = 8; y < 128; y += 24) {
    ctx.fillRect(62, y, 4, 12);
  }
  return toTexture(canvas, 1, 1, true);
}

function createMeadowTexture(pal: CityStylePalette, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  const rand = mulberry32(seed);
  ctx.fillStyle = pal.meadowBase;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 70; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 24 + rand() * 64;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.45 ? `${pal.meadowWarm}44` : `${pal.meadowShade}40`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,245,0.07)" : "rgba(25,35,20,0.08)";
    ctx.fillRect(rand() * 512, rand() * 512, 2, 3);
  }
  return toTexture(canvas, 2, 2, true);
}

function createCliffTexture(pal: CityStylePalette, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);
  const h = 256 / 4;
  pal.cliffBands.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, idx * h, 256, h + 1);
  });
  for (let i = 0; i < 140; i++) {
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,245,230,0.08)" : "rgba(20,14,10,0.12)";
    ctx.fillRect(0, y, 256, 1 + rand() * 2.5);
  }
  return toTexture(canvas, 2, 1, true);
}

function createContactAOTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  ctx.clearRect(0, 0, 128, 128);
  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 60);
  grad.addColorStop(0, "rgba(18, 15, 12, 0.42)");
  grad.addColorStop(0.55, "rgba(18, 15, 12, 0.18)");
  grad.addColorStop(1, "rgba(18, 15, 12, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return toTexture(canvas, 1, 1, false);
}

const themeCache = new Map<CityStyle, ThemeTextureSet>();

export function getThemeTextures(style: CityStyle): ThemeTextureSet {
  const cached = themeCache.get(style);
  if (cached) return cached;

  const pal = CITY_STYLE_PALETTES[style];
  const seedBase = style === "european" ? 100 : style === "editorial" ? 200 : 300;

  const set: ThemeTextureSet = {
    palette: pal,
    facadeLowA: createFacadePair(pal.wallPrimary, pal, 3, 4, "residential", seedBase + 1),
    facadeLowB: createFacadePair(pal.wallAccentA, pal, 3, 4, "residential", seedBase + 2),
    facadeMidA: createFacadePair(pal.wallSecondary, pal, 5, 6, "courtyard", seedBase + 3),
    facadeMidB: createFacadePair(pal.wallAccentB, pal, 5, 6, "courtyard", seedBase + 4),
    facadeTower: createFacadePair(pal.glassTower, pal, 12, 6, "tower", seedBase + 5),
    facadeBrick: createFacadePair(pal.brick, pal, 3, 5, "atelier", seedBase + 6),
    roofPrimary: createRoofTexture(pal.roofPrimary, style, seedBase + 10),
    roofSecondary: createRoofTexture(pal.roofSecondary, style, seedBase + 11),
    roofCopper: createRoofTexture(pal.roofCopper, style, seedBase + 12),
    stone: createStoneTexture(pal.stone, seedBase + 13),
    plaza: createPlazaTexture(pal, seedBase + 14),
    avenue: createAvenueTexture(pal, seedBase + 15),
    meadow: createMeadowTexture(pal, seedBase + 16),
    cliff: createCliffTexture(pal, seedBase + 17),
    contactAO: createContactAOTexture(),
  };

  themeCache.set(style, set);
  return set;
}
