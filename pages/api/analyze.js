// pages/api/analyze.js
// Receives transcript or raw text, splits into sentences,
// sends each to the Python Flask backend, and returns all results.

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000";

function splitIntoSentences(text) {
  // Split on sentence-ending punctuation, filter out empties and very short fragments
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 15); // skip fragments too short to be claims
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const input = (req.body?.text || req.body?.transcript || req.body?.claim || "").trim();

  if (!input) {
    return res.status(400).json({ error: "No text provided for analysis." });
  }

  const sentences = splitIntoSentences(input);

  if (sentences.length === 0) {
    return res.status(400).json({ error: "Could not extract any sentences from the input." });
  }

  try {
    // Analyze each sentence against the Python backend
    const results = await Promise.all(
      sentences.map(async (sentence) => {
        try {
          const response = await fetch(`${BACKEND_URL}/analyze`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ claim: sentence }),
          });

          if (!response.ok) {
            return { text: sentence, error: "Backend analysis failed for this sentence." };
          }

          const data = await response.json();
          return { text: sentence, ...data };
        } catch {
          return { text: sentence, error: "Could not reach analysis service." };
        }
      })
    );

    // Only return sentences that got a real verdict (skip unverifiable noise)
    const filtered = results.filter((r) => !r.error);
    return res.status(200).json({ lines: results, summary: filtered });
  } catch (err) {
    console.error("Analyze API error:", err.message);
    return res.status(500).json({ error: "Analysis service error: " + err.message });
  }
}
