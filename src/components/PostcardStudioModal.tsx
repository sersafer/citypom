"use client";

import { useState, useEffect, useRef } from "react";
import {
  CaptureAnglePreset,
  CityMetrics,
  CustomCameraSpec,
  GridSize,
  Locale,
  TimeOfDay,
} from "@/lib/types";
import { formatDuration } from "@/lib/timerLogic";
import { getHarmonyTierInfo, localizeDistrictTitle, UI_STRINGS } from "@/lib/i18n";
import { LIGHTING_MOODS } from "@/scene/palette";
import { X, Download, RefreshCw, Loader2 } from "lucide-react";
import styles from "./PostcardStudioModal.module.css";

interface Props {
  snapshotDataUrl: string | null;
  initialCustomAngles: CustomCameraSpec;
  cityName: string;
  locale: Locale;
  gridSize: GridSize;
  metrics: CityMetrics;
  timeOfDay: TimeOfDay;
  totalFocusMs: number;
  onCaptureAngle: (preset: CaptureAnglePreset, custom?: CustomCameraSpec) => void;
  onClose: () => void;
}

type FrameStyle = "plate" | "postcard" | "bleed";

export function PostcardStudioModal({
  snapshotDataUrl,
  initialCustomAngles,
  cityName,
  locale,
  gridSize,
  metrics,
  timeOfDay,
  totalFocusMs,
  onCaptureAngle,
  onClose,
}: Props) {
  const [frameStyle, setFrameStyle] = useState<FrameStyle>("plate");
  const [anglePreset, setAnglePreset] = useState<CaptureAnglePreset>("current");
  const [customAngles, setCustomAngles] = useState<CustomCameraSpec>(initialCustomAngles);
  const [composedUrl, setComposedUrl] = useState<string | null>(null);
  const rafThrottleRef = useRef<number | null>(null);
  const t = UI_STRINGS[locale];
  const es = locale === "es";

  useEffect(() => {
    return () => {
      if (rafThrottleRef.current !== null) cancelAnimationFrame(rafThrottleRef.current);
    };
  }, []);

  function selectPreset(next: CaptureAnglePreset) {
    setAnglePreset(next);
    if (next === "free") {
      onCaptureAngle("free", customAngles);
    } else {
      onCaptureAngle(next);
    }
  }

  function updateFreeAngle(patch: Partial<CustomCameraSpec>) {
    const next = { ...customAngles, ...patch };
    setCustomAngles(next);
    if (anglePreset !== "free") setAnglePreset("free");
    if (rafThrottleRef.current !== null) cancelAnimationFrame(rafThrottleRef.current);
    rafThrottleRef.current = requestAnimationFrame(() => {
      onCaptureAngle("free", next);
      rafThrottleRef.current = null;
    });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!snapshotDataUrl) return;
    let cancelled = false;

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const W = 1600;
      const H = 1120;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const mood = LIGHTING_MOODS[timeOfDay];

      const drawSceneRect = (fx: number, fy: number, fw: number, fh: number) => {
        const grad = ctx.createLinearGradient(0, fy, 0, fy + fh);
        grad.addColorStop(0, mood.skyTop);
        grad.addColorStop(1, mood.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(fx, fy, fw, fh);

        const imgAsp = img.width / img.height;
        const frmAsp = fw / fh;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgAsp > frmAsp) {
          sw = img.height * frmAsp;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / frmAsp;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, fx, fy, fw, fh);
      };

      const dateStr = new Date().toLocaleDateString(locale === "es" ? "es-ES" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const localizedTitle = localizeDistrictTitle(metrics.districtTitle, locale);
      const harmonyLabel = getHarmonyTierInfo(metrics.harmonyTier, locale).label;

      if (frameStyle === "bleed") {
        // Pure borderless 3D diorama wallpaper
        drawSceneRect(0, 0, W, H);
      } else if (frameStyle === "plate") {
        // Architectural Drafting Monograph Plate
        const isNight = timeOfDay === "night";
        const bg = isNight ? "#121722" : "#f4f0e6";
        const ink = isNight ? "#f0eadc" : "#1b1815";
        const soft = isNight ? "#98a4bc" : "#5e554b";
        const line = isNight ? "rgba(240,234,220,0.28)" : "rgba(27,24,21,0.26)";
        const signal = isNight ? "#e37948" : "#cf4a22";

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Outer technical border
        const m = 34;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(m, m, W - m * 2, H - m * 2);

        // Artwork viewport
        const fx = m + 22;
        const fy = m + 22;
        const fw = W - (m + 22) * 2;
        const fh = H - (m + 22) * 2 - 118;
        drawSceneRect(fx, fy, fw, fh);

        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(fx, fy, fw, fh);

        // Corner registration crosshairs
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        for (const [cx, cy] of [
          [fx, fy],
          [fx + fw, fy],
          [fx, fy + fh],
          [fx + fw, fy + fh],
        ]) {
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy);
          ctx.lineTo(cx + 8, cy);
          ctx.moveTo(cx, cy - 8);
          ctx.lineTo(cx, cy + 8);
          ctx.stroke();
        }

        // Architectural Title Block strip below artwork
        const ty = fy + fh + 20;
        const th = 96;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(fx, ty, fw, th);

        // Column dividers (generous middle column so Spanish/English district + harmony tiers never overlap)
        const c1 = fx + 430;
        const c2 = fx + 1095;
        ctx.beginPath();
        ctx.moveTo(c1, ty);
        ctx.lineTo(c1, ty + th);
        ctx.moveTo(c2, ty);
        ctx.lineTo(c2, ty + th);
        ctx.strokeStyle = line;
        ctx.stroke();

        // Col 1: Island Title
        ctx.fillStyle = signal;
        ctx.font = '700 13px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(t.plateSurvey(gridSize), fx + 22, ty + 30, c1 - fx - 44);
        ctx.fillStyle = ink;
        ctx.font = '600 36px Georgia, "Times New Roman", serif';
        ctx.fillText(cityName, fx + 22, ty + 74, c1 - fx - 44);

        // Col 2: District Telemetry
        ctx.fillStyle = soft;
        ctx.font = '700 13px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(t.plateClass, c1 + 22, ty + 30);
        ctx.fillStyle = ink;
        ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(
          t.plateStats(localizedTitle, metrics.population, harmonyLabel),
          c1 + 22,
          ty + 68,
          c2 - c1 - 44
        );

        // Col 3: Focus Log & Date
        ctx.fillStyle = soft;
        ctx.font = '700 13px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(t.plateFocus, c2 + 22, ty + 30);
        ctx.fillStyle = ink;
        ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
        const logStr =
          totalFocusMs > 0
            ? `${formatDuration(totalFocusMs).toUpperCase()}  ·  ${dateStr.toUpperCase()}`
            : dateStr.toUpperCase();
        ctx.fillText(logStr, c2 + 22, ty + 68, fx + fw - c2 - 44);
      } else {
        // Minimal Ivory Postcard
        ctx.fillStyle = "#f7f3ea";
        ctx.fillRect(0, 0, W, H);
        const pad = 54;
        const fh = H - pad - 150;
        drawSceneRect(pad, pad, W - pad * 2, fh);

        ctx.strokeStyle = "rgba(27,24,21,0.18)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(pad, pad, W - pad * 2, fh);

        const base = pad + fh + 58;
        const leftMaxW = W - pad * 2 - 440;
        const rightMaxW = 420;
        ctx.textAlign = "left";
        ctx.fillStyle = "#1b1815";
        ctx.font = '600 40px Georgia, "Times New Roman", serif';
        ctx.fillText(cityName, pad, base, leftMaxW);

        ctx.fillStyle = "#5e554b";
        ctx.font = '500 18px system-ui, sans-serif';
        ctx.fillText(
          t.postcardStats(
            localizedTitle,
            metrics.buildingCount,
            metrics.population,
            harmonyLabel
          ),
          pad,
          base + 34,
          leftMaxW
        );

        ctx.textAlign = "right";
        ctx.fillStyle = "#cf4a22";
        ctx.font = '700 14px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(t.postcardEdition, W - pad, base - 4, rightMaxW);
        ctx.fillStyle = "#6a6056";
        ctx.font = '500 16px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(
          totalFocusMs > 0 ? `${t.postcardFocused(formatDuration(totalFocusMs))} · ${dateStr}` : dateStr,
          W - pad,
          base + 28,
          rightMaxW
        );
      }

      setComposedUrl(canvas.toDataURL("image/png"));
    };
    img.src = snapshotDataUrl;

    return () => {
      cancelled = true;
    };
  }, [snapshotDataUrl, frameStyle, cityName, locale, gridSize, metrics, timeOfDay, totalFocusMs, t]);

  function handleDownload() {
    if (!composedUrl) return;
    const slug =
      cityName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "citypom";
    const a = document.createElement("a");
    a.href = composedUrl;
    a.download = `${slug}-${frameStyle}.png`;
    a.click();
  }

  return (
    <div
      className={styles.backdrop}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.printStudioCode}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.code}>{t.printStudioCode}</span>
            <h2 className={styles.title}>{cityName}</h2>
          </div>

          <div
            className={styles.frameSwitch}
            role="group"
            aria-label={es ? "Estilo de marco" : "Frame style"}
          >
            {(
              [
                { id: "plate", label: t.framePlate },
                { id: "postcard", label: t.framePostcard },
                { id: "bleed", label: t.frameBleed },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                className={`${styles.frameBtn} ${frameStyle === opt.id ? styles.frameActive : ""}`}
                onClick={() => setFrameStyle(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            className={styles.closeBtn}
            onClick={onClose}
            aria-label={es ? "Cerrar taller" : "Close"}
          >
            <X size={15} />
          </button>
        </div>

        {/* Camera Angle Presets + Free Orientation Controls */}
        <div className={styles.cameraBar}>
          <span className={styles.cameraTag}>{es ? "Encuadre" : "Framing"}</span>
          <div className={styles.angleBtns} role="group" aria-label={es ? "Posiciones de cámara" : "Camera angles"}>
            {(
              [
                { id: "current", label: es ? "Actual" : "Current" },
                { id: "classic", label: es ? "Clásico" : "Classic" },
                { id: "topdown", label: es ? "Desde arriba" : "Bird's-eye" },
                { id: "skyline", label: es ? "Horizonte" : "Skyline" },
                { id: "reverse", label: es ? "Cara norte" : "North side" },
                { id: "free", label: es ? "A tu aire" : "Freehand" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`${styles.angleBtn} ${anglePreset === opt.id ? styles.angleActive : ""}`}
                onClick={() => selectPreset(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {anglePreset === "free" && (
          <div className={styles.freeControls}>
            <label className={styles.sliderControl}>
              <span>{es ? "Giro" : "Orbit"} · {customAngles.azimuthDeg}°</span>
              <input
                type="range"
                min={0}
                max={359}
                step={1}
                value={customAngles.azimuthDeg}
                onChange={(e) => updateFreeAngle({ azimuthDeg: Number(e.target.value) })}
              />
            </label>
            <label className={styles.sliderControl}>
              <span>{es ? "Altura" : "Tilt"} · {customAngles.elevationDeg}°</span>
              <input
                type="range"
                min={12}
                max={84}
                step={1}
                value={customAngles.elevationDeg}
                onChange={(e) => updateFreeAngle({ elevationDeg: Number(e.target.value) })}
              />
            </label>
            <label className={styles.sliderControl}>
              <span>Zoom · {customAngles.zoom.toFixed(2)}×</span>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.02}
                value={customAngles.zoom}
                onChange={(e) => updateFreeAngle({ zoom: Number(e.target.value) })}
              />
            </label>
          </div>
        )}

        <div className={styles.previewWrap}>
          {composedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={composedUrl}
              alt={`${t.printStudioCode}: ${cityName}`}
              className={styles.previewImg}
            />
          ) : (
            <div className={styles.loading}>
              <Loader2 size={20} className={styles.spin} />
              <span>{t.composingPlate}</span>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <span className={styles.hint}>{t.printHint}</span>
          <div className={styles.actions}>
            <button
              className={styles.btnSecondary}
              onClick={() =>
                onCaptureAngle(
                  anglePreset,
                  anglePreset === "free" ? customAngles : undefined
                )
              }
            >
              <RefreshCw size={13} />
              <span>{t.recapture}</span>
            </button>
            <button
              className={styles.btnPrimary}
              disabled={!composedUrl}
              onClick={handleDownload}
            >
              <Download size={13} />
              <span>{t.downloadPng}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
