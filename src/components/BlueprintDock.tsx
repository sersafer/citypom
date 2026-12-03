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
  evaluateSynergiesAt,
  getHarmonyGrade,
  getPotentialSynergyIds,
} from "@/lib/gameLogic";
import {
  getLocalizedBuilding,
  getRarityLabel,
  getSynergyRuleText,
  getTierLabelLocalized,
  localizeSynergyName,
  UI_STRINGS,
} from "@/lib/i18n";
import { BookOpen, Maximize2, RotateCw, X } from "lucide-react";
import styles from "./BlueprintDock.module.css";

interface Props {
  draft: PendingDraft;
  grid: GridState;
  locale: Locale;
  hoveredPlot: Position | null;
  hasAvailablePlot: boolean;
  canExpandTo: GridSize | null;
  onSelectBlueprint: (type: BuildingTypeId) => void;
  onRotateBlueprint: () => void;
  onOpenSynergyGuide: () => void;
  onExpandIsland: (size: GridSize) => void;
  onDismiss: () => void;
}

export function BlueprintDock({
  draft,
  grid,
  locale,
  hoveredPlot,
  hasAvailablePlot,
  canExpandTo,
  onSelectBlueprint,
  onRotateBlueprint,
  onOpenSynergyGuide,
  onExpandIsland,
  onDismiss,
}: Props) {
  const isPenalty = draft.tier === null;
  const t = UI_STRINGS[locale];
  const potentialSynergies = isPenalty ? [] : getPotentialSynergyIds(draft.selectedType);

  let hoverSynergies: ReturnType<typeof evaluateSynergiesAt> = [];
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
                  `${localizeSynergyName(s.id, s.name, locale).toUpperCase()} (${getHarmonyGrade(s.harmony)} ${t.hrmUnit})`
              )
              .join("  //  ")}
          </span>
        </div>
      )}

      <section className={styles.plate} aria-label="Blueprint draft">
        <div className={styles.header}>
          <div className={styles.headerMeta}>
            <span className={styles.badge}>
              {isPenalty
                ? t.siteHaltedBadge
                : t.tierDraftBadge(getTierLabelLocalized(draft.tier!, locale))}
            </span>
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
              <button
                className={styles.rotateBtn}
                onClick={onRotateBlueprint}
                title={t.rotateTip}
              >
                <RotateCw size={12} />
                <span>{t.rotateBtn}</span>
              </button>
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

        {!isPenalty && potentialSynergies.length > 0 && (
          <div className={styles.clueBar}>
            <span className={styles.clueTag}>
              {locale === "es" ? "COMBINA CON" : "PAIRS WITH"}
            </span>
            <span className={styles.clueList}>
              {potentialSynergies
                .map((id) => {
                  const info = getSynergyRuleText(id, locale);
                  return `${info.short} (${info.name})`;
                })
                .join("  ·  ")}
            </span>
            <button
              type="button"
              className={styles.clueGuideBtn}
              onClick={onOpenSynergyGuide}
              title={t.guideTip}
            >
              <BookOpen size={11} />
              <span>{t.guideLabel}</span>
            </button>
          </div>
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
                <div className={styles.cardTop}>
                  <span className={styles.cardIndex}>0{idx + 1}</span>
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
                    <span className={styles.cat}>
                      {def.displayRoadLabel.toUpperCase()}
                    </span>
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
