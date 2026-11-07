"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { disposeVisionModels } from "@/lib/computer-vision/models";
import { EMPTY_CONFIRMATIONS } from "@/lib/confirmations";
import type { DetectedFileType } from "@/lib/image/format";
import type {
  ExportedPhoto,
  PhotoAnalysis,
  UserConfirmations,
} from "@/types/validation";

export interface PhotoSource {
  id: string;
  file: File;
  objectUrl: string;
  width: number;
  height: number;
  detected: DetectedFileType;
  inspectedAt: string;
}

interface SessionContextValue {
  source: PhotoSource | null;
  analysis: PhotoAnalysis | null;
  confirmations: UserConfirmations;
  exportedPhoto: ExportedPhoto | null;
  loadSource: (input: {
    file: File;
    detected: DetectedFileType;
    width: number;
    height: number;
  }) => void;
  setAnalysis: (analysis: PhotoAnalysis | null) => void;
  updateConfirmations: (patch: Partial<UserConfirmations>) => void;
  setExportedPhoto: (input: Omit<ExportedPhoto, "objectUrl">) => void;
  clearExport: () => void;
  resetSession: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `source-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function revoke(url: string | null): void {
  if (url) URL.revokeObjectURL(url);
}

/**
 * Holds the current check in memory only. There is deliberately no
 * localStorage, sessionStorage, IndexedDB, cookie, analytics, or server
 * persistence for photo data. Refreshing the page clears the session.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [source, setSource] = useState<PhotoSource | null>(null);
  const [analysis, setAnalysisState] = useState<PhotoAnalysis | null>(null);
  const [confirmations, setConfirmations] = useState<UserConfirmations>({
    ...EMPTY_CONFIRMATIONS,
  });
  const [exportedPhoto, setExportedPhotoState] = useState<ExportedPhoto | null>(
    null,
  );
  const sourceUrlRef = useRef<string | null>(null);
  const exportUrlRef = useRef<string | null>(null);

  const loadSource = useCallback(
    (input: {
      file: File;
      detected: DetectedFileType;
      width: number;
      height: number;
    }) => {
      const objectUrl = URL.createObjectURL(input.file);
      revoke(sourceUrlRef.current);
      revoke(exportUrlRef.current);
      sourceUrlRef.current = objectUrl;
      exportUrlRef.current = null;

      setSource({
        id: newId(),
        file: input.file,
        objectUrl,
        width: input.width,
        height: input.height,
        detected: input.detected,
        inspectedAt: new Date().toISOString(),
      });
      setAnalysisState(null);
      setExportedPhotoState(null);
    },
    [],
  );

  const setAnalysis = useCallback((next: PhotoAnalysis | null) => {
    setAnalysisState(next);
  }, []);

  const updateConfirmations = useCallback(
    (patch: Partial<UserConfirmations>) => {
      setConfirmations((current) => ({ ...current, ...patch }));
    },
    [],
  );

  const clearExport = useCallback(() => {
    revoke(exportUrlRef.current);
    exportUrlRef.current = null;
    setExportedPhotoState(null);
  }, []);

  const setExportedPhoto = useCallback(
    (input: Omit<ExportedPhoto, "objectUrl">) => {
      const objectUrl = URL.createObjectURL(input.blob);
      revoke(exportUrlRef.current);
      exportUrlRef.current = objectUrl;
      setExportedPhotoState({ ...input, objectUrl });
    },
    [],
  );

  const resetSession = useCallback(() => {
    revoke(sourceUrlRef.current);
    revoke(exportUrlRef.current);
    sourceUrlRef.current = null;
    exportUrlRef.current = null;
    setSource(null);
    setAnalysisState(null);
    setExportedPhotoState(null);
    setConfirmations({ ...EMPTY_CONFIRMATIONS });
    disposeVisionModels();
  }, []);

  useEffect(() => {
    return () => {
      revoke(sourceUrlRef.current);
      revoke(exportUrlRef.current);
    };
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      source,
      analysis,
      confirmations,
      exportedPhoto,
      loadSource,
      setAnalysis,
      updateConfirmations,
      setExportedPhoto,
      clearExport,
      resetSession,
    }),
    [
      source,
      analysis,
      confirmations,
      exportedPhoto,
      loadSource,
      setAnalysis,
      updateConfirmations,
      setExportedPhoto,
      clearExport,
      resetSession,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function usePhotoSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("usePhotoSession must be used inside SessionProvider.");
  }
  return context;
}
