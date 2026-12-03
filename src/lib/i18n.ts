import {
  BuildingRarity,
  BuildingTypeId,
  HarmonyTierId,
  Locale,
  NearSynergyHint,
  Season,
  SessionTier,
} from "./types";
import { getBuildingDef } from "./buildings";

// ─── Localized 5-Tier Urban Harmony System ────────────────────────────────────

const HARMONY_TIERS: Record<
  HarmonyTierId,
  { en: string; es: string; roman: string; nextHintEn: string; nextHintEs: string }
> = {
  dormant: {
    en: "Slumbering",
    es: "Dormida",
    roman: "—",
    nextHintEn: "Raise your very first neighborhood to awaken the island's spirit.",
    nextHintEs: "Levanta tu primer barrio para despertar el pulso de la isla.",
  },
  strained: {
    en: "Restless",
    es: "Inquieta",
    roman: "I",
    nextHintEn: "Mend any paused ruins or add greenery, water & synergies to reach Gentle (II).",
    nextHintEs: "Rehabilita solares en pausa o suma parques, ríos y sinergias para pasar a Apacible (II).",
  },
  calm: {
    en: "Gentle",
    es: "Apacible",
    roman: "II",
    nextHintEn: "Pair welcoming neighbors — parks, canals, markets & avenues — to reach Lively (III).",
    nextHintEs: "Combina barrios que se quieran bien — parques, canales, plazas y avenidas — para subir a Alegre (III).",
  },
  balanced: {
    en: "Lively",
    es: "Alegre",
    roman: "III",
    nextHintEn: "Weave flowing rivers, grand avenues & mountain vistas to reach Radiant (IV).",
    nextHintEs: "Entrelaza ríos vivos, grandes ejes y miradores alpinos para llegar a Radiante (IV).",
  },
  thriving: {
    en: "Radiant",
    es: "Radiante",
    roman: "IV",
    nextHintEn: "Keep zero ruins and at least 4 distinct synergies to achieve Storybook (V).",
    nextHintEs: "Sin ninguna ruina y con al menos 4 sinergias distintas alcanzarás el grado De cuento (V).",
  },
  idyllic: {
    en: "Storybook",
    es: "De cuento",
    roman: "V",
    nextHintEn: "Pure island bliss — every street, garden, and rooftop sings in tune.",
    nextHintEs: "Armonía plena — cada plaza, tejado y corriente de agua respira al unísono.",
  },
};

export function getHarmonyTierInfo(tier: HarmonyTierId, locale: Locale) {
  const entry = HARMONY_TIERS[tier];
  return {
    label: locale === "es" ? entry.es : entry.en,
    roman: entry.roman,
    hint: locale === "es" ? entry.nextHintEs : entry.nextHintEn,
  };
}

// ─── Localized District Ranks ─────────────────────────────────────────────────

const DISTRICT_TITLES: Record<string, { en: string; es: string }> = {
  "Empty Meadow": { en: "Untouched Meadow", es: "Prado virgen" },
  "Quiet Clearing": { en: "Quiet Clearing", es: "Primer claro" },
  "Sunlit Hamlet": { en: "Sunlit Hamlet", es: "Aldea al sol" },
  "Hillside Village": { en: "Hillside Village", es: "Pueblo con encanto" },
  "Terraced Town": { en: "Terraced Town", es: "Villa en terrazas" },
  "Skyline Borough": { en: "Grand Borough", es: "Gran burgo" },
  "Floating Citadel": { en: "Citadel in the Clouds", es: "Ciudadela en las nubes" },
};

export function localizeDistrictTitle(title: string, locale: Locale): string {
  const entry = DISTRICT_TITLES[title];
  if (!entry) return title;
  return locale === "es" ? entry.es : entry.en;
}

// ─── Localized Synergies (11) with Clear, Warm Rules ──────────────────────────

const SYNERGY_INFO: Record<
  string,
  {
    enName: string;
    esName: string;
    enRule: string;
    esRule: string;
    enShort: string;
    esShort: string;
  }
> = {
  "parkside-living": {
    enName: "Garden Quarter",
    esName: "Barrio Jardín",
    enRule: "Homes bordered by at least 2 parks or hills, OR a park hugged on 3+ sides by town blocks as a true green lung.",
    esRule: "Viviendas arropadas por al menos 2 parques o montes, o un parque abrazado por 3 o más barrios urbanos como pulmón verde.",
    enShort: "Homes + ≥2 Parks / Enclosed Park",
    esShort: "Casas + ≥2 parques / Pulmón verde",
  },
  "commercial-spine": {
    enName: "Lively High Street",
    esName: "Calle con Vida",
    enRule: "A shop block bridging BOTH homes AND a civic square or tram, OR lined up with 2+ neighboring shop blocks.",
    esRule: "Un barrio comercial que haga de puente entre viviendas y un hito cívico o tranvía, o flanqueado por al menos 2 comercios vecinos.",
    enShort: "Shops linking Homes + Civic, or 3-Shop Row",
    esShort: "Comercio entre casas y cívico, o trío comercial",
  },
  "waterfront-promenade": {
    enName: "Living River",
    esName: "Ribera Viva",
    enRule: "A waterway that truly flows: linked to 2+ neighboring waters, OR reaching the island's cliff edge to feed a waterfall.",
    esRule: "Un tramo de agua que cobra corriente: unido al menos a 2 aguas vecinas, o asomado al borde de la isla para abrir cascada.",
    enShort: "≥2 Water links or Cliff Waterfall",
    esShort: "≥2 uniones de agua o cascada al borde",
  },
  "grand-axis": {
    enName: "Grand Promenade",
    esName: "Gran Paseo",
    enRule: "A roundabout fed by 2+ diagonal, tram, or rail avenues, OR a diagonal/tram linking a rotary or station to a Grand landmark.",
    esRule: "Una rotonda a la que lleguen 2 o más ejes diagonales, de tranvía o estación; o una diagonal/tranvía enlazándolos con una Gran Obra.",
    enShort: "Rotary + ≥2 Arterials / Axis to Grand",
    esShort: "Rotonda + ≥2 ejes / Paseo a Gran Obra",
  },
  "historic-quarter": {
    enName: "Old Town Heart",
    esName: "Casco Antiguo",
    enRule: "An old-town, winding, or mews block joined to 2+ historic neighbors, OR beside a Cathedral, Abbey, or Chapel plus 1 historic block.",
    esRule: "Un barrio antiguo, empinado o de plazuela junto a 2 vecinos históricos, o arropando a la Catedral, Abadía o Ermita con otro barrio histórico.",
    enShort: "≥3 Historic cluster or Spire + Historic",
    esShort: "Trío histórico o templo + barrio antiguo",
  },
  "cultural-axis": {
    enName: "Cultural Walk",
    esName: "Paseo de las Artes",
    enRule: "A civic landmark sharing a border with BOTH another distinct civic landmark AND a park or waterway.",
    esRule: "Un edificio cívico vecino al mismo tiempo de otro edificio cívico distinto y de un parque o tramo de agua.",
    enShort: "Two Civic Landmarks + Park/Water",
    esShort: "Dos hitos cívicos + parque o agua",
  },
  "transit-hub": {
    enName: "Crossroads Hub",
    esName: "Cruce de Caminos",
    enRule: "Grand Station or Tramway Avenue serving 3+ town blocks, OR connecting Grand Station directly to Tramway Avenue.",
    esRule: "La Gran Estación o la Avenida del Tranvía dando servicio a 3 o más barrios urbanos, o conectadas directamente entre sí.",
    enShort: "Station/Tram + ≥3 Urban or Rail ↔ Tram",
    esShort: "Estación/Tranvía + ≥3 urbanos o tren ↔ tranvía",
  },
  "civic-plaza": {
    enName: "Heart of Town",
    esName: "Plaza Mayor",
    enRule: "Portico Square, Starlight Rotary, or Triumphal Rotary framed on all 4 sides, OR meeting 3+ different neighborhood types.",
    esRule: "La Plaza Porticada o cualquiera de las dos rotondas rodeadas por los 4 costados, o compartiendo borde con 3 tipos de barrio distintos.",
    enShort: "Framed on 4 sides or ≥3 Types",
    esShort: "Rodeada por 4 lados o ≥3 tipos",
  },
  "metropolitan-core": {
    enName: "Crown of the Isle",
    esName: "Corona de la Isla",
    enRule: "Any Grand (90m) landmark nestled inside 4 neighboring blocks with zero ruins touching it.",
    esRule: "Cualquier barrio de Gran Obra rodeado por los 4 lados cardinales y sin ninguna ruina a su alrededor.",
    enShort: "Grand Block framed on all 4 sides",
    esShort: "Gran Obra rodeada por los 4 lados",
  },
  "alpine-panorama": {
    enName: "Alpine Overlook",
    esName: "Balcón de las Cumbres",
    enRule: "A hill or mountain along the outer rim beside water or another peak, OR inland beside 2+ scenic tiles (mountain, water, park).",
    esRule: "Una colina o pico en el borde de la isla junto a agua u otra cumbre, o tierra adentro rodeado de al menos 2 paisajes (monte, agua o parque).",
    enShort: "Rim Peak + Peak/Water, or ≥2 Scenic",
    esShort: "Cumbre en borde + agua/pico, o ≥2 paisajes",
  },
  "urban-renewal": {
    enName: "Second Bloom",
    esName: "Renacer Urbano",
    enRule: "Place any earned blueprint directly atop a paused ruin to restore the plot and lift the town's spirits.",
    esRule: "Levanta cualquier barrio recién ganado encima de una obra en pausa o solar dormido para devolverle la vida.",
    enShort: "Build over a Ruin",
    esShort: "Rehabilitar un solar",
  },
};

export function localizeSynergyName(id: string, fallbackName: string, locale: Locale): string {
  const info = SYNERGY_INFO[id];
  if (!info) return fallbackName;
  return locale === "es" ? info.esName : info.enName;
}

export function getSynergyRuleText(id: string, locale: Locale): { name: string; rule: string; short: string } {
  const info = SYNERGY_INFO[id];
  if (!info) return { name: id, rule: "", short: "" };
  return {
    name: locale === "es" ? info.esName : info.enName,
    rule: locale === "es" ? info.esRule : info.enRule,
    short: locale === "es" ? info.esShort : info.enShort,
  };
}

// ─── Localized 40 Neighborhoods + 2 Ruins (Spanish with genuine warmth) ──────

const BUILDINGS_ES: Record<
  BuildingTypeId,
  { name: string; roadLabel: string; tagline: string }
> = {
  // Rápida (10)
  park: {
    name: "Arboleda de los Tilos",
    roadLabel: "Paseos de grava",
    tagline: "Grava crujiente bajo tilos altos, un estanque de piedra y farolas al caer la tarde.",
  },
  fountain: {
    name: "Plaza Porticada",
    roadLabel: "Plaza soleada",
    tagline: "Piedra cálida bajo los pies, el rumor de una fuente y sombra fresca en los soportales.",
  },
  gazebo: {
    name: "Jardines en Terraza",
    roadLabel: "Jardín escalonado",
    tagline: "Bancales de lavanda, cipreses recortados y un pequeño invernadero bañado en sol.",
  },
  roundabout_park: {
    name: "Glorieta de la Estrella",
    roadLabel: "Rotonda",
    tagline: "Una airosa glorieta de piedra alrededor de un obelisco rodeado de parterres.",
  },
  river_promenade: {
    name: "Recodo del Río",
    roadLabel: "Agua viva",
    tagline: "Remanso tranquilo si duerme solo, manantial en el risco o río curvo junto a otras aguas.",
  },
  botanical_meadow: {
    name: "Huerto del Claustro",
    roadLabel: "Senda en flor",
    tagline: "Un caminito entre almendros en flor, muretes de piedra seca y una capilla recogida.",
  },
  pocket_bakery: {
    name: "Rincón del Horno",
    roadLabel: "Patio de vecinos",
    tagline: "Huele a pan recién horneado bajo el toldo a rayas de un patio empedrado.",
  },
  cemetery_garden: {
    name: "Jardín de los Cipreses",
    roadLabel: "Paseo sereno",
    tagline: "Un remanso silencioso donde los cipreses se miran en el estanque junto al pórtico.",
  },
  pine_knoll: {
    name: "Loma de los Pinos",
    roadLabel: "Colina boscosa",
    tagline: "Un cerro calizo vestido de pinos frescos con un mirador de madera hacia el valle.",
  },
  hilltop_chapel: {
    name: "Peña de la Ermita",
    roadLabel: "Cumbre rocosa",
    tagline: "Una ermita encalada en lo alto del peñasco cuya campana de cobre acaricia la tarde.",
  },

  // Clásica (10)
  cottage: {
    name: "Callejuela Vieja",
    roadLabel: "Callejón empedrado",
    tagline: "Casitas estrechas hombro con hombro, geranios en el balcón y un árbol dando sombra.",
  },
  cafe: {
    name: "Calle del Mercado",
    roadLabel: "Calle comercial",
    tagline: "Toldos de lino, café recién molido y puestos de fruta animando una pequeña plaza.",
  },
  bookshop: {
    name: "Villas con Jardín",
    roadLabel: "Cruce arbolado",
    tagline: "Cuatro villas luminosas escondidas tras setos vivos, porches de lectura y rosales.",
  },
  winding_lane: {
    name: "Cuesta de Alfama",
    roadLabel: "Callejuela en S",
    tagline: "Escalinatas empedradas que trepan en curva entre fachadas ocre y tejados de barro.",
  },
  diagonal_row: {
    name: "Pasaje Diagonal",
    roadLabel: "Atajo diagonal",
    tagline: "Un atajo vibrante lleno de librerías de esquina y fachadas achaflanadas.",
  },
  culdesac_mews: {
    name: "Plazuela Escondida",
    roadLabel: "Rincón sin salida",
    tagline: "Una calle sosegada que desemboca en una plazoleta arbolada para charlar sin prisa.",
  },
  vineyard_hamlet: {
    name: "Camino de Bodegas",
    roadLabel: "Camino rural",
    tagline: "Tres casonas de piedra abrazando un camino curvo entre hileras de viñedos al sol.",
  },
  artisan_corner: {
    name: "Esquina Artesana",
    roadLabel: "Curva amplia",
    tagline: "Un obrador con torreón de cobre presidiendo una gran curva llena de vida y terrazas.",
  },
  millstream_hamlet: {
    name: "Molino del Arroyo",
    roadLabel: "Arroyo del molino",
    tagline: "Un arroyo cristalino mueve sin prisa la rueda de madera junto al viejo molino de piedra.",
  },
  mountain_hamlet: {
    name: "Aldea de la Cresta",
    roadLabel: "Cresta alpina",
    tagline: "Refugios de madera y piedra escalonados en el granito nevado con chimeneas encendidas.",
  },

  // Profunda (10)
  townhouse: {
    name: "Manzana de Patio",
    roadLabel: "Ensanche",
    tagline: "Elegantes edificios de cinco plantas guardando en su centro un jardín secreto.",
  },
  bakery: {
    name: "Barrio de Canales",
    roadLabel: "Canal y puente",
    tagline: "Casas estrechas de tejado picudo reflejándose en las aguas mansas de un canal de piedra.",
  },
  library: {
    name: "Claustro Universitario",
    roadLabel: "Patio de letras",
    tagline: "Alas de piedra dorada, cúpula de cobre y estudiantes leyendo al sol sobre la hierba.",
  },
  clocktower: {
    name: "Patio de Oficios",
    roadLabel: "Talleres",
    tagline: "Antiguos talleres de ladrillo reconvertidos en estudios de grabado, cerámica y luz.",
  },
  grand_boulevard: {
    name: "Bulevar Haussmann",
    roadLabel: "Gran bulevar",
    tagline: "Una avenida señorial en diagonal bordeada de plátanos, balcones de forja y pizarra.",
  },
  tram_avenue: {
    name: "Avenida del Tranvía",
    roadLabel: "Línea de tranvía",
    tagline: "Un tranvía de época hace sonar su campanilla al deslizarse entre soportales y tilos.",
  },
  civic_hospital: {
    name: "Invernadero de Cristal",
    roadLabel: "Paseo en herradura",
    tagline: "Dos pabellones serenos de piedra enlazados por una luminosa galería botánica.",
  },
  harbor_basin: {
    name: "Dársena del Puerto",
    roadLabel: "Muelle de piedra",
    tagline: "Pequeños veleros meciéndose despacio junto a muelles de caliza y almacenes de ladrillo.",
  },
  cliff_monastery: {
    name: "Abadía del Risco",
    roadLabel: "Balcón de piedra",
    tagline: "Una abadía románica velando en calma desde lo alto de un acantilado de granito.",
  },
  aqueduct_valley: {
    name: "Garganta del Acueducto",
    roadLabel: "Arcos romanos",
    tagline: "Un cañón fluvial salvado en las alturas por un imponente acueducto romano de dos pisos.",
  },

  // Gran obra (10)
  spire: {
    name: "Barrio de las Torres",
    roadLabel: "Plaza de torres",
    tagline: "Cinco torres esbeltas de piedra y vidrio recogiendo el último brillo del atardecer.",
  },
  cathedral: {
    name: "Plaza de la Catedral",
    roadLabel: "Entorno histórico",
    tagline: "Una aguja gótica elevándose serena sobre un mar cálido de tejados de terracota.",
  },
  observatory: {
    name: "Colina del Observatorio",
    roadLabel: "Camino de cumbre",
    tagline: "Dos cúpulas de cobre entre pinos altos, aguardando la primera noche despejada.",
  },
  conservatory: {
    name: "Gran Estación",
    roadLabel: "Estación central",
    tagline: "Una bóveda de hierro y cristal bajo su torre del reloj dando la bienvenida a los viajeros.",
  },
  triumph_plaza: {
    name: "Rotonda del Triunfo",
    roadLabel: "Gran glorieta",
    tagline: "Un arco monumental de caliza coronando el corazón de un gran bulevar circular.",
  },
  opera_district: {
    name: "Ópera y Galería",
    roadLabel: "Gran diagonal",
    tagline: "Notas de violín escapándose de la ópera junto a una galería acristalada llena de luz.",
  },
  citadel_terrace: {
    name: "Ciudadela del Mirador",
    roadLabel: "Subida en zigzag",
    tagline: "Un bastión soleado al que se asciende en zigzag sobre tejados tranquilos.",
  },
  water_palace: {
    name: "Palacio de la Laguna",
    roadLabel: "Laguna serena",
    tagline: "Un palacio renacentista flotando sobre aguas tranquilas, puentes de mármol y góndolas.",
  },
  alpine_funicular: {
    name: "Funicular de la Cumbre",
    roadLabel: "Funicular alpino",
    tagline: "Un alegre funicular rojo trepando por la roca hacia un refugio de altura.",
  },
  alpine_castle: {
    name: "Castillo de las Nubes",
    roadLabel: "Pico alpino",
    tagline: "Torreones de cuento asomándose sobre un pico nevado casi rozando el cielo.",
  },

  // En pausa / ruinas (2)
  scaffold: {
    name: "Obra en Pausa",
    roadLabel: "Solar vallado",
    tagline: "La grúa espera en silencio tras las vallas. Una sesión completa le devolverá la vida.",
  },
  ruins: {
    name: "Solar Dormido",
    roadLabel: "Terreno en calma",
    tagline: "Piedras antiguas cubiertas de hierba y trébol, listas para volver a florecer.",
  },
};

export function getLocalizedBuilding(type: BuildingTypeId, locale: Locale) {
  const def = getBuildingDef(type);
  if (locale === "en") {
    return {
      ...def,
      displayName: def.name,
      displayRoadLabel: def.roadLabel,
      displayTagline: def.tagline,
    };
  }
  const es = BUILDINGS_ES[type];
  return {
    ...def,
    displayName: es?.name ?? def.name,
    displayRoadLabel: es?.roadLabel ?? def.roadLabel,
    displayTagline: es?.tagline ?? def.tagline,
  };
}

export function getTierLabelLocalized(tier: SessionTier, locale: Locale): string {
  if (locale === "es") {
    switch (tier) {
      case "micro":
        return "Rápida";
      case "standard":
        return "Clásica";
      case "deep":
        return "Profunda";
      case "hyper":
        return "Gran obra";
    }
  }
  switch (tier) {
    case "micro":
      return "Breeze";
    case "standard":
      return "Classic";
    case "deep":
      return "Deep";
    case "hyper":
      return "Grand";
  }
}

export function getRarityLabel(
  rarity: BuildingRarity,
  locale: Locale,
  compact = false
): string | null {
  if (rarity === "common") return null;
  if (locale === "es") {
    if (rarity === "super_rare") return compact ? "★ Joya" : "★ Joya única";
    return "Raro";
  }
  if (rarity === "super_rare") return compact ? "★ Gem" : "★ Rare Gem";
  return "Rare";
}

export function getSeasonLabel(season: Season, locale: Locale): string {
  if (locale === "es") {
    switch (season) {
      case "spring":
        return "Primavera";
      case "summer":
        return "Verano";
      case "autumn":
        return "Otoño";
      case "winter":
        return "Invierno";
    }
  }
  switch (season) {
    case "spring":
      return "Spring";
    case "summer":
      return "Summer";
    case "autumn":
      return "Autumn";
    case "winter":
      return "Winter";
  }
}

export function formatNearSynergyHint(hint: NearSynergyHint, locale: Locale): string {
  const synName = localizeSynergyName(hint.synergyId, hint.synergyId, locale);
  if (locale === "es") {
    const needMap: Record<NearSynergyHint["need"], string> = {
      nature: "+1 parque vecino",
      water: "+1 bloque de agua vecino",
      residential: "+1 barrio residencial vecino",
      commerce: "+1 barrio comercial vecino",
      civic: "+1 edificio cívico vecino",
      historic: "+1 barrio histórico vecino",
      mountain: "+1 monte o pico vecino",
      arterial: "+1 avenida o tranvía vecino",
      scenic: "+1 parque, agua o monte vecino",
      any: "+1 barrio vecino más",
    };
    return `${needMap[hint.need]} abrirá ${synName}`;
  }
  const needMap: Record<NearSynergyHint["need"], string> = {
    nature: "+1 neighboring park",
    water: "+1 neighboring waterway",
    residential: "+1 neighboring home block",
    commerce: "+1 neighboring shop block",
    civic: "+1 neighboring civic landmark",
    historic: "+1 neighboring old-town block",
    mountain: "+1 neighboring peak",
    arterial: "+1 neighboring avenue or tram",
    scenic: "+1 neighboring park, water, or peak",
    any: "+1 more neighboring block",
  };
  return `${needMap[hint.need]} will unlock ${synName}`;
}

// ─── Full UI Copy Dictionary (Cozy, idiomatic EN & ES) ───────────────────────

export const UI_STRINGS = {
  en: {
    // Stats
    statPop: "Folks",
    statPopTip: "Townsfolk — residents living across your neighborhoods",
    statHarmony: "Harmony",
    statHarmonyTip:
      "Island Harmony — blooms with parks, rivers, mountains & neighbor synergies; dips when ruins linger",
    statFocus: "Time",
    statFocusTip: "Total focused time poured into this island",
    statStreak: "Streak",
    statStreakTip:
      "Completed sessions in a row — streaks 2×+ gently boost Rare & Gem odds and favor undiscovered blocks",
    chartersTip: "Council Charters — earn Wax Seals & Fresh Sketch rerolls",
    chartersHeader: "Council Charters",
    chartersSeals: (done: number, total: number) => `${done}/${total} Wax Seals`,
    chartersTokens: (n: number) => `Fresh Sketch ×${n}`,
    chartersRewardNote:
      "Each completed charter seals your log and grants 1 Fresh Sketch token (max 3) to redraw blueprint cards before placing.",
    chartersAllDone: "All 12 Council Charters sealed — master urbanist!",
    seasonRow: "Island season",
    autoDayLabel: "Auto day-cycle",
    autoDaySub: "Morning → Golden → Night as you finish sessions today",

    renameTitle: "Click to rename this island",
    islandNameAria: "Island name",
    expandBtn: (n: number) => `Expand ${n}×${n}`,
    expandTipDefault: "Expand your island",
    morning: "Morning Sun",
    golden: "Golden Hour",
    night: "Starry Night",
    resetCamTip: "Center the island",
    audioTip: "Ambient soundscape",
    hideHudTip: "Hide interface — admire the island",
    printTip: "Frame a gallery print or postcard",
    printLabel: "Print",
    settingsTip: "Preferences, language & tiers",
    guideTip: "Field Guide — synergies, rules & all 40 neighborhoods",
    guideLabel: "Guide",
    islandsTip: "Island Atlas — keep up to 5 islands",
    islandsLabel: "Islands",
    langTip: "Switch language (EN / ES)",

    audioHeader: "Cozy Soundscapes",
    ambientOff: "Quiet",
    ambientRain: "Rain",
    ambientBreeze: "Breeze",
    ambientCafe: "Hearth",
    gain: "Volume",
    mechanicalSfx: "Soft tabletop clicks",

    settingsHeader: "40 European Neighborhoods",
    languageRow: "Language",
    tierMicroDesc: "Parks · Bakery · Hills · Streams",
    tierStdDesc: "Old Town · Watermill · Alpine Ridge",
    tierDeepDesc: "Canals · Tram · Abbey · Aqueduct",
    tierHyperDesc: "Towers · Lagoon · Funicular · Keep",
    settingsNote:
      "Every tier draws from 7 Common, 2 Rare & 1 Rare Gem neighborhood. Pair rivers, plazas, old lanes & peaks to spark synergies.",
    quickPreviewLabel: "Quick sandbox pace",
    quickPreviewSub: "5–20s sessions to explore & test",
    quickToggleLabel: "Quick test",
    quickToggleTip: "Switch to 5–20s sessions to test & explore without waiting",
    clearIslandBtn: "Clear this island",

    // Timer Desk Folio
    timerAria: "Focus desk clock",
    restTag: "Breather · Unwind",
    haltedTag: "Paused · Quiet ruin",
    completeTag: "Done · Blueprints ready",
    previewSuffix: " · Sandbox",
    focusSuffix: " · Session",
    restMini: "Breather",
    minimizeTip: "Tuck clock away",
    expandConsoleTip: "Open desk clock",
    notePrefix: "Note",
    intentPlaceholder: "What are you tending to this session?",
    beginFocus: "Begin session",
    pause: "Pause",
    resume: "Resume",
    cancel: "Cancel",
    abandon: "Leave unfinished",
    graceTip: "Still early — cancels cleanly without leaving a ruin",
    abandonTip: "Pauses the build and leaves a restorable ruin on the island",
    skipRest: "Skip breather",
    restBtn: (dur: string) => `Take a breather · ${dur}`,
    nextFocus: "Another session",
    startFresh: "Start fresh",

    // Blueprint Dock
    synergyBadge: "Synergy",
    nearSynergyBadge: "One step away",
    restoreRuinPrefix: "Second Bloom · ",
    hrmUnit: "Harmony",
    siteHaltedBadge: "Paused works",
    tierDraftBadge: (tier: string) => `${tier} blueprints`,
    draftInstrPenalty: "Choose an empty plot for the paused site.",
    draftInstrNormal: "Pick a card, then tap any empty plot or ruin on your island.",
    draftInstrFull: "Every plot is full — expand your island below to build.",
    rotateBtn: "Turn [R]",
    rotateTip: "Turn blueprint 90° (Key: R)",
    rerollBtn: (n: number) => `Fresh sketch (${n})`,
    rerollTip: "Spend 1 Council Charter token to draw 3 new blueprint cards",
    streakLuckPill: (n: number) => `✦ ${n}× Streak · +Rare odds`,
    dismissTip: "Pass on these cards",
    expandDockBtn: (n: number) => `Expand island to ${n}×${n} (keeps every neighborhood)`,
    cardPop: "Folks",
    cardHrm: "Harmony",

    // Building Plaque
    plotPrefix: "Plot",
    ruinTag: "Ruin",
    dateKey: "Built",
    focusKey: "Session",
    plaqueKey: "Keepsake note",
    plaquePlaceholder: "Jot down a memory from this session…",
    restoreNext: "Rebuild next session",
    clearRubble: "Clear plot",
    demolish: "Demolish",

    // Photo mode & Whispers & Dialogs
    exitPhoto: "Back to controls [Esc]",
    whisper: "Drag to look around · Scroll to zoom · Begin a session to raise your first neighborhood",
    confirmResetMsg:
      "Clear every neighborhood on this island and start anew on a quiet 3×3 meadow? Your other islands and session log stay safe.",
    confirmResetBtn: "Clear island",
    cancelBtn: "Keep it",
    toastPlotCleared: "Plot cleared back to meadow",
    toastRestoreNext: "Your next finished session will restore this plot",
    toastFocusComplete: "Session complete — pick your new neighborhood",
    toastRestComplete: "Refreshed and ready whenever you are",
    toastHalted: "Session paused — place the quiet site on your island",
    toastHaltedPlaced: "Session paused — a quiet ruin awaits restoration on your island",
    toastRaised: (name: string) => `${name} welcomed to the island`,
    toastCharterSealed: (title: string) => `Charter sealed: ${title} · +1 Fresh Sketch`,
    toastRerolled: "Fresh sketch drawn — 3 new blueprints",
    toastExpanded: (n: number) => `Your island has grown to ${n}×${n}`,
    toastReset: "Back to a fresh 3×3 meadow",

    // Print Atelier
    printStudioCode: "Print Atelier",
    framePlate: "Gallery Plate",
    framePostcard: "Postcard",
    frameBleed: "Borderless",
    composingPlate: "Setting the 1600×1120 print…",
    printHint: "Hand-framed 3D snapshot · Choose a classic angle or pick Freehand to orbit at your own pace.",
    recapture: "Retake",
    downloadPng: "Save PNG",
    plateSurvey: (n: number) => `PLATE I · ${n}×${n} ISLE · SCALE 1:500`,
    plateClass: "ISLAND CHRONICLE",
    plateFocus: "TIME DEDICATED",
    plateStats: (title: string, pop: number, harmonyLabel: string) =>
      `${title.toUpperCase()}  ·  ${pop} FOLKS  ·  HARMONY: ${harmonyLabel.toUpperCase()}`,
    postcardStats: (title: string, count: number, pop: number, harmonyLabel: string) =>
      `${title} · ${count} Neighborhoods · ${pop} Folks · Harmony: ${harmonyLabel}`,
    postcardEdition: "CITYPOM · FIELD EDITION",
    postcardFocused: (dur: string) => `${dur} focused`,
  },

  es: {
    // Stats (cálidos y naturales en español)
    statPop: "Hab.",
    statPopTip: "Habitantes — vecinos que dan vida a tu isla",
    statHarmony: "Armonía",
    statHarmonyTip:
      "Armonía de la isla — florece con parques, ríos, montañas y sinergias entre vecinos; decae si dejas ruinas",
    statFocus: "Tiempo",
    statFocusTip: "Tiempo total de concentración dedicado a esta isla",
    statStreak: "Racha",
    statStreakTip:
      "Sesiones seguidas — a partir de 2× aumenta la probabilidad de barrios Raros, Joyas y barrios aún por descubrir",
    chartersTip: "Encargos del Concejo — gana sellos de cera y fichas de Nuevo boceto",
    chartersHeader: "Encargos del Concejo",
    chartersSeals: (done: number, total: number) => `${done}/${total} sellos`,
    chartersTokens: (n: number) => `Nuevo boceto ×${n}`,
    chartersRewardNote:
      "Cada encargo cumplido sella tu cuaderno y te da 1 ficha de Nuevo boceto (máx. 3) para robar 3 planos nuevos antes de colocar.",
    chartersAllDone: "¡Los 12 encargos del Concejo sellados!",
    seasonRow: "Estación de la isla",
    autoDayLabel: "Ciclo de luz diario",
    autoDaySub: "Mañana → Dorada → Noche al encadenar sesiones hoy",

    renameTitle: "Haz clic para cambiar el nombre",
    islandNameAria: "Nombre de la isla",
    expandBtn: (n: number) => `Ampliar ${n}×${n}`,
    expandTipDefault: "Ampliar la isla",
    morning: "Luz de mañana",
    golden: "Hora dorada",
    night: "Noche estrellada",
    resetCamTip: "Centrar la isla",
    audioTip: "Sonido ambiente",
    hideHudTip: "Ocultar interfaz — contemplar la isla",
    printTip: "Enmarcar lámina o postal",
    printLabel: "Lámina",
    settingsTip: "Ajustes, idioma y niveles",
    guideTip: "Cuaderno de campo — sinergias, reglas y los 40 barrios",
    guideLabel: "Guía",
    islandsTip: "Atlas de islas — guarda hasta 5 islas",
    islandsLabel: "Islas",
    langTip: "Cambiar idioma (ES / EN)",

    audioHeader: "Ambiente sonoro",
    ambientOff: "Silencio",
    ambientRain: "Lluvia",
    ambientBreeze: "Brisa",
    ambientCafe: "Chimenea",
    gain: "Volumen",
    mechanicalSfx: "Toques suaves de mesa",

    settingsHeader: "40 barrios europeos",
    languageRow: "Idioma",
    tierMicroDesc: "Parques · Horno · Lomas · Ríos",
    tierStdDesc: "Callejuelas · Molino · Cresta",
    tierDeepDesc: "Canales · Tranvía · Abadía · Acueducto",
    tierHyperDesc: "Torres · Laguna · Funicular · Castillo",
    settingsNote:
      "Cada duración reparte entre 7 barrios Comunes, 2 Raros y 1 Joya única. Enlaza ríos, plazas, callejuelas y cumbres para despertar sinergias.",
    quickPreviewLabel: "Modo prueba rápida",
    quickPreviewSub: "Sesiones de 5 a 20 s para curiosear",
    quickToggleLabel: "Modo rápido",
    quickToggleTip: "Activa sesiones de 5 a 20 s para probar la isla sin esperar",
    clearIslandBtn: "Vaciar esta isla",

    // Reloj de sobremesa
    timerAria: "Reloj de concentración",
    restTag: "Respiro · A descansar",
    haltedTag: "En pausa · Obra detenida",
    completeTag: "¡Hecho! Planos listos",
    previewSuffix: " · Prueba",
    focusSuffix: " · Sesión",
    restMini: "Respiro",
    minimizeTip: "Recoger el reloj",
    expandConsoleTip: "Abrir el reloj",
    notePrefix: "Nota",
    intentPlaceholder: "¿Qué pequeño gran avance toca hoy?",
    beginFocus: "Empezar sesión",
    pause: "Pausar",
    resume: "Seguir",
    cancel: "Cancelar",
    abandon: "Dejar a medias",
    graceTip: "Acabas de empezar — se cancela limpio y sin dejar ruina",
    abandonTip: "Detiene la obra y deja un solar en pausa que podrás restaurar",
    skipRest: "Saltar respiro",
    restBtn: (dur: string) => `Un respiro · ${dur}`,
    nextFocus: "Otra sesión",
    startFresh: "Empezar de nuevo",

    // Cartas de planos
    synergyBadge: "Sinergia",
    nearSynergyBadge: "A un paso",
    restoreRuinPrefix: "Renacer urbano · ",
    hrmUnit: "Armonía",
    siteHaltedBadge: "Obra en pausa",
    tierDraftBadge: (tier: string) => `Planos · ${tier}`,
    draftInstrPenalty: "Elige una parcela libre para dejar la obra en pausa.",
    draftInstrNormal: "Elige una carta y colócala en cualquier prado libre o solar dormido.",
    draftInstrFull: "No quedan parcelas libres — amplía la isla abajo para seguir construyendo.",
    rotateBtn: "Girar [R]",
    rotateTip: "Girar el barrio 90° (Tecla: R)",
    rerollBtn: (n: number) => `Nuevo boceto (${n})`,
    rerollTip: "Gasta 1 ficha de Encargo del Concejo para robar 3 planos nuevos",
    streakLuckPill: (n: number) => `✦ Racha ${n}× · +suerte`,
    dismissTip: "Guardar las cartas",
    expandDockBtn: (n: number) => `Ampliar la isla a ${n}×${n} (conservas todos tus barrios)`,
    cardPop: "Hab.",
    cardHrm: "Arm.",

    // Ficha de barrio
    plotPrefix: "Parcela",
    ruinTag: "Solar",
    dateKey: "Alzado",
    focusKey: "Sesión",
    plaqueKey: "Recuerdo de aquella sesión",
    plaquePlaceholder: "Apunta aquí en qué estuviste trabajando…",
    restoreNext: "Rehabilitar en la próxima",
    clearRubble: "Despejar solar",
    demolish: "Demoler",

    // Modo foto, avisos y diálogos
    exitPhoto: "Volver a la interfaz [Esc]",
    whisper: "Arrastra para girar · Rueda para acercar · Empieza una sesión para levantar tu primer barrio",
    confirmResetMsg:
      "¿Vaciar esta isla y volver a un prado 3×3 en blanco? Tus demás islas y tu historial seguirán a salvo.",
    confirmResetBtn: "Vaciar isla",
    cancelBtn: "Mejor no",
    toastPlotCleared: "Parcela devuelta al prado",
    toastRestoreNext: "Tu próxima sesión devolverá la vida a este solar",
    toastFocusComplete: "¡Sesión lograda! Elige qué barrio levantar",
    toastRestComplete: "Respiro terminado — listo cuando quieras seguir",
    toastHalted: "Obra en pausa — coloca el solar en la isla",
    toastHaltedPlaced: "Obra en pausa — quedó un solar dormido listo para rehabilitar",
    toastRaised: (name: string) => `Has alzado ${name}`,
    toastCharterSealed: (title: string) => `Encargo sellado: ${title} · +1 Nuevo boceto`,
    toastRerolled: "Nuevo boceto listo — 3 planos distintos",
    toastExpanded: (n: number) => `Tu isla crece hasta ${n}×${n}`,
    toastReset: "Isla vaciada — nuevo prado 3×3",

    // Taller de láminas
    printStudioCode: "Taller de láminas",
    framePlate: "Lámina de galería",
    framePostcard: "Postal",
    frameBleed: "Sin marco",
    composingPlate: "Preparando tu lámina 1600×1120…",
    printHint: "Captura 3D al natural · Elige un encuadre o pásate a «A tu aire» para orientarla como quieras.",
    recapture: "Nueva toma",
    downloadPng: "Guardar PNG",
    plateSurvey: (n: number) => `LÁMINA I · ISLA ${n}×${n} · ESCALA 1:500`,
    plateClass: "CRÓNICA DE LA ISLA",
    plateFocus: "TIEMPO DEDICADO",
    plateStats: (title: string, pop: number, harmonyLabel: string) =>
      `${title.toUpperCase()}  ·  ${pop} HAB.  ·  ARMONÍA: ${harmonyLabel.toUpperCase()}`,
    postcardStats: (title: string, count: number, pop: number, harmonyLabel: string) =>
      `${title} · ${count} barrios · ${pop} hab. · Armonía: ${harmonyLabel}`,
    postcardEdition: "CITYPOM · CUADERNO DE CAMPO",
    postcardFocused: (dur: string) => `${dur} de calma y foco`,
  },
} as const;
