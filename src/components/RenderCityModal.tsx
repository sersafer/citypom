"use client";

import { useState, useEffect, useRef } from "react";
import { GridState, Building } from "@/lib/types";
import { buildCityPrompt, getCitySummary } from "@/lib/cityDescription";
import { Download, X, Loader2, RefreshCw, AlertTriangle } from "lucide-react";
import styles from "./RenderCityModal.module.css";

// ─── Tier colors for the flat 2D preview ──────────────────────────────────────

const TIER_COLORS: Record<string, { bg: string; border: string }> = {
  hyper:   { bg: "#fde68a", border: "#f59e0b" },
  deep:    { bg: "#bfdbfe", border: "#3b82f6" },
  standard:{ bg: "#fed7aa", border: "#f97316" },
  micro:   { bg: "#bbf7d0", border: "#22c55e" },
  penalty: { bg: "#fecaca", border: "#ef4444" },
};

function getTileStyle(building: Building | null): React.CSSProperties {
  if (!building) return { background: "rgba(0,0,0,0.04)" };
  const colors = TIER_COLORS[building.tier ?? "penalty"] ?? TIER_COLORS.penalty;
  return { background: colors.bg, border: `1.5px solid ${colors.border}` };
}

// ─── Flat 2D city map ─────────────────────────────────────────────────────────

function CityMap({ grid }: { grid: GridState }) {
  const { size, cells } = grid;
  return (
    <div
      className={styles.cityMap}
      style={{ "--map-size": size } as React.CSSProperties}
    >
      {Array.from({ length: size }, (_, row) =>
        Array.from({ length: size }, (_, col) => {
          const building = cells[`${row},${col}`] ?? null;
          return (
            <div
              key={`${row}-${col}`}
              className={styles.mapCell}
              style={getTileStyle(building)}
              title={building?.buildingName ?? "Empty"}
            >
              {building && (
                <span className={styles.mapEmoji} role="img" aria-label={building.buildingName}>
                  {building.emoji}
                </span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

// ─── Legend ───────────────────────────────────────────────────────────────────

function Legend() {
  const items = [
    { tier: "hyper",    label: "Hyper-Focus" },
    { tier: "deep",     label: "Deep Work" },
    { tier: "standard", label: "Standard" },
    { tier: "micro",    label: "Micro" },
    { tier: "penalty",  label: "Penalty" },
  ];
  return (
    <div className={styles.legend}>
      {items.map(({ tier, label }) => (
        <span key={tier} className={styles.legendItem}>
          <span
            className={styles.legendDot}
            style={{
              background: TIER_COLORS[tier].bg,
              border: `1.5px solid ${TIER_COLORS[tier].border}`,
            }}
          />
          {label}
        </span>
      ))}
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────

interface Props {
  grid: GridState;
  onClose: () => void;
}

type RenderState =
  | { status: "loading" }
  | { status: "done"; objectUrl: string }
  | { status: "error"; message: string };

export function RenderCityModal({ grid, onClose }: Props) {
  const prompt = buildCityPrompt(grid);
  const summary = getCitySummary(grid);

  const [renderState, setRenderState] = useState<RenderState>({ status: "loading" });
  const [provider, setProvider] = useState<string>("AI Render");
  const objectUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  async function generate() {
    // Revoke previous object URL to free memory
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setRenderState({ status: "loading" });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/render-city", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      });

      if (!res.ok) {
        // Try to parse a JSON error body, otherwise use status text
        const errBody = await res.json().catch(() => ({ error: res.statusText }));
        setRenderState({ status: "error", message: errBody.error ?? "Unknown error" });
        return;
      }

      const blob = await res.blob();
      const prov = res.headers.get("X-Provider") ?? "AI Render";
      setProvider(prov);
      const objectUrl = URL.createObjectURL(blob);
      objectUrlRef.current = objectUrl;
      setRenderState({ status: "done", objectUrl });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return; // user closed modal
      setRenderState({
        status: "error",
        message: err instanceof Error ? err.message : "Failed to generate image",
      });
    }
  }

  // Start generation on mount; clean up on unmount
  useEffect(() => {
    generate();
    return () => {
      abortRef.current?.abort();
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDownload() {
    if (renderState.status !== "done") return;
    const a = document.createElement("a");
    a.href = renderState.objectUrl;
    a.download = "citypom-render.png";
    a.click();
  }

  function handleRegenerate() {
    abortRef.current?.abort();
    generate();
  }

  return (
    <div className={styles.backdrop} onClick={onClose} role="dialog" aria-modal aria-label="City render">
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Your City, Rendered</h2>
            <p className={styles.subtitle}>{summary}</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className={styles.body}>

          {/* Left — city plan */}
          <div className={styles.panel}>
            <div className={styles.panelTitle}>City plan</div>
            <div className={styles.mapWrap}>
              <CityMap grid={grid} />
            </div>
            <Legend />
            <details className={styles.promptDetails}>
              <summary className={styles.promptSummary}>View AI prompt ↓</summary>
              <p className={styles.promptText}>{prompt}</p>
            </details>
          </div>

          {/* Right — AI render */}
          <div className={styles.panel}>
            <div className={styles.panelTitle}>AI Render · {provider}</div>
            <div className={styles.renderWrap}>

              {renderState.status === "loading" && (
                <div className={styles.loadingState}>
                  <Loader2 size={36} className={styles.spinner} />
                  <p className={styles.loadingMsg}>Painting your city…</p>
                  <p className={styles.loadingNote}>Usually 10–30 s via HuggingFace FLUX.1</p>
                </div>
              )}

              {renderState.status === "error" && (
                <div className={styles.errorState}>
                  <AlertTriangle size={28} className={styles.errorIcon} />
                  <p className={styles.errorMsg}>Rendering failed</p>
                  <p className={styles.errorNote}>{renderState.message}</p>
                  <button className={styles.retryBtn} onClick={handleRegenerate}>
                    <RefreshCw size={13} /> Try again
                  </button>
                </div>
              )}

              {renderState.status === "done" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={renderState.objectUrl}
                  alt="AI-generated photorealistic city"
                  className={styles.aiImage}
                />
              )}
            </div>

            {/* Actions */}
            <div className={styles.actions}>
              <button
                className={styles.regenBtn}
                onClick={handleRegenerate}
                disabled={renderState.status === "loading"}
              >
                <RefreshCw size={13} />
                Regenerate
              </button>
              {renderState.status === "done" && (
                <button className={styles.downloadBtn} onClick={handleDownload}>
                  <Download size={13} />
                  Download
                </button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
