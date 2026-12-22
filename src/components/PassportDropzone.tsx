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
      className={`flex flex-col items-center gap-5 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
        dragging ? "border-teal-500 bg-teal-50" : "border-zinc-300 bg-white"
      }`}
    >
      <PassportIcon />

      <div>
        <p className="font-medium text-zinc-900">
          Drop the passport photo page here
        </p>
        <p className="mt-1 text-sm text-zinc-500">
          The two MRZ lines at the bottom must be visible. PNG, JPEG or WebP.
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => uploadRef.current?.click()}
          className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700"
        >
          Upload image
        </button>
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Use camera
        </button>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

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

function PassportIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden>
      <rect x="10" y="8" width="52" height="56" rx="6" className="fill-teal-50 stroke-teal-600" strokeWidth="2" />
      <circle cx="26" cy="28" r="8" className="stroke-teal-600" strokeWidth="2" />
      <path d="M40 24h14M40 31h10" className="stroke-teal-600" strokeWidth="2" strokeLinecap="round" />
      <path d="M17 48h38M17 55h38" className="stroke-teal-600" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 2" />
    </svg>
  );
}
