// The listening desk: the uploaded song drawn as one calm waveform, with
// play controls, a time ruler, three shaded measurement lanes and the
// strongest moments. Every number shown here comes from the engine's
// measurement of this song. The waveform picture itself is drawn from the
// song file on the visitor's own device.
import { useCallback, useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, Repeat, X } from "lucide-react";
import type { ClearSignalResult, Moment, Timeline } from "@/lib/appState";
import { useAppState } from "@/lib/appState";
import { stopAllSpeech } from "@/lib/tts";
import { audioManager } from "@/lib/audioManager";

const INK = "hsl(222, 20%, 15%)";
const INK_SOFT = "hsl(222, 12%, 30%)";
const WAVE = "hsl(212, 28%, 42%)";
const WAVE_PLAYED = "hsl(212, 38%, 26%)";
const CRIMSON = "#8B0000";
const GOLD = "#C9A84C";
const RULE = "hsl(220, 15%, 82%)";

const CARD = {
  background: "#ffffff",
  border: "1px solid hsl(220, 15%, 88%)",
  borderRadius: 8,
  boxShadow: "0 8px 28px rgba(184,134,11,0.12)",
  padding: 20,
  textAlign: "left" as const,
};

const HEADING = {
  margin: 0,
  fontSize: 15,
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  color: INK_SOFT,
};

const BIG_BUTTON = {
  display: "inline-flex",
  alignItems: "center",
  gap: 8,
  minHeight: 52,
  padding: "0 20px",
  fontSize: 18,
  fontWeight: 700,
  borderRadius: 8,
  cursor: "pointer",
  border: `2px solid ${INK}`,
  background: "#ffffff",
  color: INK,
} as const;

export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// One hue only: light for "little", dark for "a lot".
function shade(value: number): string {
  const v = Math.max(0, Math.min(1, value));
  return `hsl(212, 40%, ${Math.round(97 - v * 70)}%)`;
}

type Region = { start: number; end: number };

// scale: the value at which a lane cell is fully dark. Low-end uses 0.4, the
// same point where the Low-end score reaches zero.
const LANES: { key: "repetition" | "flatness" | "lowEnd"; label: string; darker: string; scale: number }[] = [
  { key: "repetition", label: "Repetition", darker: "darker means that stretch is closer to a copy of something heard earlier", scale: 1 },
  { key: "flatness", label: "Dynamics", darker: "darker means the loudness is flatter, with less rise and fall", scale: 1 },
  { key: "lowEnd", label: "Low-end", darker: "darker means more of the sound is deep bass, between 20 and 60 hertz", scale: 0.4 },
];

function cellTitle(key: "repetition" | "flatness" | "lowEnd", v: number): string {
  if (key === "lowEnd") return `${Math.round(v * 100)} percent deep bass`;
  if (key === "repetition") return v >= 1 ? "a near-exact copy of earlier sound" : v >= 0.75 ? "a close repeat of earlier sound" : v > 0 ? "some likeness to earlier sound" : "no close repeat";
  return v >= 0.75 ? "very flat loudness" : v >= 0.4 ? "some rise and fall" : "plenty of rise and fall";
}

const MOMENT_GROUPS: { key: "repetition" | "flatness" | "lowEnd"; title: string }[] = [
  { key: "repetition", title: "Most repetition" },
  { key: "flatness", title: "Flattest loudness" },
  { key: "lowEnd", title: "Most deep bass" },
];

const PEAK_COLUMNS = 2400;

// Peaks of the song for drawing, worked out once in the browser from the file.
function usePeaks(url: string | null) {
  const columns = PEAK_COLUMNS;
  const [peaks, setPeaks] = useState<Float32Array | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    (async () => {
      try {
        const buf = await (await fetch(url)).arrayBuffer();
        const Ctx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new Ctx();
        const audio = await ctx.decodeAudioData(buf);
        ctx.close().catch(() => {});
        const data = audio.getChannelData(0);
        const step = Math.max(1, Math.floor(data.length / columns));
        const out = new Float32Array(columns);
        let top = 0;
        for (let c = 0; c < columns; c++) {
          let m = 0;
          const from = c * step;
          const to = Math.min(data.length, from + step);
          for (let i = from; i < to; i++) {
            const a = Math.abs(data[i]);
            if (a > m) m = a;
          }
          out[c] = m;
          if (m > top) top = m;
        }
        if (top > 0) for (let c = 0; c < columns; c++) out[c] /= top;
        if (!cancelled) setPeaks(out);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [url, columns]);
  return { peaks, failed };
}

export function ListeningDesk({ result }: { result: ClearSignalResult }) {
  const { audioFileUrl, phase } = useAppState();
  const timeline: Timeline | null = result.timeline ?? null;
  // The song's length is the engine's measurement. Without it, nothing on the
  // ruler can be placed, so the desk says so instead of guessing.
  const duration = timeline?.durationSeconds ?? 0;

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [width, setWidth] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [region, setRegion] = useState<Region | null>(null);
  const [loop, setLoop] = useState(false);
  const stopAtRef = useRef<number | null>(null);
  const dragRef = useRef<{ x0: number; moved: boolean } | null>(null);
  const [dragRegion, setDragRegion] = useState<Region | null>(null);

  const { peaks, failed } = usePeaks(audioFileUrl);

  // The song player for this page. It stops whenever the page changes.
  useEffect(() => {
    if (!audioFileUrl) return;
    const a = new Audio(audioFileUrl);
    a.preload = "auto";
    audioRef.current = a;
    const onEnd = () => setPlaying(false);
    a.addEventListener("ended", onEnd);
    const stop = () => a.pause();
    window.addEventListener("pagehide", stop);
    window.addEventListener("popstate", stop);
    return () => {
      a.pause();
      a.removeEventListener("ended", onEnd);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("popstate", stop);
      audioRef.current = null;
    };
  }, [audioFileUrl]);

  useEffect(() => {
    if (phase !== "result") audioRef.current?.pause();
  }, [phase]);

  // Follow the playhead while playing; handle looping and "play this moment".
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const a = audioRef.current;
      if (!a) return;
      const t = a.currentTime;
      if (loop && region && t >= region.end) {
        a.currentTime = region.start;
      } else if (stopAtRef.current !== null && t >= stopAtRef.current) {
        a.pause();
        stopAtRef.current = null;
        setPlaying(false);
      }
      setTime(a.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, loop, region]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Draw the waveform, the played part, the selection and the playhead.
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || width <= 0) return;
    const h = 120;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.floor(width * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = `${width}px`;
    c.style.height = `${h}px`;
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, width, h);
    const sel = dragRegion ?? region;
    if (sel && duration > 0) {
      const x0 = (sel.start / duration) * width;
      const x1 = (sel.end / duration) * width;
      g.fillStyle = "rgba(201,168,76,0.22)";
      g.fillRect(x0, 0, x1 - x0, h);
      g.fillStyle = GOLD;
      g.fillRect(x0, 0, 2, h);
      g.fillRect(x1 - 2, 0, 2, h);
    }
    if (peaks) {
      const mid = h / 2;
      const playedX = duration > 0 ? (time / duration) * width : 0;
      for (let x = 0; x < width; x++) {
        const from = Math.floor((x / width) * peaks.length);
        const to = Math.max(from + 1, Math.floor(((x + 1) / width) * peaks.length));
        let p = 0;
        for (let k = from; k < to && k < peaks.length; k++) if (peaks[k] > p) p = peaks[k];
        const amp = Math.max(1, p * (mid - 6));
        g.fillStyle = x < playedX ? WAVE_PLAYED : WAVE;
        g.fillRect(x, mid - amp, 1, amp * 2);
      }
    }
    if (duration > 0) {
      const px = (time / duration) * width;
      g.fillStyle = CRIMSON;
      g.fillRect(Math.max(0, px - 1), 0, 3, h);
    }
  }, [peaks, width, time, region, dragRegion, duration]);

  const play = useCallback((from?: number, stopAt?: number) => {
    const a = audioRef.current;
    if (!a) return;
    stopAllSpeech();
    audioManager.pauseBackground();
    if (typeof from === "number") a.currentTime = from;
    stopAtRef.current = typeof stopAt === "number" ? stopAt : null;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
    stopAtRef.current = null;
    setPlaying(false);
  }, []);

  const seek = (t: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(duration, t));
    stopAtRef.current = null;
    setTime(a.currentTime);
  };

  const timeAt = (clientX: number) => {
    const el = canvasRef.current;
    if (!el || duration <= 0) return 0;
    const r = el.getBoundingClientRect();
    return Math.max(0, Math.min(duration, ((clientX - r.left) / r.width) * duration));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    dragRef.current = { x0: e.clientX, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x0) > 6) d.moved = true;
    if (d.moved) {
      const a = timeAt(d.x0);
      const b = timeAt(e.clientX);
      setDragRegion({ start: Math.min(a, b), end: Math.max(a, b) });
    }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;
    if (d.moved && dragRegion && dragRegion.end - dragRegion.start >= 0.5) {
      setRegion(dragRegion);
      setDragRegion(null);
      seek(dragRegion.start);
      return;
    }
    setDragRegion(null);
    seek(timeAt(e.clientX));
  };

  const playMoment = (m: Moment) => {
    setLoop(false);
    setRegion({ start: m.start, end: m.end });
    play(m.start, m.end);
  };

  if (!audioFileUrl) return null;

  // Ruler marks: a label about every 90 pixels, rounded to a tidy step.
  const ticks: number[] = [];
  if (duration > 0 && width > 0) {
    const raw = (duration * 90) / width;
    const step = [5, 10, 15, 30, 60, 120, 300].find((s) => s >= raw) ?? 600;
    for (let t = 0; t <= duration; t += step) ticks.push(t);
  }

  // Bar numbers from the engine's beat times: one bar is four beats.
  const bars: { n: number; t: number }[] = [];
  if (timeline && timeline.beatTimes.length >= 8 && width > 0 && duration > 0) {
    const all: { n: number; t: number }[] = [];
    for (let i = 0, n = 1; i < timeline.beatTimes.length; i += 4, n++) all.push({ n, t: timeline.beatTimes[i] });
    const span = all[all.length - 1].t - all[0].t;
    const barPx = all.length > 1 ? (span / (all.length - 1) / duration) * width : width;
    const every = Math.max(1, Math.ceil(64 / Math.max(1, barPx)));
    for (const b of all) if ((b.n - 1) % every === 0) bars.push(b);
  }

  const keyText = [result.key, result.mode].filter(Boolean).join(" ");
  const tempo = Math.round(result.tempoBpm || 0);

  return (
    <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 16 }} data-testid="panel-listening-desk">
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <p style={HEADING}>Listen to the measurements</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Chip label="Tempo" value={tempo > 0 ? `${tempo} beats per minute` : "Not measured"} />
          <Chip label="Key" value={keyText || "Not measured"} />
          <Chip label="Length" value={duration > 0 ? formatTime(duration) : "Not measured"} />
        </div>
      </div>

      {!timeline && (
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: CRIMSON }} data-testid="text-timeline-missing">
          The moment-by-moment measurements could not be made for this song, so the timeline cannot be shown.
          The scores below are still the full measurements of the song.
        </p>
      )}

      {timeline && (
        <>
          <div ref={wrapRef} style={{ width: "100%" }}>
            {failed && (
              <p style={{ margin: "0 0 8px", fontSize: 16, color: CRIMSON }}>
                This browser could not draw the waveform for this file. The lanes and the player below still work.
              </p>
            )}
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              aria-label="Song waveform. Click to move the playhead, or drag to select a part of the song."
              style={{ display: "block", width: "100%", height: 120, cursor: "pointer", touchAction: "none", borderBottom: `1px solid ${RULE}` }}
              data-testid="canvas-waveform"
            />
            {/* Ruler: minutes and seconds */}
            <div style={{ position: "relative", height: 24, fontSize: 14, color: INK_SOFT }} className="tabular-nums">
              {ticks.map((t) => (
                <span key={t} style={{ position: "absolute", left: `${(t / duration) * 100}%`, transform: t === 0 ? "none" : "translateX(-50%)", top: 4 }}>
                  {formatTime(t)}
                </span>
              ))}
            </div>
            {bars.length > 0 && (
              <div style={{ position: "relative", height: 20, fontSize: 13, color: INK_SOFT }} aria-label="Bar numbers">
                {bars.map((b) => (
                  <span key={b.n} style={{ position: "absolute", left: `${(b.t / duration) * 100}%`, top: 0 }}>
                    Bar {b.n}
                  </span>
                ))}
              </div>
            )}
            {/* The three lanes */}
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
              {LANES.map((lane) => (
                <div key={lane.key}>
                  <p style={{ margin: "0 0 2px", fontSize: 15, fontWeight: 700, color: INK }}>{lane.label}</p>
                  <div style={{ position: "relative", height: 16, borderRadius: 3, overflow: "hidden", background: shade(0) }} data-testid={`lane-${lane.key}`}>
                    {timeline[lane.key].map((v, i) => {
                      const start = timeline.windowStarts[i];
                      const end = Math.min(duration, start + timeline.windowSeconds);
                      return (
                        <span
                          key={i}
                          title={`${formatTime(start)} to ${formatTime(end)}: ${cellTitle(lane.key, v)}`}
                          style={{
                            position: "absolute",
                            top: 0,
                            bottom: 0,
                            left: `${(start / duration) * 100}%`,
                            width: `${((end - start) / duration) * 100 + 0.05}%`,
                            background: shade(v / lane.scale),
                          }}
                        />
                      );
                    })}
                    <span style={{ position: "absolute", top: 0, bottom: 0, width: 2, background: CRIMSON, left: `${(time / duration) * 100}%` }} />
                  </div>
                </div>
              ))}
              <p style={{ margin: "4px 0 0", fontSize: 15, lineHeight: 1.5, color: INK_SOFT }}>
                In each lane, lighter means less and darker means more. Repetition: {LANES[0].darker}. Dynamics:{" "}
                {LANES[1].darker}. Low-end: {LANES[2].darker}.
              </p>
            </div>
          </div>

          {/* Player controls */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            {playing ? (
              <button type="button" style={{ ...BIG_BUTTON, background: INK, color: "#fff" }} onClick={pause} data-testid="button-pause">
                <Pause size={22} /> Pause
              </button>
            ) : (
              <button type="button" style={{ ...BIG_BUTTON, background: INK, color: "#fff" }} onClick={() => play()} data-testid="button-play">
                <Play size={22} /> Play
              </button>
            )}
            <button type="button" style={BIG_BUTTON} onClick={() => seek(0)} data-testid="button-back-to-start">
              <SkipBack size={22} /> Back to start
            </button>
            <button
              type="button"
              style={{
                ...BIG_BUTTON,
                opacity: region ? 1 : 0.45,
                cursor: region ? "pointer" : "not-allowed",
                borderColor: loop ? GOLD : INK,
                background: loop ? "hsl(43, 60%, 92%)" : "#fff",
              }}
              disabled={!region}
              aria-pressed={loop}
              onClick={() => {
                if (!region) return;
                const next = !loop;
                setLoop(next);
                if (next) play(region.start);
              }}
              data-testid="button-loop"
            >
              <Repeat size={22} /> {loop ? "Looping" : "Loop"}
            </button>
            {region && (
              <button type="button" style={BIG_BUTTON} onClick={() => { setRegion(null); setLoop(false); }} data-testid="button-clear-selection">
                <X size={22} /> Clear selection
              </button>
            )}
            <span style={{ fontSize: 18, color: INK, marginLeft: "auto" }} className="tabular-nums" data-testid="text-playhead">
              {formatTime(time)} of {formatTime(duration)}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: INK_SOFT }}>
            {region
              ? `Selected: ${formatTime(region.start)} to ${formatTime(region.end)}. Press Loop to repeat it.`
              : "Click the waveform to jump to a moment. Drag across it to select a part, then press Loop."}
          </p>

          {/* Strongest moments */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }} data-testid="panel-strongest-moments">
            <p style={HEADING}>Strongest moments</p>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: INK_SOFT }}>
              For each measurement, the three stretches of the song where it was strongest. Press one to hear it.
            </p>
            {MOMENT_GROUPS.map((group) => (
              <div key={group.key}>
                <p style={{ margin: "0 0 6px", fontSize: 17, fontWeight: 700, color: INK }}>{group.title}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {timeline.moments[group.key].map((m, i) => (
                    <button
                      key={i}
                      type="button"
                      style={{ ...BIG_BUTTON, fontSize: 17, borderColor: GOLD }}
                      onClick={() => playMoment(m)}
                      data-testid={`button-moment-${group.key}-${i}`}
                    >
                      <Play size={18} /> {formatTime(m.start)} to {formatTime(m.end)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <span
      style={{
        display: "inline-flex",
        gap: 6,
        alignItems: "baseline",
        padding: "6px 12px",
        borderRadius: 999,
        border: `1px solid ${GOLD}`,
        background: "hsl(43, 60%, 97%)",
        fontSize: 16,
        color: INK,
      }}
      data-testid={`chip-${label.toLowerCase()}`}
    >
      <strong>{label}:</strong> {value}
    </span>
  );
}
