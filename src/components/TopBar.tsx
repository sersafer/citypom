"use client";

import { useState, useRef, useEffect } from "react";
import {
  AmbientSoundscape,
  AppPreferences,
  CameraLens,
  CityMetrics,
  GridSize,
  Locale,
  TimeOfDay,
} from "@/lib/types";
import { formatDuration } from "@/lib/timerLogic";
import { getHarmonyTierInfo, localizeDistrictTitle, UI_STRINGS } from "@/lib/i18n";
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
  BookOpen,
} from "lucide-react";
import type { GuideTab } from "./FieldGuideModal";
import styles from "./TopBar.module.css";

interface Props {
  preferences: AppPreferences;
  metrics: CityMetrics;
  gridSize: GridSize;
  totalFocusMs: number;
  streak: number;
  hasBuildings: boolean;
  onRenameCity: (name: string) => void;
  onSetLocale: (locale: Locale) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onSetCameraLens: (lens: CameraLens) => void;
  onSetSoundEffects: (val: boolean) => void;
  onSetAmbient: (mode: AmbientSoundscape) => void;
  onSetAmbientVolume: (vol: number) => void;
  onSetDemoMode: (val: boolean) => void;
  onExpandIsland: (size: GridSize) => void;
  onOpenGuide: (tab: GuideTab) => void;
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
  onSetLocale,
  onSetTimeOfDay,
  onSetCameraLens,
  onSetSoundEffects,
  onSetAmbient,
  onSetAmbientVolume,
  onSetDemoMode,
  onExpandIsland,
  onOpenGuide,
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
  const locale = preferences.locale;
  const t = UI_STRINGS[locale];
  const harmonyInfo = getHarmonyTierInfo(metrics.harmonyTier, locale);
  const harmonyTooltip = `${t.statHarmony} · ${harmonyInfo.label.toUpperCase()}${
    metrics.harmonyLevel > 0 ? ` (${harmonyInfo.roman}/V)` : ""
  } — ${harmonyInfo.hint}`;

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
                aria-label={t.islandNameAria}
              />
            ) : (
              <button
                className={styles.cityNameBtn}
                onClick={() => setEditingName(true)}
                title={t.renameTitle}
              >
                {preferences.cityName}
              </button>
            )}
            <span className={styles.gridCode}>
              {gridSize}×{gridSize}
            </span>
          </div>

          <div className={styles.telemetryRow}>
            <span className={styles.rankCell}>
              {localizeDistrictTitle(metrics.districtTitle, locale)}
            </span>
            <span className={styles.metricCell} title={t.statPopTip}>
              {t.statPop} <strong>{String(metrics.population).padStart(2, "0")}</strong>
            </span>
            <button
              type="button"
              className={`${styles.metricCell} ${styles.harmonyCell} ${styles.harmonyBtn}`}
              onClick={() => {
                onPlayClick();
                onOpenGuide("rules");
              }}
              title={harmonyTooltip}
            >
              <span>{t.statHarmony}</span>
              <strong
                className={
                  metrics.harmonyTier === "strained"
                    ? styles.harmonyStrained
                    : metrics.harmonyTier === "idyllic"
                    ? styles.harmonyIdyllic
                    : metrics.harmonyTier === "thriving" || metrics.harmonyTier === "balanced"
                    ? styles.harmonyGood
                    : ""
                }
              >
                {harmonyInfo.label.toUpperCase()}
              </strong>
              <span className={styles.tierPips} aria-hidden>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={`${styles.pip} ${
                      n <= metrics.harmonyLevel
                        ? metrics.harmonyTier === "strained"
                          ? styles.pipStrained
                          : metrics.harmonyTier === "idyllic"
                          ? styles.pipIdyllic
                          : styles.pipFilled
                        : ""
                    }`}
                  />
                ))}
              </span>
            </button>
            {totalFocusMs > 0 && (
              <span className={styles.metricCell} title={t.statFocusTip}>
                {t.statFocus} <strong>{formatDuration(totalFocusMs)}</strong>
              </span>
            )}
            {streak > 0 && (
              <span className={styles.metricCell} title={t.statStreakTip}>
                {t.statStreak} <strong>{streak}×</strong>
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
            title={metrics.expandReason ?? t.expandTipDefault}
          >
            <Maximize2 size={12} />
            <span>{t.expandBtn(metrics.canExpandTo)}</span>
          </button>
        )}
      </div>

      {/* Right: Contiguous Hardware Switch Strip */}
      <div className={styles.rightCluster} ref={menuRef}>
        <div className={styles.switchBar}>
          {/* Lighting Switches */}
          {(
            [
              { id: "morning", label: t.morning, icon: <Sun size={13} /> },
              { id: "golden", label: t.golden, icon: <Sunset size={13} /> },
              { id: "night", label: t.night, icon: <Moon size={13} /> },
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

          {/* Camera Lens Switch (ISO Orthographic vs 3D Perspective) */}
          <button
            className={`${styles.keyText} ${preferences.cameraLens === "iso" ? styles.keyActiveSubtle : ""}`}
            onClick={() => {
              onPlayClick();
              onSetCameraLens(preferences.cameraLens === "iso" ? "perspective" : "iso");
            }}
            title={t.lensTip}
          >
            {preferences.cameraLens === "iso" ? "ISO" : "3D"}
          </button>

          {/* Direct 1-click Language Switch (ES / EN) */}
          <button
            className={styles.keyText}
            onClick={() => {
              onPlayClick();
              onSetLocale(locale === "es" ? "en" : "es");
            }}
            title={t.langTip}
            aria-label={t.langTip}
          >
            {locale.toUpperCase()}
          </button>

          <button
            className={styles.key}
            onClick={() => {
              onPlayClick();
              onResetCamera();
            }}
            title={t.resetCamTip}
            aria-label={t.resetCamTip}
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
            title={t.audioTip}
            aria-label={t.audioTip}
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
            title={t.hideHudTip}
            aria-label={t.hideHudTip}
          >
            <EyeOff size={13} />
          </button>

          {/* Urban Field Guide (Synergies, Rules & 40 Blocks) */}
          <button
            className={styles.keyPrint}
            onClick={() => {
              onPlayClick();
              onOpenGuide("synergies");
            }}
            title={t.guideTip}
          >
            <BookOpen size={13} />
            <span className={styles.printLabel}>{t.guideLabel}</span>
          </button>

          {/* Print / Postcard Capture */}
          <button
            className={styles.keyPrint}
            onClick={() => {
              onPlayClick();
              onOpenPostcard();
            }}
            title={t.printTip}
          >
            <Camera size={13} />
            <span className={styles.printLabel}>{t.printLabel}</span>
          </button>

          {/* Settings / Reference */}
          <button
            className={`${styles.key} ${openMenu === "settings" ? styles.keyActiveSubtle : ""}`}
            onClick={() => {
              onPlayClick();
              setOpenMenu(openMenu === "settings" ? null : "settings");
            }}
            title={t.settingsTip}
            aria-label={t.settingsTip}
          >
            <SlidersHorizontal size={13} />
          </button>
        </div>

        {/* Audio Sheet */}
        {openMenu === "audio" && (
          <div className={styles.sheet}>
            <div className={styles.sheetHeader}>{t.audioHeader}</div>
            <div className={styles.ambientGrid}>
              {(
                [
                  { id: "off", label: t.ambientOff },
                  { id: "rain", label: t.ambientRain },
                  { id: "breeze", label: t.ambientBreeze },
                  { id: "cafe", label: t.ambientCafe },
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
                <span>{t.gain}</span>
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
              <span>{t.mechanicalSfx}</span>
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
            <div className={styles.sheetHeader}>{t.settingsHeader}</div>
            <div className={styles.tierTable}>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "05S" : "15M"} MICRO (10)</span>
                <span>{t.tierMicroDesc}</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "10S" : "25M"} {locale === "es" ? "EST (10)" : "STD (10)"}</span>
                <span>{t.tierStdDesc}</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "15S" : "50M"} {locale === "es" ? "PROF (10)" : "DEEP (10)"}</span>
                <span>{t.tierDeepDesc}</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "20S" : "90M"} {locale === "es" ? "HIPER (10)" : "HYPER (10)"}</span>
                <span>{t.tierHyperDesc}</span>
              </div>
            </div>

            <div className={styles.sheetDivider} />

            <p className={styles.sheetNote}>{t.settingsNote}</p>

            <div className={styles.sheetDivider} />

            <div className={styles.checkRow}>
              <span className={styles.checkLabel}>{t.languageRow}</span>
              <div className={styles.ambientGrid}>
                {(["es", "en"] as const).map((code) => (
                  <button
                    key={code}
                    className={`${styles.sheetKey} ${locale === code ? styles.sheetKeyActive : ""}`}
                    onClick={() => {
                      onPlayClick();
                      onSetLocale(code);
                    }}
                  >
                    {code === "es" ? "ESPAÑOL" : "ENGLISH"}
                  </button>
                ))}
              </div>
            </div>

            <label className={styles.checkRow}>
              <div>
                <div className={styles.checkLabel}>{t.quickPreviewLabel}</div>
                <div className={styles.checkSub}>{t.quickPreviewSub}</div>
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
                <span>{t.clearIslandBtn}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
