"use client";

import { useState, useRef, useEffect } from "react";
import {
  AmbientSoundscape,
  AppPreferences,
  CityMetrics,
  GridSize,
  TimeOfDay,
} from "@/lib/types";
import { formatDuration } from "@/lib/timerLogic";
import {
  Sun,
  Sunset,
  Moon,
  Volume2,
  VolumeX,
  Camera,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Users,
  Heart,
  Maximize2,
  CloudRain,
  Wind,
  Coffee,
  Trash2,
  Pencil,
  Flame,
  Clock,
} from "lucide-react";
import styles from "./TopBar.module.css";

interface Props {
  preferences: AppPreferences;
  metrics: CityMetrics;
  gridSize: GridSize;
  totalFocusMs: number;
  streak: number;
  hasBuildings: boolean;
  onRenameCity: (name: string) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onSetSoundEffects: (val: boolean) => void;
  onSetAmbient: (mode: AmbientSoundscape) => void;
  onSetAmbientVolume: (vol: number) => void;
  onSetDemoMode: (val: boolean) => void;
  onExpandIsland: (size: GridSize) => void;
  onOpenPostcard: () => void;
  onResetCamera: () => void;
  onRequestResetCity: () => void;
  onPlayClick: () => void;
}

export function TopBar({
  preferences,
  metrics,
  gridSize,
  totalFocusMs,
  streak,
  hasBuildings,
  onRenameCity,
  onSetTimeOfDay,
  onSetSoundEffects,
  onSetAmbient,
  onSetAmbientVolume,
  onSetDemoMode,
  onExpandIsland,
  onOpenPostcard,
  onResetCamera,
  onRequestResetCity,
  onPlayClick,
}: Props) {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(preferences.cityName);
  const [openMenu, setOpenMenu] = useState<"audio" | "settings" | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraftName(preferences.cityName);
  }, [preferences.cityName]);

  useEffect(() => {
    if (!openMenu) return;
    function onOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [openMenu]);

  function commitName() {
    const trimmed = draftName.trim();
    if (trimmed) onRenameCity(trimmed);
    else setDraftName(preferences.cityName);
    setEditingName(false);
  }

  return (
    <header className={styles.bar}>
      {/* Left: Island Identity & Cozy Metrics */}
      <div className={styles.leftCluster}>
        <div className={styles.identityCard}>
          <div className={styles.titleRow}>
            {editingName ? (
              <input
                className={styles.nameInput}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitName();
                  if (e.key === "Escape") {
                    setDraftName(preferences.cityName);
                    setEditingName(false);
                  }
                }}
                maxLength={28}
                autoFocus
                aria-label="Island name"
              />
            ) : (
              <button
                className={styles.cityNameBtn}
                onClick={() => setEditingName(true)}
                title="Rename your island"
              >
                <span className={styles.cityName}>{preferences.cityName}</span>
                <Pencil size={12} className={styles.editIcon} />
              </button>
            )}
            <span className={styles.sizeTag}>
              {gridSize}×{gridSize}
            </span>
          </div>
          <div className={styles.rankRow}>
            <span className={styles.rank}>{metrics.districtTitle}</span>
            <span className={styles.dot}>·</span>
            <span className={styles.miniStat} title="Island population">
              <Users size={11} /> {metrics.population}
            </span>
            <span className={styles.miniStat} title="District harmony">
              <Heart size={11} /> {metrics.harmony}
            </span>
            {totalFocusMs > 0 && (
              <span className={styles.miniStat} title="Total focus logged">
                <Clock size={11} /> {formatDuration(totalFocusMs)}
              </span>
            )}
            {streak > 0 && (
              <span className={styles.miniStat} title="Focus streak">
                <Flame size={11} /> {streak}
              </span>
            )}
          </div>
        </div>

        {/* Organic Expansion Pill when unlocked */}
        {metrics.canExpandTo && (
          <button
            className={styles.expandPill}
            onClick={() => {
              onPlayClick();
              onExpandIsland(metrics.canExpandTo!);
            }}
            title={metrics.expandReason ?? "Expand island"}
          >
            <Maximize2 size={13} />
            <span>Expand to {metrics.canExpandTo}×{metrics.canExpandTo}</span>
          </button>
        )}
      </div>

      {/* Right: Atmosphere, Audio, Postcard, Settings */}
      <div className={styles.rightCluster} ref={menuRef}>
        {/* Lighting Mood Switcher */}
        <div className={styles.segmented} role="group" aria-label="Time of day">
          {(
            [
              { id: "morning", label: "Morning", icon: <Sun size={14} /> },
              { id: "golden", label: "Golden", icon: <Sunset size={14} /> },
              { id: "night", label: "Night", icon: <Moon size={14} /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              className={`${styles.segBtn} ${preferences.timeOfDay === item.id ? styles.segActive : ""}`}
              onClick={() => {
                onPlayClick();
                onSetTimeOfDay(item.id);
              }}
              title={item.label}
              aria-label={item.label}
            >
              {item.icon}
            </button>
          ))}
        </div>

        {/* Ambient Soundscape Button + Popover */}
        <div className={styles.menuWrap}>
          <button
            className={`${styles.iconBtn} ${preferences.ambient !== "off" ? styles.iconBtnActive : ""}`}
            onClick={() => {
              onPlayClick();
              setOpenMenu(openMenu === "audio" ? null : "audio");
            }}
            title="Soundscape & Audio"
            aria-label="Soundscape & Audio"
          >
            {preferences.soundEffects || preferences.ambient !== "off" ? (
              <Volume2 size={15} />
            ) : (
              <VolumeX size={15} />
            )}
          </button>

          {openMenu === "audio" && (
            <div className={styles.popover}>
              <div className={styles.popoverTitle}>Ambient Soundscape</div>
              <div className={styles.ambientGrid}>
                {(
                  [
                    { id: "off", label: "Quiet", icon: <VolumeX size={13} /> },
                    { id: "rain", label: "Rain", icon: <CloudRain size={13} /> },
                    { id: "breeze", label: "Breeze", icon: <Wind size={13} /> },
                    { id: "cafe", label: "Hearth", icon: <Coffee size={13} /> },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    className={`${styles.ambientBtn} ${preferences.ambient === a.id ? styles.ambientActive : ""}`}
                    onClick={() => {
                      onPlayClick();
                      onSetAmbient(a.id);
                    }}
                  >
                    {a.icon}
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>

              {preferences.ambient !== "off" && (
                <label className={styles.sliderRow}>
                  <span>Volume</span>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={preferences.ambientVolume}
                    onChange={(e) => onSetAmbientVolume(Number(e.target.value))}
                  />
                </label>
              )}

              <label className={styles.toggleRow}>
                <span>Tactile sound effects</span>
                <input
                  type="checkbox"
                  checked={preferences.soundEffects}
                  onChange={(e) => onSetSoundEffects(e.target.checked)}
                />
              </label>
            </div>
          )}
        </div>

        {/* Camera Reset */}
        <button
          className={styles.iconBtn}
          onClick={() => {
            onPlayClick();
            onResetCamera();
          }}
          title="Reset camera angle"
          aria-label="Reset camera angle"
        >
          <RotateCcw size={15} />
        </button>

        {/* Postcard Studio CTA */}
        <button
          className={styles.postcardBtn}
          onClick={() => {
            onPlayClick();
            onOpenPostcard();
          }}
          title="Capture 3D postcard or AI render"
        >
          <Camera size={14} />
          <span className={styles.postcardLabel}>Postcard</span>
        </button>

        {/* Settings / Tier Guide Popover */}
        <div className={styles.menuWrap}>
          <button
            className={`${styles.iconBtn} ${openMenu === "settings" ? styles.iconBtnActive : ""}`}
            onClick={() => {
              onPlayClick();
              setOpenMenu(openMenu === "settings" ? null : "settings");
            }}
            title="Island settings & guide"
            aria-label="Island settings & guide"
          >
            <SlidersHorizontal size={15} />
          </button>

          {openMenu === "settings" && (
            <div className={styles.popover}>
              <div className={styles.popoverTitle}>Architecture Tiers</div>
              <div className={styles.tierGuide}>
                <div className={styles.tierRow}>
                  <span>Micro · {preferences.demoMode ? "5s" : "10–15m"}</span>
                  <span>Parks, Fountains, Pavilions</span>
                </div>
                <div className={styles.tierRow}>
                  <span>Standard · {preferences.demoMode ? "10s" : "25–30m"}</span>
                  <span>Cottages, Cafés, Bookshops</span>
                </div>
                <div className={styles.tierRow}>
                  <span>Deep · {preferences.demoMode ? "15s" : "45–60m"}</span>
                  <span>Rowhouses, Mills, Libraries</span>
                </div>
                <div className={styles.tierRow}>
                  <span>Hyper · {preferences.demoMode ? "20s" : "90m+"}</span>
                  <span>Citadels, Spires, Domes</span>
                </div>
              </div>

              <div className={styles.divider} />

              <div className={styles.synergyHint}>
                <Sparkles size={12} />
                <span>
                  Place parks beside homes, cafés along streets, or restore ruins on your next focus session for harmony bonuses.
                </span>
              </div>

              <div className={styles.divider} />

              <label className={styles.toggleRow}>
                <div>
                  <div className={styles.toggleTitle}>Quick Preview Mode</div>
                  <div className={styles.toggleSub}>Uses 5–20s timers for testing</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.demoMode}
                  onChange={(e) => {
                    onPlayClick();
                    onSetDemoMode(e.target.checked);
                  }}
                />
              </label>

              {hasBuildings && (
                <button
                  className={styles.resetBtn}
                  onClick={() => {
                    setOpenMenu(null);
                    onRequestResetCity();
                  }}
                >
                  <Trash2 size={13} />
                  Clear & start a new island
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
