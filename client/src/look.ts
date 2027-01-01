import { useAppState, type Band } from "@/lib/appState";
const q = new URLSearchParams(location.search);
const look = q.get("look");
if (look) {
  const n = 24, d = 48;
  const seq = (f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));
  const m = [{ start: 4, end: 8, value: 0.9 }, { start: 16, end: 20, value: 0.8 }, { start: 30, end: 34, value: 0.7 }];
  const s = useAppState.getState();
  s.setVoiceEnabled(false);
  s.setUserName("Sample Visitor");
  s.setSongFileName("Sample song.mp3");
  s.setAudioFileUrl("/audio/voice_huldah_upload.mp3");
  if (look === "paywall") localStorage.setItem("cs_trial_uses", "0");
  if (look === "result")
    s.setResult({
      band: (q.get("band") || "CLEAR") as Band, signalScore: 82, songName: "Sample song",
      measures: [
        { label: "Repetition", score: 78, detail: "Sample text for checking the look." },
        { label: "Dynamics", score: 64, detail: "Sample text for checking the look." },
        { label: "Low-end", score: 91, detail: "Sample text for checking the look." },
        { label: "Tempo", score: -1, detail: "84 beats per minute." },
      ],
      flags: [], cautions: ["Sample caution line."], notes: ["Sample note line."], tempoBpm: 84, key: "C", mode: "major",
      timeline: { durationSeconds: d, windowSeconds: 2, windowStarts: seq((i) => i * 2), repetition: seq((i) => (i % 6) / 6), flatness: seq((i) => ((i * 5) % 7) / 8), lowEnd: seq((i) => ((i * 3) % 5) / 12), beatTimes: Array.from({ length: 60 }, (_, i) => i * 0.75), moments: { repetition: m, flatness: m, lowEnd: m } },
    });
  s.setPhase(look === "paywall" ? "main" : (look as any));
}
