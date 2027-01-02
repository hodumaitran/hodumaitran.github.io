import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
// @ts-expect-error The public React component is JSX and intentionally has no declaration file.
import { SkillIcon } from "../../src/components/SkillIcon";
const skills = ["HTML","CSS/SCSS","JavaScript","TypeScript","React","Next.js","React Native","Tailwind CSS","shadcn/ui","React Hook Form","React Query","React Navigation","Zustand","Zod","Node.js","NestJS","REST API","Prisma ORM","FastAPI","JWT / OAuth2","Python","PHP","Webhooks","RBAC","PostgreSQL","MySQL","Redis","Neon PostgreSQL","Google Drive API","WordPress","Git/GitHub","Docker","Postman","Figma","Linux","SSH","DNS & SSL/TLS","Technical SEO / On-page SEO","Vercel","Render","Docker Compose","n8n","Advanced Custom Fields (ACF)","Core Web Vitals","VS Code","PowerShell","Git Bash","Claude Code","OpenAI Codex","Ollama","AI Agents","Computer Vision","Gemini API","Qwen","LLM Integration","Prompt Engineering","Context Engineering","YOLO","Google Sheets API"];
describe("skill icons", () => {
  it("renders one decorative icon for every enabled CMS skill in both themes", () => {
    expect(skills).toHaveLength(59);
    for (const name of skills) for (const darkMode of [false,true]) {
      const markup=renderToStaticMarkup(<SkillIcon skill={{name, url:null, darkUrl:null}} darkMode={darkMode} />);
      expect((markup.match(/<(img|svg)\b/g)||[]).length, name).toBe(1);
      expect(markup).toContain('aria-hidden="true"');
    }
  });
  it("covers custom URL and unknown skill fallback", () => {
    expect(renderToStaticMarkup(<SkillIcon skill={{name:"New",url:"https://example.test/a.png",darkUrl:null}} darkMode={false} />)).toContain("https://example.test/a.png");
    expect(renderToStaticMarkup(<SkillIcon skill={{name:"New",url:null,darkUrl:null}} darkMode={true} />)).toContain("<svg");
  });
});
