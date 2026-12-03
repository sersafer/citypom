"use client";

import {
  BuildingTypeId,
  GridSize,
  GridState,
  PendingDraft,
  Position,
} from "@/lib/types";
import { getBuildingDef, isRuinType } from "@/lib/buildings";
import { cellKey, evaluateSynergiesAt } from "@/lib/gameLogic";
import { getTierLabel } from "@/lib/timerLogic";
import { Sparkles, Users, Heart, Maximize2, X } from "lucide-react";
import styles from "./BlueprintDock.module.css";

interface Props {
  draft: PendingDraft;
  grid: GridState;
  hoveredPlot: Position | null;
  hasAvailablePlot: boolean;
  canExpandTo: GridSize | null;
  onSelectBlueprint: (type: BuildingTypeId) => void;
  onExpandIsland: (size: GridSize) => void;
  onDismiss: () => void;
}

export function BlueprintDock({
  draft,
  grid,
  hoveredPlot,
  hasAvailablePlot,
  canExpandTo,
  onSelectBlueprint,
  onExpandIsland,
  onDismiss,
}: Props) {
  const isPenalty = draft.tier === null;

  // Live hover synergy preview!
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
      {/* Live Synergy Preview Pill floating above the dock */}
      {hoverSynergies.length > 0 && (
        <div className={styles.synergyBar}>
          <Sparkles size={13} />
          <span>
            {hoverIsRestore ? "Restore Ruin · " : ""}
            {hoverSynergies
              .map((s) => `${s.name} (+${s.harmony} Harmony)`)
              .join(" · ")}
          </span>
        </div>
      )}

      <section className={styles.dock} aria-label="Blueprint draft">
        <div className={styles.header}>
          <div>
            <div className={styles.eyebrow}>
              {isPenalty
                ? "Unfinished Site"
                : `${getTierLabel(draft.tier!)} Complete · Choose a Blueprint`}
            </div>
            <div className={styles.subtitle}>
              {hasAvailablePlot
                ? isPenalty
                  ? "Click an empty plot to place the halted site."
                  : "Pick a design below, then click any empty plot or ruin on the island."
                : "Your island is full!"}
            </div>
          </div>

          <button
            className={styles.closeBtn}
            onClick={onDismiss}
            title="Skip placing this blueprint"
            aria-label="Skip placing blueprint"
          >
            <X size={15} />
          </button>
        </div>

        {/* Full-island expansion shortcut */}
        {!hasAvailablePlot && canExpandTo && (
          <button
            className={styles.expandAction}
            onClick={() => onExpandIsland(canExpandTo)}
          >
            <Maximize2 size={14} />
            <span>Expand Island to {canExpandTo}×{canExpandTo} (keeps all buildings)</span>
          </button>
        )}

        <div className={styles.options}>
          {draft.options.map((opt) => {
            const def = getBuildingDef(opt.type);
            const selected = draft.selectedType === opt.type;
            return (
              <button
                key={opt.type}
                className={`${styles.card} ${selected ? styles.cardSelected : ""}`}
                onClick={() => onSelectBlueprint(opt.type)}
                aria-label={`${def.name}: ${def.tagline}`}
                aria-pressed={selected}
              >
                <div className={styles.cardTop}>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: def.swatch }}
                  />
                  <span className={styles.cardName}>{def.name}</span>
                </div>
                <p className={styles.tagline}>{def.tagline}</p>
                {!isPenalty && (
                  <div className={styles.stats}>
                    <span>
                      <Users size={11} /> +{def.population}
                    </span>
                    <span>
                      <Heart size={11} /> +{def.harmony}
                    </span>
                    <span className={styles.catTag}>{def.category}</span>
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
