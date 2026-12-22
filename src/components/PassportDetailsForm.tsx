"use client";

import { useState } from "react";
import type { PassportDetails } from "@/lib/mrz";

interface Props {
  details: PassportDetails;
  mrzLines: string[];
  onChange: (patch: Partial<PassportDetails>) => void;
}

type Field = {
  key: keyof Omit<PassportDetails, "mrzValid">;
  label: string;
  hint?: string;
};

const FIELDS: Field[] = [
  { key: "firstName", label: "First name" },
  { key: "lastName", label: "Last name" },
  { key: "passportNumber", label: "Passport number" },
  { key: "gender", label: "Gender" },
  { key: "dateOfBirth", label: "Date of birth" },
  { key: "nationality", label: "Nationality" },
  { key: "issuingCountry", label: "Issuing country" },
  { key: "expiryDate", label: "Valid till" },
  {
    key: "estimatedIssueDate",
    label: "Issued on",
    hint: "Estimated from expiry (10 year validity)",
  },
];

export default function PassportDetailsForm({ details, mrzLines, onChange }: Props) {
  const [copied, setCopied] = useState(false);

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
            details.mrzValid
              ? "bg-emerald-50 text-emerald-700"
              : "bg-amber-50 text-amber-700"
          }`}
        >
          {details.mrzValid ? "Check digits valid" : "Check digits failed, review"}
        </span>
      </div>

      <form className="grid grid-cols-1 gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map(({ key, label, hint }) => (
          <label key={key} className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-zinc-600">{label}</span>
            <input
              value={details[key]}
              onChange={(e) => onChange({ [key]: e.target.value })}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
            />
            {hint && <span className="text-[11px] text-zinc-400">{hint}</span>}
          </label>
        ))}
      </form>

      {mrzLines.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-zinc-600">Raw MRZ</span>
          <pre className="overflow-x-auto rounded-lg bg-zinc-900 px-3 py-2 font-mono text-xs leading-5 text-zinc-100">
            {mrzLines.join("\n")}
          </pre>
        </div>
      )}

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
