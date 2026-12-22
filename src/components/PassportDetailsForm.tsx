"use client";

import { useState } from "react";
import type { FieldKey, FieldStatus, PassportDetails, PassportResult } from "@/lib/mrz";

interface Props {
  result: PassportResult;
  onChange: (patch: Partial<PassportDetails>) => void;
}

const FIELDS: { key: FieldKey; label: string }[] = [
  { key: "lastName", label: "Last name" },
  { key: "firstName", label: "First name" },
  { key: "passportNumber", label: "Passport number" },
  { key: "gender", label: "Gender" },
  { key: "dateOfBirth", label: "Date of birth" },
  { key: "nationality", label: "Nationality" },
  { key: "issuingCountry", label: "Issuing country" },
  { key: "expiryDate", label: "Valid till" },
  { key: "estimatedIssueDate", label: "Issued on" },
];

const STATUS: Record<FieldStatus, { dot: string; hint: string }> = {
  ok: { dot: "bg-emerald-500", hint: "" },
  check: { dot: "bg-amber-500", hint: "Check digit failed, please verify" },
  missing: { dot: "bg-red-500", hint: "Could not be read, please enter it" },
  inferred: { dot: "bg-sky-500", hint: "" },
  partial: { dot: "bg-amber-500", hint: "Only the year is in the MRZ, please add day and month" },
};

const INFERRED_HINT: Partial<Record<FieldKey, string>> = {
  estimatedIssueDate: "Not in the MRZ, estimated from expiry (10 year validity)",
  issuingCountry: "Blank or unreadable in the MRZ, assumed same as nationality",
};

export default function PassportDetailsForm({ result, onChange }: Props) {
  const [copied, setCopied] = useState(false);
  const { details, status, mrzLines, valid } = result;
  const needsReview = Object.values(status).filter(
    (s) => s === "check" || s === "missing" || s === "partial"
  ).length;

  const copyJson = async () => {
    await navigator.clipboard.writeText(JSON.stringify(details, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-zinc-900">Passport details</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            valid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
          }`}
        >
          {valid
            ? "All check digits valid"
            : `${needsReview} field${needsReview === 1 ? "" : "s"} to review`}
        </span>
      </div>

      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map(({ key, label }) => {
          const s = status[key];
          const hint =
            key === "lastName" && s === "ok" && !details.lastName
              ? "No surname on this passport, only given names"
              : s === "inferred"
                ? INFERRED_HINT[key]
                : STATUS[s].hint;
          return (
            <label key={key} className="flex flex-col gap-1.5">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
                <span className={`size-1.5 rounded-full ${STATUS[s].dot}`} />
                {label}
              </span>
              <input
                value={details[key]}
                onChange={(e) => onChange({ [key]: e.target.value })}
                className={`rounded-lg border px-3 py-2 text-sm text-zinc-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 ${
                  s === "check" || s === "missing" || s === "partial" ? "border-amber-300 bg-amber-50/40" : "border-zinc-300"
                }`}
              />
              {hint && <span className="text-[11px] text-zinc-400">{hint}</span>}
            </label>
          );
        })}
      </form>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-zinc-600">MRZ (after correction)</span>
        <pre className="overflow-x-auto rounded-lg bg-zinc-900 px-3 py-2 font-mono text-xs leading-5 text-zinc-100">
          {mrzLines.join("\n")}
        </pre>
      </div>

      <details className="text-xs text-zinc-600">
        <summary className="cursor-pointer font-medium">How it was read</summary>
        <ul className="mt-2 flex flex-col gap-2">
          {result.attempts.map((a) => (
            <li key={a.name}>
              <span className="font-medium">
                {a.name}
                {a.name === result.attempt ? " (used)" : ""}
              </span>
              : {a.score === null ? a.error || "not readable" : `${Math.floor(a.score)}/9 fields ok`}
              {a.rawLines.length > 0 && (
                <pre className="mt-1 overflow-x-auto rounded bg-zinc-100 px-2 py-1 font-mono text-[11px]">
                  {a.rawLines.join("\n")}
                </pre>
              )}
            </li>
          ))}
        </ul>
      </details>

      <button
        type="button"
        onClick={copyJson}
        className="w-fit rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
      >
        {copied ? "Copied" : "Copy as JSON"}
      </button>
    </div>
  );
}
