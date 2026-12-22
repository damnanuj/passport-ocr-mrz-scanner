import { trimCanvas } from "./trimCanvas";
import type { MrzWorkerResult, ScanProgress } from "./types";

const WORKER_URL = "/mrz/mrz-worker.js";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the image"));
    img.src = src;
  });
}

// Grayscale + trim, then hand the image to the worker as a data URL.
async function prepareImage(src: string): Promise<string> {
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context is not available");

  ctx.filter = "grayscale(1)";
  ctx.drawImage(img, 0, 0);

  return trimCanvas(canvas).toDataURL("image/png");
}

/**
 * Detects and reads the MRZ of a passport image entirely in the browser.
 * The image never leaves the device.
 */
export async function scanPassport(
  src: string,
  onProgress?: ScanProgress
): Promise<MrzWorkerResult> {
  onProgress?.("Preparing image");
  const image = await prepareImage(src);

  return new Promise((resolve, reject) => {
    const worker = new Worker(WORKER_URL);

    const finish = () => worker.terminate();

    worker.onerror = (e) => {
      finish();
      reject(new Error(e.message || "MRZ worker failed"));
    };

    worker.onmessage = (e: MessageEvent) => {
      const data = e.data;
      switch (data?.type) {
        case "progress":
          onProgress?.(String(data.msg ?? "Processing"));
          break;
        case "result":
          finish();
          resolve(data.result as MrzWorkerResult);
          break;
        case "error":
          finish();
          reject(new Error(String(data.error ?? data.msg ?? "MRZ not found")));
          break;
      }
    };

    worker.postMessage({
      cmd: "config",
      config: { fsRootUrl: window.location.origin },
    });
    worker.postMessage({ cmd: "process", image });
  });
}
