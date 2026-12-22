"use client";

/* eslint-disable @next/next/no-img-element -- local object URL preview */
import { useRef, useState } from "react";
import type { Point, Quad } from "@/lib/crop";

interface Props {
  imageUrl: string;
  width: number; // natural image size
  height: number;
  quad: Quad;
  detected: boolean; // corners came from auto detection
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
    <div className="flex flex-col gap-3">
      <div className="flex justify-center rounded-2xl border border-zinc-200 bg-zinc-900 p-3">
        <div className="relative">
          <img
            src={imageUrl}
            alt="Passport to crop"
            className="block max-h-[62vh] w-auto max-w-full select-none"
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
            <path d={mask} fill="rgba(9,9,11,0.55)" fillRule="evenodd" />
            <polygon
              points={points}
              fill="none"
              stroke="#2dd4bf"
              strokeWidth={r * 0.28}
              strokeLinejoin="round"
            />
            {quad.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={dragging === i ? r * 1.3 : r}
                fill="rgba(13,148,136,0.35)"
                stroke="#fff"
                strokeWidth={r * 0.22}
                className="cursor-grab active:cursor-grabbing"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(i);
                }}
              />
            ))}
          </svg>
        </div>
      </div>

      <p className="text-sm text-zinc-600">
        {detected
          ? "Passport edges detected. Drag the corners to adjust, then scan."
          : "Could not find the page edges. Drag the corners onto the passport page, or scan the full image."}
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-lg bg-teal-600 px-5 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Crop and scan
        </button>
        <button
          type="button"
          onClick={onAutoDetect}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Auto detect
        </button>
        <button
          type="button"
          onClick={onFullImage}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Full image
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-500 hover:text-zinc-800"
        >
          Choose another
        </button>
      </div>
    </div>
  );
}
