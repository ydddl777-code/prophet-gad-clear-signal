import { create } from "zustand";
import { stopAllSpeech } from "@/lib/tts";

export type AgeMode = "kid" | "teen" | "adult" | null;
export type AppPhase = "greeting" | "name" | "main" | "listening" | "result";

// ── Free trial tracking ───────────────────────────────────────────────────────
const TRIAL_KEY        = "cs_trial_uses";
export const TRIAL_LIMIT = 5;

export function getTrialUsesLeft(): number {
  try {
    const val = localStorage.getItem(TRIAL_KEY);
    if (val === null) return TRIAL_LIMIT;
    const n = parseInt(val, 10);
    return isNaN(n) ? TRIAL_LIMIT : Math.max(0, n);
  } catch { return TRIAL_LIMIT; }
}

export function decrementTrial(): number {
  const left = getTrialUsesLeft();
  const next = Math.max(0, left - 1);
  try { localStorage.setItem(TRIAL_KEY, String(next)); } catch {}
  return next;
}

export function isTrialExhausted(): boolean {
  return getTrialUsesLeft() <= 0;
}

export function resetTrial(): void {
  try { localStorage.setItem(TRIAL_KEY, String(TRIAL_LIMIT)); } catch {}
}

// ── Analysis result ───────────────────────────────────────────────────────────
// Exactly what the server returns from /api/analyze. Every value is measured
// from the uploaded audio by the acoustic engine — nothing is made up here.
export type Band = "CLEAR" | "WORTH ATTENTION" | "SEVERAL FLAGS";

export type Measure = {
  label: string;
  score: number; // 0-100, higher = clearer. -1 means "information only, not scored".
  detail: string;
};

export type ClearSignalResult = {
  band: Band;
  signalScore: number; // 0-100, higher = clearer
  songName: string;
  measures: Measure[];
  flags: string[];
  cautions: string[];
  notes: string[];
  tempoBpm: number;
  key: string;
  mode: string;
  // Moment-by-moment measurements from the engine, or null when it could not
  // make them for this song.
  timeline?: Timeline | null;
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

const BANDS: Band[] = ["CLEAR", "WORTH ATTENTION", "SEVERAL FLAGS"];

// Checks that a server reply really is a result before the app shows it.
export function isClearSignalResult(data: unknown): data is ClearSignalResult {
  const d = data as ClearSignalResult | null;
  return (
    !!d &&
    typeof d === "object" &&
    BANDS.includes(d.band) &&
    typeof d.signalScore === "number" &&
    Array.isArray(d.measures) &&
    Array.isArray(d.flags) &&
    Array.isArray(d.cautions) &&
    Array.isArray(d.notes)
  );
}

// ── Minimum listening duration ────────────────────────────────────────────────
// The whole song is measured on the server. The result shows as soon as that
// is done, but never sooner than this many seconds.
export const DEFAULT_MIN_LISTEN_SECONDS = 30;

// ── Split into parts and the words ─────────────────────────────────────────
// What the server returns from /api/parts/:id. Kept with the song it belongs
// to (songUrl), so a new song never shows the old song's parts or words.
export type PartName = "vocals" | "drums" | "bass" | "other";
export type WordLine = { start: number | null; end: number | null; text: string };
export type WordFlag = { category: string; label: string; word: string; lineIndex: number };
export type PartsJob = {
  id: string;
  stage: "sending" | "splitting" | "listening" | "done" | "failed";
  error?: string;
  parts?: Partial<Record<PartName, string>>;
  lyrics?: { text: string; language: string | null; lines: WordLine[] };
  words?: { flags: WordFlag[]; counts: Record<string, number>; total: number };
  seconds?: number;
  estimatedCostUsd?: number;
  songUrl?: string;
};

interface AppState {
  partsJob: PartsJob | null;
  setPartsJob: (job: PartsJob | null) => void;
  userName: string;
  ageMode: AgeMode;
  phase: AppPhase;
  result: ClearSignalResult | null;
  isKidMode: boolean;
  voiceEnabled: boolean;
  songFileName: string;
  audioFileUrl: string | null;
  minListenSeconds: number;
  serviceNotice: string;
  setUserName: (name: string) => void;
  setAgeMode: (mode: AgeMode) => void;
  setPhase: (phase: AppPhase) => void;
  setResult: (result: ClearSignalResult | null) => void;
  setIsKidMode: (kid: boolean) => void;
  setVoiceEnabled: (enabled: boolean) => void;
  setSongFileName: (name: string) => void;
  setAudioFileUrl: (url: string | null) => void;
  setMinListenSeconds: (seconds: number) => void;
  setServiceNotice: (notice: string) => void;
  reset: () => void;
}

export const useAppState = create<AppState>((set) => ({
  partsJob: null,
  setPartsJob: (job) => set({ partsJob: job }),
  userName: "",
  ageMode: null,
  phase: "greeting",
  result: null,
  isKidMode: false,
  voiceEnabled: true,
  songFileName: "",
  audioFileUrl: null,
  minListenSeconds: DEFAULT_MIN_LISTEN_SECONDS,
  serviceNotice: "",
  setUserName: (name) => set({ userName: name }),
  setAgeMode: (mode) => set({ ageMode: mode, isKidMode: mode === "kid" }),
  // Moving to another page always stops whoever was speaking.
  setPhase: (phase) => {
    stopAllSpeech();
    set({ phase });
  },
  setResult: (result) => set({ result }),
  setIsKidMode: (kid) => set({ isKidMode: kid }),
  setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),
  setSongFileName: (name) => set({ songFileName: name }),
  setAudioFileUrl: (url) => set({ audioFileUrl: url, partsJob: null }),
  setMinListenSeconds: (seconds) => set({ minListenSeconds: seconds }),
  setServiceNotice: (notice) => set({ serviceNotice: notice }),
  reset: () =>
    set({
      userName: "",
      ageMode: null,
      phase: "greeting",
      result: null,
      isKidMode: false,
      songFileName: "",
      audioFileUrl: null,
      partsJob: null,
      minListenSeconds: DEFAULT_MIN_LISTEN_SECONDS,
      serviceNotice: "",
    }),
}));
