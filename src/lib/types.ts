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

// ─── Sessions & Tiers ─────────────────────────────────────────────────────────

export type SessionTier = "micro" | "standard" | "deep" | "hyper";

export type BuildingCategory = "nature" | "residential" | "commerce" | "civic" | "ruin";

export type BuildingTypeId =
  // Micro (10–15 min)
  | "park"
  | "fountain"
  | "gazebo"
  // Standard (25–30 min)
  | "cottage"
  | "cafe"
  | "bookshop"
  // Deep Work (45–60 min)
  | "townhouse"
  | "bakery"
  | "library"
  | "clocktower"
  // Hyper-Focus (90+ min)
  | "observatory"
  | "cathedral"
  | "spire"
  | "conservatory"
  // Penalty / Unfinished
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

// ─── Grid / Buildings ──────────────────────────────────────────────────────────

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
  /** Deterministic visual variation seed (0–3) for rotation/tint variety */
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

// ─── Blueprint Draft (Dorfromantik-style intentional choice) ──────────────────

export interface BlueprintOption {
  type: BuildingTypeId;
  buildingName: string;
  category: BuildingCategory;
  tier: SessionTier | null;
}

export interface PendingDraft {
  sessionId: string;
  tier: SessionTier | null; // null = penalty ruin
  intent: string;
  sessionDurationMs: number;
  options: BlueprintOption[];
  selectedType: BuildingTypeId;
  /** Preferred plot where construction took place */
  suggestedPlot: Position | null;
}

// ─── Synergies & City Stats ───────────────────────────────────────────────────

export interface SynergyBonus {
  id: string;
  name: string;
  description: string;
  harmony: number;
  population: number;
}

export interface CityMetrics {
  population: number;
  harmony: number;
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
export type AmbientSoundscape = "off" | "rain" | "breeze" | "cafe";
export type CameraLens = "iso" | "perspective";
export type CityStyle = "european" | "editorial" | "nordic";

export interface AppPreferences {
  cityName: string;
  cityStyle: CityStyle;
  timeOfDay: TimeOfDay;
  cameraLens: CameraLens;
  soundEffects: boolean;
  ambient: AmbientSoundscape;
  ambientVolume: number; // 0..1
  demoMode: boolean;
}

// ─── App state ────────────────────────────────────────────────────────────────

export interface AppState {
  version: number;
  timer: ActiveTimer;
  sessions: SessionRecord[];
  grid: GridState;
  /** Active draft waiting to be placed after a session ends */
  pendingDraft: PendingDraft | null;
  /** Parcel currently showing live construction scaffolding while focus runs */
  constructionSite: Position | null;
  preferences: AppPreferences;
}
