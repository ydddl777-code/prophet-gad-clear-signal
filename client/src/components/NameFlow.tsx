import { useEffect, useRef, useState } from "react";
import { useAppState } from "@/lib/appState";
import { motion } from "framer-motion";
import { speakHuldah, speakElevenLabs, speakBrowser, playClip, VOICE_CLIPS } from "@/lib/tts";
import { PageNav } from "@/components/PageNav";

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
      <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
        <PageNav onBack={() => setPhase("greeting")} />
      </div>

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
          fontSize: 16,
          fontWeight: 700,
          letterSpacing: "0.08em",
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
          fontSize: "clamp(1.6rem, 5vw, 2rem)",
          color: "#2f4a3a",
          fontFamily: ARIAL,
          fontWeight: 700,
          letterSpacing: 0,
          margin: 0,
          textAlign: "center",
          lineHeight: 1.3,
        }}>
          What would you like us to call you?
        </h2>

        <p style={{
          fontSize: 19,
          lineHeight: 1.5,
          textAlign: "center",
          color: "#3a5c47",
          fontFamily: ARIAL,
          margin: 0,
          maxWidth: 360,
        }}>
          Share your name and we will put it on your results.
        </p>

        <p style={{
          fontSize: 17,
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
            fontSize: 20,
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
            fontSize: 20,
            fontWeight: 700,
            border: "1px solid #3a5c47",
            borderRadius: 999,
            padding: "14px 44px",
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
            fontSize: 18,
          }}
          data-testid="button-skip-name"
        >
          Skip — enter without a name
        </button>
      </motion.div>
    </div>
  );
}
