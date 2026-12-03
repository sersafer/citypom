import * as THREE from "three";
import { Season } from "@/lib/types";
import { EUROPEAN_PALETTE, SEASON_PALETTES } from "./palette";

export interface FacadeTexturePair {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
}

export interface EuropeanTextureSet {
  facadeLowA: FacadeTexturePair;
  facadeLowB: FacadeTexturePair;
  facadeLowC: FacadeTexturePair;
  facadeMidA: FacadeTexturePair;
  facadeMidB: FacadeTexturePair;
  facadeTower: FacadeTexturePair;
  facadeBrick: FacadeTexturePair;
  roofTerracotta: THREE.CanvasTexture;
  roofSlate: THREE.CanvasTexture;
  roofCopper: THREE.CanvasTexture;
  stone: THREE.CanvasTexture;
  plaza: THREE.CanvasTexture;
  avenue: THREE.CanvasTexture;
  asphaltPlain: THREE.CanvasTexture;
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

function createFacadePair(
  wallHex: string,
  floors: number,
  cols: number,
  style: "residential" | "courtyard" | "tower" | "atelier",
  seed: number
): FacadeTexturePair {
  const [colCanvas, ctx] = makeCanvas(256);
  const [emCanvas, emCtx] = makeCanvas(256);
  const rand = mulberry32(seed);
  const pal = EUROPEAN_PALETTE;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 256);
  emCtx.fillStyle = "#000000";
  emCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(25,20,15,0.05)";
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  const floorH = 256 / floors;
  const colW = 256 / cols;

  if (style !== "tower") {
    ctx.fillStyle = "rgba(35, 30, 25, 0.14)";
    ctx.fillRect(0, 256 - floorH * 0.95, 256, floorH * 0.95);
  }

  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    ctx.fillStyle = style === "tower" ? "rgba(255,255,255,0.16)" : "rgba(40,32,24,0.12)";
    ctx.fillRect(0, fy, 256, style === "tower" ? 2 : 1.5);

    for (let c = 0; c < cols; c++) {
      const fx = c * colW;
      const padX = style === "tower" ? colW * 0.14 : colW * 0.24;
      const padY = style === "tower" ? floorH * 0.2 : floorH * 0.22;
      const ww = colW - padX * 2;
      const wh = floorH - padY * 2;

      const isGround = f === floors - 1;
      if (isGround && style === "residential" && c === Math.floor(cols / 2)) {
        ctx.fillStyle = "rgba(45, 34, 24, 0.65)";
        ctx.fillRect(fx + padX, fy + padY * 0.6, ww, floorH - padY * 0.6);
        continue;
      }

      ctx.fillStyle = pal.windowGlass;
      ctx.fillRect(fx + padX, fy + padY, ww, wh);

      if (style !== "tower") {
        ctx.fillStyle = "rgba(255, 252, 244, 0.42)";
        ctx.fillRect(fx + padX - 1, fy + padY + wh, ww + 2, 2);
      }

      const litChance = style === "tower" ? 0.58 : 0.66;
      if (rand() < litChance) {
        const bright = 0.48 + rand() * 0.52;
        emCtx.fillStyle = rand() > 0.4 ? pal.windowGlowWarm : pal.windowGlowSoft;
        emCtx.globalAlpha = bright;
        emCtx.fillRect(fx + padX + 0.5, fy + padY + 0.5, Math.max(1, ww - 1), Math.max(1, wh - 1));
        emCtx.globalAlpha = 1;
      }
    }
  }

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

function createRoofTexture(baseHex: string, seed: number, frosted = false): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 14;
  const cols = 14;
  const rh = 256 / rows;
  const cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const d = rand();
      ctx.fillStyle =
        d > 0.65 ? "rgba(255,248,235,0.09)" : d < 0.35 ? "rgba(25,15,10,0.12)" : "rgba(0,0,0,0)";
      ctx.fillRect(c * cw, r * rh, cw, rh);
    }
    ctx.fillStyle = "rgba(22, 14, 10, 0.22)";
    ctx.fillRect(0, (r + 1) * rh - 1.5, 256, 1.5);
  }
  if (frosted) {
    // Crisp alpine snow dusting across roof tiles in winter
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "rgba(242, 247, 252, 0.72)");
    grad.addColorStop(0.55, "rgba(236, 243, 250, 0.52)");
    grad.addColorStop(1, "rgba(232, 240, 248, 0.25)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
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
      ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(35,28,22,0.08)";
      ctx.fillRect(x + 1, r * rh + 1, w - 2, rh - 2);
      x += w;
    }
    ctx.fillStyle = "rgba(35, 28, 22, 0.14)";
    ctx.fillRect(0, r * rh, 256, 1);
  }
  return toTexture(canvas, 2, 2, true);
}

function createPlazaTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);
  ctx.fillStyle = EUROPEAN_PALETTE.plazaGrout;
  ctx.fillRect(0, 0, 256, 256);
  const step = 16;
  for (let r = 0; r < 16; r++) {
    const off = (r % 2) * (step / 2);
    for (let c = -1; c <= 16; c++) {
      ctx.fillStyle = EUROPEAN_PALETTE.plazaLight;
      ctx.globalAlpha = 0.82 + rand() * 0.18;
      ctx.fillRect(c * step + off + 1, r * step + 1, step - 2, step - 2);
    }
  }
  ctx.globalAlpha = 1;
  return toTexture(canvas, 2, 2, true);
}

function createAvenueTexture(seed: number, withDashes = true): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const rand = mulberry32(seed);
  ctx.fillStyle = EUROPEAN_PALETTE.avenueBase;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.065)";
    ctx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  if (withDashes) {
    ctx.fillStyle = "rgba(245, 240, 228, 0.24)";
    for (let y = 10; y < 128; y += 26) {
      ctx.fillRect(62, y, 3, 11);
    }
  }
  return toTexture(canvas, 1, 1, true);
}

function createMeadowTexture(seed: number, season: Season = "summer"): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  const rand = mulberry32(seed);
  const sp = SEASON_PALETTES[season];
  ctx.fillStyle = sp.meadowBase;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 24 + rand() * 64;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.45 ? `${sp.meadowWarm}50` : `${sp.meadowShade}44`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,245,0.075)" : "rgba(25,35,20,0.065)";
    ctx.fillRect(rand() * 512, rand() * 512, 2, 3);
  }
  // Subtle spring wildflowers or autumn fallen petals across the meadow
  if (season === "spring" || season === "autumn") {
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle =
        season === "spring"
          ? rand() > 0.5
            ? "rgba(255, 232, 238, 0.45)"
            : "rgba(255, 245, 196, 0.42)"
          : rand() > 0.5
          ? "rgba(214, 134, 62, 0.36)"
          : "rgba(184, 88, 52, 0.32)";
      ctx.fillRect(rand() * 512, rand() * 512, 3, 3);
    }
  }
  return toTexture(canvas, 2, 2, true);
}

function createCliffTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const rand = mulberry32(seed);
  const h = 256 / 4;
  EUROPEAN_PALETTE.cliffBands.forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, idx * h, 256, h + 1);
  });
  for (let i = 0; i < 140; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,245,230,0.08)" : "rgba(20,14,10,0.12)";
    ctx.fillRect(0, rand() * 256, 256, 1 + rand() * 2.5);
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

let sharedBase: Omit<
  EuropeanTextureSet,
  "meadow" | "roofTerracotta" | "roofSlate" | "roofCopper"
> | null = null;
const seasonalCache = new Map<Season, EuropeanTextureSet>();

export function getEuropeanTextures(season: Season = "summer"): EuropeanTextureSet {
  const hit = seasonalCache.get(season);
  if (hit) return hit;

  const pal = EUROPEAN_PALETTE;
  if (!sharedBase) {
    sharedBase = {
      facadeLowA: createFacadePair(pal.wallPrimary, 3, 4, "residential", 101),
      facadeLowB: createFacadePair(pal.wallAccentA, 3, 4, "residential", 102),
      facadeLowC: createFacadePair(pal.wallWarm, 3, 4, "residential", 103),
      facadeMidA: createFacadePair(pal.wallSecondary, 5, 6, "courtyard", 104),
      facadeMidB: createFacadePair(pal.wallAccentB, 5, 6, "courtyard", 105),
      facadeTower: createFacadePair(pal.glassTower, 12, 6, "tower", 106),
      facadeBrick: createFacadePair(pal.brick, 3, 5, "atelier", 107),
      stone: createStoneTexture(pal.stone, 113),
      plaza: createPlazaTexture(114),
      avenue: createAvenueTexture(115, true),
      asphaltPlain: createAvenueTexture(118, false),
      cliff: createCliffTexture(117),
      contactAO: createContactAOTexture(),
    };
  }

  const frost = SEASON_PALETTES[season].frostRoofs;
  const set: EuropeanTextureSet = {
    ...sharedBase,
    roofTerracotta: createRoofTexture(pal.roofPrimary, 110, frost),
    roofSlate: createRoofTexture(pal.roofSecondary, 111, frost),
    roofCopper: createRoofTexture(pal.roofCopper, 112, frost),
    meadow: createMeadowTexture(116, season),
  };
  seasonalCache.set(season, set);
  return set;
}
