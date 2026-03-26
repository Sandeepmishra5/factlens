import os
import re
import subprocess
import tempfile
import requests
import numpy as np
from flask import Flask, request, jsonify
from sentence_transformers import SentenceTransformer, util

app = Flask(__name__)

GOOGLE_API_KEY = os.environ.get("GOOGLE_API_KEY", "")
FACTCHECK_URL  = "https://factchecktools.googleapis.com/v1alpha1/claims:search"
WIKIDATA_API   = "https://www.wikidata.org/w/api.php"
WIKI_SEARCH    = "https://en.wikipedia.org/w/api.php"
WIKI_SUMMARY   = "https://en.wikipedia.org/api/rest_v1/page/summary/"

model = SentenceTransformer("all-MiniLM-L6-v2")

VERDICT_SCORE_MAP = {
    "true": 1.0,
    "mostly true": 0.85,
    "half true": 0.65,
    "partially true": 0.65,
    "mixture": 0.55,
    "misleading": 0.3,
    "mostly false": 0.2,
    "false": 0.0,
    "pants on fire": 0.0,
    "incorrect": 0.0,
    "no evidence": 0.1,
    "unverified": 0.4,
    "disputed": 0.35,
}

def verdict_to_score(rating: str) -> float:
    normalized = rating.lower().strip()
    for key, score in VERDICT_SCORE_MAP.items():
        if key in normalized:
            return score
    return 0.5


# ── Wikidata structured fact lookup ─────────────────────────────────────────

def search_wikidata(query: str) -> str | None:
    """Search Wikidata for an entity and return its description."""
    try:
        params = {
            "action": "wbsearchentities",
            "search": query,
            "language": "en",
            "format": "json",
            "limit": 3,
        }
        r = requests.get(WIKIDATA_API, params=params, timeout=8)
        results = r.json().get("search", [])
        if not results:
            return None
        # Return label + description of top result
        top = results[0]
        label = top.get("label", "")
        desc  = top.get("description", "")
        if label and desc:
            return f"{label}: {desc}"
        return None
    except Exception:
        return None


def verify_with_wikidata(claim: str) -> dict | None:
    """Use Wikidata as primary structured knowledge source."""
    fact = search_wikidata(claim)
    if not fact:
        return None

    claim_emb = model.encode(claim, convert_to_tensor=True)
    fact_emb  = model.encode(fact,  convert_to_tensor=True)
    similarity = util.pytorch_cos_sim(claim_emb, fact_emb).item()

    if similarity < 0.30:
        return None

    # Lexical overlap check
    claim_words = set(claim.lower().split())
    fact_words  = set(fact.lower().split())
    overlap = len(claim_words & fact_words) / max(len(claim_words), 1)

    confidence = min(int(similarity * 100), 92)

    if overlap > 0.35 and similarity > 0.40:
        alert = "True"
        confidence = min(confidence + 8, 92)
    elif similarity > 0.30:
        alert = "Partially True"
    else:
        return None

    return {
        "alert": alert,
        "confidence": confidence,
        "summary": fact,
        "verdict_label": "Wikidata (structured knowledge base)",
        "source": f"https://www.wikidata.org/w/index.php?search={requests.utils.quote(claim)}",
        "publisher": "Wikidata",
    }


# ── Wikipedia fallback (secondary) ──────────────────────────────────────────

def verify_with_wikipedia(claim: str) -> dict | None:
    """Wikipedia as secondary fallback for scientific/general claims."""
    try:
        search_r = requests.get(WIKI_SEARCH, params={
            "action": "query", "list": "search",
            "srsearch": claim, "format": "json", "srlimit": 2,
        }, timeout=8)
        results = search_r.json().get("query", {}).get("search", [])
        if not results:
            return None

        title = results[0]["title"]
        summ_r = requests.get(f"{WIKI_SUMMARY}{requests.utils.quote(title)}", timeout=8)
        if summ_r.status_code != 200:
            return None
        data    = summ_r.json()
        extract = data.get("extract", "")
        if not extract or len(extract) < 40:
            return None

        claim_emb = model.encode(claim,          convert_to_tensor=True)
        wiki_emb  = model.encode(extract[:500],  convert_to_tensor=True)
        similarity = util.pytorch_cos_sim(claim_emb, wiki_emb).item()

        if similarity < 0.28:
            return None

        claim_words = set(claim.lower().split())
        wiki_words  = set(extract.lower().split())
        overlap = len(claim_words & wiki_words) / max(len(claim_words), 1)
        confidence  = min(int(similarity * 100), 88)

        if overlap > 0.40 and similarity > 0.35:
            alert = "True"
        elif similarity > 0.28:
            alert = "Partially True"
        else:
            return None

        page_url = data.get("content_urls", {}).get("desktop", {}).get("page", "")
        return {
            "alert": alert,
            "confidence": confidence,
            "summary": extract[:220] + "...",
            "verdict_label": "Wikipedia (reference only — may not reflect latest edits)",
            "source": page_url,
            "publisher": "Wikipedia",
        }
    except Exception:
        return None


# ── Google Fact Check API ────────────────────────────────────────────────────

def fetch_fact_checks(query: str) -> list:
    if not GOOGLE_API_KEY:
        return []
    try:
        r = requests.get(FACTCHECK_URL, params={
            "query": query, "key": GOOGLE_API_KEY, "languageCode": "en"
        }, timeout=10)
        r.raise_for_status()
        results = []
        for claim in r.json().get("claims", []):
            review = claim.get("claimReview", [{}])[0]
            results.append({
                "text":      claim.get("text", ""),
                "verdict":   review.get("textualRating", "Unknown"),
                "source":    review.get("url", ""),
                "publisher": review.get("publisher", {}).get("name", "Unknown"),
            })
        return results
    except Exception:
        return []


# ── Core claim processor ─────────────────────────────────────────────────────

def process_claim(claim: str) -> dict:
    """
    Verification pipeline (priority order):
    1. Google Fact Check API  — news/political claims
    2. Wikidata               — structured entity facts
    3. Wikipedia              — general knowledge fallback
    4. Unverifiable           — if nothing found
    """
    # Step 1: Google Fact Check
    fact_results = fetch_fact_checks(claim)

    if fact_results:
        claim_emb = model.encode(claim, convert_to_tensor=True)
        scored = []
        for fact in fact_results:
            fact_emb   = model.encode(fact["text"], convert_to_tensor=True)
            similarity = util.pytorch_cos_sim(claim_emb, fact_emb).item()
            truth      = verdict_to_score(fact["verdict"])
            scored.append((fact, similarity, truth, similarity * truth))

        scored.sort(key=lambda x: x[3], reverse=True)
        best_fact, best_sim, best_truth, _ = scored[0]
        top_sims   = [s[1] for s in scored[:3]]
        confidence = min(int(np.mean(top_sims) * 100), 99)

        if best_sim >= 0.30:
            if best_truth >= 0.85:   alert = "True"
            elif best_truth >= 0.60: alert = "Partially True"
            elif best_truth >= 0.35: alert = "Misleading"
            else:                    alert = "False"
        else:
            alert      = "Unverifiable"
            confidence = max(confidence - 20, 0)

        return {
            "alert": alert, "confidence": confidence,
            "summary": best_fact["text"],
            "verdict_label": best_fact["verdict"],
            "source": best_fact["source"],
            "publisher": best_fact["publisher"],
        }

    # Step 2: Wikidata
    wikidata_result = verify_with_wikidata(claim)
    if wikidata_result:
        return wikidata_result

    # Step 3: Wikipedia
    wiki_result = verify_with_wikipedia(claim)
    if wiki_result:
        return wiki_result

    # Step 4: Unverifiable
    return {
        "alert": "Unverifiable", "confidence": 0,
        "summary": "No matching fact-checks or knowledge base entries found for this claim.",
        "source": None, "publisher": None,
    }


# ── YouTube download + transcribe ────────────────────────────────────────────

def download_and_transcribe_youtube(url: str) -> str:
    """Download audio from YouTube URL and transcribe with Whisper."""
    import whisper
    with tempfile.TemporaryDirectory() as tmpdir:
        audio_path = os.path.join(tmpdir, "audio.mp3")
        result = subprocess.run(
            ["yt-dlp", "-x", "--audio-format", "mp3",
             "--no-playlist", "-o", audio_path, url],
            capture_output=True, text=True, timeout=120
        )
        if result.returncode != 0:
            raise Exception(f"yt-dlp failed: {result.stderr[:300]}")

        # Find the actual output file (yt-dlp may add extension)
        files = [f for f in os.listdir(tmpdir) if f.endswith(".mp3")]
        if not files:
            raise Exception("Audio file not found after download")

        whisper_model = whisper.load_model("base")
        transcript    = whisper_model.transcribe(
            os.path.join(tmpdir, files[0]), fp16=False
        )
        return transcript["text"].strip()


@app.route("/youtube", methods=["POST"])
def youtube_route():
    data = request.get_json(force=True)
    url  = (data.get("url") or "").strip()
    if not url:
        return jsonify({"error": "No URL provided"}), 400
    if "youtube.com" not in url and "youtu.be" not in url:
        return jsonify({"error": "Only YouTube URLs are supported"}), 400
    try:
        transcript = download_and_transcribe_youtube(url)
        if not transcript:
            return jsonify({"error": "No speech detected in video"}), 422
        return jsonify({"transcript": transcript})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


# ── Flask routes ─────────────────────────────────────────────────────────────

@app.route("/analyze", methods=["POST"])
def analyze():
    data  = request.get_json(force=True)
    claim = (data.get("claim") or data.get("text") or "").strip()
    if not claim:
        return jsonify({"error": "No claim provided"}), 400
    return jsonify(process_claim(claim))


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "FactLens backend"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
