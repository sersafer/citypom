"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { AppState, ActiveTimer, GridSize, Building, PendingBuilding, Position } from "@/lib/types";
import { loadState, saveState, DEFAULT_STATE } from "@/lib/storage";
import {
  buildingForDuration,
  penaltyBuilding,
  getDefaultRestMs,
  getElapsedMs,
  getTierForDuration,
} from "@/lib/timerLogic";

function nanoid(): string {
  return crypto.randomUUID();
}

function freshTimer(targetMs: number, mode: "focus" | "rest"): ActiveTimer {
  return {
    mode,
    status: "idle",
    segmentStartedAt: null,
    accumulatedMs: 0,
    targetMs,
  };
}

export function useAppState(demoMode = true) {
  // Always start with DEFAULT_STATE so SSR and initial client render match.
  // We hydrate from localStorage in a useEffect after mount.
  const [state, setStateRaw] = useState<AppState>(DEFAULT_STATE);
  const stateRef = useRef(state);

  // Keep ref in sync for use inside callbacks/intervals
  const setState = useCallback((updater: AppState | ((prev: AppState) => AppState)) => {
    setStateRaw((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      stateRef.current = next;
      saveState(next);
      return next;
    });
  }, []);

  // Hydrate from localStorage after first client render (avoids SSR mismatch)
  useEffect(() => {
    const persisted = loadState();
    setStateRaw(persisted);
    stateRef.current = persisted;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally runs once on mount only

  // ─── Tick ──────────────────────────────────────────────────────────────────
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTick = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTick = useCallback(() => {
    stopTick();
    intervalRef.current = setInterval(() => {
      const s = stateRef.current;
      if (s.timer.status !== "running") { stopTick(); return; }

      const elapsed = getElapsedMs(s.timer);
      if (elapsed >= s.timer.targetMs) {
        // Session completed
        stopTick();
        setState((prev) => {
          const now = Date.now();
          const duration = prev.timer.targetMs;
          const isFocus = prev.timer.mode === "focus";

          if (!isFocus) {
            // Rest completed — go back to idle focus state
            return {
              ...prev,
              timer: freshTimer(25 * 60_000, "focus"),
            };
          }

          // Focus session completed
          const pending = buildingForDuration(duration, nanoid(), demoMode);
          const sessionId = pending?.sessionId ?? nanoid();

          return {
            ...prev,
            timer: { ...prev.timer, status: "completed" },
            sessions: [
              ...prev.sessions,
              {
                id: sessionId,
                startTime: now - duration,
                endTime: now,
                duration,
                status: "completed",
                tier: pending?.tier ?? null,
                emoji: pending?.emoji ?? null,
                buildingName: pending?.buildingName ?? null,
              },
            ],
            pendingBuilding: pending
              ? { ...pending, sessionId }
              : null,
          };
        });
      }
    }, 500);
  }, [setState, stopTick]);

  // Stop tick on unmount
  useEffect(() => () => stopTick(), [stopTick]);

  // ─── Timer controls ────────────────────────────────────────────────────────

  const startFocus = useCallback((targetMs: number) => {
    setState((prev) => ({
      ...prev,
      timer: {
        mode: "focus",
        status: "running",
        segmentStartedAt: Date.now(),
        accumulatedMs: 0,
        targetMs,
      },
    }));
    startTick();
  }, [setState, startTick]);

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
    setState((prev) => {
      if (prev.timer.status === "idle" || prev.timer.status === "completed") return prev;

      const now = Date.now();
      const elapsed = getElapsedMs(prev.timer);
      const isFocus = prev.timer.mode === "focus";

      if (!isFocus) {
        // Canceling rest — just go back to idle, no penalty
        return { ...prev, timer: freshTimer(25 * 60_000, "focus") };
      }

      const sessionId = nanoid();
      const penalty = penaltyBuilding(sessionId);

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
            emoji: penalty.emoji,
            buildingName: penalty.buildingName,
          },
        ],
        pendingBuilding: penalty,
      };
    });
  }, [setState, stopTick]);

  const resetTimer = useCallback(() => {
    stopTick();
    setState((prev) => ({
      ...prev,
      timer: freshTimer(prev.timer.targetMs, "focus"),
      pendingBuilding: null,
    }));
  }, [setState, stopTick]);

  const startRest = useCallback(() => {
    setState((prev) => {
      const tier = prev.sessions.filter((s) => s.status === "completed").at(-1)?.tier;
      const restMs = tier ? getDefaultRestMs(tier, demoMode) : (demoMode ? 5_000 : 5 * 60_000);
      return {
        ...prev,
        timer: {
          mode: "rest",
          status: "running",
          segmentStartedAt: Date.now(),
          accumulatedMs: 0,
          targetMs: restMs,
        },
      };
    });
    startTick();
  }, [setState, startTick]);

  const setTargetDuration = useCallback((ms: number) => {
    setState((prev) => {
      if (prev.timer.status !== "idle") return prev;
      return { ...prev, timer: { ...prev.timer, targetMs: ms } };
    });
  }, [setState]);

  // ─── Grid controls ─────────────────────────────────────────────────────────

  const placeBuilding = useCallback((pos: Position, pending: PendingBuilding) => {
    setState((prev) => {
      const key = `${pos.row},${pos.col}`;
      if (prev.grid.cells[key]) return prev; // cell occupied

      // Find the actual session duration for richer tooltip info
      const session = prev.sessions.find((s) => s.id === pending.sessionId);
      const sessionDurationMs = session?.duration ?? 0;

      const building: Building = {
        id: nanoid(),
        emoji: pending.emoji,
        buildingName: pending.buildingName,
        tier: pending.tier,
        sessionId: pending.sessionId,
        sessionDurationMs,
        position: pos,
        placedAt: Date.now(),
      };

      return {
        ...prev,
        grid: {
          ...prev.grid,
          cells: { ...prev.grid.cells, [key]: building },
        },
        pendingBuilding: null,
      };
    });
  }, [setState]);

  const setGridSize = useCallback((size: GridSize) => {
    setState((prev) => ({
      ...prev,
      grid: { size, cells: {} },
    }));
  }, [setState]);

  const resetCity = useCallback(() => {
    setState((prev) => ({
      ...prev,
      grid: { ...prev.grid, cells: {} },
      pendingBuilding: null,
    }));
  }, [setState]);

  // ─── Derived stats ─────────────────────────────────────────────────────────

  const completedSessions = state.sessions.filter((s) => s.status === "completed");
  const totalFocusMs = completedSessions.reduce((sum, s) => sum + s.duration, 0);

  // Simple streak: count consecutive completed sessions from the end
  let streak = 0;
  for (let i = state.sessions.length - 1; i >= 0; i--) {
    if (state.sessions[i].status === "completed") streak++;
    else break;
  }

  return {
    state,
    // Timer controls
    startFocus,
    pause,
    resume,
    cancel,
    resetTimer,
    startRest,
    setTargetDuration,
    // Grid controls
    placeBuilding,
    setGridSize,
    resetCity,
    // Stats
    totalFocusMs,
    completedSessions: completedSessions.length,
    streak,
  };
}
