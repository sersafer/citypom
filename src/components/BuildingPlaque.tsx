"use client";

import { useState, useEffect } from "react";
import { Building, GridState } from "@/lib/types";
import { getBuildingDef, isRuinType } from "@/lib/buildings";
import { evaluateSynergiesAt } from "@/lib/gameLogic";
import { formatDuration, getTierLabel } from "@/lib/timerLogic";
import { X, Calendar, Clock, Sparkles, Trash2, Hammer } from "lucide-react";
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

  const dateLabel = new Date(building.placedAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <aside className={styles.plaque} aria-label="Building details">
      <div className={styles.top}>
        <div className={styles.titleBlock}>
          <span
            className={styles.swatch}
            style={{ backgroundColor: def.swatch }}
          />
          <div>
            <h3 className={styles.name}>{building.buildingName}</h3>
            <span className={styles.tier}>
              {building.tier ? getTierLabel(building.tier) : "Unfinished Plot"}
              {" · "}
              Plot {building.position.row + 1},{building.position.col + 1}
            </span>
          </div>
        </div>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          <X size={14} />
        </button>
      </div>

      <p className={styles.tagline}>{def.tagline}</p>

      {/* Engraved Session Memory Note */}
      <div className={styles.memoryBox}>
        <label className={styles.memoryLabel} htmlFor="building-memory-input">
          Session Plaque
        </label>
        <input
          id="building-memory-input"
          className={styles.memoryInput}
          value={note}
          placeholder="Add a note about what you built…"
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

      {/* Metadata */}
      <div className={styles.meta}>
        <span>
          <Calendar size={12} /> {dateLabel}
        </span>
        <span>
          <Clock size={12} /> {formatDuration(building.sessionDurationMs)}
        </span>
      </div>

      {/* Active Synergies */}
      {synergies.length > 0 && (
        <div className={styles.synergies}>
          {synergies.map((s) => (
            <div key={s.id} className={styles.synPill}>
              <Sparkles size={11} />
              <span>
                <strong>{s.name}</strong> · +{s.harmony} Harmony
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className={styles.actions}>
        {ruin ? (
          <button className={styles.restoreBtn} onClick={onTargetForRestore}>
            <Hammer size={13} />
            <span>Target for next focus restore</span>
          </button>
        ) : null}

        <button className={styles.demolishBtn} onClick={onDemolish}>
          <Trash2 size={13} />
          <span>{ruin ? "Clear rubble" : "Demolish"}</span>
        </button>
      </div>
    </aside>
  );
}
