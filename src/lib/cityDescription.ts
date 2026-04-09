import { GridState, Building } from "./types";

// ─── Zone classification ───────────────────────────────────────────────────────

/**
 * Three horizontal zones divided purely by row index:
 *   Top    — first third of rows
 *   Middle — second third of rows
 *   Bottom — last third of rows
 */
type ZoneLabel = "Top area" | "Middle area" | "Bottom area";

function getZoneLabel(row: number, size: number): ZoneLabel {
  if (row < Math.ceil(size / 3))         return "Top area";
  if (row < Math.ceil((2 * size) / 3))   return "Middle area";
  return "Bottom area";
}

// ─── Building visual signatures ───────────────────────────────────────────────

/**
 * Per-building architectural descriptions.
 * `full`  — used when count === 1. Detailed visual signature FLUX can render distinctly.
 * `short` — used when count  >  1. Prepended with "N " to form "3 tall apartment blocks".
 */
const BUILDING_VISUALS: Record<string, { full: string; short: string }> = {
  // ── Micro ──────────────────────────────────────────────────────────────────
  "Park": {
    full:  "a lush green public park with manicured grass lawns, clusters of tall leafy trees, and winding pedestrian paths",
    short: "lush green public parks with manicured lawns and trees",
  },
  "Fountain": {
    full:  "an ornate stone public fountain plaza with tiered water jets, surrounded by decorative paving and benches",
    short: "ornate stone public fountain plazas with water jets",
  },

  // ── Standard ───────────────────────────────────────────────────────────────
  "House": {
    full:  "a small two-story detached residential house with a steep pitched red-tile roof, white-painted facade, small windows, and a front garden with a low fence",
    short: "small two-story residential houses with red-tile roofs and front gardens",
  },
  "Small Shop": {
    full:  "a narrow ground-floor retail shop with a colourful fabric awning over the entrance, a large glass display window showing goods inside, and a hand-painted sign above the door",
    short: "narrow ground-floor retail shops with colourful awnings and display windows",
  },

  // ── Deep Work ──────────────────────────────────────────────────────────────
  "Apartment Building": {
    full:  "a tall 8-story brutalist concrete residential apartment block with long horizontal rows of small balconies, uniform grid-pattern windows, and a flat roofline",
    short: "tall 8-story concrete apartment blocks with rows of balconies",
  },
  "Factory": {
    full:  "a large sprawling industrial factory complex with three tall metal chimney stacks emitting steam, long corrugated-metal warehouse sheds, a loading dock with trucks, and chain-link perimeter fencing",
    short: "large industrial factory complexes with tall chimney stacks and warehouse sheds",
  },
  "School": {
    full:  "a wide two-story red-brick school building with large rectangular classroom windows, an outdoor asphalt sports court on one side, a flagpole at the entrance, and a flat rooftop",
    short: "wide two-story red-brick school buildings with sports courts",
  },

  // ── Hyper-Focus ────────────────────────────────────────────────────────────
  "Skyscraper": {
    full:  "an enormous 50-floor glass-and-steel skyscraper tower with fully reflective curtain-wall windows, a tapered silhouette, and a spire at the top — dramatically taller than every other structure in the image by at least 5×",
    short: "enormous glass-and-steel skyscraper towers with reflective curtain-wall windows",
  },
  "Stadium": {
    full:  "a massive circular sports stadium with an open roof, clearly visible tiered concrete seating rings, a bright green oval pitch at the centre, and large exterior arch supports",
    short: "massive circular sports stadiums with tiered seating and green pitches",
  },
  "Monument": {
    full:  "a grand neoclassical monument or cathedral with tall Corinthian stone columns, a large ornate dome, carved stone facades, and wide ceremonial steps leading to the entrance",
    short: "grand neoclassical monuments with stone columns and ornate domes",
  },

  // ── Penalty ────────────────────────────────────────────────────────────────
  "Abandoned Site": {
    full:  "a derelict abandoned construction site with exposed rusted rebar, unfinished crumbling concrete floor slabs, toppled scaffolding, debris piles, and warning tape",
    short: "derelict abandoned construction sites with exposed rebar and crumbling slabs",
  },
  "Ruins": {
    full:  "crumbling ancient stone ruins with partially collapsed walls, open sky where the roof has fallen in, and thick vegetation and moss growing over the rubble",
    short: "crumbling stone ruins with collapsed walls and overgrown vegetation",
  },
};

/**
 * Returns a visual description for a building.
 * count = 1 → rich full description  (e.g. "a lush green public park with…")
 * count > 1 → short form with count  (e.g. "3 lush green public parks with…")
 */
function formatBuildingVisual(name: string, count: number): string {
  const visual = BUILDING_VISUALS[name];
  if (!visual) {
    // Fallback for unknown building names
    const article = /^[aeiou]/i.test(name) ? "an" : "a";
    return count === 1 ? `${article} ${name}` : `${count} ${name}s`;
  }
  return count === 1 ? visual.full : `${count} ${visual.short}`;
}


// ─── Prompt builder ────────────────────────────────────────────────────────────

const ZONE_ORDER: ZoneLabel[] = ["Top area", "Middle area", "Bottom area"];

/**
 * Maps each zone to an explicit image-space position label.
 * Using "top/center/bottom 1/3 of the image" gives FLUX a precise
 * compositional anchor instead of the vague "top/middle/bottom area".
 */
const ZONE_POSITION: Record<ZoneLabel, string> = {
  "Top area":    "1 — top third of the image (far background, upper part of the scene)",
  "Middle area": "2 — center third of the image (middleground, central part of the scene)",
  "Bottom area": "3 — bottom third of the image (foreground, lower part of the scene)",
};

/**
 * Converts the city grid into an unambiguous spatial text prompt.
 *
 * Uses the exact building names from `building.buildingName` — no generic
 * tier descriptions, no "or" alternatives. The city the player built is
 * described as-is.
 *
 * Zones: center + 4 corner areas, matching the flat 2D city map the player sees.
 */
export function buildCityPrompt(grid: GridState): string {
  const { size, cells } = grid;
  const entries = Object.entries(cells);

  if (entries.length === 0) {
    return (
      `Photorealistic 45-degree aerial isometric view of an empty ${size}×${size} city lot. ` +
      `Flat grass terrain, ready for development. Warm morning light, high architectural detail.`
    );
  }

  // Group buildings by zone using exact names
  const zoneMap = new Map<ZoneLabel, string[]>();
  for (const [key, building] of entries) {
    const [row] = key.split(",").map(Number);
    const zone = getZoneLabel(row, size);
    if (!zoneMap.has(zone)) zoneMap.set(zone, []);
    zoneMap.get(zone)!.push(building.buildingName);
  }

  // Format each zone as a precise sentence.
  // Each unique building instance gets a global sequential number so we can
  // demand every one of them be rendered.
  let buildingIndex = 0;
  const zoneLines: string[] = [];

  for (const zone of ZONE_ORDER) {
    const names = zoneMap.get(zone);

    if (!names || names.length === 0) {
      zoneLines.push(`BAND ${ZONE_POSITION[zone]}: open undeveloped land with grass fields and vacant plots`);
      continue;
    }

    // Build numbered parts — each individual building gets its own number,
    // even when there are multiples of the same type.
    const numberedParts: string[] = [];
    for (const name of names) {
      buildingIndex++;
      const visual = BUILDING_VISUALS[name];
      const desc = visual
        ? visual.full
        : (/^[aeiou]/i.test(name) ? `an ${name}` : `a ${name}`);
      numberedParts.push(`[${buildingIndex}] ${desc}`);
    }

    const joined =
      numberedParts.length === 1
        ? numberedParts[0]
        : numberedParts.length === 2
        ? `${numberedParts[0]} and ${numberedParts[1]}`
        : `${numberedParts.slice(0, -1).join(", ")}, and ${numberedParts[numberedParts.length - 1]}`;

    zoneLines.push(`BAND ${ZONE_POSITION[zone]}: ${joined}`);
  }

  const totalStructures = buildingIndex; // equals total buildings placed
  const total = entries.length;

  // Detect whether any completed urban buildings exist (standard / deep / hyper tiers).
  // Parks, fountains, and ruins alone do NOT count as urban structures.
  const hasUrbanBuildings = entries.some(
    ([, b]) => b.tier === "standard" || b.tier === "deep" || b.tier === "hyper"
  );

  // Detect ruins/penalty buildings — they need explicit emphasis or the model
  // will render them as ordinary buildings.
  const ruinNames = entries
    .filter(([, b]) => b.tier === null)
    .map(([, b]) => b.buildingName);
  const hasRuins = ruinNames.length > 0;

  // Adjust the scene type label based on what's actually in the grid
  const sceneLabel = hasUrbanBuildings ? "city" : "green space";

  const promptParts = [
    `High-altitude aerial drone photograph of a real, full-scale ${sceneLabel}. ` +
    `Shot from approximately 45 degrees above, looking down at the ${sceneLabel} below. ` +
    `Photorealistic, real-world architectural scale — life-size buildings, real streets, real materials. ` +
    `This is NOT a miniature model, NOT a toy, NOT a diorama, NOT a tilt-shift photo, NOT a game render. ` +
    `NO tilt-shift blur effect. Sharp focus on all buildings from foreground to background.`,
    `This is a complete, self-contained ${sceneLabel} (${totalStructures} structure${totalStructures !== 1 ? "s" : ""} total). ` +
    `This is the ENTIRE ${sceneLabel} — not a district inside a larger city. ` +
    `Beyond the boundary: open countryside, green fields, or natural landscape only — no extra buildings.`,
    "MANDATORY SPATIAL LAYOUT — the image is divided into three EQUAL horizontal bands. " +
    "Every element MUST appear ONLY inside its designated band. Do NOT move any element to a different band:",
    zoneLines.join(" | ") + ".",
    `MANDATORY COMPLETENESS — every one of the ${totalStructures} numbered structure${totalStructures !== 1 ? "s" : ""} listed above ([1] through [${totalStructures}]) ` +
    `MUST be individually visible in the final image. Do not omit, merge, or hide any of them.`,
    "Golden hour afternoon lighting casting long shadows. Vibrant but natural colours. Ultra-high detail, 8K quality. No people.",
  ];

  if (!hasUrbanBuildings) {
    promptParts.push(
      "IMPORTANT: This is a pure green space — there are NO buildings, towers, skyscrapers, or urban structures of any kind. " +
      "Render only parks, gardens, fountains, trees, grass, and natural terrain. Do not add any constructed buildings."
    );
  }

  if (hasRuins) {
    promptParts.push(
      `CRITICAL VISUAL REQUIREMENT: The area contains ${
        ruinNames.length === 1 ? "an abandoned ruin" : `${ruinNames.length} abandoned ruins`
      } (${ruinNames.join(", ")}). ` +
      "These must be rendered as clearly derelict, crumbling, or scaffolding-covered structures — " +
      "visually distinct from the surrounding area. Do not depict them as finished buildings."
    );
  }

  return promptParts.join(" ");
}

// ─── UI summary ───────────────────────────────────────────────────────────────

/** Short human-readable summary for the modal header. */
export function getCitySummary(grid: GridState): string {
  const buildings = Object.values(grid.cells);
  if (buildings.length === 0) return "Empty city";

  const total = buildings.length;
  const tierCounts: Record<string, number> = {};
  for (const b of buildings) {
    const tier = b.tier ?? "penalty";
    tierCounts[tier] = (tierCounts[tier] ?? 0) + 1;
  }
  const parts = Object.entries(tierCounts).map(([t, n]) => `${n} ${t}`);
  return `${total} building${total !== 1 ? "s" : ""}: ${parts.join(", ")}`;
}
