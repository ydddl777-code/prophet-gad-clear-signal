import { useEffect, useRef } from "react";
import { useAppState } from "@/lib/appState";
import { motion } from "framer-motion";
import { speakHuldah, playClip, stopClip, VOICE_CLIPS } from "@/lib/tts";
import { WaveBanner } from "@/components/WaveBanner";
import { NavArrows } from "@/components/NavArrows";

// Dec 7: carousel removed. One professional portrait of Prophet Gad.
const GAD_PORTRAIT = "/images/gad-headshot.jpg";

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";
const BG_COLOR = "hsl(210, 20%, 98.5%)";
const GOLD_DEEP = "#2f4a3a"; // Jan 1: calm green in place of gold
const GOLD_GRADIENT = "linear-gradient(135deg, #3d6350, #2f4a3a)";
const INK = "hsl(222, 20%, 12%)";
const BURGUNDY = "#3d5a48";

const HULDAH_GREETING =
  "Friend... stranger... welcome. " +
  "You have arrived at Clear Signal, a place of discernment, not judgment. " +
  "I am Huldah, and I am here to guide you. " +
  "Before we begin, how would you like to be addressed? " +
  "You are not required to share your name. " +
  "But if you do, your results will be prepared with that name. " +
  "When you are ready, press Enter.";

// Identical rendered size for both marks — lion and breastplate stay equal.
const MARK_STYLE: import("react").CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: "50%",
  objectFit: "cover",
  border: "2px solid #9bb8a3",
  boxShadow: "0 2px 10px rgba(47,74,58,0.28)",
  background: "#ffffff",
  display: "block",
};

function LionMark() {
  return <img src="/images/lion-logo.webp" alt="Lion of Judah" style={MARK_STYLE} />;
}

function BreastplateMark() {
  return <img src="/images/breastplate-logo.webp" alt="Twelve-stone breastplate" style={MARK_STYLE} />;
}

// One person on the landing page: a large office portrait with a bio box under it.
function PersonCard({
  image,
  alt,
  label,
  testId,
  imageTestId,
  children,
}: {
  image: string;
  alt: string;
  label: string;
  testId: string;
  imageTestId?: string;
  children: import("react").ReactNode;
}) {
  return (
    <div
      style={{
        flex: "1 1 300px",
        maxWidth: 400,
        minWidth: 0,
        background: "#ffffff",
        border: "1px solid hsl(220, 15%, 88%)",
        borderTop: "3px solid #4f7a5e",
        borderRadius: 8,
        overflow: "hidden",
        boxShadow: "0 8px 28px rgba(47,74,58,0.16)",
      }}
      data-testid={testId}
    >
      <img
        src={image}
        alt={alt}
        draggable={false}
        data-testid={imageTestId}
        style={{
          width: "100%",
          aspectRatio: "1 / 1",
          objectFit: "cover",
          objectPosition: "center 20%",
          display: "block",
        }}
      />
      <div style={{ padding: "14px 16px 16px" }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: GOLD_DEEP,
            marginBottom: 6,
          }}
        >
          {label}
        </div>
        <div
          style={{
            fontSize: 15,
            lineHeight: 1.6,
            fontStyle: "italic",
            color: BURGUNDY,
            margin: 0,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function GreetingFlow() {
  const { phase, setPhase, voiceEnabled } = useAppState();
  const greetedRef = useRef(false);

  // Prophet Gad's recorded welcome starts when the landing page opens.
  // Browsers do not let a page make sound until the visitor has clicked or
  // tapped somewhere, so if the first try is blocked, the welcome starts on
  // the visitor's first click or tap on this page instead.
  useEffect(() => {
    if (phase !== "greeting" || greetedRef.current || !voiceEnabled) return;
    greetedRef.current = true;

    const onLanding = () => useAppState.getState().phase === "greeting";
    let waitingForTap = false;
    const onFirstTap = () => {
      waitingForTap = false;
      if (onLanding()) playClip(VOICE_CLIPS.gadWelcome);
    };

    const timer = setTimeout(async () => {
      if (!onLanding()) return;
      const ok = await playClip(VOICE_CLIPS.gadWelcome);
      if (!ok && onLanding()) {
        waitingForTap = true;
        document.addEventListener("pointerdown", onFirstTap, { once: true });
      }
    }, 1200);

    return () => {
      clearTimeout(timer);
      if (waitingForTap) document.removeEventListener("pointerdown", onFirstTap);
    };
  }, [phase, voiceEnabled]);

  if (phase !== "greeting") return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      style={{
        background: BG_COLOR,
        backgroundImage: `
          radial-gradient(ellipse at 20% 20%, rgba(212,160,23,0.07) 0%, transparent 60%),
          radial-gradient(ellipse at 80% 80%, rgba(5,150,105,0.05) 0%, transparent 55%),
          radial-gradient(ellipse at 50% 100%, rgba(212,160,23,0.06) 0%, transparent 50%)
        `,
        fontFamily: ARIAL,
      }}
    >
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 16px",
          borderBottom: "2px solid #9bb8a3",
          background: "rgba(255,255,255,0.96)",
          backdropFilter: "blur(8px)",
          boxShadow: "0 2px 14px rgba(47,74,58,0.12)",
        }}
      >
        <div style={{ width: 44 }} />

        {/* Center block — title stays truly centered.
            Dec 7: the BETA badge is back beside the title until the real
            analyzer is live and checked. */}
        <div style={{ textAlign: "center", flex: 1, minWidth: 0 }}>
          <div style={{ position: "relative", display: "inline-block" }}>
            <h1
              style={{
                fontFamily: ARIAL,
                fontWeight: 800,
                fontSize: 30,
                letterSpacing: "0.08em",
                background: GOLD_GRADIENT,
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                WebkitTextFillColor: "transparent",
                color: GOLD_DEEP,
                
                margin: 0,
                lineHeight: 1.1,
              }}
            >
              Clear Signal
            </h1>
            <span
              data-testid="badge-beta"
              style={{
                position: "absolute",
                top: -2,
                left: "100%",
                marginLeft: 8,
                fontFamily: ARIAL,
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: "0.12em",
                color: "#ffffff",
                background: "#4f7a5e",
                borderRadius: 999,
                padding: "2px 8px",
              }}
            >
              BETA
            </span>
          </div>
          <p
            style={{
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#4f7a5e",
              fontFamily: ARIAL,
              margin: "3px 0 0",
            }}
          >
            Remnant Seed Labs presents · Music Discernment
          </p>
        </div>

        <div style={{ width: 44 }} />
      </div>

      <NavArrows onForward={() => { stopClip(); setPhase("name"); }} forwardLabel="Continue" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9 }}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
          padding: "24px 20px 40px",
          maxWidth: 1110,
          margin: "18px auto 28px",
          // thin gold line frame around the page content, as on the report
          border: "1px solid #cfdcc9",
          borderRadius: 10,
          background: "rgba(255,255,255,0.55)",
        }}
      >
        {/* Dec 8: two large office portraits side by side, each with a short
            bio box, in place of the small portrait and the thumbnail. */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: 22,
            width: "100%",
          }}
        >
          <PersonCard
            image="/images/gad-avatar.jpg"
            alt="AI Avatar Prophet Gad"
            label="AI Avatar · Prophet Gad"
            testId="gad-bio-card"
            imageTestId="img-gad-portrait"
          >
            &ldquo;Clear Signal is for anyone who wants to know what a song is doing before
            it comes into the house. It measures the sound itself and reports what it finds. What
            you listen to remains your choice.&rdquo;
            <button
              onClick={() => playClip(VOICE_CLIPS.gadWelcome)}
              style={{
                display: "block",
                marginTop: 10,
                background: "#ffffff",
                color: GOLD_DEEP,
                border: "1px solid #9bb8a3",
                borderRadius: 999,
                padding: "6px 14px",
                fontSize: 13,
                fontWeight: 800,
                fontStyle: "normal",
                letterSpacing: "0.04em",
                cursor: "pointer",
              }}
              data-testid="button-hear-welcome"
            >
              &#9654; Hear Prophet Gad&rsquo;s welcome
            </button>
          </PersonCard>

          <PersonCard
            image="/images/huldah-avatar.jpg"
            alt="AI Avatar Prophetess Huldah"
            label="AI Avatar · Prophetess Huldah"
            testId="huldah-greeting-card"
          >
            &ldquo;Welcome. You have arrived at Clear Signal, a place of discernment, not
            judgment. I am Huldah, and I am here to guide you.&rdquo;
          </PersonCard>
        </div>

        <WaveBanner maxWidth={1062} />

        <div
          style={{
            maxWidth: 760,
            width: "100%",
            background: "#ffffff",
            border: "1px solid hsl(220, 15%, 88%)",
            borderTop: "3px solid #4f7a5e",
            borderRadius: 8,
            padding: "16px 18px",
            boxShadow: "0 8px 28px rgba(47,74,58,0.16)",
          }}
          data-testid="what-clear-signal-does"
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: GOLD_DEEP,
              marginBottom: 10,
            }}
          >
            What Clear Signal Does
          </div>
          <ul
            style={{
              margin: 0,
              paddingLeft: 20,
              color: INK,
              fontSize: 15,
              lineHeight: 1.65,
              fontFamily: ARIAL,
            }}
          >
            <li style={{ marginBottom: 7 }}>
              It is a <strong>music awareness tool</strong> — upload any song and it measures the
              sound, usually in under a minute.
            </li>
            <li style={{ marginBottom: 7 }}>
              Measures <strong>repetition</strong> — how much the sound changes over time.
            </li>
            <li style={{ marginBottom: 7 }}>
              Measures <strong>dynamics</strong> — the natural rise and fall in loudness.
            </li>
            <li style={{ marginBottom: 7 }}>
              Measures the <strong>low-end</strong> — how much of the sound is deep bass. Tempo
              and key are reported as plain facts and are not scored.
            </li>
            <li style={{ marginBottom: 0 }}>
              Measures the <strong>sound itself</strong> — repetition, dynamics and low-end — and
              reports what it finds (0–100).
            </li>
          </ul>
        </div>

        <p
          style={{
            fontSize: 16,
            lineHeight: 1.8,
            textAlign: "justify",
            color: BURGUNDY,
            fontFamily: ARIAL,
            margin: 0,
            maxWidth: 760,
          }}
        >
          Clear Signal applies the same measurements to every song, across traditions, genres, and
          nations. It reports measured facts about the sound. It does not judge the artist or the
          message.
        </p>

        <button
          onClick={() => setPhase("name")}
          style={{
            background: GOLD_GRADIENT,
            color: "#ffffff",
            border: "1px solid #2f4a3a",
            borderRadius: 6,
            padding: "12px 22px",
            fontSize: 15,
            fontWeight: 800,
            letterSpacing: "0.04em",
            cursor: "pointer",
            boxShadow: "0 4px 16px rgba(47,74,58,0.35)",
          }}
          data-testid="button-start-greeting"
        >
          Begin Analysis
        </button>
      </motion.div>
    </div>
  );
}
