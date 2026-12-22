import { parse, states, type Details, type ParseResult } from "mrz";
import { normalizeLines, TD3_LENGTH } from "./normalize";
import type { FieldKey, FieldStatus, PassportDetails, PassportResult } from "./types";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

type Ymd = { y: number; m: number; d: number };

// MRZ dates are YYMMDD. Birth dates pivot on the current year,
// expiry dates are always assumed to be in the 2000s.
function parseYymmdd(value: string | null | undefined, kind: "birth" | "expiry"): Ymd | null {
  if (!value || !/^\d{6}$/.test(value)) return null;
  const yy = Number(value.slice(0, 2));
  const m = Number(value.slice(2, 4));
  const d = Number(value.slice(4, 6));
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;

  const currentYY = new Date().getFullYear() % 100;
  const century = kind === "expiry" || yy <= currentYY ? 2000 : 1900;
  return { y: century + yy, m, d };
}

const format = ({ y, m, d }: Ymd) => `${String(d).padStart(2, "0")}-${MONTHS[m - 1]}-${y}`;

// ICAO allows unknown month / day ("00" or "<<"). Keep the year in that case.
function parseYearOnly(value: string, kind: "birth" | "expiry"): number | null {
  const m = /^(\d{2})(00|<<)(00|<<)$/.exec(value);
  if (!m) return null;
  const yy = Number(m[1]);
  const currentYY = new Date().getFullYear() % 100;
  return (kind === "expiry" || yy <= currentYY ? 2000 : 1900) + yy;
}

// Most passports are valid for 10 years, issued the day after expiry minus 10y.
function estimateIssue(expiry: Ymd): string {
  const date = new Date(Date.UTC(expiry.y - 10, expiry.m - 1, expiry.d + 1));
  return format({ y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() });
}

function gender(sex?: string | null): string {
  if (sex === "male" || sex === "M") return "Male";
  if (sex === "female" || sex === "F") return "Female";
  return "";
}

const clean = (v?: string | null) => (v ?? "").replace(/</g, " ").replace(/\s+/g, " ").trim();

// "India" from IND, without ISO suffixes like "(the)".
function countryName(code?: string | null): string {
  if (!code) return "";
  const name = (states as Record<string, string>)[code];
  return name ? `${name.replace(/\s*\(the\)\s*$/i, "")} (${code})` : code;
}

function tryParse(lines: string[]): ParseResult | null {
  try {
    return parse(lines, { autocorrect: true });
  } catch {
    return null;
  }
}

// Line 2 holds number, nationality, dates and sex. When line 1 is unreadable,
// parse line 2 against a blank line 1 so those fields are still recovered.
function blankLine1(line2: string) {
  return `P<${line2.slice(10, 13)}`.padEnd(TD3_LENGTH, "<");
}

export function readMrz(rawLines: string[], attempt: string): PassportResult | null {
  const { line1, line2, partialNames, docTruncated } = normalizeLines(rawLines, (c) => c in states);
  if (!line2) return null;

  let line1Usable = Boolean(line1);
  let issuingFilled = false;
  let result = line1 ? tryParse([line1, line2]) : null;

  // Some samples leave the issuing state blank ("P<<NAME"), which shifts the
  // name. Fill the slot from the nationality on line 2 and parse again.
  if (line1 && result && /</.test(line1.slice(2, 5))) {
    const filled = `P<${line2.slice(10, 13)}${line1.slice(2).replace(/^<+/, "")}`
      .padEnd(TD3_LENGTH, "<")
      .slice(0, TD3_LENGTH);
    const retry = tryParse([filled, line2]);
    if (retry) {
      result = retry;
      issuingFilled = true;
    }
  }
  const line1Fields = new Set(["documentCode", "issuingState", "lastName", "firstName"]);
  // If line 1 is garbage, the names come out invalid; re-read line 2 alone.
  if (
    !result ||
    result.details.filter((d) => d.field && line1Fields.has(d.field) && !d.valid).length >= 2
  ) {
    const fallback = tryParse([blankLine1(line2), line2]);
    if (fallback) {
      result = fallback;
      line1Usable = false;
    }
  }
  if (!result) return null;

  const byField = new Map<string, Details>();
  for (const d of result.details) if (d.field) byField.set(d.field, d);

  const value = (f: string) => byField.get(f)?.value ?? null;
  const fieldOk = (f: string, check?: string) => {
    const d = byField.get(f);
    if (!d || !d.value) return false;
    if (!d.valid) return false;
    return check ? byField.get(check)?.valid !== false : true;
  };
  const status = (f: string, check?: string, present = true): FieldStatus =>
    !present || !value(f) ? "missing" : fieldOk(f, check) ? "ok" : "check";

  const dob = parseYymmdd(value("birthDate"), "birth");
  const expiry = parseYymmdd(value("expirationDate"), "expiry");
  // Year only, when the MRZ leaves month and day blank.
  const dobYear = dob ? null : parseYearOnly(line2.slice(13, 19), "birth");
  const expiryYear = expiry ? null : parseYearOnly(line2.slice(21, 27), "expiry");
  const issuing = line1Usable && !issuingFilled ? value("issuingState") : null;
  const nationality = value("nationality");

  // Names from a line cut off at the start: "SURNAME<<GIVEN" or just given
  // names. Shown for review since the start may be missing.
  let partialFirst = "";
  let partialLast = "";
  if (!line1Usable && partialNames) {
    const [a, b] = partialNames.split(/<<+/);
    if (b) [partialLast, partialFirst] = [clean(a), clean(b)];
    else partialFirst = clean(a);
  }

  const details: PassportDetails = {
    firstName: line1Usable ? clean(value("firstName")) : partialFirst,
    lastName: line1Usable ? clean(value("lastName")) : partialLast,
    passportNumber: clean(value("documentNumber")),
    nationality: countryName(nationality),
    // Issuing state is usually the holder's nationality when unreadable.
    issuingCountry: countryName(issuing ?? nationality),
    gender: gender(value("sex")),
    dateOfBirth: dob ? format(dob) : dobYear ? String(dobYear) : "",
    expiryDate: expiry ? format(expiry) : expiryYear ? String(expiryYear) : "",
    estimatedIssueDate: expiry
      ? estimateIssue(expiry)
      : expiryYear
        ? String(expiryYear - 10)
        : "",
  };

  const st: Record<FieldKey, FieldStatus> = {
    firstName: !line1Usable && partialFirst ? "check" : status("firstName", undefined, line1Usable),
    // Single-name passports leave the surname empty on purpose.
    lastName:
      line1Usable && !value("lastName") && value("firstName")
        ? "ok"
        : !line1Usable && partialLast
          ? "check"
          : status("lastName", undefined, line1Usable),
    passportNumber: docTruncated
      ? value("documentNumber")
        ? "check"
        : "missing"
      : status("documentNumber", "documentNumberCheckDigit"),
    nationality: status("nationality"),
    issuingCountry: issuing
      ? status("issuingState")
      : nationality
        ? "inferred"
        : "missing",
    gender: details.gender ? status("sex") : "missing",
    dateOfBirth: dob ? status("birthDate", "birthDateCheckDigit") : dobYear ? "partial" : "missing",
    expiryDate: expiry
      ? status("expirationDate", "expirationDateCheckDigit")
      : expiryYear
        ? "partial"
        : "missing",
    estimatedIssueDate: expiry || expiryYear ? "inferred" : "missing",
  };

  // Fields that passed, with longer names breaking ties between attempts.
  const score =
    Object.values(st).filter((s) => s === "ok").length +
    (details.firstName.length + details.lastName.length) / 1000;
  return {
    details,
    status: st,
    mrzLines: [line1Usable ? line1! : "(line 1 unreadable)", line2],
    rawLines,
    valid: result.valid && line1Usable,
    score,
    attempt,
    attempts: [],
  };
}
