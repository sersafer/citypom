import { Season, TimeOfDay } from "@/lib/types";

/**
 * Unified European 1:500 Architectural Palette
 * Limestone, aged terracotta, weathered slate, patinated copper, warm stucco & olive/pine flora.
 */
export const EUROPEAN_PALETTE = {
  wallPrimary: "#ebe2d2",
  wallSecondary: "#dfd2bd",
  wallAccentA: "#cca372",
  wallAccentB: "#96a492",
  wallWarm: "#d9b89c",
  stone: "#d8cfc0",
  brick: "#9e6250",
  roofPrimary: "#a85c45",
  roofSecondary: "#4b5a66",
  roofCopper: "#5d8e82",
  glassTower: "#5a7485",
  meadowBase: "#7a9768",
  meadowWarm: "#92ad74",
  meadowShade: "#5f7d54",
  plazaLight: "#d8d0c3",
  plazaGrout: "#a89f90",
  avenueBase: "#57544f",
  cliffBands: ["#755e4c", "#a6795f", "#8e644e", "#6d4e3f"] as const,

  treeDark: 0x45664b,
  treeMid: 0x597b58,
  treeLight: 0x709168,
  blossom: 0xdcaeb2,
  vine: 0x6f8c54,
  water: 0x5c9dae,
  waterFoam: 0xcfe8ee,
  wood: 0x826046,
  iron: 0x3b4046,
  brass: 0xc9a55b,
  tramRed: 0xb84632,
  tramCream: 0xf0e6d2,
  crane: 0xcf8b38,

  windowGlass: "#4a5966",
  windowGlowWarm: "#ffd78a",
  windowGlowSoft: "#ffebb8",
  lanternGlow: 0xffe09c,
} as const;

export interface SeasonPalette {
  meadowBase: string;
  meadowWarm: string;
  meadowShade: string;
  treeDark: number;
  treeMid: number;
  treeLight: number;
  blossom: number;
  vine: number;
  frostRoofs: boolean;
}

export const SEASON_PALETTES: Record<Season, SeasonPalette> = {
  spring: {
    meadowBase: "#82a467",
    meadowWarm: "#a1c27a",
    meadowShade: "#638654",
    treeDark: 0x4b704e,
    treeMid: 0x678f5f,
    treeLight: 0x84ad70,
    blossom: 0xeeb3be,
    vine: 0x7da158,
    frostRoofs: false,
  },
  summer: {
    meadowBase: EUROPEAN_PALETTE.meadowBase,
    meadowWarm: EUROPEAN_PALETTE.meadowWarm,
    meadowShade: EUROPEAN_PALETTE.meadowShade,
    treeDark: EUROPEAN_PALETTE.treeDark,
    treeMid: EUROPEAN_PALETTE.treeMid,
    treeLight: EUROPEAN_PALETTE.treeLight,
    blossom: EUROPEAN_PALETTE.blossom,
    vine: EUROPEAN_PALETTE.vine,
    frostRoofs: false,
  },
  autumn: {
    meadowBase: "#9e8e59",
    meadowWarm: "#baa366",
    meadowShade: "#7c6e44",
    treeDark: 0x6e5938,
    treeMid: 0xc2773a,
    treeLight: 0xd9a148,
    blossom: 0xc95a38,
    vine: 0xa87c3a,
    frostRoofs: false,
  },
  winter: {
    meadowBase: "#d7e0e7",
    meadowWarm: "#eef3f7",
    meadowShade: "#b6c4cf",
    treeDark: 0x3b5854,
    treeMid: 0x688380,
    treeLight: 0xcad7e0,
    blossom: 0xe6eef4,
    vine: 0x6f827c,
    frostRoofs: true,
  },
};

export function mapFoliageColorForSeason(color: number, season: Season): number {
  if (season === "summer") return color;
  const sp = SEASON_PALETTES[season];
  if (color === EUROPEAN_PALETTE.treeDark) return sp.treeDark;
  if (color === EUROPEAN_PALETTE.treeMid) return sp.treeMid;
  if (color === EUROPEAN_PALETTE.treeLight) return sp.treeLight;
  if (color === EUROPEAN_PALETTE.blossom) return sp.blossom;
  if (color === EUROPEAN_PALETTE.vine) return sp.vine;
  return color;
}

export interface LightingMood {
  skyTop: string;
  skyBottom: string;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  windowEmissiveIntensity: number;
  lanternEmissiveIntensity: number;
  cloudColor: number;
  cloudOpacity: number;
  showStars: boolean;
}

export const LIGHTING_MOODS: Record<TimeOfDay, LightingMood> = {
  morning: {
    skyTop: "#d4e4ee",
    skyBottom: "#f5efe5",
    fogColor: 0xedf1f0,
    sunColor: 0xfff8eb,
    sunIntensity: 2.35,
    sunPos: [11, 16, 9],
    hemiSky: 0xdceeff,
    hemiGround: 0xc9bca8,
    hemiIntensity: 1.05,
    fillColor: 0xc2daf2,
    fillIntensity: 0.48,
    windowEmissiveIntensity: 0.04,
    lanternEmissiveIntensity: 0.2,
    cloudColor: 0xffffff,
    cloudOpacity: 0.85,
    showStars: false,
  },
  golden: {
    skyTop: "#d6a187",
    skyBottom: "#f5e3cc",
    fogColor: 0xf0d8c0,
    sunColor: 0xffcb8a,
    sunIntensity: 2.55,
    sunPos: [14, 9, 7],
    hemiSky: 0xffdbb8,
    hemiGround: 0x8f7260,
    hemiIntensity: 0.96,
    fillColor: 0xa4b8db,
    fillIntensity: 0.52,
    windowEmissiveIntensity: 0.72,
    lanternEmissiveIntensity: 1.15,
    cloudColor: 0xfff2e3,
    cloudOpacity: 0.8,
    showStars: false,
  },
  night: {
    skyTop: "#11192b",
    skyBottom: "#223252",
    fogColor: 0x1b2740,
    sunColor: 0xa6c4f2,
    sunIntensity: 1.4,
    sunPos: [-9, 13, 8],
    hemiSky: 0x5c78ad,
    hemiGround: 0x242a3d,
    hemiIntensity: 1.05,
    fillColor: 0xffc47d,
    fillIntensity: 0.5,
    windowEmissiveIntensity: 1.95,
    lanternEmissiveIntensity: 2.45,
    cloudColor: 0x42557a,
    cloudOpacity: 0.5,
    showStars: true,
  },
};
