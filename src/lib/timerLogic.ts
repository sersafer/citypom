import { SessionTier, PendingBuilding } from "./types";

// ─── Tier thresholds (in ms) ──────────────────────────────────────────────────

export const TIER_THRESHOLDS: Record<SessionTier, { min: number; max: number }> = {
  micro:    { min:  5_000, max: 10_000 }, // real: 10-15 min
  standard: { min: 10_000, max: 15_000 }, // real: 25-30 min
  deep:     { min: 15_000, max: 20_000 }, // real: 45-60 min
  hyper:    { min: 20_000, max: Infinity }, // real: 90+ min
};

// ─── Emoji pools (exactly as spec'd) ─────────────────────────────────────────

const TIER_POOLS: Record<SessionTier, Array<{ emoji: string; name: string }>> = {
  micro: [
    { emoji: "🌳", name: "Park" },
    { emoji: "⛲", name: "Fountain" },
  ],
  standard: [
    { emoji: "🏘️", name: "House" },
    { emoji: "🏪", name: "Small Shop" },
  ],
  deep: [
    { emoji: "🏢", name: "Apartment Building" },
    { emoji: "🏭", name: "Factory" },
    { emoji: "🏫", name: "School" },
  ],
  hyper: [
    { emoji: "🏙️", name: "Skyscraper" },
    { emoji: "🏟️", name: "Stadium" },
    { emoji: "🏛️", name: "Monument" },
  ],
};

const PENALTY_POOL: Array<{ emoji: string; name: string }> = [
  { emoji: "🏗️", name: "Abandoned Site" },
  { emoji: "🏚️", name: "Ruins" },
];

// ─── Rest durations (in ms) ───────────────────────────────────────────────────

/** Returns [minMs, maxMs] suggested rest range for a given tier. */
export function getRestRangeMs(tier: SessionTier): [number, number] {
  switch (tier) {
    case "micro":    return [2_000, 2_000]; // real: 3-5 min
    case "standard": return [2_000, 2_000]; // real: 5 min
    case "deep":     return [3_000, 3_000]; // real: 10-15 min
    case "hyper":    return [3_000, 3_000]; // real: 15-20 min
  }
}

/** Returns the default rest duration (midpoint) for a tier. */
export function getDefaultRestMs(tier: SessionTier): number {
  const [min, max] = getRestRangeMs(tier);
  return Math.round((min + max) / 2);
}

// ─── Tier resolution ──────────────────────────────────────────────────────────

export function getTierForDuration(durationMs: number): SessionTier | null {
  if (durationMs >= TIER_THRESHOLDS.hyper.min) return "hyper";
  if (durationMs >= TIER_THRESHOLDS.deep.min)  return "deep";
  if (durationMs >= TIER_THRESHOLDS.standard.min) return "standard";
  if (durationMs >= TIER_THRESHOLDS.micro.min)    return "micro";
  return null; // too short to reward
}

export function getTierLabel(tier: SessionTier): string {
  switch (tier) {
    case "micro":    return "Micro Session";
    case "standard": return "Standard Pomodoro";
    case "deep":     return "Deep Work";
    case "hyper":    return "Hyper-Focus";
  }
}

// ─── Building selection ───────────────────────────────────────────────────────

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Given a completed focus duration (ms), returns the pending building to place.
 * Returns null if duration was below the minimum tier.
 */
export function buildingForDuration(durationMs: number, sessionId: string): PendingBuilding | null {
  const tier = getTierForDuration(durationMs);
  if (!tier) return null;
  const picked = pickRandom(TIER_POOLS[tier]);
  return { emoji: picked.emoji, buildingName: picked.name, tier, sessionId };
}

/** Returns a random penalty building (for canceled sessions). */
export function penaltyBuilding(sessionId: string): PendingBuilding {
  const picked = pickRandom(PENALTY_POOL);
  return {
    emoji: picked.emoji,
    buildingName: picked.name,
    tier: null, // null → hits default case in getTierScale → standard size
    sessionId,
  };
}

// ─── Elapsed time ─────────────────────────────────────────────────────────────

import { ActiveTimer } from "./types";

/**
 * Computes how many ms have elapsed for the current timer state.
 * Safe to call whether the timer is running, paused, or idle.
 */
export function getElapsedMs(timer: ActiveTimer): number {
  if (timer.segmentStartedAt === null) return timer.accumulatedMs;
  return timer.accumulatedMs + (Date.now() - timer.segmentStartedAt);
}

/** Returns elapsed ms clamped to [0, targetMs]. */
export function getClampedElapsedMs(timer: ActiveTimer): number {
  return Math.min(getElapsedMs(timer), timer.targetMs);
}

/** Returns remaining ms (never negative). */
export function getRemainingMs(timer: ActiveTimer): number {
  return Math.max(0, timer.targetMs - getElapsedMs(timer));
}

/** Formats ms as MM:SS string. */
export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Formats ms as a human-readable duration like "45 min" or "1h 30min". */
export function formatDuration(ms: number): string {
  const totalMin = Math.round(ms / 60_000);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}min`;
}
