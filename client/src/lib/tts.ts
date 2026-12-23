import { audioManager } from "./audioManager";
import { apiUrl } from "./api";

// ---- One voice at a time ---------------------------------------------------
// Every spoken line (recorded clip, ElevenLabs line, browser voice) goes
// through this one channel. Starting a new line, or moving to another page,
// stops whatever was speaking. The run number also cancels a line that was
// still being fetched when the listener moved on, so it can never start late
// and talk over the next page.
let _run = 0;
let _currentTts: HTMLAudioElement | null = null;

export function stopAllSpeech(): void {
  _run++;
  if (_currentClip) {
    _currentClip.pause();
    _currentClip = null;
  }
  if (_currentTts) {
    _currentTts.pause();
    _currentTts = null;
  }
  try {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  } catch {}
  audioManager.resumeBackground();
}

export async function speakElevenLabs(
  text: string,
  character: "gad" | "huldah"
): Promise<HTMLAudioElement | null> {
  stopAllSpeech();
  const myRun = _run;
  try {
    const response = await fetch(apiUrl(`/api/tts/${character}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    // The listener moved on while this line was being fetched: stay silent.
    // (A silent element is returned so callers do not fall back to the
    // browser voice.)
    if (myRun !== _run) return new Audio();
    if (!response.ok) return null;

    const blob = await response.blob();
    if (myRun !== _run) return new Audio();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audio.volume = 1.0;
    _currentTts = audio;

    // Pause background before speaking
    audioManager.pauseBackground();

    audio.onended = () => audioManager.resumeBackground();
    audio.onerror = () => audioManager.resumeBackground();

    audio.play().catch(() => audioManager.resumeBackground());
    return audio;
  } catch {
    return null;
  }
}

export function speakBrowser(
  text: string,
  opts?: { rate?: number; pitch?: number; onEnd?: () => void }
): void {
  if (!("speechSynthesis" in window)) {
    opts?.onEnd?.();
    return;
  }
  stopAllSpeech();

  // Pause background before speaking
  audioManager.pauseBackground();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = opts?.rate ?? 0.85;
  utterance.pitch = opts?.pitch ?? 0.65;
  utterance.volume = 0.9;

  const voices = window.speechSynthesis.getVoices();
  const female = voices.find(
    (v) =>
      v.name.toLowerCase().includes("samantha") ||
      v.name.toLowerCase().includes("karen") ||
      v.name.toLowerCase().includes("victoria") ||
      v.name.toLowerCase().includes("zira") ||
      v.name.toLowerCase().includes("female")
  );
  if (female) utterance.voice = female;

  let ended = false;
  const finish = () => {
    if (!ended) {
      ended = true;
      audioManager.resumeBackground();
      opts?.onEnd?.();
    }
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  if (opts?.onEnd) {
    const fallbackMs = Math.max(text.length * 75, 2500);
    setTimeout(finish, fallbackMs);
  }
  window.speechSynthesis.speak(utterance);
}

export async function speakHuldah(
  text: string,
  onEnd?: () => void
): Promise<void> {
  const audio = await speakElevenLabs(text, "huldah");
  if (audio) {
    if (onEnd) {
      const fallback = setTimeout(() => {
        audioManager.resumeBackground();
        onEnd();
      }, Math.max(text.length * 80, 3000));
      audio.onended = () => {
        clearTimeout(fallback);
        audioManager.resumeBackground();
        onEnd();
      };
    }
    return;
  }
  speakBrowser(text, { rate: 0.9, pitch: 0.75, onEnd });
}

export async function speakGad(text: string, onEnd?: () => void): Promise<void> {
  const audio = await speakElevenLabs(text, "gad");
  if (audio) {
    if (onEnd) {
      const fallback = setTimeout(() => {
        audioManager.resumeBackground();
        onEnd();
      }, Math.max(text.length * 80, 3000));
      audio.onended = () => {
        clearTimeout(fallback);
        audioManager.resumeBackground();
        onEnd();
      };
    }
    return;
  }
  speakBrowser(text, { rate: 0.75, pitch: 0.6, onEnd });
}

// ---- Fixed HeyGen voice clips (v2, Jul 30) ----
// Pre-rendered canon voices live in /audio/. playClip prefers them over TTS;
// callers fall back to speak* when the clip is missing or fails.

let _currentClip: HTMLAudioElement | null = null;

export function stopClip(): void {
  if (_currentClip) {
    _currentClip.pause();
    _currentClip = null;
    audioManager.resumeBackground();
  }
}

export function playClip(src: string, onEnd?: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    stopAllSpeech();
    const myRun = _run;
    const audio = new Audio(src);
    audio.volume = 1.0;
    let settled = false;
    const finish = (ok: boolean) => {
      if (_currentClip === audio) _currentClip = null;
      audioManager.resumeBackground();
      if (ok && onEnd) onEnd();
      if (!settled) { settled = true; resolve(ok); }
    };
    audio.oncanplay = () => {
      if (myRun !== _run) { if (!settled) { settled = true; resolve(true); } return; }
      audioManager.pauseBackground();
      _currentClip = audio;
      audio.play().then(() => { if (!settled) { settled = true; resolve(true); } }).catch(() => finish(false));
    };
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
  });
}

export const VOICE_CLIPS = {
  gadWelcome: "/audio/voice_gad_welcome.mp3",
  gadVerdict: "/audio/voice_gad_verdict.mp3",
  gadOpenDoor: "/audio/voice_gad_opendoor.mp3",
  huldahGuide: "/audio/voice_huldah_guide.mp3",
  huldahUpload: "/audio/voice_huldah_upload.mp3",
} as const;
