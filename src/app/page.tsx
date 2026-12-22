"use client";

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
    mrzLines,
    details,
    scan,
    reset,
    updateDetails,
  } = usePassportScan();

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

      {!imageUrl ? (
        <PassportDropzone onFile={scan} />
      ) : (
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <ScanPreview imageUrl={imageUrl} status={status} progress={progress} />
            <button
              type="button"
              onClick={reset}
              className="w-fit rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Scan another
            </button>
          </div>

          <div>
            {status === "success" && details && (
              <PassportDetailsForm
                details={details}
                mrzLines={mrzLines}
                onChange={updateDetails}
              />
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
