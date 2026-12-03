import { CityStyle, TimeOfDay } from "@/lib/types";

export interface CityStylePalette {
  id: CityStyle;
  code: string;
  label: string;
  subtitle: string;
  // Hex strings for procedural canvas generation
  wallPrimary: string;
  wallSecondary: string;
  wallAccentA: string;
  wallAccentB: string;
  stone: string;
  brick: string;
  roofPrimary: string;
  roofSecondary: string;
  roofCopper: string;
  glassTower: string;
  meadowBase: string;
  meadowWarm: string;
  meadowShade: string;
  plazaLight: string;
  plazaGrout: string;
  avenueBase: string;
  cliffBands: [string, string, string, string];
  // Numeric hex colors for 3D Three.js materials
  treeDark: number;
  treeMid: number;
  treeLight: number;
  blossom: number;
  water: number;
  waterFoam: number;
  wood: number;
  iron: number;
  brass: number;
  crane: number;
  windowGlass: string;
  windowGlowWarm: string;
  windowGlowSoft: string;
  lanternGlow: number;
}

export const CITY_STYLE_PALETTES: Record<CityStyle, CityStylePalette> = {
  european: {
    id: "european",
    code: "EUR",
    label: "European 1:500",
    subtitle: "Limestone, aged terracotta & slate",
    wallPrimary: "#ebe2d2",
    wallSecondary: "#dfd2bd",
    wallAccentA: "#c9a374",
    wallAccentB: "#98a694",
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
    avenueBase: "#5e5b56",
    cliffBands: ["#755e4c", "#a6795f", "#8e644e", "#6d4e3f"],
    treeDark: 0x45664b,
    treeMid: 0x597b58,
    treeLight: 0x709168,
    blossom: 0xdcaeb2,
    water: 0x5c9dae,
    waterFoam: 0xcfe8ee,
    wood: 0x826046,
    iron: 0x3b4046,
    brass: 0xc9a55b,
    crane: 0xcf8b38,
    windowGlass: "#4d5d6b",
    windowGlowWarm: "#ffd78a",
    windowGlowSoft: "#ffebb8",
    lanternGlow: 0xffe09c,
  },

  editorial: {
    id: "editorial",
    code: "MAQ",
    label: "Studio Maquette",
    subtitle: "Basswood, ivory gypsum & moss",
    wallPrimary: "#efeae0",
    wallSecondary: "#e2d9c8",
    wallAccentA: "#d3bea0",
    wallAccentB: "#c8c2b6",
    stone: "#ddd7cc",
    brick: "#bda88e",
    roofPrimary: "#c5ad8c",
    roofSecondary: "#9e9484",
    roofCopper: "#8fa698",
    glassTower: "#8e9ca3",
    meadowBase: "#9ba68d",
    meadowWarm: "#aeb89d",
    meadowShade: "#818d76",
    plazaLight: "#e3ddd1",
    plazaGrout: "#c2bab0",
    avenueBase: "#a8a298",
    cliffBands: ["#b3a089", "#cbb89f", "#b69f84", "#99856e"],
    treeDark: 0x6c7c66,
    treeMid: 0x809178,
    treeLight: 0x97a68d,
    blossom: 0xe6d7cd,
    water: 0x8aa8b0,
    waterFoam: 0xe2ecee,
    wood: 0xb39674,
    iron: 0x57544f,
    brass: 0xc4aa78,
    crane: 0xc47d4e,
    windowGlass: "#7c848a",
    windowGlowWarm: "#ffe4a8",
    windowGlowSoft: "#fff1cf",
    lanternGlow: 0xffe8b5,
  },

  nordic: {
    id: "nordic",
    code: "NRD",
    label: "Nordic / Japanese",
    subtitle: "Warm concrete, pale cedar & charcoal",
    wallPrimary: "#efece6",
    wallSecondary: "#dcd9d2",
    wallAccentA: "#c9ab84",
    wallAccentB: "#b5bcc2",
    stone: "#d4d2cc",
    brick: "#8c7a6b",
    roofPrimary: "#3e454e",
    roofSecondary: "#58636e",
    roofCopper: "#5a7d78",
    glassTower: "#567082",
    meadowBase: "#7c9470",
    meadowWarm: "#94ab82",
    meadowShade: "#60785a",
    plazaLight: "#dcdad4",
    plazaGrout: "#b2b0a9",
    avenueBase: "#4c5057",
    cliffBands: ["#6b6861", "#8a857c", "#736f68", "#57544f"],
    treeDark: 0x3b5946,
    treeMid: 0x4f7058,
    treeLight: 0x6b8a6f,
    blossom: 0xf0c2c9,
    water: 0x5b8fa3,
    waterFoam: 0xd6eaef,
    wood: 0xb8936a,
    iron: 0x2f343a,
    brass: 0xc8ad72,
    crane: 0xd46a3c,
    windowGlass: "#425361",
    windowGlowWarm: "#ffd994",
    windowGlowSoft: "#ffefc7",
    lanternGlow: 0xffe4aa,
  },
};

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
