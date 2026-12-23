import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useAppState, type WordFlag } from "@/lib/appState";
import { audioManager } from "@/lib/audioManager";
import { stopAllSpeech } from "@/lib/tts";

// The second page: the song's words, written down from the voice part, with
// the words the check found marked. The music can score clear while the words
// do not, so this page says so plainly.

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";
const INK = "hsl(222, 20%, 15%)";
const INK_SOFT = "hsl(222, 12%, 30%)";
const GOLD_DEEP = "hsl(42, 95%, 36%)";
const BURGUNDY = "hsl(352, 70%, 33%)";
const MARK_BG = "hsl(352, 80%, 94%)";

const CARD_STYLE = {
  background: "#ffffff",
  border: "1px solid hsl(220, 15%, 88%)",
  borderTop: "3px solid hsl(42, 95%, 42%)",
  borderRadius: 8,
  boxShadow: "0 8px 28px rgba(184,134,11,0.12)",
  padding: 20,
};

function fmt(t: number | null): string {
  if (t === null || !isFinite(t)) return "";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Shows one line with its flagged words marked.
function MarkedLine({ text, flags }: { text: string; flags: WordFlag[] }) {
  if (flags.length === 0) return <>{text}</>;
  const words = flags.map((f) => f.word.toLowerCase());
  const pattern = new RegExp(
    `(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gi",
  );
  return (
    <>
      {text.split(pattern).map((piece, i) =>
        words.includes(piece.toLowerCase()) ? (
          <mark
            key={i}
            title={flags.find((f) => f.word.toLowerCase() === piece.toLowerCase())?.label}
            style={{ background: MARK_BG, color: BURGUNDY, fontWeight: 700, padding: "0 2px", borderRadius: 3 }}
          >
            {piece}
          </mark>
        ) : (
          <span key={i}>{piece}</span>
        ),
      )}
    </>
  );
}

export default function Words() {
  const { partsJob, audioFileUrl, result, songFileName } = useAppState();
  const [, navigate] = useLocation();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingLine, setPlayingLine] = useState<number | null>(null);

  const job = partsJob && partsJob.songUrl === audioFileUrl && partsJob.stage === "done" ? partsJob : null;

  // The song player for this page. It stops when the page changes.
  useEffect(() => {
    if (!audioFileUrl) return;
    const a = new Audio(audioFileUrl);
    audioRef.current = a;
    const stop = () => a.pause();
    window.addEventListener("pagehide", stop);
    window.addEventListener("popstate", stop);
    return () => {
      a.pause();
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("popstate", stop);
      audioRef.current = null;
      audioManager.resumeBackground();
    };
  }, [audioFileUrl]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const playFrom = (i: number, start: number | null, end: number | null) => {
    const a = audioRef.current;
    if (!a || start === null) return;
    if (playingLine === i && !a.paused) {
      a.pause();
      setPlayingLine(null);
      return;
    }
    stopAllSpeech();
    audioManager.pauseBackground();
    a.currentTime = start;
    a.play().catch(() => undefined);
    setPlayingLine(i);
    if (end !== null) {
      const stopAt = end;
      const tick = () => {
        if (!audioRef.current || audioRef.current.paused) return;
        if (audioRef.current.currentTime >= stopAt) {
          audioRef.current.pause();
          setPlayingLine(null);
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  };

  const back = () => navigate("/");

  const page = (children: ReactNode) => (
    <div className="min-h-screen chamber-bg" style={{ fontFamily: ARIAL, padding: "28px 16px 48px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column", gap: 18 }}>
        <button
          onClick={back}
          style={{
            alignSelf: "flex-start",
            background: "#ffffff",
            color: GOLD_DEEP,
            border: "1px solid hsl(42, 90%, 45%)",
            borderRadius: 999,
            padding: "6px 16px",
            fontSize: 14,
            fontWeight: 800,
            cursor: "pointer",
          }}
          data-testid="button-words-back"
        >
          ← Back to the result
        </button>
        {children}
      </div>
    </div>
  );

  if (!job || !job.lyrics || !job.words) {
    return page(
      <div style={CARD_STYLE}>
        <p style={{ margin: 0, fontSize: 17, color: INK }}>
          There are no words to show yet. Measure a song, then press &ldquo;Split into parts&rdquo; on
          the result page.
        </p>
      </div>,
    );
  }

  const { lines, language } = job.lyrics;
  const { flags, total } = job.words;
  const flagsByLine = new Map<number, WordFlag[]>();
  flags.forEach((f) => flagsByLine.set(f.lineIndex, [...(flagsByLine.get(f.lineIndex) || []), f]));
  const labels = Array.from(new Set(flags.map((f) => f.label)));
  const musicClear = result?.band === "CLEAR";

  let summary: string;
  if (total === 0) {
    summary = "The word check found nothing worth attention in these words.";
  } else if (musicClear) {
    summary = `The music measured clear, but the words have ${total} ${total === 1 ? "word" : "words"} worth attention.`;
  } else {
    summary = `The words have ${total} ${total === 1 ? "word" : "words"} worth attention.`;
  }

  return page(
    <>
      <div style={CARD_STYLE}>
        <p
          style={{
            margin: "0 0 6px",
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: GOLD_DEEP,
          }}
        >
          The words
        </p>
        <h1 style={{ margin: "0 0 10px", fontSize: 22, color: INK }}>{songFileName || "Your song"}</h1>
        <p
          style={{ margin: 0, fontSize: 18, fontWeight: 700, color: total > 0 ? BURGUNDY : INK }}
          data-testid="text-words-summary"
        >
          {summary}
        </p>
        {labels.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
            {labels.map((label) => {
              const n = flags.filter((f) => f.label === label).length;
              return (
                <span
                  key={label}
                  style={{
                    background: MARK_BG,
                    color: BURGUNDY,
                    borderRadius: 999,
                    padding: "4px 12px",
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                >
                  {label}: {n}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div style={CARD_STYLE} data-testid="list-lyrics">
        {lines.length === 0 ? (
          <p style={{ margin: 0, fontSize: 16, color: INK_SOFT }}>
            No words were heard in the voice part. The song may have no singing.
          </p>
        ) : (
          <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4 }}>
            {lines.map((line, i) => {
              const lineFlags = flagsByLine.get(i) || [];
              const canPlay = line.start !== null && !!audioFileUrl;
              return (
                <li
                  key={i}
                  onClick={() => canPlay && playFrom(i, line.start, line.end)}
                  style={{
                    display: "flex",
                    gap: 12,
                    padding: "6px 8px",
                    borderRadius: 6,
                    cursor: canPlay ? "pointer" : "default",
                    background: playingLine === i ? "hsl(200, 45%, 94%)" : lineFlags.length ? "hsl(352, 80%, 98%)" : "transparent",
                  }}
                  title={canPlay ? "Play this line" : undefined}
                >
                  <span style={{ minWidth: 44, fontSize: 13, color: INK_SOFT, paddingTop: 3 }}>
                    {playingLine === i ? "❚❚" : fmt(line.start)}
                  </span>
                  <span style={{ fontSize: 17, lineHeight: 1.55, color: INK }}>
                    <MarkedLine text={line.text} flags={lineFlags} />
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: INK_SOFT }}>
        The words were written down by machine from the voice part, so a word can be misheard. The
        check uses a list of words, so it can miss something and it can mark a word used in a good
        sense. Words the Holy Bible itself uses often, such as blood or the devil, are not marked.
        {language ? ` Language heard: ${language}.` : ""} Tap a line to hear it.
      </p>
    </>,
  );
}
