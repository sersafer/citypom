import { CharterId, CityMetrics, GridState, IslandCharters, Locale } from "./types";
import { isRuinType } from "./buildings";
import { getActiveSynergyCounts, getNeighbors } from "./gameLogic";
import { isWaterBlock } from "./topology";

export const MAX_ACTIVE_CHARTERS = 2;
export const MAX_REROLL_TOKENS = 3;

export interface CharterDefinition {
  id: CharterId;
  enTitle: string;
  esTitle: string;
  enDesc: string;
  esDesc: string;
  check: (grid: GridState, metrics: CityMetrics, activeSyn: Record<string, number>) => boolean;
}

function getLongestWaterChain(grid: GridState): number {
  const waterCells = Object.values(grid.cells).filter(
    (b) => !isRuinType(b.type) && isWaterBlock(b.type)
  );
  if (waterCells.length === 0) return 0;

  let longest = 0;
  const visited = new Set<string>();
  for (const start of waterCells) {
    const startKey = `${start.position.row},${start.position.col}`;
    if (visited.has(startKey)) continue;
    let count = 0;
    const queue = [start];
    visited.add(startKey);
    while (queue.length > 0) {
      const curr = queue.shift()!;
      count++;
      for (const nb of getNeighbors(grid, curr.position)) {
        const nk = `${nb.position.row},${nb.position.col}`;
        if (!visited.has(nk) && !isRuinType(nb.type) && isWaterBlock(nb.type)) {
          visited.add(nk);
          queue.push(nb);
        }
      }
    }
    if (count > longest) longest = count;
  }
  return longest;
}

function hasWaterChainOfLength(grid: GridState, targetLen: number): boolean {
  return getLongestWaterChain(grid) >= targetLen;
}

function hasCliffWaterfall(grid: GridState): boolean {
  for (const b of Object.values(grid.cells)) {
    if (isRuinType(b.type) || !isWaterBlock(b.type)) continue;
    const { row, col } = b.position;
    if (row === 0 || row === grid.size - 1 || col === 0 || col === grid.size - 1) {
      return true;
    }
  }
  return false;
}

export const CHARTER_CATALOG: CharterDefinition[] = [
  {
    id: "first-synergy",
    enTitle: "First Good Neighbors",
    esTitle: "Primeros buenos vecinos",
    enDesc: "Spark any urban synergy on your island.",
    esDesc: "Despierta cualquier sinergia urbana en tu isla.",
    check: (_grid, _metrics, syn) => Object.keys(syn).length >= 1,
  },
  {
    id: "cliff-waterfall",
    enTitle: "Edge of the Sky",
    esTitle: "Salto al vacío",
    enDesc: "Place a waterway along the outer cliff rim to open a waterfall.",
    esDesc: "Coloca un barrio de agua en el borde de la isla para abrir una cascada.",
    check: (grid) => hasCliffWaterfall(grid),
  },
  {
    id: "garden-enclave",
    enTitle: "Leafy Sanctuary",
    esTitle: "Pulmón de barrio",
    enDesc: "Activate the Garden Quarter synergy with parks and homes.",
    esDesc: "Activa la sinergia Barrio Jardín enlazando parques y viviendas.",
    check: (_grid, _metrics, syn) => (syn["parkside-living"] ?? 0) >= 1,
  },
  {
    id: "market-life",
    enTitle: "Morning Market",
    esTitle: "Mañana de mercado",
    enDesc: "Activate Lively High Street with neighboring shops or civic anchors.",
    esDesc: "Activa Calle con Vida uniendo comercios con viviendas o hitos cívicos.",
    check: (_grid, _metrics, syn) => (syn["commercial-spine"] ?? 0) >= 1,
  },
  {
    id: "river-course",
    enTitle: "Flowing Course",
    esTitle: "Cauce continuo",
    enDesc: "Connect 3 waterway blocks into one uninterrupted river or canal.",
    esDesc: "Conecta 3 bloques de agua en un mismo río o canal continuo.",
    check: (grid) => hasWaterChainOfLength(grid, 3),
  },
  {
    id: "historic-cluster",
    enTitle: "Old Stone Heart",
    esTitle: "Corazón de piedra",
    enDesc: "Form an Old Town Heart synergy with winding lanes or chapels.",
    esDesc: "Forma la sinergia Casco Antiguo con callejuelas o templos históricos.",
    check: (_grid, _metrics, syn) => (syn["historic-quarter"] ?? 0) >= 1,
  },
  {
    id: "alpine-vista",
    enTitle: "Highland Outlook",
    esTitle: "Mirador de altura",
    enDesc: "Activate Alpine Overlook by pairing peaks with water, woods, or the rim.",
    esDesc: "Activa Balcón de las Cumbres combinando montes con agua, parques o el borde.",
    check: (_grid, _metrics, syn) => (syn["alpine-panorama"] ?? 0) >= 1,
  },
  {
    id: "harmony-lively",
    enTitle: "Lively Town",
    esTitle: "Pulso alegre",
    enDesc: "Raise your island's Harmony to Lively (III) or higher.",
    esDesc: "Eleva la Armonía de tu isla hasta Alegre (III) o superior.",
    check: (_grid, metrics) => metrics.harmonyLevel >= 3,
  },
  {
    id: "framed-square",
    enTitle: "Town Gathering",
    esTitle: "Plaza arropada",
    enDesc: "Activate Heart of Town around a Portico Square or roundabout.",
    esDesc: "Activa Plaza Mayor rodeando una Plaza Porticada o glorieta.",
    check: (_grid, _metrics, syn) => (syn["civic-plaza"] ?? 0) >= 1,
  },
  {
    id: "cultural-walk",
    enTitle: "Boulevard of Arts",
    esTitle: "Paseo cultural",
    enDesc: "Activate Cultural Walk with two civic landmarks beside greenery or water.",
    esDesc: "Activa Paseo de las Artes con dos hitos cívicos junto a parque o agua.",
    check: (_grid, _metrics, syn) => (syn["cultural-axis"] ?? 0) >= 1,
  },
  {
    id: "transit-link",
    enTitle: "Sound of the Bell",
    esTitle: "Campanilla del tranvía",
    enDesc: "Activate Crossroads Hub with Grand Station or Tramway Avenue.",
    esDesc: "Activa Cruce de Caminos con la Gran Estación o la Avenida del Tranvía.",
    check: (_grid, _metrics, syn) => (syn["transit-hub"] ?? 0) >= 1,
  },
  {
    id: "harmony-radiant",
    enTitle: "Radiant Isle",
    esTitle: "Isla radiante",
    enDesc: "Reach Radiant (IV) or Storybook (V) island Harmony with zero ruins.",
    esDesc: "Alcanza Armonía Radiante (IV) o De cuento (V) sin ninguna ruina.",
    check: (_grid, metrics) => metrics.harmonyLevel >= 4 && metrics.ruinCount === 0,
  },
];

const CHARTER_MAP = new Map<CharterId, CharterDefinition>(
  CHARTER_CATALOG.map((c) => [c.id, c])
);

export function getCharterDef(id: CharterId): CharterDefinition {
  return CHARTER_MAP.get(id) ?? CHARTER_CATALOG[0];
}

export function getLocalizedCharter(id: CharterId, locale: Locale) {
  const def = getCharterDef(id);
  return {
    id: def.id,
    title: locale === "es" ? def.esTitle : def.enTitle,
    desc: locale === "es" ? def.esDesc : def.enDesc,
  };
}

const ROMAN_LEVELS = ["0", "I", "II", "III", "IV", "V"] as const;

export function getCharterProgress(
  id: CharterId,
  grid: GridState,
  metrics: CityMetrics,
  locale: Locale
): string | null {
  if (id === "river-course") {
    const chain = Math.min(3, getLongestWaterChain(grid));
    return `${chain}/3`;
  }
  if (id === "harmony-lively") {
    const cur = ROMAN_LEVELS[Math.max(0, Math.min(5, metrics.harmonyLevel))];
    return `${cur} / III`;
  }
  if (id === "harmony-radiant") {
    const cur = ROMAN_LEVELS[Math.max(0, Math.min(5, metrics.harmonyLevel))];
    if (metrics.ruinCount > 0) {
      return `${cur} / IV · ${metrics.ruinCount} ${locale === "es" ? (metrics.ruinCount === 1 ? "ruina" : "ruinas") : metrics.ruinCount === 1 ? "ruin" : "ruins"}`;
    }
    return `${cur} / IV`;
  }
  return null;
}

export function createInitialCharters(): IslandCharters {
  return {
    active: ["first-synergy", "cliff-waterfall"],
    completed: [],
    rerollTokens: 0,
  };
}

/**
 * Evaluates active Council Charters against the current island.
 * Any completed charter grants 1 Wax Seal + 1 Reroll token ("Nuevo boceto", capped at 3)
 * and smoothly draws the next uncompleted charter so 2 are always available until all 12 are sealed!
 */
export function evaluateIslandCharters(
  current: IslandCharters,
  grid: GridState,
  metrics: CityMetrics
): { nextCharters: IslandCharters; newlyCompleted: CharterId[] } {
  const activeSyn = getActiveSynergyCounts(grid);
  const completedSet = new Set<CharterId>(current.completed);
  const stillActive: CharterId[] = [];
  const newlyCompleted: CharterId[] = [];

  for (const id of current.active) {
    if (completedSet.has(id)) continue;
    const def = CHARTER_MAP.get(id);
    if (!def) continue;
    if (def.check(grid, metrics, activeSyn)) {
      completedSet.add(id);
      newlyCompleted.push(id);
    } else {
      stillActive.push(id);
    }
  }

  // Refill active slots up to MAX_ACTIVE_CHARTERS, skipping charters already trivially satisfied
  // unless no unsatisfied ones remain.
  const remainingDefs = CHARTER_CATALOG.filter(
    (c) => !completedSet.has(c.id) && !stillActive.includes(c.id)
  );
  const unsatisfied = remainingDefs.filter((c) => !c.check(grid, metrics, activeSyn));
  const pool = unsatisfied.length > 0 ? unsatisfied : remainingDefs;

  for (const candidate of pool) {
    if (stillActive.length >= MAX_ACTIVE_CHARTERS) break;
    stillActive.push(candidate.id);
  }

  const nextTokens = Math.min(
    MAX_REROLL_TOKENS,
    current.rerollTokens + newlyCompleted.length
  );

  // Also check if anything actually changed to preserve referential stability
  const changed =
    newlyCompleted.length > 0 ||
    stillActive.length !== current.active.length ||
    stillActive.some((id, idx) => id !== current.active[idx]);

  if (!changed) {
    return { nextCharters: current, newlyCompleted: [] };
  }

  return {
    nextCharters: {
      active: stillActive,
      completed: Array.from(completedSet),
      rerollTokens: nextTokens,
    },
    newlyCompleted,
  };
}
