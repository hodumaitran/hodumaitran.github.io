import { z } from "zod";
import type { CmsClient } from "../lib/supabase";

const moduleStatus = z.object({
  items: z.number(),
  has_content: z.boolean(),
  published_version: z.number().nullable(),
  published_at: z.string().nullable(),
  last_change: z.string().nullable(),
  status: z.enum(["empty", "unpublished", "changes", "published"]),
});

export const MODULE_KEYS = ["profile", "about", "skills", "experience", "projects", "resume", "contact"] as const;
export type ModuleKey = (typeof MODULE_KEYS)[number];

const activityRow = z.object({
  id: z.string(),
  table_name: z.string(),
  action: z.enum(["insert", "update", "delete"]),
  record_id: z.string(),
  created_at: z.string(),
  actor_email: z.string().nullable(),
  record_name: z.string().nullable(),
});

const dashboardSchema = z.object({
  counts: z.object({
    projects: z.object({ total: z.number(), published: z.number(), draft: z.number(), archived: z.number() }),
    skills: z.number(),
    experiences: z.number(),
    education: z.number(),
    certificates: z.number(),
    awards: z.number(),
  }),
  modules: z.object(Object.fromEntries(MODULE_KEYS.map((k) => [k, moduleStatus])) as Record<ModuleKey, typeof moduleStatus>),
  activity: z.array(activityRow),
});

export type DashboardData = z.infer<typeof dashboardSchema>;
export type ActivityRow = z.infer<typeof activityRow>;
export type ModuleStatus = z.infer<typeof moduleStatus>;

/** One RPC (admin_dashboard) returns every number on the dashboard. */
export async function fetchDashboard(client: CmsClient): Promise<DashboardData> {
  const { data, error } = await client.rpc("admin_dashboard");
  if (error) throw error;
  return dashboardSchema.parse(data);
}

const CONTENT_TYPES: Record<string, string> = {
  profiles: "Profile",
  profile_titles: "Profile title",
  about_sections: "About",
  achievements: "Achievement",
  social_links: "Social link",
  skill_categories: "Skill category",
  skills: "Skill",
  technologies: "Technology",
  experiences: "Experience",
  experience_items: "Experience detail",
  experience_technologies: "Experience technology",
  education: "Education",
  awards: "Award",
  certificates: "Certificate",
  project_categories: "Project category",
  projects: "Project",
  project_roles: "Project role",
  project_technologies: "Project technology",
  project_media: "Project image",
  project_items: "Project detail",
  ai_capabilities: "AI capability",
  ai_capability_technologies: "AI technology",
  ai_capability_media: "AI image",
  resumes: "Resume",
  media_assets: "Media file",
  site_settings: "Website settings",
  site_sections: "Website section",
  seo_settings: "SEO",
  seo_pages: "SEO page",
};

export function contentTypeLabel(table: string): string {
  return CONTENT_TYPES[table] ?? table.replace(/_/g, " ");
}

export const ACTION_LABEL: Record<ActivityRow["action"], string> = {
  insert: "Created",
  update: "Updated",
  delete: "Deleted",
};
