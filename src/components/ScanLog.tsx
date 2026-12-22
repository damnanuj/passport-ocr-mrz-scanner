"use client";

import { useEffect, useRef } from "react";

// Terminal style list of what the scanner is doing.
export default function ScanLog({ lines }: { lines: string[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length]);

  return (
    <div className="flex h-full min-h-72 flex-col overflow-hidden rounded-2xl border border-ink-900/20 bg-ink-950 shadow-[0_20px_50px_-25px_rgba(11,27,51,0.6)]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-rose-400/70" />
        <span className="size-2.5 rounded-full bg-gold-400/70" />
        <span className="size-2.5 rounded-full bg-emerald-400/70" />
        <span className="ml-2 font-mono text-[11px] tracking-[0.2em] text-white/50 uppercase">
          mrz-worker · on-device
        </span>
      </div>
      <div className="max-h-96 flex-1 overflow-y-auto px-4 py-3 font-mono text-xs leading-6">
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
    </div>
  );
}
