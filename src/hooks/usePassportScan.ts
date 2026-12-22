"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scanPassport, toPassportDetails } from "@/lib/mrz";
import type { PassportDetails } from "@/lib/mrz";

export type ScanStatus = "idle" | "scanning" | "success" | "error";

interface ScanState {
  status: ScanStatus;
  progress: string;
  error: string;
  imageUrl: string | null;
  mrzLines: string[];
  details: PassportDetails | null;
}

const initialState: ScanState = {
  status: "idle",
  progress: "",
  error: "",
  imageUrl: null,
  mrzLines: [],
  details: null,
};

export function usePassportScan() {
  const [state, setState] = useState<ScanState>(initialState);
  const runId = useRef(0);

  // Release the object URL when the image changes or the page unmounts.
  useEffect(() => {
    const url = state.imageUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [state.imageUrl]);

  const scan = useCallback(async (file: File) => {
    const id = ++runId.current;
    const imageUrl = URL.createObjectURL(file);

    setState({ ...initialState, status: "scanning", imageUrl, progress: "Starting" });

    try {
      const result = await scanPassport(imageUrl, (progress) => {
        if (id === runId.current) setState((s) => ({ ...s, progress }));
      });
      if (id !== runId.current) return;

      if (!result.parsed?.fields) {
        throw new Error(result.error || "No MRZ found. Try a sharper, well lit photo.");
      }

      setState((s) => ({
        ...s,
        status: "success",
        progress: "",
        mrzLines: result.ocrized ?? [],
        details: toPassportDetails(result.parsed!),
      }));
    } catch (err) {
      if (id !== runId.current) return;
      setState((s) => ({
        ...s,
        status: "error",
        progress: "",
        error: err instanceof Error ? err.message : "Scan failed",
      }));
    }
  }, []);

  const reset = useCallback(() => {
    runId.current++;
    setState(initialState);
  }, []);

  const updateDetails = useCallback((patch: Partial<PassportDetails>) => {
    setState((s) => (s.details ? { ...s, details: { ...s.details, ...patch } } : s));
  }, []);

  return { ...state, scan, reset, updateDetails };
}
