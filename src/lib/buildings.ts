import { BuildingCategory, BuildingTypeId, SessionTier } from "./types";

export interface BuildingDefinition {
  type: BuildingTypeId;
  name: string;
  tier: SessionTier | null;
  category: BuildingCategory;
  tagline: string;
  population: number;
  harmony: number;
  /** Accent swatch color used in architectural blueprint sheets */
  swatch: string;
}

/**
 * 1:500 Architectural Neighborhood Catalog
 * Each tile represents a complete urban city block (6–18 miniature structures),
 * scaling organically from green public spaces (Micro) up to metropolitan cores (Hyper).
 */
export const BUILDING_CATALOG: Record<BuildingTypeId, BuildingDefinition> = {
  // ── Tier 1: Micro (10–15 min) — Public Spaces & Green Lungs ────────────────
  park: {
    type: "park",
    name: "Urban Arboretum",
    tier: "micro",
    category: "nature",
    tagline: "Wooded city park with winding gravel walks, pond & fine park lamps.",
    population: 4,
    harmony: 5,
    swatch: "#5f8461",
  },
  fountain: {
    type: "fountain",
    name: "Portico Square",
    tier: "micro",
    category: "nature",
    tagline: "Paved civic plaza with slender fountain, linden grid & corner kiosk.",
    population: 6,
    harmony: 6,
    swatch: "#7b9aa8",
  },
  gazebo: {
    type: "gazebo",
    name: "Terraced Gardens",
    tier: "micro",
    category: "nature",
    tagline: "Stepped botanical parterres, miniature glasshouse & cypress hedges.",
    population: 4,
    harmony: 5,
    swatch: "#8ca37d",
  },

  // ── Tier 2: Standard (25–30 min) — Residential & Local Street Fabric ───────
  cottage: {
    type: "cottage",
    name: "Old Town Quarter",
    tier: "standard",
    category: "residential",
    tagline: "8 narrow terraced homes framing a quiet pedestrian lane & courtyard.",
    population: 28,
    harmony: 3,
    swatch: "#b86b52",
  },
  cafe: {
    type: "cafe",
    name: "Market Street",
    tier: "standard",
    category: "commerce",
    tagline: "Low shopfront rows with linen awnings around an open market lane.",
    population: 22,
    harmony: 4,
    swatch: "#c79252",
  },
  bookshop: {
    type: "bookshop",
    name: "Garden Villas",
    tier: "standard",
    category: "residential",
    tagline: "Four detached town villas tucked inside hedged private gardens.",
    population: 18,
    harmony: 5,
    swatch: "#6b8594",
  },

  // ── Tier 3: Deep Work (45–60 min) — Mid-Rise Urban Districts ───────────────
  townhouse: {
    type: "townhouse",
    name: "Courtyard Block",
    tier: "deep",
    category: "residential",
    tagline: "5-story European perimeter block enclosing a lush inner garden court.",
    population: 68,
    harmony: 5,
    swatch: "#9c8d79",
  },
  bakery: {
    type: "bakery",
    name: "Canal Quarter",
    tier: "deep",
    category: "commerce",
    tagline: "Slender stone-bridged canal lined with 6 tall narrow merchant houses.",
    population: 52,
    harmony: 6,
    swatch: "#5f8c96",
  },
  library: {
    type: "library",
    name: "University Quad",
    tier: "deep",
    category: "civic",
    tagline: "Academic cloister wings, copper library dome & tree-lined lawn.",
    population: 44,
    harmony: 7,
    swatch: "#b8a68a",
  },
  clocktower: {
    type: "clocktower",
    name: "Atelier District",
    tier: "deep",
    category: "commerce",
    tagline: "Restored sawtooth-roof craft workshops, brick stack & studio yard.",
    population: 48,
    harmony: 5,
    swatch: "#a36e58",
  },

  // ── Tier 4: Hyper-Focus (90+ min) — Metropolitan Core & Landmarks ──────────
  spire: {
    type: "spire",
    name: "Financial Skyline",
    tier: "hyper",
    category: "civic",
    tagline: "Cluster of 5 slender stone-and-glass towers rising over an urban podium.",
    population: 140,
    harmony: 8,
    swatch: "#5c7a8c",
  },
  cathedral: {
    type: "cathedral",
    name: "Cathedral Square",
    tier: "hyper",
    category: "civic",
    tagline: "Limestone basilica & needle spire anchored by surrounding old-town roofs.",
    population: 85,
    harmony: 11,
    swatch: "#c7987c",
  },
  observatory: {
    type: "observatory",
    name: "Observatory Park",
    tier: "hyper",
    category: "civic",
    tagline: "Terraced hillside science park with twin astronomical domes & pines.",
    population: 60,
    harmony: 12,
    swatch: "#5c7494",
  },
  conservatory: {
    type: "conservatory",
    name: "Grand Station",
    tier: "hyper",
    category: "civic",
    tagline: "Vaulted iron-and-glass train hall, slender clocktower & transit plaza.",
    population: 110,
    harmony: 10,
    swatch: "#638a7c",
  },

  // ── Penalty / Unfinished (Restorable) ──────────────────────────────────────
  scaffold: {
    type: "scaffold",
    name: "Excavation Site",
    tier: null,
    category: "ruin",
    tagline: "Fenced foundation pit & slender tower crane. Complete a focus block to build.",
    population: 0,
    harmony: -3,
    swatch: "#9c8a78",
  },
  ruins: {
    type: "ruins",
    name: "Overgrown Block",
    tier: null,
    category: "ruin",
    tagline: "Empty stone foundations reclaimed by wild meadow. Ready for renewal.",
    population: 0,
    harmony: -3,
    swatch: "#7d7a72",
  },
};

export const TIER_BUILDING_TYPES: Record<SessionTier, BuildingTypeId[]> = {
  micro: ["park", "fountain", "gazebo"],
  standard: ["cottage", "cafe", "bookshop"],
  deep: ["townhouse", "bakery", "library", "clocktower"],
  hyper: ["spire", "cathedral", "observatory", "conservatory"],
};

export const RUIN_TYPES: BuildingTypeId[] = ["scaffold", "ruins"];

export function isRuinType(type: BuildingTypeId): boolean {
  return type === "scaffold" || type === "ruins";
}

export function getBuildingDef(type: BuildingTypeId): BuildingDefinition {
  return BUILDING_CATALOG[type];
}
