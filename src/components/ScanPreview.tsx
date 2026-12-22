/* eslint-disable @next/next/no-img-element -- local object URL preview */
import type { ScanStatus } from "@/hooks/usePassportScan";

interface Props {
  imageUrl: string;
  status: ScanStatus;
  progress: string;
}

export default function ScanPreview({ imageUrl, status, progress }: Props) {
  const scanning = status === "scanning";

  return (
    <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100">
      <img
        src={imageUrl}
        alt="Passport preview"
        className="max-h-[420px] w-full object-contain"
      />

      {scanning && (
        <>
          <div className="scan-line pointer-events-none absolute inset-x-0 h-0.5 bg-teal-400 shadow-[0_0_12px_2px] shadow-teal-400/70" />
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-zinc-900/75 px-4 py-2 text-sm text-white">
            <span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            <span className="truncate">{progress || "Scanning"}</span>
          </div>
        </>
      )}
    </div>
  );
}
