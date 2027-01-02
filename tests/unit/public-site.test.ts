import { beforeAll, describe, expect, it, vi } from "vitest";

type Site = typeof import("../../src/cms/public/site");
let FALLBACK: Site["FALLBACK"];
let normalizeSite: Site["normalizeSite"];

beforeAll(async () => {
  vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321");
  ({ FALLBACK, normalizeSite } = await import("../../src/cms/public/site"));
});

// How published CMS content is turned into what the public components render.
describe("normalizeSite", () => {
  it("keeps the built-in content when nothing is published", () => {
    const site = normalizeSite(null);
    expect(site.projects).toHaveLength(15);
    expect(site.skills).toHaveLength(21);
    expect(site.timeline).toHaveLength(7);
    expect(site.profile.name).toBe("Hồ Dư Mai Trân");
    expect(site).toEqual(FALLBACK);
  });

  it("preserves published skill groups, order, feature flags, and visible skills without fallback leakage", () => {
    const site = normalizeSite({ skills: { categories: [
      { slug: "ai", name: "AI", skills: [{ slug: "qwen", name: "Qwen", featured: true }, { slug: "ollama", name: "Ollama" }, { slug: "hidden", name: "Hidden", visible: false }] },
      { slug: "db", name: "Database", skills: [{ slug: "neon", name: "Neon PostgreSQL" }] },
      { slug: "ignored", name: "Hidden category", visible: false, skills: [{ slug: "no", name: "No" }] },
    ] } });
    expect(site.skillGroups.map((g) => g.title)).toEqual(["AI", "Database"]);
    expect(site.skills.map((s) => s.name)).toEqual(["Qwen", "Ollama", "Neon PostgreSQL"]);
    expect(site.skillGroups[0].skills[0].featured).toBe(true);
    expect(normalizeSite({ skills: { categories: [] } }).skillGroups).toEqual([]);
  });

  it("builds one timeline from experience, education and awards, newest first, with the original date labels", () => {
    const site = normalizeSite({
      experience: {
        experiences: [
          { company: "Acme", position: "Dev", is_current: true, start_date: "2026-03-01", end_date: null, description: "now" },
          { company: "Old", position: "Intern", employment_type: "internship", is_current: false, start_date: "2024-09-01", end_date: "2024-12-01", description: "past" },
          { company: "Single", position: "Workshop", employment_type: "workshop", is_current: false, start_date: "2024-02-01", end_date: "2024-02-01", description: "one month" },
        ],
      },
      education: { education: [{ institution: "School", degree: "Graduated", end_date: "2024-12-01", start_date: null, description: "grad" }] },
      awards: { awards: [{ title: "Prize", awarded_on: "2024-06-01", end_date: "2024-07-01", description: "won" }] },
    });
    expect(site.timeline.map((t) => t.time)).toEqual(["03/2026 - Present", "12/2024", "09/2024 - 12/2024", "06/2024 - 07/2024", "02/2024"]);
    expect(site.timeline[0].title).toBe("Dev - Acme");
    // a module that was never published keeps its built-in content
    expect(site.projects).toHaveLength(15);
  });

  it("turns media paths into public-bucket URLs and ignores unpublished images", () => {
    const site = normalizeSite({
      projects: {
        projects: [
          { slug: "a", title: "A", short_description: "d", live_url: "https://a.example", roles: ["R"], technologies: ["T"], thumbnail: { path: "x.png" } },
          { slug: "b", title: "B", thumbnail: null },
        ],
      },
    });
    expect(site.projects[0].image).toMatch(/\/storage\/v1\/object\/public\/media-public\/x\.png$/);
    expect(site.projects[0].link).toBe("https://a.example");
    expect(site.projects[1].image).toBe("");
  });

  it("restores published timeline media paths for work, education and certificates", () => {
    const site = normalizeSite({
      experience: {
        experiences: [{ company: "Acme", position: "Dev", start_date: "2026-01-01", logo: { path: "logos/acme.svg" } }],
      },
      education: {
        education: [{ institution: "School", degree: "BSc", start_date: "2022-01-01", logo: { path: "logos/school.png" } }],
      },
      certificates: {
        certificates: [{ name: "Cert", issuer: "Issuer", issue_date: "2025-01-01", media: { path: "certificates/cert.png" } }],
      },
    });

    expect(site.timeline.map((item) => item.image)).toEqual([
      "http://127.0.0.1:54321/storage/v1/object/public/media-public/logos/acme.svg",
      "http://127.0.0.1:54321/storage/v1/object/public/media-public/certificates/cert.png",
      "http://127.0.0.1:54321/storage/v1/object/public/media-public/logos/school.png",
    ]);
  });

  it("renders unknown social icons as a generic link and respects the per-place switches", () => {
    const site = normalizeSite({
      contact: { social_links: [{ platform: "Site", icon: "nope", url: "https://x.example", show_in_hero: false, show_in_contact: true, show_in_footer: true }] },
    });
    expect(site.social).toHaveLength(1);
    expect(site.social[0]).toMatchObject({ label: "Site", hero: false, contact: true, footer: true });
    expect(site.social[0].icon.iconName).toBe("link");
  });
});
