"use client";

const VERDICT_STYLES = {
  True:           { bg: "bg-green-50 border-green-200",  badge: "bg-green-100 text-green-800",  icon: "✓", iconBg: "bg-green-100 text-green-700" },
  "Partially True":{ bg: "bg-yellow-50 border-yellow-200",badge: "bg-yellow-100 text-yellow-800",icon: "~", iconBg: "bg-yellow-100 text-yellow-700" },
  Misleading:     { bg: "bg-orange-50 border-orange-200",badge: "bg-orange-100 text-orange-800",icon: "!", iconBg: "bg-orange-100 text-orange-700" },
  False:          { bg: "bg-red-50 border-red-200",      badge: "bg-red-100 text-red-800",      icon: "✗", iconBg: "bg-red-100 text-red-700" },
  Unverifiable:   { bg: "bg-gray-50 border-gray-200",    badge: "bg-gray-100 text-gray-600",    icon: "?", iconBg: "bg-gray-100 text-gray-500" },
};

function ConfidenceBar({ value }) {
  const color = value >= 80 ? "bg-green-500" : value >= 60 ? "bg-yellow-500" : value >= 40 ? "bg-orange-500" : "bg-red-400";
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>Confidence</span>
        <span className="font-medium text-gray-700">{value}%</span>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-1.5">
        <div className={`h-1.5 rounded-full transition-all duration-700 ${color}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function ResultCard({ item }) {
  const style = VERDICT_STYLES[item.alert] || VERDICT_STYLES["Unverifiable"];

  if (item.error) {
    return (
      <div className="border border-gray-200 bg-gray-50 rounded-xl p-4 text-sm text-gray-500 italic">
        Could not verify: "{item.text}"
      </div>
    );
  }

  return (
    <div className={`border rounded-xl p-5 space-y-3 ${style.bg}`}>
      {/* Claim text */}
      {item.text && (
        <p className="text-sm text-gray-600 italic border-l-2 border-gray-300 pl-3">"{item.text}"</p>
      )}

      {/* Verdict badge */}
      <div className="flex items-center gap-3">
        <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${style.iconBg}`}>
          {style.icon}
        </span>
        <span className={`text-sm font-semibold px-3 py-1 rounded-full ${style.badge}`}>
          {item.alert}
        </span>
        {item.verdict_label && (
          <span className="text-xs text-gray-400 italic">"{item.verdict_label}"</span>
        )}
      </div>

      {/* Confidence */}
      <ConfidenceBar value={item.confidence || 0} />

      {/* Matched fact-check */}
      {item.summary && item.alert !== "Unverifiable" && (
        <div>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-1">Matched fact-check</p>
          <p className="text-sm text-gray-700 leading-relaxed">{item.summary}</p>
        </div>
      )}

      {/* Source */}
      {item.source && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
          {item.publisher && <span className="font-medium text-gray-600">{item.publisher}</span>}
          <a href={item.source} target="_blank" rel="noopener noreferrer"
            className="text-blue-500 hover:underline truncate max-w-xs">
            {item.source}
          </a>
        </div>
      )}

      {item.alert === "Unverifiable" && (
        <p className="text-xs text-gray-400 italic">
          No matching fact-checks found. This claim may be too recent or specific to verify automatically.
        </p>
      )}
    </div>
  );
}

export default function AnalysisResults({ results }) {
  if (!results) return null;

  // Handle { lines: [...] } shape from /api/analyze
  const items = results.lines
    ? results.lines
    : Array.isArray(results)
    ? results
    : [results];

  if (items.length === 0) return null;

  // Summary counts
  const counts = items.reduce((acc, r) => {
    acc[r.alert] = (acc[r.alert] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-800">Analysis Results</h2>
        <span className="text-sm text-gray-400">{items.length} claim{items.length !== 1 ? "s" : ""} checked</span>
      </div>

      {/* Summary pills */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(counts).map(([verdict, count]) => {
          const style = VERDICT_STYLES[verdict] || VERDICT_STYLES["Unverifiable"];
          return (
            <span key={verdict} className={`text-xs px-3 py-1 rounded-full font-medium ${style.badge}`}>
              {verdict}: {count}
            </span>
          );
        })}
      </div>

      {/* Individual cards */}
      {items.map((item, idx) => (
        <ResultCard key={idx} item={item} />
      ))}
    </div>
  );
}
