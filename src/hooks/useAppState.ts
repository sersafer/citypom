"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  ActiveTimer,
  AmbientSoundscape,
  AppState,
  Building,
  BuildingTypeId,
  GridSize,
  Locale,
  Position,
  TimeOfDay,
} from "@/lib/types";
import {
  DEFAULT_STATE,
  MAX_ISLANDS,
  createEmptyIsland,
  loadState,
  saveState,
  syncActiveIsland,
} from "@/lib/storage";
import { getBuildingDef, isRuinType } from "@/lib/buildings";
import {
  cellKey,
  computeCityMetrics,
  evaluateSynergiesAt,
  expandGridPreservingBuildings,
  pickCozyPlot,
} from "@/lib/gameLogic";
import { findBestOrientation } from "@/lib/topology";
import {
  DEMO_PRESETS,
  REAL_PRESETS,
  draftForDuration,
  formatTime,
  getCancelGraceMs,
  getDefaultRestMs,
  getElapsedMs,
  getRemainingMs,
  penaltyDraft,
} from "@/lib/timerLogic";

function nanoid(): string {
  return crypto.randomUUID();
}

function freshTimer(targetMs: number, mode: "focus" | "rest", intent = ""): ActiveTimer {
  return {
    mode,
    status: "idle",
    segmentStartedAt: null,
    accumulatedMs: 0,
    targetMs,
    intent,
  };
}

export interface PlacementResult {
  building: Building;
  synergyNames: string[];
  restored: boolean;
}

export interface AppCallbacks {
  onFocusComplete?: () => void;
  onRestComplete?: () => void;
  onRuinCreated?: () => void;
}

export function useAppState(callbacks?: AppCallbacks) {
  const [state, setStateRaw] = useState<AppState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [nowTick, setNowTick] = useState(0);

  const stateRef = useRef(state);
  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const setState = useCallback((updater: AppState | ((prev: AppState) => AppState)) => {
    setStateRaw((prev) => {
      const rawNext = typeof updater === "function" ? updater(prev) : updater;
      const next = syncActiveIsland(rawNext);
      stateRef.current = next;
      saveState(next);
      return next;
    });
  }, []);

  // ─── Tick engine (zero stale closures) ─────────────────────────────────────
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTick = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const completeRunningSession = useCallback(() => {
    stopTick();
    let completedFocus = false;
    let completedRest = false;

    setState((prev) => {
      if (prev.timer.status !== "running") return prev;
      const now = Date.now();
      const duration = prev.timer.targetMs;
      const isFocus = prev.timer.mode === "focus";
      const demo = prev.preferences.demoMode;

      if (!isFocus) {
        completedRest = true;
        const defaultTarget = demo ? DEMO_PRESETS[1].ms : REAL_PRESETS[1].ms;
        return {
          ...prev,
          timer: freshTimer(defaultTarget, "focus", ""),
        };
      }

      completedFocus = true;
      const sessionId = nanoid();
      const suggestedPlot = prev.constructionSite ?? pickCozyPlot(prev.grid);
      const draft = draftForDuration(
        duration,
        sessionId,
        prev.timer.intent.trim(),
        suggestedPlot,
        demo
      );

      return {
        ...prev,
        timer: {
          ...prev.timer,
          status: "completed",
          segmentStartedAt: null,
          accumulatedMs: duration,
        },
        sessions: [
          ...prev.sessions,
          {
            id: sessionId,
            startTime: now - duration,
            endTime: now,
            duration,
            status: "completed",
            tier: draft?.tier ?? null,
            intent: prev.timer.intent.trim(),
            buildingType: null,
            buildingName: null,
          },
        ],
        pendingDraft: draft,
        constructionSite: null,
      };
    });

    if (completedFocus) callbacksRef.current?.onFocusComplete?.();
    if (completedRest) callbacksRef.current?.onRestComplete?.();
  }, [setState, stopTick]);

  const startTick = useCallback(() => {
    stopTick();
    intervalRef.current = setInterval(() => {
      const s = stateRef.current;
      if (s.timer.status !== "running") {
        stopTick();
        return;
      }
      setNowTick((t) => t + 1);
      const elapsed = getElapsedMs(s.timer);
      if (elapsed >= s.timer.targetMs) {
        completeRunningSession();
      }
    }, 250);
  }, [completeRunningSession, stopTick]);

  // Hydrate from localStorage AND recover any running timer!
  useEffect(() => {
    const persisted = loadState();
    setStateRaw(persisted);
    stateRef.current = persisted;
    setHydrated(true);

    if (persisted.timer.status === "running") {
      const elapsed = getElapsedMs(persisted.timer);
      if (elapsed >= persisted.timer.targetMs) {
        // Finished while tab was closed
        setTimeout(() => completeRunningSession(), 0);
      } else {
        startTick();
      }
    }
    return () => stopTick();
  }, [completeRunningSession, startTick, stopTick]);

  // Dynamic localized browser tab title
  useEffect(() => {
    if (!hydrated) return;
    const { timer, pendingDraft, preferences } = state;
    const es = preferences.locale === "es";
    if (timer.status === "running") {
      const rem = formatTime(getRemainingMs(timer));
      const label =
        timer.mode === "focus"
          ? es
            ? "En sesión"
            : "Focusing"
          : es
            ? "Respiro"
            : "Breather";
      document.title = `${rem} · ${label} — ${preferences.cityName}`;
    } else if (timer.status === "paused") {
      const rem = formatTime(getRemainingMs(timer));
      document.title = `${rem} · ${es ? "En pausa" : "Paused"} — ${preferences.cityName}`;
    } else if (pendingDraft) {
      document.title = `${es ? "¡Planos listos!" : "Blueprints ready!"} — ${preferences.cityName}`;
    } else {
      document.title = `CityPom — ${preferences.cityName}`;
    }
  }, [hydrated, state, nowTick]);

  // ─── Timer controls ────────────────────────────────────────────────────────

  const setIntent = useCallback(
    (intent: string) => {
      setState((prev) => ({
        ...prev,
        timer: { ...prev.timer, intent },
      }));
    },
    [setState]
  );

  const setTargetDuration = useCallback(
    (ms: number) => {
      setState((prev) => {
        if (prev.timer.status !== "idle") return prev;
        return { ...prev, timer: { ...prev.timer, targetMs: ms } };
      });
    },
    [setState]
  );

  const setConstructionSite = useCallback(
    (pos: Position | null) => {
      setState((prev) => ({ ...prev, constructionSite: pos }));
    },
    [setState]
  );

  const startFocus = useCallback(
    (targetMs?: number) => {
      setState((prev) => {
        const chosenTarget = targetMs ?? prev.timer.targetMs;
        const plot = prev.constructionSite ?? pickCozyPlot(prev.grid);
        return {
          ...prev,
          timer: {
            mode: "focus",
            status: "running",
            segmentStartedAt: Date.now(),
            accumulatedMs: 0,
            targetMs: chosenTarget,
            intent: prev.timer.intent,
          },
          pendingDraft: null,
          constructionSite: plot,
        };
      });
      startTick();
    },
    [setState, startTick]
  );

  const pause = useCallback(() => {
    setState((prev) => {
      if (prev.timer.status !== "running") return prev;
      const elapsed = getElapsedMs(prev.timer);
      return {
        ...prev,
        timer: {
          ...prev.timer,
          status: "paused",
          segmentStartedAt: null,
          accumulatedMs: elapsed,
        },
      };
    });
    stopTick();
  }, [setState, stopTick]);

  const resume = useCallback(() => {
    setState((prev) => {
      if (prev.timer.status !== "paused") return prev;
      return {
        ...prev,
        timer: {
          ...prev.timer,
          status: "running",
          segmentStartedAt: Date.now(),
        },
      };
    });
    startTick();
  }, [setState, startTick]);

  const cancel = useCallback(() => {
    stopTick();
    let createdRuin = false;

    setState((prev) => {
      if (prev.timer.status === "idle" || prev.timer.status === "completed") return prev;
      const demo = prev.preferences.demoMode;
      const isFocus = prev.timer.mode === "focus";

      if (!isFocus) {
        const defaultTarget = demo ? DEMO_PRESETS[1].ms : REAL_PRESETS[1].ms;
        return { ...prev, timer: freshTimer(defaultTarget, "focus", "") };
      }

      const now = Date.now();
      const elapsed = getElapsedMs(prev.timer);
      const graceMs = getCancelGraceMs(demo);

      // Inside grace period → forgiving reset without ruin!
      if (elapsed < graceMs) {
        return {
          ...prev,
          timer: freshTimer(prev.timer.targetMs, "focus", prev.timer.intent),
          constructionSite: null,
        };
      }

      createdRuin = true;
      const sessionId = nanoid();
      const targetPlot = prev.constructionSite ?? pickCozyPlot(prev.grid);
      const ruin = penaltyDraft(sessionId, prev.timer.intent.trim(), elapsed, targetPlot);

      // Auto-place ruin on the construction site if it's empty so the consequence feels immediate & physical
      if (targetPlot && !prev.grid.cells[cellKey(targetPlot.row, targetPlot.col)]) {
        const def = getBuildingDef(ruin.selectedType);
        const building: Building = {
          id: nanoid(),
          type: ruin.selectedType,
          buildingName: def.name,
          category: "ruin",
          tier: null,
          sessionId,
          sessionDurationMs: elapsed,
          intent: prev.timer.intent.trim() || "Interrupted session",
          position: targetPlot,
          placedAt: now,
          variant: Math.floor(Math.random() * 4),
        };

        return {
          ...prev,
          timer: { ...prev.timer, status: "canceled", segmentStartedAt: null },
          sessions: [
            ...prev.sessions,
            {
              id: sessionId,
              startTime: now - elapsed,
              endTime: now,
              duration: elapsed,
              status: "canceled",
              tier: null,
              intent: prev.timer.intent.trim(),
              buildingType: ruin.selectedType,
              buildingName: def.name,
            },
          ],
          grid: {
            ...prev.grid,
            cells: {
              ...prev.grid.cells,
              [cellKey(targetPlot.row, targetPlot.col)]: building,
            },
          },
          pendingDraft: null,
          constructionSite: null,
        };
      }

      return {
        ...prev,
        timer: { ...prev.timer, status: "canceled", segmentStartedAt: null },
        sessions: [
          ...prev.sessions,
          {
            id: sessionId,
            startTime: now - elapsed,
            endTime: now,
            duration: elapsed,
            status: "canceled",
            tier: null,
            intent: prev.timer.intent.trim(),
            buildingType: ruin.selectedType,
            buildingName: ruin.options[0].buildingName,
          },
        ],
        pendingDraft: ruin,
        constructionSite: null,
      };
    });

    if (createdRuin) callbacksRef.current?.onRuinCreated?.();
  }, [setState, stopTick]);

  const resetTimer = useCallback(() => {
    stopTick();
    setState((prev) => ({
      ...prev,
      timer: freshTimer(prev.timer.targetMs, "focus", ""),
      constructionSite: null,
    }));
  }, [setState, stopTick]);

  const startRest = useCallback(() => {
    setState((prev) => {
      const demo = prev.preferences.demoMode;
      const lastTier = prev.sessions.filter((s) => s.status === "completed").at(-1)?.tier;
      const restMs = lastTier
        ? getDefaultRestMs(lastTier, demo)
        : demo
        ? 4_000
        : 5 * 60_000;
      return {
        ...prev,
        timer: {
          mode: "rest",
          status: "running",
          segmentStartedAt: Date.now(),
          accumulatedMs: 0,
          targetMs: restMs,
          intent: "Rest & recharge",
        },
        constructionSite: null,
      };
    });
    startTick();
  }, [setState, startTick]);

  // ─── Blueprint & Grid controls ─────────────────────────────────────────────

  const selectBlueprint = useCallback(
    (type: BuildingTypeId) => {
      setState((prev) => {
        if (!prev.pendingDraft) return prev;
        return {
          ...prev,
          pendingDraft: {
            ...prev.pendingDraft,
            selectedType: type,
            rotationOverride: null,
          },
        };
      });
    },
    [setState]
  );

  const rotateBlueprint = useCallback(
    (hoveredPlot?: Position | null) => {
      setState((prev) => {
        if (!prev.pendingDraft) return prev;
        const base =
          prev.pendingDraft.rotationOverride ??
          (hoveredPlot
            ? findBestOrientation(prev.grid, hoveredPlot, prev.pendingDraft.selectedType)
            : 0);
        return {
          ...prev,
          pendingDraft: {
            ...prev.pendingDraft,
            rotationOverride: (base + 1) % 4,
          },
        };
      });
    },
    [setState]
  );

  const dismissDraft = useCallback(() => {
    setState((prev) => ({ ...prev, pendingDraft: null }));
  }, [setState]);

  const placeDraftBuilding = useCallback(
    (pos: Position): PlacementResult | null => {
      const prev = stateRef.current;
      const draft = prev.pendingDraft;
      if (!draft) return null;

      const key = cellKey(pos.row, pos.col);
      const existing = prev.grid.cells[key];
      const placingRuin = isRuinType(draft.selectedType);

      // Allow placement on empty cell OR restoring an existing ruin with a real building!
      const isRestoration = Boolean(existing && isRuinType(existing.type) && !placingRuin);
      if (existing && !isRestoration) return null;

      const def = getBuildingDef(draft.selectedType);
      const chosenVariant =
        draft.rotationOverride ?? findBestOrientation(prev.grid, pos, draft.selectedType);
      const building: Building = {
        id: nanoid(),
        type: draft.selectedType,
        buildingName: def.name,
        category: def.category,
        tier: draft.tier,
        sessionId: draft.sessionId,
        sessionDurationMs: draft.sessionDurationMs,
        intent: draft.intent,
        position: pos,
        placedAt: Date.now(),
        variant: chosenVariant,
        restoredFromRuin: isRestoration,
      };

      const synergies = evaluateSynergiesAt(prev.grid, pos, building.type, isRestoration);

      setState((current) => {
        const updatedSessions = current.sessions.map((s) =>
          s.id === draft.sessionId
            ? { ...s, buildingType: building.type, buildingName: building.buildingName }
            : s
        );
        return {
          ...current,
          sessions: updatedSessions,
          grid: {
            ...current.grid,
            cells: { ...current.grid.cells, [key]: building },
          },
          pendingDraft: null,
        };
      });

      return {
        building,
        synergyNames: synergies.map((s) => s.name),
        restored: isRestoration,
      };
    },
    [setState]
  );

  const demolishBuilding = useCallback(
    (pos: Position) => {
      setState((prev) => {
        const key = cellKey(pos.row, pos.col);
        if (!prev.grid.cells[key]) return prev;
        const nextCells = { ...prev.grid.cells };
        delete nextCells[key];
        return {
          ...prev,
          grid: { ...prev.grid, cells: nextCells },
        };
      });
    },
    [setState]
  );

  const updateBuildingIntent = useCallback(
    (pos: Position, intent: string) => {
      setState((prev) => {
        const key = cellKey(pos.row, pos.col);
        const target = prev.grid.cells[key];
        if (!target) return prev;
        return {
          ...prev,
          grid: {
            ...prev.grid,
            cells: {
              ...prev.grid.cells,
              [key]: { ...target, intent },
            },
          },
        };
      });
    },
    [setState]
  );

  const expandIsland = useCallback(
    (targetSize: GridSize) => {
      setState((prev) => {
        if (targetSize <= prev.grid.size) return prev;
        const expanded = expandGridPreservingBuildings(prev.grid, targetSize);
        const offset = Math.floor((targetSize - prev.grid.size) / 2);
        return {
          ...prev,
          grid: expanded,
          constructionSite: prev.constructionSite
            ? {
                row: prev.constructionSite.row + offset,
                col: prev.constructionSite.col + offset,
              }
            : null,
          pendingDraft: prev.pendingDraft
            ? {
                ...prev.pendingDraft,
                suggestedPlot: prev.pendingDraft.suggestedPlot
                  ? {
                      row: prev.pendingDraft.suggestedPlot.row + offset,
                      col: prev.pendingDraft.suggestedPlot.col + offset,
                    }
                  : pickCozyPlot(expanded),
              }
            : null,
        };
      });
    },
    [setState]
  );

  const resetCity = useCallback(() => {
    setState((prev) => ({
      ...prev,
      grid: { size: 3, cells: {} },
      pendingDraft: null,
      constructionSite: null,
    }));
  }, [setState]);

  // ─── Multi-Island Atlas Controls (up to 5 islands) ─────────────────────────

  const markFirstIslandNamed = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 32);
      setState((prev) => ({
        ...prev,
        hasNamedFirstIsland: true,
        preferences: {
          ...prev.preferences,
          cityName: trimmed || prev.preferences.cityName,
        },
      }));
    },
    [setState]
  );

  const selectIsland = useCallback(
    (islandId: string) => {
      stopTick();
      setStateRaw((prev) => {
        const synced = syncActiveIsland(prev);
        const target = synced.islands.find((i) => i.id === islandId);
        if (!target) return synced;
        const presets = synced.preferences.demoMode ? DEMO_PRESETS : REAL_PRESETS;
        const next: AppState = {
          ...synced,
          activeIslandId: target.id,
          hasNamedFirstIsland: true,
          timer:
            synced.timer.status === "idle"
              ? synced.timer
              : freshTimer(presets[1].ms, "focus", ""),
          grid: target.grid,
          sessions: target.sessions,
          pendingDraft: target.pendingDraft,
          constructionSite: target.constructionSite,
          preferences: {
            ...synced.preferences,
            cityName: target.name,
          },
        };
        stateRef.current = next;
        saveState(next);
        return next;
      });
    },
    [stopTick]
  );

  const createIsland = useCallback(
    (name: string): boolean => {
      if (stateRef.current.islands.length >= MAX_ISLANDS) return false;
      stopTick();
      const newSlot = createEmptyIsland(
        name.trim() ||
          (stateRef.current.preferences.locale === "es"
            ? `Isla ${stateRef.current.islands.length + 1}`
            : `Isle ${stateRef.current.islands.length + 1}`)
      );

      setStateRaw((prev) => {
        const synced = syncActiveIsland(prev);
        if (synced.islands.length >= MAX_ISLANDS) return synced;
        const presets = synced.preferences.demoMode ? DEMO_PRESETS : REAL_PRESETS;
        const next: AppState = {
          ...synced,
          activeIslandId: newSlot.id,
          islands: [...synced.islands, newSlot],
          hasNamedFirstIsland: true,
          timer: freshTimer(presets[1].ms, "focus", ""),
          grid: newSlot.grid,
          sessions: newSlot.sessions,
          pendingDraft: null,
          constructionSite: null,
          preferences: {
            ...synced.preferences,
            cityName: newSlot.name,
          },
        };
        stateRef.current = next;
        saveState(next);
        return next;
      });
      return true;
    },
    [stopTick]
  );

  const renameIsland = useCallback(
    (islandId: string, name: string) => {
      const trimmed = name.trim().slice(0, 32);
      if (!trimmed) return;
      setStateRaw((prev) => {
        const synced = syncActiveIsland(prev);
        const nextIslands = synced.islands.map((isl) =>
          isl.id === islandId ? { ...isl, name: trimmed, updatedAt: Date.now() } : isl
        );
        const isActive = synced.activeIslandId === islandId;
        const next: AppState = {
          ...synced,
          islands: nextIslands,
          preferences: isActive
            ? { ...synced.preferences, cityName: trimmed }
            : synced.preferences,
        };
        stateRef.current = next;
        saveState(next);
        return next;
      });
    },
    []
  );

  const deleteIsland = useCallback(
    (islandId: string) => {
      stopTick();
      setStateRaw((prev) => {
        const synced = syncActiveIsland(prev);
        const remaining = synced.islands.filter((i) => i.id !== islandId);
        const presets = synced.preferences.demoMode ? DEMO_PRESETS : REAL_PRESETS;

        // Always keep at least one fresh island if deleting the last one
        if (remaining.length === 0) {
          const fallbackName =
            synced.preferences.locale === "es" ? "Isla Solecito" : "Solis Isle";
          const fresh = createEmptyIsland(fallbackName);
          const next: AppState = {
            ...synced,
            activeIslandId: fresh.id,
            islands: [fresh],
            hasNamedFirstIsland: false,
            timer: freshTimer(presets[1].ms, "focus", ""),
            grid: fresh.grid,
            sessions: [],
            pendingDraft: null,
            constructionSite: null,
            preferences: { ...synced.preferences, cityName: fresh.name },
          };
          stateRef.current = next;
          saveState(next);
          return next;
        }

        const wasActive = synced.activeIslandId === islandId;
        const nextActive = wasActive
          ? remaining[0]
          : remaining.find((i) => i.id === synced.activeIslandId) ?? remaining[0];

        const next: AppState = {
          ...synced,
          activeIslandId: nextActive.id,
          islands: remaining,
          timer: wasActive ? freshTimer(presets[1].ms, "focus", "") : synced.timer,
          grid: nextActive.grid,
          sessions: nextActive.sessions,
          pendingDraft: nextActive.pendingDraft,
          constructionSite: nextActive.constructionSite,
          preferences: { ...synced.preferences, cityName: nextActive.name },
        };
        stateRef.current = next;
        saveState(next);
        return next;
      });
    },
    [stopTick]
  );

  // ─── Preferences ───────────────────────────────────────────────────────────

  const setCityName = useCallback(
    (cityName: string) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, cityName: cityName.slice(0, 32) },
      }));
    },
    [setState]
  );

  const setLocale = useCallback(
    (locale: Locale) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, locale },
      }));
    },
    [setState]
  );

  const setTimeOfDay = useCallback(
    (timeOfDay: TimeOfDay) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, timeOfDay },
      }));
    },
    [setState]
  );

  const setSoundEffects = useCallback(
    (soundEffects: boolean) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, soundEffects },
      }));
    },
    [setState]
  );

  const setAmbient = useCallback(
    (ambient: AmbientSoundscape) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ambient },
      }));
    },
    [setState]
  );

  const setAmbientVolume = useCallback(
    (ambientVolume: number) => {
      setState((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ambientVolume },
      }));
    },
    [setState]
  );

  const setDemoMode = useCallback(
    (demoMode: boolean) => {
      setState((prev) => {
        const nextPresets = demoMode ? DEMO_PRESETS : REAL_PRESETS;
        const nextTimer =
          prev.timer.status === "idle"
            ? { ...prev.timer, targetMs: nextPresets[1].ms }
            : prev.timer;
        return {
          ...prev,
          timer: nextTimer,
          preferences: { ...prev.preferences, demoMode },
        };
      });
    },
    [setState]
  );

  // ─── Derived stats ─────────────────────────────────────────────────────────

  const derived = useMemo(() => {
    const completed = state.sessions.filter((s) => s.status === "completed");
    const totalFocusMs = completed.reduce((sum, s) => sum + s.duration, 0);

    let streak = 0;
    for (let i = state.sessions.length - 1; i >= 0; i--) {
      if (state.sessions[i].status === "completed") streak++;
      else break;
    }

    const lastCompletedTier = completed.at(-1)?.tier ?? null;
    const metrics = computeCityMetrics(
      state.grid,
      totalFocusMs,
      state.preferences.demoMode
    );

    const hasAvailablePlot =
      Object.keys(state.grid.cells).length < state.grid.size * state.grid.size ||
      Object.values(state.grid.cells).some((b) => isRuinType(b.type));

    return {
      totalFocusMs,
      completedSessions: completed.length,
      streak,
      lastCompletedTier,
      metrics,
      hasAvailablePlot,
    };
  }, [state.grid, state.sessions, state.preferences.demoMode]);

  return {
    state,
    hydrated,
    nowTick,
    // Timer
    startFocus,
    pause,
    resume,
    cancel,
    resetTimer,
    startRest,
    setTargetDuration,
    setIntent,
    setConstructionSite,
    // City / Draft
    selectBlueprint,
    rotateBlueprint,
    dismissDraft,
    placeDraftBuilding,
    demolishBuilding,
    updateBuildingIntent,
    expandIsland,
    resetCity,
    // Multi-Island Atlas
    markFirstIslandNamed,
    selectIsland,
    createIsland,
    renameIsland,
    deleteIsland,
    // Preferences
    setCityName,
    setLocale,
    setTimeOfDay,
    setSoundEffects,
    setAmbient,
    setAmbientVolume,
    setDemoMode,
    // Derived
    ...derived,
  };
}
