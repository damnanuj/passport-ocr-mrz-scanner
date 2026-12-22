"use client";

import { useRef, useState } from "react";

interface Props {
  onFile: (file: File) => void;
}

const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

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
      className={`mx-auto flex w-full max-w-2xl flex-col items-center gap-6 rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
        dragging ? "border-gold-500 bg-gold-300/10" : "border-ink-900/15 bg-white"
      }`}
    >
      <PassportIcon />

      <div>
        <p className="text-lg font-semibold text-ink-900">Upload the passport photo page</p>
        <p className="mt-1 text-sm text-ink-700/70">
          Drag an image here, or choose one. Both lines of text at the bottom of the page need to be visible.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => uploadRef.current?.click()}
          className="rounded-lg bg-ink-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-ink-800 focus-visible:ring-4 focus-visible:ring-gold-400/40 focus-visible:outline-none"
        >
          Choose image
        </button>
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="rounded-lg border border-ink-900/15 px-5 py-2.5 text-sm font-medium text-ink-900 hover:bg-paper-50 focus-visible:ring-4 focus-visible:ring-gold-400/40 focus-visible:outline-none"
        >
          Take photo
        </button>
      </div>

      <p className="text-xs text-ink-700/50">PNG, JPEG or WebP</p>
      {error && <p className="text-sm text-rose-700">{error}</p>}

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
  );
}

// Outline of an open data page: photo, text lines, and the two MRZ lines.
function PassportIcon() {
  return (
    <svg width="88" height="64" viewBox="0 0 88 64" fill="none" aria-hidden>
      <rect x="1" y="1" width="86" height="62" rx="6" fill="var(--color-paper-50)" stroke="var(--color-ink-700)" strokeOpacity="0.4" strokeWidth="1.5" />
      <rect x="9" y="10" width="20" height="25" rx="2" fill="var(--color-ink-700)" fillOpacity="0.12" />
      <path d="M36 13h30M36 20h22M36 27h34" stroke="var(--color-ink-700)" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
      <path d="M9 46h70M9 54h70" stroke="var(--color-gold-500)" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 3" />
    </svg>
  );
}
