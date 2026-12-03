import { AppState, Building, BuildingTypeId, GridSize, IslandSlot, Locale } from "./types";
import { getBuildingDef } from "./buildings";

const STORAGE_KEY = "citypom_state_v2";
const LEGACY_STORAGE_KEY = "citypom_state";
export const STATE_VERSION = 3;
export const MAX_ISLANDS = 5;

const DEFAULT_ISLAND_ID = "island-primary";

export function createEmptyIsland(name: string, id?: string): IslandSlot {
  const now = Date.now();
  return {
    id: id ?? `island-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim().slice(0, 32) || "Solis Isle",
    createdAt: now,
    updatedAt: now,
    grid: {
      size: 3,
      cells: {},
    },
    sessions: [],
    pendingDraft: null,
    constructionSite: null,
  };
}

const DEFAULT_ISLAND: IslandSlot = {
  id: DEFAULT_ISLAND_ID,
  name: "Solis Isle",
  createdAt: 0,
  updatedAt: 0,
  grid: {
    size: 3,
    cells: {},
  },
  sessions: [],
  pendingDraft: null,
  constructionSite: null,
};

export const DEFAULT_STATE: AppState = {
  version: STATE_VERSION,
  activeIslandId: DEFAULT_ISLAND_ID,
  islands: [DEFAULT_ISLAND],
  hasNamedFirstIsland: false,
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
    soundEffects: true,
    ambient: "off",
    ambientVolume: 0.35,
    demoMode: false, // Real Pomodoro by default!
  },
};

function syncGridCells(cells: Record<string, Building> | undefined): Record<string, Building> {
  const synced: Record<string, Building> = {};
  for (const [k, cell] of Object.entries(cells ?? {})) {
    const def = getBuildingDef(cell.type);
    synced[k] = def
      ? { ...cell, buildingName: def.name, category: def.category }
      : cell;
  }
  return synced;
}

/** Keeps the active IslandSlot inside state.islands synchronized with top-level state fields. */
export function syncActiveIsland(state: AppState): AppState {
  const now = Date.now();
  const activeId = state.activeIslandId || state.islands[0]?.id || DEFAULT_ISLAND_ID;
  const exists = state.islands.some((i) => i.id === activeId);

  const syncedIslands: IslandSlot[] = exists
    ? state.islands.map((island) =>
        island.id === activeId
          ? {
              ...island,
              name: state.preferences.cityName,
              updatedAt: now,
              grid: state.grid,
              sessions: state.sessions,
              pendingDraft: state.pendingDraft,
              constructionSite: state.constructionSite,
            }
          : island
      )
    : [
        {
          id: activeId,
          name: state.preferences.cityName,
          createdAt: now,
          updatedAt: now,
          grid: state.grid,
          sessions: state.sessions,
          pendingDraft: state.pendingDraft,
          constructionSite: state.constructionSite,
        },
        ...state.islands,
      ].slice(0, MAX_ISLANDS);

  return {
    ...state,
    version: STATE_VERSION,
    activeIslandId: activeId,
    islands: syncedIslands,
  };
}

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

    const migratedGrid = {
      size: Object.keys(migratedCells).length > 0 ? size : (3 as GridSize),
      cells: migratedCells,
    };

    const now = Date.now();
    const slot: IslandSlot = {
      id: DEFAULT_ISLAND_ID,
      name: DEFAULT_STATE.preferences.cityName,
      createdAt: now,
      updatedAt: now,
      grid: migratedGrid,
      sessions: [],
      pendingDraft: null,
      constructionSite: null,
    };

    return {
      ...DEFAULT_STATE,
      activeIslandId: slot.id,
      islands: [slot],
      hasNamedFirstIsland: Object.keys(migratedCells).length > 0,
      grid: migratedGrid,
    };
  } catch {
    return null;
  }
}

export function loadState(): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  const detectedLocale: Locale =
    typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("es")
      ? "es"
      : "en";
  const defaultCityName = detectedLocale === "es" ? "Isla Solecito" : "Solis Isle";

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      const mergedPrefs = {
        ...DEFAULT_STATE.preferences,
        locale: detectedLocale,
        ...parsed.preferences,
      };

      // v3 multi-island state
      if (Array.isArray(parsed.islands) && parsed.islands.length > 0) {
        const syncedIslands: IslandSlot[] = parsed.islands.slice(0, MAX_ISLANDS).map((isl) => ({
          ...isl,
          grid: {
            size: ([3, 5, 7].includes(isl.grid?.size) ? isl.grid.size : 3) as GridSize,
            cells: syncGridCells(isl.grid?.cells),
          },
          sessions: Array.isArray(isl.sessions) ? isl.sessions : [],
          pendingDraft: isl.pendingDraft ?? null,
          constructionSite: isl.constructionSite ?? null,
        }));

        const active =
          syncedIslands.find((i) => i.id === parsed.activeIslandId) ?? syncedIslands[0];

        return {
          ...DEFAULT_STATE,
          ...parsed,
          version: STATE_VERSION,
          activeIslandId: active.id,
          islands: syncedIslands,
          hasNamedFirstIsland: parsed.hasNamedFirstIsland ?? true,
          timer: { ...DEFAULT_STATE.timer, ...parsed.timer },
          grid: active.grid,
          sessions: active.sessions,
          pendingDraft: active.pendingDraft,
          constructionSite: active.constructionSite,
          preferences: {
            ...mergedPrefs,
            cityName: active.name,
          },
        };
      }

      // Seamless v2 → v3 migration (preserves existing island 100% intact!)
      const syncedCells = syncGridCells(parsed.grid?.cells);
      const grid = { ...DEFAULT_STATE.grid, ...parsed.grid, cells: syncedCells };
      const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
      const now = Date.now();
      const hadExistingProgress =
        Object.keys(syncedCells).length > 0 ||
        sessions.length > 0 ||
        (Boolean(parsed.preferences?.cityName) &&
          parsed.preferences?.cityName !== "Solis Isle");

      const migratedSlot: IslandSlot = {
        id: DEFAULT_ISLAND_ID,
        name: mergedPrefs.cityName || defaultCityName,
        createdAt: now,
        updatedAt: now,
        grid,
        sessions,
        pendingDraft: parsed.pendingDraft ?? null,
        constructionSite: parsed.constructionSite ?? null,
      };

      const upgraded: AppState = {
        ...DEFAULT_STATE,
        ...parsed,
        version: STATE_VERSION,
        activeIslandId: migratedSlot.id,
        islands: [migratedSlot],
        hasNamedFirstIsland: hadExistingProgress,
        timer: { ...DEFAULT_STATE.timer, ...parsed.timer },
        grid,
        sessions,
        pendingDraft: migratedSlot.pendingDraft,
        constructionSite: migratedSlot.constructionSite,
        preferences: {
          ...mergedPrefs,
          cityName: migratedSlot.name,
        },
      };
      saveState(upgraded);
      return upgraded;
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

    const firstIsland = createEmptyIsland(defaultCityName, DEFAULT_ISLAND_ID);
    return {
      ...DEFAULT_STATE,
      activeIslandId: firstIsland.id,
      islands: [firstIsland],
      hasNamedFirstIsland: false,
      preferences: {
        ...DEFAULT_STATE.preferences,
        cityName: defaultCityName,
        locale: detectedLocale,
      },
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
