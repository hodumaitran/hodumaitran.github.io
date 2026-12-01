// Throw-away helper: apply exact-string edits to a file while preserving its line endings.
import { readFileSync, writeFileSync } from "node:fs";

export function edit(path, fn) {
  const raw = readFileSync(path, "utf8");
  const crlf = raw.includes("\r\n");
  let s = raw.replace(/\r\n/g, "\n");
  const rep = (a, b) => {
    if (!s.includes(a)) throw new Error(`${path}: missing: ${a.slice(0, 60)}`);
    s = s.replace(a, () => b);
  };
  const get = () => s;
  const set = (v) => { s = v; };
  fn({ rep, get, set });
  writeFileSync(path, crlf ? s.replace(/\n/g, "\r\n") : s);
}
