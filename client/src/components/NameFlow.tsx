import { useEffect, useRef, useState } from "react";
import { useAppState } from "@/lib/appState";
import { motion } from "framer-motion";
import { speakHuldah, speakElevenLabs, speakBrowser, playClip, VOICE_CLIPS } from "@/lib/tts";
import { NavArrows } from "@/components/NavArrows";

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

export function NameFlow() {
  const { phase, setPhase, setUserName, voiceEnabled } = useAppState();
  const [nameInput, setNameInput] = useState("");
  const hasGuided = useRef(false);

  // Huldah's fixed guide greeting (HeyGen render) when her page opens.
  useEffect(() => {
    if (phase === "name" && voiceEnabled && !hasGuided.current) {
      hasGuided.current = true;
      playClip(VOICE_CLIPS.huldahGuide);
    }
    if (phase !== "name") hasGuided.current = false;
  }, [phase, voiceEnabled]);

  const handleContinue = async () => {
    const name = nameInput.trim();
    // Change page first (that stops Huldah's guide), then speak.
    setPhase("main");
    if (name) {
      setUserName(name);
      if (voiceEnabled) {
        const greeting = `Welcome, ${name}. Upload a song and Clear Signal will measure it.`;
        const audio = await speakElevenLabs(greeting, "gad");
        if (!audio) speakBrowser(greeting, { rate: 0.78, pitch: 0.55 });
      }
    } else {
      if (voiceEnabled) {
        playClip(VOICE_CLIPS.huldahUpload).then((ok) => {
          if (!ok) speakHuldah("Welcome. Upload a song and Clear Signal will measure it.");
        });
      }
    }
  };

  const handleSkip = () => {
    setPhase("main");
    if (voiceEnabled) {
      playClip(VOICE_CLIPS.huldahUpload).then((ok) => {
        if (!ok) speakHuldah("Welcome. Upload a song and Clear Signal will measure it.");
      });
    }
  };

  if (phase !== "name") return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{
        background: "#f4f7f1",
        backgroundImage: `
          radial-gradient(ellipse at 30% 30%, rgba(79,122,94,0.07) 0%, transparent 60%),
          radial-gradient(ellipse at 75% 70%, rgba(47,74,58,0.05) 0%, transparent 55%),
          radial-gradient(ellipse at 50% 100%, rgba(79,122,94,0.06) 0%, transparent 50%)
        `,
        fontFamily: ARIAL,
      }}
    >
      <NavArrows
        onBack={() => setPhase("greeting")}
        onForward={() => setPhase("main")}
        backLabel="Back to welcome"
        forwardLabel="Skip to the analysis"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center gap-5 max-w-sm w-full px-6"
      >
        {/* Accent line */}
        <div style={{
          width: 48,
          height: 2,
          borderRadius: 1,
          background: "linear-gradient(90deg, transparent, #4f7a5e, transparent)",
        }} />

        {/* Huldah label */}
        <p style={{
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.28em",
          textTransform: "uppercase",
          color: "#2f4a3a",
          fontFamily: ARIAL,
          margin: 0,
          textAlign: "center",
        }}>
          Prophetess Huldah — Your Guide
        </p>

        {/* Question */}
        <h2 style={{
          fontSize: "clamp(1.15rem, 4vw, 1.5rem)",
          color: "#2f4a3a",
          fontFamily: ARIAL,
          fontWeight: 700,
          letterSpacing: "0.04em",
          margin: 0,
          textAlign: "center",
          lineHeight: 1.3,
        }}>
          What would you like us to call you?
        </h2>

        <p style={{
          fontSize: 14,
          lineHeight: 1.55,
          textAlign: "center",
          color: "#3a5c47",
          fontFamily: ARIAL,
          margin: 0,
          maxWidth: 280,
        }}>
          Share your name and we will put it on your results.
        </p>

        <p style={{
          fontSize: 12,
          color: "#3a5c47",
          fontFamily: ARIAL,
          margin: 0,
          textAlign: "center",
        }}>
          Optional — you may skip at any time.
        </p>

        {/* Divider */}
        <div style={{
          width: "100%",
          height: 1,
          background: "linear-gradient(90deg, transparent, rgba(79,122,94,0.5), transparent)",
        }} />

        {/* Input */}
        <input
          type="text"
          placeholder="Your name..."
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleContinue()}
          style={{
            width: "100%",
            background: "#ffffff",
            border: "1px solid #cfdcc9",
            borderRadius: 6,
            padding: "10px 16px",
            textAlign: "center",
            fontSize: 15,
            color: "#24382c",
            fontFamily: ARIAL,
            outline: "none",
            boxShadow: "0 2px 10px rgba(79,122,94,0.10)",
          }}
          autoFocus
          data-testid="input-name"
        />

        {/* Continue button — GREEN to match Enter */}
        <button
          onClick={handleContinue}
          style={{
            background: "#4f7a5e",
            color: "#ffffff",
            fontFamily: ARIAL,
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            border: "1px solid #3a5c47",
            borderRadius: 20,
            padding: "0.55rem 2.4rem",
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(47,74,58,0.32)",
          }}
          data-testid="button-continue"
        >
          {nameInput.trim() ? "Let the Prophet know" : "Continue"}
        </button>

        {/* Skip */}
        <button
          onClick={handleSkip}
          style={{
            color: "#3a5c47",
            background: "none",
            border: "none",
            cursor: "pointer",
            textDecoration: "underline",
            textDecorationColor: "#9bb8a3",
            fontFamily: ARIAL,
            fontSize: 13,
          }}
          data-testid="button-skip-name"
        >
          Skip — enter without a name
        </button>
      </motion.div>
    </div>
  );
}
