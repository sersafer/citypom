import { BuildingCategory, BuildingTypeId, SessionTier } from "./types";

export interface BuildingDefinition {
  type: BuildingTypeId;
  name: string;
  tier: SessionTier | null;
  category: BuildingCategory;
  tagline: string;
  population: number;
  harmony: number;
  /** Accent swatch color used in UI cards & map previews */
  swatch: string;
  /** Architectural prompt description for optional AI Render */
  aiVisual: {
    full: string;
    short: string;
  };
}

export const BUILDING_CATALOG: Record<BuildingTypeId, BuildingDefinition> = {
  // ── Micro (10–15 min) ───────────────────────────────────────────────────────
  park: {
    type: "park",
    name: "Pine Grove",
    tier: "micro",
    category: "nature",
    tagline: "Clustered alpine pines, stone bench & warm path lamp.",
    population: 2,
    harmony: 3,
    swatch: "#6b9b6e",
    aiVisual: {
      full: "a serene miniature pine grove park with manicured grass lawns, clusters of conifers, a stone bench, and a warm garden lantern",
      short: "serene pine grove parks with stone benches and lanterns",
    },
  },
  fountain: {
    type: "fountain",
    name: "Courtyard Fountain",
    tier: "micro",
    category: "nature",
    tagline: "Limestone tiered fountain bringing life to nearby squares.",
    population: 1,
    harmony: 4,
    swatch: "#6ba7b8",
    aiVisual: {
      full: "an octagonal limestone courtyard fountain with sparkling turquoise tiered water jets surrounded by cobbled paving",
      short: "limestone courtyard fountains with turquoise water",
    },
  },
  gazebo: {
    type: "gazebo",
    name: "Tea Pavilion",
    tier: "micro",
    category: "nature",
    tagline: "Timber garden pavilion nestled beneath cherry blossoms.",
    population: 2,
    harmony: 3,
    swatch: "#d99282",
    aiVisual: {
      full: "a cozy timber garden tea pavilion with a terracotta roof surrounded by blossoming pink trees and stone stepping paths",
      short: "timber garden tea pavilions with blossoming trees",
    },
  },

  // ── Standard (25–30 min) ────────────────────────────────────────────────────
  cottage: {
    type: "cottage",
    name: "Terracotta Cottage",
    tier: "standard",
    category: "residential",
    tagline: "Sun-warmed plaster home with clay tiles and hearth chimney.",
    population: 6,
    harmony: 2,
    swatch: "#c86d51",
    aiVisual: {
      full: "a charming cream-plaster hillside cottage with a pitched terracotta-tile roof, warm glowing dormer windows, and a smoking stone chimney",
      short: "cream-plaster hillside cottages with pitched terracotta roofs",
    },
  },
  cafe: {
    type: "cafe",
    name: "Corner Café",
    tier: "standard",
    category: "commerce",
    tagline: "Striped awning, terrace tables & fresh morning espresso.",
    population: 5,
    harmony: 3,
    swatch: "#d49a4c",
    aiVisual: {
      full: "a cozy corner artisan café with a cream-and-ochre striped fabric awning, small outdoor bistro tables, and warmly lit display windows",
      short: "cozy corner cafés with striped awnings and bistro tables",
    },
  },
  bookshop: {
    type: "bookshop",
    name: "Lantern Bookshop",
    tier: "standard",
    category: "commerce",
    tagline: "Slate-blue timber shop with bay windows and glowing shelves.",
    population: 5,
    harmony: 3,
    swatch: "#5a7c91",
    aiVisual: {
      full: "a quaint slate-blue two-story neighborhood bookshop with a mansard roof, warm glowing bay windows, and a hanging wrought-iron lantern",
      short: "slate-blue neighborhood bookshops with warm bay windows",
    },
  },

  // ── Deep Work (45–60 min) ───────────────────────────────────────────────────
  townhouse: {
    type: "townhouse",
    name: "Canal Rowhouses",
    tier: "deep",
    category: "residential",
    tagline: "Twin stepped-gable homes in sage and warm ochre.",
    population: 14,
    harmony: 3,
    swatch: "#7b937a",
    aiVisual: {
      full: "a pair of tall narrow European stepped-gable townhouses painted in sage green and warm ochre with shuttered windows and terracotta roofs",
      short: "tall narrow stepped-gable townhouses in pastel sage and ochre",
    },
  },
  bakery: {
    type: "bakery",
    name: "Windmill Atelier",
    tier: "deep",
    category: "commerce",
    tagline: "Stone craft mill with turning wooden sails & golden hearth.",
    population: 12,
    harmony: 4,
    swatch: "#b88a64",
    aiVisual: {
      full: "a storybook cylindrical limestone windmill atelier with slowly turning wooden lattice sails, conical red-clay cap, and warm hearth glow",
      short: "limestone windmill ateliers with wooden sails",
    },
  },
  library: {
    type: "library",
    name: "Civic Library",
    tier: "deep",
    category: "civic",
    tagline: "Sandstone colonnade and domed reading hall for deep study.",
    population: 10,
    harmony: 5,
    swatch: "#c7a97b",
    aiVisual: {
      full: "a warm sandstone civic library with a classical arched colonnade, tall arched reading-room windows, and a patinated copper dome",
      short: "sandstone civic libraries with arched colonnades and copper domes",
    },
  },
  clocktower: {
    type: "clocktower",
    name: "Bell Clocktower",
    tier: "deep",
    category: "civic",
    tagline: "Slender limestone campanile keeping rhythm over the island.",
    population: 12,
    harmony: 5,
    swatch: "#8998a3",
    aiVisual: {
      full: "a graceful tall limestone bell clocktower with glowing brass clock faces, an arched belfry, and a slender verdigris copper spire",
      short: "slender limestone clocktowers with copper spires",
    },
  },

  // ── Hyper-Focus (90+ min) ───────────────────────────────────────────────────
  observatory: {
    type: "observatory",
    name: "Star Observatory",
    tier: "hyper",
    category: "civic",
    tagline: "Ivory domed rotunda and brass telescope facing the sky.",
    population: 18,
    harmony: 8,
    swatch: "#5e7599",
    aiVisual: {
      full: "an architectural ivory-stone hilltop astronomical observatory with a split copper dome, protruding brass telescope, and terraced walkway",
      short: "ivory astronomical observatories with copper domes",
    },
  },
  cathedral: {
    type: "cathedral",
    name: "Sunlit Citadel",
    tier: "hyper",
    category: "civic",
    tagline: "Monumental arched sanctuary crowned with twin ivory spires.",
    population: 24,
    harmony: 9,
    swatch: "#d68c72",
    aiVisual: {
      full: "a breathtaking Monument-Valley-inspired grand stone sanctuary with geometric arches, glowing rose window, terraced steps, and twin slender spires",
      short: "grand architectural sanctuaries with geometric arches and twin spires",
    },
  },
  spire: {
    type: "spire",
    name: "Cloud Spire",
    tier: "hyper",
    category: "civic",
    tagline: "Tapered limestone and sunlit glass tower with sky beacon.",
    population: 28,
    harmony: 8,
    swatch: "#6a95a8",
    aiVisual: {
      full: "a soaring tapered art-deco limestone and sunlit glass landmark tower rising high above surrounding rooftops with a golden lantern crown",
      short: "soaring tapered limestone-and-glass landmark towers",
    },
  },
  conservatory: {
    type: "conservatory",
    name: "Botanical Dome",
    tier: "hyper",
    category: "nature",
    tagline: "Glass-and-iron pavilion sheltering a luminous indoor forest.",
    population: 16,
    harmony: 10,
    swatch: "#5ca082",
    aiVisual: {
      full: "a grand Victorian glass-and-wrought-iron botanical conservatory dome glowing softly from within with lush emerald palm trees and warm lanterns",
      short: "grand glass botanical conservatory domes",
    },
  },

  // ── Penalty / Unfinished ────────────────────────────────────────────────────
  scaffold: {
    type: "scaffold",
    name: "Halted Scaffold",
    tier: null,
    category: "ruin",
    tagline: "Work paused mid-build. Complete a session here to restore it.",
    population: 0,
    harmony: -2,
    swatch: "#9e8b7b",
    aiVisual: {
      full: "an unfinished construction plot with exposed wooden scaffolding, stacked stone blocks, and waiting masonry",
      short: "unfinished plots with wooden scaffolding",
    },
  },
  ruins: {
    type: "ruins",
    name: "Mossy Ruin",
    tier: null,
    category: "ruin",
    tagline: "Weathered arches reclaimed by ivy. Ready for restoration.",
    population: 0,
    harmony: -2,
    swatch: "#888378",
    aiVisual: {
      full: "quiet weathered stone ruins with partially collapsed arches draped in green ivy and soft moss",
      short: "weathered stone ruins draped in ivy",
    },
  },
};

export const TIER_BUILDING_TYPES: Record<SessionTier, BuildingTypeId[]> = {
  micro: ["park", "fountain", "gazebo"],
  standard: ["cottage", "cafe", "bookshop"],
  deep: ["townhouse", "bakery", "library", "clocktower"],
  hyper: ["observatory", "cathedral", "spire", "conservatory"],
};

export const RUIN_TYPES: BuildingTypeId[] = ["scaffold", "ruins"];

export function isRuinType(type: BuildingTypeId): boolean {
  return type === "scaffold" || type === "ruins";
}

export function getBuildingDef(type: BuildingTypeId): BuildingDefinition {
  return BUILDING_CATALOG[type];
}
