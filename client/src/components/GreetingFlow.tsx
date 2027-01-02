import { useEffect, useState } from "react";
import { useAppState } from "@/lib/appState";
import { playClip, speakHuldah, stopAllSpeech, VOICE_CLIPS } from "@/lib/tts";
import { BackButtons, BrandBanner, SiteLinks, leaveFrontPage } from "@/components/SiteFrame";
import { useLocation } from "wouter";
import { Play, Square } from "lucide-react";

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";

// One avatar: picture, label and name. With a clip, a Play button sits at the
// bottom of the picture. Nothing plays until it is pressed.
function AvatarCard({
  image,
  name,
  testId,
  playing,
  onToggle,
}: {
  image: string;
  name: string;
  testId: string;
  playing?: boolean;
  onToggle?: () => void;
}) {
  return (
    <div style={{ flex: "0 1 320px", minWidth: 0, textAlign: "center" }} data-testid={testId}>
      <div
        style={{
          position: "relative",
          borderRadius: 24,
          overflow: "hidden",
          boxShadow: "0 3px 12px rgba(47,74,58,0.22)",
          aspectRatio: "720 / 806",
        }}
      >
        <img
          src={image}
          alt={`AI Avatar ${name}`}
          draggable={false}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top", display: "block" }}
        />
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-label={`${playing ? "Stop" : "Play"} ${name}'s greeting`}
            data-testid={`button-play-${testId}`}
            style={{
              position: "absolute",
              left: "50%",
              bottom: 16,
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: 10,
              background: "#ffffff",
              color: "#2f4a3a",
              border: "none",
              borderRadius: 999,
              padding: "12px 26px",
              fontFamily: ARIAL,
              fontSize: 20,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 2px 10px rgba(18,36,26,0.35)",
            }}
          >
            {playing ? (
              <Square style={{ width: 18, height: 18 }} fill="currentColor" aria-hidden="true" />
            ) : (
              <Play style={{ width: 20, height: 20 }} fill="currentColor" aria-hidden="true" />
            )}
            {playing ? "Stop" : "Play"}
          </button>
        )}
      </div>
      <p style={{ margin: "18px 0 0", fontSize: 22, fontWeight: 700, color: "#4f7a5e", lineHeight: 1.2 }}>AI Avatar</p>
      <p style={{ margin: "2px 0 0", fontSize: 32, fontWeight: 700, color: "#2f4a3a", lineHeight: 1.2 }}>{name}</p>
    </div>
  );
}

export function GreetingFlow() {
  const { phase, setPhase, voiceEnabled } = useAppState();
  const [, navigate] = useLocation();
  const [gadPlaying, setGadPlaying] = useState(false);

  // Leaving the front page stops the greeting.
  useEffect(() => {
    if (phase !== "greeting") setGadPlaying(false);
  }, [phase]);

  if (phase !== "greeting") return null;

  const toggleGad = () => {
    if (gadPlaying) {
      stopAllSpeech();
      setGadPlaying(false);
      return;
    }
    setGadPlaying(true);
    const done = () => setGadPlaying(false);
    playClip(VOICE_CLIPS.gadWelcome, done).then((ok) => {
      if (!ok) done();
    });
  };

  const begin = () => {
    // Jan 2 2027, bare bones: straight to the upload page. The step that asked
    // for a name first (NameFlow) is kept in the code.
    stopAllSpeech();
    setPhase("main");
    if (voiceEnabled) {
      playClip(VOICE_CLIPS.huldahUpload).then((ok) => {
        if (!ok) speakHuldah("Welcome. Upload a song and Clear Signal will measure it.");
      });
    }
  };

  return (
    <div className="relative z-50 min-h-screen overflow-x-clip" style={{ background: "#f9fbf7", fontFamily: ARIAL }}>
      <BackButtons
        onBack={() => {
          stopAllSpeech();
          leaveFrontPage();
        }}
      />
      <BrandBanner
        appName="Clear Signal"
        tagline="Music Discernment for All Nations"
        picture="/images/meadow-banner.jpg"
      />

      <main
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "44px 20px 52px",
          maxWidth: 1100,
          margin: "0 auto",
        }}
      >
        <button
          type="button"
          onClick={begin}
          style={{
            background: "#4f7a5e",
            color: "#ffffff",
            border: "none",
            borderRadius: 999,
            padding: "20px 54px",
            fontFamily: ARIAL,
            fontSize: 28,
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(47,74,58,0.30)",
          }}
          data-testid="button-start-greeting"
        >
          Check a Song
        </button>

        <p style={{ margin: "22px 0 0", fontSize: 22, lineHeight: 1.45, color: "#2f4a3a", textAlign: "center", maxWidth: 720 }}>
          Upload any song. We measure the sound and show you what we find.
        </p>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            columnGap: 130,
            rowGap: 48,
            width: "100%",
            marginTop: 52,
          }}
        >
          <AvatarCard
            image="/images/gad-avatar.jpg"
            name="Prophet Gad"
            testId="gad-bio-card"
            playing={gadPlaying}
            onToggle={toggleGad}
          />
          <AvatarCard image="/images/huldah-avatar.jpg" name="Prophetess Huldah" testId="huldah-greeting-card" />
        </div>

        <a
          href="https://square.link/u/CBQCQPfp"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "inline-block",
            marginTop: 56,
            background: "#4f7a5e",
            color: "#ffffff",
            borderRadius: 999,
            padding: "20px 48px",
            fontFamily: ARIAL,
            fontSize: 24,
            lineHeight: 1.33,
            fontWeight: 700,
            textAlign: "center",
            textDecoration: "none",
            boxShadow: "0 4px 14px rgba(47,74,58,0.30)",
          }}
          data-testid="link-support"
        >
          Support the Outreach
        </a>

        <div style={{ marginTop: 56, width: "100%" }}>
          <SiteLinks here="Clear Signal" />
        </div>
      </main>

      <footer
        style={{
          borderTop: "1px solid #dfe3d4",
          padding: "24px 16px 30px",
          textAlign: "center",
          fontSize: 17,
          color: "#3a5c47",
        }}
      >
        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            navigate("/about");
          }}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            fontFamily: ARIAL,
            fontSize: 17,
            fontWeight: 700,
            color: "#2f4a3a",
            textDecoration: "underline",
            textUnderlineOffset: 4,
            cursor: "pointer",
          }}
          data-testid="button-front-about"
        >
          About the Analysis
        </button>
        <span style={{ margin: "0 12px" }}>&middot;</span>
        <span>&copy; 2027 Remnant Seed Labs LLC</span>
      </footer>
    </div>
  );
}
