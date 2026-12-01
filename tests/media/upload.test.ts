import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createUser, deleteUser, resetContent, serviceClient, type TestUser } from "../helpers/clients";
import { localEnv } from "../helpers/env";
import { listMedia, removeMedia, signedUrl, uploadMedia, UploadError, type MediaContext } from "../../src/cms/media/upload";

// Real Storage + real media_assets. Node 22 provides fetch/File; uploads use the fetch transport.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
const png = (name = "photo.png") => new File([PNG], name, { type: "image/png" });
const svc = serviceClient();
let admin: TestUser;
let member: TestUser;
let ctx: MediaContext;
const E = localEnv();

const privateObjects = async () => (await svc.storage.from("media-private").list()).data!.map((o) => o.name);
const rows = async () => (await svc.from("media_assets").select("*")).data!;

beforeAll(async () => {
  await resetContent();
  admin = await createUser("admin");
  member = await createUser("member");
  ctx = { client: admin.client, url: E.url, anonKey: E.anonKey };
});
afterAll(async () => {
  const names = await privateObjects();
  if (names.length) await svc.storage.from("media-private").remove(names);
  await deleteUser(admin.id);
  await deleteUser(member.id);
  await resetContent();
});

describe("uploadMedia", () => {
  it("stores a valid image privately under a random name and registers it", async () => {
    const progress: number[] = [];
    const asset = await uploadMedia(ctx, png("My Holiday Photo (final).png"), { kinds: ["image"], onProgress: (f) => progress.push(f) });

    expect(asset.storage_path).toMatch(/^[0-9a-f-]{36}\.png$/);
    expect(asset.storage_path).not.toContain("Holiday"); // user's name never used as key
    expect(asset).toMatchObject({ original_name: "My Holiday Photo (final).png", mime_type: "image/png", size_bytes: PNG.length, published_at: null, created_by: admin.id });
    expect(progress.at(-1)).toBe(1);
    expect(await privateObjects()).toContain(asset.storage_path);
  });

  it("the uploaded draft is NOT publicly reachable", async () => {
    const [asset] = await rows();
    for (const bucket of ["media-public", "media-private"]) {
      const res = await fetch(`${E.url}/storage/v1/object/public/${bucket}/${asset.storage_path}`);
      expect(res.status, bucket).not.toBe(200);
    }
    const anonSigned = await fetch(`${E.url}/storage/v1/object/sign/media-private/${asset.storage_path}`, {
      method: "POST",
      headers: { apikey: E.anonKey, Authorization: `Bearer ${E.anonKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 60 }),
    });
    expect(anonSigned.status).not.toBe(200);
  });

  it("an administrator can obtain a working signed preview URL", async () => {
    const [asset] = await rows();
    const url = await signedUrl(admin.client, asset.storage_path);
    const res = await fetch(url);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
  });

  it("uploads a PDF when pdf is allowed", async () => {
    const asset = await uploadMedia(ctx, new File([PDF], "cv.pdf", { type: "application/pdf" }), { kinds: ["pdf"] });
    expect(asset).toMatchObject({ mime_type: "application/pdf", width: null });
    expect(asset.storage_path).toMatch(/\.pdf$/);
  });

  it.each([
    ["svg file", () => new File(["<svg xmlns='http://www.w3.org/2000/svg'/>"], "x.svg", { type: "image/svg+xml" })],
    ["svg disguised as png", () => new File(["<svg><script>1</script></svg>"], "x.png", { type: "image/png" })],
    ["empty file", () => new File([], "x.png", { type: "image/png" })],
    ["over 5 MiB", () => new File([Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)])], "big.png", { type: "image/png" })],
    ["pdf where only images are allowed", () => new File([PDF], "x.pdf", { type: "application/pdf" })],
    ["text renamed .png", () => new File(["hello"], "x.png", { type: "image/png" })],
  ])("rejects %s before anything is sent, leaving no row and no object", async (_n, make) => {
    const beforeRows = (await rows()).length;
    const beforeObjects = (await privateObjects()).length;
    await expect(uploadMedia(ctx, make(), { kinds: ["image"] })).rejects.toMatchObject({ code: "validation" });
    expect((await rows()).length).toBe(beforeRows);
    expect((await privateObjects()).length).toBe(beforeObjects);
  });

  it("a non-admin session cannot upload (storage RLS) and leaves nothing behind", async () => {
    const memberCtx = { ...ctx, client: member.client };
    const beforeObjects = (await privateObjects()).length;
    await expect(uploadMedia(memberCtx, png(), { kinds: ["image"] })).rejects.toBeInstanceOf(UploadError);
    expect((await privateObjects()).length).toBe(beforeObjects);
    expect((await rows()).filter((r) => r.created_by === member.id)).toHaveLength(0);
  });

  it("requires a signed-in session", async () => {
    const { anonClient } = await import("../helpers/clients");
    await expect(uploadMedia({ ...ctx, client: anonClient() }, png(), { kinds: ["image"] })).rejects.toMatchObject({ code: "auth" });
  });

  it("rolls back the stored object when registration fails", async () => {
    const beforeObjects = await privateObjects();
    // alt_text > 300 chars violates the DB check => insert fails after the object was uploaded
    await expect(uploadMedia(ctx, png("rollback.png"), { kinds: ["image"], altText: "x".repeat(301) })).rejects.toMatchObject({ code: "database" });
    expect(await privateObjects()).toEqual(beforeObjects);
    expect((await rows()).find((r) => r.original_name === "rollback.png")).toBeUndefined();
  });
});

describe("listMedia", () => {
  it("filters by kind, searches by name, and paginates on the server", async () => {
    for (let i = 0; i < 3; i++) await uploadMedia(ctx, png(`gallery-${i}.png`), { kinds: ["image"] });
    const all = await listMedia(admin.client, { page: 1, pageSize: 100 });
    expect(all.total).toBe(all.rows.length);
    expect(all.total).toBeGreaterThanOrEqual(5);

    const imgs = await listMedia(admin.client, { kind: "image", page: 1, pageSize: 100 });
    expect(imgs.rows.every((r) => r.mime_type.startsWith("image/"))).toBe(true);
    const pdfs = await listMedia(admin.client, { kind: "pdf", page: 1, pageSize: 100 });
    expect(pdfs.rows.every((r) => r.mime_type === "application/pdf")).toBe(true);

    const found = await listMedia(admin.client, { search: "gallery-1", page: 1, pageSize: 10 });
    expect(found.rows.map((r) => r.original_name)).toEqual(["gallery-1.png"]);

    const p1 = await listMedia(admin.client, { page: 1, pageSize: 2 });
    const p2 = await listMedia(admin.client, { page: 2, pageSize: 2 });
    expect(p1.rows).toHaveLength(2);
    expect(p1.total).toBe(all.total);
    expect(p1.rows.map((r) => r.id)).not.toEqual(p2.rows.map((r) => r.id));
  });

  it("search input cannot inject filter syntax", async () => {
    const r = await listMedia(admin.client, { search: "x%,original_name.neq.zzz)", page: 1, pageSize: 10 });
    expect(Array.isArray(r.rows)).toBe(true);
  });

  it("a non-admin sees no media", async () => {
    const r = await listMedia(member.client, { page: 1, pageSize: 100 });
    expect(r.rows).toEqual([]);
  });
});

describe("removeMedia", () => {
  it("deletes the row and the stored object", async () => {
    const asset = await uploadMedia(ctx, png("temp.png"), { kinds: ["image"] });
    await removeMedia(admin.client, asset);
    expect((await rows()).find((r) => r.id === asset.id)).toBeUndefined();
    expect(await privateObjects()).not.toContain(asset.storage_path);
  });

  it("refuses to delete media that is still referenced, and keeps the object", async () => {
    const asset = await uploadMedia(ctx, png("in-use.png"), { kinds: ["image"] });
    await admin.client.from("projects").insert({ slug: "uses-media", title: "t", thumbnail_media_id: asset.id });
    await expect(removeMedia(admin.client, asset)).rejects.toThrow(/still in use/);
    expect(await privateObjects()).toContain(asset.storage_path);
    expect((await rows()).find((r) => r.id === asset.id)).toBeDefined();
  });
});
