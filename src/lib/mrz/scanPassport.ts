import { trimCanvas } from "./trimCanvas";
import { joinReads } from "./normalize";
import { readMrz } from "./toPassportDetails";
import type { AttemptLog, MrzWorkerResult, PassportResult, ScanProgress } from "./types";

const WORKER_URL = "/mrz/mrz-worker.js";

// Small photos are upscaled so MRZ characters are at least ~20px tall.
const MIN_WIDTH = 1400;
const MAX_WIDTH = 2400;

interface Attempt {
  name: string;
  scale: "auto" | number;
  enhance: boolean;
  sharpen?: boolean;
  // Part of the width to keep, the rest is blanked. Used to read each half
  // of an MRZ photographed at an angle on its own.
  keep?: [number, number];
}

// Tried in order until every check digit matches.
const ATTEMPTS: Attempt[] = [
  { name: "original", scale: "auto", enhance: false },
  { name: "contrast", scale: "auto", enhance: true },
  { name: "upscaled", scale: 2, enhance: true },
  { name: "sharpened", scale: 1.5, enhance: true, sharpen: true },
];

// Plain names for the progress list.
const PASS_NAMES: Record<string, string> = {
  original: "original image",
  contrast: "higher contrast",
  upscaled: "enlarged image",
  sharpened: "sharpened image",
  "left half": "left half",
  "right half": "right half",
};

const WORKER_STEPS: Record<string, string> = {
  detecting: "Finding the MRZ",
  ocrizing: "Reading the characters",
  parsing: "Checking the data",
};

// Run only when no attempt passed every check digit.
const HALVES: Attempt[] = [
  { name: "left half", scale: 2, enhance: true, keep: [0, 0.6] },
  { name: "right half", scale: 2, enhance: true, keep: [0.4, 1] },
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the image"));
    img.src = src;
  });
}

// Stretch the gray levels so the darkest 2% become black and the lightest
// 2% white. Lifts faded prints and cuts through mild glare.
function stretchContrast(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[d[i]]++;

  const total = w * h;
  let lo = 0, hi = 255, acc = 0;
  while (lo < 255 && (acc += hist[lo]) < total * 0.02) lo++;
  acc = 0;
  while (hi > 0 && (acc += hist[hi]) < total * 0.02) hi--;
  if (hi - lo < 20) return;

  const scale = 255 / (hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, (d[i] - lo) * scale));
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
}

// 3x3 sharpen on the gray channel. Helps soft phone photos where the OCR
// merges or drops narrow characters.
function sharpen(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const d = img.data;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const v =
        5 * src[i] - src[i - 4] - src[i + 4] - src[i - w * 4] - src[i + w * 4];
      d[i] = d[i + 1] = d[i + 2] = Math.max(0, Math.min(255, v));
    }
  }
  ctx.putImageData(img, 0, 0);
}

// Grayscale, resize, optional contrast stretch, trim borders.
function prepareImage(img: HTMLImageElement, attempt: Attempt): string {
  const w0 = img.naturalWidth;
  const h0 = img.naturalHeight;
  let scale = attempt.scale === "auto" ? Math.max(1, MIN_WIDTH / w0) : attempt.scale;
  scale = Math.min(scale, MAX_WIDTH / w0);
  scale = Math.max(scale, 0.25);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w0 * scale);
  canvas.height = Math.round(h0 * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context is not available");

  ctx.imageSmoothingQuality = "high";
  ctx.filter = "grayscale(1)";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  ctx.filter = "none";
  if (attempt.enhance) stretchContrast(ctx, canvas.width, canvas.height);
  if (attempt.sharpen) sharpen(ctx, canvas.width, canvas.height);

  const out = trimCanvas(canvas);
  if (attempt.keep) {
    const g = out.getContext("2d")!;
    const [from, to] = attempt.keep;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, out.width * from, out.height);
    g.fillRect(out.width * to, 0, out.width * (1 - to), out.height);
  }
  return out.toDataURL("image/png");
}

function runWorker(image: string, onProgress?: ScanProgress): Promise<MrzWorkerResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_URL);
    const finish = () => worker.terminate();

    worker.onerror = (e) => {
      finish();
      reject(new Error(e.message || "MRZ worker failed"));
    };
    worker.onmessage = (e: MessageEvent) => {
      const data = e.data;
      if (data?.type === "progress") onProgress?.(String(data.msg ?? "Processing"));
      else if (data?.type === "result") {
        finish();
        resolve(data.result as MrzWorkerResult);
      } else if (data?.type === "error") {
        finish();
        reject(new Error(String(data.error ?? "MRZ not found")));
      }
    };

    worker.postMessage({ cmd: "config", config: { fsRootUrl: window.location.origin } });
    worker.postMessage({ cmd: "process", image });
  });
}

/**
 * Detects and reads the MRZ of a passport image entirely in the browser.
 * Tries a few preprocessing variants and keeps the best reading.
 * The image never leaves the device.
 */
export async function scanPassport(
  src: string,
  onProgress?: ScanProgress
): Promise<PassportResult> {
  const img = await loadImage(src);
  let best = null as PassportResult | null;
  let lastError = "";
  const log: AttemptLog[] = [];

  const consider = (result: PassportResult | null) => {
    if (result && (!best || result.score > best.score)) best = result;
  };

  const read = async (attempt: Attempt): Promise<string[]> => {
    const label = PASS_NAMES[attempt.name] ?? attempt.name;
    onProgress?.(`Preparing ${label}`);
    try {
      const image = prepareImage(img, attempt);
      const raw = await runWorker(image, (m) => onProgress?.(`${WORKER_STEPS[m] ?? m} (${label})`));
      const lines = raw.ocrized ?? [];
      const result = readMrz(lines, attempt.name);
      log.push({ name: attempt.name, rawLines: lines, score: result?.score ?? null, error: raw.error });
      if (!result) lastError = raw.error || "MRZ found but could not be read";
      return lines;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Scan failed";
      log.push({ name: attempt.name, rawLines: [], score: null, error: lastError });
      return [];
    }
  };

  const fullReads: { name: string; lines: string[] }[] = [];
  for (const [i, attempt] of ATTEMPTS.entries()) {
    if (i > 0) onProgress?.("Not every check digit passed, trying again");
    const lines = await read(attempt);
    if (lines.length) fullReads.push({ name: attempt.name, lines });
    consider(readMrz(lines, attempt.name));
    if (best?.valid) break;
  }

  // Not fully valid: read each half on its own and join the pieces with
  // every full read. Fixes lines whose start or end the OCR dropped.
  if (!best?.valid && fullReads.length) {
    const [left, right] = [
      await read(HALVES[0]),
      await read(HALVES[1]),
    ];
    for (const { name, lines } of fullReads) {
      const withLeft = left.length ? joinReads(left, lines) : lines;
      consider(readMrz(withLeft, `${name} + left half`));
      if (right.length) {
        consider(readMrz(joinReads(withLeft, right), `${name} + both halves`));
        consider(readMrz(joinReads(lines, right), `${name} + right half`));
      }
    }
  }

  // Nothing passed a check: the text is too noisy to trust.
  if (best && best.score < 1) {
    lastError = "The MRZ was found but could not be read reliably. Try a sharper, straight-on photo without glare.";
    best = null;
  }
  if (!best) {
    throw new Error(
      lastError === "no roi found"
        ? "No MRZ found. Make sure the two lines at the bottom of the photo page are visible and sharp."
        : lastError || "Could not read the MRZ"
    );
  }
  return { ...best, attempts: log };
}
