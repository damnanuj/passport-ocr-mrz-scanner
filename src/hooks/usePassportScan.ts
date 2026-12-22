"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scanPassport } from "@/lib/mrz";
import type { PassportDetails, PassportResult } from "@/lib/mrz";

export type ScanStatus = "idle" | "scanning" | "success" | "error";

interface ScanState {
  status: ScanStatus;
  progress: string;
  error: string;
  imageUrl: string | null;
  result: PassportResult | null;
}

const initialState: ScanState = {
  status: "idle",
  progress: "",
  error: "",
  imageUrl: null,
  result: null,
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
      setState((s) => ({ ...s, status: "success", progress: "", result }));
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

  // Edited fields are marked "ok": the user has confirmed them.
  const updateDetails = useCallback((patch: Partial<PassportDetails>) => {
    setState((s) => {
      if (!s.result) return s;
      const status = { ...s.result.status };
      for (const k of Object.keys(patch) as (keyof PassportDetails)[]) status[k] = "ok";
      return { ...s, result: { ...s.result, details: { ...s.result.details, ...patch }, status } };
    });
  }, []);

  return { ...state, scan, reset, updateDetails };
}
