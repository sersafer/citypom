"use client";

import { useState, useEffect } from "react";
import { ActiveTimer, SessionTier } from "@/lib/types";
import {
  getClampedElapsedMs,
  getRemainingMs,
  formatTime,
  formatDuration,
  getTierLabel,
  getTierForDuration,
  getDefaultRestMs,
} from "@/lib/timerLogic";
import { Coffee, XCircle, CheckCircle, Zap, Trophy, Skull, Moon } from "lucide-react";
import styles from "./TimerPanel.module.css";

// DEMO presets — seconds, for quick testing
const DEMO_PRESETS = [
  { label: "5 s  (Micro)",    ms:  5_000 },
  { label: "10 s (Standard)", ms: 10_000 },
  { label: "15 s (Deep)",     ms: 15_000 },
  { label: "20 s (Hyper)",    ms: 20_000 },
];

// REAL presets — as per CityPom.md spec
const REAL_PRESETS = [
  { label: "10 min (Micro)",       ms:  10 * 60_000 },
  { label: "25 min (Standard)",    ms:  25 * 60_000 },
  { label: "45 min (Deep Work)",   ms:  45 * 60_000 },
  { label: "90 min (Hyper-Focus)", ms:  90 * 60_000 },
];

interface Props {
  timer: ActiveTimer;
  onStart: (ms: number) => void;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  onReset: () => void;
  onStartRest: () => void;
  onSetTarget: (ms: number) => void;
  lastCompletedTier: SessionTier | null;
  demoMode: boolean;
  onToggleDemo: (val: boolean) => void;
}

export function TimerPanel({
  timer,
  onStart,
  onPause,
  onResume,
  onCancel,
  onReset,
  onStartRest,
  onSetTarget,
  lastCompletedTier,
  demoMode,
  onToggleDemo,
}: Props) {
  const [tick, setTick] = useState(0);

  // Force re-render every 500ms while running so ring animates
  useEffect(() => {
    if (timer.status !== "running") return;
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, [timer.status]);

  const presets = demoMode ? DEMO_PRESETS : REAL_PRESETS;
  const elapsed = getClampedElapsedMs(timer);
  const remaining = getRemainingMs(timer);
  const progress = timer.targetMs > 0 ? elapsed / timer.targetMs : 0;
  const progressDeg = Math.round(progress * 360);

  const tier = getTierForDuration(timer.targetMs, demoMode);
  const tierLabel = tier ? getTierLabel(tier) : null;
  const isIdle = timer.status === "idle";
  const isRunning = timer.status === "running";
  const isPaused = timer.status === "paused";
  const isCompleted = timer.status === "completed";
  const isCanceled = timer.status === "canceled";
  const isFocus = timer.mode === "focus";
  const isRest = timer.mode === "rest";

  const restMs = lastCompletedTier ? getDefaultRestMs(lastCompletedTier) : 5 * 60_000;

  const ringColor = isRest
    ? "var(--success)"
    : isCanceled
    ? "var(--danger)"
    : isCompleted
    ? "var(--success)"
    : isPaused
    ? "var(--warning)"
    : "var(--accent)";

  return (
    <div className={styles.panel}>
      {/* Mode badge */}
      <div className={`${styles.modeBadge} ${isRest ? styles.rest : isCanceled ? styles.danger : isCompleted ? styles.success : ""}`}>
        {isRest ? <><Coffee size={14} /> Rest</> : isCanceled ? <><XCircle size={14} /> Canceled</> : isCompleted ? <><CheckCircle size={14} /> Completed</> : <><Zap size={14} /> Focus</>}
      </div>

      {/* Circular progress ring */}
      <div className={styles.ringWrap}>
        <svg className={styles.ringSvg} viewBox="0 0 200 200">
          {/* Background track */}
          <circle cx="100" cy="100" r="88" className={styles.ringTrack} />
          {/* Progress arc */}
          <circle
            cx="100"
            cy="100"
            r="88"
            className={styles.ringProgress}
            style={{
              stroke: ringColor,
              strokeDasharray: `${2 * Math.PI * 88}`,
              strokeDashoffset: `${2 * Math.PI * 88 * (1 - progress)}`,
            }}
          />
        </svg>
        <div className={styles.ringInner}>
          <span className={styles.timeDisplay}>
            {formatTime(isCompleted ? 0 : remaining)}
          </span>
          {tierLabel && (
            <span className={styles.tierLabel}>{tierLabel}</span>
          )}
        </div>
      </div>

      {/* Duration presets + demo toggle (only shown when idle focus) */}
      {isIdle && isFocus && (
        <div className={styles.presets}>
          {presets.map((p) => (
            <button
              key={p.ms}
              className={`${styles.presetBtn} ${timer.targetMs === p.ms ? styles.presetActive : ""}`}
              onClick={() => onSetTarget(p.ms)}
            >
              {p.label}
            </button>
          ))}
          <label className={styles.demoToggle}>
            <input
              type="checkbox"
              checked={demoMode}
              onChange={(e) => onToggleDemo(e.target.checked)}
              className={styles.demoCheckbox}
            />
            <span className={styles.demoLabel}>Demo mode</span>
          </label>
        </div>
      )}

      {/* Controls */}
      <div className={styles.controls}>
        {isIdle && isFocus && (
          <button className={styles.btnPrimary} onClick={() => onStart(timer.targetMs)}>
            Start Focus
          </button>
        )}

        {isRunning && (
          <>
            <button className={styles.btnSecondary} onClick={onPause}>Pause</button>
            <button className={styles.btnDanger} onClick={onCancel}>Cancel</button>
          </>
        )}

        {isPaused && (
          <>
            <button className={styles.btnPrimary} onClick={onResume}>Resume</button>
            <button className={styles.btnDanger} onClick={onCancel}>Cancel</button>
          </>
        )}

        {isCompleted && isFocus && (
          <>
            <div className={styles.completedMsg}>
              <Trophy size={16} />
              <span>Session complete! Place your building, then take a rest.</span>
            </div>
            <button className={styles.btnSuccess} onClick={onStartRest}>
              Start Rest ({formatDuration(restMs)})
            </button>
            <button className={styles.btnGhost} onClick={onReset}>New Session</button>
          </>
        )}

        {isCanceled && (
          <>
            <div className={styles.canceledMsg}>
              <Skull size={16} />
              <span>Session lost. A ruin appears on your city…</span>
            </div>
            <button className={styles.btnGhost} onClick={onReset}>Try Again</button>
          </>
        )}

        {isRunning && isRest && (
          <button className={styles.btnDanger} onClick={onCancel}>Skip Rest</button>
        )}

        {timer.status === "completed" && isRest && (
          <>
            <div className={styles.completedMsg}>
              <Moon size={16} />
              <span>Rest complete! Ready for more?</span>
            </div>
            <button className={styles.btnPrimary} onClick={onReset}>New Focus Session</button>
          </>
        )}
      </div>
    </div>
  );
}
