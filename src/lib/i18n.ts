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
    if (rarity === "super_rare") return compact ? "★ SÚPER" : "★ SÚPER RARO";
    return "RARO";
  }
  if (rarity === "super_rare") return compact ? "★ SUPER" : "★ SUPER RARE";
  return "RARE";
}

// ─── Full UI Copy Dictionary ──────────────────────────────────────────────────

export const UI_STRINGS = {
  en: {
    // Stats (clear, non-cryptic!)
    statPop: "POP",
    statPopTip: "Population — total residents living across your neighborhoods",
    statHarmony: "HARMONY",
    statHarmonyTip:
      "Urban Harmony — rises with parks, rivers, mountains & neighbor synergies; drops with abandoned ruins",
    statFocus: "FOCUS",
    statFocusTip: "Total focus time logged on this island",
    statStreak: "STREAK",
    statStreakTip: "Consecutive completed focus sessions",

    renameTitle: "Click to rename island",
    islandNameAria: "Island name",
    expandBtn: (n: number) => `EXPAND ${n}×${n}`,
    expandTipDefault: "Expand island",
    morning: "Morning Light",
    golden: "Golden Hour",
    night: "Starlight Night",
    lensTip: "Switch between Orthographic Isometric (ISO) and Perspective (3D) lens",
    resetCamTip: "Reset camera angle",
    audioTip: "Soundscape & Audio",
    hideHudTip: "Hide HUD — inspect island cleanly",
    printTip: "Capture architectural print",
    printLabel: "PRINT",
    settingsTip: "System, Language & Catalog",
    guideTip: "Urban Field Guide — Rules, Synergies & 40 Neighborhoods",
    guideLabel: "GUIDE",
    langTip: "Switch language (EN / ES)",

    audioHeader: "AUDIO // SOUNDSCAPE",
    ambientOff: "OFF",
    ambientRain: "RAIN",
    ambientBreeze: "BREEZE",
    ambientCafe: "HEARTH",
    gain: "GAIN",
    mechanicalSfx: "MECHANICAL SFX",

    settingsHeader: "SYS // 40 EUROPEAN NEIGHBORHOODS",
    languageRow: "LANGUAGE",
    tierMicroDesc: "Parks · Bakery · Hills · Rivers",
    tierStdDesc: "Old Town · Watermill · Ridge",
    tierDeepDesc: "Canals · Trams · Abbey · Aqueduct",
    tierHyperDesc: "Skyline · Lagoon · Funicular · Peak",
    settingsNote:
      "Each tier drafts from 7 Common, 2 Rare & 1 Super Rare block. Link rivers, boulevards, old-town lanes & alpine peaks for urban synergies.",
    quickPreviewLabel: "QUICK PREVIEW MODE",
    quickPreviewSub: "5–20s timers for testing",
    clearIslandBtn: "CLEAR & NEW ISLAND",

    // Timer Console
    timerAria: "Focus timer console",
    restTag: "REST // RECHARGE",
    haltedTag: "HALTED // RUIN PLACED",
    completeTag: "COMPLETE // READY",
    previewSuffix: " · PREVIEW",
    focusSuffix: " · FOCUS",
    restMini: "REST",
    minimizeTip: "Minimize console",
    expandConsoleTip: "Expand console",
    notePrefix: "NOTE",
    buildPrefix: "BUILD",
    intentPlaceholder: "What are you building this session?",
    beginFocus: "BEGIN FOCUS",
    pause: "PAUSE",
    resume: "RESUME",
    cancel: "CANCEL",
    abandon: "ABANDON",
    graceTip: "Within grace window — cancels cleanly without leaving a ruin",
    abandonTip: "Halts construction and leaves a restorable ruin",
    skipRest: "SKIP REST",
    restBtn: (dur: string) => `REST · ${dur}`,
    nextFocus: "NEXT FOCUS",
    startFresh: "START FRESH & RESTORE",

    // Blueprint Dock
    synergyBadge: "SYNERGY",
    restoreRuinPrefix: "RESTORE RUIN · ",
    hrmUnit: "HARMONY",
    siteHaltedBadge: "SITE HALTED",
    tierDraftBadge: (tier: string) => `${tier.toUpperCase()} DRAFT`,
    draftInstrPenalty: "Select an empty plot to place the halted site.",
    draftInstrNormal: "Select a blueprint, then click any empty plot or ruin on the island.",
    draftInstrFull: "Island full — expand below to place this structure.",
    rotateBtn: "ROTATE [R]",
    rotateTip: "Rotate blueprint 90° (Shortcut: R)",
    dismissTip: "Dismiss blueprint",
    expandDockBtn: (n: number) => `EXPAND ISLAND TO ${n}×${n} (PRESERVES ALL BUILDINGS)`,
    cardPop: "POP",
    cardHrm: "HRM",

    // Building Plaque
    plotPrefix: "PLOT",
    ruinTag: "RUIN",
    dateKey: "DATE",
    focusKey: "FOCUS",
    plaqueKey: "SESSION PLAQUE",
    plaquePlaceholder: "Engrave what you worked on…",
    restoreNext: "RESTORE NEXT SESSION",
    clearRubble: "CLEAR RUBBLE",
    demolish: "DEMOLISH",

    // Photo mode & Whispers & Dialogs
    exitPhoto: "EXIT PHOTO MODE [ESC]",
    whisper: "DRAG TO ORBIT // SCROLL TO ZOOM // BEGIN FOCUS TO RAISE YOUR FIRST STRUCTURE",
    confirmResetMsg:
      "Clear your entire island and start anew on a fresh 3×3 meadow? Your focus history and streak will be preserved.",
    confirmResetBtn: "Clear island",
    cancelBtn: "Cancel",
    toastPlotCleared: "PLOT CLEARED",
    toastRestoreNext: "NEXT FOCUS SESSION WILL RESTORE THIS RUIN",
    toastFocusComplete: "FOCUS COMPLETE // SELECT A BLUEPRINT",
    toastRestComplete: "REST COMPLETE // READY FOR NEXT FOCUS",
    toastHalted: "SESSION HALTED // PLACE SITE ON ISLAND",
    toastRaised: (name: string) => `${name.toUpperCase()} RAISED`,
    toastExpanded: (n: number) => `ISLAND EXPANDED TO ${n}×${n}`,
    toastReset: "ISLAND CLEARED // FRESH 3×3 MEADOW",

    // Print Studio
    printStudioCode: "PRINT STUDIO",
    framePlate: "GALLERY PLATE",
    framePostcard: "POSTCARD",
    frameBleed: "FULL BLEED",
    composingPlate: "COMPOSING 1600×1120 PLATE…",
    printHint: "100% native 3D capture · Pick a preset camera angle or switch to FREE for custom orbit & tilt.",
    recapture: "RECAPTURE",
    downloadPng: "DOWNLOAD PNG",
    plateSurvey: (n: number) => `PLATE 01 // ${n}×${n} · 1:500 URBAN SURVEY`,
    plateClass: "DISTRICT CLASSIFICATION",
    plateFocus: "FOCUS RECORD",
    plateStats: (title: string, pop: number, harmonyLabel: string) =>
      `${title.toUpperCase()}  ·  POP ${pop}  ·  HARMONY: ${harmonyLabel.toUpperCase()}`,
    postcardStats: (title: string, count: number, pop: number, harmonyLabel: string) =>
      `${title} · ${count} Districts · Pop. ${pop} · Harmony: ${harmonyLabel}`,
    postcardEdition: "CITYPOM // ARCHITECTURAL EDITION",
    postcardFocused: (dur: string) => `${dur} Focused`,
  },

  es: {
    // Stats (claros y en español!)
    statPop: "POB",
    statPopTip: "Población — habitantes totales viviendo en tus barrios",
    statHarmony: "ARMONÍA",
    statHarmonyTip:
      "Armonía urbana — sube con parques, ríos, montañas y sinergias entre vecinos; baja con ruinas",
    statFocus: "FOCO",
    statFocusTip: "Tiempo total de concentración registrado en esta isla",
    statStreak: "RACHA",
    statStreakTip: "Sesiones de foco completadas consecutivamente",

    renameTitle: "Haz clic para renombrar la isla",
    islandNameAria: "Nombre de la isla",
    expandBtn: (n: number) => `AMPLIAR ${n}×${n}`,
    expandTipDefault: "Ampliar isla",
    morning: "Luz de Mañana",
    golden: "Hora Dorada",
    night: "Noche Estrellada",
    lensTip: "Alternar entre cámara isométrica (ISO) y perspectiva (3D)",
    resetCamTip: "Restablecer cámara",
    audioTip: "Sonido y ambiente",
    hideHudTip: "Ocultar interfaz — modo foto",
    printTip: "Capturar lámina arquitectónica",
    printLabel: "LÁMINA",
    settingsTip: "Sistema, idioma y catálogo",
    guideTip: "Guía Urbana — Reglas, Sinergias y los 40 Barrios",
    guideLabel: "GUÍA",
    langTip: "Cambiar idioma (ES / EN)",

    audioHeader: "AUDIO // AMBIENTE",
    ambientOff: "NO",
    ambientRain: "LLUVIA",
    ambientBreeze: "BRISA",
    ambientCafe: "HOGAR",
    gain: "VOLUMEN",
    mechanicalSfx: "SONIDOS MECÁNICOS",

    settingsHeader: "SISTEMA // 40 BARRIOS EUROPEOS",
    languageRow: "IDIOMA",
    tierMicroDesc: "Parques · Horno · Colinas · Ríos",
    tierStdDesc: "Casco Antiguo · Molino · Cresta",
    tierDeepDesc: "Canales · Tranvía · Abadía · Acueducto",
    tierHyperDesc: "Torres · Laguna · Funicular · Pico",
    settingsNote:
      "Cada nivel sortea entre 7 barrios Comunes, 2 Raros y 1 Súper Raro. Une ríos, bulevares, calles antiguas y montañas para activar sinergias.",
    quickPreviewLabel: "MODO VISTA RÁPIDA",
    quickPreviewSub: "Timers de 5–20s para probar",
    clearIslandBtn: "BORRAR Y NUEVA ISLA",

    // Timer Console
    timerAria: "Consola de temporizador de foco",
    restTag: "DESCANSO // RECARGA",
    haltedTag: "DETENIDO // OBRA PARADA",
    completeTag: "COMPLETADO // LISTO",
    previewSuffix: " · PRUEBA",
    focusSuffix: " · FOCO",
    restMini: "PAUSA",
    minimizeTip: "Minimizar consola",
    expandConsoleTip: "Expandir consola",
    notePrefix: "NOTA",
    buildPrefix: "OBRA",
    intentPlaceholder: "¿En qué vas a concentrarte en esta sesión?",
    beginFocus: "EMPEZAR FOCO",
    pause: "PAUSAR",
    resume: "REANUDAR",
    cancel: "CANCELAR",
    abandon: "ABANDONAR",
    graceTip: "En margen de cortesía — cancela sin dejar ruina",
    abandonTip: "Detiene la obra y deja una ruina restaurable",
    skipRest: "SALTAR DESCANSO",
    restBtn: (dur: string) => `DESCANSAR · ${dur}`,
    nextFocus: "SIGUIENTE FOCO",
    startFresh: "EMPEZAR DE NUEVO",

    // Blueprint Dock
    synergyBadge: "SINERGIA",
    restoreRuinPrefix: "RESTAURAR RUINA · ",
    hrmUnit: "ARMONÍA",
    siteHaltedBadge: "OBRA DETENIDA",
    tierDraftBadge: (tier: string) => `PLANOS · ${tier.toUpperCase()}`,
    draftInstrPenalty: "Elige una parcela vacía para colocar la obra detenida.",
    draftInstrNormal: "Elige un plano y haz clic en una parcela vacía o ruina de la isla.",
    draftInstrFull: "Isla llena — amplíala abajo para colocar este barrio.",
    rotateBtn: "ROTAR [R]",
    rotateTip: "Rotar plano 90° (Atajo: R)",
    dismissTip: "Descartar planos",
    expandDockBtn: (n: number) => `AMPLIAR ISLA A ${n}×${n} (CONSERVA TODOS LOS BARRIOS)`,
    cardPop: "POB",
    cardHrm: "ARM",

    // Building Plaque
    plotPrefix: "PARCELA",
    ruinTag: "RUINA",
    dateKey: "FECHA",
    focusKey: "FOCO",
    plaqueKey: "PLACA DE SESIÓN",
    plaquePlaceholder: "Graba en qué trabajaste…",
    restoreNext: "RESTAURAR EN LA PRÓXIMA",
    clearRubble: "LIMPIAR SOLAR",
    demolish: "DEMOLER",

    // Photo mode & Whispers & Dialogs
    exitPhoto: "SALIR DEL MODO FOTO [ESC]",
    whisper: "ARRASTRA PARA ORBITAR // RUEDA PARA ZOOM // EMPIEZA UN FOCO PARA ALZAR TU PRIMER BARRIO",
    confirmResetMsg:
      "¿Borrar toda la isla y empezar de nuevo en una pradera 3×3? Tu historial de sesiones y tu racha se conservarán.",
    confirmResetBtn: "Borrar isla",
    cancelBtn: "Cancelar",
    toastPlotCleared: "PARCELA DESPEJADA",
    toastRestoreNext: "LA PRÓXIMA SESIÓN RESTAURARÁ ESTA RUINA",
    toastFocusComplete: "FOCO COMPLETADO // ELIGE UN PLANO",
    toastRestComplete: "DESCANSO COMPLETADO // LISTO PARA FOCO",
    toastHalted: "SESIÓN DETENIDA // COLOCA EL SOLAR EN LA ISLA",
    toastRaised: (name: string) => `${name.toUpperCase()} ALZADO`,
    toastExpanded: (n: number) => `ISLA AMPLIADA A ${n}×${n}`,
    toastReset: "ISLA REINICIADA // PRADERA 3×3",

    // Print Studio
    printStudioCode: "ESTUDIO DE LÁMINA",
    framePlate: "LÁMINA GALERÍA",
    framePostcard: "POSTAL",
    frameBleed: "A SANGRE",
    composingPlate: "COMPONIENDO LÁMINA 1600×1120…",
    printHint: "Captura 3D 100% nativa · Elige un encuadre predefinido o usa LIBRE para ajustar giro, altura y zoom.",
    recapture: "RECAPTURAR",
    downloadPng: "DESCARGAR PNG",
    plateSurvey: (n: number) => `LÁMINA 01 // ${n}×${n} · PLANO URBANO 1:500`,
    plateClass: "CLASIFICACIÓN URBANA",
    plateFocus: "REGISTRO DE FOCO",
    plateStats: (title: string, pop: number, harmonyLabel: string) =>
      `${title.toUpperCase()}  ·  POB ${pop}  ·  ARMONÍA: ${harmonyLabel.toUpperCase()}`,
    postcardStats: (title: string, count: number, pop: number, harmonyLabel: string) =>
      `${title} · ${count} Barrios · Pob. ${pop} · Armonía: ${harmonyLabel}`,
    postcardEdition: "CITYPOM // EDICIÓN ARQUITECTÓNICA",
    postcardFocused: (dur: string) => `${dur} de foco`,
  },
} as const;
