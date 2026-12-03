import { BuildingRarity, BuildingTypeId, HarmonyTierId, Locale, SessionTier } from "./types";
import { getBuildingDef } from "./buildings";

// ─── Localized 5-Tier Urban Harmony System ────────────────────────────────────

const HARMONY_TIERS: Record<
  HarmonyTierId,
  { en: string; es: string; roman: string; nextHintEn: string; nextHintEs: string }
> = {
  dormant: {
    en: "Dormant",
    es: "Latente",
    roman: "—",
    nextHintEn: "Build your first neighborhood to awaken island harmony.",
    nextHintEs: "Construye tu primer barrio para despertar la armonía de la isla.",
  },
  strained: {
    en: "Strained",
    es: "Tensa",
    roman: "I",
    nextHintEn: "Restore ruins or add parks, rivers & synergies to reach Calm (II).",
    nextHintEs: "Restaura ruinas o añade parques, ríos y sinergias para subir a Serena (II).",
  },
  calm: {
    en: "Calm",
    es: "Serena",
    roman: "II",
    nextHintEn: "Connect complementary blocks (parks, canals, boulevards) to reach Balanced (III).",
    nextHintEs: "Conecta barrios afines (parques, canales, bulevares) para subir a Equilibrada (III).",
  },
  balanced: {
    en: "Balanced",
    es: "Equilibrada",
    roman: "III",
    nextHintEn: "Chain waterways, grand axes & alpine views to reach Thriving (IV).",
    nextHintEs: "Enlaza ríos, grandes ejes y vistas alpinas para subir a Próspera (IV).",
  },
  thriving: {
    en: "Thriving",
    es: "Próspera",
    roman: "IV",
    nextHintEn: "Keep zero ruins & dense neighborhood synergies to reach Idyllic (V).",
    nextHintEs: "Mantén cero ruinas y sinergias ricas entre barrios para alcanzar Idílica (V).",
  },
  idyllic: {
    en: "Idyllic",
    es: "Idílica",
    roman: "V",
    nextHintEn: "Peak urban harmony — a masterwork European diorama.",
    nextHintEs: "Máxima armonía urbana — una maqueta europea impecable.",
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

const DISTRICT_TITLES_ES: Record<string, string> = {
  "Empty Meadow": "Pradera Vacía",
  "Quiet Clearing": "Claro Tranquilo",
  "Sunlit Hamlet": "Aldea Soleada",
  "Hillside Village": "Pueblo en la Colina",
  "Terraced Town": "Villa Escalonada",
  "Skyline Borough": "Distrito Urbano",
  "Floating Citadel": "Ciudadela Flotante",
};

export function localizeDistrictTitle(title: string, locale: Locale): string {
  if (locale === "en") return title;
  return DISTRICT_TITLES_ES[title] ?? title;
}

// ─── Localized Synergies (11) with Clear Trigger Rules ────────────────────────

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
    esName: "Jardín Residencial",
    enRule: "A Residential block bordered by ≥2 Parks/Nature, OR a Park surrounded on ≥3 sides by urban blocks (a true green lung).",
    esRule: "Un barrio Residencial rodeado por ≥2 Parques/zonas naturales, o un Parque encerrado por ≥3 barrios urbanos (pulmón verde).",
    enShort: "Homes + ≥2 Parks / Enclosed Park",
    esShort: "Viviendas + ≥2 Parques / Pulmón verde",
  },
  "commercial-spine": {
    enName: "Market Spine",
    esName: "Eje Comercial",
    enRule: "A Commerce block bridging BOTH Residential AND a Civic/Plaza/Transit anchor, OR ≥2 adjacent Commerce blocks (3-block corridor).",
    esRule: "Un barrio Comercial que una Viviendas con un hito Cívico/Plaza/Tranvía, o flanqueado por ≥2 barrios Comerciales (corredor de 3).",
    enShort: "Commerce bridging Homes + Civic, or 3-Shop Spine",
    esShort: "Comercio entre Viviendas + Cívico, o eje de 3",
  },
  "waterfront-promenade": {
    enName: "River Corridor",
    esName: "Curso Fluvial",
    enRule: "A Water block forming a real flowing course: connected to ≥2 Water neighbors, OR linking Water directly to an island rim waterfall.",
    esRule: "Un bloque de Agua que forme un curso real: unido a ≥2 bloques de Agua, o conectando Agua directamente con una cascada en el borde.",
    enShort: "≥2 Water links or Water → Cliff Waterfall",
    esShort: "≥2 uniones de Agua o Agua → Cascada",
  },
  "grand-axis": {
    enName: "Grand Haussmann Axis",
    esName: "Eje Monumental",
    enRule: "A Roundabout connected to ≥2 Diagonal/Tram/Station avenues, OR a Diagonal/Tram linking a Roundabout or Station to a Hyper Civic landmark.",
    esRule: "Una Rotonda conectada a ≥2 avenidas Diagonales/Tranvía/Estación, o una Diagonal/Tranvía uniendo Rotonda/Estación con un hito Hiperfoco.",
    enShort: "Rotary + ≥2 Arterials / Axis to Hyper",
    esShort: "Rotonda + ≥2 Ejes / Diagonal a Hiperfoco",
  },
  "historic-quarter": {
    enName: "Historic Enclave",
    esName: "Casco Histórico",
    enRule: "An Old Town / Winding / Cul-de-sac block bordered by ≥2 other historic blocks, OR flanking Cathedral/Abbey/Chapel alongside ≥1 historic block.",
    esRule: "Un barrio Antiguo/Sinuoso/Fondo de Saco junto a ≥2 barrios históricos, o junto a Catedral/Abadía/Ermita + ≥1 barrio histórico.",
    enShort: "≥3 Historic cluster or Cathedral + Historic",
    esShort: "Núcleo ≥3 históricos o Catedral + Histórico",
  },
  "cultural-axis": {
    enName: "Museum Mile",
    esName: "Milla de los Museos",
    enRule: "A Civic landmark touching BOTH a different Civic landmark AND a Park or Water block (monuments framed by greenery or water).",
    esRule: "Un edificio Cívico que toque a la vez otro edificio Cívico distinto Y un bloque de Parque o Agua.",
    enShort: "Distinct Civic + Park/Water",
    esShort: "Otro Cívico + Parque o Agua",
  },
  "transit-hub": {
    enName: "Grand Transit Hub",
    esName: "Intercambiador",
    enRule: "Grand Station or Tramway Avenue serving ≥3 urban blocks, OR directly connecting Grand Station ↔ Tramway Avenue.",
    esRule: "Gran Estación o Avenida del Tranvía rodeada por ≥3 barrios urbanos, o conectando directamente Gran Estación ↔ Tranvía.",
    enShort: "Station/Tram + ≥3 Urban or Rail ↔ Tram",
    esShort: "Estación/Tranvía + ≥3 Urbanos o Tren ↔ Tranvía",
  },
  "civic-plaza": {
    enName: "Plaza Mayor",
    esName: "Plaza Mayor",
    enRule: "Portico Square, Star Roundabout, or Triumphal Rotary enclosed on all 4 sides, OR bordered by ≥3 distinct block categories.",
    esRule: "Plaza Porticada, Rotonda de la Estrella o del Triunfo rodeada por los 4 lados, o bordeada por ≥3 categorías distintas.",
    enShort: "Enclosed on 4 sides or ≥3 Categories",
    esShort: "Rodeada por 4 lados o ≥3 categorías",
  },
  "metropolitan-core": {
    enName: "Skyline Crown",
    esName: "Corona Metropolitana",
    enRule: "A Hyper-Focus landmark completely surrounded on all 4 cardinal sides with zero adjacent ruins.",
    esRule: "Un barrio de Hiperfoco completamente rodeado por los 4 lados cardinales y sin ninguna ruina adyacente.",
    enShort: "Hyper Block enclosed on all 4 sides",
    esShort: "Hiperfoco rodeado por los 4 lados",
  },
  "alpine-panorama": {
    enName: "Alpine Vista",
    esName: "Balcón Alpino",
    enRule: "A Hill/Mountain on the outer island rim next to Water or another Peak, OR inland next to ≥2 of {Mountain, Water, Park}.",
    esRule: "Una Colina o Montaña en el borde exterior de la isla junto a Agua u otra Cumbre, o en el interior junto a ≥2 de {Montaña, Agua, Parque}.",
    enShort: "Cliff Peak + Peak/Water, or ≥2 Scenic",
    esShort: "Cumbre en borde + Agua/Pico, o ≥2 paisaje",
  },
  "urban-renewal": {
    enName: "Urban Renewal",
    esName: "Renovación Urbana",
    enRule: "Place any completed focus blueprint directly on top of an abandoned Ruin / Halted Site to restore it.",
    esRule: "Coloca cualquier plano ganado directamente encima de una Ruina u Obra Detenida para restaurarla.",
    enShort: "Build over Ruin",
    esShort: "Construir sobre Ruina",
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

// ─── Localized 40 Neighborhoods + 2 Ruins ─────────────────────────────────────

const BUILDINGS_ES: Record<
  BuildingTypeId,
  { name: string; roadLabel: string; tagline: string }
> = {
  // Micro (10)
  park: {
    name: "Arboreto Urbano",
    roadLabel: "Paseos Diagonales",
    tagline: "Parque arbolado con senderos diagonales, estanque de piedra y farolas.",
  },
  fountain: {
    name: "Plaza Porticada",
    roadLabel: "Plaza Cívica",
    tagline: "Plaza de piedra caliza con fuente escalonada, tilos y pórtico clásico.",
  },
  gazebo: {
    name: "Jardines en Terraza",
    roadLabel: "Jardín Escalonado",
    tagline: "Parterres botánicos en altura, invernadero de cristal y cipreses.",
  },
  roundabout_park: {
    name: "Rotonda de la Estrella",
    roadLabel: "Rotonda",
    tagline: "Glorieta de piedra con obelisco central y jardines radiales.",
  },
  river_promenade: {
    name: "Meandro del Río",
    roadLabel: "Agua Adaptativa",
    tagline: "Lago tranquilo si está aislado, manantial en borde o río curvo entre aguas.",
  },
  botanical_meadow: {
    name: "Claustro del Huerto",
    roadLabel: "Senda Sinuosa",
    tagline: "Sendero curvo entre árboles en flor, muros bajos de piedra y capilla.",
  },
  pocket_bakery: {
    name: "Rincón del Horno",
    roadLabel: "Patio de Vecinos",
    tagline: "Tres acogedoras casitas adosadas, toldo de panadería y patio empedrado.",
  },
  cemetery_garden: {
    name: "Jardín de Cipreses",
    roadLabel: "Paseo Claustral",
    tagline: "Santuario sereno de cipreses con estanque espejo y pórtico clásico.",
  },
  pine_knoll: {
    name: "Colina de Pinos",
    roadLabel: "Colina Boscosa",
    tagline: "Loma de roca caliza poblada de pinos alpinos y mirador de madera.",
  },
  hilltop_chapel: {
    name: "Peña de la Ermita",
    roadLabel: "Cumbre Rocosa",
    tagline: "Peñasco rocoso coronado por una ermita blanca y campanario de cobre.",
  },

  // Standard (10)
  cottage: {
    name: "Barrio Antiguo",
    roadLabel: "Callejón Peatonal",
    tagline: "Ocho casas estrechas flanqueando un callejón adoquinado y árbol central.",
  },
  cafe: {
    name: "Calle del Mercado",
    roadLabel: "Calle Comercial",
    tagline: "Tiendas bajas con toldos de lino rodeando una animada plaza de mercado.",
  },
  bookshop: {
    name: "Villas con Jardín",
    roadLabel: "Cruce Vecinal",
    tagline: "Cuatro villas independientes arropadas por setos y jardines privados.",
  },
  winding_lane: {
    name: "Ladera de Alfama",
    roadLabel: "Calle Sinuosa",
    tagline: "Calle empedrada en S escalonada con tejados de terracota y ocre.",
  },
  diagonal_row: {
    name: "Pasaje Diagonal",
    roadLabel: "Calle Diagonal",
    tagline: "Avenida a 45° atravesando manzanas triangulares con comercios.",
  },
  culdesac_mews: {
    name: "Plazuela sin Salida",
    roadLabel: "Fondo de Saco",
    tagline: "Calle residencial tranquila rematada en una glorieta arbolada de piedra.",
  },
  vineyard_hamlet: {
    name: "Camino de Bodegas",
    roadLabel: "Camino Curvo",
    tagline: "Camino rural curvo con tres casonas de piedra y terrazas de viñedos.",
  },
  artisan_corner: {
    name: "Esquina Artesana",
    roadLabel: "Curva en 90°",
    tagline: "Amplia curva de 90° presidida por una panadería con torreón de cobre.",
  },
  millstream_hamlet: {
    name: "Aldea del Molino",
    roadLabel: "Arroyo del Molino",
    tagline: "Arroyo hundido adaptativo moviendo una rueda de madera junto al molino.",
  },
  mountain_hamlet: {
    name: "Aldea de la Cresta",
    roadLabel: "Cresta Alpina",
    tagline: "Cresta de granito nevado con chalés alpinos escalonados y chimeneas.",
  },

  // Deep Work (10)
  townhouse: {
    name: "Manzana de Patio",
    roadLabel: "Ensanche",
    tagline: "Bloque europeo de cinco plantas rodeando un frondoso patio interior.",
  },
  bakery: {
    name: "Barrio de Canales",
    roadLabel: "Canal y Puente",
    tagline: "Canal hundido de piedra flanqueado por estrechas casas gremiales.",
  },
  library: {
    name: "Claustro Universitario",
    roadLabel: "Patio Académico",
    tagline: "Alas universitarias de piedra caliza, cúpula de cobre y pradera central.",
  },
  clocktower: {
    name: "Distrito de Talleres",
    roadLabel: "Patio de Oficios",
    tagline: "Antiguos talleres de ladrillo con cubierta en diente de sierra y chimenea.",
  },
  grand_boulevard: {
    name: "Bulevar Haussmann",
    roadLabel: "Bulevar Diagonal",
    tagline: "Gran avenida parisina a 45° flanqueada por bloques de cinco plantas.",
  },
  tram_avenue: {
    name: "Avenida del Tranvía",
    roadLabel: "Eje de Tranvía",
    tagline: "Avenida central con raíles de acero, tranvía histórico en marcha y soportales.",
  },
  civic_hospital: {
    name: "Invernadero Cívico",
    roadLabel: "Acceso en Herradura",
    tagline: "Pabellones simétricos de piedra unidos por una galería acristalada.",
  },
  harbor_basin: {
    name: "Dársena del Puerto",
    roadLabel: "Muelle del Puerto",
    tagline: "Dársena hundida de piedra caliza con veleros y almacenes de ladrillo.",
  },
  cliff_monastery: {
    name: "Abadía del Acantilado",
    roadLabel: "Terraza de Risco",
    tagline: "Acantilado estratificado coronado por una abadía románica y claustro.",
  },
  aqueduct_valley: {
    name: "Cañón del Acueducto",
    roadLabel: "Acueducto Romano",
    tagline: "Cañón fluvial hundido cruzado por un acueducto romano de dos pisos.",
  },

  // Hyper-Focus (10)
  spire: {
    name: "Distrito Financiero",
    roadLabel: "Podio de Torres",
    tagline: "Cinco esbeltas torres de piedra y vidrio alzándose sobre una plaza urbana.",
  },
  cathedral: {
    name: "Plaza de la Catedral",
    roadLabel: "Entorno Catedral",
    tagline: "Basílica de piedra caliza y aguja gótica arropada por tejados históricos.",
  },
  observatory: {
    name: "Parque del Observatorio",
    roadLabel: "Camino de Cumbre",
    tagline: "Parque científico en colina con camino curvo, cúpulas de cobre y pinos.",
  },
  conservatory: {
    name: "Gran Estación",
    roadLabel: "Terminal Férrea",
    tagline: "Marquesina abovedada de hierro y vidrio, torre del reloj y plaza.",
  },
  triumph_plaza: {
    name: "Rotonda del Triunfo",
    roadLabel: "Gran Glorieta",
    tagline: "Arco monumental de piedra en el centro de una gran rotonda europea.",
  },
  opera_district: {
    name: "Ópera y Galería",
    roadLabel: "Gran Diagonal",
    tagline: "Teatro de la ópera con pórtico de columnas y galería acristalada en diagonal.",
  },
  citadel_terrace: {
    name: "Ciudadela Acrópolis",
    roadLabel: "Rampa en Zigzag",
    tagline: "Bastión fortificado de piedra con ascenso en zigzag y torre vigía.",
  },
  water_palace: {
    name: "Palacio de la Laguna",
    roadLabel: "Laguna Real",
    tagline: "Gran laguna hundida con palacio renacentista, cúpulas, puente y góndolas.",
  },
  alpine_funicular: {
    name: "Funicular de Cumbre",
    roadLabel: "Funicular Alpino",
    tagline: "Macizo de granito con funicular rojo animado ascendiendo hasta el refugio.",
  },
  alpine_castle: {
    name: "Pico Mont-Saint",
    roadLabel: "Cumbre Alpina",
    tagline: "Majestuoso pico alpino nevado coronado por un castillo europeo de torreones.",
  },

  // Penalty (2)
  scaffold: {
    name: "Obra Detenida",
    roadLabel: "Excavación",
    tagline: "Solar vallado con grúa parada. Completa una sesión para reconstruirlo.",
  },
  ruins: {
    name: "Manzana Abandonada",
    roadLabel: "Solar Vacío",
    tagline: "Cimientos de piedra cubiertos de hierba. Listo para renovar con foco.",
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
        return "Micro";
      case "standard":
        return "Estándar";
      case "deep":
        return "Profundo";
      case "hyper":
        return "Hiperfoco";
    }
  }
  switch (tier) {
    case "micro":
      return "Micro";
    case "standard":
      return "Standard";
    case "deep":
      return "Deep";
    case "hyper":
      return "Hyper";
  }
}

export function getRarityLabel(
  rarity: BuildingRarity,
  locale: Locale,
  compact = false
): string | null {
  if (rarity === "common") return null;
  if (locale === "es") {
    if (rarity === "super_rare") return compact ? "★ Súper" : "★ Súper raro";
    return "Raro";
  }
  if (rarity === "super_rare") return compact ? "★ Super" : "★ Super rare";
  return "Rare";
}

// ─── Full UI Copy Dictionary ──────────────────────────────────────────────────

export const UI_STRINGS = {
  en: {
    // Stats (clear & warm)
    statPop: "Pop",
    statPopTip: "Population — total residents living across your neighborhoods",
    statHarmony: "Harmony",
    statHarmonyTip:
      "Urban Harmony — rises with parks, rivers, mountains & neighbor synergies; drops with abandoned ruins",
    statFocus: "Focus",
    statFocusTip: "Total focus time logged on this island",
    statStreak: "Streak",
    statStreakTip: "Consecutive completed focus sessions",

    renameTitle: "Click to rename island",
    islandNameAria: "Island name",
    expandBtn: (n: number) => `Expand ${n}×${n}`,
    expandTipDefault: "Expand island",
    morning: "Morning Light",
    golden: "Golden Hour",
    night: "Starlight Night",
    lensTip: "Camera lens",
    resetCamTip: "Reset camera angle",
    audioTip: "Soundscape & Audio",
    hideHudTip: "Hide interface — photo view",
    printTip: "Capture gallery print or postcard",
    printLabel: "Print",
    settingsTip: "Settings, Language & Tiers",
    guideTip: "Urban Field Guide — Rules, Synergies & 40 Neighborhoods",
    guideLabel: "Guide",
    islandsTip: "Island Atlas — switch or create up to 5 islands",
    islandsLabel: "Islands",
    langTip: "Switch language (EN / ES)",

    audioHeader: "Ambient Soundscape",
    ambientOff: "Off",
    ambientRain: "Rain",
    ambientBreeze: "Breeze",
    ambientCafe: "Hearth",
    gain: "Volume",
    mechanicalSfx: "Gentle tactile sounds",

    settingsHeader: "40 European Neighborhoods",
    languageRow: "Language",
    tierMicroDesc: "Parks · Bakery · Hills · Rivers",
    tierStdDesc: "Old Town · Watermill · Ridge",
    tierDeepDesc: "Canals · Trams · Abbey · Aqueduct",
    tierHyperDesc: "Skyline · Lagoon · Funicular · Peak",
    settingsNote:
      "Each tier drafts from 7 Common, 2 Rare & 1 Super Rare block. Link rivers, boulevards, old-town lanes & alpine peaks for urban synergies.",
    quickPreviewLabel: "Quick preview mode",
    quickPreviewSub: "5–20s timers for testing",
    clearIslandBtn: "Clear & start new island",

    // Timer Console
    timerAria: "Focus timer console",
    restTag: "Rest · Recharge",
    haltedTag: "Paused · Ruin placed",
    completeTag: "Complete · Ready",
    previewSuffix: " · Preview",
    focusSuffix: " · Focus",
    restMini: "Rest",
    minimizeTip: "Minimize timer",
    expandConsoleTip: "Expand timer",
    notePrefix: "Note",
    buildPrefix: "Building",
    intentPlaceholder: "What are you building this session?",
    beginFocus: "Begin focus",
    pause: "Pause",
    resume: "Resume",
    cancel: "Cancel",
    abandon: "Abandon",
    graceTip: "Within grace window — cancels cleanly without leaving a ruin",
    abandonTip: "Halts construction and leaves a restorable ruin",
    skipRest: "Skip rest",
    restBtn: (dur: string) => `Rest · ${dur}`,
    nextFocus: "Next focus",
    startFresh: "Start fresh & restore",

    // Blueprint Dock
    synergyBadge: "Synergy",
    restoreRuinPrefix: "Restore ruin · ",
    hrmUnit: "Harmony",
    siteHaltedBadge: "Site halted",
    tierDraftBadge: (tier: string) => `${tier} blueprints`,
    draftInstrPenalty: "Select an empty plot to place the halted site.",
    draftInstrNormal: "Pick a neighborhood, then click any empty plot or ruin on your island.",
    draftInstrFull: "Island full — expand below to place this neighborhood.",
    rotateBtn: "Rotate [R]",
    rotateTip: "Rotate blueprint 90° (Shortcut: R)",
    dismissTip: "Dismiss blueprints",
    expandDockBtn: (n: number) => `Expand island to ${n}×${n} (keeps all neighborhoods)`,
    cardPop: "Pop",
    cardHrm: "Hrm",

    // Building Plaque
    plotPrefix: "Plot",
    ruinTag: "Ruin",
    dateKey: "Date",
    focusKey: "Focus",
    plaqueKey: "Session note",
    plaquePlaceholder: "Jot down what you worked on…",
    restoreNext: "Restore next session",
    clearRubble: "Clear site",
    demolish: "Demolish",

    // Photo mode & Whispers & Dialogs
    exitPhoto: "Exit photo mode [Esc]",
    whisper: "Drag to orbit · Scroll to zoom · Begin a focus session to build your first neighborhood",
    confirmResetMsg:
      "Clear your entire island and start anew on a fresh 3×3 meadow? Your focus history and streak will be preserved.",
    confirmResetBtn: "Clear island",
    cancelBtn: "Cancel",
    toastPlotCleared: "Plot cleared",
    toastRestoreNext: "Next focus session will restore this ruin",
    toastFocusComplete: "Focus complete — choose your new neighborhood",
    toastRestComplete: "Rest complete — ready for your next focus",
    toastHalted: "Session halted — place the site on your island",
    toastRaised: (name: string) => `${name} built`,
    toastExpanded: (n: number) => `Island expanded to ${n}×${n}`,
    toastReset: "Island cleared — fresh 3×3 meadow",

    // Print Studio
    printStudioCode: "Print Studio",
    framePlate: "Gallery Plate",
    framePostcard: "Postcard",
    frameBleed: "Full Bleed",
    composingPlate: "Composing 1600×1120 print…",
    printHint: "Native 3D capture · Pick a preset angle or switch to Free for custom orbit & tilt.",
    recapture: "Recapture",
    downloadPng: "Download PNG",
    plateSurvey: (n: number) => `PLATE 01 // ${n}×${n} · 1:500 URBAN SURVEY`,
    plateClass: "DISTRICT CLASSIFICATION",
    plateFocus: "FOCUS RECORD",
    plateStats: (title: string, pop: number, harmonyLabel: string) =>
      `${title.toUpperCase()}  ·  POP ${pop}  ·  HARMONY: ${harmonyLabel.toUpperCase()}`,
    postcardStats: (title: string, count: number, pop: number, harmonyLabel: string) =>
      `${title} · ${count} Districts · Pop. ${pop} · Harmony: ${harmonyLabel}`,
    postcardEdition: "CITYPOM · ARCHITECTURAL EDITION",
    postcardFocused: (dur: string) => `${dur} Focused`,
  },

  es: {
    // Stats (claros y acogedores)
    statPop: "Pob",
    statPopTip: "Población — habitantes totales viviendo en tus barrios",
    statHarmony: "Armonía",
    statHarmonyTip:
      "Armonía urbana — sube con parques, ríos, montañas y sinergias entre vecinos; baja con ruinas",
    statFocus: "Foco",
    statFocusTip: "Tiempo total de concentración registrado en esta isla",
    statStreak: "Racha",
    statStreakTip: "Sesiones de foco completadas consecutivamente",

    renameTitle: "Haz clic para renombrar la isla",
    islandNameAria: "Nombre de la isla",
    expandBtn: (n: number) => `Ampliar ${n}×${n}`,
    expandTipDefault: "Ampliar isla",
    morning: "Luz de Mañana",
    golden: "Hora Dorada",
    night: "Noche Estrellada",
    lensTip: "Cámara",
    resetCamTip: "Restablecer cámara",
    audioTip: "Sonido ambiente",
    hideHudTip: "Ocultar interfaz — vista limpia",
    printTip: "Capturar lámina o postal",
    printLabel: "Lámina",
    settingsTip: "Ajustes, idioma y niveles",
    guideTip: "Guía Urbana — Reglas, Sinergias y los 40 Barrios",
    guideLabel: "Guía",
    islandsTip: "Atlas de islas — cambia o crea hasta 5 islas",
    islandsLabel: "Islas",
    langTip: "Cambiar idioma (ES / EN)",

    audioHeader: "Sonido ambiente",
    ambientOff: "Silencio",
    ambientRain: "Lluvia",
    ambientBreeze: "Brisa",
    ambientCafe: "Hogar",
    gain: "Volumen",
    mechanicalSfx: "Sonidos suaves de interfaz",

    settingsHeader: "40 barrios europeos",
    languageRow: "Idioma",
    tierMicroDesc: "Parques · Horno · Colinas · Ríos",
    tierStdDesc: "Casco Antiguo · Molino · Cresta",
    tierDeepDesc: "Canales · Tranvía · Abadía · Acueducto",
    tierHyperDesc: "Torres · Laguna · Funicular · Pico",
    settingsNote:
      "Cada nivel sortea entre 7 barrios Comunes, 2 Raros y 1 Súper Raro. Une ríos, bulevares, calles antiguas y montañas para activar sinergias.",
    quickPreviewLabel: "Modo vista rápida",
    quickPreviewSub: "Timers de 5–20s para probar",
    clearIslandBtn: "Borrar y empezar nueva isla",

    // Timer Console
    timerAria: "Temporizador de foco",
    restTag: "Descanso · Recarga",
    haltedTag: "Detenido · Obra parada",
    completeTag: "Completado · Listo",
    previewSuffix: " · Prueba",
    focusSuffix: " · Foco",
    restMini: "Pausa",
    minimizeTip: "Minimizar reloj",
    expandConsoleTip: "Expandir reloj",
    notePrefix: "Nota",
    buildPrefix: "Obra",
    intentPlaceholder: "¿En qué vas a concentrarte en esta sesión?",
    beginFocus: "Empezar foco",
    pause: "Pausar",
    resume: "Reanudar",
    cancel: "Cancelar",
    abandon: "Abandonar",
    graceTip: "En margen de cortesía — cancela sin dejar ruina",
    abandonTip: "Detiene la obra y deja una ruina restaurable",
    skipRest: "Saltar descanso",
    restBtn: (dur: string) => `Descansar · ${dur}`,
    nextFocus: "Siguiente foco",
    startFresh: "Empezar de nuevo",

    // Blueprint Dock
    synergyBadge: "Sinergia",
    restoreRuinPrefix: "Restaurar ruina · ",
    hrmUnit: "Armonía",
    siteHaltedBadge: "Obra detenida",
    tierDraftBadge: (tier: string) => `Planos · ${tier}`,
    draftInstrPenalty: "Elige una parcela vacía para colocar la obra detenida.",
    draftInstrNormal: "Elige un barrio y haz clic en una parcela vacía o ruina de la isla.",
    draftInstrFull: "Isla llena — amplíala abajo para colocar este barrio.",
    rotateBtn: "Rotar [R]",
    rotateTip: "Rotar plano 90° (Atajo: R)",
    dismissTip: "Descartar planos",
    expandDockBtn: (n: number) => `Ampliar isla a ${n}×${n} (conserva todos los barrios)`,
    cardPop: "Pob",
    cardHrm: "Arm",

    // Building Plaque
    plotPrefix: "Parcela",
    ruinTag: "Ruina",
    dateKey: "Fecha",
    focusKey: "Foco",
    plaqueKey: "Recuerdo de sesión",
    plaquePlaceholder: "Anota en qué trabajaste…",
    restoreNext: "Restaurar en la próxima",
    clearRubble: "Limpiar solar",
    demolish: "Demoler",

    // Photo mode & Whispers & Dialogs
    exitPhoto: "Salir del modo foto [Esc]",
    whisper: "Arrastra para orbitar · Rueda para zoom · Empieza un foco para alzar tu primer barrio",
    confirmResetMsg:
      "¿Borrar toda la isla y empezar de nuevo en una pradera 3×3? Tu historial de sesiones y tu racha se conservarán.",
    confirmResetBtn: "Borrar isla",
    cancelBtn: "Cancelar",
    toastPlotCleared: "Parcela despejada",
    toastRestoreNext: "La próxima sesión restaurará esta ruina",
    toastFocusComplete: "Foco completado — elige tu nuevo barrio",
    toastRestComplete: "Descanso completado — listo para seguir",
    toastHalted: "Sesión detenida — coloca el solar en la isla",
    toastRaised: (name: string) => `${name} alzado`,
    toastExpanded: (n: number) => `Isla ampliada a ${n}×${n}`,
    toastReset: "Isla reiniciada — nueva pradera 3×3",

    // Print Studio
    printStudioCode: "Estudio de lámina",
    framePlate: "Lámina galería",
    framePostcard: "Postal",
    frameBleed: "A sangre",
    composingPlate: "Componiendo lámina 1600×1120…",
    printHint: "Captura 3D nativa · Elige un encuadre o usa Libre para ajustar giro, altura y zoom.",
    recapture: "Recapturar",
    downloadPng: "Descargar PNG",
    plateSurvey: (n: number) => `LÁMINA 01 // ${n}×${n} · PLANO URBANO 1:500`,
    plateClass: "CLASIFICACIÓN URBANA",
    plateFocus: "REGISTRO DE FOCO",
    plateStats: (title: string, pop: number, harmonyLabel: string) =>
      `${title.toUpperCase()}  ·  POB ${pop}  ·  ARMONÍA: ${harmonyLabel.toUpperCase()}`,
    postcardStats: (title: string, count: number, pop: number, harmonyLabel: string) =>
      `${title} · ${count} Barrios · Pob. ${pop} · Armonía: ${harmonyLabel}`,
    postcardEdition: "CITYPOM · EDICIÓN ARQUITECTÓNICA",
    postcardFocused: (dur: string) => `${dur} de foco`,
  },
} as const;
