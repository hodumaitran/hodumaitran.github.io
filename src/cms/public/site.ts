import { faBookmark, faBriefcase, faGraduationCap, faLaptopCode, faTrophy, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { ProjectData, skills as staticSkills, timelineData } from "../../constants";
import { skillIconUrls, SOCIAL_ICONS } from "./icons";
import { getProjectCategory, slugifyProject } from "../../data/projectDetails";
import avatarFallback from "/src/assets/image/avatar.jpg";
import aboutFallback from "/src/assets/image/avatar1.jpg";
import cvFallback from "/src/assets/file/CV_HoDuMaiTran.pdf";

/* ------------------------------------------------------------------ types */
export interface SiteSkill { id: string | number; name: string; url: string | null; darkUrl: string | null; featured?: boolean }
export interface SiteSkillGroup { id: string; title: string; skills: SiteSkill[] }
export interface SiteProject { id: string; slug?: string; title: string; roles: string[]; link: string; description: string; technologies: string[]; image: string; category?: string }
export interface SiteTimelineItem { title: string; content: string; icon: IconDefinition; time: string; image: string }
export interface SiteSocial { icon: IconDefinition; href: string; label: string; hero: boolean; contact: boolean; footer: boolean }
export interface Site {
  profile: { name: string; headline: string; intro: string; location: string; email: string; avatar: string };
  about: { heading: string; highlight: string; paragraphs: string[]; image: string; stats: Array<{ number: string; label: string }> };
  skills: SiteSkill[];
  skillGroups: SiteSkillGroup[];
  projects: SiteProject[];
  timeline: SiteTimelineItem[];
  social: SiteSocial[];
  resumes: Array<{ language: string; title: string; url: string }>;
}

/* --------------------------------------------------------------- helpers */
const SUPABASE_URL: string | undefined = import.meta.env.VITE_SUPABASE_URL;
const ANON_KEY: string | undefined = import.meta.env.VITE_SUPABASE_ANON_KEY;
const CACHE_KEY = "portfolio-site-v1";

export const mediaUrl = (path: string | null | undefined): string | null =>
  path && SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/media-public/${path}` : null;

type Json = Record<string, unknown>;
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const normalizeBranding = (value: string): string => value.replace(/Frontend Developer/gi, "Full-Stack Developer").replace(/Fullstack Developer/g, "Full-Stack Developer");
const arr = <T = Json>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const mUrl = (m: unknown, fallback: string | null = null) => mediaUrl((m as { path?: string } | null)?.path) ?? fallback;

const monthYear = (iso: unknown): string => {
  const m = typeof iso === "string" ? /^(\d{4})-(\d{2})/.exec(iso) : null;
  return m ? `${m[2]}/${m[1]}` : "";
};

/* --------------------------------------------------------------- fallback */
const fallbackSkills: SiteSkill[] = staticSkills.map((s) => ({
  id: s.id,
  name: s.name,
  url: new URL(`/src/assets/skills/${s.image}`, import.meta.url).href,
  darkUrl: s.darkImage ? new URL(`/src/assets/skills/${s.darkImage}`, import.meta.url).href : null,
}));
const fallbackSkillGroups: SiteSkillGroup[] = [
  { id: "frontend", title: "Frontend", names: ["HTML", "CSS/SCSS", "JavaScript", "TypeScript", "React", "Next.js", "React Native", "Tailwind CSS"] },
  { id: "backend", title: "Backend", names: ["Node.js", "NestJS", "REST API", "Prisma ORM"] },
  { id: "database", title: "Database", names: ["PostgreSQL", "MySQL", "MongoDB", "Redis"] },
  { id: "tools", title: "DevOps & Tools", names: ["Git/GitHub", "Docker", "Postman", "Figma", "WordPress"] },
].map(({ id, title, names }) => ({ id, title, skills: fallbackSkills.filter((skill) => names.includes(skill.name)) }));

/** Built-in content: shown until the CMS has published a module (or when the backend is unreachable). */
export const FALLBACK: Site = {
  profile: {
    name: "Hồ Dư Mai Trân",
    headline: "Software Engineer | Building web, mobile & AI-powered products",
    intro:
      "Full-Stack Developer với hơn 2 năm kinh nghiệm, chuyên về React, React Native, Next.js, Node.js và WordPress. Mình thích biến bài toán vận hành thành sản phẩm rõ ràng, dễ dùng và có thể bảo trì.",
    location: "Việt Nam",
    email: "hodumaitran.work@gmail.com",
    avatar: avatarFallback,
  },
  about: {
    heading: "Đôi nét về",
    highlight: "bản thân",
    paragraphs: [
      "Tôi là **Full-Stack Developer** có kinh nghiệm tham gia và triển khai các dự án thực tế với React, Next.js, React Native và WordPress. Tôi tập trung xây dựng giao diện responsive, tối ưu hiệu suất và mang lại trải nghiệm tốt cho người dùng.",
      "Mình phát triển cả **Backend với Node.js, NestJS, PostgreSQL, Prisma, Redis và REST API**, nên có thể tham gia xuyên suốt từ mô hình dữ liệu, quyền truy cập đến giao diện và triển khai sản phẩm.",
      "Ngoài lập trình, tôi có kinh nghiệm về **WordPress, UI/UX và SEO**. Tôi luôn chủ động học hỏi công nghệ mới, cải thiện chất lượng sản phẩm và phối hợp hiệu quả cùng đội ngũ trong quá trình phát triển dự án.",
    ],
    image: aboutFallback,
    stats: [
      { number: "2+", label: "Năm kinh nghiệm" },
      { number: "15+", label: "Dự án hoàn thành" },
      { number: "3.82", label: "GPA tốt nghiệp" },
    ],
  },
  skills: fallbackSkills,
  skillGroups: fallbackSkillGroups,
  projects: ProjectData.map((p, i) => ({
    id: String(i),
    slug: slugifyProject(p.title),
    title: p.title,
    roles: p.role,
    link: p.link,
    description: p.descript,
    technologies: p.technology,
    image: new URL(`/src/assets/project/${p.image}`, import.meta.url).href,
    category: getProjectCategory({ title: p.title, technologies: p.technology }),
  })),
  timeline: timelineData.map((t) => ({ title: t.title, content: t.content, icon: t.icon, time: t.time, image: "" })),
  social: [
    { icon: SOCIAL_ICONS.github, href: "https://github.com/hodumaitran", label: "GitHub", hero: true, contact: true, footer: true },
    {
      icon: SOCIAL_ICONS.linkedin,
      href: "https://www.linkedin.com/in/mai-tr%C3%A2n-h%E1%BB%93-d%C6%B0-802111313/",
      label: "LinkedIn",
      hero: true,
      contact: true,
      footer: true,
    },
    { icon: SOCIAL_ICONS.facebook, href: "https://www.facebook.com/ho.du.mai.tran.2024", label: "Facebook", hero: true, contact: true, footer: true },
  ],
  resumes: [{ language: "vi", title: "CV", url: cvFallback }],
};

/* -------------------------------------------------------------- normalise */
/** Turns the published snapshots into what the components render. A module that was never published keeps the built-in content. */
export function normalizeSite(payload: Json | null | undefined): Site {
  const p = payload ?? {};
  const site: Site = { ...FALLBACK };

  const profile = p.profile as Json | undefined;
  if (profile) {
    site.profile = {
      name: str(profile.full_name ?? profile.display_name),
      headline: normalizeBranding(str(profile.headline)),
      intro: normalizeBranding(str(profile.intro)),
      location: str(profile.location),
      email: str(profile.contact_email, FALLBACK.profile.email),
      avatar: mUrl(profile.avatar, FALLBACK.profile.avatar)!,
    };
  }

  const about = p.about as Json | undefined;
  if (about) {
    site.about = {
      heading: str(about.heading),
      highlight: str(about.heading_highlight),
      paragraphs: str(about.biography).split(/\n\s*\n/).map((s) => normalizeBranding(s.trim())).filter(Boolean),
      image: mUrl(about.image, FALLBACK.about.image)!,
      stats: arr<Json>(about.achievements).map((a) => ({ number: str(a.value), label: str(a.label) })),
    };
  }

  const skills = p.skills as Json | undefined;
  if (skills) {
    site.skillGroups = arr<Json>(skills.categories)
      .filter((category) => category.visible !== false)
      .map((category) => ({
        id: str(category.slug),
        title: str(category.name),
        skills: arr<Json>(category.skills)
          .filter((skill) => skill.visible !== false)
          .map((skill) => {
            const builtin = skillIconUrls(str(skill.icon) || null);
            return {
              id: str(skill.slug),
              name: str(skill.name),
              url: mUrl(skill.icon_media, builtin.url),
              darkUrl: mUrl(skill.icon_dark_media, builtin.darkUrl),
              featured: skill.featured === true,
            };
          }),
      }));
    site.skills = site.skillGroups.flatMap((group) => group.skills);
  }

  const projects = p.projects as Json | undefined;
  if (projects) {
    site.projects = arr<Json>(projects.projects).map((x) => ({
      id: str(x.slug),
      slug: str(x.slug),
      title: str(x.title),
      roles: arr<string>(x.roles),
      link: str(x.live_url ?? x.demo_url ?? x.repo_url),
      description: str(x.short_description),
      technologies: arr<string>(x.technologies),
      image: mUrl(x.thumbnail) ?? mUrl(x.cover) ?? "",
      category: getProjectCategory({ title: str(x.title), technologies: arr<string>(x.technologies) }),
    }));
  }

  const exp = p.experience as Json | undefined;
  const edu = p.education as Json | undefined;
  const awards = p.awards as Json | undefined;
  const certs = p.certificates as Json | undefined;
  if (exp || edu || awards || certs) {
    type Row = SiteTimelineItem & { key: string; start: string };
    const rows: Row[] = [];
    for (const e of arr<Json>(exp?.experiences)) {
      const current = e.is_current === true;
      const start = str(e.start_date);
      const end = str(e.end_date);
      rows.push({
        title: [str(e.position), str(e.company)].filter(Boolean).join(" - "),
        image: mUrl(e.logo) ?? "",
        content: str(e.description),
        icon: e.employment_type === "workshop" ? faLaptopCode : faBriefcase,
        time: current ? `${monthYear(start)} - Present` : [...new Set([monthYear(start), monthYear(end)].filter(Boolean))].join(" - "),
        key: current ? "9999-99" : (end || start).slice(0, 7),
        start: start.slice(0, 7),
      });
    }
    for (const d of arr<Json>(edu?.education)) {
      const start = str(d.start_date);
      const end = str(d.end_date);
      rows.push({
        title: [str(d.degree), str(d.institution)].filter(Boolean).join(" - "),
        image: mUrl(d.logo) ?? "",
        content: str(d.description),
        icon: end ? faGraduationCap : faBookmark,
        time: [...new Set([monthYear(start), monthYear(end)].filter(Boolean))].join(" - "),
        key: (end || start).slice(0, 7),
        start: (start || end).slice(0, 7),
      });
    }
    for (const a of arr<Json>(awards?.awards)) {
      const start = str(a.awarded_on);
      const end = str(a.end_date);
      rows.push({
        title: str(a.title),
        image: mUrl(a.media) ?? "",
        content: str(a.description),
        icon: faTrophy,
        time: [monthYear(start), monthYear(end)].filter(Boolean).join(" - "),
        key: (end || start).slice(0, 7),
        start: (start || end).slice(0, 7),
      });
    }
    for (const c of arr<Json>(certs?.certificates)) {
      const date = str(c.issue_date);
      rows.push({
        title: str(c.name),
        image: mUrl(c.media) ?? "",
        content: [str(c.issuer), c.credential_id ? `ID: ${str(c.credential_id)}` : ""].filter(Boolean).join(" · "),
        icon: faTrophy,
        time: monthYear(date),
        key: date.slice(0, 7),
        start: date.slice(0, 7),
      });
    }
    // newest first; a missing date sorts last
    rows.sort((a, b) => b.key.localeCompare(a.key) || b.start.localeCompare(a.start));
    site.timeline = rows.map(({ title, content, icon, time, image }) => ({ title, content, icon, time, image }));
  }

  const contact = p.contact as Json | undefined;
  if (contact) {
    site.social = arr<Json>(contact.social_links).map((l) => ({
      icon: SOCIAL_ICONS[str(l.icon)] ?? SOCIAL_ICONS.link,
      href: str(l.url),
      label: str(l.platform),
      hero: l.show_in_hero !== false,
      contact: l.show_in_contact !== false,
      footer: l.show_in_footer !== false,
    }));
  }

  const resume = p.resume as Json | undefined;
  if (resume) {
    site.resumes = arr<Json>(resume.resumes)
      .map((r) => ({ language: str(r.language), title: str(r.title), url: mUrl(r.media) ?? "" }))
      .filter((r) => r.url);
  }
  return site;
}

/* ------------------------------------------------------------------ fetch */
export async function fetchPublishedPayload(signal?: AbortSignal): Promise<Json | null> {
  if (!SUPABASE_URL || !ANON_KEY) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_published_site`, {
    method: "POST",
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}`, "Content-Type": "application/json" },
    body: "{}",
    signal,
  });
  if (!res.ok) throw new Error(`published content: HTTP ${res.status}`);
  return (await res.json()) as Json;
}

export const readCache = (): Json | null => {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null") as Json | null;
  } catch {
    return null;
  }
};
export const writeCache = (p: Json) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(p));
  } catch {
    /* storage full / blocked: not essential */
  }
};
