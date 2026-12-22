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
                      <p className="font-mono text-[10px] tracking-[0.25em] text-rose-700 uppercase">Not read</p>
                      <p className="font-serif text-xl text-ink-900">Could not read the MRZ</p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 px-5 py-4 text-sm text-ink-800">
                    <p>{error}</p>
                    <ul className="space-y-1 text-ink-700/70">
                      <li>· Use a straight-on photo with both MRZ lines sharp</li>
                      <li>· Avoid glare and shadows on the bottom of the page</li>
                      <li>· Try adjusting the crop so the whole page is inside the frame</li>
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-ink-900/10 px-5 py-5 text-center font-mono text-[11px] tracking-wider text-ink-700/50 uppercase">
        Processed on this device · Images are never uploaded
      </footer>
    </>
  );
}
