"use client";

import { useState, useEffect, useMemo } from "react";
import {
  CityMetrics,
  GridState,
  HarmonyTierId,
  IslandCharters,
  Locale,
  Position,
  SessionRecord,
  SessionTier,
} from "@/lib/types";
import { TIER_BUILDING_TYPES } from "@/lib/buildings";
import { CHARTER_CATALOG, getCharterProgress, getLocalizedCharter } from "@/lib/charters";
import { formatDuration } from "@/lib/timerLogic";
import {
  getActiveSynergyCounts,
  getHarmonyGrade,
  SYNERGY_RULES_CATALOG,
} from "@/lib/gameLogic";
import {
  getHarmonyTierInfo,
  getLocalizedBuilding,
  getRarityLabel,
  getSynergyRuleText,
  getTierLabelLocalized,
} from "@/lib/i18n";
import { Award, Check, MapPin, X } from "lucide-react";
import { HarmonyLeafPip } from "./CraftOrnaments";
import styles from "./FieldGuideModal.module.css";

export type GuideTab = "synergies" | "chronicle" | "rules" | "catalog";

interface Props {
  initialTab?: GuideTab;
  locale: Locale;
  grid: GridState;
  sessions: SessionRecord[];
  charters: IslandCharters;
  metrics: CityMetrics;
  demoMode: boolean;
  onFocusBuilding?: (pos: Position) => void;
  onClose: () => void;
}

const HARMONY_ORDER: HarmonyTierId[] = [
  "strained",
  "calm",
  "balanced",
  "thriving",
  "idyllic",
];

const TIER_ORDER: SessionTier[] = ["micro", "standard", "deep", "hyper"];

export function FieldGuideModal({
  initialTab = "synergies",
  locale,
  grid,
  sessions,
  charters,
  metrics,
  demoMode,
  onFocusBuilding,
  onClose,
}: Props) {
  const [tab, setTab] = useState<GuideTab>(initialTab);
  const es = locale === "es";

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const activeSynergies = useMemo(() => getActiveSynergyCounts(grid), [grid]);
  const builtTypes = useMemo(() => {
    const set = new Set<string>();
    for (const b of Object.values(grid.cells)) set.add(b.type);
    return set;
  }, [grid]);

  const sessionToBuilding = useMemo(() => {
    const map = new Map<string, Position>();
    for (const b of Object.values(grid.cells)) {
      map.set(b.sessionId, b.position);
    }
    return map;
  }, [grid]);

  const chronicleStats = useMemo(() => {
    const completed = sessions.filter((s) => s.status === "completed");
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = startOfToday - 6 * 86_400_000;
    let todayMs = 0;
    let weekMs = 0;
    let totalMs = 0;
    for (const s of completed) {
      totalMs += s.duration;
      if (s.endTime >= startOfToday) todayMs += s.duration;
      if (s.endTime >= weekAgo) weekMs += s.duration;
    }
    return { todayMs, weekMs, totalMs, completedCount: completed.length };
  }, [sessions]);

  const activeSynCount = Object.keys(activeSynergies).length;
  const discoveredCount = useMemo(() => {
    let n = 0;
    for (const tier of TIER_ORDER) {
      for (const type of TIER_BUILDING_TYPES[tier]) {
        if (builtTypes.has(type)) n++;
      }
    }
    return n;
  }, [builtTypes]);

  return (
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={es ? "Guía Urbana de CityPom" : "CityPom Urban Field Guide"}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.code}>
              {es ? "Cuaderno de campo" : "Field guide"}
            </span>
            <h2 className={styles.title}>
              {es ? "Secretos de tu isla" : "How Your Island Comes Alive"}
            </h2>
          </div>

          <div className={styles.tabs} role="tablist">
            <button
              role="tab"
              aria-selected={tab === "synergies"}
              className={`${styles.tab} ${tab === "synergies" ? styles.tabActive : ""}`}
              onClick={() => setTab("synergies")}
            >
              {es ? `Sinergias (${activeSynCount}/11)` : `Synergies (${activeSynCount}/11)`}
            </button>
            <button
              role="tab"
              aria-selected={tab === "chronicle"}
              className={`${styles.tab} ${tab === "chronicle" ? styles.tabActive : ""}`}
              onClick={() => setTab("chronicle")}
            >
              {es ? `Crónica (${sessions.length})` : `Chronicle (${sessions.length})`}
            </button>
            <button
              role="tab"
              aria-selected={tab === "rules"}
              className={`${styles.tab} ${tab === "rules" ? styles.tabActive : ""}`}
              onClick={() => setTab("rules")}
            >
              {es ? "Cómo jugar" : "How it works"}
            </button>
            <button
              role="tab"
              aria-selected={tab === "catalog"}
              className={`${styles.tab} ${tab === "catalog" ? styles.tabActive : ""}`}
              onClick={() => setTab("catalog")}
            >
              {es ? `40 barrios (${discoveredCount}/40)` : `40 blocks (${discoveredCount}/40)`}
            </button>
          </div>

          <button
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={es ? "Cerrar guía" : "Close guide"}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.body}>
          {tab === "synergies" && (
            <div className={styles.section}>
              <p className={styles.lead}>
                {es
                  ? "Un buen pueblo se nota en cómo se acompañan sus barrios: un río que busca el acantilado, una plaza arropada por fachadas o un balcón entre cumbres. Para alcanzar el grado «De cuento» (V) necesitarás 0 ruinas y al menos 4 sinergias distintas."
                  : "A great little town shines in how neighbors care for one another: a stream racing to the cliff, a square hugged by rooftops, or peaks overlooking the water. Reaching Storybook (V) takes zero ruins and at least 4 distinct synergies."}
              </p>

              <div className={styles.synGrid}>
                {SYNERGY_RULES_CATALOG.map((rule) => {
                  const text = getSynergyRuleText(rule.id, locale);
                  const count = activeSynergies[rule.id] ?? 0;
                  return (
                    <div
                      key={rule.id}
                      className={`${styles.synCard} ${count > 0 ? styles.synCardActive : ""}`}
                    >
                      <div className={styles.synTop}>
                        <span className={styles.synName}>{text.name}</span>
                        {count > 0 ? (
                          <span className={styles.activePill}>
                            <Check size={10} />
                            {es ? `Activa ×${count}` : `Active ×${count}`}
                          </span>
                        ) : (
                          <span className={styles.inactivePill}>
                            {es ? "Sin activar" : "Not yet"}
                          </span>
                        )}
                      </div>
                      <p className={styles.synRule}>{text.rule}</p>
                      <div className={styles.synMeta}>
                        <span>
                          {es ? "Armonía" : "Harmony"} {getHarmonyGrade(rule.harmony)}
                        </span>
                        <span>
                          {es ? "Hab." : "Folks"} +{rule.population}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "chronicle" && (
            <div className={styles.section}>
              {/* Calm productivity & Council Charter summary */}
              <div className={styles.chronicleSummary}>
                <div className={styles.summaryTile}>
                  <span className={styles.summaryKey}>{es ? "Hoy" : "Today"}</span>
                  <strong className={styles.summaryVal}>
                    {formatDuration(chronicleStats.todayMs)}
                  </strong>
                </div>
                <div className={styles.summaryTile}>
                  <span className={styles.summaryKey}>{es ? "Últimos 7 días" : "Last 7 days"}</span>
                  <strong className={styles.summaryVal}>
                    {formatDuration(chronicleStats.weekMs)}
                  </strong>
                </div>
                <div className={styles.summaryTile}>
                  <span className={styles.summaryKey}>{es ? "Total isla" : "Island total"}</span>
                  <strong className={styles.summaryVal}>
                    {formatDuration(chronicleStats.totalMs)}
                  </strong>
                </div>
                <div className={styles.summaryTile}>
                  <span className={styles.summaryKey}>{es ? "Sellos de cera" : "Wax seals"}</span>
                  <strong className={styles.summaryVal}>
                    {charters.completed.length}/{CHARTER_CATALOG.length}
                  </strong>
                </div>
              </div>

              {/* Active Council Charters & Wax Seal progress */}
              <div className={styles.chartersBox}>
                <div className={styles.chartersHead}>
                  <span className={styles.chartersTitle}>
                    <Award size={14} />
                    {es ? "Encargos del Concejo" : "Council Charters"}
                  </span>
                  <span className={styles.tokenBadge}>
                    {es
                      ? `Nuevo boceto ×${charters.rerollTokens}`
                      : `Fresh Sketch ×${charters.rerollTokens}`}
                  </span>
                </div>
                {charters.active.length > 0 ? (
                  <div className={styles.charterGrid}>
                    {charters.active.map((cid) => {
                      const info = getLocalizedCharter(cid, locale);
                      const progress = getCharterProgress(cid, grid, metrics, locale);
                      return (
                        <div key={cid} className={styles.charterCard}>
                          <span className={styles.charterName}>
                            {info.title}
                            {progress ? ` · ${progress}` : ""}
                          </span>
                          <p className={styles.charterDesc}>{info.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={styles.charterDone}>
                    {es
                      ? "¡Has sellado los 12 encargos del Concejo en esta isla!"
                      : "All 12 Council Charters sealed on this island!"}
                  </p>
                )}
              </div>

              {/* Reverse-chronological session diary */}
              <div className={styles.logWrap}>
                <div className={styles.logHeader}>
                  <span>{es ? "Diario de sesiones" : "Session diary"}</span>
                  <span>
                    {es
                      ? "Pulsa una entrada para localizar su barrio en la isla"
                      : "Click an entry to focus its neighborhood on the island"}
                  </span>
                </div>

                {sessions.length === 0 ? (
                  <p className={styles.emptyLog}>
                    {es
                      ? "Todavía no hay sesiones registradas en esta isla. Completa tu primer Pomodoro para escribir la primera página."
                      : "No sessions recorded on this island yet. Finish your first focus stretch to write its opening page."}
                  </p>
                ) : (
                  <div className={styles.logList}>
                    {[...sessions].reverse().map((s) => {
                      const pos = sessionToBuilding.get(s.id) ?? null;
                      const bDef = s.buildingType
                        ? getLocalizedBuilding(s.buildingType, locale)
                        : null;
                      const dateStr = new Date(s.endTime).toLocaleDateString(
                        es ? "es-ES" : "en-US",
                        { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }
                      );
                      const isCanceled = s.status === "canceled";
                      return (
                        <div
                          key={s.id}
                          className={`${styles.logRow} ${pos ? styles.logRowClickable : ""} ${
                            isCanceled ? styles.logRowCanceled : ""
                          }`}
                          onClick={() => {
                            if (pos && onFocusBuilding) {
                              onFocusBuilding(pos);
                              onClose();
                            }
                          }}
                          role={pos ? "button" : undefined}
                          tabIndex={pos ? 0 : undefined}
                          onKeyDown={(e) => {
                            if (pos && onFocusBuilding && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              onFocusBuilding(pos);
                              onClose();
                            }
                          }}
                        >
                          <span
                            className={styles.logSwatch}
                            style={{ backgroundColor: bDef?.swatch ?? "#9c8a78" }}
                          />
                          <div className={styles.logMain}>
                            <div className={styles.logTitleRow}>
                              <span className={styles.logBuilding}>
                                {bDef
                                  ? bDef.displayName
                                  : isCanceled
                                  ? es
                                    ? "Sesión detenida"
                                    : "Paused session"
                                  : es
                                  ? "Sesión completada"
                                  : "Completed session"}
                              </span>
                              <span className={styles.logDur}>
                                {formatDuration(s.duration)}
                                {s.tier ? ` · ${getTierLabelLocalized(s.tier, locale)}` : ""}
                              </span>
                            </div>
                            {s.intent && <p className={styles.logIntent}>«{s.intent}»</p>}
                          </div>
                          <div className={styles.logRight}>
                            <span className={styles.logDate}>{dateStr}</span>
                            {pos && (
                              <span className={styles.locateHint}>
                                <MapPin size={11} />
                                {pos.row + 1},{pos.col + 1}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "rules" && (
            <div className={styles.section}>
              <div className={styles.platesGrid}>
                <div className={styles.rulePlate}>
                  <span className={styles.plateNum}>I</span>
                  <h3 className={styles.plateTitle}>
                    {es ? "Tu tiempo da forma a la isla" : "Focus blooms into neighborhoods"}
                  </h3>
                  <p className={styles.plateText}>
                    {es
                      ? `Cada duración (${demoMode ? "5s · 10s · 15s · 20s" : "15m · 25m · 50m · 90m"}) reparte 3 cartas de entre 10 barrios propios: 7 comunes, 2 raros y 1 joya única. En todos los niveles conviven casas, agua y montañas.`
                      : `Each session length (${demoMode ? "5s · 10s · 15s · 20s" : "15m · 25m · 50m · 90m"}) deals 3 cards from 10 distinct blocks: 7 common, 2 rare, and 1 rare gem — blending architecture, water, and peaks across every tier.`}
                  </p>
                </div>

                <div className={styles.rulePlate}>
                  <span className={styles.plateNum}>II</span>
                  <h3 className={styles.plateTitle}>
                    {es ? "Caminos y aguas que cobran vida" : "Streets & streams that adapt"}
                  </h3>
                  <p className={styles.plateText}>
                    {es
                      ? "Cada barrio orienta sus calles hacia sus vecinos (siempre puedes girarlo con [R]). Los bloques de agua forman un lago tranquilo si duermen solos, brotan en cascada junto al borde o enlazan ríos y canales sin cortes."
                      : "Streets naturally turn to meet their neighbors (press [R] anytime to rotate). Water settles into a quiet pond alone, springs into a cliff waterfall at the rim, or weaves into curving rivers and canals."}
                  </p>
                </div>

                <div className={styles.rulePlate}>
                  <span className={styles.plateNum}>III</span>
                  <h3 className={styles.plateTitle}>
                    {es ? "Obras en pausa y crecimiento" : "Second chances & room to grow"}
                  </h3>
                  <p className={styles.plateText}>
                    {es
                      ? "Dejar una sesión a medias pasada la cortesía deja una obra en pausa que apaga un poco la armonía; construir encima en tu siguiente sesión la rehabilita con premio de Renacer Urbano. Tu isla crece 3×3 → 5×5 → 7×7 sin perder nada."
                      : "Stopping mid-session past the early grace window leaves a quiet ruin that dims island harmony; building atop it next session restores the plot with a Second Bloom bonus. Islands expand 3×3 → 5×5 → 7×7 without losing a single roof."}
                  </p>
                </div>
              </div>

              <div className={styles.ladderWrap}>
                <div className={styles.ladderHeader}>
                  <span>{es ? "Pulso de armonía (5 grados)" : "Island harmony (5 tiers)"}</span>
                  <span>
                    {es
                      ? "Equilibrio vivo entre la calidad de tus barrios, sus sinergias y los solares en pausa"
                      : "A living balance of neighborhood craft, neighbor synergies, and tended plots"}
                  </span>
                </div>
                <div className={styles.ladderRows}>
                  {HARMONY_ORDER.map((tid, idx) => {
                    const info = getHarmonyTierInfo(tid, locale);
                    const isCurrent = metrics.harmonyTier === tid;
                    return (
                      <div
                        key={tid}
                        className={`${styles.ladderRow} ${isCurrent ? styles.ladderRowActive : ""}`}
                      >
                        <span className={styles.ladderNum}>{info.roman}</span>
                        <span className={styles.ladderName}>{info.label}</span>
                        <span className={styles.ladderPips} aria-hidden>
                          {[1, 2, 3, 4, 5].map((n) => {
                            const filled = n <= idx + 1;
                            const tone = !filled
                              ? "empty"
                              : tid === "strained"
                              ? "strained"
                              : tid === "idyllic"
                              ? "idyllic"
                              : "sage";
                            return (
                              <span
                                key={n}
                                className={`${styles.pipLeaf} ${
                                  tone === "strained"
                                    ? styles.pipDanger
                                    : tone === "idyllic"
                                    ? styles.pipGold
                                    : tone === "sage"
                                    ? styles.pipSage
                                    : styles.pipEmpty
                                }`}
                              >
                                <HarmonyLeafPip filled={filled} tone={tone} />
                              </span>
                            );
                          })}
                        </span>
                        <span className={styles.ladderHint}>{info.hint}</span>
                        {isCurrent && (
                          <span className={styles.currentBadge}>
                            {es ? "Actual" : "Current"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === "catalog" && (
            <div className={styles.section}>
              <p className={styles.lead}>
                {es
                  ? "Colección completa de los 40 barrios europeos (10 por cada tipo de sesión). Los que llevan marca verde ya descansan sobre tu isla actual."
                  : "Complete collection of all 40 European neighborhoods (10 for each session length). Green checkmarks celebrate the ones already standing on your current island."}
              </p>

              <div className={styles.catalogTiers}>
                {TIER_ORDER.map((tier) => {
                  const types = TIER_BUILDING_TYPES[tier];
                  const tierLabel = getTierLabelLocalized(tier, locale);
                  const dur =
                    tier === "micro"
                      ? demoMode
                        ? "5s"
                        : "15m"
                      : tier === "standard"
                      ? demoMode
                        ? "10s"
                        : "25m"
                      : tier === "deep"
                      ? demoMode
                        ? "15s"
                        : "50m"
                      : demoMode
                      ? "20s"
                      : "90m";
                  return (
                    <div key={tier} className={styles.tierBlock}>
                      <div className={styles.tierBlockHead}>
                        <span>
                          {dur} · {tierLabel} (10)
                        </span>
                        <span>
                          {es ? "7 comunes · 2 raros · 1 joya única" : "7 common · 2 rare · 1 rare gem"}
                        </span>
                      </div>
                      <div className={styles.tierGrid}>
                        {types.map((type) => {
                          const def = getLocalizedBuilding(type, locale);
                          const rarity = getRarityLabel(def.rarity, locale, true);
                          const built = builtTypes.has(type);
                          return (
                            <div
                              key={type}
                              className={`${styles.blockItem} ${built ? styles.blockItemBuilt : ""}`}
                            >
                              <div className={styles.blockHead}>
                                <span
                                  className={styles.swatch}
                                  style={{ backgroundColor: def.swatch }}
                                />
                                <span className={styles.blockName}>{def.displayName}</span>
                                {rarity && (
                                  <span
                                    className={
                                      def.rarity === "super_rare"
                                        ? styles.stampSuper
                                        : styles.stampRare
                                    }
                                  >
                                    {rarity}
                                  </span>
                                )}
                                {built && (
                                  <span className={styles.builtCheck} title={es ? "Alzado en tu isla" : "Standing on your island"}>
                                    <Check size={11} />
                                  </span>
                                )}
                              </div>
                              <div className={styles.blockMeta}>
                                <span>{def.displayRoadLabel}</span>
                                <span>
                                  {es ? "Hab." : "Folks"} +{def.population} · {es ? "Arm." : "Hrm"}{" "}
                                  {getHarmonyGrade(def.harmony)}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
