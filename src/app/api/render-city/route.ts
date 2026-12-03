import { NextRequest, NextResponse } from "next/server";
import {
  buildServerCityPrompt,
  RenderArtStyle,
  sanitizeGridPayload,
} from "@/lib/cityDescription";
import { TimeOfDay } from "@/lib/types";

// Vercel serverless function max duration (seconds)
export const maxDuration = 60;

const HF_MODEL = "black-forest-labs/FLUX.1-schnell";
const HF_API = `https://router.huggingface.co/hf-inference/models/${HF_MODEL}`;
const TIMEOUT_MS = 55_000;

const VALID_STYLES: ReadonlySet<RenderArtStyle> = new Set([
  "diorama",
  "watercolor",
  "architectural",
  "aerial",
]);

const VALID_TOD: ReadonlySet<TimeOfDay> = new Set(["morning", "golden", "night"]);

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sanitized = sanitizeGridPayload(body?.grid);

  if (!sanitized) {
    return NextResponse.json(
      { error: "Invalid island grid payload." },
      { status: 400 }
    );
  }

  const style: RenderArtStyle = VALID_STYLES.has(body?.style)
    ? body.style
    : "diorama";
  const timeOfDay: TimeOfDay = VALID_TOD.has(body?.timeOfDay)
    ? body.timeOfDay
    : "golden";

  if (!process.env.HF_TOKEN) {
    return NextResponse.json(
      {
        error:
          "AI rendering is not configured yet (missing HF_TOKEN environment variable). You can still export instant 3D postcards anytime!",
      },
      { status: 503 }
    );
  }

  // Prompt is always constructed server-side from validated building types
  const prompt = buildServerCityPrompt(sanitized, style, timeOfDay);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const imageBytes = await generateWithHuggingFace(prompt, controller.signal);
    clearTimeout(timeout);

    return new NextResponse(imageBytes, {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "no-store",
        "X-Provider": "HuggingFace FLUX.1-schnell",
      },
    });
  } catch (err: unknown) {
    clearTimeout(timeout);
    const isAbort = err instanceof Error && err.name === "AbortError";
    console.error("[render-city]", err);
    return NextResponse.json(
      {
        error: isAbort
          ? "AI renderer timed out — try again or download the instant 3D postcard."
          : err instanceof Error
          ? err.message
          : "Failed to generate AI render",
      },
      { status: 503 }
    );
  }
}

async function generateWithHuggingFace(
  prompt: string,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const res = await fetch(HF_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.HF_TOKEN}`,
      "Content-Type": "application/json",
      "x-wait-for-model": "true",
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        width: 1024,
        height: 768,
        num_inference_steps: 4,
      },
    }),
    signal,
  });

  const contentType = res.headers.get("content-type") ?? "";
  if (res.ok && contentType.startsWith("image/")) {
    return res.arrayBuffer();
  }

  if (res.status === 503) {
    const errBody = await res.json().catch(() => ({}));
    const waitMs = Math.min((errBody.estimated_time ?? 12) * 1000, 20_000);
    await new Promise((r) => setTimeout(r, waitMs));
    return generateWithHuggingFace(prompt, signal);
  }

  const errText = await res.text();
  console.error("[render-city] HF error:", res.status, errText.slice(0, 250));
  throw new Error(`HuggingFace returned ${res.status}`);
}
