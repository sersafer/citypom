import {
  ActiveTimer,
  BlueprintOption,
  BuildingTypeId,
  PendingDraft,
  Position,
  SessionTier,
} from "./types";
import { getBuildingDef, RARITY_WEIGHTS, RUIN_TYPES, TIER_BUILDING_TYPES } from "./buildings";

// ─── Tier thresholds (in ms) ──────────────────────────────────────────────────

/** Demo thresholds — quick seconds for previewing & testing */
export const DEMO_TIER_THRESHOLDS: Record<SessionTier, { min: number; max: number }> = {
  micro: { min: 5_000, max: 9_999 },
  standard: { min: 10_000, max: 14_999 },
  deep: { min: 15_000, max: 19_999 },
  hyper: { min: 20_000, max: Infinity },
};

/** Real Pomodoro thresholds (in ms) */
export const REAL_TIER_THRESHOLDS: Record<SessionTier, { min: number; max: number }> = {
  micro: { min: 10 * 60_000, max: 24 * 60_000 },
  standard: { min: 25 * 60_000, max: 44 * 60_000 },
  deep: { min: 45 * 60_000, max: 89 * 60_000 },
  hyper: { min: 90 * 60_000, max: Infinity },
};

/** Grace period before canceling creates a ruin (prevents accidental-click punishment) */
export function getCancelGraceMs(demo: boolean): number {
  return demo ? 2_000 : 15_000;
}

export const REAL_PRESETS = [
  { id: "micro", label: "15m", title: "Micro", ms: 15 * 60_000 },
  { id: "standard", label: "25m", title: "Standard", ms: 25 * 60_000 },
  { id: "deep", label: "50m", title: "Deep Work", ms: 50 * 60_000 },
  { id: "hyper", label: "90m", title: "Hyper-Focus", ms: 90 * 60_000 },
] as const;

export const DEMO_PRESETS = [
  { id: "micro", label: "5s", title: "Micro", ms: 5_000 },
  { id: "standard", label: "10s", title: "Standard", ms: 10_000 },
  { id: "deep", label: "15s", title: "Deep Work", ms: 15_000 },
  { id: "hyper", label: "20s", title: "Hyper-Focus", ms: 20_000 },
] as const;

// ─── Rest durations ───────────────────────────────────────────────────────────

export function getRestRangeMs(tier: SessionTier, demo = false): [number, number] {
  if (demo) {
    switch (tier) {
      case "micro":
        return [3_000, 3_000];
      case "standard":
        return [4_000, 4_000];
      case "deep":
        return [5_000, 5_000];
      case "hyper":
        return [6_000, 6_000];
    }
  }
  switch (tier) {
    case "micro":
      return [3 * 60_000, 5 * 60_000];
    case "standard":
      return [5 * 60_000, 5 * 60_000];
    case "deep":
      return [10 * 60_000, 15 * 60_000];
    case "hyper":
      return [15 * 60_000, 20 * 60_000];
  }
}

export function getDefaultRestMs(tier: SessionTier, demo = false): number {
  const [min, max] = getRestRangeMs(tier, demo);
  return Math.round((min + max) / 2);
}

// ─── Tier resolution ──────────────────────────────────────────────────────────

export function getTierForDuration(durationMs: number, demo = false): SessionTier | null {
  const t = demo ? DEMO_TIER_THRESHOLDS : REAL_TIER_THRESHOLDS;
  if (durationMs >= t.hyper.min) return "hyper";
  if (durationMs >= t.deep.min) return "deep";
  if (durationMs >= t.standard.min) return "standard";
  if (durationMs >= t.micro.min) return "micro";
  return null;
}

// ─── Blueprint drafting ───────────────────────────────────────────────────────

function weightedSampleWithoutReplacement<T>(
  items: readonly T[],
  getWeight: (item: T) => number,
  count: number
): T[] {
  const pool = [...items];
  const picked: T[] = [];
  const limit = Math.min(count, pool.length);

  for (let n = 0; n < limit; n++) {
    let total = 0;
    for (const item of pool) total += getWeight(item);
    let r = Math.random() * total;
    let chosenIdx = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      r -= getWeight(pool[i]);
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }
  return picked;
}

export function getStreakLuckTier(streak: number): 0 | 1 | 2 | 3 {
  if (streak >= 6) return 3;
  if (streak >= 4) return 2;
  if (streak >= 2) return 1;
  return 0;
}

export interface DraftLuckOptions {
  streak?: number;
  builtTypes?: ReadonlySet<BuildingTypeId>;
  excludeTypes?: readonly BuildingTypeId[];
  explicitTier?: SessionTier;
}

/**
 * Generates a weighted 3-blueprint draft for a completed focus session:
 * Each tier has 7 Common (w=10), 2 Rare (w=4.2), and 1 Super Rare (w=1.6).
 * Consecutive focus streaks gently increase Rare / Super Rare weights and nudge
 * undiscovered neighborhoods so the 40-block collection blooms organically!
 */
export function draftForDuration(
  durationMs: number,
  sessionId: string,
  intent: string,
  suggestedPlot: Position | null,
  demo = false,
  luck?: DraftLuckOptions
): PendingDraft | null {
  const tier = luck?.explicitTier ?? getTierForDuration(durationMs, demo);
  if (!tier) return null;

  const luckTier = getStreakLuckTier(luck?.streak ?? 0);
  const rareMult = luckTier === 3 ? 1.85 : luckTier === 2 ? 1.5 : luckTier === 1 ? 1.25 : 1;
  const superMult = luckTier === 3 ? 2.35 : luckTier === 2 ? 1.85 : luckTier === 1 ? 1.4 : 1;
  const builtTypes = luck?.builtTypes;
  const excludeSet = new Set(luck?.excludeTypes ?? []);

  const allTierTypes = TIER_BUILDING_TYPES[tier];
  const filtered = allTierTypes.filter((t) => !excludeSet.has(t));
  const candidates = filtered.length >= 3 ? filtered : allTierTypes;

  const pool = weightedSampleWithoutReplacement(
    candidates,
    (t) => {
      const def = getBuildingDef(t);
      let w = RARITY_WEIGHTS[def.rarity];
      if (def.rarity === "rare") w *= rareMult;
      else if (def.rarity === "super_rare") w *= superMult;
      // Gentle collection nudge for undiscovered buildings when maintaining a streak
      if (builtTypes && (luck?.streak ?? 0) >= 1 && !builtTypes.has(t)) {
        w *= 1.35;
      }
      return w;
    },
    3
  );
  const options: BlueprintOption[] = pool.map((type) => {
    const def = getBuildingDef(type);
    return {
      type,
      buildingName: def.name,
      category: def.category,
      tier,
    };
  });

  return {
    sessionId,
    tier,
    intent,
    sessionDurationMs: durationMs,
    options,
    selectedType: options[0].type,
    rotationOverride: null,
    suggestedPlot,
  };
}

/** Generates a ruin penalty draft when a session is abandoned after grace period. */
export function penaltyDraft(
  sessionId: string,
  intent: string,
  elapsedMs: number,
  suggestedPlot: Position | null
): PendingDraft {
  const picked = RUIN_TYPES[Math.floor(Math.random() * RUIN_TYPES.length)];
  const def = getBuildingDef(picked);
  return {
    sessionId,
    tier: null,
    intent,
    sessionDurationMs: elapsedMs,
    options: [
      {
        type: picked,
        buildingName: def.name,
        category: "ruin",
        tier: null,
      },
    ],
    selectedType: picked,
    rotationOverride: null,
    suggestedPlot,
  };
}

// ─── Elapsed & formatting ─────────────────────────────────────────────────────

export function getElapsedMs(timer: ActiveTimer): number {
  if (timer.segmentStartedAt === null) return timer.accumulatedMs;
  return timer.accumulatedMs + (Date.now() - timer.segmentStartedAt);
}

export function getClampedElapsedMs(timer: ActiveTimer): number {
  return Math.min(getElapsedMs(timer), timer.targetMs);
}

export function getRemainingMs(timer: ActiveTimer): number {
  return Math.max(0, timer.targetMs - getElapsedMs(timer));
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Human-readable duration supporting seconds (for demo/short sessions), minutes, and hours. */
export function formatDuration(ms: number): string {
  if (ms <= 0) return "0m";
  if (ms < 60_000) {
    const secs = Math.max(1, Math.round(ms / 1000));
    return `${secs}s`;
  }
  const totalMin = Math.round(ms / 60_000);
  if (totalMin < 60) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
