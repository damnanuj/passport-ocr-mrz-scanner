/*
 * Finds the four corners of a passport page in a photo, without OpenCV.
 *
 * 1. Downscale to ~360px and convert to gray, then blur.
 * 2. Sobel edges; keep the strongest ~10% as edge pixels.
 * 3. Hough transform: every edge pixel votes for lines whose normal is close
 *    to its gradient direction.
 * 4. Pick the outermost strong near-horizontal line in the top and bottom
 *    halves and near-vertical line in the left and right halves. A side with
 *    no strong line falls back to the image border (already cropped scans).
 * 5. Intersect the four lines and check the shape is a sensible quad.
 */

export interface Point {
  x: number;
  y: number;
}

/** Corners in image pixels: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Point, Point, Point, Point];

const WORK_SIZE = 360;
const THETA_STEPS = 180;
const ANGLE_WINDOW = 12; // degrees around the gradient direction

interface Line {
  theta: number; // normal angle in radians
  rho: number;
  votes: number;
}

export function fullQuad(w: number, h: number): Quad {
  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    { x: w, y: h },
    { x: 0, y: h },
  ];
}

function grayscale(img: HTMLImageElement, w: number, h: number): Float32Array {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.filter = "blur(1.5px)";
  ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  }
  return gray;
}

function houghLines(gray: Float32Array, w: number, h: number): { acc: Uint32Array; diag: number } {
  const mag = new Float32Array(w * h);
  const dir = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        gray[i - w + 1] + 2 * gray[i + 1] + gray[i + w + 1] -
        gray[i - w - 1] - 2 * gray[i - 1] - gray[i + w - 1];
      const gy =
        gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1] -
        gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1];
      mag[i] = Math.hypot(gx, gy);
      dir[i] = Math.atan2(gy, gx);
    }
  }

  // Threshold at the 90th percentile of edge strength.
  const sorted = Float32Array.from(mag).sort();
  const threshold = Math.max(40, sorted[Math.floor(sorted.length * 0.9)]);

  const diag = Math.ceil(Math.hypot(w, h));
  const acc = new Uint32Array(THETA_STEPS * (2 * diag + 1));
  const cos = new Float32Array(THETA_STEPS);
  const sin = new Float32Array(THETA_STEPS);
  for (let t = 0; t < THETA_STEPS; t++) {
    cos[t] = Math.cos((t * Math.PI) / THETA_STEPS);
    sin[t] = Math.sin((t * Math.PI) / THETA_STEPS);
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (mag[i] < threshold) continue;
      // Gradient direction as a line normal in [0, 180).
      let deg = (dir[i] * 180) / Math.PI;
      if (deg < 0) deg += 180;
      const center = Math.round(deg) % THETA_STEPS;
      for (let k = -ANGLE_WINDOW; k <= ANGLE_WINDOW; k++) {
        const t = (center + k + THETA_STEPS) % THETA_STEPS;
        const rho = Math.round(x * cos[t] + y * sin[t]);
        acc[t * (2 * diag + 1) + rho + diag]++;
      }
    }
  }
  return { acc, diag };
}

// Local maxima of the accumulator.
function peaks(acc: Uint32Array, diag: number, minVotes: number): Line[] {
  const rows = 2 * diag + 1;
  const out: Line[] = [];
  for (let t = 0; t < THETA_STEPS; t++) {
    for (let r = 0; r < rows; r++) {
      const v = acc[t * rows + r];
      if (v < minVotes) continue;
      let isMax = true;
      for (let dt = -3; dt <= 3 && isMax; dt++) {
        const tt = (t + dt + THETA_STEPS) % THETA_STEPS;
        for (let dr = -5; dr <= 5; dr++) {
          const rr = r + dr;
          if (rr < 0 || rr >= rows || (dt === 0 && dr === 0)) continue;
          if (acc[tt * rows + rr] > v) {
            isMax = false;
            break;
          }
        }
      }
      if (isMax) out.push({ theta: (t * Math.PI) / THETA_STEPS, rho: r - diag, votes: v });
    }
  }
  return out;
}

function intersect(a: Line, b: Line): Point | null {
  const det = Math.cos(a.theta) * Math.sin(b.theta) - Math.sin(a.theta) * Math.cos(b.theta);
  if (Math.abs(det) < 1e-6) return null;
  return {
    x: (a.rho * Math.sin(b.theta) - b.rho * Math.sin(a.theta)) / det,
    y: (b.rho * Math.cos(a.theta) - a.rho * Math.cos(b.theta)) / det,
  };
}

// Where a line crosses the middle row / column, to know which side it is on.
const yAtCenter = (l: Line, w: number) => (l.rho - (w / 2) * Math.cos(l.theta)) / Math.sin(l.theta);
const xAtCenter = (l: Line, h: number) => (l.rho - (h / 2) * Math.sin(l.theta)) / Math.cos(l.theta);

function area(q: Quad): number {
  let s = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

function isConvex(q: Quad): boolean {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = q[i];
    const b = q[(i + 1) % 4];
    const c = q[(i + 2) % 4];
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
    if (cross === 0) continue;
    if (sign === 0) sign = Math.sign(cross);
    else if (Math.sign(cross) !== sign) return false;
  }
  return true;
}

/**
 * Returns the detected page corners in image pixels, or null when no
 * convincing page edge was found.
 */
export function detectCorners(img: HTMLImageElement): Quad | null {
  const W = img.naturalWidth;
  const H = img.naturalHeight;
  const scale = Math.min(1, WORK_SIZE / Math.max(W, H));
  const w = Math.max(2, Math.round(W * scale));
  const h = Math.max(2, Math.round(H * scale));

  const { acc, diag } = houghLines(grayscale(img, w, h), w, h);
  // A page edge should span at least ~35% of the shorter image side.
  const lines = peaks(acc, diag, Math.min(w, h) * 0.35);

  const deg = (l: Line) => (l.theta * 180) / Math.PI;
  const horizontal = lines.filter((l) => Math.abs(deg(l) - 90) <= 25);
  const vertical = lines.filter((l) => deg(l) <= 25 || deg(l) >= 155);

  // Outermost line whose strength is close to the strongest on that side.
  // Text lines inside the page (like the MRZ) are long too, so the outermost
  // strong one is the page edge.
  const pick = (cands: Line[], pos: (l: Line) => number, outer: (a: number, b: number) => boolean) => {
    if (!cands.length) return null;
    const best = Math.max(...cands.map((l) => l.votes));
    return cands
      .filter((l) => l.votes >= best * 0.55)
      .reduce((a, b) => (outer(pos(b), pos(a)) ? b : a));
  };

  const border = (theta: number, rho: number): Line => ({ theta, rho, votes: 0 });
  // Edges are only looked for in the outer band of each side. A line further
  // in is a printed line on the page, and cutting there could lose the MRZ.
  const margin = 0.03;
  const band = 0.3;
  const inBand = (v: number, size: number, low: boolean) =>
    low ? v > size * margin && v < size * band : v > size * (1 - band) && v < size * (1 - margin);
  const top =
    pick(horizontal.filter((l) => inBand(yAtCenter(l, w), h, true)), (l) => yAtCenter(l, w), (a, b) => a < b) ??
    border(Math.PI / 2, 0);
  const bottom =
    pick(horizontal.filter((l) => inBand(yAtCenter(l, w), h, false)), (l) => yAtCenter(l, w), (a, b) => a > b) ??
    border(Math.PI / 2, h);
  // Vertical lines with theta near 180 have negative rho; normalize.
  const vx = vertical.map((l) => (deg(l) >= 155 ? { ...l, theta: l.theta - Math.PI, rho: -l.rho } : l));
  const left =
    pick(vx.filter((l) => inBand(xAtCenter(l, h), w, true)), (l) => xAtCenter(l, h), (a, b) => a < b) ??
    border(0, 0);
  const right =
    pick(vx.filter((l) => inBand(xAtCenter(l, h), w, false)), (l) => xAtCenter(l, h), (a, b) => a > b) ??
    border(0, w);

  // Nothing found at all: let the caller use the full image.
  if ([top, bottom, left, right].every((l) => l.votes === 0)) return null;

  const corners = [
    intersect(top, left),
    intersect(top, right),
    intersect(bottom, right),
    intersect(bottom, left),
  ];
  if (corners.some((p) => !p)) return null;

  // Back to full-resolution pixels with a small margin outward (the OCR
  // needs some space around the MRZ), clamped to the image.
  const cx = corners.reduce((t, p) => t + p!.x, 0) / 4;
  const cy = corners.reduce((t, p) => t + p!.y, 0) / 4;
  const grow = 1.04;
  const quad = corners.map((p) => ({
    x: Math.min(W, Math.max(0, (cx + (p!.x - cx) * grow) / scale)),
    y: Math.min(H, Math.max(0, (cy + (p!.y - cy) * grow) / scale)),
  })) as Quad;

  if (!isConvex(quad) || area(quad) < W * H * 0.2) return null;
  return quad;
}
