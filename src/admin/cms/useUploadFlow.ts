import { useCallback, useRef, useState } from "react";
import { useMediaContext } from "../../cms/media/hooks";
import { UploadError, uploadMedia, type MediaAsset } from "../../cms/media/upload";
import type { FileKind } from "../../cms/media/validate";

export type UploadStatus = "idle" | "uploading" | "error";

/** Upload state machine shared by ImageUploader / FileUploader. */
export function useUploadFlow(kinds: FileKind[], maxBytes?: number) {
  const ctx = useMediaContext();
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const busy = useRef(false);

  const start = useCallback(
    async (file: File): Promise<MediaAsset | null> => {
      if (busy.current) return null; // one upload at a time per control
      busy.current = true;
      abort.current = new AbortController();
      setStatus("uploading");
      setProgress(0);
      setError(null);
      try {
        const asset = await uploadMedia(ctx, file, { kinds, maxBytes, onProgress: setProgress, signal: abort.current.signal });
        setStatus("idle");
        return asset;
      } catch (e) {
        if (e instanceof UploadError && e.code === "aborted") setError(null);
        else setError(e instanceof Error ? e.message : "Upload failed.");
        setStatus(e instanceof UploadError && e.code === "aborted" ? "idle" : "error");
        return null;
      } finally {
        busy.current = false;
      }
    },
    [ctx, kinds, maxBytes],
  );

  const cancel = useCallback(() => abort.current?.abort(), []);
  const clearError = useCallback(() => {
    setError(null);
    setStatus("idle");
  }, []);

  return { ctx, status, progress, error, start, cancel, clearError };
}
