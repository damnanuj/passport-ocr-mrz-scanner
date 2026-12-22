"use client";

import { useRef, useState } from "react";
import Viewfinder from "./Viewfinder";

interface Props {
  onFile: (file: File) => void;
}

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

const MRZ_HINT = ["P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<", "L898902C36UTO7408122F1204159ZE184226B<<<<<10"];

export default function PassportDropzone({ onFile }: Props) {
  const uploadRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const pick = (file?: File) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) {
      setError("Please use a PNG, JPEG or WebP image.");
      return;
    }
    setError("");
    onFile(file);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        className={`guilloche relative overflow-hidden rounded-2xl border shadow-[0_20px_50px_-25px_rgba(11,27,51,0.45)] transition ${
          dragging ? "border-gold-500 ring-4 ring-gold-400/30" : "border-paper-300"
        }`}
      >
        {/* Blank data page, showing where things are expected. */}
        <div className="flex items-center justify-between border-b border-paper-200 px-6 py-3">
          <span className="font-serif text-lg text-ink-800">Passport · Data page</span>
          <span className="font-mono text-[11px] tracking-widest text-ink-600/60 uppercase">Type P</span>
        </div>

        <div className="relative flex flex-col items-center gap-6 px-6 pt-10 pb-6 text-center sm:px-10">
          <Viewfinder className="absolute inset-4 text-gold-500/70" />

          <div className="flex w-full max-w-md items-start gap-4 opacity-70">
            <div className="grid h-24 w-20 shrink-0 place-items-center rounded-md border border-dashed border-ink-600/30 bg-white/50">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" aria-hidden className="text-ink-600/40">
                <circle cx="12" cy="9" r="4" stroke="currentColor" strokeWidth="1.5" />
                <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flex flex-1 flex-col gap-2.5 pt-1">
              {[70, 55, 80, 40, 60].map((w, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <div className="h-1 w-10 rounded bg-ink-600/15" />
                  <div className="h-2 rounded bg-ink-600/20" style={{ width: `${w}%` }} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="font-serif text-2xl text-ink-900">
              {dragging ? "Release to scan" : "Drop the photo page here"}
            </p>
            <p className="mt-1 text-sm text-ink-700/70">
              The two MRZ lines at the bottom must be visible · PNG, JPEG or WebP
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-ink-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-ink-800 focus-visible:ring-4 focus-visible:ring-gold-400/40 focus-visible:outline-none"
            >
              <UploadIcon /> Upload image
            </button>
            <button
              type="button"
              onClick={() => cameraRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-ink-800/25 bg-white/70 px-5 py-2.5 text-sm font-medium text-ink-900 hover:bg-white focus-visible:ring-4 focus-visible:ring-gold-400/40 focus-visible:outline-none"
            >
              <CameraIcon /> Use camera
            </button>
          </div>

          {error && <p className="text-sm text-rose-700">{error}</p>}
        </div>

        {/* MRZ zone placeholder */}
        <div className="border-t border-dashed border-gold-500/50 bg-paper-100/80 px-4 py-3 sm:px-6">
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] tracking-widest text-gold-600 uppercase">
            <span>Machine readable zone</span>
            <span>2 × 44</span>
          </div>
          <div className="overflow-hidden font-mono text-[11px] leading-5 tracking-[0.18em] whitespace-nowrap text-ink-800/25 sm:text-xs">
            {MRZ_HINT.map((l) => (
              <div key={l}>{l}</div>
            ))}
          </div>
        </div>

        <input
          ref={uploadRef}
          type="file"
          accept={ACCEPTED.join(",")}
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={cameraRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <aside className="flex flex-col gap-4">
        <h2 className="font-mono text-[11px] tracking-[0.25em] text-ink-600 uppercase">How it works</h2>
        <ol className="flex flex-col gap-3">
          {[
            ["Align", "Page corners are detected. Drag them to fit, the page is straightened."],
            ["Read", "The MRZ is located and read by OCR in a Web Worker, on this device."],
            ["Verify", "Check digits confirm the passport number and dates. Errors are repaired."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3 rounded-xl border border-ink-900/10 bg-white p-4">
              <span className="font-mono text-xs text-gold-600">0{i + 2}</span>
              <div>
                <p className="text-sm font-semibold text-ink-900">{t}</p>
                <p className="mt-0.5 text-sm text-ink-700/70">{d}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="rounded-xl border border-gold-500/30 bg-gold-300/15 p-4">
          <p className="font-mono text-[11px] tracking-widest text-gold-600 uppercase">Tips for a clean read</p>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-800">
            <li>· Lay the passport flat in good light</li>
            <li>· Keep both MRZ lines fully in frame</li>
            <li>· Avoid glare on the bottom lines</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="13" r="3.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
