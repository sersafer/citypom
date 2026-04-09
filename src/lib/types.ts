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
}

// ─── Sessions ─────────────────────────────────────────────────────────────────

export type SessionTier = "micro" | "standard" | "deep" | "hyper";

export interface SessionRecord {
  id: string;
  startTime: number; // Unix ms
  endTime: number;   // Unix ms
  /** Actual focus duration in ms */
  duration: number;
  status: "completed" | "canceled";
  tier: SessionTier | null;
  emoji: string | null;
  buildingName: string | null;
}

// ─── Grid / Buildings ──────────────────────────────────────────────────────────

export interface Position {
  row: number;
  col: number;
}

export interface Building {
  id: string;
  emoji: string;
  buildingName: string;
  tier: SessionTier | null; // null = penalty building
  sessionId: string;
  sessionDurationMs: number;
  position: Position;
  placedAt: number; // Unix ms
}

export type GridSize = 3 | 5 | 7;

export interface GridState {
  size: GridSize;
  /** Flat map: key = "row,col" → Building */
  cells: Record<string, Building>;
}

// ─── Pending placement ────────────────────────────────────────────────────────

export interface PendingBuilding {
  emoji: string;
  buildingName: string;
  tier: SessionTier | null; // null = penalty building
  sessionId: string;
}

// ─── App state ────────────────────────────────────────────────────────────────

export interface AppState {
  timer: ActiveTimer;
  sessions: SessionRecord[];
  grid: GridState;
  /** Building waiting to be placed on the grid after a completed session */
  pendingBuilding: PendingBuilding | null;
}
