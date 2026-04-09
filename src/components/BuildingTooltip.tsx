"use client";

import { useEffect, useRef } from "react";
import { Building } from "@/lib/types";
import { getTierLabel, formatDuration } from "@/lib/timerLogic";
import { Calendar, Clock, AlertTriangle } from "lucide-react";
import styles from "./BuildingTooltip.module.css";

interface Props {
  building: Building;
  onClose: () => void;
}

export function BuildingTooltip({ building, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const tierLabel = building.tier ? getTierLabel(building.tier) : "Penalty";
  const isRuin = building.emoji === "🏗️" || building.emoji === "🏚️";
  const date = new Date(building.placedAt).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const time = new Date(building.placedAt).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={styles.backdrop}>
      <div className={`${styles.card} ${isRuin ? styles.ruin : ""}`} ref={ref} role="dialog" aria-modal="true">
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">✕</button>

        <div className={styles.emojiWrap}>
          <span className={styles.emoji}>{building.emoji}</span>
        </div>

        <div className={styles.name}>{building.buildingName}</div>
        <div className={`${styles.tierBadge} ${isRuin ? styles.ruinBadge : ""}`}>{tierLabel}</div>

        <div className={styles.details}>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}><Calendar size={14} /> Placed</span>
            <span className={styles.detailValue}>{date} at {time}</span>
          </div>
          {!isRuin && (
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}><Clock size={14} /> Session</span>
              <span className={styles.detailValue}>{formatDuration(building.sessionDurationMs)}</span>
            </div>
          )}
          {isRuin && (
            <div className={styles.detailRow}>
              <span className={styles.detailLabel}><AlertTriangle size={14} /> Reason</span>
              <span className={styles.detailValue}>Session canceled</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
