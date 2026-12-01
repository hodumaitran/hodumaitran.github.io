import { useEffect, useState } from "react";
import { fetchPublishedPayload, normalizeSite, readCache, writeCache } from "./site";

let current = null;
let started = false;
const listeners = new Set();

const set = (payload) => {
  current = normalizeSite(payload);
  listeners.forEach((l) => l(current));
};

/** One fetch for the whole page. A failure keeps the cached / built-in content. */
function start() {
  if (started) return;
  started = true;
  set(readCache());
  fetchPublishedPayload()
    .then((p) => {
      if (p && Object.keys(p).some((k) => !k.startsWith("_"))) {
        writeCache(p);
        set(p);
      }
    })
    .catch(() => {
      /* offline / backend down: the page already shows cached or built-in content */
    });
}

/** Published CMS content shaped for the public components. Always returns a complete site. */
export function useSite() {
  start();
  const [site, setSite] = useState(current);
  useEffect(() => {
    listeners.add(setSite);
    setSite(current);
    return () => listeners.delete(setSite);
  }, []);
  return site;
}
