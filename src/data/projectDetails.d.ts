export const PROJECT_CATEGORIES: string[];
export const projectDetails: Record<string, Record<string, unknown>>;
export function slugifyProject(title?: string): string;
export function getProjectCategory(project: { title: string; technologies: string[] }): string;
export function getProjectMeta<T extends Record<string, unknown>>(project: T): T & {
  slug: string;
  category: string;
  features: string[];
  status: string;
};
export function getProjectCta(project: { link?: string }): string;
