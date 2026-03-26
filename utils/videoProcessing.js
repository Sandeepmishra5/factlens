// utils/videoProcessing.js
import { spawn } from "child_process";
import path from "path";

export async function transcribeVideo(videoPath) {
  console.log("Starting transcription for:", videoPath);

  return new Promise((resolve, reject) => {
    const pythonScript = path.join(process.cwd(), "transcribe_video.py");
    const pythonPath = process.env.PYTHON_PATH || "python3";

    const pythonProcess = spawn(pythonPath, [pythonScript, videoPath]);

    let transcriptData = "";
    let errorData = "";

    pythonProcess.stdout.on("data", (data) => {
      transcriptData += data.toString();
    });

    pythonProcess.stderr.on("data", (data) => {
      // Whisper logs progress to stderr — don't treat as fatal
      console.log("Whisper:", data.toString().trim());
      errorData += data.toString();
    });

    pythonProcess.on("error", (err) => {
      reject(new Error(`Could not start Python process: ${err.message}. Is python3 installed?`));
    });

    pythonProcess.on("close", (code) => {
      if (code === 0 && transcriptData.trim()) {
        resolve(transcriptData.trim());
      } else {
        reject(new Error(`Transcription failed (exit ${code}): ${errorData || "No output"}`));
      }
    });
  });
}
