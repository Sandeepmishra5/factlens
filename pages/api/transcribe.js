// pages/api/transcribe.js
import { IncomingForm } from "formidable";
import { promises as fs } from "fs";
import path from "path";
import os from "os";
import { PythonShell } from "python-shell";

export const config = { api: { bodyParser: false } };

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      uploadDir: os.tmpdir(),
      keepExtensions: true,
      maxFileSize: 200 * 1024 * 1024, // 200MB
    });
    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      else resolve({ fields, files });
    });
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  let videoPath = null;

  try {
    const { files } = await parseForm(req);
    const uploaded = Array.isArray(files.video) ? files.video[0] : files.video;

    if (!uploaded) {
      return res.status(400).json({ error: "No video file uploaded." });
    }

    videoPath = uploaded.filepath || uploaded.path;

    const scriptPath = path.join(process.cwd(), "transcribe_video.py");

    try {
      await fs.access(scriptPath);
    } catch {
      return res.status(500).json({ error: "Transcription script not found on server." });
    }

    const messages = await PythonShell.run(scriptPath, {
      mode: "text",
      pythonPath: process.env.PYTHON_PATH || "python3",
      args: [videoPath],
    });

    const transcript = messages.join(" ").trim();

    if (!transcript) {
      return res.status(422).json({ error: "No speech detected in the video." });
    }

    return res.status(200).json({ transcript });
  } catch (err) {
    console.error("Transcription error:", err.message);
    return res.status(500).json({ error: "Transcription failed: " + err.message });
  } finally {
    if (videoPath) {
      try { await fs.unlink(videoPath); } catch {}
    }
  }
}
