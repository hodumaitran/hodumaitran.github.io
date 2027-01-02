import { describe, expect, it } from "vitest";
import { getProjectCta, getProjectMeta, PROJECT_CATEGORIES } from "../../src/data/projectDetails";

describe("public portfolio contracts", () => {
  it("keeps all supported filter categories and maps projects to a real category", () => {
    expect(PROJECT_CATEGORIES).toEqual(["Tất cả", "Website", "Mobile", "AI"]);
    expect(getProjectMeta({ title: "Pharmartist", technologies: ["Gemini API"], roles: [], link: "" }).category).toBe("AI");
    expect(getProjectMeta({ title: "THS Pickleball", technologies: ["WordPress"], roles: [], link: "" }).category).toBe("Website");
    expect(getProjectMeta({ title: "VLS Academy", technologies: ["Next.js"], roles: [], link: "" }).category).toBe("Website");
  });

  it("uses an honest CTA label for the link type", () => {
    expect(getProjectCta({ link: "https://vimeo.com/demo" })).toBe("Xem video demo");
    expect(getProjectCta({ link: "https://play.google.com/store/apps/details?id=x" })).toBe("Google Play");
    expect(getProjectCta({ link: "https://zalo.me/s/demo" })).toBe("Mở trong Zalo");
    expect(getProjectCta({ link: "https://example.com" })).toBe("Xem website");
  });

  it("marks generic project details as requiring source verification", () => {
    const detail = getProjectMeta({ title: "THS Pickleball", technologies: ["WordPress"], roles: ["Frontend Developer"], link: "https://example.com" });
    expect(detail.status).toMatch(/bổ sung dữ liệu/i);
    expect(detail.features).toEqual([]);
  });
});
