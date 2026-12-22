"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { detectCorners, fullQuad, warpQuad, type Quad } from "@/lib/crop";
import { scanPassport } from "@/lib/mrz";
import type { PassportDetails, PassportResult } from "@/lib/mrz";

export type ScanStatus = "idle" | "cropping" | "scanning" | "success" | "error";

interface CropState {
  sourceUrl: string; // the uploaded photo
  width: number;
  height: number;
  quad: Quad; // current corners
  detectedQuad: Quad | null; // what auto detection found
}

interface ScanState {
  status: ScanStatus;
  progress: string;
  log: string[]; // progress history, shown as a scan log
  error: string;
  imageUrl: string | null; // cropped image that was scanned
  crop: CropState | null;
  result: PassportResult | null;
  notice: string; // e.g. when the full photo was used instead of the crop
}

const initialState: ScanState = {
  status: "idle",
  progress: "",
  log: [],
  error: "",
  imageUrl: null,
  crop: null,
  result: null,
  notice: "",
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the image"));
    img.src = src;
  });
}

const toBlobUrl = (canvas: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error("Could not crop the image"))),
      "image/png"
    )
  );

export function usePassportScan() {
  const [state, setState] = useState<ScanState>(initialState);
  const runId = useRef(0);
  const sourceImg = useRef<HTMLImageElement | null>(null);

  // Release object URLs when they change or the page unmounts.
  const sourceUrl = state.crop?.sourceUrl;
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);
  useEffect(() => {
    const url = state.imageUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [state.imageUrl]);

  /** Step 1: load the photo and suggest a crop. */
  const select = useCallback(async (file: File) => {
    const id = ++runId.current;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      if (id !== runId.current) return;
      sourceImg.current = img;
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const detectedQuad = detectCorners(img);
      setState({
        ...initialState,
        status: "cropping",
        crop: { sourceUrl: url, width: w, height: h, quad: detectedQuad ?? fullQuad(w, h), detectedQuad },
      });
    } catch (err) {
      if (id !== runId.current) return;
      setState({ ...initialState, status: "error", error: err instanceof Error ? err.message : "Could not load the image" });
    }
  }, []);

  const setQuad = useCallback((quad: Quad) => {
    setState((s) => (s.crop ? { ...s, crop: { ...s.crop, quad } } : s));
  }, []);

  const autoDetect = useCallback(() => {
    setState((s) =>
      s.crop ? { ...s, crop: { ...s.crop, quad: s.crop.detectedQuad ?? fullQuad(s.crop.width, s.crop.height) } } : s
    );
  }, []);

  const selectFullImage = useCallback(() => {
    setState((s) => (s.crop ? { ...s, crop: { ...s.crop, quad: fullQuad(s.crop.width, s.crop.height) } } : s));
  }, []);

  /** Step 2: straighten the chosen quad and scan it. */
  const confirmCrop = useCallback(async () => {
    const img = sourceImg.current;
    const crop = state.crop;
    if (!img || !crop) return;
    const id = ++runId.current;

    setState((s) => ({
      ...s,
      status: "scanning",
      progress: "Straightening the page",
      log: ["Straightening the page"],
      error: "",
      result: null,
      notice: "",
    }));
    const onProgress = (progress: string) => {
      if (id !== runId.current) return;
      setState((s) => ({
        ...s,
        progress,
        log: s.log[s.log.length - 1] === progress ? s.log : [...s.log, progress].slice(-40),
      }));
    };
    const isFull =
      crop.quad[0].x === 0 && crop.quad[0].y === 0 &&
      crop.quad[2].x === crop.width && crop.quad[2].y === crop.height;

    let result: PassportResult | null = null;
    let error: unknown = null;
    try {
      const imageUrl = await toBlobUrl(warpQuad(img, crop.quad));
      if (id !== runId.current) {
        URL.revokeObjectURL(imageUrl);
        return;
      }
      setState((s) => ({ ...s, imageUrl }));
      result = await scanPassport(imageUrl, onProgress);
    } catch (err) {
      error = err;
    }
    if (id !== runId.current) return;

    // A crop that cut into the MRZ must never make the scan worse: if not
    // every check digit passed, also scan the full photo and keep the best.
    let notice = "";
    if (!result?.valid && !isFull) {
      try {
        const full = await scanPassport(crop.sourceUrl, (m) => onProgress(`${m}, full photo`));
        if (id !== runId.current) return;
        if (!result || full.score > result.score) {
          result = full;
          notice = "The crop may have cut part of the MRZ, so the result is from the full photo.";
        }
      } catch {
        // Keep the crop result or error.
      }
    }
    if (id !== runId.current) return;

    if (result) {
      setState((s) => ({ ...s, status: "success", progress: "", result, notice }));
    } else {
      setState((s) => ({
        ...s,
        status: "error",
        progress: "",
        error: error instanceof Error ? error.message : "Scan failed",
      }));
    }
  }, [state.crop]);

  /** Back to the crop step with the corners used last time. */
  const editCrop = useCallback(() => {
    runId.current++;
    setState((s) => (s.crop ? { ...s, status: "cropping", progress: "", error: "", result: null, notice: "" } : s));
  }, []);

  const reset = useCallback(() => {
    runId.current++;
    sourceImg.current = null;
    setState(initialState);
  }, []);

  // Edited fields are marked "ok": the user has confirmed them.
  const updateDetails = useCallback((patch: Partial<PassportDetails>) => {
    setState((s) => {
      if (!s.result) return s;
      const status = { ...s.result.status };
      for (const k of Object.keys(patch) as (keyof PassportDetails)[]) status[k] = "ok";
      return { ...s, result: { ...s.result, details: { ...s.result.details, ...patch }, status } };
    });
  }, []);

  return {
    ...state,
    select,
    setQuad,
    autoDetect,
    selectFullImage,
    confirmCrop,
    editCrop,
    reset,
    updateDetails,
  };
}
