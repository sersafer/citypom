import { NextRequest, NextResponse } from "next/server";

const HF_MODEL = "black-forest-labs/FLUX.1-schnell";
const HF_API   = `https://router.huggingface.co/hf-inference/models/${HF_MODEL}`;
const TIMEOUT_MS = 120_000; // cold-start can take ~60 s on first request

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const prompt: string | undefined = body?.prompt;

  if (!prompt || prompt.trim().length === 0) {
    return NextResponse.json({ error: "No prompt provided" }, { status: 400 });
  }

  if (!process.env.HF_TOKEN) {
    return NextResponse.json(
      { error: "HF_TOKEN is not set. Add it to .env.local and restart the server." },
      { status: 503 }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const imageBytes = await generate(prompt, controller.signal);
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
          ? `Timed out after ${TIMEOUT_MS / 1000} s`
          : err instanceof Error
          ? err.message
          : "Failed to generate image",
      },
      { status: 503 }
    );
  }
}

// ─── HuggingFace FLUX.1-schnell ───────────────────────────────────────────────

async function generate(prompt: string, signal: AbortSignal): Promise<ArrayBuffer> {
  const res = await fetch(HF_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.HF_TOKEN}`,
      "Content-Type": "application/json",
      "x-wait-for-model": "true", // wait for cold-start instead of 503
    },
    body: JSON.stringify({
      inputs: prompt,
      parameters: {
        width: 1024,
        height: 1024,
        num_inference_steps: 4, // FLUX.1-schnell optimal step count
      },
    }),
    signal,
  });

  const contentType = res.headers.get("content-type") ?? "";

  if (res.ok && contentType.startsWith("image/")) {
    return res.arrayBuffer();
  }

  // Model still warming up — wait estimated_time and retry once
  if (res.status === 503) {
    const body = await res.json().catch(() => ({}));
    const waitMs = Math.min((body.estimated_time ?? 20) * 1000, 60_000);
    console.log(`[render-city] Model loading, retrying in ${waitMs / 1000} s…`);
    await new Promise((r) => setTimeout(r, waitMs));
    return generate(prompt, signal);
  }

  const errText = await res.text();
  console.error("[render-city] HF error:", res.status, errText.slice(0, 300));
  throw new Error(`HuggingFace returned ${res.status}`);
}
