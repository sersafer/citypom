import { BuildingTypeId, GridSize, TimeOfDay } from "./types";
import { BUILDING_CATALOG, isRuinType } from "./buildings";

export type RenderArtStyle = "diorama" | "watercolor" | "architectural" | "aerial";

export interface SanitizedBuildingInput {
  row: number;
  col: number;
  type: BuildingTypeId;
}

export interface SanitizedGridInput {
  size: GridSize;
  buildings: SanitizedBuildingInput[];
}

const STYLE_PREFIX: Record<RenderArtStyle, string> = {
  diorama:
    "Cozy handcrafted floating island diorama inspired by Townscaper and Monument Valley, matte clay and plaster architectural miniatures, soft tilt-shift depth, crisp studio daylight",
  watercolor:
    "Architectural watercolor and ink wash illustration on textured cotton paper, Studio Ghibli inspired European hillside town on a floating sky island, gentle warm palette, delicate linework",
  architectural:
    "Studio photograph of a museum-grade basswood, limestone, and terracotta architectural scale model of a small terraced town, soft gallery directional lighting, tactile craftsmanship",
  aerial:
    "High-detail isometric aerial photograph of a charming self-contained Mediterranean hilltop village surrounded by open meadows and soft clouds, natural architectural materials",
};

const LIGHTING_CLAUSE: Record<TimeOfDay, string> = {
  morning: "Crisp sunlit morning light, pale blue sky, soft long shadows.",
  golden: "Warm golden hour sunset light, honey-apricot sky, cozy amber windows glowing.",
  night: "Serene twilight starlight sky, softly glowing golden windows and warm cobblestone street lanterns.",
};

/**
 * Validates untrusted client input so `/api/render-city` can never be abused as an open prompt proxy.
 */
export function sanitizeGridPayload(raw: unknown): SanitizedGridInput | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as { size?: unknown; buildings?: unknown };
  if (obj.size !== 3 && obj.size !== 5 && obj.size !== 7) return null;
  if (!Array.isArray(obj.buildings)) return null;

  const size = obj.size as GridSize;
  const buildings: SanitizedBuildingInput[] = [];
  const seen = new Set<string>();

  for (const item of obj.buildings.slice(0, 49)) {
    if (!item || typeof item !== "object") continue;
    const b = item as { row?: unknown; col?: unknown; type?: unknown };
    const row = Number(b.row);
    const col = Number(b.col);
    const type = String(b.type) as BuildingTypeId;

    if (!Number.isInteger(row) || row < 0 || row >= size) continue;
    if (!Number.isInteger(col) || col < 0 || col >= size) continue;
    if (!(type in BUILDING_CATALOG)) continue;

    const k = `${row},${col}`;
    if (seen.has(k)) continue;
    seen.add(k);
    buildings.push({ row, col, type });
  }

  return { size, buildings };
}

/**
 * Builds a deterministic, safe server-side prompt from the validated island grid.
 */
export function buildServerCityPrompt(
  input: SanitizedGridInput,
  style: RenderArtStyle,
  timeOfDay: TimeOfDay
): string {
  const prefix = STYLE_PREFIX[style] ?? STYLE_PREFIX.diorama;
  const lighting = LIGHTING_CLAUSE[timeOfDay] ?? LIGHTING_CLAUSE.golden;

  if (input.buildings.length === 0) {
    return `${prefix}. An untouched lush green floating meadow island (${input.size}x${input.size} grid) surrounded by soft drifting clouds, ready for its first building. ${lighting}`;
  }

  // Group counts per building type for clean, unambiguous composition
  const counts = new Map<BuildingTypeId, number>();
  for (const b of input.buildings) {
    counts.set(b.type, (counts.get(b.type) ?? 0) + 1);
  }

  const descriptions: string[] = [];
  let hasRuins = false;
  for (const [type, count] of counts.entries()) {
    const def = BUILDING_CATALOG[type];
    if (isRuinType(type)) hasRuins = true;
    descriptions.push(count === 1 ? def.aiVisual.full : `${count} ${def.aiVisual.short}`);
  }

  const ruinNote = hasRuins
    ? " Include the unfinished scaffolding or mossy stone ruins clearly distinct from completed structures."
    : "";

  return [
    `${prefix}.`,
    `Self-contained ${input.size}x${input.size} floating island town featuring ${input.buildings.length} structures linked by warm cobblestone footpaths:`,
    `${descriptions.join("; ")}.`,
    `Beyond the terraced cliff edges: open sky and soft floating clouds, no extra sprawling city.`,
    `${lighting}${ruinNote} Ultra-clean composition, no text, no watermarks.`,
  ].join(" ");
}
