"use client";

import { formatDuration } from "@/lib/timerLogic";
import { Timer, CheckSquare, Flame, Building2 } from "lucide-react";
import styles from "./StatsBar.module.css";

interface Props {
  totalFocusMs: number;
  completedSessions: number;
  streak: number;
  buildingsPlaced: number;
}

export function StatsBar({ totalFocusMs, completedSessions, streak, buildingsPlaced }: Props) {
  return (
    <div className={styles.bar}>
      <Stat icon={<Timer size={18} />} label="Focus time" value={formatDuration(totalFocusMs)} />
      <Stat icon={<CheckSquare size={18} />} label="Sessions" value={String(completedSessions)} />
      <Stat icon={<Flame size={18} />} label="Streak" value={`${streak}x`} />
      <Stat icon={<Building2 size={18} />} label="Buildings" value={String(buildingsPlaced)} />
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statEmoji}>{icon}</span>
      <div>
        <div className={styles.statValue}>{value}</div>
        <div className={styles.statLabel}>{label}</div>
      </div>
    </div>
  );
}
