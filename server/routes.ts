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
  app.post("/api/analyze", upload.single("audio"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No audio file provided" });
    }
    try {
      const result = await analyzeWithEngine(
        req.file.buffer,
        req.file.originalname,
      );
      res.json(result);
    } catch (err) {
      console.error("Analyze failed:", err);
      res.status(502).json({ error: "analysis_unavailable" });
    }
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
