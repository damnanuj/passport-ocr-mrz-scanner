"use client";

import CropEditor from "@/components/CropEditor";
import PassportDetailsForm from "@/components/PassportDetailsForm";
import PassportDropzone from "@/components/PassportDropzone";
import ScanPreview from "@/components/ScanPreview";
import { usePassportScan } from "@/hooks/usePassportScan";

export default function Home() {
  const {
    status,
    progress,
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
    "w-fit rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50";

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2">
        <span className="w-fit rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-700">
          Runs fully in your browser
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          Passport MRZ Scanner
        </h1>
        <p className="max-w-2xl text-zinc-600">
          Upload a photo of a passport data page. The machine readable zone is
          detected and read on-device in a Web Worker. Nothing is uploaded.
        </p>
      </header>

      {status === "cropping" && crop ? (
        <section className="mx-auto w-full max-w-3xl">
          <CropEditor
            imageUrl={crop.sourceUrl}
            width={crop.width}
            height={crop.height}
            quad={crop.quad}
            detected={Boolean(crop.detectedQuad)}
            onChange={setQuad}
            onAutoDetect={autoDetect}
            onFullImage={selectFullImage}
            onConfirm={confirmCrop}
            onCancel={reset}
          />
        </section>
      ) : status === "idle" || (!imageUrl && status !== "error") ? (
        <PassportDropzone onFile={select} />
      ) : (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            {imageUrl && <ScanPreview imageUrl={imageUrl} status={status} progress={progress} />}
            <div className="flex flex-wrap gap-2">
              {crop && status !== "scanning" && (
                <button type="button" onClick={editCrop} className={secondary}>
                  Adjust crop
                </button>
              )}
              <button type="button" onClick={reset} className={secondary}>
                Scan another
              </button>
            </div>
          </div>

          <div>
            {status === "success" && result && (
              <div className="flex flex-col gap-3">
                {notice && (
                  <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                    {notice}
                  </p>
                )}
                <PassportDetailsForm result={result} onChange={updateDetails} />
              </div>
            )}

            {status === "error" && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p className="font-medium">Could not read the MRZ</p>
                <p className="mt-1">{error}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
