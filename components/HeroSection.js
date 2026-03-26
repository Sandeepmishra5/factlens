"use client";

import { useRouter } from "next/navigation";
import { CheckIcon } from "lucide-react";
import Link from "next/link";

export default function HeroSection() {
  const router = useRouter();

  return (
    <div className="relative bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="relative z-10 pb-8 bg-white sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32">
          <main className="mt-10 mx-auto max-w-7xl px-4 sm:mt-12 sm:px-6 md:mt-16 lg:mt-20 lg:px-8 xl:mt-28">
            <div className="sm:text-center lg:text-left">
              <h1 className="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
                <span className="block xl:inline">AI-Powered Fact</span>{" "}
                <span className="block text-blue-600 xl:inline">Verification Platform</span>
              </h1>
              <p className="mt-3 text-base text-gray-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                Instantly detect and flag misinformation in videos, live broadcasts,
                and news articles — powered by AI and verified fact-check databases.
              </p>

              <div className="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start gap-3">
                <button
                  onClick={() => router.push("/analyze")}
                  className="w-full sm:w-auto flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 md:py-4 md:text-lg md:px-10 transition-colors"
                >
                  Analyze Content
                </button>
                <Link
                  href="/how-it-works"
                  className="mt-3 sm:mt-0 w-full sm:w-auto flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 md:py-4 md:text-lg md:px-10 transition-colors"
                >
                  Learn More
                </Link>
              </div>

              <div className="mt-8 space-y-2">
                {[
                  "AI-Powered Verification with sentence-transformers",
                  "Real-Time Analysis via Google Fact Check API",
                  "Video transcription with OpenAI Whisper",
                ].map((point) => (
                  <div key={point} className="flex items-center gap-2">
                    <CheckIcon className="h-5 w-5 text-green-500 flex-shrink-0" />
                    <span className="text-gray-600 text-sm">{point}</span>
                  </div>
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
