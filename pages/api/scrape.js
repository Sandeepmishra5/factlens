// pages/api/scrape.js
// Fetches a news article URL and extracts clean readable text from it.

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { url } = req.body;
  if (!url || !url.startsWith("http")) {
    return res.status(400).json({ error: "Please provide a valid URL starting with http." });
  }

  try {
    // Fetch the raw HTML
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(15000), // 15s timeout
    });

    if (!response.ok) {
      return res.status(422).json({ error: `Could not fetch URL (HTTP ${response.status})` });
    }

    const html = await response.text();

    // Extract readable text — strip all HTML tags and collapse whitespace
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, "")   // remove scripts
      .replace(/<style[\s\S]*?<\/style>/gi, "")      // remove styles
      .replace(/<[^>]+>/g, " ")                       // strip all tags
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/\s{2,}/g, " ")                        // collapse whitespace
      .trim();

    if (text.length < 100) {
      return res.status(422).json({
        error: "Could not extract enough text from this URL. The page may require JavaScript to load.",
      });
    }

    // Return first 5000 chars — enough for claim extraction without being too slow
    return res.status(200).json({ text: text.slice(0, 5000), url });
  } catch (err) {
    if (err.name === "TimeoutError") {
      return res.status(504).json({ error: "Request timed out. The URL took too long to respond." });
    }
    return res.status(500).json({ error: "Failed to fetch URL: " + err.message });
  }
}
