import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { anonClient, createUser, deleteUser, serviceClient, type TestUser } from "../helpers/clients";
import { localEnv } from "../helpers/env";

// Real Storage API + real storage.objects RLS. No mocks.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);
const png = () => `${randomUUID()}.png`;
let admin: TestUser;
let member: TestUser;
const created: Array<{ bucket: string; path: string }> = [];
const track = (bucket: string, path: string) => created.push({ bucket, path });

beforeAll(async () => {
  admin = await createUser("admin");
  member = await createUser("member");
});
afterAll(async () => {
  const svc = serviceClient();
  for (const o of created) await svc.storage.from(o.bucket).remove([o.path]);
  await deleteUser(admin.id);
  await deleteUser(member.id);
});

describe("buckets", () => {
  it("media-private is private, media-public is public; both restrict mime types and size", async () => {
    const { data } = await serviceClient().storage.listBuckets();
    const priv = data!.find((b) => b.id === "media-private")!;
    const pub = data!.find((b) => b.id === "media-public")!;
    expect(priv.public).toBe(false);
    expect(pub.public).toBe(true);
    for (const b of [priv, pub]) {
      expect(b.file_size_limit).toBe(5 * 1024 * 1024);
      expect(b.allowed_mime_types).toEqual(["image/webp", "image/png", "image/jpeg", "application/pdf"]);
    }
  });
});

describe("uploads", () => {
  it("anonymous cannot upload to either bucket", async () => {
    for (const bucket of ["media-private", "media-public"]) {
      const { error } = await anonClient().storage.from(bucket).upload(png(), PNG, { contentType: "image/png" });
      expect(error, bucket).not.toBeNull();
    }
  });

  it("a signed-in NON-admin cannot upload to either bucket", async () => {
    for (const bucket of ["media-private", "media-public"]) {
      const { error } = await member.client.storage.from(bucket).upload(png(), PNG, { contentType: "image/png" });
      expect(error, bucket).not.toBeNull();
    }
  });

  it("an administrator can upload a valid image to media-private", async () => {
    const name = png();
    const { error } = await admin.client.storage.from("media-private").upload(name, PNG, { contentType: "image/png" });
    expect(error).toBeNull();
    track("media-private", name);
  });

  it("rejects disallowed mime types (html, svg, text)", async () => {
    for (const [type, ext] of [["text/html", "png"], ["image/svg+xml", "png"], ["text/plain", "pdf"]] as const) {
      const { error } = await admin.client.storage
        .from("media-private")
        .upload(`${randomUUID()}.${ext}`, Buffer.from("<script>alert(1)</script>"), { contentType: type });
      expect(error, type).not.toBeNull();
    }
  });

  it("rejects files over 5 MiB", async () => {
    const { error } = await admin.client.storage
      .from("media-private")
      .upload(png(), Buffer.alloc(5 * 1024 * 1024 + 1), { contentType: "image/png" });
    expect(error).not.toBeNull();
  });

  it("rejects unsafe / non-UUID object names even for administrators", async () => {
    for (const name of ["shell.php", "evil.png", "../escape.png", "folder/x.png", `${randomUUID()}.exe`]) {
      const { error } = await admin.client.storage.from("media-private").upload(name, PNG, { contentType: "image/png" });
      expect(error, name).not.toBeNull();
    }
  });
});

describe("private draft media is not publicly reachable", () => {
  const name = png();
  beforeAll(async () => {
    const { error } = await admin.client.storage.from("media-private").upload(name, PNG, { contentType: "image/png" });
    expect(error).toBeNull();
    track("media-private", name);
  });

  it("anonymous cannot download, sign or list it", async () => {
    const anon = anonClient();
    expect((await anon.storage.from("media-private").download(name)).error).not.toBeNull();
    expect((await anon.storage.from("media-private").createSignedUrl(name, 60)).error).not.toBeNull();
    const list = await anon.storage.from("media-private").list();
    expect(list.data ?? []).toEqual([]);
  });

  it("the public URL pattern does not serve a private bucket object", async () => {
    const e = localEnv();
    const res = await fetch(`${e.url}/storage/v1/object/public/media-private/${name}`);
    expect(res.status).not.toBe(200);
  });

  it("a non-admin cannot read it", async () => {
    expect((await member.client.storage.from("media-private").download(name)).error).not.toBeNull();
  });

  it("an administrator can read it", async () => {
    const { data, error } = await admin.client.storage.from("media-private").download(name);
    expect(error).toBeNull();
    expect(data!.size).toBe(PNG.length);
  });
});

describe("publishing media (private -> public copy)", () => {
  const name = png();
  it("is not public until copied; once copied it is world-readable but not listable", async () => {
    const e = localEnv();
    expect((await admin.client.storage.from("media-private").upload(name, PNG, { contentType: "image/png" })).error).toBeNull();
    track("media-private", name);
    const url = `${e.url}/storage/v1/object/public/media-public/${name}`;
    expect((await fetch(url)).status).not.toBe(200); // not published yet

    const copy = await admin.client.storage.from("media-private").copy(name, name, { destinationBucket: "media-public" });
    expect(copy.error).toBeNull();
    track("media-public", name);
    const res = await fetch(url);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");

    // Anyone with the exact URL can fetch it, but the bucket cannot be enumerated.
    const list = await anonClient().storage.from("media-public").list();
    expect(list.data ?? []).toEqual([]);
  });

  it("anonymous cannot delete or overwrite a published object", async () => {
    const anon = anonClient();
    const rm = await anon.storage.from("media-public").remove([name]);
    expect(rm.data ?? []).toEqual([]);
    const up = await anon.storage.from("media-public").upload(name, PNG, { contentType: "image/png", upsert: true });
    expect(up.error).not.toBeNull();
    expect((await fetch(`${localEnv().url}/storage/v1/object/public/media-public/${name}`)).status).toBe(200);
  });

  it("non-admin cannot delete a published object either", async () => {
    const rm = await member.client.storage.from("media-public").remove([name]);
    expect(rm.data ?? []).toEqual([]);
    expect((await fetch(`${localEnv().url}/storage/v1/object/public/media-public/${name}`)).status).toBe(200);
  });
});
