"use client";

import { useEffect, useRef, useState } from "react";
import { CityMetrics, GridState, IslandCharters, Locale } from "@/lib/types";
import {
  CHARTER_CATALOG,
  getCharterProgress,
  getLocalizedCharter,
} from "@/lib/charters";
import { UI_STRINGS } from "@/lib/i18n";
import { Award, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { BookplateCorners, RuleOrnament } from "./CraftOrnaments";
import styles from "./CharterLedger.module.css";

interface Props {
  activeIslandId: string;
  hydrated: boolean;
  charters: IslandCharters;
  grid: GridState;
  metrics: CityMetrics;
  locale: Locale;
  onOpenChronicle: () => void;
  onPlayClick: () => void;
}

export function CharterLedger({
  activeIslandId,
  hydrated,
  charters,
  grid,
  metrics,
  locale,
  onOpenChronicle,
  onPlayClick,
}: Props) {
  const [collapsed, setCollapsed] = useState(true);
  const [justSealed, setJustSealed] = useState(false);
  const prevStateRef = useRef({
    ready: false,
    islandId: activeIslandId,
    completedCount: charters.completed.length,
  });

  // Pulse only when a charter is genuinely sealed on the SAME island after hydration
  useEffect(() => {
    const prev = prevStateRef.current;
    const currCount = charters.completed.length;
    if (!hydrated) return;

    const sameIsland = prev.ready && prev.islandId === activeIslandId;
    prevStateRef.current = {
      ready: true,
      islandId: activeIslandId,
      completedCount: currCount,
    };

    if (sameIsland && currCount > prev.completedCount) {
      setJustSealed(true);
      const timer = setTimeout(() => setJustSealed(false), 2200);
      return () => clearTimeout(timer);
    }
  }, [activeIslandId, charters.completed.length, hydrated]);

  const t = UI_STRINGS[locale];
  const allDone = charters.active.length === 0;

  if (collapsed) {
    return (
      <button
        type="button"
        className={`${styles.compactPill} ${justSealed ? styles.sealedPulse : ""}`}
        onClick={() => {
          onPlayClick();
          setCollapsed(false);
        }}
        title={t.chartersTip}
        aria-expanded={false}
      >
        <span className={styles.waxSealSmall} aria-hidden>
          <Award size={12} strokeWidth={2.1} />
        </span>
        <span className={styles.compactTitle}>{t.chartersHeader}</span>
        <span className={styles.compactCount}>
          {charters.completed.length}/{CHARTER_CATALOG.length}
        </span>
        {charters.rerollTokens > 0 && (
          <span className={styles.compactToken}>✦ ×{charters.rerollTokens}</span>
        )}
        <ChevronDown size={13} className={styles.chevron} />
      </button>
    );
  }

  return (
    <section
      className={`${styles.ledger} ${justSealed ? styles.sealedPulse : ""}`}
      aria-label={t.chartersHeader}
    >
      <BookplateCorners className={styles.corners} />

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.waxSeal} aria-hidden>
            <Award size={13} strokeWidth={2.1} />
          </span>
          <div className={styles.titleStack}>
            <h2 className={styles.title}>{t.chartersHeader}</h2>
            <span className={styles.sealMeta}>
              {t.chartersSeals(charters.completed.length, CHARTER_CATALOG.length)}
            </span>
          </div>
        </div>
        <button
          type="button"
          className={styles.collapseBtn}
          onClick={() => {
            onPlayClick();
            setCollapsed(true);
          }}
          title={locale === "es" ? "Recoger encargos" : "Collapse charters"}
          aria-label={locale === "es" ? "Recoger encargos" : "Collapse charters"}
          aria-expanded={true}
        >
          <ChevronUp size={13} />
        </button>
      </div>

      <RuleOrnament className={styles.ruleOrnament} />

      {!allDone ? (
        <div className={styles.list}>
          {charters.active.map((cid) => {
            const c = getLocalizedCharter(cid, locale);
            const progress = getCharterProgress(cid, grid, metrics, locale);
            return (
              <div key={cid} className={styles.item}>
                <div className={styles.itemTop}>
                  <span className={styles.sealDot} aria-hidden />
                  <span className={styles.itemTitle}>{c.title}</span>
                  {progress && <span className={styles.progressTag}>{progress}</span>}
                </div>
                <p className={styles.itemDesc}>{c.desc}</p>
              </div>
            );
          })}
        </div>
      ) : (
        <p className={styles.allDoneNote}>{t.chartersAllDone}</p>
      )}

      <div className={styles.footer}>
        <span
          className={`${styles.tokenBadge} ${
            charters.rerollTokens > 0 ? styles.tokenBadgeActive : ""
          }`}
          title={t.chartersRewardNote}
        >
          <Sparkles size={11} />
          <span>
            {charters.rerollTokens > 0
              ? t.chartersTokens(charters.rerollTokens)
              : locale === "es"
              ? "+1 Nuevo boceto / sello"
              : "+1 Fresh Sketch / seal"}
          </span>
        </span>
        <button
          type="button"
          className={styles.chronicleLink}
          onClick={() => {
            onPlayClick();
            onOpenChronicle();
          }}
        >
          {locale === "es" ? "Crónica →" : "Chronicle →"}
        </button>
      </div>
    </section>
  );
}
