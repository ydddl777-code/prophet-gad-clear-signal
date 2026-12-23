import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { analyzeWithEngine, checkEngineHealth } from "./lib/clearSignalEngine";
import { falConfigured } from "./lib/fal";
import { getJob, runningJobs, startPartsJob } from "./lib/partsJobs";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const uploadOne = upload.single("audio");

  // Reports whether this server is up and whether the acoustic engine answers.
  app.get("/api/health", async (_req, res) => {
    const engine = await checkEngineHealth();
    res.json({ ok: true, engine, parts: falConfigured() });
  });

  // ── Split into parts (fal.ai) ───────────────────────────────────────────
  // Each split costs real money on the fal.ai account, so there are limits:
  // a few per visitor per day, a cap for the whole site per day, and at most
  // two running at once. The caps can be changed with PARTS_PER_VISITOR_DAY
  // and PARTS_PER_DAY in the server's environment.
  const perVisitor = Math.max(1, parseInt(process.env.PARTS_PER_VISITOR_DAY || "5", 10) || 5);
  const perDay = Math.max(1, parseInt(process.env.PARTS_PER_DAY || "40", 10) || 40);
  let dayKey = "";
  let dayCount = 0;
  const visitorCounts = new Map<string, number>();
  const today = () => new Date().toISOString().slice(0, 10);
  const visitorOf = (req: import("express").Request) =>
    String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "")
      .split(",")[0]
      .trim();

  app.post("/api/parts", (req, res) => {
    uploadOne(req, res, async (uploadErr: any) => {
      if (uploadErr) {
        if (uploadErr?.code === "LIMIT_FILE_SIZE") {
          return res.status(413).json({ error: "file_too_large" });
        }
        return res.status(400).json({ error: "upload_failed" });
      }
      if (!req.file) return res.status(400).json({ error: "No audio file provided" });
      if (!falConfigured()) return res.status(503).json({ error: "not_configured" });

      if (dayKey !== today()) {
        dayKey = today();
        dayCount = 0;
        visitorCounts.clear();
      }
      const who = visitorOf(req);
      if (dayCount >= perDay || (visitorCounts.get(who) || 0) >= perVisitor) {
        return res.status(429).json({ error: "daily_limit" });
      }
      if (runningJobs() >= 2) return res.status(429).json({ error: "busy" });

      dayCount++;
      visitorCounts.set(who, (visitorCounts.get(who) || 0) + 1);
      const seconds = parseFloat(String((req.body as any)?.seconds || "")) || undefined;
      const job = startPartsJob(req.file.buffer, req.file.originalname, req.file.mimetype, seconds);
      res.status(202).json({ id: job.id, stage: job.stage });
    });
  });

  app.get("/api/parts/:id", (req, res) => {
    const job = getJob(String(req.params.id));
    if (!job) return res.status(404).json({ error: "not_found" });
    res.set("Cache-Control", "no-store");
    res.json(job);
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
