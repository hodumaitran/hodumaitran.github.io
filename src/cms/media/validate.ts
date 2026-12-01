/**
 * Client-side file validation. This is a convenience layer: the database
 * (media_assets checks) and the storage bucket (allowed_mime_types, size
 * limit, object-name policy) enforce the same rules server-side.
 *
 * SVG is deliberately NOT allowed (script-capable). See docs/cms/decisions.md D10.
 */
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export type FileKind = "image" | "pdf";
export type Extension = "png" | "jpg" | "webp" | "pdf";

const BY_MIME: Record<string, { ext: Extension; kind: FileKind; accepts: string[] }> = {
  "image/png": { ext: "png", kind: "image", accepts: ["png"] },
  "image/jpeg": { ext: "jpg", kind: "image", accepts: ["jpg", "jpeg"] },
  "image/webp": { ext: "webp", kind: "image", accepts: ["webp"] },
  "application/pdf": { ext: "pdf", kind: "pdf", accepts: ["pdf"] },
};

export interface FileRule {
  kinds: FileKind[];
  maxBytes?: number;
}

export type ValidationCode = "empty" | "too_large" | "svg" | "type" | "extension" | "content_mismatch";

export type ValidationResult =
  | { ok: true; mime: string; ext: Extension; kind: FileKind }
  | { ok: false; code: ValidationCode; message: string };

/** `accept` attribute value for <input type="file"> */
export function acceptAttribute(kinds: FileKind[]): string {
  return Object.entries(BY_MIME)
    .filter(([, v]) => kinds.includes(v.kind))
    .flatMap(([mime, v]) => [mime, ...v.accepts.map((e) => `.${e}`)])
    .join(",");
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function readHead(file: Blob, length = 512): Promise<Uint8Array> {
  const slice = file.slice(0, length);
  if (typeof slice.arrayBuffer === "function") return new Uint8Array(await slice.arrayBuffer());
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(new Uint8Array(r.result as ArrayBuffer));
    r.onerror = () => reject(r.error);
    r.readAsArrayBuffer(slice);
  });
}

/** Detects the real type from magic bytes (never trusts name or declared MIME). */
export function sniff(head: Uint8Array): string | "text-markup" | null {
  const eq = (offset: number, bytes: number[]) => bytes.every((b, i) => head[offset + i] === b);
  if (eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (eq(0, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (eq(0, [0x52, 0x49, 0x46, 0x46]) && eq(8, [0x57, 0x45, 0x42, 0x50])) return "image/webp";
  if (eq(0, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf";
  const text = new TextDecoder("utf-8", { fatal: false }).decode(head).trimStart().toLowerCase();
  if (/^(<\?xml|<svg|<!doctype|<html|<script)/.test(text) || text.includes("<svg")) return "text-markup";
  return null;
}

export async function validateFile(file: File, rule: FileRule): Promise<ValidationResult> {
  const max = rule.maxBytes ?? MAX_FILE_BYTES;
  const fail = (code: ValidationCode, message: string): ValidationResult => ({ ok: false, code, message });

  if (file.size === 0) return fail("empty", "The file is empty.");
  if (file.size > max) return fail("too_large", `The file is ${formatBytes(file.size)}; the maximum is ${formatBytes(max)}.`);

  const name = file.name.toLowerCase();
  const nameExt = name.includes(".") ? name.split(".").pop()! : "";
  if (nameExt === "svg" || nameExt === "svgz" || file.type === "image/svg+xml") {
    return fail("svg", "SVG files cannot be uploaded. Use PNG, WebP or JPEG, or choose a built-in icon.");
  }

  const declared = BY_MIME[file.type];
  if (!declared || !rule.kinds.includes(declared.kind)) {
    return fail("type", `This file type is not allowed here. Allowed: ${describeKinds(rule.kinds)}.`);
  }
  if (!declared.accepts.includes(nameExt)) {
    return fail("extension", `The file extension .${nameExt || "(none)"} does not match its type (${file.type}).`);
  }

  const real = sniff(await readHead(file));
  if (real === "text-markup") return fail("svg", "This file contains markup (SVG/HTML) and cannot be uploaded.");
  if (real !== file.type) return fail("content_mismatch", "The file contents do not match its type or extension.");

  return { ok: true, mime: file.type, ext: declared.ext, kind: declared.kind };
}

export function describeKinds(kinds: FileKind[]): string {
  const parts: string[] = [];
  if (kinds.includes("image")) parts.push("PNG, JPEG, WebP");
  if (kinds.includes("pdf")) parts.push("PDF");
  return `${parts.join(", ")} up to ${formatBytes(MAX_FILE_BYTES)}`;
}

/** Display-safe name: strips path parts and control characters, caps length. Never used as a storage key. */
export function sanitizeOriginalName(name: string): string {
  const cleaned = name.replace(/[\\/]/g, "_").replace(/[\u0000-\u001f\u007f<>"']/g, "").trim();
  return cleaned.slice(0, 255) || "file";
}

/** Server-style object name: random UUID + a fixed extension. Matches the storage RLS policy. */
export function safeObjectName(ext: Extension, uuid: string = crypto.randomUUID()): string {
  return `${uuid}.${ext}`;
}
