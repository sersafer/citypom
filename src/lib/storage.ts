import { AppState, Building, BuildingTypeId, GridSize } from "./types";
import { getBuildingDef } from "./buildings";

const STORAGE_KEY = "citypom_state_v2";
const LEGACY_STORAGE_KEY = "citypom_state";
export const STATE_VERSION = 2;

export const DEFAULT_STATE: AppState = {
  version: STATE_VERSION,
  timer: {
    mode: "focus",
    status: "idle",
    segmentStartedAt: null,
    accumulatedMs: 0,
    targetMs: 25 * 60_000,
    intent: "",
  },
  sessions: [],
  grid: {
    size: 3, // Start intimate 3×3, expand organically to 5×5 and 7×7!
    cells: {},
  },
  pendingDraft: null,
  constructionSite: null,
  preferences: {
    cityName: "Solis Isle",
    locale: "en",
    timeOfDay: "golden",
    cameraLens: "iso",
    soundEffects: true,
    ambient: "off",
    ambientVolume: 0.35,
    demoMode: false, // Real Pomodoro by default!
  },
};

/** Maps legacy v1 emoji building names to v2 3D architectural BuildingTypeIds. */
function mapLegacyBuildingType(name: string | undefined, emoji: string | undefined): BuildingTypeId {
  switch (name) {
    case "Park":
      return "park";
    case "Fountain":
      return "fountain";
    case "House":
      return "cottage";
    case "Small Shop":
      return "cafe";
    case "Apartment Building":
      return "townhouse";
    case "Factory":
      return "bakery";
    case "School":
      return "library";
    case "Skyscraper":
      return "spire";
    case "Stadium":
      return "observatory";
    case "Monument":
      return "cathedral";
    case "Abandoned Site":
      return "scaffold";
    case "Ruins":
      return "ruins";
    default:
      if (emoji === "🏗️") return "scaffold";
      if (emoji === "🏚️") return "ruins";
      return "cottage";
  }
}

function migrateLegacyV1(raw: string): AppState | null {
  try {
    const legacy = JSON.parse(raw) as {
      grid?: { size?: number; cells?: Record<string, Record<string, unknown>> };
      sessions?: Array<Record<string, unknown>>;
    };
    const size = ([3, 5, 7].includes(legacy.grid?.size ?? 0)
      ? legacy.grid!.size
      : 5) as GridSize;

    const migratedCells: Record<string, Building> = {};
    let idx = 0;
    for (const [key, cell] of Object.entries(legacy.grid?.cells ?? {})) {
      const type = mapLegacyBuildingType(
        cell.buildingName as string | undefined,
        cell.emoji as string | undefined
      );
      const def = getBuildingDef(type);
      const pos = (cell.position as { row: number; col: number }) ?? {
        row: Number(key.split(",")[0]) || 0,
        col: Number(key.split(",")[1]) || 0,
      };
      migratedCells[key] = {
        id: (cell.id as string) ?? `migrated-${idx}`,
        type,
        buildingName: def.name,
        category: def.category,
        tier: def.tier,
        sessionId: (cell.sessionId as string) ?? `legacy-session-${idx}`,
        sessionDurationMs: Number(cell.sessionDurationMs) || 25 * 60_000,
        intent: "Migrated from CityPom v1",
        position: pos,
        placedAt: Number(cell.placedAt) || Date.now(),
        variant: idx % 4,
      };
      idx++;
    }

    return {
      ...DEFAULT_STATE,
      grid: {
        size: Object.keys(migratedCells).length > 0 ? size : 3,
        cells: migratedCells,
      },
    };
  } catch {
    return null;
  }
}

export function loadState(): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  const detectedLocale =
    typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("es")
      ? "es"
      : "en";
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      // Sync display names & categories to current 1:500 neighborhood catalog
      const syncedCells: Record<string, Building> = {};
      for (const [k, cell] of Object.entries(parsed.grid?.cells ?? {})) {
        const def = getBuildingDef(cell.type);
        syncedCells[k] = def
          ? { ...cell, buildingName: def.name, category: def.category }
          : cell;
      }
      return {
        ...DEFAULT_STATE,
        ...parsed,
        version: STATE_VERSION,
        timer: { ...DEFAULT_STATE.timer, ...parsed.timer },
        grid: { ...DEFAULT_STATE.grid, ...parsed.grid, cells: syncedCells },
        preferences: {
          ...DEFAULT_STATE.preferences,
          locale: detectedLocale,
          ...parsed.preferences,
        },
      };
    }

    // Attempt one-time seamless migration from v1 storage
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const migrated = migrateLegacyV1(legacyRaw);
      if (migrated) {
        migrated.preferences.locale = detectedLocale;
        saveState(migrated);
        return migrated;
      }
    }

    return {
      ...DEFAULT_STATE,
      preferences: { ...DEFAULT_STATE.preferences, locale: detectedLocale },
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

export const GRID_SIZES: GridSize[] = [3, 5, 7];
