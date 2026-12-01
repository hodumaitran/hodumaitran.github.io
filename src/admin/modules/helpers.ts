import type { z } from "zod";
import type { Values } from "./schema";

/** end date must not be before the start date */
export function dateOrder(v: Values, ctx: z.RefinementCtx, start: string, end: string) {
  const a = String(v[start] ?? "");
  const b = String(v[end] ?? "");
  if (a && b && b < a) ctx.addIssue({ code: "custom", path: [end], message: "The end date cannot be before the start date." });
}

const mmYYYY = (d: unknown) => {
  const m = typeof d === "string" ? /^(\d{4})-(\d{2})/.exec(d) : null;
  return m ? `${m[2]}/${m[1]}` : "";
};

/** "03/2026 - Present", "06/2024 - 07/2024", "08/2022" */
export function monthRange(start: unknown, end: unknown, current: boolean): string {
  if (current) return `${mmYYYY(start)} - Present`;
  return [...new Set([mmYYYY(start), mmYYYY(end)].filter(Boolean))].join(" - ");
}
