// server/lib/clearSignalEngine.ts
// Real analysis: forwards the uploaded audio to the Clear Signal acoustic
// engine (running as a service on the same VPS) and maps its measured
// output into a plain result. No filename lists, no random numbers, no
// artist names: only what was measured in the sound.

// The engine address and the shared secret come from the environment only.
// No secret value is ever written in this repository.
function engineUrl(): string {
  return (process.env.CLEARSIGNAL_ENGINE_URL || "http://127.0.0.1:8080").replace(/\/+$/, "");
}

function engineHeaders(): Record<string, string> {
  const secret = process.env.CLEARSIGNAL_SECRET;
  return secret ? { "X-CS-Secret": secret } : {};
}

const BANDS = ["CLEAR", "WORTH ATTENTION", "SEVERAL FLAGS"] as const;
const ANALYZE_TIMEOUT_MS = 240_000;
const HEALTH_TIMEOUT_MS = 2_000;

export type Measure = { label: string; score: number; detail: string };

export type ClearSignalResult = {
  band: "CLEAR" | "WORTH ATTENTION" | "SEVERAL FLAGS";
  signalScore: number; // 0-100, higher = clearer
  songName: string;
  measures: Measure[];
  flags: string[];
  cautions: string[];
  notes: string[];
  tempoBpm: number;
  key: string;
  mode: string;
};

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

type EngineResponse = {
  band: string;
  flags: string[];
  cautions: string[];
  notes: string[];
  metrics: Record<string, any>;
};

export async function analyzeWithEngine(
  buffer: Buffer,
  filename: string,
): Promise<ClearSignalResult> {
  const form = new FormData();
  form.append("audio", new Blob([buffer]), filename || "song");

  const res = await fetch(`${engineUrl()}/analyze`, {
    method: "POST",
    headers: engineHeaders(),
    body: form as any,
    signal: AbortSignal.timeout(ANALYZE_TIMEOUT_MS),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`engine responded ${res.status}: ${body.slice(0, 300)}`);
  }

  const e = (await res.json()) as EngineResponse;
  // The band is the engine's own finding. If it is missing or unrecognised we
  // fail rather than guess one.
  if (!BANDS.includes(e?.band as any)) {
    throw new Error("engine returned no recognised band");
  }
  const m = e.metrics || {};

  const repetitionScore = clamp(100 - (Number(m.monotony) || 0) * 100);
  const dynamicsScore = clamp((Number(m.dynamic_std_db) || 0) * 14);
  const lowEndScore = clamp(
    100 - Math.min(1, (Number(m.subbass_ratio) || 0) / 0.4) * 100,
  );

  const known = (v: unknown): v is number | string =>
    v !== undefined && v !== null && v !== "";
  const stretch = known(m.longest_unbroken_stretch_s)
    ? ` The longest stretch with almost no change lasted ${Math.round(Number(m.longest_unbroken_stretch_s))} seconds.`
    : "";
  const spread = known(m.dynamic_std_db)
    ? ` The measured spread is ${Number(m.dynamic_std_db).toFixed(1)} decibels.`
    : "";
  const tempo = Math.round(Number(m.tempo_bpm) || 0);
  const keyText = [m.key, m.mode].filter(known).join(" ");

  const measures: Measure[] = [
    {
      label: "Repetition",
      score: repetitionScore,
      detail: `How much the sound changes over time. A higher score means more variety.${stretch}`,
    },
    {
      label: "Dynamic variation",
      score: dynamicsScore,
      detail: `The natural rise and fall in loudness. A higher score means more rise and fall.${spread}`,
    },
    {
      label: "Low-end (deep bass)",
      score: lowEndScore,
      detail: `How much of the sound's energy sits in the deepest bass, under 60 hertz: ${Math.round((Number(m.subbass_ratio) || 0) * 100)} percent. A higher score means a more even balance.`,
    },
    {
      label: "Tempo",
      score: -1, // informational, not scored
      detail: tempo
        ? `About ${tempo} beats per minute. This is reported as a fact. It is not scored.`
        : "The tempo could not be measured for this song.",
    },
    {
      label: "Key and mode",
      score: -1, // informational, not scored
      detail: keyText
        ? `${keyText}. This is reported as a fact. It is not scored.`
        : "The key could not be measured for this song.",
    },
  ];

  const signalScore = clamp(
    repetitionScore * 0.5 + dynamicsScore * 0.3 + lowEndScore * 0.2,
  );

  const band = e.band as ClearSignalResult["band"];

  return {
    band,
    signalScore,
    songName: filename,
    measures,
    flags: Array.isArray(e.flags) ? e.flags : [],
    cautions: Array.isArray(e.cautions) ? e.cautions : [],
    notes: Array.isArray(e.notes) ? e.notes : [],
    tempoBpm: Number(m.tempo_bpm) || 0,
    key: m.key || "",
    mode: m.mode || "",
  };
}

// Quick reachability check used by GET /api/health.
export async function checkEngineHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${engineUrl()}/health`, {
      headers: engineHeaders(),
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
    });
    if (!res.ok) return false;
    const body = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return body?.ok === true;
  } catch {
    return false;
  }
}
