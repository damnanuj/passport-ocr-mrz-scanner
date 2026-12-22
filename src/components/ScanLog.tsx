"use client";

import { useEffect, useRef, useState } from "react";

type View = "normal" | "minimized" | "expanded" | "closed";

// Terminal style list of what the scanner is doing.
export default function ScanLog({ lines }: { lines: string[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>("normal");

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length, view]);

  if (view === "closed") {
    return (
      <button
        type="button"
        onClick={() => setView("normal")}
        className="self-start rounded-lg border border-ink-900/15 bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-paper-50"
      >
        Show scan log
      </button>
    );
  }

  const toggle = (v: View) => setView((cur) => (cur === v ? "normal" : v));

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-ink-900/20 bg-ink-950 shadow-[0_20px_50px_-25px_rgba(11,27,51,0.6)]">
      <div className="group flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <WindowButton color="bg-rose-400" label="Close log" symbol="×" onClick={() => setView("closed")} />
        <WindowButton color="bg-gold-400" label="Minimize log" symbol="−" onClick={() => toggle("minimized")} />
        <WindowButton
          color="bg-emerald-400"
          label={view === "expanded" ? "Restore log size" : "Expand log"}
          symbol="+"
          onClick={() => toggle("expanded")}
        />
        <span className="ml-2 text-sm text-white/60">Reading the passport</span>
      </div>

      {view !== "minimized" && (
        <div
          className={`overflow-y-auto px-4 py-3 font-mono text-xs leading-6 ${
            view === "expanded" ? "h-[65vh]" : "h-72"
          }`}
        >
          {lines.map((line, i) => {
            const last = i === lines.length - 1;
            return (
              <div key={i} className={last ? "caret text-scan-400" : "text-white/55"}>
                <span className={last ? "text-scan-400" : "text-emerald-400/80"}>{last ? "›" : "✓"}</span>{" "}
                {line}
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      )}
    </div>
  );
}

function WindowButton({
  color,
  label,
  symbol,
  onClick,
}: {
  color: string;
  label: string;
  symbol: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid size-3 place-items-center rounded-full ${color} text-[9px] leading-none font-bold text-ink-950/0 transition group-hover:text-ink-950/70 focus-visible:text-ink-950/70 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none`}
    >
      {symbol}
    </button>
  );
}
