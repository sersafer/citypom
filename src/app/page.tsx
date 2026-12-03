"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { useAppState } from "@/hooks/useAppState";
import { soundEngine } from "@/lib/sound";
import { cellKey } from "@/lib/gameLogic";
import { getClampedElapsedMs } from "@/lib/timerLogic";
import { GridSize, Position } from "@/lib/types";
import type { IslandDioramaHandle } from "@/scene/IslandDiorama";
import { TopBar } from "@/components/TopBar";
import { TimerInstrument } from "@/components/TimerInstrument";
import { BlueprintDock } from "@/components/BlueprintDock";
import { BuildingPlaque } from "@/components/BuildingPlaque";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PostcardStudioModal } from "@/components/PostcardStudioModal";
import styles from "./page.module.css";

const IslandDiorama = dynamic(
  () => import("@/scene/IslandDiorama").then((m) => m.IslandDiorama),
  { ssr: false }
);

export default function HomePage() {
  const dioramaRef = useRef<IslandDioramaHandle>(null);

  const [selectedPlot, setSelectedPlot] = useState<Position | null>(null);
  const [hoveredPlot, setHoveredPlot] = useState<Position | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [postcardSnapshot, setPostcardSnapshot] = useState<string | null>(null);
  const [showPostcardModal, setShowPostcardModal] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pushToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3600);
  }, []);

  const app = useAppState({
    onFocusComplete: () => {
      soundEngine.playComplete();
      pushToast("Focus complete! Pick a blueprint and place it on your island.");
    },
    onRestComplete: () => {
      soundEngine.playComplete();
      pushToast("Rest finished — ready for your next focus session.");
    },
    onRuinCreated: () => {
      soundEngine.playRuin();
      pushToast("Session abandoned. A ruin appeared — finish a session on it to restore!");
    },
  });

  const { state, metrics } = app;

  // Sync audio preferences with Web Audio engine
  useEffect(() => {
    soundEngine.setEnabled(state.preferences.soundEffects);
  }, [state.preferences.soundEffects]);

  useEffect(() => {
    soundEngine.setAmbient(state.preferences.ambient, state.preferences.ambientVolume);
  }, [state.preferences.ambient, state.preferences.ambientVolume]);

  useEffect(() => {
    soundEngine.setAmbientVolume(state.preferences.ambientVolume);
  }, [state.preferences.ambientVolume]);

  // Keep selected building valid if demolished or reset
  const selectedBuilding = selectedPlot
    ? state.grid.cells[cellKey(selectedPlot.row, selectedPlot.col)] ?? null
    : null;

  const isTimerRunning = state.timer.status === "running" && state.timer.mode === "focus";
  const constructionProgress =
    state.timer.targetMs > 0
      ? getClampedElapsedMs(state.timer) / state.timer.targetMs
      : 0;

  // ─── 3D Tile Click Handler ─────────────────────────────────────────────────
  const handleTileClick = useCallback(
    (pos: Position) => {
      // 1. Blueprint placement mode
      if (state.pendingDraft) {
        const result = app.placeDraftBuilding(pos);
        if (result) {
          soundEngine.playPlace(result.synergyNames.length, result.restored);
          const bonusText =
            result.synergyNames.length > 0
              ? ` · ${result.synergyNames.join(" + ")}`
              : "";
          pushToast(
            result.restored
              ? `${result.building.buildingName} restored the parcel!${bonusText}`
              : `${result.building.buildingName} raised!${bonusText}`
          );
          setSelectedPlot(null);
          return;
        }
      }

      // 2. Inspect existing building
      const existing = state.grid.cells[cellKey(pos.row, pos.col)];
      if (existing) {
        soundEngine.playClick();
        setSelectedPlot(pos);
        return;
      }

      // 3. Click empty tile while idle → mark as next construction plot!
      if (state.timer.status === "idle") {
        soundEngine.playClick();
        app.setConstructionSite(pos);
        setSelectedPlot(null);
        pushToast(`Plot (${pos.row + 1}, ${pos.col + 1}) staked for your next focus session.`);
      } else {
        setSelectedPlot(null);
      }
    },
    [app, pushToast, state.grid.cells, state.pendingDraft, state.timer.status]
  );

  const handleExpandIsland = useCallback(
    (size: GridSize) => {
      app.expandIsland(size);
      soundEngine.playExpand();
      pushToast(`Island expanded to ${size}×${size} — your original town is now the historic center!`);
    },
    [app, pushToast]
  );

  const handleOpenPostcard = useCallback(() => {
    const snap = dioramaRef.current?.capturePostcard() ?? null;
    setPostcardSnapshot(snap);
    setShowPostcardModal(true);
  }, []);

  const isEmptyIsland = Object.keys(state.grid.cells).length === 0;

  return (
    <div
      className={styles.viewport}
      data-theme={state.preferences.timeOfDay === "night" ? "night" : "day"}
    >
      {/* Full-Viewport Interactive 3D Floating Island */}
      <IslandDiorama
        ref={dioramaRef}
        grid={state.grid}
        timeOfDay={state.preferences.timeOfDay}
        pendingDraft={state.pendingDraft}
        constructionSite={state.constructionSite}
        constructionProgress={constructionProgress}
        isTimerRunning={isTimerRunning}
        selectedPlot={selectedPlot}
        onTileClick={handleTileClick}
        onTileHover={setHoveredPlot}
      />

      {/* Minimal Floating Top Bar */}
      <TopBar
        preferences={state.preferences}
        metrics={metrics}
        gridSize={state.grid.size}
        totalFocusMs={app.totalFocusMs}
        streak={app.streak}
        hasBuildings={!isEmptyIsland}
        onRenameCity={app.setCityName}
        onSetTimeOfDay={app.setTimeOfDay}
        onSetSoundEffects={app.setSoundEffects}
        onSetAmbient={app.setAmbient}
        onSetAmbientVolume={app.setAmbientVolume}
        onSetDemoMode={app.setDemoMode}
        onExpandIsland={handleExpandIsland}
        onOpenPostcard={handleOpenPostcard}
        onResetCamera={() => dioramaRef.current?.resetCamera()}
        onRequestResetCity={() => setShowResetConfirm(true)}
        onPlayClick={() => soundEngine.playClick()}
      />

      {/* Subtle First-Visit Whisper (disappears once you build) */}
      {isEmptyIsland && state.timer.status === "idle" && !state.pendingDraft && (
        <div className={styles.whisper}>
          Drag to orbit your island · Start a focus session to raise your first building
        </div>
      )}

      {/* Celebratory Cozy Toast */}
      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toast}
        </div>
      )}

      {/* Selected Building Architectural Plaque */}
      {selectedBuilding && (
        <BuildingPlaque
          building={selectedBuilding}
          grid={state.grid}
          onClose={() => setSelectedPlot(null)}
          onUpdateIntent={(intent) =>
            app.updateBuildingIntent(selectedBuilding.position, intent)
          }
          onDemolish={() => {
            soundEngine.playClick();
            app.demolishBuilding(selectedBuilding.position);
            setSelectedPlot(null);
            pushToast("Plot cleared.");
          }}
          onTargetForRestore={() => {
            soundEngine.playClick();
            app.setConstructionSite(selectedBuilding.position);
            setSelectedPlot(null);
            pushToast("Complete your next focus session to restore this ruin!");
          }}
        />
      )}

      {/* Tactile Focus Timer Instrument */}
      {!showPostcardModal && (
        <TimerInstrument
          timer={state.timer}
          demoMode={state.preferences.demoMode}
          lastCompletedTier={app.lastCompletedTier}
          hasPendingDraft={state.pendingDraft !== null}
          onStart={() => {
            soundEngine.playStart();
            app.startFocus();
          }}
          onPause={() => {
            soundEngine.playClick();
            app.pause();
          }}
          onResume={() => {
            soundEngine.playStart();
            app.resume();
          }}
          onCancel={app.cancel}
          onReset={() => {
            soundEngine.playClick();
            app.resetTimer();
          }}
          onStartRest={() => {
            soundEngine.playStart();
            app.startRest();
          }}
          onSetTarget={(ms) => {
            soundEngine.playClick();
            app.setTargetDuration(ms);
          }}
          onSetIntent={app.setIntent}
        />
      )}

      {/* Dorfromantik-style Blueprint Draft Dock */}
      {state.pendingDraft && (
        <BlueprintDock
          draft={state.pendingDraft}
          grid={state.grid}
          hoveredPlot={hoveredPlot}
          hasAvailablePlot={app.hasAvailablePlot}
          canExpandTo={metrics.canExpandTo}
          onSelectBlueprint={(type) => {
            soundEngine.playClick();
            app.selectBlueprint(type);
          }}
          onExpandIsland={handleExpandIsland}
          onDismiss={() => {
            soundEngine.playClick();
            app.dismissDraft();
          }}
        />
      )}

      {/* Reset Island Confirmation */}
      {showResetConfirm && (
        <ConfirmDialog
          message="Clear your entire island and start anew on a fresh 3×3 meadow? Your focus history and streak will be kept."
          confirmLabel="Start fresh island"
          onConfirm={() => {
            soundEngine.playClick();
            app.resetCity();
            setSelectedPlot(null);
            setShowResetConfirm(false);
            pushToast("A fresh meadow awaits.");
          }}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}

      {/* Postcard Studio & Optional AI Render Modal */}
      {showPostcardModal && (
        <PostcardStudioModal
          snapshotDataUrl={postcardSnapshot}
          cityName={state.preferences.cityName}
          metrics={metrics}
          grid={state.grid}
          timeOfDay={state.preferences.timeOfDay}
          totalFocusMs={app.totalFocusMs}
          onRecapture={() => {
            const fresh = dioramaRef.current?.capturePostcard() ?? null;
            setPostcardSnapshot(fresh);
          }}
          onClose={() => setShowPostcardModal(false)}
        />
      )}
    </div>
  );
}
