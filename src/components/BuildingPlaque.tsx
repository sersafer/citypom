"use client";

import { useState, useEffect } from "react";
import { Building, GridState } from "@/lib/types";
import { getBuildingDef, isRuinType } from "@/lib/buildings";
import { evaluateSynergiesAt } from "@/lib/gameLogic";
import { formatDuration, getTierShortLabel } from "@/lib/timerLogic";
import { X, Trash2, Hammer } from "lucide-react";
import styles from "./BuildingPlaque.module.css";

interface Props {
  building: Building;
  grid: GridState;
  onClose: () => void;
  onUpdateIntent: (intent: string) => void;
  onDemolish: () => void;
  onTargetForRestore: () => void;
}

export function BuildingPlaque({
  building,
  grid,
  onClose,
  onUpdateIntent,
  onDemolish,
  onTargetForRestore,
}: Props) {
  const [note, setNote] = useState(building.intent);
  useEffect(() => {
    setNote(building.intent);
  }, [building.id, building.intent]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const def = getBuildingDef(building.type);
  const ruin = isRuinType(building.type);
  const synergies = evaluateSynergiesAt(
    grid,
    building.position,
    building.type,
    building.restoredFromRuin
  );

  const dateLabel = new Date(building.placedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <aside className={styles.plaque} aria-label="Building survey plaque">
      <div className={styles.top}>
        <div className={styles.coordBar}>
          <span className={styles.swatch} style={{ backgroundColor: def.swatch }} />
          <span>
            PLOT {building.position.row + 1},{building.position.col + 1} //{" "}
            {building.tier ? getTierShortLabel(building.tier).toUpperCase() : "RUIN"}
          </span>
        </div>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          <X size={13} />
        </button>
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h3 className={styles.name}>{building.buildingName}</h3>
          {def.rarity !== "common" && (
            <span
              className={
                def.rarity === "super_rare"
                  ? styles.stampSuperRare
                  : styles.stampRare
              }
            >
              {def.rarity === "super_rare" ? "★ SUPER RARE" : "RARE"}
            </span>
          )}
        </div>
        <p className={styles.tagline}>{def.tagline}</p>

        <div className={styles.metaGrid}>
          <div>
            <span className={styles.metaKey}>DATE</span>
            <span className={styles.metaVal}>{dateLabel}</span>
          </div>
          <div>
            <span className={styles.metaKey}>FOCUS</span>
            <span className={styles.metaVal}>{formatDuration(building.sessionDurationMs)}</span>
          </div>
        </div>

        <div className={styles.memoryBox}>
          <label className={styles.metaKey} htmlFor="building-memory-input">
            SESSION PLAQUE
          </label>
          <input
            id="building-memory-input"
            className={styles.memoryInput}
            value={note}
            placeholder="Engrave what you worked on…"
            onChange={(e) => setNote(e.target.value)}
            onBlur={() => onUpdateIntent(note.trim())}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onUpdateIntent(note.trim());
                (e.target as HTMLInputElement).blur();
              }
            }}
            maxLength={60}
          />
        </div>

        {synergies.length > 0 && (
          <div className={styles.synergies}>
            {synergies.map((s) => (
              <div key={s.id} className={styles.synRow}>
                <span>{s.name.toUpperCase()}</span>
                <span>+{s.harmony} HRM</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.actions}>
        {ruin && (
          <button className={styles.restoreBtn} onClick={onTargetForRestore}>
            <Hammer size={12} />
            <span>RESTORE NEXT SESSION</span>
          </button>
        )}
        <button className={styles.demolishBtn} onClick={onDemolish}>
          <Trash2 size={12} />
          <span>{ruin ? "CLEAR RUBBLE" : "DEMOLISH"}</span>
        </button>
      </div>
    </aside>
  );
}
