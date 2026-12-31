import { motion } from "framer-motion";
import { useSite } from "../cms/public/useSite";
import { useTheme } from "../contexts/ThemeContext";

const GROUPS = [
  { title: "Frontend", lead: ["Next.js", "React", "React Native"], names: ["HTML", "CSS/SCSS", "JavaScript", "TypeScript", "Tailwind CSS", "Redux", "React Hook Form"] },
  { title: "Backend", lead: ["NestJS", "REST API"], names: ["Node.js", "Prisma ORM", "Firebase"] },
  { title: "Database", lead: ["PostgreSQL", "MySQL"], names: ["MongoDB", "Redis"] },
  { title: "DevOps & Tools", lead: ["Git/GitHub", "Docker"], names: ["Postman", "Figma", "WordPress", "SEO"] },
  { title: "AI", lead: ["Gemini API"], names: ["Computer Vision", "LangChain", "AssemblyAI API"] },
];

export const Skill = () => {
  const { darkMode } = useTheme();
  const { skills } = useSite();
  const findSkill = (name) => skills.find((skill) => skill.name.toLowerCase() === name.toLowerCase());

  return (
    <section className="section-space" aria-labelledby="skills-title">
      <div className="section-heading-row">
        <div>
          <p className="section-eyebrow">The stack behind the work</p>
          <h2 id="skills-title" className="section-heading">Stack mình <span className="text-primary">dùng hằng ngày</span></h2>
        </div>
        <p className="section-note">Ưu tiên những công cụ giúp sản phẩm chạy ổn định, dễ mở rộng và dễ bàn giao.</p>
      </div>
      <div className="skill-groups">
        {GROUPS.map((group, index) => (
          <motion.article className="skill-group" key={group.title} whileHover={{ y: -3 }}>
            <div className="skill-group-heading"><span className="skill-index">0{index + 1}</span><h3>{group.title}</h3></div>
            <div className="lead-stack">{group.lead.map((name) => <strong key={name}>{name}</strong>)}</div>
            <div className="skill-tags">
              {group.names.map((name) => {
                const skill = findSkill(name);
                return <span className="skill-tag" key={name}>{skill?.url && <img src={darkMode && skill.darkUrl ? skill.darkUrl : skill.url} alt="" />} {name}</span>;
              })}
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
};
