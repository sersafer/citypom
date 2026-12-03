"use client";

import { useState, useRef, useEffect } from "react";
import {
  AmbientSoundscape,
  AppPreferences,
  CameraLens,
  CityMetrics,
  CityStyle,
  GridSize,
  TimeOfDay,
} from "@/lib/types";
import { CITY_STYLE_PALETTES } from "@/scene/palette";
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
  EyeOff,
  Maximize2,
  Trash2,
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
  onSetCityStyle: (style: CityStyle) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onSetCameraLens: (lens: CameraLens) => void;
  onSetSoundEffects: (val: boolean) => void;
  onSetAmbient: (mode: AmbientSoundscape) => void;
  onSetAmbientVolume: (vol: number) => void;
  onSetDemoMode: (val: boolean) => void;
  onExpandIsland: (size: GridSize) => void;
  onOpenPostcard: () => void;
  onEnterPhotoMode: () => void;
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
  onSetCityStyle,
  onSetTimeOfDay,
  onSetCameraLens,
  onSetSoundEffects,
  onSetAmbient,
  onSetAmbientVolume,
  onSetDemoMode,
  onExpandIsland,
  onOpenPostcard,
  onEnterPhotoMode,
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
      {/* Left: Architectural Title Block Plate */}
      <div className={styles.leftCluster}>
        <div className={styles.titleBlock}>
          <div className={styles.titleRow}>
            <span className={styles.indexCode}>01</span>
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
                title="Click to rename island"
              >
                {preferences.cityName}
              </button>
            )}
            <span className={styles.gridCode}>
              {gridSize}×{gridSize}
            </span>
          </div>

          <div className={styles.telemetryRow}>
            <span className={styles.rankCell}>{metrics.districtTitle}</span>
            <span className={styles.metricCell} title="Population">
              POP <strong>{String(metrics.population).padStart(2, "0")}</strong>
            </span>
            <span className={styles.metricCell} title="District harmony">
              HRM <strong>{String(metrics.harmony).padStart(2, "0")}</strong>
            </span>
            {totalFocusMs > 0 && (
              <span className={styles.metricCell} title="Total focus logged">
                LOG <strong>{formatDuration(totalFocusMs)}</strong>
              </span>
            )}
            {streak > 0 && (
              <span className={styles.metricCell} title="Focus streak">
                STR <strong>{streak}×</strong>
              </span>
            )}
          </div>
        </div>

        {metrics.canExpandTo && (
          <button
            className={styles.expandBtn}
            onClick={() => {
              onPlayClick();
              onExpandIsland(metrics.canExpandTo!);
            }}
            title={metrics.expandReason ?? "Expand island"}
          >
            <Maximize2 size={12} />
            <span>EXPAND {metrics.canExpandTo}×{metrics.canExpandTo}</span>
          </button>
        )}
      </div>

      {/* Right: Contiguous Hardware Switch Strip */}
      <div className={styles.rightCluster} ref={menuRef}>
        <div className={styles.switchBar}>
          {/* Lighting Switches */}
          {(
            [
              { id: "morning", label: "Morning Light", icon: <Sun size={13} /> },
              { id: "golden", label: "Golden Hour", icon: <Sunset size={13} /> },
              { id: "night", label: "Starlight Night", icon: <Moon size={13} /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              className={`${styles.key} ${preferences.timeOfDay === item.id ? styles.keyActive : ""}`}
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

          <span className={styles.sep} />

          {/* Architectural City Style Cycle (EUR / MAQ / NRD) */}
          <button
            className={styles.keyText}
            onClick={() => {
              onPlayClick();
              const order: CityStyle[] = ["european", "editorial", "nordic"];
              const next = order[(order.indexOf(preferences.cityStyle) + 1) % order.length];
              onSetCityStyle(next);
            }}
            title={`City Style: ${CITY_STYLE_PALETTES[preferences.cityStyle].label} (click to switch)`}
          >
            {CITY_STYLE_PALETTES[preferences.cityStyle].code}
          </button>

          {/* Camera Lens Switch (ISO Orthographic vs 3D Perspective) */}
          <button
            className={`${styles.keyText} ${preferences.cameraLens === "iso" ? styles.keyActiveSubtle : ""}`}
            onClick={() => {
              onPlayClick();
              onSetCameraLens(preferences.cameraLens === "iso" ? "perspective" : "iso");
            }}
            title="Switch between Orthographic Isometric (ISO) and Perspective (3D) lens"
          >
            {preferences.cameraLens === "iso" ? "ISO" : "3D"}
          </button>

          <button
            className={styles.key}
            onClick={() => {
              onPlayClick();
              onResetCamera();
            }}
            title="Reset camera angle"
            aria-label="Reset camera angle"
          >
            <RotateCcw size={13} />
          </button>

          <span className={styles.sep} />

          {/* Audio Switch */}
          <button
            className={`${styles.key} ${preferences.ambient !== "off" || openMenu === "audio" ? styles.keyActiveSubtle : ""}`}
            onClick={() => {
              onPlayClick();
              setOpenMenu(openMenu === "audio" ? null : "audio");
            }}
            title="Soundscape & Audio"
            aria-label="Soundscape & Audio"
          >
            {preferences.soundEffects || preferences.ambient !== "off" ? (
              <Volume2 size={13} />
            ) : (
              <VolumeX size={13} />
            )}
          </button>

          {/* Hide HUD / Pure Photo View */}
          <button
            className={styles.key}
            onClick={() => {
              onPlayClick();
              onEnterPhotoMode();
            }}
            title="Hide HUD — inspect island cleanly"
            aria-label="Hide HUD"
          >
            <EyeOff size={13} />
          </button>

          {/* Print / Postcard Capture */}
          <button
            className={styles.keyPrint}
            onClick={() => {
              onPlayClick();
              onOpenPostcard();
            }}
            title="Capture architectural print"
          >
            <Camera size={13} />
            <span className={styles.printLabel}>PRINT</span>
          </button>

          {/* Settings / Reference */}
          <button
            className={`${styles.key} ${openMenu === "settings" ? styles.keyActiveSubtle : ""}`}
            onClick={() => {
              onPlayClick();
              setOpenMenu(openMenu === "settings" ? null : "settings");
            }}
            title="System & Tier Reference"
            aria-label="Island settings & guide"
          >
            <SlidersHorizontal size={13} />
          </button>
        </div>

        {/* Audio Sheet */}
        {openMenu === "audio" && (
          <div className={styles.sheet}>
            <div className={styles.sheetHeader}>AUDIO // SOUNDSCAPE</div>
            <div className={styles.ambientGrid}>
              {(
                [
                  { id: "off", label: "OFF" },
                  { id: "rain", label: "RAIN" },
                  { id: "breeze", label: "BREEZE" },
                  { id: "cafe", label: "HEARTH" },
                ] as const
              ).map((a) => (
                <button
                  key={a.id}
                  className={`${styles.sheetKey} ${preferences.ambient === a.id ? styles.sheetKeyActive : ""}`}
                  onClick={() => {
                    onPlayClick();
                    onSetAmbient(a.id);
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>

            {preferences.ambient !== "off" && (
              <label className={styles.sliderRow}>
                <span>GAIN</span>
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

            <label className={styles.checkRow}>
              <span>MECHANICAL SFX</span>
              <input
                type="checkbox"
                checked={preferences.soundEffects}
                onChange={(e) => onSetSoundEffects(e.target.checked)}
              />
            </label>
          </div>
        )}

        {/* Settings & Tier Reference Sheet */}
        {openMenu === "settings" && (
          <div className={styles.sheet}>
            <div className={styles.sheetHeader}>STYLE // ARCHITECTURAL PALETTE</div>
            <div className={styles.styleStack}>
              {(["european", "editorial", "nordic"] as const).map((id) => {
                const p = CITY_STYLE_PALETTES[id];
                return (
                  <button
                    key={id}
                    className={`${styles.styleRow} ${preferences.cityStyle === id ? styles.styleRowActive : ""}`}
                    onClick={() => {
                      onPlayClick();
                      onSetCityStyle(id);
                    }}
                  >
                    <span className={styles.styleCode}>{p.code}</span>
                    <div>
                      <div className={styles.styleName}>{p.label}</div>
                      <div className={styles.styleSub}>{p.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className={styles.sheetDivider} />

            <div className={styles.sheetHeader}>SYS // 1:500 NEIGHBORHOOD TIERS</div>
            <div className={styles.tierTable}>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "05S" : "15M"} MICRO</span>
                <span>Arboretum · Square · Gardens</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "10S" : "25M"} STD</span>
                <span>Old Town · Market · Villas</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "15S" : "50M"} DEEP</span>
                <span>Courtyard · Canals · Quad · Atelier</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "20S" : "90M"} HYPER</span>
                <span>Skyline · Cathedral · Obs · Station</span>
              </div>
            </div>

            <div className={styles.sheetDivider} />

            <p className={styles.sheetNote}>
              Adjacent neighborhoods link automatically with avenues, streetlamps & micro-traffic. Complete a focus session on an excavation or overgrown block for Urban Renewal.
            </p>

            <div className={styles.sheetDivider} />

            <label className={styles.checkRow}>
              <div>
                <div className={styles.checkLabel}>QUICK PREVIEW MODE</div>
                <div className={styles.checkSub}>5–20s timers for testing</div>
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
                className={styles.dangerBtn}
                onClick={() => {
                  setOpenMenu(null);
                  onRequestResetCity();
                }}
              >
                <Trash2 size={12} />
                <span>CLEAR & NEW ISLAND</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
