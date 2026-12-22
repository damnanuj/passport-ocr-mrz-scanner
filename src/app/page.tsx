"use client";

import AppHeader from "@/components/AppHeader";
import CropEditor from "@/components/CropEditor";
import PassportDetailsForm from "@/components/PassportDetailsForm";
import PassportDropzone from "@/components/PassportDropzone";
import ScanLog from "@/components/ScanLog";
import ScanPreview from "@/components/ScanPreview";
import type { Step } from "@/components/StepIndicator";
import type { Quad } from "@/lib/crop";
import { usePassportScan, type ScanStatus } from "@/hooks/usePassportScan";

const STEP: Record<ScanStatus, Step> = {
  idle: 0,
  cropping: 1,
  scanning: 2,
  success: 3,
  error: 3,
};

const sameQuad = (a: Quad, b: Quad) =>
  a.every((p, i) => Math.abs(p.x - b[i].x) < 0.5 && Math.abs(p.y - b[i].y) < 0.5);

export default function Home() {
  const {
    status,
    progress,
    log,
    error,
    imageUrl,
    crop,
    result,
    notice,
    select,
    setQuad,
    autoDetect,
    selectFullImage,
    confirmCrop,
    editCrop,
    reset,
    updateDetails,
  } = usePassportScan();

  const secondary =
    "rounded-lg border border-ink-900/15 bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-paper-50";
  const showDropzone = status === "idle" || (!imageUrl && status !== "error" && status !== "cropping");

  return (
    <>
      <AppHeader step={STEP[status]} />

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-5 py-8 sm:py-10">
        {status === "cropping" && crop ? (
          <section className="mx-auto w-full max-w-4xl">
            <CropEditor
              imageUrl={crop.sourceUrl}
              width={crop.width}
              height={crop.height}
              quad={crop.quad}
              detected={Boolean(crop.detectedQuad)}
              mode={
                crop.detectedQuad && sameQuad(crop.quad, crop.detectedQuad)
                  ? "auto"
                  : sameQuad(crop.quad, [
                        { x: 0, y: 0 },
                        { x: crop.width, y: 0 },
                        { x: crop.width, y: crop.height },
                        { x: 0, y: crop.height },
                      ])
                    ? "full"
                    : "custom"
              }
              onChange={setQuad}
              onAutoDetect={autoDetect}
              onFullImage={selectFullImage}
              onConfirm={confirmCrop}
              onCancel={reset}
            />
          </section>
        ) : showDropzone ? (
          <PassportDropzone onFile={select} />
        ) : (
          <section className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="flex flex-col gap-3 lg:sticky lg:top-6">
              {imageUrl && <ScanPreview imageUrl={imageUrl} status={status} progress={progress} />}
              <div className="flex flex-wrap gap-2">
                {crop && status !== "scanning" && (
                  <button type="button" onClick={editCrop} className={secondary}>
                    ← Adjust crop
                  </button>
                )}
                <button type="button" onClick={reset} className={secondary}>
                  Scan another passport
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {status === "scanning" && <ScanLog lines={log} />}

              {status === "success" && result && (
                <>
                  {notice && (
                    <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                      {notice}
                    </p>
                  )}
                  <PassportDetailsForm result={result} onChange={updateDetails} />
                </>
              )}

              {status === "error" && (
                <div className="overflow-hidden rounded-2xl border border-rose-200 bg-white">
                  <div className="flex items-center gap-3 border-b border-rose-100 bg-rose-50 px-5 py-4">
                    <span className="grid size-9 place-items-center rounded-full bg-rose-100 font-mono text-rose-700">
                      ✕
                    </span>
                    <div>
                      <p className="font-serif text-xl text-ink-900">Could not read the MRZ</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 px-5 py-4 text-sm text-ink-800">
                    <p>{error}</p>
                    <ul className="space-y-1 text-ink-700/70">
                      <li>Use a straight-on photo with both MRZ lines sharp.</li>
                      <li>Avoid glare and shadows on the bottom of the page.</li>
                      <li>Try adjusting the crop so the whole page is inside the frame.</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="bg-ink-950 text-white/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-5 py-5 text-sm sm:flex-row">
          <p>
            Built by <span className="font-medium text-white">Anuj Kumar</span>
          </p>
          <nav className="flex items-center gap-5">
            <a
              href="https://github.com/damnanuj"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-gold-300"
            >
              <GitHubIcon /> GitHub
            </a>
            <a
              href="https://www.damnanuj.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-gold-300"
            >
              <GlobeIcon /> Portfolio
            </a>
          </nav>
        </div>
      </footer>
    </>
  );
}

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
    </svg>
  );
}
