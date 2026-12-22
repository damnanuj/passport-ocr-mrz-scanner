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
  sub: string; // second language, as printed on passports
  verify: "check" | "code" | "read" | "none"; // how the value is confirmed
  wide?: boolean;
}

const FIELDS: FieldDef[] = [
  { key: "lastName", label: "Surname", sub: "Nom", verify: "read", wide: true },
  { key: "firstName", label: "Given names", sub: "Prénoms", verify: "read", wide: true },
  { key: "passportNumber", label: "Passport No.", sub: "N° du passeport", verify: "check" },
  { key: "gender", label: "Sex", sub: "Sexe", verify: "read" },
  { key: "dateOfBirth", label: "Date of birth", sub: "Date de naissance", verify: "check" },
  { key: "nationality", label: "Nationality", sub: "Nationalité", verify: "code" },
  { key: "issuingCountry", label: "Issuing state", sub: "État émetteur", verify: "code" },
  { key: "expiryDate", label: "Date of expiry", sub: "Date d'expiration", verify: "check" },
  { key: "estimatedIssueDate", label: "Date of issue", sub: "Date de délivrance", verify: "none" },
];

const INFERRED_HINT: Partial<Record<FieldKey, string>> = {
  estimatedIssueDate: "Not in the MRZ · estimated as expiry minus 10 years",
  issuingCountry: "Blank or unreadable in the MRZ · assumed same as nationality",
};

const REVIEW_HINT: Partial<Record<FieldStatus, string>> = {
  check: "Check digit failed · compare with the photo page",
  missing: "Could not be read · please enter it",
  partial: "Only the year is in the MRZ · add day and month",
};

function Badge({ status, verify }: { status: FieldStatus; verify: FieldDef["verify"] }) {
  const base =
    "inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] tracking-wider whitespace-nowrap uppercase";
  if (status === "ok") {
    if (verify === "check") return <span className={`${base} bg-emerald-50 text-emerald-700`}>✓ Check digit</span>;
    if (verify === "code") return <span className={`${base} bg-emerald-50 text-emerald-700`}>✓ ISO code</span>;
    return <span className={`${base} bg-ink-900/5 text-ink-700`}>Read</span>;
  }
  if (status === "inferred") return <span className={`${base} bg-sky-50 text-sky-700`}>Derived</span>;
  if (status === "missing") return <span className={`${base} bg-rose-50 text-rose-700`}>Missing</span>;
  if (status === "partial") return <span className={`${base} bg-amber-50 text-amber-700`}>Partial</span>;
  return <span className={`${base} bg-amber-50 text-amber-700`}>Review</span>;
}

const countryTitle = (value: string) => value.replace(/\s*\([A-Z]{3}\)$/, "").toUpperCase();

export default function PassportDetailsForm({ result, onChange }: Props) {
  const [copied, setCopied] = useState(false);
  const [active, setActive] = useState<FieldKey | null>(null);
  const { details, status, mrzLines, valid } = result;

  const checks = mrzChecks(mrzLines[1]);
  const checksOk = checks.filter((c) => c.ok).length;
  const reviewCount = Object.values(status).filter((s) => s === "check" || s === "missing" || s === "partial").length;
  // An empty surname on a single-name passport still counts as read.
  const readCount = FIELDS.filter((f) => status[f.key] !== "missing").length;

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
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <Stat
          label="Check digits"
          value={checks.length ? `${checksOk}/${checks.length}` : "–"}
          tone={checks.length && checksOk === checks.length ? "good" : "warn"}
        />
        <Stat label="Fields read" value={`${readCount}/${FIELDS.length}`} tone={readCount === FIELDS.length ? "good" : "neutral"} />
        <Stat label="To review" value={String(reviewCount)} tone={reviewCount ? "warn" : "good"} />
      </div>

      {/* Data page */}
      <div className="guilloche relative overflow-hidden rounded-2xl border border-paper-300 shadow-[0_20px_50px_-25px_rgba(11,27,51,0.45)]">
        <div className="flex items-center justify-between gap-3 bg-ink-900 px-5 py-3 text-white">
          <div>
            <p className="font-mono text-[10px] tracking-[0.3em] text-gold-400 uppercase">Passport · Passeport</p>
            <p className="font-serif text-xl leading-tight">
              {details.issuingCountry ? countryTitle(details.issuingCountry) : "Unknown state"}
            </p>
          </div>
          <div className="text-right font-mono">
            <p className="text-[10px] tracking-widest text-white/50 uppercase">Type / Code</p>
            <p className="text-sm text-gold-300">
              P · {details.issuingCountry.match(/\(([A-Z]{3})\)/)?.[1] ?? "—"}
            </p>
          </div>
        </div>

        <div
          className={`stamp pointer-events-none absolute top-16 right-4 z-10 grid size-24 place-items-center rounded-full border-[3px] border-double text-center font-mono text-[10px] leading-tight font-bold tracking-widest uppercase opacity-85 sm:right-6 ${
            valid ? "border-emerald-600 text-emerald-700" : "border-amber-600 text-amber-700"
          }`}
        >
          <span>
            {valid ? "MRZ" : "Needs"}
            <br />
            <span className="text-sm">{valid ? "Verified" : "Review"}</span>
            <br />
            {checks.length ? `${checksOk}/${checks.length} ✓` : ""}
          </span>
        </div>

        <form
          className="grid grid-cols-1 gap-x-6 gap-y-4 px-5 pt-5 pb-6 sm:grid-cols-2"
          onSubmit={(e) => e.preventDefault()}
        >
          {FIELDS.map((f) => {
            const s = status[f.key];
            const value = details[f.key];
            const hint =
              f.key === "lastName" && s === "ok" && !value
                ? "No surname on this passport, only given names"
                : s === "inferred"
                  ? INFERRED_HINT[f.key]
                  : REVIEW_HINT[s];
            const flagged = s === "check" || s === "missing" || s === "partial";
            const color = FIELD_COLORS[f.key];
            return (
              <label
                key={f.key}
                className={`group flex flex-col gap-1 ${f.wide ? "sm:col-span-2 sm:pr-28" : ""}`}
                onMouseEnter={() => setActive(f.key)}
                onMouseLeave={() => setActive(null)}
              >
                <span className="flex min-w-0 items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-[11px] text-ink-700/70">
                    <span className="font-semibold tracking-wide text-ink-800 uppercase">{f.label}</span>
                    <span className="text-ink-700/50"> / {f.sub}</span>
                  </span>
                  <Badge status={s} verify={f.verify} />
                </span>
                <input
                  value={value}
                  placeholder={s === "missing" ? "Enter value" : ""}
                  onFocus={() => setActive(f.key)}
                  onBlur={() => setActive(null)}
                  onChange={(e) => onChange({ [f.key]: e.target.value })}
                  className={`w-full border-b-2 bg-transparent px-0.5 py-1.5 font-mono text-[15px] font-medium tracking-wide text-ink-950 uppercase outline-none placeholder:text-rose-400/70 placeholder:normal-case focus:border-gold-500 ${
                    flagged ? "border-amber-400 bg-amber-50/50" : "border-ink-900/15"
                  }`}
                  style={active === f.key && color ? { borderColor: color } : undefined}
                />
                {hint && <span className="text-[11px] text-ink-700/55">{hint}</span>}
              </label>
            );
          })}
        </form>

        <div className="border-t border-dashed border-paper-300 bg-paper-50/70 px-5 py-4">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.25em] text-gold-600 uppercase">
            <span>Machine readable zone</span>
            <span className="hidden tracking-normal text-ink-700/50 normal-case sm:inline">
              hover a field to see its characters
            </span>
          </div>
          <MrzStrip lines={mrzLines} active={active} onHover={setActive} />
        </div>
      </div>

      {/* Check digits */}
      {checks.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {checks.map((c) => (
            <div
              key={c.label}
              className={`rounded-lg border px-3 py-2 ${
                c.ok ? "border-emerald-200 bg-emerald-50/60" : "border-rose-200 bg-rose-50/60"
              }`}
            >
              <p className={`font-mono text-xs font-semibold ${c.ok ? "text-emerald-700" : "text-rose-700"}`}>
                {c.ok ? "✓ PASS" : "✕ FAIL"}
              </p>
              <p className="text-[11px] text-ink-700/70">{c.label}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={copyJson}
          className="rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-ink-800"
        >
          {copied ? "Copied ✓" : "Copy as JSON"}
        </button>
        <button
          type="button"
          onClick={downloadJson}
          className="rounded-lg border border-ink-900/15 bg-white px-4 py-2 text-sm font-medium text-ink-900 hover:bg-paper-50"
        >
          Download JSON
        </button>
      </div>

      <details className="rounded-xl border border-ink-900/10 bg-white">
        <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-sm font-medium text-ink-900">
          How it was read
          <span className="font-mono text-[11px] text-ink-700/60">
            {result.attempts.length} pass{result.attempts.length === 1 ? "" : "es"} · used {result.attempt}
          </span>
        </summary>
        <ul className="flex flex-col gap-3 border-t border-ink-900/10 px-4 py-3">
          {result.attempts.map((a) => (
            <li key={a.name} className="text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink-900">
                  {a.name}
                  {result.attempt.startsWith(a.name) && (
                    <span className="ml-2 rounded bg-gold-300/40 px-1.5 py-0.5 font-mono text-[10px] text-gold-600 uppercase">
                      used
                    </span>
                  )}
                </span>
                <span className="font-mono text-ink-700/60">
                  {a.score === null ? a.error || "not readable" : `${Math.floor(a.score)}/9 fields ok`}
                </span>
              </div>
              {a.rawLines.length > 0 && (
                <pre className="mt-1 overflow-x-auto rounded-md bg-ink-950 px-2.5 py-1.5 font-mono text-[11px] leading-5 text-scan-400/90">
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

function Stat({ label, value, tone }: { label: string; value: string; tone: "good" | "warn" | "neutral" }) {
  const color = tone === "good" ? "text-emerald-600" : tone === "warn" ? "text-amber-600" : "text-ink-900";
  return (
    <div className="rounded-xl border border-ink-900/10 bg-white px-4 py-3">
      <p className="font-mono text-[10px] tracking-[0.2em] text-ink-700/60 uppercase">{label}</p>
      <p className={`mt-0.5 font-mono text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}
