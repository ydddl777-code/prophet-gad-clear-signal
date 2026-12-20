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
  // Moment-by-moment measurements, or null when the engine could not make
  // them for this song (the website then says so; nothing is filled in).
  timeline: Timeline | null;
};

export type Moment = { start: number; end: number; value: number };

export type Timeline = {
  durationSeconds: number;
  windowSeconds: number;
  windowStarts: number[];
  repetition: number[]; // 0..1, 1 = an almost exact repeat of sound heard elsewhere
  flatness: number[]; // 0..1, 1 = no rise and fall in loudness
  lowEnd: number[]; // 0..1, share of energy between 20 and 60 hertz
  beatTimes: number[];
  moments: { repetition: Moment[]; flatness: Moment[]; lowEnd: Moment[] };
};

const MOMENT_WINDOWS = 2; // a "moment" is two engine windows long (about eight seconds)

// The three stretches where a measurement was strongest, not overlapping.
// Pure arithmetic on the engine's own per-window numbers.
function strongestMoments(values: number[], starts: number[], windowSeconds: number, duration: number): Moment[] {
  const n = values.length;
  const len = Math.min(MOMENT_WINDOWS, n);
  const spans: { i: number; avg: number }[] = [];
  for (let i = 0; i + len <= n; i++) {
    let sum = 0;
    for (let k = i; k < i + len; k++) sum += values[k];
    spans.push({ i, avg: sum / len });
  }
  spans.sort((a, b) => b.avg - a.avg);
  const picked: { i: number; avg: number }[] = [];
  for (const s of spans) {
    if (picked.length === 3) break;
    if (picked.every((p) => Math.abs(p.i - s.i) >= len)) picked.push(s);
  }
  return picked
    .sort((a, b) => a.i - b.i)
    .map((p) => ({
      start: starts[p.i],
      end: Math.min(duration, starts[p.i + len - 1] + windowSeconds),
      value: Math.round(p.avg * 1000) / 1000,
    }));
}

function numberList(v: unknown, min: number, max: number): number[] | null {
  if (!Array.isArray(v)) return null;
  const out: number[] = [];
  for (const x of v) {
    const n = Number(x);
    if (!Number.isFinite(n) || n < min || n > max) return null;
    out.push(n);
  }
  return out;
}

// Accepts the engine's timeline only if every part of it is present and
// sensible. Otherwise returns null: no partial or patched-up timeline.
function readTimeline(t: any): Timeline | null {
  if (!t || typeof t !== "object") return null;
  const duration = Number(t.durationSeconds);
  const windowSeconds = Number(t.windowSeconds);
  if (!(duration > 0) || !(windowSeconds > 0)) return null;
  const starts = numberList(t.windowStarts, 0, duration);
  const repetition = numberList(t.repetition, 0, 1);
  const flatness = numberList(t.flatness, 0, 1);
  const lowEnd = numberList(t.lowEnd, 0, 1);
  const beatTimes = numberList(t.beatTimes ?? [], 0, duration + 1);
  if (!starts || !repetition || !flatness || !lowEnd || !beatTimes) return null;
  const n = starts.length;
  if (n < 2 || repetition.length !== n || flatness.length !== n || lowEnd.length !== n) return null;
  return {
    durationSeconds: duration,
    windowSeconds,
    windowStarts: starts,
    repetition,
    flatness,
    lowEnd,
    beatTimes,
    moments: {
      repetition: strongestMoments(repetition, starts, windowSeconds, duration),
      flatness: strongestMoments(flatness, starts, windowSeconds, duration),
      lowEnd: strongestMoments(lowEnd, starts, windowSeconds, duration),
    },
  };
}

function clamp(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

type EngineResponse = {
  band: string;
  flags: string[];
  cautions: string[];
  notes: string[];
  metrics: Record<string, any>;
  timeline?: unknown;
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
    timeline: readTimeline(e.timeline),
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
