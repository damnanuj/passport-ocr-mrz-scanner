/* eslint-disable @next/next/no-img-element -- local object URL preview */
import type { ScanStatus } from "@/hooks/usePassportScan";

interface Props {
  imageUrl: string;
  status: ScanStatus;
}

export default function ScanPreview({ imageUrl, status }: Props) {
  const scanning = status === "scanning";

  return (
    <div className="guilloche-dark overflow-hidden rounded-2xl p-3">
      <div className="relative mx-auto w-fit">
        <img
          src={imageUrl}
          alt="Passport photo page"
          className="block max-h-[420px] w-auto max-w-full rounded-md"
        />
        {scanning && (
          <div className="scan-line pointer-events-none absolute inset-x-0 h-0.5 bg-scan-400 shadow-[0_0_14px_2px] shadow-scan-400/60" />
        )}
      </div>
    </div>
  );
}
