import {
  Building,
  BuildingTypeId,
  CityMetrics,
  GridSize,
  GridState,
  HarmonyTierId,
  Position,
  SynergyBonus,
} from "./types";
import { getBuildingDef, isRuinType } from "./buildings";

const DIRS: Position[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getNeighbors(grid: GridState, pos: Position): Building[] {
  const result: Building[] = [];
  for (const d of DIRS) {
    const r = pos.row + d.row;
    const c = pos.col + d.col;
    if (r >= 0 && r < grid.size && c >= 0 && c < grid.size) {
      const b = grid.cells[cellKey(r, c)];
      if (b) result.push(b);
    }
  }
  return result;
}

/**
 * Evaluates cozy neighborhood synergies for placing `type` at `pos`
 * (works both for existing buildings and live hover previews!).
 */
export function evaluateSynergiesAt(
  grid: GridState,
  pos: Position,
  type: BuildingTypeId,
  restoredFromRuin = false
): SynergyBonus[] {
  if (isRuinType(type)) return [];

  const def = getBuildingDef(type);
  const neighbors = getNeighbors(grid, pos).filter((n) => !isRuinType(n.type));
  const bonuses: SynergyBonus[] = [];

  const natureNeighbors = neighbors.filter((n) => n.category === "nature");
  const residentialNeighbors = neighbors.filter((n) => n.category === "residential");
  const commerceNeighbors = neighbors.filter((n) => n.category === "commerce");
  const civicNeighbors = neighbors.filter((n) => n.category === "civic");
  const urbanNeighbors = neighbors.filter((n) => n.category !== "nature");

  // 1. Parkside Living: Residential blocks next to green public spaces
  if (
    (def.category === "residential" && natureNeighbors.length > 0) ||
    (def.category === "nature" && residentialNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "parkside-living",
      name: "Parkside Living",
      description: "Green public spaces breathing life into residential blocks",
      harmony: 3,
      population: 6,
    });
  }

  // 2. Commercial Spine: Market/Atelier/Canal next to residential or commerce
  if (
    (def.category === "commerce" && (commerceNeighbors.length > 0 || residentialNeighbors.length > 0)) ||
    (def.category === "residential" && commerceNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "commercial-spine",
      name: "Commercial Spine",
      description: "Active ground-floor streets serving nearby neighborhoods",
      harmony: 3,
      population: 8,
    });
  }

  // 3. Waterfront Promenade: Canal, River or Harbor Basin connected together
  const isWater = def.roadPattern === "water";
  if (
    isWater &&
    neighbors.some((n) => getBuildingDef(n.type).roadPattern === "water" || n.type === "fountain")
  ) {
    bonuses.push({
      id: "waterfront-promenade",
      name: "Waterfront Promenade",
      description: "Connected canals, quays and riverside embankments",
      harmony: 5,
      population: 10,
    });
  }

  // 4. Grand Axis: Diagonal boulevards, tramways or roundabouts linked together
  const isGrandRoad =
    def.roadPattern === "diagonal" ||
    def.roadPattern === "roundabout" ||
    type === "tram_avenue";
  if (
    isGrandRoad &&
    neighbors.some((n) => {
      const rp = getBuildingDef(n.type).roadPattern;
      return rp === "diagonal" || rp === "roundabout" || n.type === "tram_avenue" || n.type === "conservatory";
    })
  ) {
    bonuses.push({
      id: "grand-axis",
      name: "Grand Urban Axis",
      description: "Sweeping boulevards, roundabouts and transit corridors linked seamlessly",
      harmony: 5,
      population: 12,
    });
  }

  // 5. Historic Quarter: Winding lanes, cul-de-sacs & old-town blocks nestled together
  const isHistoricLane = def.roadPattern === "winding" || def.roadPattern === "culdesac" || type === "cottage";
  if (
    isHistoricLane &&
    neighbors.some((n) => {
      const rp = getBuildingDef(n.type).roadPattern;
      return rp === "winding" || rp === "culdesac" || n.type === "cottage" || n.type === "cathedral";
    })
  ) {
    bonuses.push({
      id: "historic-quarter",
      name: "Historic Quarter",
      description: "Organic winding streets weaving a timeless old town",
      harmony: 4,
      population: 8,
    });
  }

  // 6. Cultural Axis: Civic blocks paired with nature or civic neighbors
  if (
    (def.category === "civic" && (natureNeighbors.length > 0 || civicNeighbors.length > 0)) ||
    (def.category === "nature" && civicNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "cultural-axis",
      name: "Cultural Axis",
      description: "Monumental civic spaces framed by greenery and plazas",
      harmony: 4,
      population: 8,
    });
  }

  // 7. Transit Hub: Grand Station or Tramway boosts adjacent blocks
  if ((type === "conservatory" || type === "tram_avenue") && neighbors.length >= 1) {
    bonuses.push({
      id: "transit-hub",
      name: "Transit Hub",
      description: "Rail & tram links energizing neighboring districts",
      harmony: 4,
      population: 14,
    });
  }

  // 8. Town Plaza: Portico Square or Star Roundabout bordering 2+ urban neighborhoods
  if ((type === "fountain" || type === "roundabout_park") && urbanNeighbors.length >= 2) {
    bonuses.push({
      id: "civic-plaza",
      name: "Grand Square",
      description: "A vibrant gathering plaza anchoring surrounding avenues",
      harmony: 5,
      population: 10,
    });
  }

  // 9. Metropolitan Core: Hyper-focus district surrounded by 3+ blocks
  if (def.tier === "hyper" && neighbors.length >= 3) {
    bonuses.push({
      id: "metropolitan-core",
      name: "Metropolitan Core",
      description: "Iconic centerpiece anchoring a dense urban skyline",
      harmony: 6,
      population: 18,
    });
  }

  // 10. Alpine Panorama: Mountain/hill blocks paired with other peaks, water, or nature
  const isMountain = def.roadPattern === "mountain" || type === "aqueduct_valley";
  if (
    isMountain &&
    neighbors.some((n) => {
      const nd = getBuildingDef(n.type);
      return nd.roadPattern === "mountain" || nd.roadPattern === "water" || nd.category === "nature";
    })
  ) {
    bonuses.push({
      id: "alpine-panorama",
      name: "Alpine Panorama",
      description: "Elevated crags and hills framing rivers, pines, and mountain vistas",
      harmony: 6,
      population: 10,
    });
  }

  // 11. Urban Renewal: Rebuilding on top of a halted/overgrown block
  if (restoredFromRuin) {
    bonuses.push({
      id: "urban-renewal",
      name: "Urban Renewal",
      description: "Reclaimed a stalled block through steady focus",
      harmony: 5,
      population: 8,
    });
  }

  return bonuses;
}

export interface SynergyRuleMeta {
  id: string;
  name: string;
  harmony: number;
  population: number;
}

export const SYNERGY_RULES_CATALOG: SynergyRuleMeta[] = [
  { id: "parkside-living", name: "Parkside Living", harmony: 3, population: 6 },
  { id: "commercial-spine", name: "Commercial Spine", harmony: 3, population: 8 },
  { id: "waterfront-promenade", name: "Waterfront Promenade", harmony: 5, population: 10 },
  { id: "grand-axis", name: "Grand Urban Axis", harmony: 5, population: 12 },
  { id: "historic-quarter", name: "Historic Quarter", harmony: 4, population: 8 },
  { id: "cultural-axis", name: "Cultural Axis", harmony: 4, population: 8 },
  { id: "transit-hub", name: "Transit Hub", harmony: 4, population: 14 },
  { id: "civic-plaza", name: "Grand Square", harmony: 5, population: 10 },
  { id: "metropolitan-core", name: "Metropolitan Core", harmony: 6, population: 18 },
  { id: "alpine-panorama", name: "Alpine Panorama", harmony: 6, population: 10 },
  { id: "urban-renewal", name: "Urban Renewal", harmony: 5, population: 8 },
];

/** Counts how many blocks on the current island activate each synergy ID */
export function getActiveSynergyCounts(grid: GridState): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const b of Object.values(grid.cells)) {
    if (isRuinType(b.type)) continue;
    for (const s of evaluateSynergiesAt(grid, b.position, b.type, b.restoredFromRuin)) {
      counts[s.id] = (counts[s.id] ?? 0) + 1;
    }
  }
  return counts;
}

/** Returns all synergy IDs that a given building type can potentially trigger */
export function getPotentialSynergyIds(type: BuildingTypeId): string[] {
  if (isRuinType(type)) return [];
  const def = getBuildingDef(type);
  const ids: string[] = [];

  if (def.category === "residential" || def.category === "nature") ids.push("parkside-living");
  if (def.category === "commerce" || def.category === "residential") ids.push("commercial-spine");
  if (def.roadPattern === "water") ids.push("waterfront-promenade");
  if (def.roadPattern === "diagonal" || def.roadPattern === "roundabout" || type === "tram_avenue") {
    ids.push("grand-axis");
  }
  if (def.roadPattern === "winding" || def.roadPattern === "culdesac" || type === "cottage") {
    ids.push("historic-quarter");
  }
  if (def.category === "civic" || def.category === "nature") ids.push("cultural-axis");
  if (type === "conservatory" || type === "tram_avenue") ids.push("transit-hub");
  if (type === "fountain" || type === "roundabout_park") ids.push("civic-plaza");
  if (def.tier === "hyper") ids.push("metropolitan-core");
  if (def.roadPattern === "mountain" || type === "aqueduct_valley") ids.push("alpine-panorama");

  return ids;
}

export function resolveHarmonyTier(
  harmony: number,
  buildingCount: number,
  ruinCount: number
): { tier: HarmonyTierId; level: number; avg: number } {
  const totalParcels = buildingCount + ruinCount;
  if (totalParcels === 0) {
    return { tier: "dormant", level: 0, avg: 0 };
  }
  const avg = harmony / totalParcels;
  // Ruins noticeably weigh down urban harmony — restoring them brings the island back to Idyllic!
  if (avg < 4.5 || (ruinCount >= 2 && avg < 7)) {
    return { tier: "strained", level: 1, avg };
  }
  if (avg < 8.5) {
    return { tier: "calm", level: 2, avg };
  }
  if (avg < 12.5) {
    return { tier: "balanced", level: 3, avg };
  }
  if (avg < 16.5 || ruinCount > 0) {
    return { tier: "thriving", level: 4, avg };
  }
  return { tier: "idyllic", level: 5, avg };
}

/** Qualitative harmony contribution for individual blueprint cards & synergies */
export function getHarmonyGrade(points: number): "+" | "++" | "+++" {
  if (points >= 11) return "+++";
  if (points >= 6) return "++";
  return "+";
}

const DISTRICT_RANKS: Array<{ minBuildings: number; title: string }> = [
  { minBuildings: 0, title: "Empty Meadow" },
  { minBuildings: 1, title: "Quiet Clearing" },
  { minBuildings: 4, title: "Sunlit Hamlet" },
  { minBuildings: 9, title: "Hillside Village" },
  { minBuildings: 16, title: "Terraced Town" },
  { minBuildings: 25, title: "Skyline Borough" },
  { minBuildings: 36, title: "Floating Citadel" },
];

export function computeCityMetrics(
  grid: GridState,
  totalFocusMs: number,
  demoMode: boolean
): CityMetrics {
  const buildings = Object.values(grid.cells);
  let population = 0;
  let harmony = 0;
  let buildingCount = 0;
  let ruinCount = 0;
  let synergyCount = 0;

  for (const b of buildings) {
    const def = getBuildingDef(b.type);
    population += def.population;
    harmony += def.harmony;

    if (isRuinType(b.type)) {
      ruinCount++;
    } else {
      buildingCount++;
      const synergies = evaluateSynergiesAt(grid, b.position, b.type, b.restoredFromRuin);
      synergyCount += synergies.length;
      for (const s of synergies) {
        // Count half per side for symmetric pair bonuses? Keeping full per building feels rewarding
        harmony += s.harmony;
        population += s.population;
      }
    }
  }

  harmony = Math.max(0, harmony);

  // District title
  let districtTitle = DISTRICT_RANKS[0].title;
  let nextTitleAt: number | null = DISTRICT_RANKS[1].minBuildings;
  for (let i = DISTRICT_RANKS.length - 1; i >= 0; i--) {
    if (buildingCount >= DISTRICT_RANKS[i].minBuildings) {
      districtTitle = DISTRICT_RANKS[i].title;
      nextTitleAt = DISTRICT_RANKS[i + 1]?.minBuildings ?? null;
      break;
    }
  }

  // Organic expansion check
  const totalOccupied = buildings.length;
  const totalPlots = grid.size * grid.size;
  let canExpandTo: GridSize | null = null;
  let expandReason: string | null = null;

  if (grid.size === 3) {
    const unlocked = demoMode || totalOccupied >= 5 || totalFocusMs >= 60 * 60_000;
    if (unlocked) {
      canExpandTo = 5;
      expandReason =
        totalOccupied >= totalPlots
          ? "Your 3×3 hamlet is full — expand to a 5×5 village!"
          : "Village charter unlocked — expand your island to 5×5";
    }
  } else if (grid.size === 5) {
    const unlocked = demoMode || totalOccupied >= 16 || totalFocusMs >= 180 * 60_000;
    if (unlocked) {
      canExpandTo = 7;
      expandReason =
        totalOccupied >= totalPlots
          ? "Your 5×5 village is full — expand to a 7×7 citadel!"
          : "Citadel charter unlocked — expand your island to 7×7";
    }
  }

  const { tier: harmonyTier, level: harmonyLevel, avg: harmonyAvg } = resolveHarmonyTier(
    harmony,
    buildingCount,
    ruinCount
  );

  return {
    population,
    harmony,
    harmonyTier,
    harmonyLevel,
    harmonyAvg,
    buildingCount,
    ruinCount,
    synergyCount,
    districtTitle,
    nextTitleAt,
    canExpandTo,
    expandReason,
  };
}

/**
 * Expands the grid non-destructively (3→5 or 5→7), keeping existing buildings
 * centered as the historic core of the island!
 */
export function expandGridPreservingBuildings(grid: GridState, targetSize: GridSize): GridState {
  if (targetSize <= grid.size) return grid;
  const offset = Math.floor((targetSize - grid.size) / 2);
  const nextCells: Record<string, Building> = {};

  for (const b of Object.values(grid.cells)) {
    const newRow = b.position.row + offset;
    const newCol = b.position.col + offset;
    const nextKey = cellKey(newRow, newCol);
    nextCells[nextKey] = {
      ...b,
      position: { row: newRow, col: newCol },
    };
  }

  return {
    size: targetSize,
    cells: nextCells,
  };
}

/**
 * Picks a cozy default construction plot:
 * - Prefers an empty tile adjacent to existing buildings so the town grows organically.
 * - Falls back to the center of the island when empty.
 * - Falls back to a ruin tile if no empty tiles remain (so player can restore it).
 */
export function pickCozyPlot(grid: GridState): Position | null {
  const { size, cells } = grid;
  const center = Math.floor(size / 2);

  if (Object.keys(cells).length === 0) {
    return { row: center, col: center };
  }

  const adjacentEmpty: Position[] = [];
  const otherEmpty: Position[] = [];
  const ruinPlots: Position[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const existing = cells[cellKey(row, col)];
      if (!existing) {
        const hasNeighbor = getNeighbors(grid, { row, col }).length > 0;
        if (hasNeighbor) adjacentEmpty.push({ row, col });
        else otherEmpty.push({ row, col });
      } else if (isRuinType(existing.type)) {
        ruinPlots.push({ row, col });
      }
    }
  }

  const sortByCenter = (a: Position, b: Position) =>
    Math.hypot(a.row - center, a.col - center) - Math.hypot(b.row - center, b.col - center);

  if (adjacentEmpty.length > 0) {
    adjacentEmpty.sort(sortByCenter);
    return adjacentEmpty[0];
  }
  if (otherEmpty.length > 0) {
    otherEmpty.sort(sortByCenter);
    return otherEmpty[0];
  }
  if (ruinPlots.length > 0) {
    return ruinPlots[0];
  }
  return null;
}

/**
 * Checks whether two adjacent cells should automatically have a stone path connecting them.
 */
export function hasRoadConnection(grid: GridState, pos: Position, dir: Position): boolean {
  const a = grid.cells[cellKey(pos.row, pos.col)];
  if (!a || isRuinType(a.type)) return false;

  const nr = pos.row + dir.row;
  const nc = pos.col + dir.col;
  if (nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size) return false;

  const b = grid.cells[cellKey(nr, nc)];
  if (!b || isRuinType(b.type)) return false;

  return true;
}
