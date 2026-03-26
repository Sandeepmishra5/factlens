// pages/api/youtube.js
// Sends a YouTube URL to the Python backend which uses yt-dlp + Whisper

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { url } = req.body;
  if (!url) return res.status(400).json({ error: "No URL provided" });
  if (!url.includes("youtube.com") && !url.includes("youtu.be")) {
    return res.status(400).json({ error: "Only YouTube URLs are supported" });
  }

  try {
    const r = await fetch(`${BACKEND_URL}/youtube`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });

    if (!r.ok) {
      const err = await r.json();
      return res.status(r.status).json({ error: err.error || "YouTube processing failed" });
    }

    const data = await r.json();
    return res.status(200).json(data);
  } catch (err) {
    return res.status(503).json({ error: "Could not reach backend: " + err.message });
  }
}
