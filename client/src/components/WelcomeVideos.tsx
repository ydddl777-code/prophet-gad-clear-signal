import { useEffect, useRef, useState } from "react";
import { audioManager } from "@/lib/audioManager";
import { stopAllSpeech } from "@/lib/tts";

// The video player on the landing page: Prophet Gad's welcome and Prophetess
// Huldah's introduction. Until the videos are made, the files are missing and
// the player says the video is coming soon; the words are shown below it.
//
// To add the real videos, put them in client/public/video/ with these names.
// Any sound stops when the visitor leaves the landing page.

const ARIAL = "Arial, 'Helvetica Neue', Helvetica, sans-serif";
const GOLD_DEEP = "hsl(42, 95%, 36%)";
const INK = "hsl(222, 20%, 12%)";
const INK_SOFT = "hsl(222, 12%, 32%)";

export const WELCOME_VIDEOS = [
  {
    key: "gad",
    tab: "Prophet Gad’s welcome",
    src: "/video/gad-welcome.mp4",
    poster: "/images/gad-office.jpg",
    // About 30 seconds, spoken slowly.
    script:
      "Peace be unto you. I am Prophet Gad, and welcome to Clear Signal. " +
      "The Holy Bible says, “Ye are all the children of light.” So here, nothing is hidden. " +
      "Bring a song, and Clear Signal measures what the sound is doing: the repetition, " +
      "the rise and fall, the weight of the bass. It can split the voice from the music and " +
      "set the words in the light. “Prove all things; hold fast that which is good.” " +
      "The choice remains yours.",
  },
  {
    key: "huldah",
    tab: "Prophetess Huldah’s introduction",
    src: "/video/huldah-intro.mp4",
    poster: "/images/huldah-office.jpg",
    script:
      "Welcome, friend. I am Prophetess Huldah, and I will walk with you through Clear Signal. " +
      "This is a place of discernment, not judgment. Upload a song, and I will guide you step " +
      "by step while it is measured. When the result comes, you can hear the voice alone, the " +
      "music alone, and read the words. The Holy Bible says, “Walk as children of light.” " +
      "Take what you learn, weigh it, and choose what enters your home.",
  },
] as const;

export function WelcomeVideos() {
  const [which, setWhich] = useState(0);
  const [missing, setMissing] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const v = WELCOME_VIDEOS[which];

  // Stop the sound whenever the visitor leaves this page.
  useEffect(() => {
    const stop = () => videoRef.current?.pause();
    const onHide = () => {
      if (document.hidden) stop();
    };
    window.addEventListener("pagehide", stop);
    window.addEventListener("popstate", stop);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      stop();
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("popstate", stop);
      document.removeEventListener("visibilitychange", onHide);
      audioManager.resumeBackground();
    };
  }, []);

  const choose = (i: number) => {
    videoRef.current?.pause();
    setWhich(i);
  };

  const tabStyle = (active: boolean) => ({
    background: active ? "#ffffff" : "transparent",
    color: active ? GOLD_DEEP : INK_SOFT,
    border: "none",
    borderBottom: active ? `3px solid ${GOLD_DEEP}` : "3px solid transparent",
    padding: "10px 14px",
    fontSize: 14,
    fontWeight: 800,
    letterSpacing: "0.04em",
    cursor: "pointer",
    fontFamily: ARIAL,
  });

  return (
    <div
      style={{
        maxWidth: 760,
        width: "100%",
        background: "#ffffff",
        border: "1px solid hsl(42, 80%, 52%)",
        borderRadius: 10,
        overflow: "hidden",
        boxShadow: "0 8px 28px rgba(184,134,11,0.14)",
      }}
      data-testid="welcome-videos"
    >
      <div style={{ display: "flex", borderBottom: "1px solid hsl(220, 15%, 90%)", background: "hsl(210, 20%, 98.5%)" }}>
        {WELCOME_VIDEOS.map((item, i) => (
          <button key={item.key} style={tabStyle(i === which)} onClick={() => choose(i)} data-testid={`tab-video-${item.key}`}>
            {item.tab}
          </button>
        ))}
      </div>

      <div style={{ position: "relative", background: "#ffffff" }}>
        <video
          key={v.key}
          ref={videoRef}
          src={v.src}
          poster={v.poster}
          controls={!missing[v.key]}
          playsInline
          preload="metadata"
          onError={() => setMissing((m) => ({ ...m, [v.key]: true }))}
          onPlay={() => {
            stopAllSpeech();
            audioManager.pauseBackground();
          }}
          onPause={() => audioManager.resumeBackground()}
          onEnded={() => audioManager.resumeBackground()}
          style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", display: "block", background: "#ffffff" }}
          data-testid={`video-${v.key}`}
        />
        {missing[v.key] && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "center",
              padding: 16,
              background: "linear-gradient(to top, rgba(255,255,255,0.92), rgba(255,255,255,0) 45%)",
            }}
          >
            <span
              style={{
                background: "#ffffff",
                border: `1px solid ${GOLD_DEEP}`,
                color: GOLD_DEEP,
                borderRadius: 999,
                padding: "6px 16px",
                fontSize: 14,
                fontWeight: 800,
                fontFamily: ARIAL,
              }}
            >
              Video coming soon
            </span>
          </div>
        )}
      </div>

      <details style={{ padding: "10px 16px 14px", fontFamily: ARIAL }}>
        <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 800, color: GOLD_DEEP, letterSpacing: "0.06em" }}>
          Read the words
        </summary>
        <p style={{ margin: "8px 0 0", fontSize: 15, lineHeight: 1.65, color: INK }}>{v.script}</p>
      </details>
    </div>
  );
}
