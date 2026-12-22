"use client";

import { useState } from "react";
import { mrzChecks, type FieldKey, type FieldStatus, type PassportDetails, type PassportResult } from "@/lib/mrz";
import MrzStrip, { FIELD_COLORS } from "./MrzStrip";

interface Props {
  result: PassportResult;
  onChange: (patch: Partial<PassportDetails>) => void;
}

interface FieldDef {
  key: FieldKey;
  label: string;
  verify: "check" | "code" | "read" | "none"; // how the value is confirmed
  wide?: boolean;
}

const FIELDS: FieldDef[] = [
  { key: "lastName", label: "Surname", verify: "read", wide: true },
  { key: "firstName", label: "Given names", verify: "read", wide: true },
  { key: "passportNumber", label: "Passport number", verify: "check" },
  { key: "gender", label: "Sex", verify: "read" },
  { key: "dateOfBirth", label: "Date of birth", verify: "check" },
  { key: "nationality", label: "Nationality", verify: "code" },
  { key: "issuingCountry", label: "Issuing country", verify: "code" },
  { key: "expiryDate", label: "Date of expiry", verify: "check" },
  { key: "estimatedIssueDate", label: "Date of issue", verify: "none" },
];

const INFERRED_HINT: Partial<Record<FieldKey, string>> = {
  estimatedIssueDate: "Not in the MRZ. Estimated as expiry minus 10 years.",
  issuingCountry: "Not readable in the MRZ. Assumed to be the nationality.",
};

const REVIEW_HINT: Partial<Record<FieldStatus, string>> = {
  check: "Check digit did not match. Compare with the photo page.",
  missing: "Could not be read. Please enter it.",
  partial: "Only the year is in the MRZ. Please add the day and month.",
};

function Badge({ status, verify }: { status: FieldStatus; verify: FieldDef["verify"] }) {
  const base = "shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap";
  if (status === "ok") {
    if (verify === "check") return <span className={`${base} bg-emerald-50 text-emerald-700`}>Verified</span>;
    if (verify === "code") return <span className={`${base} bg-emerald-50 text-emerald-700`}>Valid code</span>;
    return null;
  }
  if (status === "inferred") return <span className={`${base} bg-sky-50 text-sky-700`}>Estimated</span>;
  if (status === "missing") return <span className={`${base} bg-rose-50 text-rose-700`}>Missing</span>;
  if (status === "partial") return <span className={`${base} bg-amber-50 text-amber-700`}>Incomplete</span>;
  return <span className={`${base} bg-amber-50 text-amber-700`}>Check</span>;
}

const countryName = (value: string) => value.replace(/\s*\([A-Z]{3}\)$/, "");

export default function PassportDetailsForm({ result, onChange }: Props) {
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState<FieldKey | null>(null);
  const { details, status, mrzLines, valid } = result;

  const checks = mrzChecks(mrzLines[1]);
  const reviewCount = Object.values(status).filter((s) => s === "check" || s === "missing" || s === "partial").length;

  const json = () => JSON.stringify(details, null, 2);
  const copyJson = async () => {
    await navigator.clipboard.writeText(json());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const downloadJson = () => {
    const url = URL.createObjectURL(new Blob([json()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `passport-${details.passportNumber || "details"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="overflow-hidden rounded-2xl border border-paper-300 bg-white">
        <div className="flex items-center justify-between gap-3 bg-ink-900 px-5 py-3.5 text-white">
          <div>
            <p className="text-xs text-white/60">Passport</p>
            <p className="font-semibold">
              {details.issuingCountry ? countryName(details.issuingCountry) : "Unknown country"}
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              valid ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-300"
            }`}
          >
            {valid ? "Verified" : `${reviewCount} to check`}
          </span>
        </div>

        <form
          className="guilloche grid grid-cols-1 gap-x-6 gap-y-5 px-5 pt-5 pb-6 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          {FIELDS.map((f) => {
            const s = status[f.key];
            const value = details[f.key];
            const hint =
              f.key === "lastName" && s === "ok" && !value
                ? "This passport has no surname, only given names."
                : s === "inferred"
                  ? INFERRED_HINT[f.key]
                  : REVIEW_HINT[s];
            const flagged = s === "check" || s === "missing" || s === "partial";
            const color = FIELD_COLORS[f.key];
            return (
              <label
                key={f.key}
                className={`flex flex-col gap-1 ${f.wide ? "sm:col-span-2" : ""}`}
                onMouseEnter={() => setActive(f.key)}
                onMouseLeave={() => setActive(null)}
              >
                <span className="flex min-h-5 items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink-700/70">{f.label}</span>
                  <Badge status={s} verify={f.verify} />
                </span>
                <input
                  value={value}
                  placeholder={s === "missing" ? "Enter value" : ""}
                  onFocus={() => setActive(f.key)}
                  onBlur={() => setActive(null)}
                  onChange={(e) => onChange({ [f.key]: e.target.value })}
                  className={`w-full border-b-2 bg-transparent px-0.5 py-1.5 font-mono text-[15px] font-medium text-ink-950 uppercase outline-none placeholder:font-sans placeholder:text-sm placeholder:text-ink-700/40 placeholder:normal-case focus:border-gold-500 ${
                    flagged ? "border-amber-400" : "border-ink-900/15"
                  }`}
                  style={active === f.key && color ? { borderColor: color } : undefined}
                />
                {hint && <span className="text-xs text-ink-700/60">{hint}</span>}
              </label>
            );
          })}
        </form>

        <div className="border-t border-paper-300 bg-paper-50 px-5 py-4">
          <p className="mb-2 text-xs font-medium text-ink-700/70">MRZ</p>
          <MrzStrip lines={mrzLines} active={active} onHover={setActive} />
        </div>
      </div>

      {checks.length > 0 && (
        <div className="rounded-2xl border border-ink-900/10 bg-white px-5 py-4">
          <p className="mb-3 text-sm font-medium text-ink-900">Check digits</p>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {checks.map((c) => (
              <li key={c.label} className="flex items-center justify-between gap-2">
                <span className="text-ink-700/80">{c.label}</span>
                <span className={`font-medium ${c.ok ? "text-emerald-700" : "text-rose-700"}`}>
                  {c.ok ? "✓ Match" : "✕ No match"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={copyJson}
          className="rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-ink-800"
        >
          {copied ? "Copied" : "Copy JSON"}
        </button>
        <button
          type="button"
          onClick={downloadJson}
          className="rounded-lg border border-ink-900/15 bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-paper-50"
        >
          Download JSON
        </button>
      </div>

      <details className="rounded-2xl border border-ink-900/10 bg-white">
        <summary className="cursor-pointer px-5 py-3 text-sm font-medium text-ink-900">Raw OCR output</summary>
        <ul className="flex flex-col gap-3 border-t border-ink-900/10 px-5 py-4">
          {result.attempts.map((a) => (
            <li key={a.name} className="text-xs">
              <div className="flex items-center justify-between text-ink-700/70">
                <span>
                  {a.name}
                  {result.attempt.startsWith(a.name) ? " (used)" : ""}
                </span>
                <span>{a.score === null ? a.error || "not readable" : `${Math.floor(a.score)} of 9 fields`}</span>
              </div>
              {a.rawLines.length > 0 && (
                <pre className="mt-1 overflow-x-auto rounded-md bg-paper-100 px-2.5 py-1.5 font-mono text-[11px] leading-5 text-ink-900">
                  {a.rawLines.join("\n")}
                </pre>
              )}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
