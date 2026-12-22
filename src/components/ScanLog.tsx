"use client";

import { useEffect, useRef } from "react";

// What the scanner is doing, newest last.
export default function ScanLog({ lines }: { lines: string[] }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length]);

  return (
    <div className="rounded-2xl border border-ink-900/10 bg-white">
      <div className="flex items-center gap-3 border-b border-ink-900/10 px-5 py-4">
        <span className="size-4 animate-spin rounded-full border-2 border-ink-900/15 border-t-ink-900" />
        <p className="font-medium text-ink-900">Reading the passport…</p>
      </div>
      <ul className="max-h-80 overflow-y-auto px-5 py-3 text-sm leading-7">
        {lines.map((line, i) => {
          const last = i === lines.length - 1;
          return (
            <li key={i} className={last ? "text-ink-900" : "text-ink-700/50"}>
              <span className={`mr-2 inline-block w-3 ${last ? "text-ink-900" : "text-emerald-600"}`}>
                {last ? "•" : "✓"}
              </span>
              {line}
            </li>
          );
        })}
      </ul>
      <div ref={endRef} />
    </div>
  );
}
