import { apiUrl } from "@/lib/api";
import { useCallback, useState, useRef } from "react";
import {
  useAppState,
  decrementTrial,
  isTrialExhausted,
  isClearSignalResult,
  DEFAULT_MIN_LISTEN_SECONDS,
  type ClearSignalResult,
} from "@/lib/appState";
import { Upload, Music } from "lucide-react";
import { PaywallGate } from "@/components/PaywallGate";
import { motion } from "framer-motion";

// ── How long the measuring screen stays up ───────────────────────────────────
// The server measures the WHOLE song, start to finish. The result is shown as
// soon as that is done, but never sooner than this floor, so a short file does
// not flash a result in a few seconds. Nothing is held back after that.
const MIN_LISTEN_SECONDS = DEFAULT_MIN_LISTEN_SECONDS;

// The server accepts files up to this size.
const MAX_FILE_MB = 50;

// Reads a track's duration from its audio metadata (HTML5 Audio element),
// resolving null if it can't be determined so callers can fall back to the floor.
function probeAudioDurationSeconds(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const probe = new Audio();
    const cleanup = () => {
      probe.removeEventListener("loadedmetadata", onLoaded);
      probe.removeEventListener("error", onError);
    };
    const onLoaded = () => {
      const duration = probe.duration;
      cleanup();
      resolve(isFinite(duration) && duration > 0 ? duration : null);
    };
    const onError = () => {
      cleanup();
      resolve(null);
    };
    probe.addEventListener("loadedmetadata", onLoaded);
    probe.addEventListener("error", onError);
    probe.src = url;
  });
}

const SERVICE_DOWN_MESSAGE =
  "The analysis service is not available right now. Please try again in a few minutes.";
const TOO_LARGE_MESSAGE = `That file is larger than ${MAX_FILE_MB} MB. Please use an MP3 or a shorter file.`;
const BUSY_MESSAGE =
  "Another song is being measured right now. Please wait a minute and try again.";
const UNREADABLE_MESSAGE =
  "That file could not be read as audio. Please try an MP3, WAV, M4A or FLAC file.";

// Each upload gets a number, so a result that arrives after the listener has
// gone back and started again is never shown against the wrong song.
let currentRun = 0;

export function UploadZone() {
  const {
    userName,
    setPhase,
    setResult,
    setSongFileName,
    setAudioFileUrl,
    setMinListenSeconds,
    serviceNotice,
    setServiceNotice,
    phase,
  } = useAppState();
  const [isDragging, setIsDragging] = useState(false);
  const [localNotice, setNotice] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [paywallOpen, setPaywallOpen] = useState(false);

  const notice = localNotice || serviceNotice;

  const handleFile = useCallback(
    async (file: File) => {
      // HARD GATE: analysis never starts without an actually submitted audio file.
      if (!file || file.size === 0) {
        setNotice("That file looks empty. Please choose a real audio file to analyze.");
        return;
      }
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        setNotice(TOO_LARGE_MESSAGE);
        return;
      }
      setNotice("");
      setServiceNotice("");
      if (isTrialExhausted()) { setPaywallOpen(true); return; }
      const run = ++currentRun;
      setResult(null);
      setSongFileName(file.name);
      const objectUrl = URL.createObjectURL(file);
      setAudioFileUrl(objectUrl);
      setMinListenSeconds(MIN_LISTEN_SECONDS);
      setPhase("listening");

      const formData = new FormData();
      formData.append("audio", file);

      const listeningStart = Date.now();

      // The result comes from the server's measurement of this file, or not at
      // all. There is no stand-in result.
      let result: ClearSignalResult | null = null;
      let failMessage = SERVICE_DOWN_MESSAGE;
      try {
        const response = await fetch(apiUrl("/api/analyze"), {
          method: "POST",
          body: formData,
        });
        if (response.ok) {
          const data: unknown = await response.json();
          if (isClearSignalResult(data)) result = data;
        } else if (response.status === 413) {
          failMessage = TOO_LARGE_MESSAGE;
        } else if (response.status === 429) {
          failMessage = BUSY_MESSAGE;
        } else if (response.status === 422) {
          failMessage = UNREADABLE_MESSAGE;
        }
      } catch {
        result = null;
      }

      const stillThisRun = () =>
        run === currentRun && useAppState.getState().phase === "listening";

      if (!result) {
        // Say plainly that it did not work and go back to the upload screen.
        if (stillThisRun()) {
          setAudioFileUrl(null);
          setSongFileName("");
          setServiceNotice(failMessage);
          setPhase("main");
        }
        return;
      }

      // A free use is only counted once a real result has come back.
      decrementTrial();
      if (run === currentRun) setResult(result);

      const minListenDurationMs = MIN_LISTEN_SECONDS * 1000;

      const elapsed = Date.now() - listeningStart;
      const remaining = minListenDurationMs - elapsed;
      if (remaining > 0) {
        await new Promise((r) => setTimeout(r, remaining));
      }

      if (stillThisRun()) setPhase("result");
    },
    [setPhase, setResult, setSongFileName, setAudioFileUrl, setMinListenSeconds, setServiceNotice]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("audio/")) {
        handleFile(file);
      } else {
        setNotice("That doesn't look like an audio file. Please drop an MP3, WAV, M4A, or FLAC.");
      }
    },
    [handleFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);
  const openFilePicker = () => fileInputRef.current?.click();
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  if (phase !== "main") return null;

  if (paywallOpen) return <PaywallGate onClose={() => setPaywallOpen(false)} />;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5, duration: 0.8 }}
      className="w-full max-w-sm mx-auto flex flex-col gap-3"
      style={{
        width: "100%",
        maxWidth: 384,
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <p
        className="text-center text-base"
        style={{
          textAlign: "center",
          fontSize: 17,
          margin: 0,
          color: "hsl(222, 20%, 15%)",
          fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
        }}
      >
        {userName ? `Upload a song, ${userName}.` : "Upload a song."}
      </p>

      {notice && (
        <p
          role="alert"
          style={{
            margin: 0,
            fontSize: 16,
            fontWeight: 700,
            lineHeight: 1.5,
            textAlign: "center",
            color: "hsl(161, 84%, 16%)",
            background: "hsl(152, 50%, 94%)",
            border: "1px solid #059669",
            boxShadow: "0 2px 10px rgba(5,150,105,0.14)",
            borderRadius: 6,
            padding: "8px 12px",
          }}
          data-testid="text-upload-notice"
        >
          {notice}
        </p>
      )}

      <div
        className="rounded-md p-5"
        style={{
          padding: 20,
          borderRadius: 6,
          background: "#ffffff",
          border: "1px solid hsl(220, 15%, 88%)",
          boxShadow: "0 8px 28px rgba(184,134,11,0.16)",
        }}
      >
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={openFilePicker}
            className="cursor-pointer rounded-md border-dashed border-2 p-8 flex flex-col items-center gap-4 transition-all duration-300"
            style={{
              cursor: "pointer",
              borderRadius: 6,
              borderWidth: 2,
              borderStyle: "dashed",
              padding: 28,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
              borderColor: isDragging
                ? "#059669"
                : "hsl(42, 70%, 60%)",
              background: isDragging ? "rgba(5, 150, 105, 0.06)" : "hsl(210, 20%, 98.5%)",
            }}
            data-testid="upload-zone"
          >
            <div
              className="flex items-center gap-3"
              style={{ display: "flex", alignItems: "center", gap: 12, color: "hsl(42, 95%, 38%)" }}
            >
              <Upload className="w-5 h-5" style={{ width: 22, height: 22 }} />
              <Music className="w-5 h-5" style={{ width: 22, height: 22 }} />
            </div>

            {/* The big Upload button — opens the file picker directly */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openFilePicker();
              }}
              style={{
                background: "#059669",
                color: "#ffffff",
                border: "1px solid #047857",
                borderRadius: 8,
                padding: "13px 26px",
                fontSize: 16,
                fontWeight: 800,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 10,
                boxShadow: "0 4px 16px rgba(5,150,105,0.35)",
              }}
              data-testid="button-upload-file"
            >
              <Upload style={{ width: 18, height: 18 }} />
              Upload a Song
            </button>

            <p
              className="font-serif text-center text-sm"
              style={{ textAlign: "center", fontSize: 15, margin: 0, color: "hsl(222, 12%, 30%)" }}
            >
              ...or drop your audio file here
            </p>
            <p className="text-xs" style={{ fontSize: 14, margin: 0, color: "hsl(222, 10%, 36%)" }}>
              MP3, WAV, M4A, FLAC accepted, up to {MAX_FILE_MB} MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              style={{ display: "none" }}
              onChange={handleInputChange}
              data-testid="input-file-upload"
            />
          </div>

        <p
          style={{
            margin: "14px 0 0",
            fontSize: 15,
            lineHeight: 1.5,
            textAlign: "center",
            color: "hsl(222, 12%, 30%)",
          }}
          data-testid="text-link-note"
        >
          Link analysis is coming later. For now, upload the audio file.
        </p>
      </div>
    </motion.div>
  );
}
