"use client";

import { useState, useRef, useEffect } from "react";
import {
  AmbientSoundscape,
  AppPreferences,
  CityMetrics,
  GridSize,
  GridState,
  IslandCharters,
  Locale,
  Season,
  TimeOfDay,
} from "@/lib/types";
import { formatDuration } from "@/lib/timerLogic";
import {
  getHarmonyTierInfo,
  getSeasonLabel,
  localizeDistrictTitle,
  UI_STRINGS,
} from "@/lib/i18n";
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
  Map as MapIcon,
} from "lucide-react";
import {
  BookplateCorners,
  HarmonyLeafPip,
  RuleOrnament,
  TownStampMark,
} from "./CraftOrnaments";
import { CharterLedger } from "./CharterLedger";
import type { GuideTab } from "./FieldGuideModal";
import styles from "./TopBar.module.css";

interface Props {
  activeIslandId: string;
  hydrated: boolean;
  preferences: AppPreferences;
  season: Season;
  grid: GridState;
  charters: IslandCharters;
  metrics: CityMetrics;
  gridSize: GridSize;
  totalFocusMs: number;
  streak: number;
  hasBuildings: boolean;
  islandCount: number;
  onRenameCity: (name: string) => void;
  onSetLocale: (locale: Locale) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onSetSeason: (season: Season) => void;
  onSetAutoDayCycle: (val: boolean) => void;
  onSetSoundEffects: (val: boolean) => void;
  onSetAmbient: (mode: AmbientSoundscape) => void;
  onSetAmbientVolume: (vol: number) => void;
  onSetDemoMode: (val: boolean) => void;
  onExpandIsland: (size: GridSize) => void;
  onOpenIslands: () => void;
  onOpenGuide: (tab: GuideTab) => void;
  onOpenPostcard: () => void;
  onEnterPhotoMode: () => void;
  onResetCamera: () => void;
  onRequestResetCity: () => void;
  onPlayClick: () => void;
}

export function TopBar({
  activeIslandId,
  hydrated,
  preferences,
  season,
  grid,
  charters,
  metrics,
  gridSize,
  totalFocusMs,
  streak,
  hasBuildings,
  islandCount,
  onRenameCity,
  onSetLocale,
  onSetTimeOfDay,
  onSetSeason,
  onSetAutoDayCycle,
  onSetSoundEffects,
  onSetAmbient,
  onSetAmbientVolume,
  onSetDemoMode,
  onExpandIsland,
  onOpenIslands,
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
  const harmonyTooltip = `${t.statHarmony} · ${harmonyInfo.label}${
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
      {/* Left: Town Bookplate + Dedicated Council Charters Ledger below */}
      <div className={styles.leftColumn}>
        <div className={styles.leftCluster}>
          <div className={styles.titleBlock}>
          <BookplateCorners className={styles.corners} />
          <div className={styles.titleRow}>
            <button
              type="button"
              className={styles.crestStamp}
              onClick={() => {
                onPlayClick();
                onOpenIslands();
              }}
              title={t.islandsTip}
              aria-label={t.islandsTip}
            >
              <TownStampMark />
            </button>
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

          <RuleOrnament className={styles.ruleOrnament} />

          <div className={styles.telemetryRow}>
            <span className={styles.rankCell}>
              {localizeDistrictTitle(metrics.districtTitle, locale)}
            </span>
            <span className={styles.statDot} aria-hidden>·</span>
            <span className={styles.metricCell} title={t.statPopTip}>
              {t.statPop} <strong>{metrics.population}</strong>
            </span>
            <span className={styles.statDot} aria-hidden>·</span>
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
                {harmonyInfo.label}
              </strong>
              <span className={styles.tierPips} aria-hidden>
                {[1, 2, 3, 4, 5].map((n) => {
                  const filled = n <= metrics.harmonyLevel;
                  const tone = !filled
                    ? "empty"
                    : metrics.harmonyTier === "strained"
                    ? "strained"
                    : metrics.harmonyTier === "idyllic"
                    ? "idyllic"
                    : "sage";
                  return (
                    <span
                      key={n}
                      className={`${styles.pipLeaf} ${
                        tone === "strained"
                          ? styles.pipStrained
                          : tone === "idyllic"
                          ? styles.pipIdyllic
                          : tone === "sage"
                          ? styles.pipFilled
                          : styles.pipEmpty
                      }`}
                    >
                      <HarmonyLeafPip filled={filled} tone={tone} />
                    </span>
                  );
                })}
              </span>
            </button>
            {totalFocusMs > 0 && (
              <>
                <span className={styles.statDot} aria-hidden>·</span>
                <span className={styles.metricCell} title={t.statFocusTip}>
                  {t.statFocus} <strong>{formatDuration(totalFocusMs)}</strong>
                </span>
              </>
            )}
            {streak > 0 && (
              <>
                <span className={styles.statDot} aria-hidden>·</span>
                <span className={styles.metricCell} title={t.statStreakTip}>
                  {t.statStreak}{" "}
                  <strong className={streak >= 2 ? styles.streakLuck : ""}>
                    {streak >= 2 ? `✦ ${streak}×` : `${streak}×`}
                  </strong>
                </span>
              </>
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

        <CharterLedger
          activeIslandId={activeIslandId}
          hydrated={hydrated}
          charters={charters}
          grid={grid}
          metrics={metrics}
          locale={locale}
          onOpenChronicle={() => onOpenGuide("chronicle")}
          onPlayClick={onPlayClick}
        />
      </div>

      {/* Right: Contiguous Hardware Switch Strip */}
      <div className={styles.rightCluster} ref={menuRef}>
        <div className={styles.switchBar}>
          {/* Lighting Medallions */}
          {(
            [
              { id: "morning", label: t.morning, icon: <Sun size={13} strokeWidth={1.9} /> },
              { id: "golden", label: t.golden, icon: <Sunset size={13} strokeWidth={1.9} /> },
              { id: "night", label: t.night, icon: <Moon size={13} strokeWidth={1.9} /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              className={`${styles.skyKey} ${preferences.timeOfDay === item.id ? styles.skyKeyActive : ""}`}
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

          {/* Island Atlas (switch / create up to 5 islands) */}
          <button
            className={styles.keyPrint}
            onClick={() => {
              onPlayClick();
              onOpenIslands();
            }}
            title={t.islandsTip}
          >
            <MapIcon size={13} />
            <span className={styles.printLabel}>
              {t.islandsLabel}
              {islandCount > 1 ? ` (${islandCount})` : ""}
            </span>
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
                <span>{preferences.demoMode ? "5s" : "15m"} {locale === "es" ? "Rápida" : "Breeze"}</span>
                <span>{t.tierMicroDesc}</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "10s" : "25m"} {locale === "es" ? "Clásica" : "Classic"}</span>
                <span>{t.tierStdDesc}</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "15s" : "50m"} {locale === "es" ? "Profunda" : "Deep"}</span>
                <span>{t.tierDeepDesc}</span>
              </div>
              <div className={styles.tierLine}>
                <span>{preferences.demoMode ? "20s" : "90m"} {locale === "es" ? "Gran obra" : "Grand"}</span>
                <span>{t.tierHyperDesc}</span>
              </div>
            </div>

            <div className={styles.sheetDivider} />

            <p className={styles.sheetNote}>{t.settingsNote}</p>

            <div className={styles.sheetDivider} />

            <div className={styles.seasonSection}>
              <span className={styles.checkLabel}>{t.seasonRow}</span>
              <div className={styles.ambientGrid}>
                {(["spring", "summer", "autumn", "winter"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`${styles.sheetKey} ${season === s ? styles.sheetKeyActive : ""}`}
                    onClick={() => {
                      onPlayClick();
                      onSetSeason(s);
                    }}
                  >
                    {getSeasonLabel(s, locale)}
                  </button>
                ))}
              </div>
            </div>

            <label className={styles.checkRow}>
              <div>
                <div className={styles.checkLabel}>{t.autoDayLabel}</div>
                <div className={styles.checkSub}>{t.autoDaySub}</div>
              </div>
              <input
                type="checkbox"
                checked={preferences.autoDayCycle}
                onChange={(e) => {
                  onPlayClick();
                  onSetAutoDayCycle(e.target.checked);
                }}
              />
            </label>

            <div className={styles.sheetDivider} />

            <div className={styles.checkRow}>
              <span className={styles.checkLabel}>{t.languageRow}</span>
              <div className={styles.langGrid}>
                {(["es", "en"] as const).map((code) => (
                  <button
                    key={code}
                    className={`${styles.sheetKey} ${locale === code ? styles.sheetKeyActive : ""}`}
                    onClick={() => {
                      onPlayClick();
                      onSetLocale(code);
                    }}
                  >
                    {code === "es" ? "Español" : "English"}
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
