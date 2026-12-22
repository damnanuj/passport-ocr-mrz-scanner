/*
 * Repairs raw OCR output into two 44-character TD3 (passport) MRZ lines.
 *
 * Typical OCR mistakes on passport MRZs:
 * - filler "<" read as "K", "C" or "L" inside long filler runs
 * - a few filler characters dropped or doubled, so a line is 41-46 long
 * - stray spaces and lower case letters
 * Letter / digit swaps inside fields (O vs 0, I vs 1) are fixed later by the
 * parser's autocorrect, which knows the type of each position.
 */

export const TD3_LENGTH = 44;

const clean = (line: string) =>
  line
    .toUpperCase()
    .replace(/[«‹(\[{]/g, "<")
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9<]/g, "");

// Inside a filler run, lone K / C / L between "<" characters are fillers too.
function fixFillerRuns(line: string): string {
  let out = line;
  for (let i = 0; i < 3; i++) {
    out = out.replace(/<[KCL](?=<)/g, "<<").replace(/<[KCL]{2}(?=<<)/g, "<<<");
  }
  return out;
}

// Line 1 ends with fillers: K / C / L at the very end after "<<" are fillers.
function fixTrailingFillers(line: string): string {
  return line.replace(/<<[<KCL]*$/, (m) => "<".repeat(m.length));
}

// Pad or trim a line to 44 characters by growing or shrinking its longest
// filler run, which is where OCR usually drops or adds characters.
function fitLength(line: string, keepEnd: number): string {
  let out = line;
  while (out.length !== TD3_LENGTH) {
    const runs = [...out.matchAll(/<{2,}/g)];
    // Prefer runs that do not touch the protected tail (check digits).
    const usable = runs.filter((r) => r.index! + r[0].length <= out.length - keepEnd);
    const pool = usable.length ? usable : runs;
    if (!pool.length) break;
    const longest = pool.reduce((a, b) => (b[0].length > a[0].length ? b : a));
    const at = longest.index! + longest[0].length;
    if (out.length < TD3_LENGTH) out = out.slice(0, at) + "<" + out.slice(at);
    else out = out.slice(0, at - 1) + out.slice(at);
  }
  if (out.length > TD3_LENGTH) out = out.slice(0, TD3_LENGTH);
  if (out.length < TD3_LENGTH) out = out.padEnd(TD3_LENGTH, "<");
  return out;
}

const looksLikeLine1 = (l: string) => /^P[A-Z<]/.test(l);

/* ---------- Country codes ----------
 * OCR often turns D into O or 0 (IND -> INO). Try lookalike swaps until the
 * code is a real country.
 */
const LOOKALIKE: Record<string, string[]> = {
  O: ["D", "Q", "C"], D: ["O"], Q: ["O"], C: ["G", "O"], G: ["C"],
  I: ["L", "T"], L: ["I"], T: ["I"], U: ["V"], V: ["U"], K: ["X"],
  "0": ["O", "D"], "1": ["I"], "5": ["S"], "8": ["B"], "2": ["Z"],
};

export function fixCountryCode(code: string, known: (c: string) => boolean): string {
  if (known(code)) return code;
  const letters = [...code].map((c) => (/[A-Z<]/.test(c) ? c : TO_LETTER[c] ?? c));
  const base = letters.join("");
  if (known(base)) return base;
  for (let i = 0; i < 3; i++) {
    for (const alt of LOOKALIKE[letters[i]] ?? []) {
      const cand = base.slice(0, i) + alt + base.slice(i + 1);
      if (known(cand)) return cand;
    }
  }
  return code;
}

/* ---------- Line 2 anchoring ----------
 * Line 2 has a fixed block at columns 10-27:
 *   nationality(3) birthDate(6) check(1) sex(1) expiry(6) check(1)
 * Finding that block (and confirming it with the two check digits) tells us
 * exactly where every other field sits, even when OCR dropped or cut off
 * characters at the start or end of the line.
 */

const TO_DIGIT: Record<string, string> = {
  O: "0", Q: "0", D: "0", U: "0", I: "1", L: "1", J: "1",
  Z: "2", S: "5", G: "6", T: "7", B: "8", A: "4",
};
const TO_LETTER: Record<string, string> = {
  "0": "O", "1": "I", "2": "Z", "5": "S", "6": "G", "8": "B",
};
const TO_SEX: Record<string, string> = {
  P: "F", E: "F", T: "F", "7": "F", N: "M", H: "M", W: "M",
};

const asDigit = (c: string) => (/[0-9]/.test(c) ? c : TO_DIGIT[c] ?? null);
const asLetter = (c: string) => (/[A-Z<]/.test(c) ? c : TO_LETTER[c] ?? null);
const asSex = (c: string) => (/[MF<]/.test(c) ? c : TO_SEX[c] ?? null);

export function checkDigit(s: string): string {
  const weights = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const v = c === "<" ? 0 : /[0-9]/.test(c) ? Number(c) : c.charCodeAt(0) - 55;
    sum += v * weights[i % 3];
  }
  return String(sum % 10);
}

interface Anchor {
  at: number; // index of the birth date in the OCR line
  dates: string; // corrected 15 character date block
  score: number;
}

// The date block: birthDate(6) check(1) sex(1) expiry(6) check(1).
function findAnchor(line: string): Anchor | null {
  let best: Anchor | null = null;
  for (let i = 2; i + 15 <= line.length; i++) {
    const chars: string[] = [];
    let ok = true;
    for (let k = 0; k < 15 && ok; k++) {
      const fixed = k === 7 ? asSex(line[i + k]) : asDigit(line[i + k]);
      if (fixed === null) ok = false;
      else chars.push(fixed);
    }
    if (!ok) continue;
    const dates = chars.join("");
    let score = 0;
    if (checkDigit(dates.slice(0, 6)) === dates[6]) score += 2;
    if (checkDigit(dates.slice(8, 14)) === dates[14]) score += 2;
    // Prefer the standard column (13).
    if (i === 13) score += 1;
    if (!best || score > best.score) best = { at: i, dates, score };
  }
  return best && best.score >= 2 ? best : null;
}

// Fit the personal number part (after the dates) to exactly 16 characters.
function fitTail(tail: string): string {
  let t = tail;
  while (t.length !== 16) {
    const runs = [...t.slice(0, Math.max(0, t.length - 2)).matchAll(/<+/g)];
    if (!runs.length) break;
    const longest = runs.reduce((a, b) => (b[0].length > a[0].length ? b : a));
    const at = longest.index! + longest[0].length;
    t = t.length < 16 ? t.slice(0, at) + "<" + t.slice(at) : t.slice(0, at - 1) + t.slice(at);
  }
  if (t.length > 16) t = t.slice(t.length - 16);
  return t.padStart(16, "<");
}

interface Line2 {
  line: string;
  docTruncated: boolean; // start of the line was cut off
}

function anchorLine2(
  line: string,
  known: (c: string) => boolean,
  issuing: string | null
): Line2 | null {
  const a = findAnchor(line);
  if (!a) return null;

  // Nationality is the 3 letters before the dates.
  let natStart = a.at - 3;
  let nat = fixCountryCode([...line.slice(natStart, a.at)].map((c) => asLetter(c) ?? c).join(""), known);
  if (!known(nat) && issuing) {
    // One letter dropped (IND read as IN): the 2 letters before the dates
    // match the issuing state, which is almost always the nationality.
    const two = line.slice(a.at - 2, a.at);
    if (issuing.startsWith(two) || issuing.endsWith(two)) {
      nat = issuing;
      natStart = a.at - 2;
    }
  }

  const head = line.slice(0, natStart);
  // Document number + its check digit: 10 characters before nationality.
  // If OCR cut the start off, the unknown part is left as fillers.
  const doc = head.length >= 10 ? head.slice(head.length - 10) : head.padStart(10, "<");
  return {
    line: doc + nat + a.dates + fitTail(line.slice(a.at + 15)),
    docTruncated: head.length < 9,
  };
}

export interface MrzLines {
  line1: string | null;
  line2: string | null;
  partialNames?: string | null;
  docTruncated?: boolean;
}

/** Picks and repairs the two passport MRZ lines from OCR output. */
export function normalizeLines(
  raw: string[],
  known: (code: string) => boolean = () => true
): MrzLines {
  const lines = raw.map(clean).filter((l) => l.length >= 20);
  if (!lines.length) return { line1: null, line2: null };

  // Line 1 must start with "P" (passport); a line cut off at the start
  // would shift every name character, so it is not used.
  let i1 = lines.findIndex((l) => looksLikeLine1(l) && l.length >= 30);
  let line1 = i1 >= 0 ? fitLength(fixTrailingFillers(fixFillerRuns(lines[i1])), 0) : null;
  if (line1 && !line1.slice(2, 5).includes("<")) {
    line1 = line1.slice(0, 2) + fixCountryCode(line1.slice(2, 5), known) + line1.slice(5);
  }
  const issuing = line1 && known(line1.slice(2, 5)) ? line1.slice(2, 5) : null;

  // Line 2 is the one whose date block can be anchored.
  let i2 = -1;
  let line2: string | null = null;
  let docTruncated = false;
  for (let i = lines.length - 1; i >= 0 && !line2; i--) {
    if (i === i1) continue;
    const anchored = anchorLine2(fixFillerRuns(lines[i]), known, issuing);
    if (anchored) {
      i2 = i;
      line2 = anchored.line;
      docTruncated = anchored.docTruncated;
    }
  }
  // No anchor: fall back to the last long line, padded to length.
  if (!line2) {
    const longLines = lines.filter((l, i) => i !== i1 && l.length >= 30);
    if (!longLines.length) return { line1, line2: null };
    i2 = lines.lastIndexOf(longLines[longLines.length - 1]);
    line2 = fitLength(fixFillerRuns(lines[i2]), 2);
  }
  if (i1 === i2) i1 = -1;

  // A name line cut off at the start: keep it separately so the visible
  // names can still be shown (marked for review).
  let partialNames: string | null = null;
  if (!line1) {
    const other = lines.find((l, i) => i !== i2 && /^[A-Z<]+$/.test(l) && /[A-Z]{3}/.test(l));
    if (other) partialNames = fixTrailingFillers(fixFillerRuns(other)).replace(/<+$/, "");
  }

  return { line1, line2, partialNames, docTruncated };
}

/* ---------- Joining partial reads ----------
 * Photos taken at an angle make characters on one side bigger than on the
 * other, and the OCR then drops the side that does not match. Reading each
 * half on its own and joining the pieces where they overlap recovers them.
 */

const MIN_OVERLAP = 6;

// Longest common substring of a and b, preferring matches further right in a.
function longestOverlap(a: string, b: string): { i: number; j: number; len: number } | null {
  let best = { i: 0, j: 0, len: 0 };
  let prev = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array<number>(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      if (a[i - 1] !== b[j - 1]) continue;
      cur[j] = prev[j - 1] + 1;
      // Filler runs match anywhere, so require at least one non-filler.
      const run = a.slice(i - cur[j], i);
      if (cur[j] >= best.len && /[A-Z0-9]/.test(run)) {
        best = { i: i - cur[j], j: j - cur[j], len: cur[j] };
      }
    }
    prev = cur;
  }
  return best.len >= MIN_OVERLAP ? best : null;
}

/** Joins two reads of one line: `start` covers the left, `end` the right. */
export function joinLine(start: string, end: string): string | null {
  const a = clean(start);
  const b = clean(end);
  const m = longestOverlap(a, b);
  if (!m) return null;
  return a.slice(0, m.i) + b.slice(m.j);
}

/** Joins two OCR results line by line, pairing lines from the bottom. */
export function joinReads(start: string[], end: string[]): string[] {
  const a = start.map(clean).filter((l) => l.length >= 10);
  const b = end.map(clean).filter((l) => l.length >= 10);
  const n = Math.max(a.length, b.length);
  const out: string[] = [];
  for (let k = 1; k <= n; k++) {
    const la = a[a.length - k];
    const lb = b[b.length - k];
    const joined = la && lb ? joinLine(la, lb) : null;
    // Keep whichever piece is longer when they do not overlap.
    out.unshift(joined ?? ((la?.length ?? 0) >= (lb?.length ?? 0) ? la : lb));
  }
  return out;
}
