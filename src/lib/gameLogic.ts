import {
  Building,
  BuildingTypeId,
  CityMetrics,
  GridSize,
  GridState,
  HarmonyTierId,
  NearSynergyHint,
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
 * Evaluates strategic European urban synergies for placing `type` at `pos`.
 * Designed to reward deliberate spatial planning (multi-neighbor geometry, corridors,
 * enclosed plazas, alpine rims & connected waterways) rather than accidental 1-to-1 touches.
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
  const rawNeighbors = getNeighbors(grid, pos);
  const hasAdjacentRuin = rawNeighbors.some((n) => isRuinType(n.type));
  const isOnRim =
    pos.row === 0 ||
    pos.row === grid.size - 1 ||
    pos.col === 0 ||
    pos.col === grid.size - 1;

  const bonuses: SynergyBonus[] = [];

  const natureNeighbors = neighbors.filter((n) => n.category === "nature");
  const residentialNeighbors = neighbors.filter((n) => n.category === "residential");
  const commerceNeighbors = neighbors.filter((n) => n.category === "commerce");
  const civicNeighbors = neighbors.filter((n) => n.category === "civic");
  const urbanNeighbors = neighbors.filter((n) => n.category !== "nature");
  const waterNeighbors = neighbors.filter((n) => getBuildingDef(n.type).roadPattern === "water");
  const mountainNeighbors = neighbors.filter((n) => {
    const nd = getBuildingDef(n.type);
    return nd.roadPattern === "mountain" || n.type === "aqueduct_valley";
  });

  const keysOf = (list: Building[]) =>
    Array.from(new Set(list.map((n) => cellKey(n.position.row, n.position.col))));

  // 1. Garden Quarter (Parkside Living):
  //    Residential bordered by ≥2 green/nature blocks, OR a Nature/Park block enclosed by ≥3 urban blocks (true green lung!)
  const isResPark = def.category === "residential" && natureNeighbors.length >= 2;
  const isEnclosedPark = def.category === "nature" && urbanNeighbors.length >= 3;
  if (isResPark || isEnclosedPark) {
    bonuses.push({
      id: "parkside-living",
      name: "Garden Quarter",
      description: "Residential blocks embraced by greenery, or a green lung enclosed by the city",
      harmony: 5,
      population: 10,
      partnerKeys: keysOf(isResPark ? natureNeighbors : urbanNeighbors),
    });
  }

  // 2. Market Spine (Commercial Spine):
  //    Commerce bridging BOTH Residential AND a Civic/Transit/Plaza anchor, OR ≥2 adjacent Commerce blocks (3-block spine)
  const civicOrTransitAnchors = neighbors.filter(
    (n) =>
      n.category === "civic" ||
      n.type === "fountain" ||
      n.type === "roundabout_park" ||
      n.type === "tram_avenue"
  );
  const hasCivicOrTransitAnchor = civicOrTransitAnchors.length > 0;
  if (
    def.category === "commerce" &&
    ((residentialNeighbors.length >= 1 && hasCivicOrTransitAnchor) ||
      commerceNeighbors.length >= 2)
  ) {
    const marketPartners =
      commerceNeighbors.length >= 2
        ? commerceNeighbors
        : [...residentialNeighbors, ...civicOrTransitAnchors];
    bonuses.push({
      id: "commercial-spine",
      name: "Market Spine",
      description: "A vibrant commercial corridor linking homes with civic anchors or continuous shops",
      harmony: 5,
      population: 12,
      partnerKeys: keysOf(marketPartners),
    });
  }

  // 3. River Corridor (Waterfront Promenade):
  //    A Water block forming a true flowing course: ≥2 water neighbors, OR 1 water neighbor + island cliff waterfall!
  const isWater = def.roadPattern === "water";
  if (isWater && (waterNeighbors.length >= 2 || (waterNeighbors.length >= 1 && isOnRim))) {
    bonuses.push({
      id: "waterfront-promenade",
      name: "River Corridor",
      description: "Continuous waterway flowing across multiple blocks or cascading off the island rim",
      harmony: 6,
      population: 12,
      partnerKeys: keysOf(waterNeighbors),
    });
  }

  // 4. Grand Haussmann Axis (Grand Urban Axis):
  //    A Roundabout feeding ≥2 diagonal/tram/station avenues, OR a Diagonal/Tram linking a Roundabout/Station to a Hyper Civic landmark
  const isRotary = def.roadPattern === "roundabout";
  const isBoulevardOrTram = def.roadPattern === "diagonal" || type === "tram_avenue";
  const arterialNeighbors = neighbors.filter((n) => {
    const nd = getBuildingDef(n.type);
    return (
      nd.roadPattern === "diagonal" ||
      nd.roadPattern === "roundabout" ||
      n.type === "tram_avenue" ||
      n.type === "conservatory"
    );
  });
  const rotaryOrStationNeighbors = neighbors.filter(
    (n) => getBuildingDef(n.type).roadPattern === "roundabout" || n.type === "conservatory"
  );
  const hyperCivicNeighbors = neighbors.filter(
    (n) => n.category === "civic" && getBuildingDef(n.type).tier === "hyper"
  );
  if (
    (isRotary && arterialNeighbors.length >= 2) ||
    (isBoulevardOrTram && rotaryOrStationNeighbors.length > 0 && hyperCivicNeighbors.length > 0)
  ) {
    bonuses.push({
      id: "grand-axis",
      name: "Grand Haussmann Axis",
      description: "Monumental roundabouts and diagonal boulevards radiating across major landmarks",
      harmony: 7,
      population: 16,
      partnerKeys: keysOf(
        isRotary ? arterialNeighbors : [...rotaryOrStationNeighbors, ...hyperCivicNeighbors]
      ),
    });
  }

  // 5. Historic Enclave (Historic Quarter):
  //    Historic/old-town block bordered by ≥2 other historic blocks, OR flanking Cathedral/Abbey + ≥1 historic neighbor
  const isHistoricBlock = (bType: BuildingTypeId) => {
    const bd = getBuildingDef(bType);
    return (
      bd.roadPattern === "winding" ||
      bd.roadPattern === "culdesac" ||
      bType === "cottage" ||
      bType === "pocket_bakery" ||
      bType === "artisan_corner" ||
      bType === "vineyard_hamlet"
    );
  };
  const historicNeighbors = neighbors.filter((n) => isHistoricBlock(n.type));
  const sacredAnchors = neighbors.filter(
    (n) => n.type === "cathedral" || n.type === "cliff_monastery" || n.type === "hilltop_chapel"
  );
  if (
    isHistoricBlock(type) &&
    (historicNeighbors.length >= 2 || (sacredAnchors.length > 0 && historicNeighbors.length >= 1))
  ) {
    bonuses.push({
      id: "historic-quarter",
      name: "Historic Enclave",
      description: "Cohesive cluster of winding old-town alleys anchored by heritage architecture",
      harmony: 6,
      population: 12,
      partnerKeys: keysOf([...historicNeighbors, ...sacredAnchors]),
    });
  }

  // 6. Museum Mile (Cultural Axis):
  //    A Civic landmark touching BOTH another distinct Civic landmark AND a Park or Water block!
  const distinctCivics = civicNeighbors.filter((n) => n.type !== type);
  if (
    def.category === "civic" &&
    distinctCivics.length > 0 &&
    (natureNeighbors.length >= 1 || waterNeighbors.length >= 1)
  ) {
    bonuses.push({
      id: "cultural-axis",
      name: "Museum Mile",
      description: "Distinct civic landmarks linked alongside parks or waterfront promenades",
      harmony: 6,
      population: 12,
      partnerKeys: keysOf([...distinctCivics, ...natureNeighbors, ...waterNeighbors]),
    });
  }

  // 7. Grand Transit Hub:
  //    Grand Station or Tramway Avenue serving ≥3 urban blocks, OR directly linking Grand Station ↔ Tramway Avenue
  const railTramPartners = neighbors.filter(
    (n) =>
      (type === "conservatory" && n.type === "tram_avenue") ||
      (type === "tram_avenue" && n.type === "conservatory")
  );
  if (
    (type === "conservatory" || type === "tram_avenue") &&
    (urbanNeighbors.length >= 3 || railTramPartners.length > 0)
  ) {
    bonuses.push({
      id: "transit-hub",
      name: "Grand Transit Hub",
      description: "Rail and tram interchange energizing a dense urban district",
      harmony: 6,
      population: 18,
      partnerKeys: keysOf(urbanNeighbors.length >= 3 ? urbanNeighbors : railTramPartners),
    });
  }

  // 8. Plaza Mayor (Grand Square):
  //    Portico Square, Star Roundabout, or Triumphal Rotary framed on all 4 sides, OR bordered by ≥3 distinct categories!
  const distinctCategories = new Set(neighbors.map((n) => n.category)).size;
  if (
    (type === "fountain" || type === "roundabout_park" || type === "triumph_plaza") &&
    (neighbors.length === 4 || distinctCategories >= 3)
  ) {
    bonuses.push({
      id: "civic-plaza",
      name: "Plaza Mayor",
      description: "A grand civic square fully framed by diverse surrounding districts",
      harmony: 7,
      population: 14,
      partnerKeys: keysOf(neighbors),
    });
  }

  // 9. Skyline Crown (Metropolitan Core):
  //    Hyper-focus centerpiece completely surrounded on all 4 sides with ZERO adjacent ruins
  if (def.tier === "hyper" && neighbors.length === 4 && !hasAdjacentRuin) {
    bonuses.push({
      id: "metropolitan-core",
      name: "Skyline Crown",
      description: "Monumental hyper-focus landmark fully framed on all four sides",
      harmony: 8,
      population: 22,
      partnerKeys: keysOf(neighbors),
    });
  }

  // 10. Alpine Vista (Alpine Panorama):
  //     Hill/Mountain on the outer island rim bordering Water or another Peak,
  //     OR an interior Mountain bordering ≥2 distinct scenic tiles ({Mountain, Water, Nature})
  const isMountain = def.roadPattern === "mountain" || type === "aqueduct_valley";
  const scenicNeighbors = neighbors.filter((n) => {
    const nd = getBuildingDef(n.type);
    return (
      nd.roadPattern === "mountain" ||
      n.type === "aqueduct_valley" ||
      nd.roadPattern === "water" ||
      n.category === "nature"
    );
  });
  if (
    isMountain &&
    ((isOnRim && (mountainNeighbors.length >= 1 || waterNeighbors.length >= 1)) ||
      scenicNeighbors.length >= 2)
  ) {
    bonuses.push({
      id: "alpine-panorama",
      name: "Alpine Vista",
      description: "Mountain ridges crowning the island cliff or framing rivers and alpine woods",
      harmony: 7,
      population: 12,
      partnerKeys: keysOf(scenicNeighbors),
    });
  }

  // 11. Urban Renewal: Rebuilding directly on top of a halted/overgrown ruin parcel
  if (restoredFromRuin) {
    bonuses.push({
      id: "urban-renewal",
      name: "Urban Renewal",
      description: "Reclaimed an abandoned block through steady focus",
      harmony: 6,
      population: 10,
      partnerKeys: [],
    });
  }

  return bonuses;
}

/**
 * Returns gentle "one step away" synergy hints for hovering a plot with `type`,
 * helping players plan permanent layouts intuitively without clutter.
 */
export function evaluateNearSynergiesAt(
  grid: GridState,
  pos: Position,
  type: BuildingTypeId
): NearSynergyHint[] {
  if (isRuinType(type)) return [];
  const activeIds = new Set(evaluateSynergiesAt(grid, pos, type, false).map((s) => s.id));
  const def = getBuildingDef(type);
  const neighbors = getNeighbors(grid, pos).filter((n) => !isRuinType(n.type));
  const isOnRim =
    pos.row === 0 || pos.row === grid.size - 1 || pos.col === 0 || pos.col === grid.size - 1;

  // Count open adjacent slots (cannot be 1 step away if all sides are already filled)
  const maxSides =
    (pos.row > 0 ? 1 : 0) +
    (pos.row < grid.size - 1 ? 1 : 0) +
    (pos.col > 0 ? 1 : 0) +
    (pos.col < grid.size - 1 ? 1 : 0);
  if (neighbors.length >= maxSides) return [];

  const hints: NearSynergyHint[] = [];
  const natureCount = neighbors.filter((n) => n.category === "nature").length;
  const resCount = neighbors.filter((n) => n.category === "residential").length;
  const comCount = neighbors.filter((n) => n.category === "commerce").length;
  const civicCount = neighbors.filter((n) => n.category === "civic" && n.type !== type).length;
  const waterCount = neighbors.filter((n) => getBuildingDef(n.type).roadPattern === "water").length;
  const urbanCount = neighbors.filter((n) => n.category !== "nature").length;

  // River Corridor
  if (!activeIds.has("waterfront-promenade") && def.roadPattern === "water") {
    if ((isOnRim && waterCount === 0) || (!isOnRim && waterCount === 1)) {
      hints.push({ synergyId: "waterfront-promenade", need: "water" });
    }
  }

  // Garden Quarter
  if (!activeIds.has("parkside-living")) {
    if (def.category === "residential" && natureCount === 1) {
      hints.push({ synergyId: "parkside-living", need: "nature" });
    } else if (def.category === "nature" && urbanCount === 2) {
      hints.push({ synergyId: "parkside-living", need: "any" });
    }
  }

  // Market Spine
  if (!activeIds.has("commercial-spine") && def.category === "commerce") {
    const hasCivicAnchor = neighbors.some(
      (n) =>
        n.category === "civic" ||
        n.type === "fountain" ||
        n.type === "roundabout_park" ||
        n.type === "tram_avenue"
    );
    if (resCount >= 1 && !hasCivicAnchor) {
      hints.push({ synergyId: "commercial-spine", need: "civic" });
    } else if (hasCivicAnchor && resCount === 0) {
      hints.push({ synergyId: "commercial-spine", need: "residential" });
    } else if (comCount === 1) {
      hints.push({ synergyId: "commercial-spine", need: "commerce" });
    }
  }

  // Alpine Vista
  const isMountain = def.roadPattern === "mountain" || type === "aqueduct_valley";
  if (!activeIds.has("alpine-panorama") && isMountain) {
    const scenicCount = neighbors.filter((n) => {
      const nd = getBuildingDef(n.type);
      return (
        nd.roadPattern === "mountain" ||
        n.type === "aqueduct_valley" ||
        nd.roadPattern === "water" ||
        n.category === "nature"
      );
    }).length;
    if ((isOnRim && scenicCount === 0) || (!isOnRim && scenicCount === 1)) {
      hints.push({ synergyId: "alpine-panorama", need: isOnRim ? "water" : "scenic" });
    }
  }

  // Cultural Walk
  if (!activeIds.has("cultural-axis") && def.category === "civic") {
    if (civicCount >= 1 && natureCount === 0 && waterCount === 0) {
      hints.push({ synergyId: "cultural-axis", need: "nature" });
    } else if (civicCount === 0 && (natureCount >= 1 || waterCount >= 1)) {
      hints.push({ synergyId: "cultural-axis", need: "civic" });
    }
  }

  // Plaza Mayor
  if (
    !activeIds.has("civic-plaza") &&
    (type === "fountain" || type === "roundabout_park" || type === "triumph_plaza") &&
    neighbors.length === 3
  ) {
    hints.push({ synergyId: "civic-plaza", need: "any" });
  }

  return hints.slice(0, 1);
}

export interface SynergyRuleMeta {
  id: string;
  name: string;
  harmony: number;
  population: number;
}

export const SYNERGY_RULES_CATALOG: SynergyRuleMeta[] = [
  { id: "parkside-living", name: "Garden Quarter", harmony: 5, population: 10 },
  { id: "commercial-spine", name: "Market Spine", harmony: 5, population: 12 },
  { id: "waterfront-promenade", name: "River Corridor", harmony: 6, population: 12 },
  { id: "grand-axis", name: "Grand Haussmann Axis", harmony: 7, population: 16 },
  { id: "historic-quarter", name: "Historic Enclave", harmony: 6, population: 12 },
  { id: "cultural-axis", name: "Museum Mile", harmony: 6, population: 12 },
  { id: "transit-hub", name: "Grand Transit Hub", harmony: 6, population: 18 },
  { id: "civic-plaza", name: "Plaza Mayor", harmony: 7, population: 14 },
  { id: "metropolitan-core", name: "Skyline Crown", harmony: 8, population: 22 },
  { id: "alpine-panorama", name: "Alpine Vista", harmony: 7, population: 12 },
  { id: "urban-renewal", name: "Urban Renewal", harmony: 6, population: 10 },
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

export function resolveHarmonyTier(
  harmony: number,
  buildingCount: number,
  ruinCount: number,
  distinctSynergyTypes = 0
): { tier: HarmonyTierId; level: number; avg: number } {
  const totalParcels = buildingCount + ruinCount;
  if (totalParcels === 0) {
    return { tier: "dormant", level: 0, avg: 0 };
  }
  const avg = harmony / totalParcels;
  // Ruins weigh down urban harmony; Idyllic (V) requires 0 ruins + ≥4 distinct synergy types + high avg!
  if (avg < 4.5 || (ruinCount >= 2 && avg < 7)) {
    return { tier: "strained", level: 1, avg };
  }
  if (avg < 7.8) {
    return { tier: "calm", level: 2, avg };
  }
  if (avg < 11.2) {
    return { tier: "balanced", level: 3, avg };
  }
  if (avg < 14.5 || ruinCount > 0 || distinctSynergyTypes < 4) {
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
  const distinctSynergyIds = new Set<string>();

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
        distinctSynergyIds.add(s.id);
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
    ruinCount,
    distinctSynergyIds.size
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
