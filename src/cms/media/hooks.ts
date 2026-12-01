import { createContext, useContext } from "react";
import { useQuery } from "@tanstack/react-query";
import { appMediaContext } from "./context";
import type { MediaContext } from "./upload";

/** Lets tests/stories provide another backend; defaults to the app's configured one. */
export const MediaContextOverride = createContext<MediaContext | null>(null);

export function useMediaContext(): MediaContext {
  return useContext(MediaContextOverride) ?? appMediaContext();
}

/** One request for many thumbnails (avoids N signed-URL calls for N images). */
export function useSignedUrls(paths: string[]) {
  const ctx = useMediaContext();
  const key = [...paths].sort().join("|");
  return useQuery({
    queryKey: ["signed-urls", key],
    enabled: paths.length > 0,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await ctx.client.storage.from("media-private").createSignedUrls(paths, 3600);
      if (error) throw error;
      const urls: Record<string, string> = {};
      for (const d of data ?? []) if (d.path && d.signedUrl) urls[d.path] = d.signedUrl;
      return urls;
    },
  });
}

export function useSignedUrl(path: string | null | undefined) {
  const q = useSignedUrls(path ? [path] : []);
  return { url: path ? q.data?.[path] : undefined, isLoading: q.isLoading, error: q.error };
}
