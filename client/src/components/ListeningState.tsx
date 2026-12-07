import { useState, useEffect, useRef } from "react";
import { useAppState, DEFAULT_MIN_LISTEN_SECONDS } from "@/lib/appState";
import { motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { speakHuldah } from "@/lib/tts";

const STATUS_MESSAGES = [
  "Measuring the tempo...",
  "Measuring repetition...",
  "Measuring the rise and fall in loudness...",
  "Measuring the low-end...",
  "Finding the key...",
  "Putting the measurements together...",
];

// The visible timer mirrors the actual enforced minimum listening duration
// (max(45s, 25% of track length), capped at 120s) set by UploadZone via
// setMinListenSeconds, so the progress bar always finishes right as the
// result becomes available.

// A moving line shown while the song plays. It is decoration only: it is not
// a reading of the song or of the listener.
function useWaveCanvas(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  elapsed: number,
  totalDuration: number
) {
  const animFrameRef = useRef<number>(0);
  const offsetRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = () => {
      const w = canvas.width / window.devicePixelRatio;
      const h = canvas.height / window.devicePixelRatio;
      ctx.clearRect(0, 0, w, h);

      offsetRef.current += 1.2;

      const progress = elapsed / totalDuration;
      const amp = h * 0.26 * (0.45 + progress * 0.55);

      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(5, 150, 105, 0.6)";
      for (let x = 0; x <= w; x += 1) {
        const wave1 = Math.sin((x + offsetRef.current) * 0.045) * amp;
        const wave2 = Math.sin((x + offsetRef.current * 0.7) * 0.0675) * amp * 0.4;
        const wave3 = Math.sin((x + offsetRef.current * 1.3) * 0.027) * amp * 0.3;
        const y = h / 2 + wave1 + wave2 + wave3;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      const scanX = (offsetRef.current * 1.5) % w;
      const gradient = ctx.createLinearGradient(scanX - 30, 0, scanX + 30, 0);
      gradient.addColorStop(0, "rgba(184,134,11,0)");
      gradient.addColorStop(0.5, "rgba(184,134,11,0.07)");
      gradient.addColorStop(1, "rgba(184,134,11,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(scanX - 30, 0, 60, h);

      animFrameRef.current = requestAnimationFrame(draw);
    };

    animFrameRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [canvasRef, elapsed, totalDuration]);
}

export function ListeningState() {
  const { phase, songFileName, audioFileUrl, voiceEnabled, minListenSeconds, result } = useAppState();
  const totalDuration = minListenSeconds || DEFAULT_MIN_LISTEN_SECONDS;
  const [elapsed, setElapsed] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [statusIndex, setStatusIndex] = useState(0);
  const hudlahSpokenRef = useRef(false);

  useWaveCanvas(canvasRef, elapsed, totalDuration);

  useEffect(() => {
    if (phase !== "listening") {
      setElapsed(0);
      setStatusIndex(0);
      hudlahSpokenRef.current = false;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      return;
    }

    if (audioFileUrl) {
      const audio = new Audio(audioFileUrl);
      audio.volume = 1.0;
      audio.loop = true;
      audioRef.current = audio;
      audio.play().catch(() => {});

      const stopTimer = setTimeout(() => {
        audio.pause();
      }, totalDuration * 1000);

      return () => {
        clearTimeout(stopTimer);
        audio.pause();
      };
    }
  }, [phase, audioFileUrl, totalDuration]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    if (phase !== "listening") {
      setElapsed(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsed((prev) => Math.min(prev + 1, totalDuration));
    }, 1000);

    return () => clearInterval(interval);
  }, [phase, totalDuration]);

  useEffect(() => {
    if (phase !== "listening") return;
    const rotateInterval = setInterval(() => {
      setStatusIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 8000);
    return () => clearInterval(rotateInterval);
  }, [phase]);

  useEffect(() => {
    if (
      phase === "listening" &&
      elapsed === 45 &&
      voiceEnabled &&
      !hudlahSpokenRef.current
    ) {
      hudlahSpokenRef.current = true;
      speakHuldah("Your song is being measured. The results are almost ready.");
    }
  }, [elapsed, phase, voiceEnabled]);

  if (phase !== "listening") return null;

  const progress = (elapsed / totalDuration) * 100;
  const minutesLeft = Math.floor((totalDuration - elapsed) / 60);
  const secondsLeft = (totalDuration - elapsed) % 60;
  const timeLabel =
    elapsed < totalDuration
      ? `${minutesLeft}:${String(secondsLeft).padStart(2, "0")} remaining`
      : "Almost done...";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center gap-4 w-full max-w-sm mx-auto"
    >
      <div className="flex flex-col items-center gap-1">
        <p
          className="font-serif text-xl tracking-wide"
          style={{ color: "hsl(42, 95%, 34%)", fontWeight: 700 }}
          data-testid="text-listening"
        >
          Measuring the sound.
        </p>
        <div className="flex items-center gap-2">
          <p className="text-base text-muted-foreground truncate max-w-[240px]">
            {songFileName}
          </p>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setIsMuted(!isMuted)}
            className="text-muted-foreground"
            data-testid="button-mute-playback"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>

      <div className="w-full max-w-[260px] flex flex-col items-center gap-2">
        <div
          className="w-full h-1 rounded-full"
          style={{ background: "hsl(220, 15%, 90%)" }}
        >
          <motion.div
            className="h-full rounded-full"
            style={{
              background: "linear-gradient(90deg, hsl(45, 95%, 50%), hsl(38, 90%, 42%))",
              boxShadow: "0 0 8px rgba(184,134,11,0.45)",
            }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        <p
          className="text-base tabular-nums"
          style={{ color: "hsl(222, 10%, 34%)" }}
          data-testid="text-timer"
        >
          {timeLabel}
        </p>
      </div>

      <div
        className="w-full relative rounded-md overflow-hidden"
        style={{
          height: "90px",
          border: "1px solid hsl(220, 15%, 88%)",
          borderTop: "2px solid #059669",
          background: "#ffffff",
          boxShadow: "0 8px 24px rgba(5,150,105,0.12)",
        }}
        data-testid="wave-canvas"
      >
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>

      <motion.p
        key={result ? "done" : statusIndex}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.6 }}
        className="text-base text-center"
        style={{ color: "hsl(222, 20%, 20%)" }}
        data-testid="text-status-message"
      >
        {result
          ? "The measuring is finished. Your results will show when the timer ends."
          : STATUS_MESSAGES[statusIndex]}
      </motion.p>

      <p
        className="text-sm text-center"
        style={{ color: "hsl(222, 10%, 36%)" }}
      >
        The moving line is decoration only. The measuring is done on your audio file.
      </p>
    </motion.div>
  );
}
