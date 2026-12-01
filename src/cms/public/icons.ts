import {
  faBehance, faDiscord, faDribbble, faFacebook, faGithub, faInstagram, faLinkedin,
  faMedium, faTelegram, faTiktok, faXTwitter, faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { faLink, type IconDefinition } from "@fortawesome/free-solid-svg-icons";

/** Trusted, repo-committed skill icons (D10): referenced by key, never uploaded. */
const files = import.meta.glob("/src/assets/skills/*", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

export const SKILL_ICONS: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const stem = path.split("/").pop()!.replace(/\.[^.]+$/, "").toLowerCase();
  SKILL_ICONS[stem] = url;
}
export const SKILL_ICON_KEYS = Object.keys(SKILL_ICONS).sort();

/** `nextjs-black` has a dark-theme sibling `nextjs-white`. */
export function skillIconUrls(key: string | null | undefined): { url: string | null; darkUrl: string | null } {
  if (!key || !SKILL_ICONS[key]) return { url: null, darkUrl: null };
  const dark = key.endsWith("-black") ? SKILL_ICONS[key.replace(/-black$/, "-white")] : undefined;
  return { url: SKILL_ICONS[key], darkUrl: dark ?? null };
}

export const SOCIAL_ICONS = {
  github: faGithub, linkedin: faLinkedin, facebook: faFacebook, instagram: faInstagram,
  youtube: faYoutube, x: faXTwitter, tiktok: faTiktok, telegram: faTelegram,
  medium: faMedium, behance: faBehance, dribbble: faDribbble, discord: faDiscord, link: faLink,
} as unknown as Record<string, IconDefinition>;
export const SOCIAL_ICON_KEYS = Object.keys(SOCIAL_ICONS);
