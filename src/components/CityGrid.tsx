"use client";

import { useState } from "react";
import { GridState, GridSize, PendingBuilding, Position, Building } from "@/lib/types";
import { BuildingTooltip } from "./BuildingTooltip";
import styles from "./CityGrid.module.css";

interface Props {
  grid: GridState;
  pendingBuilding: PendingBuilding | null;
  onPlace: (pos: Position, pending: PendingBuilding) => void;
}

// Tile size (px) per grid size
const TILE_SIZE: Record<GridSize, number> = { 3: 96, 5: 76, 7: 60 };

/**
 * Emoji size multiplier by tier.
 * A hyper-focus landmark (1.7x) should visually dwarf a micro park (0.82x).
 */
function getTierScale(tier: Building["tier"]): number {
  switch (tier) {
    case "hyper": return 1.75;
    case "deep": return 1.25;
    case "standard": return 0.9;
    case "micro": return 0.5;
    default: return 0.9; // penalty ruins
  }
}

export function CityGrid({ grid, pendingBuilding, onPlace }: Props) {
  const [tooltip, setTooltip] = useState<Building | null>(null);
  const [placingAnimation, setPlacingAnimation] = useState<string | null>(null);

  const { size, cells } = grid;
  const isPlacingMode = pendingBuilding !== null;
  const tileSize = TILE_SIZE[size];

  function handleCellClick(row: number, col: number) {
    const key = `${row},${col}`;
    const existing = cells[key];

    if (existing) {
      setTooltip(existing);
      return;
    }

    if (isPlacingMode && pendingBuilding) {
      onPlace({ row, col }, pendingBuilding);
      setPlacingAnimation(key);
      setTimeout(() => setPlacingAnimation(null), 700);
    }
  }

  const isRuin = (b: Building) => b.emoji === "\u{1F3D7}\uFE0F" || b.emoji === "\u{1F3DA}\uFE0F";

  return (
    <div className={styles.wrapper}>
      {isPlacingMode && (
        <div className={styles.placingBanner}>
          <span className={styles.pendingEmoji}>{pendingBuilding!.emoji}</span>
          <span>
            <strong>{pendingBuilding!.buildingName}</strong> earned!{" "}
            Click an empty cell to place it.
          </span>
        </div>
      )}

      <div className={styles.isoStage}>
        <div className={styles.isoPlane}>
          <div
            className={styles.grid}
            style={{ "--cols": size, "--tile": `${tileSize}px` } as React.CSSProperties}
          >
            {Array.from({ length: size }, (_, row) =>
              Array.from({ length: size }, (_, col) => {
                const key = `${row},${col}`;
                const building = cells[key];
                const isAnimating = placingAnimation === key;

                // Front cells (high row+col) get higher --cell-z so their
                // emojis render on top of back-cell emojis that overlap them.
                const cellZ = (row + col) * 3;
                const emojiScale = building ? getTierScale(building.tier) : 1;

                return (
                  <button
                    key={key}
                    id={`cell-${row}-${col}`}
                    className={[
                      styles.cell,
                      building ? styles.occupied : "",
                      isPlacingMode && !building ? styles.placeable : "",
                      isAnimating ? styles.popIn : "",
                      building && isRuin(building) ? styles.ruin : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={
                      {
                        "--cell-z": cellZ,          // integer for z-index
                        "--emoji-scale": emojiScale,
                      } as React.CSSProperties
                    }
                    onClick={() => handleCellClick(row, col)}
                    title={
                      building
                        ? `${building.buildingName} \u2014 click for details`
                        : isPlacingMode
                          ? "Place here"
                          : "Empty tile"
                    }
                  >
                    <span className={styles.content}>
                      {building ? (
                        <span
                          className={`${styles.emoji} ${isAnimating ? styles.emojiPop : ""}`}
                          role="img"
                          aria-label={building.buildingName}
                        >
                          {building.emoji}
                        </span>
                      ) : isPlacingMode ? (
                        <span className={styles.ghostEmoji} aria-hidden>
                          {pendingBuilding!.emoji}
                        </span>
                      ) : null}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>

      {tooltip && (
        <BuildingTooltip building={tooltip} onClose={() => setTooltip(null)} />
      )}
    </div>
  );
}
