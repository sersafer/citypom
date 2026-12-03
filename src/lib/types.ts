// ─── Timer ────────────────────────────────────────────────────────────────────

export type TimerMode = "focus" | "rest";
export type TimerStatus = "idle" | "running" | "paused" | "completed" | "canceled";

export interface ActiveTimer {
  mode: TimerMode;
  status: TimerStatus;
  /** Unix ms when the most-recent "run" segment started */
  segmentStartedAt: number | null;
  /** Total ms already counted in previous run segments */
  accumulatedMs: number;
  /** Total target ms for this session */
  targetMs: number;
  /** Optional user-entered intent for what they are working on */
  intent: string;
}

// ─── Sessions, Tiers & 40 European 1:500 Neighborhoods ────────────────────────

export type SessionTier = "micro" | "standard" | "deep" | "hyper";

export type BuildingRarity = "common" | "rare" | "super_rare";

export type BuildingCategory = "nature" | "residential" | "commerce" | "civic" | "ruin";

export type RoadPattern =
  | "perimeter"
  | "diagonal"
  | "winding"
  | "roundabout"
  | "through"
  | "culdesac"
  | "water"
  | "mountain";

export type BuildingTypeId =
  // Micro (10: 7 Common · 2 Rare · 1 Super Rare)
  | "park"
  | "fountain"
  | "gazebo"
  | "roundabout_park"
  | "river_promenade"
  | "botanical_meadow"
  | "pocket_bakery"
  | "cemetery_garden"
  | "pine_knoll"
  | "hilltop_chapel"
  // Standard (10: 7 Common · 2 Rare · 1 Super Rare)
  | "cottage"
  | "cafe"
  | "bookshop"
  | "winding_lane"
  | "diagonal_row"
  | "culdesac_mews"
  | "vineyard_hamlet"
  | "artisan_corner"
  | "millstream_hamlet"
  | "mountain_hamlet"
  // Deep Work (10: 7 Common · 2 Rare · 1 Super Rare)
  | "townhouse"
  | "bakery"
  | "library"
  | "clocktower"
  | "grand_boulevard"
  | "tram_avenue"
  | "civic_hospital"
  | "harbor_basin"
  | "cliff_monastery"
  | "aqueduct_valley"
  // Hyper-Focus (10: 7 Common · 2 Rare · 1 Super Rare)
  | "spire"
  | "cathedral"
  | "observatory"
  | "conservatory"
  | "triumph_plaza"
  | "opera_district"
  | "citadel_terrace"
  | "water_palace"
  | "alpine_funicular"
  | "alpine_castle"
  // Penalty / Unfinished (2)
  | "scaffold"
  | "ruins";

export interface SessionRecord {
  id: string;
  startTime: number;
  endTime: number;
  duration: number;
  status: "completed" | "canceled";
  tier: SessionTier | null;
  intent: string;
  buildingType: BuildingTypeId | null;
  buildingName: string | null;
}

// ─── Grid / Neighborhoods ─────────────────────────────────────────────────────

export interface Position {
  row: number;
  col: number;
}

export interface Building {
  id: string;
  type: BuildingTypeId;
  buildingName: string;
  category: BuildingCategory;
  tier: SessionTier | null; // null = ruin / penalty
  sessionId: string;
  sessionDurationMs: number;
  intent: string;
  position: Position;
  placedAt: number;
  /** Deterministic visual variation seed (0–3) for 90° orientation variety */
  variant: number;
  /** True if built by restoring a ruin parcel */
  restoredFromRuin?: boolean;
}

export type GridSize = 3 | 5 | 7;

export interface GridState {
  size: GridSize;
  /** Flat map: key = "row,col" → Building */
  cells: Record<string, Building>;
}

// ─── Blueprint Draft ──────────────────────────────────────────────────────────

export interface BlueprintOption {
  type: BuildingTypeId;
  buildingName: string;
  category: BuildingCategory;
  tier: SessionTier | null;
}

export interface PendingDraft {
  sessionId: string;
  tier: SessionTier | null;
  intent: string;
  sessionDurationMs: number;
  options: BlueprintOption[];
  selectedType: BuildingTypeId;
  /** Optional manual 90° rotation override (null = auto-orient to match neighbors!) */
  rotationOverride: number | null;
  suggestedPlot: Position | null;
}

// ─── Synergies & City Metrics ─────────────────────────────────────────────────

export interface SynergyBonus {
  id: string;
  name: string;
  description: string;
  harmony: number;
  population: number;
  /** Exact "row,col" keys of neighboring parcels activating this synergy */
  partnerKeys?: string[];
}

export type NearSynergyNeed =
  | "nature"
  | "water"
  | "residential"
  | "commerce"
  | "civic"
  | "historic"
  | "mountain"
  | "arterial"
  | "scenic"
  | "any";

export interface NearSynergyHint {
  synergyId: string;
  need: NearSynergyNeed;
}

export type HarmonyTierId =
  | "dormant"
  | "strained"
  | "calm"
  | "balanced"
  | "thriving"
  | "idyllic";

export interface CityMetrics {
  /** Internal numeric score (kept for calculations, presented as tiers in UI) */
  harmony: number;
  harmonyTier: HarmonyTierId;
  /** 0 (dormant) through 5 (idyllic) */
  harmonyLevel: number;
  /** Normalized internal harmony per parcel */
  harmonyAvg: number;
  population: number;
  buildingCount: number;
  ruinCount: number;
  synergyCount: number;
  districtTitle: string;
  nextTitleAt: number | null;
  canExpandTo: GridSize | null;
  expandReason: string | null;
}

// ─── Environment / Preferences ────────────────────────────────────────────────

export type TimeOfDay = "morning" | "golden" | "night";
export type Season = "spring" | "summer" | "autumn" | "winter";
export type AmbientSoundscape = "off" | "rain" | "breeze" | "cafe";
export type Locale = "en" | "es";

export type CharterId =
  | "first-synergy"
  | "river-course"
  | "cliff-waterfall"
  | "garden-enclave"
  | "market-life"
  | "framed-square"
  | "alpine-vista"
  | "historic-cluster"
  | "transit-link"
  | "cultural-walk"
  | "harmony-lively"
  | "harmony-radiant";

export interface IslandCharters {
  active: CharterId[];
  completed: CharterId[];
  /** Reroll charges ("Nuevo boceto") earned by completing Council Charters (max 3) */
  rerollTokens: number;
}

export type CaptureAnglePreset = "current" | "classic" | "topdown" | "skyline" | "reverse" | "free";

export interface CustomCameraSpec {
  azimuthDeg: number;
  elevationDeg: number;
  zoom: number;
}

export interface AppPreferences {
  cityName: string;
  locale: Locale;
  timeOfDay: TimeOfDay;
  autoDayCycle: boolean;
  soundEffects: boolean;
  ambient: AmbientSoundscape;
  ambientVolume: number;
  demoMode: boolean;
}

// ─── Multi-Island Atlas (up to 5 islands) ─────────────────────────────────────

export interface IslandSlot {
  id: string;
  name: string;
  season: Season;
  createdAt: number;
  updatedAt: number;
  grid: GridState;
  sessions: SessionRecord[];
  pendingDraft: PendingDraft | null;
  constructionSite: Position | null;
  charters: IslandCharters;
}

// ─── App state ────────────────────────────────────────────────────────────────

export interface AppState {
  version: number;
  activeIslandId: string;
  islands: IslandSlot[];
  /** True once the player has named or entered an island via the opening menu */
  hasNamedFirstIsland?: boolean;
  season: Season;
  charters: IslandCharters;
  timer: ActiveTimer;
  sessions: SessionRecord[];
  grid: GridState;
  pendingDraft: PendingDraft | null;
  constructionSite: Position | null;
  preferences: AppPreferences;
}
