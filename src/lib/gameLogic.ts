import {
  Building,
  BuildingTypeId,
  CityMetrics,
  GridSize,
  GridState,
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

  // 1. Garden View: Homes next to parks/water/gardens (or nature placed next to homes)
  if (
    (def.category === "residential" && natureNeighbors.length > 0) ||
    (def.category === "nature" && residentialNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "garden-view",
      name: "Garden View",
      description: "Lush greenery framing cozy homes",
      harmony: 2,
      population: 2,
    });
  }

  // 2. Market Promenade: Shops/cafés next to homes or other shops
  if (
    (def.category === "commerce" && (commerceNeighbors.length > 0 || residentialNeighbors.length > 0)) ||
    (def.category === "residential" && commerceNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "market-promenade",
      name: "Market Lane",
      description: "Lively neighborhood commerce street",
      harmony: 2,
      population: 3,
    });
  }

  // 3. Cultural Quarter: Civic landmarks next to nature or other civic buildings
  if (
    (def.category === "civic" && (natureNeighbors.length > 0 || civicNeighbors.length > 0)) ||
    (def.category === "nature" && civicNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "cultural-quarter",
      name: "Cultural Quarter",
      description: "Civic architecture harmonized with public space",
      harmony: 3,
      population: 2,
    });
  }

  // 4. Town Plaza: Fountain or Pavilion bordering 2+ urban buildings
  if ((type === "fountain" || type === "gazebo") && urbanNeighbors.length >= 2) {
    bonuses.push({
      id: "town-plaza",
      name: "Town Plaza",
      description: "A vibrant gathering square at the heart of the block",
      harmony: 4,
      population: 4,
    });
  }

  // 5. Heart of the Island: Hyper-focus landmark surrounded by 3+ buildings
  if (def.tier === "hyper" && neighbors.length >= 3) {
    bonuses.push({
      id: "civic-heart",
      name: "Civic Heart",
      description: "Landmark anchoring a thriving district",
      harmony: 5,
      population: 6,
    });
  }

  // 6. Restored Heritage: Rebuilding on top of an abandoned ruin
  if (restoredFromRuin) {
    bonuses.push({
      id: "restored-heritage",
      name: "Restored Heritage",
      description: "Reclaimed a stalled plot through steady focus",
      harmony: 3,
      population: 2,
    });
  }

  return bonuses;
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

  return {
    population,
    harmony,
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
