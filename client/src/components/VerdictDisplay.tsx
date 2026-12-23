import { useEffect, useRef } from "react";
import { useAppState, type Measure } from "@/lib/appState";
import { BAND_INFO, RESULT_FOOTNOTE } from "@/lib/bands";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { RotateCcw, Download, HeartHandshake, BookOpen, ExternalLink } from "lucide-react";
import { generateCertificate } from "@/lib/certificate";
import { speakElevenLabs, speakBrowser } from "@/lib/tts";
import { gadReading } from "@/lib/reading";
import { ListeningDesk } from "@/components/ListeningDesk";
import { PartsPanel } from "@/components/PartsPanel";

const INK = "hsl(222, 20%, 15%)";
const INK_SOFT = "hsl(222, 12%, 30%)";
const TRACK = "hsl(220, 15%, 90%)";
// One calm colour for every measurement bar: a bar shows an amount, not a grade.
const BAR = "hsl(200, 45%, 36%)";

const CARD_STYLE = {
  background: "#ffffff",
  border: "1px solid hsl(220, 15%, 88%)",
  borderRadius: 8,
  boxShadow: "0 8px 28px rgba(184,134,11,0.12)",
  padding: 20,
  textAlign: "left" as const,
};

const HEADING_STYLE = {
  margin: 0,
  fontSize: 15,
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  color: INK_SOFT,
};

function clampScore(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

function Bar({ value, color, height = 10 }: { value: number; color: string; height?: number }) {
  return (
    <div
      style={{ width: "100%", height, borderRadius: height, background: TRACK, overflow: "hidden" }}
      aria-hidden="true"
    >
      <motion.div
        style={{ height: "100%", borderRadius: height, background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
    </div>
  );
}

function MeasureRow({ measure }: { measure: Measure }) {
  const scored = measure.score >= 0;
  const score = clampScore(measure.score);

  return (
    <li style={{ display: "flex", flexDirection: "column", gap: 6 }} data-testid="measure-row">
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
        <span style={{ fontSize: 17, fontWeight: 700, color: INK }}>{measure.label}</span>
        <span
          style={{
            fontSize: 16,
            fontWeight: scored ? 700 : 400,
            fontStyle: scored ? "normal" : "italic",
            color: scored ? INK : INK_SOFT,
            whiteSpace: "nowrap",
          }}
          className="tabular-nums"
        >
          {scored ? `${score} out of 100` : "Information only"}
        </span>
      </div>
      {scored && <Bar value={score} color={BAR} />}
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: INK_SOFT }}>{measure.detail}</p>
    </li>
  );
}

function FindingList({ title, items, testId }: { title: string; items: string[]; testId: string }) {
  if (!items || items.length === 0) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }} data-testid={testId}>
      <p style={HEADING_STYLE}>{title}</p>
      <ul style={{ margin: 0, paddingLeft: 22, listStyle: "disc", display: "flex", flexDirection: "column", gap: 6 }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: 16, lineHeight: 1.5, color: INK }}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function VerdictDisplay() {
  const { phase, result, userName, setPhase, setResult, voiceEnabled } = useAppState();
  const hasSpoken = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (phase !== "result" || !result || hasSpoken.current || !voiceEnabled) return;
    hasSpoken.current = true;

    const timer = setTimeout(async () => {
      // Prophet Gad reads out the same words that are shown on the screen.
      const text = gadReading(result, userName).join(" ");

      const elevenLabsAudio = await speakElevenLabs(text, "gad");
      if (elevenLabsAudio) {
        audioRef.current = elevenLabsAudio;
      } else {
        speakBrowser(text, { rate: 0.75, pitch: 0.6 });
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [phase, result, voiceEnabled]);

  useEffect(() => {
    if (phase !== "result") {
      hasSpoken.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
  }, [phase]);

  if (phase !== "result" || !result) return null;

  const band = BAND_INFO[result.band];
  const score = clampScore(result.signalScore);
  const hasFindings =
    result.flags.length > 0 || result.cautions.length > 0 || result.notes.length > 0;

  const handleDownloadReport = () => {
    generateCertificate(userName, result);
  };

  const handleTryAgain = () => {
    window.speechSynthesis?.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setResult(null);
    setPhase("main");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
      className="flex flex-col gap-5 w-full max-w-3xl mx-auto"
      style={{ alignSelf: "center" }}
      data-testid="panel-result"
    >
      {/* Song, band and score */}
      <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: 18 }}>
        <div>
          <p style={HEADING_STYLE}>{userName ? `Results for ${userName}` : "Results"}</p>
          <p
            style={{ margin: "4px 0 0", fontSize: 17, color: INK, overflowWrap: "anywhere" }}
            data-testid="text-song-name"
          >
            Song: {result.songName}
          </p>
        </div>

        <div
          style={{
            background: band.tint,
            border: `1px solid ${band.border}`,
            borderLeft: `6px solid ${band.color}`,
            borderRadius: 8,
            padding: "14px 16px",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 32,
              lineHeight: 1.15,
              fontWeight: 800,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
              color: band.color,
            }}
            data-testid="text-band"
          >
            {band.title}
          </p>
          <p style={{ margin: "6px 0 0", fontSize: 17, lineHeight: 1.5, color: INK }} data-testid="text-band-sentence">
            {band.sentence}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12 }}>
            <p style={HEADING_STYLE}>Signal score</p>
            <p style={{ margin: 0, color: INK, whiteSpace: "nowrap" }} className="tabular-nums" data-testid="text-signal-score">
              <span style={{ fontSize: 34, fontWeight: 800, lineHeight: 1 }}>{score}</span>
              <span style={{ fontSize: 17 }}> out of 100</span>
            </p>
          </div>
          <Bar value={score} color={band.color} height={14} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, color: INK_SOFT }}>
            <span>0</span>
            <span>100</span>
          </div>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: INK_SOFT }}>
            A higher score means a clearer signal.
          </p>
        </div>
      </div>

      {/* Prophet Gad's reading — the same words he speaks */}
      <div
        style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: 8 }}
        data-testid="panel-gad-reading"
      >
        <p style={HEADING_STYLE}>Prophet Gad&rsquo;s reading</p>
        {gadReading(result, userName).map((line, i) => (
          <p key={i} style={{ margin: 0, fontSize: 17, lineHeight: 1.55, color: INK }}>
            {line}
          </p>
        ))}
      </div>

      {/* The listening desk: waveform, lanes and strongest moments */}
      <ListeningDesk result={result} />

      {/* Split into parts: voice, music and the words */}
      <PartsPanel />

      {/* The measurements */}
      <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: 16 }}>
        <p style={HEADING_STYLE}>What was measured</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 18 }}>
          {result.measures.map((measure) => (
            <MeasureRow key={measure.label} measure={measure} />
          ))}
        </ul>
      </div>

      {/* Flags, cautions and notes — each shown only when it has something in it */}
      {hasFindings && (
        <div style={{ ...CARD_STYLE, display: "flex", flexDirection: "column", gap: 18 }}>
          <FindingList title="Flags" items={result.flags} testId="list-flags" />
          <FindingList title="Cautions" items={result.cautions} testId="list-cautions" />
          <FindingList title="Notes" items={result.notes} testId="list-notes" />
        </div>
      )}

      <p
        style={{ margin: 0, fontSize: 15, lineHeight: 1.5, textAlign: "center", color: INK_SOFT }}
        data-testid="text-result-footnote"
      >
        {RESULT_FOOTNOTE}
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
        <Button
          onClick={handleDownloadReport}
          className="text-base px-6 py-5 gap-2"
          style={{
            background: "linear-gradient(135deg, hsl(45, 95%, 50%), hsl(38, 90%, 42%))",
            color: "hsl(222, 30%, 8%)",
            border: "1px solid hsl(42, 90%, 34%)",
          }}
          data-testid="button-download-report"
        >
          <Download className="w-4 h-4" />
          Download report
        </Button>
        <Button
          variant="outline"
          onClick={handleTryAgain}
          className="text-base px-6 py-5 gap-2"
          data-testid="button-try-again"
        >
          <RotateCcw className="w-4 h-4" />
          Measure another song
        </Button>
      </div>

      {/* The open door — a warm funnel to the wider ministry */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="w-full rounded-md p-5 flex flex-col gap-3"
        style={{
          background: "#ffffff",
          border: "1px solid hsl(220, 15%, 88%)",
          borderTop: "3px solid hsl(42, 95%, 42%)",
          boxShadow: "0 8px 28px rgba(184,134,11,0.16)",
          textAlign: "left",
        }}
        data-testid="panel-open-door"
      >
        <p
          className="text-center"
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textAlign: "center",
            color: "hsl(42, 95%, 34%)",
          }}
        >
          The door is open
        </p>
        <p
          style={{
            margin: "4px 0 0",
            fontSize: 14,
            textAlign: "center",
            color: "hsl(222, 10%, 36%)",
          }}
        >
          These rooms open in a new tab &mdash; Clear Signal stays right here for you.
        </p>
        <a
          href="https://pgfc.ai"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-md p-3"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 14px",
            borderRadius: 6,
            background: "hsl(210, 20%, 98.5%)",
            border: "1px solid hsl(220, 15%, 90%)",
            borderLeft: "3px solid #059669",
            textDecoration: "none",
            boxShadow: "0 2px 10px rgba(5,150,105,0.12)",
          }}
          data-testid="link-portal-pgfc"
        >
          <HeartHandshake style={{ width: 22, height: 22, color: "#059669", flexShrink: 0 }} />
          <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "hsl(222, 20%, 15%)" }}>
              Want prayer? Talk to the prophet
            </span>
            <span style={{ fontSize: 12, color: "hsl(222, 10%, 36%)" }}>
              Fervent Counsel · pgfc.ai
            </span>
          </span>
          <ExternalLink style={{ width: 14, height: 14, color: "hsl(222, 10%, 38%)", marginLeft: "auto", flexShrink: 0 }} />
        </a>
        <a
          href="https://pgdd.ai"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-md p-3"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 14px",
            borderRadius: 6,
            background: "hsl(210, 20%, 98.5%)",
            border: "1px solid hsl(220, 15%, 90%)",
            borderLeft: "3px solid #059669",
            textDecoration: "none",
            boxShadow: "0 2px 10px rgba(5,150,105,0.12)",
          }}
          data-testid="link-portal-pgdd"
        >
          <BookOpen style={{ width: 22, height: 22, color: "#059669", flexShrink: 0 }} />
          <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: "hsl(222, 20%, 15%)" }}>
              Have a Bible question — any question?
            </span>
            <span style={{ fontSize: 12, color: "hsl(222, 10%, 36%)" }}>
              Ask it · pgdd.ai
            </span>
          </span>
          <ExternalLink style={{ width: 14, height: 14, color: "hsl(222, 10%, 38%)", marginLeft: "auto", flexShrink: 0 }} />
        </a>
      </motion.div>
    </motion.div>
  );
}
