import { BuildingTypeId, GridState, Position } from "./types";
import { isRuinType } from "./buildings";

export type Cardinal = "N" | "E" | "S" | "W";
export type SocketKind = "road" | "water" | "park" | "block";

export interface BlockSockets {
  N: SocketKind;
  E: SocketKind;
  S: SocketKind;
  W: SocketKind;
}

export type EdgeResolution =
  | "none"
  | "road-link"   // Seamless road/avenue connection to neighbor
  | "water-link"  // Seamless river/canal connection to neighbor
  | "bridge"      // Road meeting water or water crossing under road
  | "waterfall"   // Water reaching outer edge of the floating island!
  | "water-cap"   // Water terminating cleanly in a stone basin/spring on empty interior grass
  | "culdesac";   // Road terminating cleanly in a paved turnaround/overlook plaza

export interface ResolvedEdges {
  N: EdgeResolution;
  E: EdgeResolution;
  S: EdgeResolution;
  W: EdgeResolution;
}

export interface LocalAvenueFlags {
  N: boolean;
  E: boolean;
  S: boolean;
  W: boolean;
}

export interface BlockContext {
  edges: ResolvedEdges;
  /** True on each local side where a perimeter avenue runs along the boundary! */
  hasAvenue: LocalAvenueFlags;
}

export const DEFAULT_BLOCK_CONTEXT: BlockContext = {
  edges: { N: "none", E: "none", S: "none", W: "none" },
  hasAvenue: { N: false, E: false, S: false, W: false },
};

const CARDINALS: Cardinal[] = ["N", "E", "S", "W"];

const DIR_DELTA: Record<Cardinal, { dr: number; dc: number; opposite: Cardinal }> = {
  N: { dr: -1, dc: 0, opposite: "S" },
  E: { dr: 0, dc: 1, opposite: "W" },
  S: { dr: 1, dc: 0, opposite: "N" },
  W: { dr: 0, dc: -1, opposite: "E" },
};

/**
 * Base (variant = 0) N/E/S/W edge sockets for all 32 blocks.
 * Coordinate convention in Three.js:
 *   N = -Z (row - 1), E = +X (col + 1), S = +Z (row + 1), W = -X (col - 1)
 */
export const BASE_SOCKETS: Record<BuildingTypeId, BlockSockets> = {
  // ── Micro (10) ─────────────────────────────────────────────────────────────
  park:              { N: "park",  E: "park",  S: "park",  W: "park" },
  fountain:          { N: "block", E: "block", S: "block", W: "block" },
  gazebo:            { N: "park",  E: "park",  S: "park",  W: "park" },
  roundabout_park:   { N: "road",  E: "road",  S: "road",  W: "road" },
  river_promenade:   { N: "park",  E: "water", S: "park",  W: "water" },
  botanical_meadow:  { N: "park",  E: "park",  S: "park",  W: "park" },
  pocket_bakery:     { N: "block", E: "block", S: "road",  W: "block" },
  cemetery_garden:   { N: "park",  E: "park",  S: "park",  W: "park" },
  pine_knoll:        { N: "park",  E: "park",  S: "park",  W: "park" },
  hilltop_chapel:    { N: "park",  E: "park",  S: "road",  W: "park" },

  // ── Standard (10) ──────────────────────────────────────────────────────────
  cottage:           { N: "block", E: "road",  S: "block", W: "road" },
  cafe:              { N: "road",  E: "block", S: "road",  W: "block" },
  bookshop:          { N: "park",  E: "park",  S: "park",  W: "park" },
  winding_lane:      { N: "road",  E: "block", S: "road",  W: "block" },
  diagonal_row:      { N: "block", E: "road",  S: "road",  W: "block" },
  culdesac_mews:     { N: "park",  E: "park",  S: "road",  W: "park" },
  vineyard_hamlet:   { N: "park",  E: "road",  S: "park",  W: "road" },
  artisan_corner:    { N: "block", E: "road",  S: "road",  W: "block" },
  millstream_hamlet: { N: "block", E: "water", S: "block", W: "water" },
  mountain_hamlet:   { N: "park",  E: "park",  S: "road",  W: "park" },

  // ── Deep Work (10) ─────────────────────────────────────────────────────────
  townhouse:         { N: "block", E: "block", S: "block", W: "block" },
  bakery:            { N: "block", E: "water", S: "block", W: "water" },
  library:           { N: "block", E: "block", S: "road",  W: "block" },
  clocktower:        { N: "block", E: "block", S: "block", W: "block" },
  grand_boulevard:   { N: "block", E: "road",  S: "road",  W: "block" },
  tram_avenue:       { N: "road",  E: "block", S: "road",  W: "block" },
  civic_hospital:    { N: "block", E: "block", S: "road",  W: "block" },
  harbor_basin:      { N: "road",  E: "water", S: "water", W: "road" },
  cliff_monastery:   { N: "park",  E: "park",  S: "road",  W: "park" },
  aqueduct_valley:   { N: "park",  E: "water", S: "park",  W: "water" },

  // ── Hyper-Focus (10) ───────────────────────────────────────────────────────
  spire:             { N: "block", E: "block", S: "block", W: "block" },
  cathedral:         { N: "block", E: "block", S: "road",  W: "block" },
  observatory:       { N: "park",  E: "road",  S: "road",  W: "park" },
  conservatory:      { N: "road",  E: "block", S: "road",  W: "block" },
  triumph_plaza:     { N: "road",  E: "road",  S: "road",  W: "road" },
  opera_district:    { N: "block", E: "road",  S: "road",  W: "block" },
  citadel_terrace:   { N: "block", E: "block", S: "road",  W: "block" },
  water_palace:      { N: "block", E: "water", S: "water", W: "water" },
  alpine_funicular:  { N: "park",  E: "park",  S: "road",  W: "park" },
  alpine_castle:     { N: "park",  E: "park",  S: "road",  W: "park" },

  // ── Penalty / Unfinished (2) ───────────────────────────────────────────────
  scaffold:          { N: "block", E: "block", S: "block", W: "block" },
  ruins:             { N: "park",  E: "park",  S: "park",  W: "park" },
};

/**
 * Rotates base sockets matching Three.js `group.rotation.y = variant * (Math.PI / 2)`.
 * In Three.js (+X right, +Z south, +Y up), positive Y rotation (+90° CCW from above) maps:
 *   local +X (E) → world -Z (N)
 *   local -Z (N) → world -X (W)
 *   local -X (W) → world +Z (S)
 *   local +Z (S) → world +X (E)
 */
export function getWorldSockets(type: BuildingTypeId, variant: number): BlockSockets {
  const base = BASE_SOCKETS[type];
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) return { ...base };
  if (v === 1) return { N: base.E, W: base.N, S: base.W, E: base.S };
  if (v === 2) return { N: base.S, E: base.W, S: base.N, W: base.E };
  return { N: base.W, E: base.N, S: base.E, W: base.S };
}

/**
 * Converts world-space resolved edges back into the block's LOCAL unrotated coordinates
 * so 3D mesh builders can inspect `localEdges.N / E / S / W` directly!
 */
export function worldEdgesToLocal(world: ResolvedEdges, variant: number): ResolvedEdges {
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) return { ...world };
  if (v === 1) return { E: world.N, N: world.W, W: world.S, S: world.E };
  if (v === 2) return { S: world.N, W: world.E, N: world.S, E: world.W };
  return { W: world.N, N: world.E, E: world.S, S: world.W };
}

function worldFlagsToLocal(world: LocalAvenueFlags, variant: number): LocalAvenueFlags {
  const v = ((variant % 4) + 4) % 4;
  if (v === 0) return { ...world };
  if (v === 1) return { E: world.N, N: world.W, W: world.S, S: world.E };
  if (v === 2) return { S: world.N, W: world.E, N: world.S, E: world.W };
  return { W: world.N, N: world.E, E: world.S, S: world.W };
}

/** True for any hydrological block across all 4 tiers (rivers, millstream, canals, gorge, harbor & royal lagoon) */
export function isWaterBlock(type: BuildingTypeId): boolean {
  return (
    type === "river_promenade" ||
    type === "millstream_hamlet" ||
    type === "bakery" ||
    type === "harbor_basin" ||
    type === "aqueduct_valley" ||
    type === "water_palace"
  );
}

/** True for natural meadow-bank water blocks whose seams should bridge with grass banks */
export function isNaturalWaterBlock(type: BuildingTypeId): boolean {
  return type === "river_promenade" || type === "millstream_hamlet" || type === "aqueduct_valley";
}

/**
 * Resolves full local neighbor context (edge resolutions + which sides have active perimeter avenues)
 * so every 3D neighborhood block seamlessly adapts its internal roads, driveways, rivers, and canals!
 */
export function resolveLocalBlockContext(
  grid: GridState,
  pos: Position,
  type: BuildingTypeId,
  variant: number
): BlockContext {
  const worldEdges = resolveWorldEdges(grid, pos, type, variant);
  const mySockets = getWorldSockets(type, variant);
  const worldAvenues: LocalAvenueFlags = { N: false, E: false, S: false, W: false };

  if (!isRuinType(type)) {
    for (const dir of CARDINALS) {
      const { dr, dc, opposite } = DIR_DELTA[dir];
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      if (nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size) continue;
      const nb = grid.cells[`${nr},${nc}`];
      if (!nb || isRuinType(nb.type)) continue;

      // Water ↔ Water: continuous waterway channel (ZERO asphalt avenue!)
      if (isWaterBlock(type) && isWaterBlock(nb.type)) continue;

      // Natural river park ↔ pure park: lush continuous parkland (no asphalt dividing two parks)
      const sockA = mySockets[dir];
      const sockB = getWorldSockets(nb.type, nb.variant)[opposite];
      const aIsPark = sockA === "park" || type === "river_promenade";
      const bIsPark = sockB === "park" || nb.type === "river_promenade";
      if (aIsPark && bIsPark && (type === "river_promenade" || nb.type === "river_promenade" || (sockA === "park" && sockB === "park"))) {
        continue;
      }

      worldAvenues[dir] = true;
    }
  }

  return {
    edges: worldEdgesToLocal(worldEdges, variant),
    hasAvenue: worldFlagsToLocal(worldAvenues, variant),
  };
}

/** True when a local side connects seamlessly into a neighboring road, avenue, or bridge */
export function edgeConnectsRoad(ctx: BlockContext, dir: Cardinal): boolean {
  const r = ctx.edges[dir];
  return r === "road-link" || r === "bridge" || ctx.hasAvenue[dir];
}

/** Returns all local cardinal sides where water flows out of this block (neighboring water or cliff waterfall) */
export function getActiveWaterDirs(ctx: BlockContext): Cardinal[] {
  return CARDINALS.filter((d) => ctx.edges[d] === "water-link" || ctx.edges[d] === "waterfall");
}

/**
 * Resolves exact topological connections on all 4 sides of a block at `pos` in `grid`.
 * Townscaper-style adaptive hydrology guarantees:
 *   - Water blocks dynamically route channels ONLY toward neighboring water blocks ("water-link")
 *     or the island cliff rim ("waterfall") — water NEVER crashes into roads or buildings!
 *   - Isolated water blocks become natural ponds/reflecting basins; 1-rim blocks become spring-fed
 *     streams; 2-way blocks auto-bend (straight or 90° L); 3/4-way blocks form confluences!
 *   - Roads NEVER end abruptly in empty space (terminate in rounded curbed turnaround bulbs).
 */
export function resolveWorldEdges(
  grid: GridState,
  pos: Position,
  type: BuildingTypeId,
  variant: number
): ResolvedEdges {
  const sockets = getWorldSockets(type, variant);
  const result: ResolvedEdges = { N: "none", E: "none", S: "none", W: "none" };

  if (isWaterBlock(type)) {
    const rimDirs: Cardinal[] = [];
    const waterNeighbors: Cardinal[] = [];

    for (const dir of CARDINALS) {
      const { dr, dc } = DIR_DELTA[dir];
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      const outOfBounds = nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size;
      if (outOfBounds) {
        rimDirs.push(dir);
        continue;
      }
      const neighbor = grid.cells[`${nr},${nc}`] ?? null;
      if (neighbor && !isRuinType(neighbor.type) && isWaterBlock(neighbor.type)) {
        result[dir] = "water-link";
        waterNeighbors.push(dir);
      } else if (neighbor && !isRuinType(neighbor.type) && sockets[dir] === "road") {
        // Harbor quay roads can still connect cleanly to bordering avenues on non-water edges
        result[dir] = "road-link";
      }
    }

    // Choose at most ONE cliff waterfall in island corners so streams flow cleanly instead of forking awkwardly
    if (rimDirs.length === 1) {
      result[rimDirs[0]] = "waterfall";
    } else if (rimDirs.length >= 2) {
      // Prefer a rim directly opposite a water neighbor (straight flow), else front-facing S or E cliff
      const oppositeMatch = rimDirs.find((rd) =>
        waterNeighbors.includes(DIR_DELTA[rd].opposite)
      );
      const chosen =
        oppositeMatch ??
        rimDirs.find((rd) => rd === "S" || rd === "E") ??
        rimDirs[0];
      result[chosen] = "waterfall";
    }

    return result;
  }

  for (const dir of CARDINALS) {
    const mySock = sockets[dir];
    const { dr, dc, opposite } = DIR_DELTA[dir];
    const nr = pos.row + dr;
    const nc = pos.col + dc;
    const outOfBounds = nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size;
    const neighbor = outOfBounds ? null : grid.cells[`${nr},${nc}`] ?? null;
    const neighborIsValid = Boolean(neighbor && !isRuinType(neighbor.type));
    const neighborSock: SocketKind | null =
      neighborIsValid && neighbor
        ? getWorldSockets(neighbor.type, neighbor.variant)[opposite]
        : null;

    if (mySock === "road") {
      if (!neighborIsValid) {
        result[dir] = "culdesac";
      } else {
        // Connects cleanly into the bordering perimeter avenue alongside any urban/waterfront block
        result[dir] = "road-link";
      }
    } else if (mySock === "block") {
      result[dir] = neighborIsValid && neighborSock === "road" ? "road-link" : "none";
    } else {
      result[dir] = "none";
    }
  }

  return result;
}

/**
 * Resolves what occupies the boundary seam between two adjacent cells:
 *  - WaterBlock ↔ WaterBlock → "water-channel" (continuous sunken waterway, ZERO asphalt!)
 *  - Park / RiversidePark ↔ Park → "none" (continuous green meadow parkland!)
 *  - Everything else between two valid non-ruin blocks → "avenue" (clean city boulevard!)
 */
export function getBoundaryLinkType(
  grid: GridState,
  pos: Position,
  dir: "E" | "S"
): "none" | "avenue" | "water-channel" | "bridge" {
  const a = grid.cells[`${pos.row},${pos.col}`];
  if (!a || isRuinType(a.type)) return "none";

  const { dr, dc, opposite } = DIR_DELTA[dir];
  const nr = pos.row + dr;
  const nc = pos.col + dc;
  if (nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size) return "none";

  const b = grid.cells[`${nr},${nc}`];
  if (!b || isRuinType(b.type)) return "none";

  // Water ↔ Water: continuous uninterrupted sunken waterway channel (ZERO asphalt!)
  if (isWaterBlock(a.type) && isWaterBlock(b.type)) {
    return "water-channel";
  }

  const sockA = getWorldSockets(a.type, a.variant)[dir];
  const sockB = getWorldSockets(b.type, b.variant)[opposite];

  // Park / Riverside Park ↔ Park: lush continuous green park, no asphalt dividing two parks
  const aIsPark = sockA === "park" || a.type === "river_promenade";
  const bIsPark = sockB === "park" || b.type === "river_promenade";
  if (aIsPark && bIsPark) {
    return "none";
  }

  // Urban / Waterfront / Road ↔ Urban / Waterfront / Road: crisp European perimeter avenue!
  return "avenue";
}

/**
 * Automatically selects the best 90° orientation (0..3) for placing `type` at `pos`
 * so rivers align with neighboring rivers/cliffs and roads align with neighboring roads!
 */
export function findBestOrientation(
  grid: GridState,
  pos: Position,
  type: BuildingTypeId
): number {
  let bestVariant = 0;
  let bestScore = -Infinity;

  for (let v = 0; v < 4; v++) {
    const sockets = getWorldSockets(type, v);
    let score = 0;

    for (const dir of CARDINALS) {
      const s = sockets[dir];
      const { dr, dc, opposite } = DIR_DELTA[dir];
      const nr = pos.row + dr;
      const nc = pos.col + dc;
      const out = nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size;
      const nb = out ? null : grid.cells[`${nr},${nc}`] ?? null;
      const nbSock = nb && !isRuinType(nb.type) ? getWorldSockets(nb.type, nb.variant)[opposite] : null;

      if (s === "water") {
        if (nbSock === "water") score += 20;      // Highest priority: link waterways!
        else if (out) score += 6;                 // Great: waterfall off the floating cliff!
        else if (nbSock === "road") score -= 8;   // Avoid pointing water straight into a road
        else if (nbSock === "block") score -= 4;
      } else if (s === "road") {
        if (nbSock === "road") score += 14;       // Seamless street-to-street link!
        else if (nbSock === "block") score += 5;  // Connects nicely to neighboring block
        else if (nbSock === "water") score -= 6;
        else if (out) score -= 2;                 // Prefer roads facing inward rather than off cliff
      } else if (s === "park" && nbSock === "park") {
        score += 4;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestVariant = v;
    }
  }

  return bestVariant;
}
