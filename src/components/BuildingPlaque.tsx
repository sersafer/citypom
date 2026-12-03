"use client";

import { useState, useEffect } from "react";
import { Building, GridState, Locale } from "@/lib/types";
import { isRuinType } from "@/lib/buildings";
import { evaluateSynergiesAt, getHarmonyGrade } from "@/lib/gameLogic";
import { formatDuration } from "@/lib/timerLogic";
import {
  getLocalizedBuilding,
  getRarityLabel,
  getTierLabelLocalized,
  localizeSynergyName,
  UI_STRINGS,
} from "@/lib/i18n";
import { X, Trash2, Hammer } from "lucide-react";
import { BookplateCorners, InkNibMark, RuleOrnament } from "./CraftOrnaments";
import styles from "./BuildingPlaque.module.css";

interface Props {
  building: Building;
  grid: GridState;
  locale: Locale;
  suppressEscape?: boolean;
  onClose: () => void;
  onUpdateIntent: (intent: string) => void;
  onDemolish: () => void;
  onTargetForRestore: () => void;
}

export function BuildingPlaque({
  building,
  grid,
  locale,
  suppressEscape = false,
  onClose,
  onUpdateIntent,
  onDemolish,
  onTargetForRestore,
}: Props) {
  const [note, setNote] = useState(building.intent);
  const [confirmingDemolish, setConfirmingDemolish] = useState(false);

  useEffect(() => {
    setNote(building.intent);
    setConfirmingDemolish(false);
  }, [building.id, building.intent]);

  useEffect(() => {
    if (suppressEscape) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (confirmingDemolish) {
          setConfirmingDemolish(false);
          return;
        }
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmingDemolish, onClose, suppressEscape]);

  const t = UI_STRINGS[locale];
  const def = getLocalizedBuilding(building.type, locale);
  const ruin = isRuinType(building.type);
  const rarityStamp = getRarityLabel(def.rarity, locale, false);
  const synergies = evaluateSynergiesAt(
    grid,
    building.position,
    building.type,
    building.restoredFromRuin
  );

  const dateLabel = new Date(building.placedAt).toLocaleDateString(
    locale === "es" ? "es-ES" : "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );

  return (
    <aside
      className={styles.plaque}
      aria-label={locale === "es" ? "Ficha del barrio" : "Building survey plaque"}
    >
      <BookplateCorners className={styles.corners} />
      <div className={styles.top}>
        <div className={styles.coordBar}>
          <span className={styles.swatch} style={{ backgroundColor: def.swatch }} />
          <span>
            {t.plotPrefix} {building.position.row + 1},{building.position.col + 1} ·{" "}
            {building.tier
              ? getTierLabelLocalized(building.tier, locale)
              : t.ruinTag}
          </span>
        </div>
        <button
          className={styles.closeBtn}
          onClick={onClose}
          aria-label={locale === "es" ? "Cerrar ficha" : "Close"}
        >
          <X size={13} />
        </button>
      </div>

      <div className={styles.body}>
        <div className={styles.titleRow}>
          <h3 className={styles.name}>{def.displayName}</h3>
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

        <RuleOrnament className={styles.ruleOrnament} />

        <div className={styles.metaGrid}>
          <div>
            <span className={styles.metaKey}>{t.dateKey}</span>
            <span className={styles.metaVal}>{dateLabel}</span>
          </div>
          <div>
            <span className={styles.metaKey}>{t.focusKey}</span>
            <span className={styles.metaVal}>{formatDuration(building.sessionDurationMs)}</span>
          </div>
        </div>

        <div className={styles.memoryBox}>
          <label className={styles.metaKey} htmlFor="building-memory-input">
            {t.plaqueKey}
          </label>
          <div className={styles.memoryLine}>
            <InkNibMark className={styles.nibIcon} />
            <input
              id="building-memory-input"
              className={styles.memoryInput}
              value={note}
              placeholder={t.plaquePlaceholder}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => onUpdateIntent(note.trim())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  onUpdateIntent(note.trim());
                  (e.target as HTMLInputElement).blur();
                } else if (e.key === "Escape") {
                  e.stopPropagation();
                  setNote(building.intent);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              maxLength={60}
            />
          </div>
        </div>

        {synergies.length > 0 && (
          <div className={styles.synergies}>
            {synergies.map((s) => (
              <div key={s.id} className={styles.synRow}>
                <span>{localizeSynergyName(s.id, s.name, locale)}</span>
                <span>
                  {getHarmonyGrade(s.harmony)} {t.hrmUnit}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.actions}>
        {ruin ? (
          <>
            <button className={styles.restoreBtn} onClick={onTargetForRestore}>
              <Hammer size={12} />
              <span>{t.restoreNext}</span>
            </button>
            <button className={styles.demolishBtn} onClick={onDemolish}>
              <Trash2 size={12} />
              <span>{t.clearRubble}</span>
            </button>
          </>
        ) : confirmingDemolish ? (
          <>
            <button
              className={styles.cancelDemolishBtn}
              onClick={() => setConfirmingDemolish(false)}
            >
              <span>{t.cancelBtn}</span>
            </button>
            <button className={styles.confirmDemolishBtn} onClick={onDemolish}>
              <Trash2 size={12} />
              <span>{locale === "es" ? "Confirmar" : "Confirm"}</span>
            </button>
          </>
        ) : (
          <button
            className={styles.demolishBtn}
            onClick={() => setConfirmingDemolish(true)}
          >
            <Trash2 size={12} />
            <span>{t.demolish}</span>
          </button>
        )}
      </div>
    </aside>
  );
}
