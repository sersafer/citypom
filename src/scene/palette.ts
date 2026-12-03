import { TimeOfDay } from "@/lib/types";

export const MATERIALS = {
  // Architectural clay & plaster (Monument Valley / Townscaper palette)
  plasterCream: 0xf4ece1,
  plasterWarm: 0xeedcc8,
  sandstone: 0xdcc5a1,
  limestone: 0xe6dfd3,
  terracotta: 0xc96c4e,
  terracottaDark: 0xa45139,
  ochre: 0xdca048,
  sageWall: 0x9ab098,
  slateBlue: 0x628296,
  slateRoof: 0x455866,
  copper: 0x5c9b8d,
  copperDark: 0x3f7065,
  wood: 0x8b6244,
  woodLight: 0xb68a63,
  iron: 0x3b4248,
  brass: 0xd6b05c,

  // Nature
  grassTop: 0x8db379,
  grassAlt: 0x83aa70,
  grassEdge: 0x729960,
  pineDark: 0x487556,
  pineMid: 0x5b8b63,
  pineLight: 0x73a273,
  blossom: 0xefb4b8,
  water: 0x68b9c9,
  waterFoam: 0xc8f0f6,

  // Island earth strata
  soilRim: 0x8b6b52,
  cliffWarm: 0xb97e5e,
  cliffDeep: 0x8f5d47,
  cliffStone: 0x9b8a7d,

  // Roads & Paving
  cobble: 0xd9cfc0,
  cobbleBorder: 0xc2b6a4,
  ruinStone: 0x9e958a,

  // Glowing elements
  windowDay: 0x6d8999,
  windowGlow: 0xffd57e,
  lanternGlow: 0xffe49e,
  glassTint: 0xa8d5dc,
} as const;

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
    skyTop: "#cfe3ef",
    skyBottom: "#f8f1e5",
    fogColor: 0xedf2f2,
    sunColor: 0xfff6e5,
    sunIntensity: 2.35,
    sunPos: [10, 15, 9],
    hemiSky: 0xdbeeff,
    hemiGround: 0xc9b79c,
    hemiIntensity: 1.05,
    fillColor: 0xbcd8f5,
    fillIntensity: 0.45,
    windowEmissiveIntensity: 0.08,
    lanternEmissiveIntensity: 0.25,
    cloudColor: 0xffffff,
    cloudOpacity: 0.88,
    showStars: false,
  },
  golden: {
    skyTop: "#d99d82",
    skyBottom: "#f7e2c6",
    fogColor: 0xf1d6bc,
    sunColor: 0xffc680,
    sunIntensity: 2.65,
    sunPos: [13, 8.5, 7],
    hemiSky: 0xffd7b0,
    hemiGround: 0x8e6b58,
    hemiIntensity: 0.95,
    fillColor: 0x9eb2d9,
    fillIntensity: 0.5,
    windowEmissiveIntensity: 0.85,
    lanternEmissiveIntensity: 1.25,
    cloudColor: 0xfff0df,
    cloudOpacity: 0.84,
    showStars: false,
  },
  night: {
    skyTop: "#111a2e",
    skyBottom: "#233558",
    fogColor: 0x1b2740,
    sunColor: 0xaac7f5,
    sunIntensity: 1.45,
    sunPos: [-9, 13, 8],
    hemiSky: 0x5c79b2,
    hemiGround: 0x262c42,
    hemiIntensity: 1.05,
    fillColor: 0xffc682,
    fillIntensity: 0.55,
    windowEmissiveIntensity: 2.25,
    lanternEmissiveIntensity: 2.6,
    cloudColor: 0x455a82,
    cloudOpacity: 0.52,
    showStars: true,
  },
};
