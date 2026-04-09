import { AppState, GridSize } from "./types";

const STORAGE_KEY = "citypom_state";

export const DEFAULT_STATE: AppState = {
  timer: {
    mode: "focus",
    status: "idle",
    segmentStartedAt: null,
    accumulatedMs: 0,
    targetMs: 25 * 60_000, // default 25 min
  },
  sessions: [],
  grid: {
    size: 5,
    cells: {},
  },
  pendingBuilding: null,
};

export function loadState(): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as AppState;
    // Merge with default to handle schema additions gracefully
    return {
      ...DEFAULT_STATE,
      ...parsed,
      timer: { ...DEFAULT_STATE.timer, ...parsed.timer },
      grid: { ...DEFAULT_STATE.grid, ...parsed.grid },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage quota exceeded — fail silently
  }
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export const GRID_SIZES: GridSize[] = [3, 5, 7];
