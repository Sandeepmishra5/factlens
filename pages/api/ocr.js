// pages/api/ocr.js
// Accepts an image upload, saves it, runs Tesseract OCR via Python, returns extracted text.

import { IncomingForm } from "formidable";
import { promises as fs } from "fs";
import os from "os";
import { PythonShell } from "python-shell";
import path from "path";

export const config = { api: { bodyParser: false } };

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      uploadDir: os.tmpdir(),
      keepExtensions: true,
      maxFileSize: 10 * 1024 * 1024, // 10MB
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

  let imagePath = null;

  try {
    const { files } = await parseForm(req);
    const uploaded = Array.isArray(files.image) ? files.image[0] : files.image;

    if (!uploaded) {
      return res.status(400).json({ error: "No image file uploaded." });
    }

    imagePath = uploaded.filepath || uploaded.path;

    const scriptPath = path.join(process.cwd(), "ocr_image.py");

    try {
      await fs.access(scriptPath);
    } catch {
      return res.status(500).json({ error: "OCR script not found on server." });
    }

    const messages = await PythonShell.run(scriptPath, {
      mode: "text",
      pythonPath: process.env.PYTHON_PATH || "python3",
      args: [imagePath],
    });

    const text = messages.join(" ").trim();

    if (!text || text.length < 10) {
      return res.status(422).json({ error: "No text detected in the image." });
    }

    return res.status(200).json({ text });
  } catch (err) {
    console.error("OCR error:", err.message);
    return res.status(500).json({ error: "OCR failed: " + err.message });
  } finally {
    if (imagePath) {
      try { await fs.unlink(imagePath); } catch {}
    }
  }
}
