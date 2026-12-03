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
  // ── Micro (7) ──────────────────────────────────────────────────────────────
  park:             { N: "park",  E: "park",  S: "park",  W: "park" },
  fountain:         { N: "block", E: "block", S: "block", W: "block" },
  gazebo:           { N: "park",  E: "park",  S: "park",  W: "park" },
  roundabout_park:  { N: "road",  E: "road",  S: "road",  W: "road" },
  river_promenade:  { N: "park",  E: "water", S: "park",  W: "water" },
  botanical_meadow: { N: "park",  E: "park",  S: "park",  W: "park" },
  cemetery_garden:  { N: "park",  E: "park",  S: "park",  W: "park" },

  // ── Standard (8) ───────────────────────────────────────────────────────────
  cottage:          { N: "block", E: "road",  S: "block", W: "road" },
  cafe:             { N: "road",  E: "block", S: "road",  W: "block" },
  bookshop:         { N: "park",  E: "park",  S: "park",  W: "park" },
  winding_lane:     { N: "road",  E: "block", S: "road",  W: "block" },
  diagonal_row:     { N: "block", E: "road",  S: "road",  W: "block" }, // Diagonal S ↔ E tangent link!
  culdesac_mews:    { N: "park",  E: "park",  S: "road",  W: "park" },
  vineyard_hamlet:  { N: "park",  E: "road",  S: "park",  W: "road" },
  artisan_corner:   { N: "block", E: "road",  S: "road",  W: "block" }, // Sweeping 90° bend S ↔ E!

  // ── Deep Work (8) ──────────────────────────────────────────────────────────
  townhouse:        { N: "block", E: "block", S: "block", W: "block" },
  bakery:           { N: "block", E: "water", S: "block", W: "water" }, // Canal W ↔ E!
  library:          { N: "block", E: "block", S: "road",  W: "block" },
  clocktower:       { N: "block", E: "block", S: "block", W: "block" },
  grand_boulevard:  { N: "block", E: "road",  S: "road",  W: "block" }, // Haussmann diagonal S ↔ E!
  tram_avenue:      { N: "road",  E: "block", S: "road",  W: "block" }, // Tramway N ↔ S!
  harbor_basin:     { N: "road",  E: "water", S: "water", W: "road" },  // Water E & S, quay road N & W!
  civic_hospital:   { N: "block", E: "block", S: "road",  W: "block" },

  // ── Hyper-Focus (7) ────────────────────────────────────────────────────────
  spire:            { N: "block", E: "block", S: "block", W: "block" },
  cathedral:        { N: "block", E: "block", S: "road",  W: "block" },
  observatory:      { N: "park",  E: "road",  S: "road",  W: "park" },
  conservatory:     { N: "road",  E: "block", S: "road",  W: "block" },
  triumph_plaza:    { N: "road",  E: "road",  S: "road",  W: "road" },
  opera_district:   { N: "block", E: "road",  S: "road",  W: "block" }, // Grand diagonal S ↔ E!
  citadel_terrace:  { N: "block", E: "block", S: "road",  W: "block" },

  // ── Penalty / Unfinished (2) ───────────────────────────────────────────────
  scaffold:         { N: "block", E: "block", S: "block", W: "block" },
  ruins:            { N: "park",  E: "park",  S: "park",  W: "park" },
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

/**
 * Resolves full local neighbor context (edge resolutions + which sides have active perimeter avenues)
 * so every 3D neighborhood block seamlessly adapts its internal roads, driveways, and gates to its surroundings!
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
      const sockA = mySockets[dir];
      const sockB = getWorldSockets(nb.type, nb.variant)[opposite];
      if (sockA === "water" || sockB === "water") continue;
      if (sockA === "park" && sockB === "park") continue;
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

/**
 * Resolves exact topological connections on all 4 sides of a block at `pos` in `grid`.
 * Guarantees:
 *   - Water NEVER spills into asphalt roads (becomes a stone bridge, basin cap, or cliff waterfall).
 *   - Roads NEVER end abruptly in empty space (terminate in a paved turnaround/overlook plaza).
 *   - Roundabouts only emit spokes toward connected edges!
 */
export function resolveWorldEdges(
  grid: GridState,
  pos: Position,
  type: BuildingTypeId,
  variant: number
): ResolvedEdges {
  const sockets = getWorldSockets(type, variant);
  const result: ResolvedEdges = { N: "none", E: "none", S: "none", W: "none" };

  for (const dir of CARDINALS) {
    const mySock = sockets[dir];
    const { dr, dc, opposite } = DIR_DELTA[dir];
    const nr = pos.row + dr;
    const nc = pos.col + dc;
    const outOfBounds = nr < 0 || nr >= grid.size || nc < 0 || nc >= grid.size;
    const neighbor = outOfBounds ? null : grid.cells[`${nr},${nc}`] ?? null;
    const neighborSock: SocketKind | null =
      neighbor && !isRuinType(neighbor.type)
        ? getWorldSockets(neighbor.type, neighbor.variant)[opposite]
        : null;

    if (mySock === "water") {
      if (outOfBounds) {
        result[dir] = "waterfall";
      } else if (!neighbor) {
        result[dir] = "water-cap";
      } else if (neighborSock === "water") {
        result[dir] = "water-link";
      } else {
        // Neighbor is urban/road/park — finish cleanly in a stone weir/culvert basin, NEVER asphalt!
        result[dir] = "water-cap";
      }
    } else if (mySock === "road") {
      if (!neighbor || isRuinType(neighbor.type)) {
        result[dir] = "culdesac";
      } else if (neighborSock === "water") {
        // Road approaches a waterway → stone bridge abutment!
        result[dir] = "bridge";
      } else {
        // Road connects to road, block, or park entrance
        result[dir] = "road-link";
      }
    } else if (mySock === "block") {
      if (neighbor && !isRuinType(neighbor.type) && neighborSock !== "water") {
        result[dir] = neighborSock === "road" ? "road-link" : "none";
      } else {
        result[dir] = "none";
      }
    } else {
      result[dir] = "none";
    }
  }

  return result;
}

/**
 * Checks whether an outer perimeter avenue segment between two adjacent cells is valid.
 * RULE: Never draw an asphalt avenue between two cells if EITHER shared edge is a waterway ("water")!
 * And only draw an avenue if both cells are non-ruin AND at least one side isn't pure park-to-park.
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

  const sockA = getWorldSockets(a.type, a.variant)[dir];
  const sockB = getWorldSockets(b.type, b.variant)[opposite];

  // Water ↔ Water: continuous waterway channel across the boundary (ZERO asphalt!)
  if (sockA === "water" && sockB === "water") {
    return "water-channel";
  }

  // Water ↔ Road/Block: never cut water with an ugly outer avenue strip; bridge if road meets water
  if (sockA === "water" || sockB === "water") {
    return sockA === "road" || sockB === "road" ? "bridge" : "none";
  }

  // Park ↔ Park: lush continuous green park, no asphalt road between two parks!
  if (sockA === "park" && sockB === "park") {
    return "none";
  }

  // Road ↔ Road / Block / Park: clean connecting avenue segment!
  if (sockA === "road" || sockB === "road") {
    return "avenue";
  }

  // Block ↔ Block: subtle connecting urban street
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
