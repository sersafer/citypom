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
import { getTierShortLabel } from "@/lib/timerLogic";
import { Maximize2, RotateCw, X } from "lucide-react";
import styles from "./BlueprintDock.module.css";

interface Props {
  draft: PendingDraft;
  grid: GridState;
  hoveredPlot: Position | null;
  hasAvailablePlot: boolean;
  canExpandTo: GridSize | null;
  onSelectBlueprint: (type: BuildingTypeId) => void;
  onRotateBlueprint: () => void;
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
  onRotateBlueprint,
  onExpandIsland,
  onDismiss,
}: Props) {
  const isPenalty = draft.tier === null;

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
          <span className={styles.synCode}>SYNERGY</span>
          <span>
            {hoverIsRestore ? "RESTORE RUIN · " : ""}
            {hoverSynergies
              .map((s) => `${s.name.toUpperCase()} (+${s.harmony} HRM)`)
              .join("  //  ")}
          </span>
        </div>
      )}

      <section className={styles.plate} aria-label="Blueprint draft">
        <div className={styles.header}>
          <div className={styles.headerMeta}>
            <span className={styles.badge}>
              {isPenalty
                ? "SITE HALTED"
                : `${getTierShortLabel(draft.tier!).toUpperCase()} DRAFT`}
            </span>
            <span className={styles.instruction}>
              {hasAvailablePlot
                ? isPenalty
                  ? "Select an empty plot to place the halted site."
                  : "Select a blueprint, then click any empty plot or ruin on the island."
                : "Island full — expand below to place this structure."}
            </span>
          </div>

          <div className={styles.headerActions}>
            {!isPenalty && (
              <button
                className={styles.rotateBtn}
                onClick={onRotateBlueprint}
                title="Rotate blueprint 90° (Shortcut: R)"
              >
                <RotateCw size={12} />
                <span>ROTATE [R]</span>
              </button>
            )}
            <button
              className={styles.closeBtn}
              onClick={onDismiss}
              title="Dismiss blueprint"
              aria-label="Dismiss blueprint"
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
            <span>EXPAND ISLAND TO {canExpandTo}×{canExpandTo} (PRESERVES ALL BUILDINGS)</span>
          </button>
        )}

        <div className={styles.options}>
          {draft.options.map((opt, idx) => {
            const def = getBuildingDef(opt.type);
            const selected = draft.selectedType === opt.type;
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
                aria-label={`${def.name}: ${def.tagline}`}
                aria-pressed={selected}
              >
                <div className={styles.cardTop}>
                  <span className={styles.cardIndex}>0{idx + 1}</span>
                  <span
                    className={styles.swatch}
                    style={{ backgroundColor: def.swatch }}
                  />
                  <span className={styles.cardName}>{def.name}</span>
                  {def.rarity !== "common" && (
                    <span
                      className={
                        def.rarity === "super_rare"
                          ? styles.stampSuperRare
                          : styles.stampRare
                      }
                    >
                      {def.rarity === "super_rare" ? "★ SUPER" : "RARE"}
                    </span>
                  )}
                </div>
                <p className={styles.tagline}>{def.tagline}</p>
                {!isPenalty && (
                  <div className={styles.stats}>
                    <span>POP +{def.population}</span>
                    <span>HRM +{def.harmony}</span>
                    <span className={styles.cat}>{def.roadLabel.toUpperCase()}</span>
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
