"use client";

import { useState, useEffect, useRef } from "react";
import { CityMetrics, GridState, TimeOfDay } from "@/lib/types";
import { RenderArtStyle } from "@/lib/cityDescription";
import { formatDuration } from "@/lib/timerLogic";
import { LIGHTING_MOODS } from "@/scene/palette";
import {
  X,
  Download,
  RefreshCw,
  Sparkles,
  Camera,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import styles from "./PostcardStudioModal.module.css";

interface Props {
  snapshotDataUrl: string | null;
  cityName: string;
  metrics: CityMetrics;
  grid: GridState;
  timeOfDay: TimeOfDay;
  totalFocusMs: number;
  onRecapture: () => void;
  onClose: () => void;
}

type Tab = "postcard" | "ai";

type AiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; objectUrl: string }
  | { status: "error"; message: string };

const ART_STYLES: Array<{ id: RenderArtStyle; label: string; desc: string }> = [
  { id: "diorama", label: "Clay Diorama", desc: "Townscaper matte miniature" },
  { id: "watercolor", label: "Watercolor", desc: "Ink & wash storybook art" },
  { id: "architectural", label: "Scale Model", desc: "Basswood & limestone" },
  { id: "aerial", label: "Aerial Photo", desc: "Mediterranean hillside" },
];

export function PostcardStudioModal({
  snapshotDataUrl,
  cityName,
  metrics,
  grid,
  timeOfDay,
  totalFocusMs,
  onRecapture,
  onClose,
}: Props) {
  const [tab, setTab] = useState<Tab>("postcard");
  const [composedUrl, setComposedUrl] = useState<string | null>(null);
  const [artStyle, setArtStyle] = useState<RenderArtStyle>("diorama");
  const [aiState, setAiState] = useState<AiState>({ status: "idle" });

  const aiUrlRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (aiUrlRef.current) URL.revokeObjectURL(aiUrlRef.current);
    };
  }, []);

  // Compose collectible framed 3D postcard on an offscreen canvas!
  useEffect(() => {
    if (!snapshotDataUrl) return;
    let cancelled = false;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const W = 1400;
      const H = 980;
      const pad = 48;
      const footerH = 148;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Warm cotton postcard backing
      ctx.fillStyle = "#faf5ec";
      ctx.fillRect(0, 0, W, H);

      // Hairline border
      ctx.strokeStyle = "rgba(94, 77, 58, 0.16)";
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      // 2. Sky gradient inside artwork frame
      const frameX = pad;
      const frameY = pad;
      const frameW = W - pad * 2;
      const frameH = H - pad - footerH;

      const mood = LIGHTING_MOODS[timeOfDay];
      const grad = ctx.createLinearGradient(0, frameY, 0, frameY + frameH);
      grad.addColorStop(0, mood.skyTop);
      grad.addColorStop(1, mood.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(frameX, frameY, frameW, frameH);

      // Draw 3D island snapshot cover-fitted cleanly
      const imgAspect = img.width / img.height;
      const frameAspect = frameW / frameH;
      let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (imgAspect > frameAspect) {
        sw = img.height * frameAspect;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / frameAspect;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, frameX, frameY, frameW, frameH);

      // Frame inner stroke
      ctx.strokeStyle = "rgba(44, 38, 32, 0.14)";
      ctx.lineWidth = 2;
      ctx.strokeRect(frameX, frameY, frameW, frameH);

      // 3. Editorial Footer Typography
      const textY = frameY + frameH + 54;
      ctx.fillStyle = "#2c2620";
      ctx.font = '600 38px Georgia, "Times New Roman", serif';
      ctx.fillText(cityName, frameX, textY);

      ctx.fillStyle = "#665c52";
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      const subline = `${metrics.districtTitle}  ·  ${metrics.buildingCount} Structures  ·  Pop. ${metrics.population}  ·  Harmony ${metrics.harmony}`;
      ctx.fillText(subline, frameX, textY + 34);

      // Right-aligned stamp mark & date
      const dateStr = new Date().toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const rightText =
        totalFocusMs > 0
          ? `${formatDuration(totalFocusMs)} Focused  ·  ${dateStr}`
          : dateStr;
      ctx.textAlign = "right";
      ctx.fillStyle = "#b85c3e";
      ctx.font = '700 14px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText("CITYPOM ARCHITECTURAL POSTCARD", W - frameX, textY - 6);
      ctx.fillStyle = "#7a6f63";
      ctx.font = '500 16px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(rightText, W - frameX, textY + 24);

      setComposedUrl(canvas.toDataURL("image/png"));
    };
    img.src = snapshotDataUrl;

    return () => {
      cancelled = true;
    };
  }, [snapshotDataUrl, cityName, metrics, timeOfDay, totalFocusMs]);

  async function generateAiRender() {
    abortRef.current?.abort();
    if (aiUrlRef.current) {
      URL.revokeObjectURL(aiUrlRef.current);
      aiUrlRef.current = null;
    }

    setAiState({ status: "loading" });
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const payload = {
        grid: {
          size: grid.size,
          buildings: Object.values(grid.cells).map((b) => ({
            row: b.position.row,
            col: b.position.col,
            type: b.type,
          })),
        },
        style: artStyle,
        timeOfDay,
      };

      const res = await fetch("/api/render-city", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({ error: res.statusText }));
        setAiState({ status: "error", message: errBody.error ?? "Render failed" });
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      aiUrlRef.current = url;
      setAiState({ status: "done", objectUrl: url });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") return;
      setAiState({
        status: "error",
        message: err instanceof Error ? err.message : "Failed to render",
      });
    }
  }

  function downloadDataUrl(url: string, filename: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  }

  const slug = cityName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "citypom";

  return (
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Postcard Studio"
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.header}>
          <div>
            <h2 className={styles.title}>Postcard Studio</h2>
            <p className={styles.subtitle}>
              {cityName} · {metrics.districtTitle}
            </p>
          </div>

          <div className={styles.tabs}>
            <button
              className={`${styles.tabBtn} ${tab === "postcard" ? styles.tabActive : ""}`}
              onClick={() => setTab("postcard")}
            >
              <Camera size={14} />
              <span>Instant 3D Postcard</span>
            </button>
            <button
              className={`${styles.tabBtn} ${tab === "ai" ? styles.tabActive : ""}`}
              onClick={() => setTab("ai")}
            >
              <Sparkles size={14} />
              <span>AI Illustration</span>
            </button>
          </div>

          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        {tab === "postcard" ? (
          <div className={styles.body}>
            <div className={styles.previewFrame}>
              {composedUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={composedUrl}
                  alt={`Postcard of ${cityName}`}
                  className={styles.previewImg}
                />
              ) : (
                <div className={styles.placeholder}>
                  <Loader2 size={24} className={styles.spin} />
                  <span>Developing postcard…</span>
                </div>
              )}
            </div>

            <div className={styles.footer}>
              <span className={styles.hint}>
                Tip: Orbit the 3D island to your favorite angle, then tap Recapture.
              </span>
              <div className={styles.actions}>
                <button className={styles.btnSecondary} onClick={onRecapture}>
                  <RefreshCw size={14} />
                  <span>Recapture</span>
                </button>
                <button
                  className={styles.btnPrimary}
                  disabled={!composedUrl}
                  onClick={() =>
                    composedUrl && downloadDataUrl(composedUrl, `${slug}-postcard.png`)
                  }
                >
                  <Download size={14} />
                  <span>Download PNG</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.body}>
            <div className={styles.styleRow}>
              {ART_STYLES.map((s) => (
                <button
                  key={s.id}
                  className={`${styles.styleCard} ${artStyle === s.id ? styles.styleActive : ""}`}
                  onClick={() => setArtStyle(s.id)}
                >
                  <span className={styles.styleName}>{s.label}</span>
                  <span className={styles.styleDesc}>{s.desc}</span>
                </button>
              ))}
            </div>

            <div className={styles.previewFrame}>
              {aiState.status === "idle" && (
                <div className={styles.placeholder}>
                  <Sparkles size={26} />
                  <span>Choose an artistic style and render an illustrated interpretation of your island.</span>
                  <button className={styles.btnPrimary} onClick={generateAiRender}>
                    Generate Illustration
                  </button>
                </div>
              )}
              {aiState.status === "loading" && (
                <div className={styles.placeholder}>
                  <Loader2 size={28} className={styles.spin} />
                  <span>Illustrating {cityName} via FLUX…</span>
                </div>
              )}
              {aiState.status === "error" && (
                <div className={styles.placeholder}>
                  <AlertTriangle size={26} />
                  <span className={styles.errorText}>{aiState.message}</span>
                  <button className={styles.btnSecondary} onClick={generateAiRender}>
                    <RefreshCw size={14} /> Try again
                  </button>
                </div>
              )}
              {aiState.status === "done" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={aiState.objectUrl}
                  alt={`AI illustration of ${cityName}`}
                  className={styles.previewImg}
                />
              )}
            </div>

            <div className={styles.footer}>
              <span className={styles.hint}>
                Prompts are composed securely server-side from your island layout.
              </span>
              <div className={styles.actions}>
                {aiState.status === "done" && (
                  <>
                    <button className={styles.btnSecondary} onClick={generateAiRender}>
                      <RefreshCw size={14} />
                      <span>Regenerate</span>
                    </button>
                    <button
                      className={styles.btnPrimary}
                      onClick={() =>
                        downloadDataUrl(aiState.objectUrl, `${slug}-ai-render.jpg`)
                      }
                    >
                      <Download size={14} />
                      <span>Download</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
