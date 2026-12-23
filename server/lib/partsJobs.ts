// "Split into parts": sends one song to fal.ai, gets back the voice and the
// instruments as separate tracks, then writes down the words from the voice
// track and runs the word check on them.
//
// The work takes a minute or two, longer than a web request should wait, so
// it runs as a job: the browser starts it, then asks how it is going.
// Jobs live only in memory and are forgotten after two hours.

import { randomUUID } from "crypto";
import { falRun, falUpload } from "./fal";
import { checkWords, type WordCheckResult, type WordLine } from "../../shared/wordCheck";

export type PartName = "vocals" | "drums" | "bass" | "other";
export type JobStage = "sending" | "splitting" | "listening" | "done" | "failed";

export type PartsJob = {
  id: string;
  stage: JobStage;
  startedAt: number;
  finishedAt?: number;
  error?: string;
  parts?: Partial<Record<PartName, string>>; // addresses of the part files on fal
  lyrics?: { text: string; language: string | null; lines: WordLine[] };
  words?: WordCheckResult;
  seconds?: number; // song length, when the browser knew it
  estimatedCostUsd?: number;
};

const JOBS = new Map<string, PartsJob>();
const KEEP_JOB_MS = 2 * 60 * 60 * 1000;

// fal keeps the uploaded song one hour and the parts one day, then deletes them.
const KEEP_UPLOAD_S = 60 * 60;
const KEEP_PARTS_S = 24 * 60 * 60;

// fal's list prices (Dec 2026). Demucs is billed per second of audio.
// Whisper is billed by the GPU time it takes; this is a rough allowance.
const DEMUCS_USD_PER_AUDIO_SECOND = 0.0007;
const WHISPER_USD_ALLOWANCE = 0.02;

function forgetOldJobs() {
  const now = Date.now();
  JOBS.forEach((job, id) => {
    if (now - job.startedAt > KEEP_JOB_MS) JOBS.delete(id);
  });
}

export function getJob(id: string): PartsJob | undefined {
  forgetOldJobs();
  return JOBS.get(id);
}

export function runningJobs(): number {
  let n = 0;
  JOBS.forEach((j) => {
    if (j.stage !== "done" && j.stage !== "failed") n++;
  });
  return n;
}

type FalFile = { url: string } | null | undefined;
type DemucsOut = Partial<Record<PartName, FalFile>>;
type WhisperChunk = { text?: string; timestamp?: (number | null)[]; start?: number; end?: number };
type WhisperOut = { text?: string; chunks?: WhisperChunk[]; inferred_languages?: string[]; languages?: string[] };

function toLines(out: WhisperOut): WordLine[] {
  const chunks = Array.isArray(out.chunks) ? out.chunks : [];
  const lines = chunks
    .map((c) => {
      const ts = Array.isArray(c.timestamp) ? c.timestamp : [c.start ?? null, c.end ?? null];
      const start = typeof ts[0] === "number" ? ts[0] : null;
      const end = typeof ts[1] === "number" ? ts[1] : null;
      return { start, end, text: String(c.text || "").trim() };
    })
    .filter((l) => l.text.length > 0);
  if (lines.length === 0 && out.text) {
    return [{ start: null, end: null, text: out.text.trim() }];
  }
  return lines;
}

export function startPartsJob(
  data: Buffer,
  fileName: string,
  contentType: string,
  seconds: number | undefined,
): PartsJob {
  forgetOldJobs();
  const job: PartsJob = { id: randomUUID(), stage: "sending", startedAt: Date.now() };
  if (seconds && seconds > 0) {
    job.seconds = seconds;
    job.estimatedCostUsd =
      Math.round((seconds * DEMUCS_USD_PER_AUDIO_SECOND + WHISPER_USD_ALLOWANCE) * 100) / 100;
  }
  JOBS.set(job.id, job);

  (async () => {
    try {
      // A plain name for fal's storage: the visitor's file name is not sent.
      const ext = (fileName.match(/\.[a-z0-9]{2,4}$/i)?.[0] || ".mp3").toLowerCase();
      const songUrl = await falUpload(data, `song${ext}`, contentType || "audio/mpeg", KEEP_UPLOAD_S);

      job.stage = "splitting";
      const split = await falRun<DemucsOut>(
        "fal-ai/demucs",
        {
          audio_url: songUrl,
          model: "htdemucs_ft",
          stems: ["vocals", "drums", "bass", "other"],
          output_format: "mp3",
        },
        { keepSeconds: KEEP_PARTS_S, timeoutMs: 8 * 60 * 1000 },
      );
      const parts: Partial<Record<PartName, string>> = {};
      (["vocals", "drums", "bass", "other"] as PartName[]).forEach((p) => {
        const f = split[p];
        if (f && typeof f.url === "string") parts[p] = f.url;
      });
      if (!parts.vocals) throw new Error("no voice part came back");
      job.parts = parts;

      job.stage = "listening";
      const heard = await falRun<WhisperOut>(
        "fal-ai/whisper",
        { audio_url: parts.vocals, task: "transcribe", chunk_level: "segment", language: null },
        { keepSeconds: KEEP_PARTS_S, timeoutMs: 5 * 60 * 1000 },
      );
      const lines = toLines(heard);
      const langs = heard.inferred_languages || heard.languages || [];
      job.lyrics = {
        text: String(heard.text || "").trim(),
        language: langs[0] || null,
        lines,
      };
      job.words = checkWords(lines);
      job.stage = "done";
    } catch (err) {
      const text = String((err as Error)?.message || err);
      // The status and fal's short reason only; the key is never in these.
      console.error("Parts job failed:", text.slice(0, 240));
      job.error = /fal_not_configured/.test(text)
        ? "not_configured"
        : /fal responded 402|balance|credit|billing/i.test(text)
          ? "fal_no_credit"
          : /fal responded 40[13]/.test(text)
            ? "fal_refused"
            : "failed";
      job.stage = "failed";
    } finally {
      job.finishedAt = Date.now();
    }
  })();

  return job;
}
