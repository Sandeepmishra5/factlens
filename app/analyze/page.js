"use client";

import { useState } from "react";
import { Upload, FileText, Link, Image, Youtube } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Navbar from "@/components/Navbar";
import AnalysisResults from "@/components/AnalysisResults";

const TABS = [
  { id: "video",   label: "Video",   icon: Upload  },
  { id: "text",    label: "Text",    icon: FileText },
  { id: "url",     label: "URL",     icon: Link     },
  { id: "image",   label: "Image",   icon: Image    },
  { id: "youtube", label: "YouTube", icon: Youtube  },
];

const STATUS_MESSAGES = {
  transcribing: "Transcribing audio with Whisper...",
  scraping:     "Fetching article from URL...",
  ocr:          "Extracting text from image (OCR)...",
  youtube:      "Downloading & transcribing YouTube video...",
  analyzing:    "Verifying claims against fact-check database...",
  complete:     "Analysis complete!",
  error:        "Something went wrong.",
};

export default function AnalyzePage() {
  const [tab, setTab]           = useState("video");
  const [file, setFile]         = useState(null);
  const [imageFile, setImage]   = useState(null);
  const [textInput, setText]    = useState("");
  const [urlInput, setUrl]      = useState("");
  const [ytUrl, setYtUrl]       = useState("");
  const [status, setStatus]     = useState("idle");
  const [results, setResults]   = useState(null);
  const [error, setError]       = useState(null);
  const [progress, setProgress] = useState(0);
  const [preview, setPreview]   = useState(null);

  const reset = () => { setStatus("idle"); setResults(null); setError(null); setProgress(0); };
  const handleTabChange = (t) => { setTab(t); reset(); setPreview(null); };

  const handleVideoChange = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith("video/")) { setFile(f); reset(); }
    else setError("Please select a valid video file.");
  };

  const handleImageChange = (e) => {
    const f = e.target.files[0];
    if (f && f.type.startsWith("image/")) { setImage(f); setPreview(URL.createObjectURL(f)); reset(); }
    else setError("Please select a valid image file.");
  };

  const analyzeText = async (text) => {
    setStatus("analyzing"); setProgress(70);
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error((await res.json()).error || "Analysis failed");
    const data = await res.json();
    setProgress(100); setStatus("complete"); setResults(data);
  };

  const handleVideoAnalysis = async () => {
    if (!file) return setError("Please select a video file.");
    reset();
    try {
      const formData = new FormData();
      formData.append("video", file);
      setStatus("transcribing"); setProgress(25);
      const r = await fetch("/api/transcribe", { method: "POST", body: formData });
      if (!r.ok) throw new Error((await r.json()).error || "Transcription failed");
      const { transcript } = await r.json();
      setProgress(50);
      await analyzeText(transcript);
    } catch (err) { setError(err.message); setStatus("error"); }
  };

  const handleTextAnalysis = async () => {
    if (!textInput.trim()) return setError("Please enter some text.");
    reset();
    try { await analyzeText(textInput.trim()); }
    catch (err) { setError(err.message); setStatus("error"); }
  };

  const handleUrlAnalysis = async () => {
    if (!urlInput.trim()) return setError("Please enter a URL.");
    if (!urlInput.startsWith("http")) return setError("URL must start with http:// or https://");
    reset();
    try {
      setStatus("scraping"); setProgress(30);
      const r = await fetch("/api/scrape", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput.trim() }),
      });
      if (!r.ok) throw new Error((await r.json()).error || "Could not fetch URL");
      const { text } = await r.json();
      setProgress(50);
      await analyzeText(text);
    } catch (err) { setError(err.message); setStatus("error"); }
  };

  const handleImageAnalysis = async () => {
    if (!imageFile) return setError("Please select an image.");
    reset();
    try {
      const formData = new FormData();
      formData.append("image", imageFile);
      setStatus("ocr"); setProgress(30);
      const r = await fetch("/api/ocr", { method: "POST", body: formData });
      if (!r.ok) throw new Error((await r.json()).error || "OCR failed");
      const { text } = await r.json();
      setProgress(50);
      await analyzeText(text);
    } catch (err) { setError(err.message); setStatus("error"); }
  };

  const handleYouTubeAnalysis = async () => {
    if (!ytUrl.trim()) return setError("Please enter a YouTube URL.");
    if (!ytUrl.includes("youtube.com") && !ytUrl.includes("youtu.be"))
      return setError("Only YouTube URLs are supported (youtube.com or youtu.be)");
    reset();
    try {
      setStatus("youtube"); setProgress(20);
      const r = await fetch("/api/youtube", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: ytUrl.trim() }),
      });
      if (!r.ok) throw new Error((await r.json()).error || "YouTube processing failed");
      const { transcript } = await r.json();
      setProgress(55);
      await analyzeText(transcript);
    } catch (err) { setError(err.message); setStatus("error"); }
  };

  const handlers = {
    video: handleVideoAnalysis, text: handleTextAnalysis,
    url: handleUrlAnalysis, image: handleImageAnalysis, youtube: handleYouTubeAnalysis,
  };

  const isProcessing = ["transcribing","scraping","ocr","analyzing","youtube"].includes(status);
  const canAnalyze = {
    video: !!file, text: !!textInput.trim(),
    url: !!urlInput.trim(), image: !!imageFile, youtube: !!ytUrl.trim(),
  }[tab];

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-grow py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white shadow-lg rounded-2xl p-8">

            <h1 className="text-3xl font-bold text-center text-gray-900 mb-1">Analyze Content</h1>
            <p className="text-center text-gray-400 text-sm mb-8">
              Video · Text · URL · Image · YouTube — FactLens verifies the claims in all of them.
            </p>

            {/* Tabs */}
            <div className="flex rounded-xl bg-gray-100 p-1 mb-8 gap-1">
              {TABS.map(({ id, label, icon: Icon }) => (
                <button key={id} onClick={() => handleTabChange(id)}
                  className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-medium transition-colors ${
                    tab === id ? "bg-white shadow text-blue-600" : "text-gray-500 hover:text-gray-700"
                  }`}>
                  <Icon className="w-3.5 h-3.5" />{label}
                </button>
              ))}
            </div>

            {/* Video */}
            {tab === "video" && (
              <div className="mb-6">
                <label htmlFor="video-upload" className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                  <Upload className="w-10 h-10 mb-3 text-gray-400" />
                  <p className="text-sm text-gray-500"><span className="font-semibold text-blue-600">Click to upload</span> or drag and drop</p>
                  <p className="text-xs text-gray-400 mt-1">MP4, MOV, AVI — max 200MB</p>
                  <input id="video-upload" type="file" accept="video/*" className="hidden" onChange={handleVideoChange} />
                </label>
                {file && <p className="mt-2 text-sm text-gray-500">{file.name} — {Math.round(file.size/1024/1024)} MB</p>}
              </div>
            )}

            {/* Text */}
            {tab === "text" && (
              <div className="mb-6">
                <textarea value={textInput} onChange={(e) => setText(e.target.value)}
                  placeholder="Paste a news article, claim, or any text you want to verify..."
                  className="w-full h-48 border border-gray-300 rounded-xl p-4 text-sm text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400" />
                <p className="text-xs text-gray-400 mt-1 text-right">{textInput.length} chars</p>
              </div>
            )}

            {/* URL */}
            {tab === "url" && (
              <div className="mb-6 space-y-3">
                <div className="flex">
                  <span className="flex items-center px-3 bg-gray-100 border border-r-0 border-gray-300 rounded-l-xl text-gray-400 text-sm">🔗</span>
                  <input type="url" value={urlInput} onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://timesofindia.com/article-url"
                    className="flex-1 border border-gray-300 rounded-r-xl px-4 py-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </div>
                <p className="text-xs text-gray-400">Paste any news article URL — FactLens will fetch and verify the claims.</p>
                <div className="flex flex-wrap gap-2">
                  {["https://www.thehindu.com","https://timesofindia.indiatimes.com","https://ndtv.com"].map((ex) => (
                    <button key={ex} onClick={() => setUrl(ex)} className="text-xs text-blue-500 bg-blue-50 px-2 py-1 rounded-md hover:underline">
                      {ex.replace("https://www.","").replace("https://","")}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Image */}
            {tab === "image" && (
              <div className="mb-6">
                <label htmlFor="image-upload" className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors overflow-hidden">
                  {preview
                    ? <img src={preview} alt="preview" className="h-full w-full object-contain p-2" />
                    : <><Image className="w-10 h-10 mb-3 text-gray-400" /><p className="text-sm text-gray-500"><span className="font-semibold text-blue-600">Click to upload</span> an image</p><p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP — max 10MB</p></>
                  }
                  <input id="image-upload" type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                </label>
                <p className="text-xs text-gray-400 mt-2">Upload a screenshot, news poster, or WhatsApp forward — FactLens reads and checks the facts.</p>
              </div>
            )}

            {/* YouTube */}
            {tab === "youtube" && (
              <div className="mb-6 space-y-3">
                <div className="flex">
                  <span className="flex items-center px-3 bg-red-50 border border-r-0 border-gray-300 rounded-l-xl text-red-500 text-sm">▶</span>
                  <input type="url" value={ytUrl} onChange={(e) => setYtUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="flex-1 border border-gray-300 rounded-r-xl px-4 py-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-400" />
                </div>
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-xs text-yellow-700 space-y-1">
                  <p className="font-medium">How it works:</p>
                  <p>1. FactLens downloads the audio from the YouTube video</p>
                  <p>2. Whisper AI transcribes the speech to text</p>
                  <p>3. Claims are extracted and verified against fact-check databases</p>
                </div>
                <p className="text-xs text-gray-400">⚠️ Only works with public YouTube videos. Processing may take 1-3 minutes for longer videos.</p>
              </div>
            )}

            {/* Error */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Progress */}
            {isProcessing && (
              <div className="mb-6">
                <p className="text-sm text-gray-500 mb-2">{STATUS_MESSAGES[status]}</p>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div className="bg-blue-500 h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}

            {/* Button */}
            <div className="flex justify-center">
              <button onClick={handlers[tab]} disabled={isProcessing || !canAnalyze}
                className={`px-10 py-3 rounded-xl font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-white ${
                  tab === "youtube" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"
                }`}>
                {isProcessing ? "Processing..." : "Analyze"}
              </button>
            </div>

            {results && <AnalysisResults results={results} />}
          </div>
        </div>
      </main>
    </div>
  );
}
