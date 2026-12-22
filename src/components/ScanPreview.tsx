/* eslint-disable @next/next/no-img-element -- local object URL preview */
import type { ScanStatus } from "@/hooks/usePassportScan";
import Viewfinder from "./Viewfinder";

interface Props {
  imageUrl: string;
  status: ScanStatus;
  progress: string;
}

export default function ScanPreview({ imageUrl, status, progress }: Props) {
  const scanning = status === "scanning";
  const ok = status === "success";

  return (
    <div className="guilloche-dark overflow-hidden rounded-2xl border border-ink-900/20 p-4 shadow-[0_20px_50px_-25px_rgba(11,27,51,0.6)]">
      <div className="mb-3 flex items-center justify-between font-mono text-[11px] tracking-[0.2em] uppercase">
        <span className="text-gold-400">Document image</span>
        <span className={scanning ? "text-scan-400" : ok ? "text-emerald-400" : "text-white/50"}>
          {scanning ? "● Reading" : ok ? "● Read" : status === "error" ? "● Not read" : ""}
        </span>
      </div>

      <div className="relative mx-auto w-fit">
        <img
          src={imageUrl}
          alt="Passport data page"
          className="block max-h-[420px] w-auto max-w-full rounded-md"
        />
        <Viewfinder className="absolute -inset-2 text-gold-400" />

        {/* The MRZ sits in the bottom quarter of a data page. */}
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-[24%] rounded-b-md border-t border-dashed transition-colors ${
            scanning
              ? "border-scan-400/80 bg-scan-400/10"
              : ok
                ? "border-emerald-400/70 bg-emerald-400/5"
                : "border-gold-400/50"
          }`}
        >
          <span className="absolute top-1 right-2 rounded bg-ink-950/70 px-1.5 py-0.5 font-mono text-[9px] tracking-widest text-gold-300 uppercase">
            MRZ zone
          </span>
        </div>

        {scanning && (
          <div className="scan-line pointer-events-none absolute inset-x-0 h-0.5 bg-scan-400 shadow-[0_0_16px_3px] shadow-scan-400/70" />
        )}
      </div>

      {scanning && (
        <div className="mt-3 flex items-center gap-2 font-mono text-xs text-white/80">
          <span className="size-3 animate-spin rounded-full border-2 border-white/25 border-t-scan-400" />
          <span className="truncate">{progress || "Scanning"}</span>
        </div>
      )}
    </div>
  );
}
