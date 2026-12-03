"use client";

import { useState } from "react";
import { ActiveTimer, SessionTier } from "@/lib/types";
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
  getTierLabel,
} from "@/lib/timerLogic";
import {
  Play,
  Pause,
  Square,
  Coffee,
  RotateCcw,
  Minimize2,
  Maximize2,
  Sparkles,
} from "lucide-react";
import styles from "./TimerInstrument.module.css";

interface Props {
  timer: ActiveTimer;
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
}

export function TimerInstrument({
  timer,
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
}: Props) {
  const [zenMinimized, setZenMinimized] = useState(false);

  // Hide timer dock while Blueprint Draft tray is open so the island stays spacious
  if (hasPendingDraft) return null;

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
  const tierLabel = tier ? getTierLabel(tier) : "Focus";
  const restMs = lastCompletedTier
    ? getDefaultRestMs(lastCompletedTier, demoMode)
    : demoMode
    ? 4_000
    : 5 * 60_000;

  const inGraceWindow = isFocus && elapsed < getCancelGraceMs(demoMode);

  // Compact Zen Pill mode while actively focusing/resting
  if (zenMinimized && (isRunning || isPaused)) {
    return (
      <div className={styles.zenPill}>
        <span className={`${styles.zenDot} ${isRest ? styles.zenDotRest : ""}`} />
        <span className={styles.zenTime}>{formatTime(remaining)}</span>
        {timer.intent && <span className={styles.zenIntent}>{timer.intent}</span>}
        <button
          className={styles.zenBtn}
          onClick={isRunning ? onPause : onResume}
          title={isRunning ? "Pause" : "Resume"}
        >
          {isRunning ? <Pause size={13} /> : <Play size={13} />}
        </button>
        <button
          className={styles.zenBtn}
          onClick={() => setZenMinimized(false)}
          title="Expand timer"
        >
          <Maximize2 size={13} />
        </button>
      </div>
    );
  }

  const radius = 26;
  const circ = 2 * Math.PI * radius;

  return (
    <section className={styles.dock} aria-label="Focus timer instrument">
      {/* Top Row: Tactile Mini Dial + Time Readout + Status */}
      <div className={styles.headerRow}>
        <div className={styles.dialCluster}>
          <svg className={styles.dialSvg} viewBox="0 0 64 64">
            <circle cx="32" cy="32" r={radius} className={styles.dialTrack} />
            <circle
              cx="32"
              cy="32"
              r={radius}
              className={`${styles.dialArc} ${isRest ? styles.dialRest : isCanceled ? styles.dialDanger : ""}`}
              style={{
                strokeDasharray: circ,
                strokeDashoffset: circ * (1 - progress),
              }}
            />
          </svg>
          <div className={styles.timeReadout}>
            <span className={styles.timeDigits}>
              {formatTime(isCompleted ? 0 : remaining)}
            </span>
            <span className={styles.subLabel}>
              {isRest
                ? "Rest & breathe"
                : isCanceled
                ? "Session halted · Ruin placed"
                : isCompleted
                ? "Session complete"
                : `${tierLabel}${demoMode ? " · Preview" : ""}`}
            </span>
          </div>
        </div>

        {(isRunning || isPaused) && (
          <button
            className={styles.minBtn}
            onClick={() => setZenMinimized(true)}
            title="Minimize to Zen pill"
            aria-label="Minimize timer"
          >
            <Minimize2 size={14} />
          </button>
        )}
      </div>

      {/* Idle focus configuration: Intent + Tactile Duration Presets */}
      {isIdle && isFocus && (
        <>
          <input
            type="text"
            className={styles.intentInput}
            placeholder="What are you building this session?"
            value={timer.intent}
            onChange={(e) => onSetIntent(e.target.value)}
            maxLength={60}
            aria-label="Session focus intent"
          />

          <div className={styles.presets} role="group" aria-label="Focus duration presets">
            {presets.map((p) => {
              const active = timer.targetMs === p.ms;
              return (
                <button
                  key={p.id}
                  className={`${styles.presetBtn} ${active ? styles.presetActive : ""}`}
                  onClick={() => onSetTarget(p.ms)}
                >
                  <span className={styles.presetTime}>{p.label}</span>
                  <span className={styles.presetName}>{p.title}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Active session intent banner */}
      {(isRunning || isPaused) && isFocus && timer.intent && (
        <div className={styles.activeIntent}>
          <Sparkles size={12} />
          <span>{timer.intent}</span>
        </div>
      )}

      {/* Action Controls */}
      <div className={styles.actions}>
        {isIdle && isFocus && (
          <button className={styles.btnPrimary} onClick={onStart}>
            <Play size={15} fill="currentColor" />
            <span>Begin Focus</span>
          </button>
        )}

        {isRunning && isFocus && (
          <>
            <button className={styles.btnSecondary} onClick={onPause}>
              <Pause size={14} />
              <span>Pause</span>
            </button>
            <button
              className={styles.btnDanger}
              onClick={onCancel}
              title={
                inGraceWindow
                  ? "Within grace window — cancels cleanly without a ruin"
                  : "Halts construction and leaves a restorable ruin"
              }
            >
              <Square size={13} />
              <span>{inGraceWindow ? "Cancel" : "Abandon"}</span>
            </button>
          </>
        )}

        {isPaused && isFocus && (
          <>
            <button className={styles.btnPrimary} onClick={onResume}>
              <Play size={14} fill="currentColor" />
              <span>Resume</span>
            </button>
            <button className={styles.btnDanger} onClick={onCancel}>
              <Square size={13} />
              <span>{inGraceWindow ? "Cancel" : "Abandon"}</span>
            </button>
          </>
        )}

        {isRunning && isRest && (
          <button className={styles.btnSecondary} onClick={onCancel}>
            <span>Skip Rest</span>
          </button>
        )}

        {isCompleted && isFocus && (
          <>
            <button className={styles.btnSage} onClick={onStartRest}>
              <Coffee size={15} />
              <span>Take Rest ({formatDuration(restMs)})</span>
            </button>
            <button className={styles.btnSecondary} onClick={onReset}>
              <RotateCcw size={14} />
              <span>Next Focus</span>
            </button>
          </>
        )}

        {isCanceled && (
          <button className={styles.btnPrimary} onClick={onReset}>
            <RotateCcw size={14} />
            <span>Start Fresh & Restore</span>
          </button>
        )}
      </div>
    </section>
  );
}
