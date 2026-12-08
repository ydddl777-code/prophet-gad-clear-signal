import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { analyzeWithEngine, checkEngineHealth } from "./lib/clearSignalEngine";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Reports whether this server is up and whether the acoustic engine answers.
  app.get("/api/health", async (_req, res) => {
    const engine = await checkEngineHealth();
    res.json({ ok: true, engine });
  });

  // Real analysis only: the uploaded audio is measured by the acoustic engine.
  // If the engine cannot be reached we say so — we never invent a result.
  //
  // The engine measures one song at a time. Songs that arrive while it is busy
  // wait their turn here (a short line), instead of piling onto the engine and
  // failing. If the line is already long, the visitor is told to try again.
  let line: Promise<unknown> = Promise.resolve();
  let waiting = 0;
  const MAX_WAITING = 3;

  const uploadOne = upload.single("audio");
  app.post("/api/analyze", (req, res) => {
    uploadOne(req, res, async (uploadErr: any) => {
      if (uploadErr) {
        if (uploadErr?.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ error: "file_too_large" });
        }
        console.error("Upload failed:", uploadErr);
        return res.status(400).json({ error: "upload_failed" });
      }
      if (!req.file) {
        return res.status(400).json({ error: "No audio file provided" });
      }
      if (waiting >= MAX_WAITING) {
        return res.status(429).json({ error: "busy" });
      }
      waiting++;
      const file = req.file;
      const turn = line.then(() => analyzeWithEngine(file.buffer, file.originalname));
      line = turn.catch(() => undefined);
      try {
        res.json(await turn);
      } catch (err) {
        console.error("Analyze failed:", err);
        const text = String((err as Error)?.message || "");
        // The engine answers 4xx when it cannot read the file as audio.
        if (/engine responded 4\d\d/.test(text)) {
          return res.status(422).json({ error: "unreadable_audio" });
        }
        res.status(502).json({ error: "analysis_unavailable" });
      } finally {
        waiting--;
      }
    });
  });

  app.post("/api/tts/:character", async (req, res) => {
    const { character } = req.params;
    const { text } = req.body as { text: string };

    if (!text || typeof text !== "string") {
      return res.status(400).json({ error: "text is required" });
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId =
      character === "gad"
        ? process.env.ELEVENLABS_VOICE_GAD
        : process.env.ELEVENLABS_VOICE_HULDAH;

    if (!apiKey || !voiceId) {
      return res.status(503).json({ error: "ElevenLabs not configured" });
    }

    try {
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text,
            model_id: "eleven_multilingual_v2",
            voice_settings: {
              stability:        character === "gad" ? 0.85 : 0.65,
              similarity_boost: 0.80,
            },
          }),
        }
      );

      if (!response.ok) {
        const err = await response.text();
        console.error("ElevenLabs error:", err);
        // Pass on ElevenLabs' short reason code (never the key) so a failure
        // can be diagnosed from the outside.
        let reason = "";
        try {
          const d = JSON.parse(err)?.detail;
          reason = typeof d === "string" ? d : String(d?.status || d?.code || "");
        } catch {}
        return res.status(502).json({
          error: "TTS generation failed",
          upstreamStatus: response.status,
          reason: reason.slice(0, 80),
        });
      }

      const audioBuffer = await response.arrayBuffer();
      res.set("Content-Type", "audio/mpeg");
      res.set("Cache-Control", "no-store");
      res.send(Buffer.from(audioBuffer));
    } catch (err) {
      console.error("TTS fetch error:", err);
      res.status(500).json({ error: "TTS request failed" });
    }
  });

  return httpServer;
}
