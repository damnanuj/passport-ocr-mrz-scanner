const WHITE_POINT = 205;

// Crops away transparent and near-white borders so the MRZ detector
// works on the document itself rather than the background.
export function trimCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context is not available");

  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  const isInk = (x: number, y: number) => {
    const i = (width * y + x) * 4;
    const white =
      data[i] > WHITE_POINT &&
      data[i + 1] > WHITE_POINT &&
      data[i + 2] > WHITE_POINT;
    return !white && data[i + 3] > 0;
  };

  const rowHasInk = (y: number) => {
    for (let x = 0; x < width; x++) if (isInk(x, y)) return true;
    return false;
  };

  const colHasInk = (x: number) => {
    for (let y = 0; y < height; y++) if (isInk(x, y)) return true;
    return false;
  };

  let top = 0;
  while (top < height && !rowHasInk(top)) top++;
  if (top === height) return canvas; // blank image, nothing to trim

  let bottom = height - 1;
  while (bottom > top && !rowHasInk(bottom)) bottom--;

  let left = 0;
  while (left < width && !colHasInk(left)) left++;

  let right = width - 1;
  while (right > left && !colHasInk(right)) right--;

  const w = right - left + 1;
  const h = bottom - top + 1;

  // Keep a white margin so the detector's crop box never runs off the edge.
  const pad = Math.round(Math.max(w, h) * 0.04);

  const out = document.createElement("canvas");
  out.width = w + pad * 2;
  out.height = h + pad * 2;
  const outCtx = out.getContext("2d")!;
  outCtx.fillStyle = "#fff";
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.putImageData(ctx.getImageData(left, top, w, h), pad, pad);
  return out;
}
