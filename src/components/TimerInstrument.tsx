"use client";

import { useEffect, useState } from "react";
import { ActiveTimer, Locale, SessionTier } from "@/lib/types";
import {
  DEMO_PRESETS,
  REAL_PRESETS,
  formatDuration,
  formatTime,
  getCancelGraceMs,
  getClampedElapsedMs,
  getDefaultRestMs,
  getRemainingMs,
  getTierForDuration,
} from "@/lib/timerLogic";
import { getTierLabelLocalized, UI_STRINGS } from "@/lib/i18n";
import { Play, Pause, Square, Coffee, RotateCcw, Minus, Plus, Zap } from "lucide-react";
import { BookplateCorners, InkNibMark } from "./CraftOrnaments";
import styles from "./TimerInstrument.module.css";

interface Props {
  timer: ActiveTimer;
  locale: Locale;
  demoMode: boolean;
  lastCompletedTier: SessionTier | null;
  hasPendingDraft: boolean;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onReset: () => void;
  onStartRest: () => void;
  onSetTarget: (ms: number) => void;
  onSetIntent: (intent: string) => void;
  onSetDemoMode: (val: boolean) => void;
}

const TICKS = Array.from({ length: 21 }, (_, i) => i);

export function TimerInstrument({
  timer,
  locale,
  demoMode,
  lastCompletedTier,
  hasPendingDraft,
  onStart,
  onPause,
  onResume,
  onCancel,
  onReset,
  onStartRest,
  onSetTarget,
  onSetIntent,
  onSetDemoMode,
}: Props) {
  const [minimized, setMinimized] = useState(false);

  // Reset minimized state whenever a session finishes or returns to idle so the next session opens normally
  useEffect(() => {
    if (timer.status === "idle" || timer.status === "completed" || timer.status === "canceled") {
      setMinimized(false);
    }
  }, [timer.status]);

  if (hasPendingDraft) return null;

  const t = UI_STRINGS[locale];
  const presets = demoMode ? DEMO_PRESETS : REAL_PRESETS;
  const elapsed = getClampedElapsedMs(timer);
  const remaining = getRemainingMs(timer);
  const progress = timer.targetMs > 0 ? Math.min(1, elapsed / timer.targetMs) : 0;

  const isIdle = timer.status === "idle";
  const isRunning = timer.status === "running";
  const isPaused = timer.status === "paused";
  const isCompleted = timer.status === "completed";
  const isCanceled = timer.status === "canceled";
  const isFocus = timer.mode === "focus";
  const isRest = timer.mode === "rest";

  const tier = getTierForDuration(timer.targetMs, demoMode);
  const tierCode = tier ? getTierLabelLocalized(tier, locale) : t.statFocus;
  const restMs = lastCompletedTier
    ? getDefaultRestMs(lastCompletedTier, demoMode)
    : demoMode
    ? 4_000
    : 5 * 60_000;

  const inGraceWindow = isFocus && elapsed < getCancelGraceMs(demoMode);

  // Compact docked hardware strip while running
  if (minimized && (isRunning || isPaused)) {
    return (
      <div className={styles.miniStrip}>
        <span className={`${styles.led} ${isRest ? styles.ledSage : ""}`} />
        <span className={styles.miniDigits}>{formatTime(remaining)}</span>
        <span className={styles.miniTag}>{isRest ? t.restMini : tierCode}</span>
        {timer.intent && <span className={styles.miniIntent}>{timer.intent}</span>}
        <button
          className={styles.miniKey}
          onClick={isRunning ? onPause : onResume}
          title={isRunning ? t.pause : t.resume}
        >
          {isRunning ? <Pause size={12} /> : <Play size={12} />}
        </button>
        <button
          className={styles.miniKey}
          onClick={() => setMinimized(false)}
          title={t.expandConsoleTip}
        >
          <Plus size={12} />
        </button>
      </div>
    );
  }

  return (
    <section className={styles.console} aria-label={t.timerAria}>
      <BookplateCorners className={styles.corners} />

      {/* Top Status & Serif Chronometer Readout */}
      <div className={styles.readoutRow}>
        <div className={styles.digitsBlock}>
          <span
            className={`${styles.statusDiamond} ${
              isRunning
                ? isRest
                  ? styles.ledSage
                  : styles.ledSignal
                : isCanceled
                ? styles.ledDanger
                : ""
            }`}
            aria-hidden
          />
          <span className={styles.digits}>
            {formatTime(isCompleted ? 0 : remaining)}
          </span>
        </div>

        <div className={styles.metaBlock}>
          <span className={styles.modeTag}>
            {isRest
              ? t.restTag
              : isCanceled
              ? t.haltedTag
              : isCompleted
              ? t.completeTag
              : `${tierCode}${demoMode ? t.previewSuffix : t.focusSuffix}`}
          </span>
          {!isRunning && !isPaused && (
            <button
              type="button"
              role="switch"
              aria-checked={demoMode}
              className={`${styles.quickToggle} ${demoMode ? styles.quickToggleActive : ""}`}
              onClick={() => onSetDemoMode(!demoMode)}
              title={t.quickToggleTip}
            >
              <Zap size={11} strokeWidth={2.2} />
              <span>{t.quickToggleLabel}</span>
              <span className={styles.toggleTrack} aria-hidden>
                <span className={styles.toggleThumb} />
              </span>
            </button>
          )}
          {(isRunning || isPaused) && (
            <button
              className={styles.collapseBtn}
              onClick={() => setMinimized(true)}
              title={t.minimizeTip}
              aria-label={t.minimizeTip}
            >
              <Minus size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Hand-ruled Chronometer Scale with Sliding Brass Diamond */}
      <div className={styles.vernierWrap} aria-hidden>
        <div className={styles.vernierTrack}>
          <div
            className={`${styles.vernierFill} ${isRest ? styles.fillSage : isCanceled ? styles.fillDanger : ""}`}
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
          <span
            className={`${styles.vernierDiamond} ${isRest ? styles.diamondSage : isCanceled ? styles.diamondDanger : ""}`}
            style={{ left: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <div className={styles.ticks}>
          {TICKS.map((tick) => (
            <span
              key={tick}
              className={`${styles.tick} ${tick % 5 === 0 ? styles.tickMajor : ""}`}
            />
          ))}
        </div>
      </div>

      {/* Idle focus configuration */}
      {isIdle && isFocus && (
        <>
          <div className={styles.intentRow}>
            <span className={styles.nibWrap} title={t.notePrefix}>
              <InkNibMark />
            </span>
            <input
              type="text"
              className={styles.intentInput}
              placeholder={t.intentPlaceholder}
              value={timer.intent}
              onChange={(e) => onSetIntent(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onStart();
                }
              }}
              maxLength={60}
              aria-label={t.intentPlaceholder}
            />
          </div>

          <div
            className={styles.presetStrip}
            role="group"
            aria-label={locale === "es" ? "Duraciones de sesión" : "Focus duration presets"}
          >
            {presets.map((p) => {
              const active = timer.targetMs === p.ms;
              return (
                <button
                  key={p.id}
                  className={`${styles.presetKey} ${active ? styles.presetActive : ""}`}
                  onClick={() => onSetTarget(p.ms)}
                >
                  <span className={styles.presetVal}>{p.label}</span>
                  <span className={styles.presetSub}>
                    {getTierLabelLocalized(p.id, locale)}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Active session note */}
      {(isRunning || isPaused) && isFocus && timer.intent && (
        <div className={styles.activeNote}>
          <span className={styles.nibWrap}>
            <InkNibMark />
          </span>
          <span>{timer.intent}</span>
        </div>
      )}

      {/* Hardware Action Keys */}
      <div className={styles.actionRow}>
        {isIdle && isFocus && (
          <button className={styles.keyPrimary} onClick={onStart}>
            <Play size={13} fill="currentColor" />
            <span>{t.beginFocus}</span>
          </button>
        )}

        {isRunning && isFocus && (
          <>
            <button className={styles.keySecondary} onClick={onPause}>
              <Pause size={13} />
              <span>{t.pause}</span>
            </button>
            <button
              className={styles.keyDanger}
              onClick={onCancel}
              title={inGraceWindow ? t.graceTip : t.abandonTip}
            >
              <Square size={12} />
              <span>{inGraceWindow ? t.cancel : t.abandon}</span>
            </button>
          </>
        )}

        {isPaused && isFocus && (
          <>
            <button className={styles.keyPrimary} onClick={onResume}>
              <Play size={13} fill="currentColor" />
              <span>{t.resume}</span>
            </button>
            <button className={styles.keyDanger} onClick={onCancel}>
              <Square size={12} />
              <span>{inGraceWindow ? t.cancel : t.abandon}</span>
            </button>
          </>
        )}

        {isRunning && isRest && (
          <>
            <button className={styles.keySecondary} onClick={onPause}>
              <Pause size={13} />
              <span>{t.pause}</span>
            </button>
            <button className={styles.keySecondary} onClick={onCancel}>
              <span>{t.skipRest}</span>
            </button>
          </>
        )}

        {isPaused && isRest && (
          <>
            <button className={styles.keySage} onClick={onResume}>
              <Play size={13} fill="currentColor" />
              <span>{t.resume}</span>
            </button>
            <button className={styles.keySecondary} onClick={onCancel}>
              <span>{t.skipRest}</span>
            </button>
          </>
        )}

        {isCompleted && isFocus && (
          <>
            <button className={styles.keySage} onClick={onStartRest}>
              <Coffee size={13} />
              <span>{t.restBtn(formatDuration(restMs))}</span>
            </button>
            <button className={styles.keySecondary} onClick={onReset}>
              <RotateCcw size={13} />
              <span>{t.nextFocus}</span>
            </button>
          </>
        )}

        {isCanceled && (
          <button className={styles.keyPrimary} onClick={onReset}>
            <RotateCcw size={13} />
            <span>{t.startFresh}</span>
          </button>
        )}
      </div>
    </section>
  );
}
