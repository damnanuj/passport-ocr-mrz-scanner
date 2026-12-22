import type { MrzParsed, PassportDetails } from "./types";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

type Ymd = { y: number; m: number; d: number };

// MRZ dates are YYMMDD. Birth dates pivot on the current year,
// expiry dates are always assumed to be in the 2000s.
function parseYymmdd(value: string | undefined, kind: "birth" | "expiry"): Ymd | null {
  if (!value || !/^\d{6}$/.test(value)) return null;
  const yy = Number(value.slice(0, 2));
  const m = Number(value.slice(2, 4));
  const d = Number(value.slice(4, 6));
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;

  const currentYY = new Date().getFullYear() % 100;
  const century = kind === "expiry" || yy <= currentYY ? 2000 : 1900;
  return { y: century + yy, m, d };
}

function format({ y, m, d }: Ymd): string {
  return `${String(d).padStart(2, "0")}-${MONTHS[m - 1]}-${y}`;
}

// Most passports are valid for 10 years, issued the day after expiry minus 10y.
function estimateIssue(expiry: Ymd): string {
  const date = new Date(Date.UTC(expiry.y - 10, expiry.m - 1, expiry.d + 1));
  return format({
    y: date.getUTCFullYear(),
    m: date.getUTCMonth() + 1,
    d: date.getUTCDate(),
  });
}

function gender(sex?: string): string {
  if (sex === "male" || sex === "M") return "Male";
  if (sex === "female" || sex === "F") return "Female";
  return "";
}

const clean = (v?: string) => (v ?? "").replace(/</g, " ").trim();

export function toPassportDetails(parsed: MrzParsed): PassportDetails {
  const f = parsed.fields;
  const dob = parseYymmdd(f.birthDate, "birth");
  const expiry = parseYymmdd(f.expirationDate, "expiry");

  return {
    firstName: clean(f.firstName),
    lastName: clean(f.lastName),
    passportNumber: clean(f.documentNumber),
    nationality: clean(f.nationality),
    issuingCountry: clean(f.issuingState),
    gender: gender(f.sex),
    dateOfBirth: dob ? format(dob) : "",
    expiryDate: expiry ? format(expiry) : "",
    estimatedIssueDate: expiry ? estimateIssue(expiry) : "",
    mrzValid: Boolean(parsed.valid),
  };
}
