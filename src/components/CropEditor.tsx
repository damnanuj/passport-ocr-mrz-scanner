"use client";

/* eslint-disable @next/next/no-img-element -- local object URL preview */
import { useRef, useState } from "react";
import type { Point, Quad } from "@/lib/crop";

interface Props {
  imageUrl: string;
  width: number; // natural image size
  height: number;
  quad: Quad;
  detected: boolean; // auto detection found the page
  mode: "auto" | "full" | "custom"; // what the current corners are
  onChange: (quad: Quad) => void;
  onAutoDetect: () => void;
  onFullImage: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function CropEditor({
  imageUrl,
  width,
  height,
  quad,
  detected,
  mode,
  onChange,
  onAutoDetect,
  onFullImage,
  onConfirm,
  onCancel,
}: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  // Handle size in image pixels, so it looks the same at any image size.
  const r = Math.max(width, height) * 0.022;

  const toImage = (e: React.PointerEvent): Point | null => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    return {
      x: Math.min(width, Math.max(0, p.x)),
      y: Math.min(height, Math.max(0, p.y)),
    };
  };

  const move = (e: React.PointerEvent) => {
    if (dragging === null) return;
    const p = toImage(e);
    if (!p) return;
    const next = [...quad] as Quad;
    next[dragging] = p;
    onChange(next);
  };

  const points = quad.map((p) => `${p.x},${p.y}`).join(" ");
  // Dim everything outside the quad.
  const mask = `M0,0H${width}V${height}H0Z M${quad.map((p) => `${p.x},${p.y}`).join(" L")}Z`;

  return (
    <div className="overflow-hidden rounded-2xl border border-ink-900/10 bg-white shadow-[0_20px_50px_-25px_rgba(11,27,51,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-900/10 px-5 py-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.25em] text-gold-600 uppercase">Step 02 · Align</p>
          <p className="font-serif text-xl text-ink-900">Fit the frame to the data page</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] tracking-wider uppercase ${
            detected ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          <span className={`size-1.5 rounded-full ${detected ? "bg-emerald-500" : "bg-amber-500"}`} />
          {detected ? "Edges detected" : "Edges not found"}
        </span>
      </div>

      <div className="guilloche-dark flex flex-col items-center p-4 sm:p-6">
        <div className="relative">
          <img
            src={imageUrl}
            alt="Passport to crop"
            className="block max-h-[48vh] w-auto max-w-full rounded-sm select-none"
            draggable={false}
          />
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            className="absolute inset-0 h-full w-full touch-none overflow-visible"
            onPointerMove={move}
            onPointerUp={() => setDragging(null)}
            onPointerCancel={() => setDragging(null)}
          >
            <path d={mask} fill="rgba(6,17,31,0.62)" fillRule="evenodd" />
            <polygon
              points={points}
              fill="none"
              stroke="var(--color-gold-400)"
              strokeWidth={r * 0.22}
              strokeLinejoin="round"
            />
            {quad.map((p, i) => (
              <g key={i}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={(dragging === i ? 1.35 : 1) * r * 1.6}
                  fill="transparent"
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDragging(i);
                  }}
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={dragging === i ? r * 1.3 : r}
                  fill="var(--color-ink-900)"
                  fillOpacity={0.55}
                  stroke="var(--color-gold-300)"
                  strokeWidth={r * 0.22}
                  pointerEvents="none"
                />
                <circle cx={p.x} cy={p.y} r={r * 0.25} fill="var(--color-gold-300)" pointerEvents="none" />
              </g>
            ))}
          </svg>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-center font-mono text-[11px] tracking-wider text-white/60 uppercase">
          <DragIcon />
          {detected ? "Drag the gold corners to fit the page" : "Drag the corners onto the page"}
        </p>
      </div>

      <div className="flex flex-col-reverse gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-ink-700/70 hover:text-ink-900"
        >
          <span aria-hidden>←</span> Choose another photo
        </button>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div
            role="radiogroup"
            aria-label="Crop area"
            className="grid grid-cols-3 rounded-lg border border-ink-900/10 bg-paper-50 p-1 text-sm font-medium"
          >
            {(
              [
                ["auto", "Auto", detected ? onAutoDetect : undefined],
                ["full", "Full image", onFullImage],
                ["custom", "Custom", undefined],
              ] as const
            ).map(([key, label, action]) => {
              const on = mode === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!action && !on}
                  onClick={action}
                  className={`rounded-md px-3 py-1.5 whitespace-nowrap transition ${
                    on
                      ? "bg-white text-ink-900 shadow-sm ring-1 ring-ink-900/10"
                      : action
                        ? "text-ink-700/70 hover:text-ink-900"
                        : "text-ink-700/30"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink-900 px-5 py-2.5 text-sm font-medium whitespace-nowrap text-white shadow-sm hover:bg-ink-800 focus-visible:ring-4 focus-visible:ring-gold-400/40 focus-visible:outline-none"
          >
            Crop and read MRZ <span aria-hidden>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function DragIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 3v18M3 12h18M12 3l-3 3m3-3 3 3M12 21l-3-3m3 3 3-3M3 12l3-3m-3 3 3 3M21 12l-3-3m3 3-3 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
