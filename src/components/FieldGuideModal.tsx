"use client";

import { useState, useEffect, useMemo } from "react";
import { CityMetrics, GridState, HarmonyTierId, Locale, SessionTier } from "@/lib/types";
import { TIER_BUILDING_TYPES } from "@/lib/buildings";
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
import { Check, X } from "lucide-react";
import { HarmonyLeafPip } from "./CraftOrnaments";
import styles from "./FieldGuideModal.module.css";

export type GuideTab = "synergies" | "rules" | "catalog";

interface Props {
  initialTab?: GuideTab;
  locale: Locale;
  grid: GridState;
  metrics: CityMetrics;
  demoMode: boolean;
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
  metrics,
  demoMode,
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
              {es ? "Guía urbana" : "Field guide"}
            </span>
            <h2 className={styles.title}>
              {es ? "Cómo funciona tu isla" : "How Your Island Works"}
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
              aria-selected={tab === "rules"}
              className={`${styles.tab} ${tab === "rules" ? styles.tabActive : ""}`}
              onClick={() => setTab("rules")}
            >
              {es ? "Reglas y armonía" : "Rules & harmony"}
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
                  ? "Las sinergias premian la planificación urbanística real: corredores fluviales, plazas rodeadas, ejes monumentales o cumbres en el borde. Alcanzar el nivel Idílica (V) exige 0 ruinas y al menos 4 tipos distintos de sinergia."
                  : "Synergies reward genuine urban planning: flowing river corridors, fully framed plazas, monumental axes, and cliffside alpine ranges. Reaching Idyllic (V) requires 0 ruins and at least 4 distinct synergy types."}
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
                          {es ? "Pob" : "Pop"} +{rule.population}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === "rules" && (
            <div className={styles.section}>
              <div className={styles.platesGrid}>
                <div className={styles.rulePlate}>
                  <span className={styles.plateNum}>01</span>
                  <h3 className={styles.plateTitle}>
                    {es ? "Concentración → 3 Planos" : "Focus → 3 Blueprints"}
                  </h3>
                  <p className={styles.plateText}>
                    {es
                      ? `Cada duración (${demoMode ? "5s / 10s / 15s / 20s" : "15m / 25m / 50m / 90m"}) sortea 3 planos de entre 10 barrios propios: 7 Comunes, 2 Raros y 1 Súper Raro. Todos los niveles mezclan edificios, agua y colinas/montañas.`
                      : `Each duration (${demoMode ? "5s / 10s / 15s / 20s" : "15m / 25m / 50m / 90m"}) drafts 3 blueprints from 10 unique blocks: 7 Common, 2 Rare & 1 Super Rare. Every tier mixes buildings, water & hills/mountains.`}
                  </p>
                </div>

                <div className={styles.rulePlate}>
                  <span className={styles.plateNum}>02</span>
                  <h3 className={styles.plateTitle}>
                    {es ? "Carreteras y Ríos Vivos" : "Adaptive Streets & Rivers"}
                  </h3>
                  <p className={styles.plateText}>
                    {es
                      ? "Los barrios se auto-orientan a sus vecinos (puedes rotar con [R]). Los bloques de agua forman un lago si están solos, brotan de un manantial hacia la cascada en el borde, o se enlazan en curvas y canales continuos."
                      : "Blocks auto-orient to neighbors (press [R] to rotate). Water blocks become a calm lake when isolated, spring into a waterfall on the island rim, or connect seamlessly into curved rivers and canals."}
                  </p>
                </div>

                <div className={styles.rulePlate}>
                  <span className={styles.plateNum}>03</span>
                  <h3 className={styles.plateTitle}>
                    {es ? "Ruinas y Expansión" : "Ruins & Expansion"}
                  </h3>
                  <p className={styles.plateText}>
                    {es
                      ? "Abandonar una sesión tras el margen de cortesía deja una obra parada que baja la Armonía; construir encima en tu siguiente foco la restaura con bonus de Renovación Urbana. La isla crece 3×3 → 5×5 → 7×7 sin perder nada."
                      : "Abandoning a session past the grace window leaves a halted site that lowers Harmony; placing your next completed blueprint on top restores it with an Urban Renewal bonus. Your island expands 3×3 → 5×5 → 7×7 non-destructively."}
                  </p>
                </div>
              </div>

              <div className={styles.ladderWrap}>
                <div className={styles.ladderHeader}>
                  <span>{es ? "Escala de armonía (5 niveles)" : "Urban harmony scale (5 tiers)"}</span>
                  <span>
                    {es
                      ? "Calculada internamente por parcela (calidad + sinergias − ruinas)"
                      : "Calculated internally per parcel (quality + synergies − ruins)"}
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
                  ? "Catálogo completo de los 40 barrios europeos 1:500 (10 por temporizador). Los marcados en verde ya están alzados en tu isla actual."
                  : "Complete index of all 40 European 1:500 neighborhoods (10 per timer tier). Green checkmarks mark neighborhoods already standing on your current island."}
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
                          {es ? "7 comunes · 2 raros · 1 súper raro" : "7 common · 2 rare · 1 super rare"}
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
                                  <span className={styles.builtCheck} title={es ? "Construido en tu isla" : "Built on your island"}>
                                    <Check size={11} />
                                  </span>
                                )}
                              </div>
                              <div className={styles.blockMeta}>
                                <span>{def.displayRoadLabel}</span>
                                <span>
                                  {es ? "Pob" : "Pop"} +{def.population} · {es ? "Arm" : "Hrm"}{" "}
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
