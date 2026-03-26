"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

const VideoUploader = ({ onUpload }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith("video/")) {
      setSelectedFile(file);
      setError(null);
    } else {
      setError("Please select a valid video file.");
    }
  };

  const handleUpload = () => {
    if (selectedFile) {
      onUpload(selectedFile);
    } else {
      setError("Please select a file first.");
    }
  };

  return (
    <div className="space-y-4">
      <label
        htmlFor="video-upload"
        className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <Upload className="w-8 h-8 mb-2 text-gray-400" />
        <p className="text-sm text-gray-500">
          <span className="font-semibold text-blue-600">Click to upload</span> or drag and drop
        </p>
        <p className="text-xs text-gray-400 mt-1">MP4, MOV, AVI</p>
        <input id="video-upload" type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
      </label>

      {selectedFile && (
        <p className="text-sm text-gray-600">{selectedFile.name} — {Math.round(selectedFile.size / 1024 / 1024)} MB</p>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        onClick={handleUpload}
        disabled={!selectedFile}
        className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Upload Video
      </button>
    </div>
  );
};

export default VideoUploader;
