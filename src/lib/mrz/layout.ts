import { checkDigit, TD3_LENGTH } from "./normalize";
import type { FieldKey } from "./types";

/* Where each field sits in a TD3 (passport) MRZ, and which check digits pass.
 * Used to colour the MRZ by field and show the check digit results. */

export type SegmentKind = FieldKey | "type" | "personal" | "check";

export interface Segment {
  line: 0 | 1;
  start: number;
  end: number; // exclusive
  kind: SegmentKind;
  checkOk?: boolean; // for check digits
  label?: string;
}

export interface CheckResult {
  label: string;
  ok: boolean;
}

const isTd3 = (l?: string) => !!l && l.length === TD3_LENGTH && /^[A-Z0-9<]+$/.test(l);

export function mrzChecks(line2?: string): CheckResult[] {
  if (!isTd3(line2)) return [];
  const l = line2!;
  const personal = l.slice(28, 42);
  return [
    { label: "Passport number", ok: checkDigit(l.slice(0, 9)) === l[9] },
    { label: "Date of birth", ok: checkDigit(l.slice(13, 19)) === l[19] },
    { label: "Date of expiry", ok: checkDigit(l.slice(21, 27)) === l[27] },
    {
      label: "Personal number",
      ok: checkDigit(personal) === l[42] || (/^<+$/.test(personal) && l[42] === "<"),
    },
    {
      label: "Composite",
      ok: checkDigit(l.slice(0, 10) + l.slice(13, 20) + l.slice(21, 43)) === l[43],
    },
  ];
}

export function mrzSegments(lines: string[]): Segment[] {
  const segs: Segment[] = [];
  const [l1, l2] = lines;

  if (isTd3(l1)) {
    segs.push({ line: 0, start: 0, end: 2, kind: "type" });
    segs.push({ line: 0, start: 2, end: 5, kind: "issuingCountry" });
    const names = l1!.slice(5);
    const sep = names.indexOf("<<");
    const lastLetter = names.replace(/<+$/, "").length;
    if (sep === -1) {
      segs.push({ line: 0, start: 5, end: 5 + lastLetter, kind: "lastName" });
    } else {
      if (sep > 0) segs.push({ line: 0, start: 5, end: 5 + sep, kind: "lastName" });
      if (lastLetter > sep + 2) segs.push({ line: 0, start: 5 + sep + 2, end: 5 + lastLetter, kind: "firstName" });
    }
  }

  if (isTd3(l2)) {
    const checks = mrzChecks(l2);
    const cd = (at: number, i: number) =>
      segs.push({ line: 1, start: at, end: at + 1, kind: "check", checkOk: checks[i].ok, label: checks[i].label });
    segs.push({ line: 1, start: 0, end: 9, kind: "passportNumber" });
    cd(9, 0);
    segs.push({ line: 1, start: 10, end: 13, kind: "nationality" });
    segs.push({ line: 1, start: 13, end: 19, kind: "dateOfBirth" });
    cd(19, 1);
    segs.push({ line: 1, start: 20, end: 21, kind: "gender" });
    segs.push({ line: 1, start: 21, end: 27, kind: "expiryDate" });
    cd(27, 2);
    segs.push({ line: 1, start: 28, end: 42, kind: "personal" });
    cd(42, 3);
    cd(43, 4);
  }
  return segs;
}
