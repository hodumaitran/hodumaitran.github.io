// Migrates the portfolio's built-in content (src/constants, hero/about text, images, CV)
// into Supabase, then publishes it. Idempotent: it does nothing when content already exists,
// and it never deletes anything.
//
//   local:       $env:ADMIN_EMAIL=...; $env:ADMIN_PASSWORD=...; npm run content:seed
//   production:  set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_ANON_KEY in the shell first
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { basename, extname } from "node:path";
import { getLocalSupabase } from "./lib/local-supabase.mjs";
import { ProjectData, skills as staticSkills, timelineData } from "../src/constants/index.js";

const env = process.env;
const cfg = env.SUPABASE_URL
  ? { url: env.SUPABASE_URL, serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY, anonKey: env.SUPABASE_ANON_KEY }
  : getLocalSupabase();
const db = createClient(cfg.url, cfg.serviceRoleKey, { auth: { persistSession: false } });

const must = (res, what) => {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  return res.data;
};

const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "item";

/* ------------------------------------------------------------- guard */
const [{ count: nProjects }, { count: nSkills }] = await Promise.all([
  db.from("projects").select("*", { count: "exact", head: true }),
  db.from("skills").select("*", { count: "exact", head: true }),
]);
if (nProjects || nSkills) {
  console.log(`Content already exists (${nProjects} projects, ${nSkills} skills). Nothing to do.`);
  process.exit(0);
}

/* ------------------------------------------------------------- media */
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".pdf": "application/pdf" };
const EXT = { ".png": "png", ".jpg": "jpg", ".webp": "webp", ".pdf": "pdf" };

/** Upload a repo file to both buckets and register it (already published: it is copied to media-public). */
async function asset(path, alt) {
  const found = must(await db.from("media_assets").select("id").eq("source_path", path).maybeSingle(), "media lookup");
  if (found) return found.id;
  const ext = extname(path).toLowerCase();
  const body = readFileSync(path);
  const name = `${randomUUID()}.${EXT[ext]}`;
  for (const bucket of ["media-private", "media-public"]) {
    must(await db.storage.from(bucket).upload(name, body, { contentType: MIME[ext], upsert: false }), `upload ${path}`);
  }
  const row = must(
    await db
      .from("media_assets")
      .insert({
        storage_path: name,
        original_name: basename(path),
        mime_type: MIME[ext],
        size_bytes: statSync(path).size,
        alt_text: alt ?? null,
        source_path: path,
        published_at: new Date().toISOString(),
      })
      .select("id")
      .single(),
    `media row ${path}`,
  );
  return row.id;
}

/* ---------------------------------------------------------- profile */
const NAME = "Hồ Dư Mai Trân";
const avatar = await asset("src/assets/image/avatar.jpg", NAME);
const aboutImage = await asset("src/assets/image/avatar1.jpg", NAME);

must(
  await db.from("profiles").upsert({
    id: true,
    full_name: NAME,
    display_name: NAME,
    headline: "Software Developer",
    intro:
      "Software Developer với hơn 2 năm kinh nghiệm, chuyên về React, React Native, Next.js và WordPress. Đam mê công nghệ, luôn tìm kiếm giải pháp sáng tạo và không ngừng học hỏi để tiến tới mục tiêu trở thành Fullstack Developer.",
    location: "Việt Nam",
    contact_email: "hodumaitran.work@gmail.com",
    avatar_media_id: avatar,
  }),
  "profile",
);

must(
  await db.from("about_sections").upsert({
    id: true,
    heading: "Đôi nét về",
    heading_highlight: "bản thân",
    image_media_id: aboutImage,
    biography: [
      "Tôi là **Frontend Developer** có kinh nghiệm tham gia và triển khai các dự án thực tế với React, Next.js, React Native và WordPress. Tôi tập trung xây dựng giao diện responsive, tối ưu hiệu suất và mang lại trải nghiệm tốt cho người dùng.",
      "Bên cạnh Frontend, tôi cũng phát triển kỹ năng **Backend với Node.js, NestJS, PostgreSQL, Prisma, Redis và RESTful API**, giúp tôi có khả năng tham gia toàn diện hơn vào quá trình phát triển sản phẩm.",
      "Ngoài lập trình, tôi có kinh nghiệm về **WordPress, UI/UX và SEO**. Tôi luôn chủ động học hỏi công nghệ mới, cải thiện chất lượng sản phẩm và phối hợp hiệu quả cùng đội ngũ trong quá trình phát triển dự án.",
    ].join("\n\n"),
  }),
  "about",
);

must(
  await db.from("achievements").insert([
    { value: "2+", label: "Năm kinh nghiệm", sort_order: 0 },
    { value: "15+", label: "Dự án hoàn thành", sort_order: 1 },
    { value: "3.82", label: "GPA tốt nghiệp", sort_order: 2 },
  ]),
  "achievements",
);

must(
  await db.from("social_links").insert([
    { platform: "GitHub", icon: "github", url: "https://github.com/hodumaitran", sort_order: 0 },
    { platform: "LinkedIn", icon: "linkedin", url: "https://www.linkedin.com/in/mai-tr%C3%A2n-h%E1%BB%93-d%C6%B0-802111313/", sort_order: 1 },
    { platform: "Facebook", icon: "facebook", url: "https://www.facebook.com/ho.du.mai.tran.2024", sort_order: 2 },
  ]),
  "social links",
);

/* ----------------------------------------------------------- skills */
// Categories as recorded in docs/cms/decisions.md (D4). The public Skills section stays a flat grid.
const CATEGORIES = [
  ["Frontend", ["HTML", "CSS/SCSS", "JavaScript", "TypeScript", "React", "Next.js", "React Native", "Tailwind CSS"]],
  ["Backend", ["Node.js", "NestJS", "REST API", "Prisma ORM"]],
  ["Database", ["PostgreSQL", "MySQL", "MongoDB", "Redis"]],
  ["DevOps & Tools", ["Git/GitHub", "Docker", "Postman"]],
  ["CMS & Design", ["WordPress", "Figma"]],
];
const iconKey = (file) => basename(file, extname(file)).toLowerCase();
const technologyIds = new Map();

for (const [ci, [catName, names]] of CATEGORIES.entries()) {
  const cat = must(
    await db.from("skill_categories").insert({ name: catName, slug: slugify(catName), sort_order: ci }).select("id").single(),
    `category ${catName}`,
  );
  for (const [si, skillName] of names.entries()) {
    const s = staticSkills.find((x) => x.name === skillName);
    if (!s) throw new Error(`skill not found: ${skillName}`);
    must(
      await db.from("skills").insert({
        category_id: cat.id,
        name: s.name,
        slug: slugify(s.name),
        icon: iconKey(s.darkImage ? s.image : s.image),
        sort_order: si,
      }),
      `skill ${s.name}`,
    );
  }
}

/* --------------------------------------------------------- projects */
async function technology(name) {
  const key = name.toLowerCase();
  if (technologyIds.has(key)) return technologyIds.get(key);
  const existing = must(await db.from("technologies").select("id").ilike("name", name).maybeSingle(), "technology lookup");
  const id = existing
    ? existing.id
    : must(await db.from("technologies").insert({ name, slug: `${slugify(name)}-${technologyIds.size}` }).select("id").single(), `technology ${name}`).id;
  technologyIds.set(key, id);
  return id;
}

for (const [i, p] of ProjectData.entries()) {
  const image = await asset(`src/assets/project/${p.image}`, p.title);
  const project = must(
    await db
      .from("projects")
      .insert({
        slug: `${slugify(p.title)}-${i + 1}`.slice(0, 100),
        title: p.title,
        short_description: p.descript,
        live_url: p.link || null,
        thumbnail_media_id: image,
        sort_order: i,
        status: "published",
        published_at: new Date().toISOString(),
      })
      .select("id")
      .single(),
    `project ${p.title}`,
  );
  const roles = [...new Set(p.role)];
  must(await db.from("project_roles").insert(roles.map((role, k) => ({ project_id: project.id, role, sort_order: k }))), "roles");
  const techIds = [...new Set(await Promise.all(p.technology.map(technology)))];
  must(await db.from("project_technologies").insert(techIds.map((technology_id, k) => ({ project_id: project.id, technology_id, sort_order: k }))), "project technologies");
}

/* ---------------------------------------- experience / education / awards */
const d = (my) => {
  const [m, y] = my.split("/");
  return `${y}-${m}-01`;
};
const byTitle = (start) => timelineData.find((t) => t.title.startsWith(start)).content;

must(
  await db.from("experiences").insert([
    { company: "Tập đoàn BT Việt Nam", position: "Software Engineer", employment_type: "full_time", start_date: d("03/2026"), is_current: true, description: byTitle("Software Engineer"), status: "published", sort_order: 0 },
    { company: "Golden Bee IT Solutions Co., Ltd", position: "Software Developer", employment_type: "full_time", start_date: d("01/2025"), end_date: d("02/2026"), company_url: "https://goldenbeeltd.vn/", description: byTitle("Golden Bee"), status: "published", sort_order: 1 },
    { company: "FPT Software Quy Nhơn", position: "AI Engineer Intern", employment_type: "internship", start_date: d("09/2024"), end_date: d("12/2024"), description: byTitle("AI Engineer Intern"), status: "published", sort_order: 2 },
    { company: "FPT Polytechnic", position: "Software Workshop", employment_type: "workshop", start_date: d("02/2024"), end_date: d("02/2024"), description: byTitle("FPT Polytechnic Software Workshop"), status: "published", sort_order: 3 },
  ], { defaultToNull: false }),
  "experiences",
);

must(
  await db.from("education").insert([
    { institution: "Cao đẳng FPT Polytechnic Cần Thơ", degree: "Tốt nghiệp ngành Lập trình Web", gpa: "3.82/4", end_date: d("12/2024"), description: byTitle("Tốt nghiệp"), sort_order: 0 },
    { institution: "Cao đẳng FPT Polytechnic Cần Thơ", degree: "Bắt đầu học Lập trình Web", start_date: d("08/2022"), description: byTitle("Bắt đầu học"), sort_order: 1 },
  ], { defaultToNull: false }),
  "education",
);

const hackathon = timelineData.find((t) => t.title.startsWith("Quán quân"));
must(
  await db.from("awards").insert({ title: hackathon.title, awarded_on: d("06/2024"), end_date: d("07/2024"), description: hackathon.content, sort_order: 0 }),
  "awards",
);

/* ------------------------------------------------------------ resume */
const cv = await asset("src/assets/file/CV_HoDuMaiTran.pdf", null);
must(await db.from("resumes").insert({ title: `CV ${NAME}`, language: "vi", version: 1, media_id: cv, is_active: true }), "resume");

console.log("Content migrated.");

/* ----------------------------------------------------------- publish */
if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) {
  console.log("Not published yet: set ADMIN_EMAIL / ADMIN_PASSWORD and re-run the publish step, or press Publish in the admin.");
  process.exit(0);
}
const anon = createClient(cfg.url, cfg.anonKey, { auth: { persistSession: false } });
must(await anon.auth.signInWithPassword({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }), "admin sign-in");
const published = must(
  await anon.rpc("publish_content", {
    p_modules: ["profile", "about", "skills", "projects", "experience", "education", "awards", "certificates", "resume", "contact"],
    p_note: "Initial content migration",
  }),
  "publish",
);
console.log("Published:", JSON.stringify(published));
