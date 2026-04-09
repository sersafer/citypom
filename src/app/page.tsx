"use client";

import { useState } from "react";
import { useAppState } from "@/hooks/useAppState";
import { TimerPanel } from "@/components/TimerPanel";
import { CityGrid } from "@/components/CityGrid";
import { GridSizeToggle } from "@/components/GridSizeToggle";
import { StatsBar } from "@/components/StatsBar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { RenderCityModal } from "@/components/RenderCityModal";
import { Building2, Trash2, Camera } from "lucide-react";
import styles from "./page.module.css";

export default function HomePage() {
  const [demoMode, setDemoMode] = useState(true);

  const {
    state,
    startFocus,
    pause,
    resume,
    cancel,
    resetTimer,
    startRest,
    setTargetDuration,
    placeBuilding,
    setGridSize,
    resetCity,
    totalFocusMs,
    completedSessions,
    streak,
  } = useAppState(demoMode);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showRenderModal, setShowRenderModal] = useState(false);

  const lastCompletedTier =
    state.sessions.filter((s) => s.status === "completed").at(-1)?.tier ?? null;

  const buildingsPlaced = Object.keys(state.grid.cells).length;

  return (
    <div className={styles.page}>
      {/* ── Header ──────────────────────────────── */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoEmoji}><Building2 size={26} /></span>
          <span className={styles.logoText}>CityPom</span>
        </div>
        <p className={styles.tagline}>Focus sessions build your city</p>
      </header>

      {/* ── Stats ───────────────────────────────── */}
      <StatsBar
        totalFocusMs={totalFocusMs}
        completedSessions={completedSessions}
        streak={streak}
        buildingsPlaced={buildingsPlaced}
      />

      {/* ── Main split layout ────────────────────── */}
      <main className={styles.main}>
        {/* Left: Timer */}
        <section className={styles.timerSection} aria-label="Pomodoro timer">
          <TimerPanel
            timer={state.timer}
            onStart={startFocus}
            onPause={pause}
            onResume={resume}
            onCancel={cancel}
            onReset={resetTimer}
            onStartRest={startRest}
            onSetTarget={setTargetDuration}
            lastCompletedTier={lastCompletedTier}
            demoMode={demoMode}
            onToggleDemo={setDemoMode}
          />

          {/* Tier reference card */}
          <TierReference />
        </section>

        {/* Right: City Grid */}
        <section className={styles.citySection} aria-label="City grid">
          <div className={styles.cityHeader}>
            <h2 className={styles.cityTitle}>Your City</h2>
            <div className={styles.cityControls}>
              <GridSizeToggle current={state.grid.size} onChange={setGridSize} />
              <button
                id="reset-city-btn"
                className={styles.btnResetCity}
                onClick={() => setShowResetConfirm(true)}
                title="Reset city"
              >
                <Trash2 size={14} />
                Reset city
              </button>
              <button
                id="render-city-btn"
                className={styles.btnRenderCity}
                onClick={() => setShowRenderModal(true)}
                title="Render city with AI"
                disabled={buildingsPlaced === 0}
              >
                <Camera size={14} />
                Render city
              </button>
            </div>
          </div>

          <CityGrid
            grid={state.grid}
            pendingBuilding={state.pendingBuilding}
            onPlace={placeBuilding}
          />
        </section>
      </main>

      {showResetConfirm && (
        <ConfirmDialog
          message="Clear your entire city? Buildings will be lost, but your focus sessions and stats are kept."
          confirmLabel="Reset city"
          onConfirm={() => { resetCity(); setShowResetConfirm(false); }}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}

      {showRenderModal && (
        <RenderCityModal
          grid={state.grid}
          onClose={() => setShowRenderModal(false)}
        />
      )}
    </div>
  );
}

function TierReference() {
  const tiers = [
    { label: "Micro", time: "10–15 min", rest: "3–5 min rest", pool: "🌳 ⛲" },
    { label: "Standard", time: "25–30 min", rest: "5 min rest",  pool: "🏘️ 🏪" },
    { label: "Deep Work", time: "45–60 min", rest: "10–15 min rest", pool: "🏢 🏭 🏫" },
    { label: "Hyper-Focus", time: "90+ min", rest: "15–20 min rest", pool: "🏙️ 🏟️ 🏛️" },
    { label: "Penalty", time: "Canceled", rest: "—", pool: "🏗️ 🏚️" },
  ];

  return (
    <div className={styles.tierCard}>
      <div className={styles.tierCardTitle}>Rewards</div>
      <div className={styles.tierList}>
        {tiers.map((t) => (
          <div key={t.label} className={`${styles.tierRow} ${t.label === "Penalty" ? styles.tierPenalty : ""}`}>
            <div>
              <span className={styles.tierName}>{t.label}</span>
              <span className={styles.tierTime}>{t.time}</span>
            </div>
            <span className={styles.tierPool}>{t.pool}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
