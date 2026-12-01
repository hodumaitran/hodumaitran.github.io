import { describe, expect, it } from "vitest";
import {
  acceptAttribute,
  formatBytes,
  MAX_FILE_BYTES,
  safeObjectName,
  sanitizeOriginalName,
  sniff,
  validateFile,
} from "../../src/cms/media/validate";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPG = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
const PDF = [...Buffer.from("%PDF-1.4\n")];
const file = (bytes: number[] | string, name: string, type: string) =>
  new File([typeof bytes === "string" ? bytes : new Uint8Array(bytes)], name, { type });
const IMG = { kinds: ["image" as const] };
const DOC = { kinds: ["pdf" as const] };
const BOTH = { kinds: ["image" as const, "pdf" as const] };

describe("validateFile — accepts real files", () => {
  it.each([
    ["a.png", "image/png", PNG, "png"],
    ["a.jpg", "image/jpeg", JPG, "jpg"],
    ["a.jpeg", "image/jpeg", JPG, "jpg"],
    ["A.PNG", "image/png", PNG, "png"],
    ["a.webp", "image/webp", WEBP, "webp"],
  ])("%s", async (name, type, bytes, ext) => {
    expect(await validateFile(file(bytes, name, type), IMG)).toMatchObject({ ok: true, ext, mime: type, kind: "image" });
  });
  it("accepts a PDF when pdf is allowed", async () => {
    expect(await validateFile(file(PDF, "cv.pdf", "application/pdf"), DOC)).toMatchObject({ ok: true, ext: "pdf", kind: "pdf" });
  });
});

describe("validateFile — rejects", () => {
  it("SVG by extension", async () => {
    const r = await validateFile(file("<svg/>", "x.svg", "image/svg+xml"), IMG);
    expect(r).toMatchObject({ ok: false, code: "svg" });
  });
  it("SVG with a misleading .png name and image/png type (content sniffing)", async () => {
    const r = await validateFile(file('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', "x.png", "image/png"), IMG);
    expect(r).toMatchObject({ ok: false, code: "svg" });
  });
  it("XML-prolog SVG and HTML disguised as images", async () => {
    expect(await validateFile(file('<?xml version="1.0"?><svg/>', "x.png", "image/png"), IMG)).toMatchObject({ ok: false, code: "svg" });
    expect(await validateFile(file("<!DOCTYPE html><html></html>", "x.jpg", "image/jpeg"), IMG)).toMatchObject({ ok: false, code: "svg" });
  });
  it("a PNG renamed .jpg (extension mismatch)", async () => {
    expect(await validateFile(file(PNG, "x.jpg", "image/png"), IMG)).toMatchObject({ ok: false, code: "extension" });
  });
  it("a JPEG declared as image/png (content mismatch)", async () => {
    expect(await validateFile(file(JPG, "x.png", "image/png"), IMG)).toMatchObject({ ok: false, code: "content_mismatch" });
  });
  it("text renamed .pdf", async () => {
    expect(await validateFile(file("hello", "x.pdf", "application/pdf"), DOC)).toMatchObject({ ok: false, code: "content_mismatch" });
  });
  it("types outside the allowed kinds", async () => {
    expect(await validateFile(file(PDF, "x.pdf", "application/pdf"), IMG)).toMatchObject({ ok: false, code: "type" });
    expect(await validateFile(file(PNG, "x.png", "image/png"), DOC)).toMatchObject({ ok: false, code: "type" });
    expect(await validateFile(file("MZ", "x.exe", "application/x-msdownload"), BOTH)).toMatchObject({ ok: false, code: "type" });
    expect(await validateFile(file("GIF89a", "x.gif", "image/gif"), BOTH)).toMatchObject({ ok: false, code: "type" });
  });
  it("empty files", async () => {
    expect(await validateFile(file([], "x.png", "image/png"), IMG)).toMatchObject({ ok: false, code: "empty" });
  });
  it("files over the limit (5 MiB default, configurable)", async () => {
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], "x.png", { type: "image/png" });
    expect(await validateFile(big, IMG)).toMatchObject({ ok: false, code: "too_large" });
    const small = new File([new Uint8Array([...PNG, 1, 2, 3])], "x.png", { type: "image/png" });
    expect(await validateFile(small, { ...IMG, maxBytes: 5 })).toMatchObject({ ok: false, code: "too_large" });
    expect(await validateFile(small, IMG)).toMatchObject({ ok: true });
  });
  it("accepts exactly 5 MiB", async () => {
    const bytes = new Uint8Array(MAX_FILE_BYTES);
    bytes.set(PNG);
    expect(await validateFile(new File([bytes], "x.png", { type: "image/png" }), IMG)).toMatchObject({ ok: true });
  });
});

describe("helpers", () => {
  it("sniff identifies signatures", () => {
    expect(sniff(new Uint8Array(PNG))).toBe("image/png");
    expect(sniff(new Uint8Array(WEBP))).toBe("image/webp");
    expect(sniff(new Uint8Array(PDF))).toBe("application/pdf");
    expect(sniff(new Uint8Array([1, 2, 3]))).toBeNull();
  });
  it("safeObjectName is uuid.ext and never uses user input", () => {
    const n = safeObjectName("png");
    expect(n).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.png$/);
    expect(safeObjectName("pdf", "11111111-1111-1111-1111-111111111111")).toBe("11111111-1111-1111-1111-111111111111.pdf");
    expect(safeObjectName("png")).not.toBe(safeObjectName("png"));
  });
  it("sanitizeOriginalName strips paths and control/markup characters", () => {
    expect(sanitizeOriginalName("..\\..\\evil/<b>name</b>.png")).not.toMatch(/[\\/<>]/);
    expect(sanitizeOriginalName("  \u0000\u001f ")).toBe("file");
    expect(sanitizeOriginalName("a".repeat(400)).length).toBe(255);
  });
  it("acceptAttribute never lists svg", () => {
    expect(acceptAttribute(["image", "pdf"])).not.toMatch(/svg/);
    expect(acceptAttribute(["pdf"])).toBe("application/pdf,.pdf");
  });
  it("formatBytes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});
