import { create } from "zustand";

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
// The song plays while it is measured: at least 45s, scaled
// to 25% of the track's length for longer songs, capped at 120s so nobody
// waits more than two minutes. Default (45) covers flows where the track's
// duration isn't known yet (e.g. before audio metadata loads).
export const DEFAULT_MIN_LISTEN_SECONDS = 45;

interface AppState {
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
  setPhase: (phase) => set({ phase }),
  setResult: (result) => set({ result }),
  setIsKidMode: (kid) => set({ isKidMode: kid }),
  setVoiceEnabled: (enabled) => set({ voiceEnabled: enabled }),
  setSongFileName: (name) => set({ songFileName: name }),
  setAudioFileUrl: (url) => set({ audioFileUrl: url }),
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
          minListenSeconds: DEFAULT_MIN_LISTEN_SECONDS,
      serviceNotice: "",
    }),
}));
