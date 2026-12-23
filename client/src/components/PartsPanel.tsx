import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useAppState, type PartName, type PartsJob } from "@/lib/appState";
import { apiUrl } from "@/lib/api";
import { audioManager } from "@/lib/audioManager";
import { stopAllSpeech } from "@/lib/tts";

// "Split into parts": the song is sent to fal.ai, which separates the voice
// from the instruments. The words are then written down from the voice and
// checked. The visitor can listen to the voice alone, the music alone, or
// any mix of the parts, and read the words on their own page.

const INK = "hsl(222, 20%, 15%)";
const INK_SOFT = "hsl(222, 12%, 30%)";
const GOLD_DEEP = "hsl(42, 95%, 36%)";
const ACCENT = "hsl(200, 45%, 36%)";

const CARD_STYLE = {
  background: "#ffffff",
  border: "1px solid hsl(220, 15%, 88%)",
  borderRadius: 8,
  boxShadow: "0 8px 28px rgba(184,134,11,0.12)",
  padding: 20,
  textAlign: "left" as const,
};

const PART_LABELS: Record<PartName, string> = {
  vocals: "Voice",
  drums: "Drums",
  bass: "Bass",
  other: "Other instruments",
};
const PART_ORDER: PartName[] = ["vocals", "drums", "bass", "other"];

const STAGE_TEXT: Record<string, string> = {
  sending: "Sending the song to be split…",
  splitting: "Separating the voice from the instruments. This takes a minute or two…",
  listening: "Writing down the words from the voice…",
};

const ERROR_TEXT: Record<string, string> = {
  not_configured: "Splitting into parts is not switched on yet.",
  daily_limit: "Today's splits are used up. Please try again tomorrow.",
  busy: "Two songs are being split right now. Please try again in a few minutes.",
  file_too_large: "That file is too large to split. Please use an MP3.",
  fal_no_credit: "The splitting service is out of credit. Please try again later.",
  fal_refused: "The splitting service turned the request away. Please try again later.",
  failed: "The song could not be split this time. Please try again.",
};

function fmt(t: number): string {
  if (!isFinite(t) || t < 0) t = 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Mixer({ job }: { job: PartsJob }) {
  const parts = PART_ORDER.filter((p) => job.parts?.[p]);
  const audios = useRef<Partial<Record<PartName, HTMLAudioElement>>>({});
  const [on, setOn] = useState<Record<PartName, boolean>>({
    vocals: true,
    drums: true,
    bass: true,
    other: true,
  });
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(job.seconds || 0);
  const { phase } = useAppState();

  // One player per part. All of them stop whenever the page changes.
  useEffect(() => {
    const made: Partial<Record<PartName, HTMLAudioElement>> = {};
    parts.forEach((p) => {
      const a = new Audio(job.parts![p]!);
      a.preload = "auto";
      made[p] = a;
    });
    audios.current = made;
    const lead = made[parts[0]];
    const onMeta = () => lead && isFinite(lead.duration) && setDuration(lead.duration);
    const onEnd = () => setPlaying(false);
    lead?.addEventListener("loadedmetadata", onMeta);
    lead?.addEventListener("ended", onEnd);
    const stopAll = () => {
      Object.values(made).forEach((a) => a?.pause());
      setPlaying(false);
    };
    window.addEventListener("pagehide", stopAll);
    window.addEventListener("popstate", stopAll);
    return () => {
      stopAll();
      lead?.removeEventListener("loadedmetadata", onMeta);
      lead?.removeEventListener("ended", onEnd);
      window.removeEventListener("pagehide", stopAll);
      window.removeEventListener("popstate", stopAll);
      audios.current = {};
      audioManager.resumeBackground();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id]);

  useEffect(() => {
    if (phase !== "result") {
      Object.values(audios.current).forEach((a) => a?.pause());
      setPlaying(false);
    }
  }, [phase]);

  useEffect(() => {
    PART_ORDER.forEach((p) => {
      const a = audios.current[p];
      if (a) a.muted = !on[p];
    });
  }, [on]);

  // Keep the parts together while playing.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const list = parts.map((p) => audios.current[p]).filter(Boolean) as HTMLAudioElement[];
      const lead = list[0];
      if (!lead) return;
      setTime(lead.currentTime);
      list.slice(1).forEach((a) => {
        if (Math.abs(a.currentTime - lead.currentTime) > 0.08) a.currentTime = lead.currentTime;
      });
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, job.id]);

  const play = async () => {
    stopAllSpeech();
    audioManager.pauseBackground();
    const list = parts.map((p) => audios.current[p]).filter(Boolean) as HTMLAudioElement[];
    const t = list[0]?.currentTime || 0;
    list.forEach((a) => (a.currentTime = t));
    await Promise.all(list.map((a) => a.play().catch(() => undefined)));
    setPlaying(true);
  };
  const pause = () => {
    Object.values(audios.current).forEach((a) => a?.pause());
    setPlaying(false);
    audioManager.resumeBackground();
  };
  const seek = (t: number) => {
    Object.values(audios.current).forEach((a) => {
      if (a) a.currentTime = t;
    });
    setTime(t);
  };
  const preset = (which: "all" | "voice" | "music") =>
    setOn({
      vocals: which !== "music",
      drums: which !== "voice",
      bass: which !== "voice",
      other: which !== "voice",
    });

  const btn = (active: boolean) => ({
    background: active ? ACCENT : "#ffffff",
    color: active ? "#ffffff" : ACCENT,
    border: `1px solid ${ACCENT}`,
    borderRadius: 999,
    padding: "6px 14px",
    fontSize: 14,
    fontWeight: 700,
    cursor: "pointer",
  });
  const voiceOnly = on.vocals && !on.drums && !on.bass && !on.other;
  const musicOnly = !on.vocals && on.drums && on.bass && on.other;
  const everything = on.vocals && on.drums && on.bass && on.other;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }} data-testid="parts-mixer">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button style={btn(everything)} onClick={() => preset("all")} data-testid="button-parts-all">
          Everything
        </button>
        <button style={btn(voiceOnly)} onClick={() => preset("voice")} data-testid="button-parts-voice">
          Voice only
        </button>
        <button style={btn(musicOnly)} onClick={() => preset("music")} data-testid="button-parts-music">
          Music only
        </button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
        {parts.map((p) => (
          <label key={p} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 15, color: INK }}>
            <input
              type="checkbox"
              checked={on[p]}
              onChange={(e) => setOn({ ...on, [p]: e.target.checked })}
              data-testid={`check-part-${p}`}
            />
            {PART_LABELS[p]}
          </label>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button
          onClick={playing ? pause : play}
          style={{ ...btn(true), minWidth: 84 }}
          data-testid="button-parts-play"
        >
          {playing ? "❚❚ Pause" : "▶ Play"}
        </button>
        <input
          type="range"
          min={0}
          max={Math.max(1, duration)}
          step={0.1}
          value={Math.min(time, duration || time)}
          onChange={(e) => seek(parseFloat(e.target.value))}
          style={{ flex: 1 }}
          aria-label="Position in the song"
        />
        <span style={{ fontSize: 14, color: INK_SOFT, minWidth: 80, textAlign: "right" }}>
          {fmt(time)} / {fmt(duration)}
        </span>
      </div>

      <p style={{ margin: 0, fontSize: 13, color: INK_SOFT }}>
        Download a part:{" "}
        {parts.map((p, i) => (
          <span key={p}>
            {i > 0 && " · "}
            <a href={job.parts![p]} target="_blank" rel="noreferrer" style={{ color: ACCENT }}>
              {PART_LABELS[p]}
            </a>
          </span>
        ))}
        . The parts are kept for one day, then deleted.
      </p>
    </div>
  );
}

export function PartsPanel() {
  const { audioFileUrl, result, partsJob, setPartsJob } = useAppState();
  const [, navigate] = useLocation();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [notice, setNotice] = useState("");
  const [working, setWorking] = useState(false);
  const runRef = useRef(0);

  useEffect(() => {
    let alive = true;
    fetch(apiUrl("/api/health"))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && setAvailable(!!d?.parts))
      .catch(() => alive && setAvailable(false));
    return () => {
      alive = false;
      runRef.current++;
    };
  }, []);

  // The job shown belongs to this song only.
  const job = partsJob && partsJob.songUrl === audioFileUrl ? partsJob : null;

  // Picks up a job that was still running when the visitor came back.
  useEffect(() => {
    if (job && job.stage !== "done" && job.stage !== "failed" && !working) follow(job.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function follow(id: string) {
    const run = ++runRef.current;
    setWorking(true);
    try {
      for (;;) {
        await sleep(3000);
        if (run !== runRef.current) return;
        const r = await fetch(apiUrl(`/api/parts/${id}`), { cache: "no-store" });
        if (!r.ok) throw new Error(String(r.status));
        const data = (await r.json()) as PartsJob;
        const songUrl = useAppState.getState().audioFileUrl || undefined;
        setPartsJob({ ...data, songUrl });
        if (data.stage === "done") break;
        if (data.stage === "failed") {
          setNotice(ERROR_TEXT[data.error || "failed"] || ERROR_TEXT.failed);
          break;
        }
      }
    } catch {
      if (run === runRef.current) setNotice(ERROR_TEXT.failed);
    } finally {
      if (run === runRef.current) setWorking(false);
    }
  }

  async function start() {
    if (!audioFileUrl || working) return;
    setNotice("");
    setWorking(true);
    try {
      const blob = await (await fetch(audioFileUrl)).blob();
      const form = new FormData();
      form.append("seconds", String(result?.timeline?.durationSeconds || ""));
      form.append("audio", blob, useAppState.getState().songFileName || "song.mp3");
      const r = await fetch(apiUrl("/api/parts"), { method: "POST", body: form });
      if (!r.ok) {
        const e = (await r.json().catch(() => ({}))) as { error?: string };
        setNotice(ERROR_TEXT[e.error || "failed"] || ERROR_TEXT.failed);
        setWorking(false);
        return;
      }
      const { id, stage } = (await r.json()) as { id: string; stage: PartsJob["stage"] };
      setPartsJob({ id, stage, songUrl: audioFileUrl });
      setWorking(false);
      follow(id);
    } catch {
      setNotice(ERROR_TEXT.failed);
      setWorking(false);
    }
  }

  if (!audioFileUrl) return null;

  const busy = working || (job && job.stage !== "done" && job.stage !== "failed");
  const words = job?.words;

  return (
    <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: 14 }} data-testid="panel-parts">
      <p
        style={{
          margin: 0,
          fontSize: 15,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: INK_SOFT,
        }}
      >
        The voice, the music and the words
      </p>

      {!job?.parts && (
        <>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: INK }}>
            Split the song into its parts to hear the voice alone or the music alone, and to read
            the words with anything worth attention marked.
          </p>
          <div>
            <button
              onClick={start}
              disabled={!available || !!busy}
              style={{
                background: available ? "linear-gradient(135deg, hsl(45, 95%, 50%), hsl(38, 90%, 42%))" : "hsl(220, 15%, 92%)",
                color: available ? "hsl(222, 30%, 8%)" : INK_SOFT,
                border: `1px solid ${available ? "hsl(42, 90%, 34%)" : "hsl(220, 15%, 80%)"}`,
                borderRadius: 6,
                padding: "10px 20px",
                fontSize: 15,
                fontWeight: 800,
                cursor: available && !busy ? "pointer" : "default",
              }}
              data-testid="button-split-parts"
            >
              {busy ? "Working…" : "Split into parts"}
            </button>
          </div>
          {available === false && (
            <p style={{ margin: 0, fontSize: 14, color: INK_SOFT }}>{ERROR_TEXT.not_configured}</p>
          )}
          <p style={{ margin: 0, fontSize: 13, color: INK_SOFT }}>
            Splitting sends the song to fal.ai, an outside service that separates the parts. fal.ai
            deletes the song after one hour and the parts after one day.
          </p>
        </>
      )}

      {busy && job && STAGE_TEXT[job.stage] && (
        <p style={{ margin: 0, fontSize: 16, color: GOLD_DEEP, fontWeight: 700 }} data-testid="text-parts-stage">
          {STAGE_TEXT[job.stage]}
        </p>
      )}

      {notice && (
        <p style={{ margin: 0, fontSize: 15, color: "hsl(352, 70%, 33%)", fontWeight: 700 }} data-testid="text-parts-notice">
          {notice}
        </p>
      )}

      {job?.parts && <Mixer job={job} />}

      {job?.stage === "done" && words && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 16, color: INK, fontWeight: 700 }} data-testid="text-word-summary">
            {words.total === 0
              ? "The word check found nothing worth attention."
              : `The word check found ${words.total} ${words.total === 1 ? "word" : "words"} worth attention.`}
          </span>
          <button
            onClick={() => navigate("/words")}
            style={{
              background: "#ffffff",
              color: GOLD_DEEP,
              border: "1px solid hsl(42, 90%, 45%)",
              borderRadius: 999,
              padding: "6px 16px",
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
            }}
            data-testid="button-read-words"
          >
            Read the words →
          </button>
        </div>
      )}
    </div>
  );
}
