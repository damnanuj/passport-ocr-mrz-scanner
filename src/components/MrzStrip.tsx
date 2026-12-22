"use client";

import { mrzSegments, type FieldKey, type Segment, type SegmentKind } from "@/lib/mrz";

interface Props {
  lines: string[];
  active: FieldKey | null; // field being hovered or edited in the form
  onHover: (field: FieldKey | null) => void;
}

// Underline colour per field, also used for the legend.
export const FIELD_COLORS: Partial<Record<SegmentKind, string>> = {
  lastName: "#2563eb",
  firstName: "#0891b2",
  passportNumber: "#b45309",
  nationality: "#7c3aed",
  issuingCountry: "#7c3aed",
  dateOfBirth: "#059669",
  gender: "#db2777",
  expiryDate: "#ea580c",
};

const LEGEND: { kind: SegmentKind; label: string }[] = [
  { kind: "lastName", label: "Surname" },
  { kind: "firstName", label: "Given names" },
  { kind: "passportNumber", label: "Passport number" },
  { kind: "nationality", label: "Country" },
  { kind: "dateOfBirth", label: "Date of birth" },
  { kind: "gender", label: "Sex" },
  { kind: "expiryDate", label: "Date of expiry" },
];

function segmentAt(segs: Segment[], line: number, i: number) {
  return segs.find((s) => s.line === line && i >= s.start && i < s.end);
}

export default function MrzStrip({ lines, active, onHover }: Props) {
  const segs = mrzSegments(lines);

  return (
    <div className="flex flex-col gap-3">
      <div className="@container rounded-xl border border-paper-300 bg-paper-100 px-2 py-3 sm:px-3">
        {/* 44 equal cells; the font scales with the card width so a line always fits. */}
        <div className="font-mono text-[clamp(8px,3.1cqw,17px)] leading-none font-medium text-ink-950">
          {lines.map((line, li) => {
            if (line.length !== 44) {
              return (
                <div key={li} className="py-2 text-xs text-ink-700/50 italic">
                  {line}
                </div>
              );
            }
            return (
              <div key={li} className="grid grid-cols-[repeat(44,minmax(0,1fr))]">
                {[...line].map((ch, i) => {
                  const seg = segmentAt(segs, li, i);
                  const kind = seg?.kind;
                  const field = kind && kind in FIELD_COLORS ? (kind as FieldKey) : null;
                  const isActive = field !== null && field === active;
                  const color = kind ? FIELD_COLORS[kind] : undefined;
                  const isCheck = kind === "check";
                  return (
                    <span
                      key={i}
                      title={isCheck ? `${seg!.label} check digit: ${seg!.checkOk ? "passed" : "failed"}` : undefined}
                      onMouseEnter={() => onHover(field)}
                      onMouseLeave={() => onHover(null)}
                      className={`relative grid h-[2em] place-items-center transition-colors ${
                        ch === "<" ? "text-ink-900/30" : ""
                      } ${isActive ? "rounded-[2px]" : ""}`}
                      style={{
                        backgroundColor: isActive && color ? `${color}22` : undefined,
                        boxShadow: color ? `inset 0 -2px 0 ${color}${active && !isActive ? "40" : "cc"}` : undefined,
                      }}
                    >
                      {ch}
                      {isCheck && (
                        <span
                          className={`absolute inset-x-[1px] -bottom-1 h-1 rounded-full ${
                            seg!.checkOk ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-700/70">
        {LEGEND.map(({ kind, label }) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded" style={{ backgroundColor: FIELD_COLORS[kind] }} />
            {label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-emerald-500" /> Check digit matches
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-rose-500" /> Check digit does not match
        </span>
      </div>
    </div>
  );
}
