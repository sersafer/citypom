"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { useAppState } from "@/hooks/useAppState";
import { soundEngine } from "@/lib/sound";
import { cellKey } from "@/lib/gameLogic";
import { getClampedElapsedMs } from "@/lib/timerLogic";
import { getLocalizedBuilding, UI_STRINGS } from "@/lib/i18n";
import { CaptureAnglePreset, CustomCameraSpec, GridSize, Position } from "@/lib/types";
import type { IslandDioramaHandle } from "@/scene/IslandDiorama";
import { TopBar } from "@/components/TopBar";
import { TimerInstrument } from "@/components/TimerInstrument";
import { BlueprintDock } from "@/components/BlueprintDock";
import { BuildingPlaque } from "@/components/BuildingPlaque";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PostcardStudioModal } from "@/components/PostcardStudioModal";
import { FieldGuideModal, GuideTab } from "@/components/FieldGuideModal";
import { IslandMenuModal } from "@/components/IslandMenuModal";
import { Eye, Camera } from "lucide-react";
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
  const [initialStudioAngles, setInitialStudioAngles] = useState<CustomCameraSpec>({
    azimuthDeg: 45,
    elevationDeg: 34,
    zoom: 1,
  });
  const [showPostcardModal, setShowPostcardModal] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideTab | null>(null);
  const [islandMenuMode, setIslandMenuMode] = useState<"startup" | "atlas" | null>(null);
  const [photoMode, setPhotoMode] = useState(false);
  const didCheckStartupRef = useRef(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearToast = useCallback(() => {
    setToast(null);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }, []);
  const pushToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3400);
  }, []);

  const localeRef = useRef<"en" | "es">("en");

  const app = useAppState({
    onFocusComplete: () => {
      soundEngine.playComplete();
      pushToast(UI_STRINGS[localeRef.current].toastFocusComplete);
    },
    onRestComplete: () => {
      soundEngine.playComplete();
      pushToast(UI_STRINGS[localeRef.current].toastRestComplete);
    },
    onRuinCreated: () => {
      soundEngine.playRuin();
      pushToast(UI_STRINGS[localeRef.current].toastHalted);
    },
  });

  const { state, metrics } = app;
  const locale = state.preferences.locale;
  localeRef.current = locale;
  const t = UI_STRINGS[locale];

  // Open the Island Atlas / Welcome menu automatically on startup (unless a focus session is already running)
  useEffect(() => {
    if (!app.hydrated || didCheckStartupRef.current) return;
    didCheckStartupRef.current = true;
    if (state.timer.status !== "running") {
      setIslandMenuMode("startup");
    }
  }, [app.hydrated, state.timer.status]);

  // Escape exits Photo Mode; R rotates active blueprint 90°
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && photoMode) {
        setPhotoMode(false);
        return;
      }
      if (
        (e.key === "r" || e.key === "R") &&
        state.pendingDraft &&
        document.activeElement?.tagName !== "INPUT"
      ) {
        soundEngine.playClick();
        app.rotateBlueprint(hoveredPlot);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [app, hoveredPlot, photoMode, state.pendingDraft]);

  useEffect(() => {
    soundEngine.setEnabled(state.preferences.soundEffects);
  }, [state.preferences.soundEffects]);

  useEffect(() => {
    soundEngine.setAmbient(state.preferences.ambient, state.preferences.ambientVolume);
  }, [state.preferences.ambient, state.preferences.ambientVolume]);

  useEffect(() => {
    soundEngine.setAmbientVolume(state.preferences.ambientVolume);
  }, [state.preferences.ambientVolume]);

  const selectedBuilding = selectedPlot
    ? state.grid.cells[cellKey(selectedPlot.row, selectedPlot.col)] ?? null
    : null;

  const isTimerRunning = state.timer.status === "running" && state.timer.mode === "focus";
  const constructionProgress =
    state.timer.targetMs > 0
      ? getClampedElapsedMs(state.timer) / state.timer.targetMs
      : 0;

  const handleTileClick = useCallback(
    (pos: Position) => {
      if (photoMode) return;

      if (state.pendingDraft) {
        const result = app.placeDraftBuilding(pos);
        if (result) {
          soundEngine.playPlace(result.synergyNames.length, result.restored);
          const bName = getLocalizedBuilding(result.building.type, locale).displayName;
          const bonusText =
            result.synergyNames.length > 0
              ? ` · +${result.synergyNames.length} ${t.synergyBadge}`
              : "";
          pushToast(`${t.toastRaised(bName)}${bonusText}`);
          setSelectedPlot(null);
        }
        // Stay in placement mode — never pop open an existing building plaque by misclick
        return;
      }

      const existing = state.grid.cells[cellKey(pos.row, pos.col)];
      if (existing) {
        soundEngine.playClick();
        clearToast();
        setSelectedPlot(pos);
        return;
      }

      if (state.timer.status === "idle") {
        soundEngine.playClick();
        app.setConstructionSite(pos);
        setSelectedPlot(null);
        pushToast(`${t.plotPrefix} ${pos.row + 1},${pos.col + 1}`);
      } else {
        clearToast();
        setSelectedPlot(null);
      }
    },
    [app, clearToast, locale, photoMode, pushToast, state.grid.cells, state.pendingDraft, state.timer.status, t]
  );

  const handleExpandIsland = useCallback(
    (size: GridSize) => {
      app.expandIsland(size);
      soundEngine.playExpand();
      pushToast(t.toastExpanded(size));
    },
    [app, pushToast, t]
  );

  const handleOpenPostcard = useCallback(() => {
    const angles = dioramaRef.current?.getCurrentCameraAngles();
    if (angles) setInitialStudioAngles(angles);
    const snap = dioramaRef.current?.capturePostcard("current") ?? null;
    setPostcardSnapshot(snap);
    setShowPostcardModal(true);
  }, []);

  const handleCaptureAngle = useCallback(
    (preset: CaptureAnglePreset, custom?: CustomCameraSpec) => {
      const snap = dioramaRef.current?.capturePostcard(preset, custom) ?? null;
      setPostcardSnapshot(snap);
    },
    []
  );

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
        pendingDraft={photoMode ? null : state.pendingDraft}
        constructionSite={state.constructionSite}
        constructionProgress={constructionProgress}
        isTimerRunning={isTimerRunning}
        selectedPlot={photoMode ? null : selectedPlot}
        onTileClick={handleTileClick}
        onTileHover={setHoveredPlot}
      />

      {/* Pure Photo Mode minimal return strip */}
      {photoMode && !showPostcardModal && (
        <div className={styles.photoHud}>
          <button
            className={styles.photoKey}
            onClick={handleOpenPostcard}
          >
            <Camera size={12} />
            <span>{t.printLabel}</span>
          </button>
          <button
            className={styles.photoKey}
            onClick={() => setPhotoMode(false)}
          >
            <Eye size={12} />
            <span>{t.exitPhoto}</span>
          </button>
        </div>
      )}

      {/* Architectural HUD */}
      {!photoMode && (
        <>
          <TopBar
            preferences={state.preferences}
            metrics={metrics}
            gridSize={state.grid.size}
            totalFocusMs={app.totalFocusMs}
            streak={app.streak}
            hasBuildings={!isEmptyIsland}
            islandCount={state.islands.length}
            onRenameCity={app.setCityName}
            onSetLocale={app.setLocale}
            onSetTimeOfDay={app.setTimeOfDay}
            onSetSoundEffects={app.setSoundEffects}
            onSetAmbient={app.setAmbient}
            onSetAmbientVolume={app.setAmbientVolume}
            onSetDemoMode={app.setDemoMode}
            onExpandIsland={handleExpandIsland}
            onOpenIslands={() => {
              setSelectedPlot(null);
              clearToast();
              setIslandMenuMode("atlas");
            }}
            onOpenGuide={(tab) => setGuideTab(tab)}
            onOpenPostcard={handleOpenPostcard}
            onEnterPhotoMode={() => {
              setSelectedPlot(null);
              setPhotoMode(true);
            }}
            onResetCamera={() => dioramaRef.current?.resetCamera()}
            onRequestResetCity={() => setShowResetConfirm(true)}
            onPlayClick={() => soundEngine.playClick()}
          />

          {isEmptyIsland && state.timer.status === "idle" && !state.pendingDraft && !toast && (
            <div className={styles.whisper}>{t.whisper}</div>
          )}

          {toast && (
            <div className={styles.toast} role="status" aria-live="polite">
              {toast}
            </div>
          )}

          {selectedBuilding && (
            <BuildingPlaque
              building={selectedBuilding}
              grid={state.grid}
              locale={locale}
              onClose={() => setSelectedPlot(null)}
              onUpdateIntent={(intent) =>
                app.updateBuildingIntent(selectedBuilding.position, intent)
              }
              onDemolish={() => {
                soundEngine.playClick();
                app.demolishBuilding(selectedBuilding.position);
                setSelectedPlot(null);
                pushToast(t.toastPlotCleared);
              }}
              onTargetForRestore={() => {
                soundEngine.playClick();
                app.setConstructionSite(selectedBuilding.position);
                setSelectedPlot(null);
                pushToast(t.toastRestoreNext);
              }}
            />
          )}

          {!showPostcardModal && (
            <TimerInstrument
              timer={state.timer}
              locale={locale}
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

          {state.pendingDraft && !showPostcardModal && (
            <BlueprintDock
              draft={state.pendingDraft}
              grid={state.grid}
              locale={locale}
              hoveredPlot={hoveredPlot}
              hasAvailablePlot={app.hasAvailablePlot}
              canExpandTo={metrics.canExpandTo}
              onSelectBlueprint={(type) => {
                soundEngine.playClick();
                app.selectBlueprint(type);
              }}
              onRotateBlueprint={() => {
                soundEngine.playClick();
                app.rotateBlueprint(hoveredPlot);
              }}
              onOpenSynergyGuide={() => {
                soundEngine.playClick();
                setGuideTab("synergies");
              }}
              onExpandIsland={handleExpandIsland}
              onDismiss={() => {
                soundEngine.playClick();
                app.dismissDraft();
              }}
            />
          )}
        </>
      )}

      {showResetConfirm && (
        <ConfirmDialog
          message={t.confirmResetMsg}
          confirmLabel={t.confirmResetBtn}
          cancelLabel={t.cancelBtn}
          onConfirm={() => {
            soundEngine.playClick();
            app.resetCity();
            setSelectedPlot(null);
            setShowResetConfirm(false);
            pushToast(t.toastReset);
          }}
          onCancel={() => setShowResetConfirm(false)}
        />
      )}

      {guideTab && (
        <FieldGuideModal
          initialTab={guideTab}
          locale={locale}
          grid={state.grid}
          metrics={metrics}
          demoMode={state.preferences.demoMode}
          onClose={() => setGuideTab(null)}
        />
      )}

      {islandMenuMode && (
        <IslandMenuModal
          islands={state.islands}
          activeIslandId={state.activeIslandId}
          hasNamedFirstIsland={Boolean(state.hasNamedFirstIsland)}
          isStartup={islandMenuMode === "startup"}
          isTimerRunning={state.timer.status === "running"}
          locale={locale}
          demoMode={state.preferences.demoMode}
          onSetLocale={app.setLocale}
          onNameFirstIsland={(name) => {
            app.markFirstIslandNamed(name);
            setIslandMenuMode(null);
          }}
          onSelectIsland={(id) => {
            app.selectIsland(id);
            setSelectedPlot(null);
            clearToast();
            setIslandMenuMode(null);
            setTimeout(() => dioramaRef.current?.resetCamera(), 40);
          }}
          onCreateIsland={(name) => {
            const created = app.createIsland(name);
            if (created) {
              setSelectedPlot(null);
              clearToast();
              setIslandMenuMode(null);
              setTimeout(() => dioramaRef.current?.resetCamera(), 40);
            }
          }}
          onRenameIsland={app.renameIsland}
          onDeleteIsland={(id) => {
            app.deleteIsland(id);
            setSelectedPlot(null);
          }}
          onClose={() => setIslandMenuMode(null)}
          onPlayClick={() => soundEngine.playClick()}
        />
      )}

      {showPostcardModal && (
        <PostcardStudioModal
          snapshotDataUrl={postcardSnapshot}
          initialCustomAngles={initialStudioAngles}
          cityName={state.preferences.cityName}
          locale={locale}
          gridSize={state.grid.size}
          metrics={metrics}
          timeOfDay={state.preferences.timeOfDay}
          totalFocusMs={app.totalFocusMs}
          onCaptureAngle={handleCaptureAngle}
          onClose={() => setShowPostcardModal(false)}
        />
      )}
    </div>
  );
}
