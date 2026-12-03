"use client";

import { useState, useEffect } from "react";
import { IslandSlot, Locale, Season } from "@/lib/types";
import { MAX_ISLANDS } from "@/lib/storage";
import { computeCityMetrics } from "@/lib/gameLogic";
import { formatDuration } from "@/lib/timerLogic";
import {
  getHarmonyTierInfo,
  getSeasonLabel,
  localizeDistrictTitle,
} from "@/lib/i18n";
import {
  BookplateCorners,
  HarmonyLeafPip,
  InkNibMark,
  RuleOrnament,
  TownStampMark,
} from "./CraftOrnaments";
import { ArrowRight, Check, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import styles from "./IslandMenuModal.module.css";

interface Props {
  islands: IslandSlot[];
  activeIslandId: string;
  hasNamedFirstIsland: boolean;
  isStartup: boolean;
  isTimerRunning: boolean;
  locale: Locale;
  demoMode: boolean;
  onSetLocale: (locale: Locale) => void;
  onNameFirstIsland: (name: string, season: Season) => void;
  onSelectIsland: (id: string) => void;
  onCreateIsland: (name: string, season: Season) => void;
  onRenameIsland: (id: string, name: string) => void;
  onDeleteIsland: (id: string) => void;
  onClose: () => void;
  onPlayClick: () => void;
}

const ROMANS = ["I", "II", "III", "IV", "V"];

const NAME_IDEAS_ES = [
  "Isla Solecito",
  "Villa Brisa",
  "Puerto Calma",
  "Valdeluz",
  "Cala Serena",
  "Monte Alba",
  "Río Claro",
  "Mirador del Sur",
  "Aldea Romero",
];

const NAME_IDEAS_EN = [
  "Solis Isle",
  "Breeze Haven",
  "Linden Cove",
  "Sunlit Ridge",
  "Harbor Bell",
  "Clover Hill",
  "Amber Brook",
  "Meadow Vale",
  "Olive Terrace",
];

export function IslandMenuModal({
  islands,
  activeIslandId,
  hasNamedFirstIsland,
  isStartup,
  isTimerRunning,
  locale,
  demoMode,
  onSetLocale,
  onNameFirstIsland,
  onSelectIsland,
  onCreateIsland,
  onRenameIsland,
  onDeleteIsland,
  onClose,
  onPlayClick,
}: Props) {
  const es = locale === "es";
  const ideas = es ? NAME_IDEAS_ES : NAME_IDEAS_EN;

  // Brand-new player mode: 1 untouched empty island not yet named
  const isFirstVisitWelcome =
    !hasNamedFirstIsland &&
    islands.length === 1 &&
    Object.keys(islands[0].grid.cells).length === 0;

  const [firstName, setFirstName] = useState(islands[0]?.name ?? (es ? "Isla Solecito" : "Solis Isle"));
  const [firstSeason, setFirstSeason] = useState<Season>(islands[0]?.season ?? "summer");
  const [newIslandName, setNewIslandName] = useState("");
  const [newSeason, setNewSeason] = useState<Season>("spring");
  const [ideaIndex, setIdeaIndex] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Keep untouched default welcome name localized when switching ES ↔ EN on the welcome folio
  useEffect(() => {
    if (!isFirstVisitWelcome) return;
    if (firstName === "Solis Isle" && es) setFirstName("Isla Solecito");
    else if (firstName === "Isla Solecito" && !es) setFirstName("Solis Isle");
  }, [es, firstName, isFirstVisitWelcome]);

  useEffect(() => {
    if (isFirstVisitWelcome) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (editingId) {
          setEditingId(null);
          return;
        }
        if (confirmDeleteId) {
          setConfirmDeleteId(null);
          return;
        }
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmDeleteId, editingId, isFirstVisitWelcome, onClose]);

  function pickIdea(forFirst: boolean) {
    onPlayClick();
    const existingNames = new Set(islands.map((i) => i.name.toLowerCase()));
    let picked = ideas[ideaIndex % ideas.length];
    for (let step = 0; step < ideas.length; step++) {
      const candidate = ideas[(ideaIndex + step) % ideas.length];
      if (!existingNames.has(candidate.toLowerCase()) || forFirst) {
        picked = candidate;
        setIdeaIndex((ideaIndex + step + 1) % ideas.length);
        break;
      }
    }
    if (forFirst) setFirstName(picked);
    else setNewIslandName(picked);
  }

  function handleFirstSubmit(e: React.FormEvent) {
    e.preventDefault();
    onPlayClick();
    onNameFirstIsland(firstName.trim() || (es ? "Isla Solecito" : "Solis Isle"), firstSeason);
  }

  function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (islands.length >= MAX_ISLANDS || isTimerRunning) return;
    onPlayClick();
    const fallback = es ? `Isla ${islands.length + 1}` : `Isle ${islands.length + 1}`;
    onCreateIsland(newIslandName.trim() || fallback, newSeason);
    setNewIslandName("");
  }

  function startEditing(isl: IslandSlot) {
    onPlayClick();
    setConfirmDeleteId(null);
    setEditingId(isl.id);
    setEditDraft(isl.name);
  }

  function commitEdit(id: string) {
    const trimmed = editDraft.trim();
    if (trimmed) onRenameIsland(id, trimmed);
    setEditingId(null);
  }

  const canCreateMore = islands.length < MAX_ISLANDS;

  return (
    <div
      className={styles.backdrop}
      onClick={() => {
        if (!isFirstVisitWelcome) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={es ? "Atlas de islas de CityPom" : "CityPom Island Atlas"}
    >
      <div className={styles.folio} onClick={(e) => e.stopPropagation()}>
        <BookplateCorners className={styles.corners} />

        {/* Top header with crest, title & ES/EN toggle */}
        <div className={styles.header}>
          <div className={styles.brandBlock}>
            <span className={styles.stamp} aria-hidden>
              <TownStampMark />
            </span>
            <div>
              <div className={styles.eyebrow}>
                {isFirstVisitWelcome
                  ? es
                    ? "Tu rincón de calma y concentración"
                    : "Your cozy focus studio"
                  : es
                    ? `Atlas de islas · ${islands.length} de ${MAX_ISLANDS}`
                    : `Island Atlas · ${islands.length} of ${MAX_ISLANDS}`}
              </div>
              <h1 className={styles.title}>
                {isFirstVisitWelcome
                  ? "CityPom"
                  : isStartup
                    ? es
                      ? "¿A qué isla viajamos hoy?"
                      : "Which island shall we visit?"
                    : es
                      ? "Tus islas flotantes"
                      : "Your floating islands"}
              </h1>
            </div>
          </div>

          <div className={styles.headerRight}>
            <button
              type="button"
              className={styles.langBtn}
              onClick={() => {
                onPlayClick();
                onSetLocale(locale === "es" ? "en" : "es");
              }}
              title={es ? "Cambiar idioma (ES / EN)" : "Switch language (EN / ES)"}
            >
              {locale.toUpperCase()}
            </button>
            {!isFirstVisitWelcome && (
              <button
                type="button"
                className={styles.closeBtn}
                onClick={onClose}
                aria-label={es ? "Volver a la isla actual" : "Return to current island"}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        <RuleOrnament className={styles.ruleOrnament} />

        {/* First-time welcome: name your first island */}
        {isFirstVisitWelcome ? (
          <form className={styles.welcomeBody} onSubmit={handleFirstSubmit}>
            <p className={styles.epigraph}>
              {es
                ? "Cada rato de calma y concentración levanta un nuevo barrio en tu maqueta. Puedes cuidar hasta 5 islas distintas en tu atlas."
                : "Every quiet stretch of focus raises a new neighborhood on your diorama. You can tend up to 5 separate islands in your atlas."}
            </p>

            <label className={styles.fieldLabel} htmlFor="first-island-name">
              {es ? "¿Cómo llamamos a tu primera isla?" : "What shall we name your first island?"}
            </label>

            <div className={styles.inkLineRow}>
              <InkNibMark className={styles.nibIcon} />
              <input
                id="first-island-name"
                type="text"
                className={styles.inkInput}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={es ? "Ej. Isla Solecito, Villa Brisa…" : "e.g. Solis Isle, Breeze Haven…"}
                maxLength={28}
                autoFocus
              />
              <button
                type="button"
                className={styles.ideaBtn}
                onClick={() => pickIdea(true)}
                title={es ? "Sugerir un nombre" : "Suggest a cozy name"}
              >
                <Sparkles size={13} />
              </button>
            </div>

            <div className={styles.seasonRow}>
              {(["spring", "summer", "autumn", "winter"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`${styles.seasonPill} ${firstSeason === s ? styles.seasonPillActive : ""}`}
                  onClick={() => {
                    onPlayClick();
                    setFirstSeason(s);
                  }}
                >
                  {getSeasonLabel(s, locale)}
                </button>
              ))}
            </div>

            <button type="submit" className={styles.primaryBtn}>
              <span>{es ? "Fundar y comenzar" : "Found & begin"}</span>
              <ArrowRight size={15} />
            </button>
          </form>
        ) : (
          <div className={styles.atlasBody}>
            {isTimerRunning && (
              <p className={styles.runningNote}>
                {es
                  ? "Tienes una sesión activa. Termínala o cancélala antes de cambiar o crear otra isla."
                  : "A session is currently active. Finish or cancel it before switching or creating another island."}
              </p>
            )}

            {/* List of up to 5 saved islands */}
            <div className={styles.islandList}>
              {islands.map((isl, idx) => {
                const isActive = isl.id === activeIslandId;
                const completedSessions = isl.sessions.filter((s) => s.status === "completed");
                const focusMs = completedSessions.reduce((sum, s) => sum + s.duration, 0);
                const metrics = computeCityMetrics(isl.grid, focusMs, demoMode);
                const harmony = getHarmonyTierInfo(metrics.harmonyTier, locale);
                const blockCount = Object.keys(isl.grid.cells).length;
                const isEditing = editingId === isl.id;
                const isConfirmingDel = confirmDeleteId === isl.id;

                return (
                  <div
                    key={isl.id}
                    className={`${styles.islandCard} ${isActive ? styles.islandCardActive : ""}`}
                  >
                    <div className={styles.cardMain}>
                      <span className={styles.cardRoman}>{ROMANS[idx] ?? idx + 1}</span>

                      <div className={styles.cardInfo}>
                        {isEditing ? (
                          <div className={styles.inlineEditRow}>
                            <input
                              type="text"
                              className={styles.inlineInput}
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitEdit(isl.id);
                                if (e.key === "Escape") setEditingId(null);
                              }}
                              maxLength={28}
                              autoFocus
                            />
                            <button
                              type="button"
                              className={styles.tinyIconBtn}
                              onClick={() => commitEdit(isl.id)}
                              title={es ? "Guardar nombre" : "Save name"}
                            >
                              <Check size={13} />
                            </button>
                          </div>
                        ) : (
                          <div className={styles.cardTitleRow}>
                            <button
                              type="button"
                              className={styles.cardNameBtn}
                              disabled={isTimerRunning && !isActive}
                              onClick={() => {
                                onPlayClick();
                                if (isActive) onClose();
                                else onSelectIsland(isl.id);
                              }}
                            >
                              {isl.name}
                            </button>
                            <span className={styles.scaleTag}>
                              {isl.grid.size}×{isl.grid.size} · {getSeasonLabel(isl.season ?? "summer", locale)}
                            </span>
                            {isActive && (
                              <span className={styles.activeTag}>
                                {es ? "Actual" : "Active"}
                              </span>
                            )}
                          </div>
                        )}

                        <div className={styles.cardMeta}>
                          <span className={styles.rankText}>
                            {localizeDistrictTitle(metrics.districtTitle, locale)}
                          </span>
                          <span className={styles.dot}>·</span>
                          <span>
                            {blockCount} {es ? (blockCount === 1 ? "barrio" : "barrios") : blockCount === 1 ? "neighborhood" : "neighborhoods"}
                          </span>
                          <span className={styles.dot}>·</span>
                          <span>
                            {metrics.population} {es ? "hab." : "folks"}
                          </span>
                          {metrics.harmonyLevel > 0 && (
                            <>
                              <span className={styles.dot}>·</span>
                              <span className={styles.harmonyWrap} title={harmony.label}>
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
                            </>
                          )}
                          {focusMs > 0 && (
                            <>
                              <span className={styles.dot}>·</span>
                              <span>{formatDuration(focusMs)}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className={styles.cardActions}>
                      {isConfirmingDel ? (
                        <div className={styles.confirmRow}>
                          <button
                            type="button"
                            className={styles.confirmDelBtn}
                            disabled={isTimerRunning}
                            onClick={() => {
                              onPlayClick();
                              setConfirmDeleteId(null);
                              onDeleteIsland(isl.id);
                            }}
                          >
                            {es ? "Borrar" : "Delete"}
                          </button>
                          <button
                            type="button"
                            className={styles.cancelDelBtn}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            {es ? "No" : "No"}
                          </button>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            className={styles.tinyIconBtn}
                            onClick={() => startEditing(isl)}
                            title={es ? "Renombrar isla" : "Rename island"}
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            className={`${styles.tinyIconBtn} ${styles.tinyDangerBtn}`}
                            disabled={isTimerRunning}
                            onClick={() => {
                              onPlayClick();
                              setEditingId(null);
                              setConfirmDeleteId(isl.id);
                            }}
                            title={es ? "Eliminar isla" : "Delete island"}
                          >
                            <Trash2 size={12} />
                          </button>
                          <button
                            type="button"
                            className={isActive ? styles.enterActiveBtn : styles.enterBtn}
                            disabled={isTimerRunning && !isActive}
                            onClick={() => {
                              onPlayClick();
                              if (isActive) onClose();
                              else onSelectIsland(isl.id);
                            }}
                          >
                            <span>
                              {isActive
                                ? isStartup
                                  ? es
                                    ? "Continuar"
                                    : "Continue"
                                  : es
                                    ? "Volver"
                                    : "Return"
                                : es
                                  ? "Entrar"
                                  : "Open"}
                            </span>
                            <ArrowRight size={12} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <RuleOrnament className={styles.ruleOrnament} />

            {/* Found a new island (up to 5 total) */}
            {canCreateMore ? (
              <form className={styles.createRow} onSubmit={handleCreateSubmit}>
                <div className={styles.createHeader}>
                  <span className={styles.createTitle}>
                    {es ? "Fundar una nueva isla" : "Found a new island"}
                  </span>
                  <span className={styles.slotsLeft}>
                    {es
                      ? `${MAX_ISLANDS - islands.length} ${MAX_ISLANDS - islands.length === 1 ? "espacio libre" : "espacios libres"}`
                      : `${MAX_ISLANDS - islands.length} ${MAX_ISLANDS - islands.length === 1 ? "slot open" : "slots open"}`}
                  </span>
                </div>
                <div className={styles.createControls}>
                  <div className={styles.inkLineRow}>
                    <InkNibMark className={styles.nibIcon} />
                    <input
                      type="text"
                      className={styles.inkInput}
                      value={newIslandName}
                      onChange={(e) => setNewIslandName(e.target.value)}
                      placeholder={
                        es
                          ? "Escribe el nombre de la nueva isla…"
                          : "Write the new island's name…"
                      }
                      maxLength={28}
                      disabled={isTimerRunning}
                    />
                    <button
                      type="button"
                      className={styles.ideaBtn}
                      onClick={() => pickIdea(false)}
                      disabled={isTimerRunning}
                      title={es ? "Sugerir un nombre" : "Suggest a cozy name"}
                    >
                      <Sparkles size={13} />
                    </button>
                  </div>
                  <button
                    type="submit"
                    className={styles.createBtn}
                    disabled={isTimerRunning}
                  >
                    <Plus size={14} />
                    <span>{es ? "Crear" : "Create"}</span>
                  </button>
                </div>
                <div className={styles.seasonRow}>
                  {(["spring", "summer", "autumn", "winter"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={isTimerRunning}
                      className={`${styles.seasonPill} ${newSeason === s ? styles.seasonPillActive : ""}`}
                      onClick={() => {
                        onPlayClick();
                        setNewSeason(s);
                      }}
                    >
                      {getSeasonLabel(s, locale)}
                    </button>
                  ))}
                </div>
              </form>
            ) : (
              <p className={styles.limitNote}>
                {es
                  ? "Tu atlas está completo (5 de 5 islas). Puedes renombrarlas o borrar una para fundar otra nueva."
                  : "Your atlas is full (5 of 5 islands). Rename any island or delete one to found a new meadow."}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
