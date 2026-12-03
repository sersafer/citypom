"use client";

import {
  BuildingTypeId,
  GridSize,
  GridState,
  Locale,
  PendingDraft,
  Position,
} from "@/lib/types";
import { isRuinType } from "@/lib/buildings";
import {
  cellKey,
  evaluateNearSynergiesAt,
  evaluateSynergiesAt,
  getHarmonyGrade,
} from "@/lib/gameLogic";
import {
  formatNearSynergyHint,
  getLocalizedBuilding,
  getRarityLabel,
  getTierLabelLocalized,
  localizeSynergyName,
  UI_STRINGS,
} from "@/lib/i18n";
import { BookOpen, Dices, Maximize2, RotateCw, X } from "lucide-react";
import { BookplateCorners } from "./CraftOrnaments";
import styles from "./BlueprintDock.module.css";

const ROMANS = ["I", "II", "III", "IV"];

interface Props {
  draft: PendingDraft;
  grid: GridState;
  locale: Locale;
  streak: number;
  rerollTokens: number;
  hoveredPlot: Position | null;
  hasAvailablePlot: boolean;
  canExpandTo: GridSize | null;
  onSelectBlueprint: (type: BuildingTypeId) => void;
  onRotateBlueprint: () => void;
  onRerollBlueprint: () => void;
  onOpenSynergyGuide: () => void;
  onExpandIsland: (size: GridSize) => void;
  onDismiss: () => void;
}

export function BlueprintDock({
  draft,
  grid,
  locale,
  streak,
  rerollTokens,
  hoveredPlot,
  hasAvailablePlot,
  canExpandTo,
  onSelectBlueprint,
  onRotateBlueprint,
  onRerollBlueprint,
  onOpenSynergyGuide,
  onExpandIsland,
  onDismiss,
}: Props) {
  const isPenalty = draft.tier === null;
  const t = UI_STRINGS[locale];

  let hoverSynergies: ReturnType<typeof evaluateSynergiesAt> = [];
  let nearHints: ReturnType<typeof evaluateNearSynergiesAt> = [];
  let hoverIsRestore = false;

  if (hoveredPlot && !isPenalty) {
    const existing = grid.cells[cellKey(hoveredPlot.row, hoveredPlot.col)];
    const canRestore = Boolean(existing && isRuinType(existing.type));
    if (!existing || canRestore) {
      hoverIsRestore = canRestore;
      hoverSynergies = evaluateSynergiesAt(
        grid,
        hoveredPlot,
        draft.selectedType,
        canRestore
      );
      if (hoverSynergies.length === 0) {
        nearHints = evaluateNearSynergiesAt(grid, hoveredPlot, draft.selectedType);
      }
    }
  }

  return (
    <div className={styles.wrap}>
      {/* Live Synergy Readout Strip */}
      {hoverSynergies.length > 0 && (
        <div className={styles.synergyStrip}>
          <span className={styles.synCode}>{t.synergyBadge}</span>
          <span>
            {hoverIsRestore ? t.restoreRuinPrefix : ""}
            {hoverSynergies
              .map(
                (s) =>
                  `${localizeSynergyName(s.id, s.name, locale)} (${getHarmonyGrade(s.harmony)} ${t.hrmUnit})`
              )
              .join(" · ")}
          </span>
        </div>
      )}

      {/* Gentle "One step away" Spatial Planning Hint */}
      {hoverSynergies.length === 0 && nearHints.length > 0 && (
        <div className={styles.nearStrip}>
          <span className={styles.nearCode}>{t.nearSynergyBadge}</span>
          <span>{formatNearSynergyHint(nearHints[0], locale)}</span>
        </div>
      )}

      <section
        className={styles.plate}
        aria-label={locale === "es" ? "Selección de planos" : "Blueprint draft"}
      >
        <BookplateCorners className={styles.corners} />
        <div className={styles.header}>
          <div className={styles.headerMeta}>
            <span className={styles.badge}>
              {isPenalty
                ? t.siteHaltedBadge
                : t.tierDraftBadge(getTierLabelLocalized(draft.tier!, locale))}
            </span>
            {!isPenalty && streak >= 2 && (
              <span className={styles.streakPill} title={t.statStreakTip}>
                {t.streakLuckPill(streak)}
              </span>
            )}
            <span className={styles.instruction}>
              {hasAvailablePlot
                ? isPenalty
                  ? t.draftInstrPenalty
                  : t.draftInstrNormal
                : t.draftInstrFull}
            </span>
          </div>

          <div className={styles.headerActions}>
            {!isPenalty && (
              <>
                {rerollTokens > 0 && (
                  <button
                    className={styles.rerollBtn}
                    onClick={onRerollBlueprint}
                    title={t.rerollTip}
                  >
                    <Dices size={12} />
                    <span>{t.rerollBtn(rerollTokens)}</span>
                  </button>
                )}
                <button
                  className={styles.rotateBtn}
                  onClick={onOpenSynergyGuide}
                  title={t.guideTip}
                >
                  <BookOpen size={12} />
                  <span>{t.guideLabel}</span>
                </button>
                <button
                  className={styles.rotateBtn}
                  onClick={onRotateBlueprint}
                  title={t.rotateTip}
                >
                  <RotateCw size={12} />
                  <span>{t.rotateBtn}</span>
                </button>
              </>
            )}
            <button
              className={styles.closeBtn}
              onClick={onDismiss}
              title={t.dismissTip}
              aria-label={t.dismissTip}
            >
              <X size={13} />
            </button>
          </div>
        </div>

        {!hasAvailablePlot && canExpandTo && (
          <button
            className={styles.expandAction}
            onClick={() => onExpandIsland(canExpandTo)}
          >
            <Maximize2 size={13} />
            <span>{t.expandDockBtn(canExpandTo)}</span>
          </button>
        )}

        <div className={styles.options}>
          {draft.options.map((opt, idx) => {
            const def = getLocalizedBuilding(opt.type, locale);
            const selected = draft.selectedType === opt.type;
            const rarityStamp = getRarityLabel(def.rarity, locale, true);
            const rarityClass =
              def.rarity === "super_rare"
                ? styles.cardSuperRare
                : def.rarity === "rare"
                  ? styles.cardRare
                  : "";
            return (
              <button
                key={opt.type}
                className={`${styles.card} ${rarityClass} ${selected ? styles.cardSelected : ""}`}
                onClick={() => onSelectBlueprint(opt.type)}
                aria-label={`${def.displayName}: ${def.displayTagline}`}
                aria-pressed={selected}
              >
                <span
                  className={styles.pigmentWash}
                  style={{ backgroundColor: def.swatch }}
                  aria-hidden
                />
                <div className={styles.cardTop}>
                  <span className={styles.cardRoman}>{ROMANS[idx] ?? idx + 1}</span>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: def.swatch }}
                  />
                  <span className={styles.cardName}>{def.displayName}</span>
                  {rarityStamp && (
                    <span
                      className={
                        def.rarity === "super_rare"
                          ? styles.stampSuperRare
                          : styles.stampRare
                      }
                    >
                      {rarityStamp}
                    </span>
                  )}
                </div>
                <p className={styles.tagline}>{def.displayTagline}</p>
                {!isPenalty && (
                  <div className={styles.stats}>
                    <span title={t.statPopTip}>
                      {t.cardPop} +{def.population}
                    </span>
                    <span title={t.statHarmonyTip}>
                      {t.cardHrm} {getHarmonyGrade(def.harmony)}
                    </span>
                    <span className={styles.cat}>{def.displayRoadLabel}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
