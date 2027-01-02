import { motion } from "framer-motion";
import { useSite } from "../cms/public/useSite";
import { useTheme } from "../contexts/ThemeContext";
import { SkillIcon } from "./SkillIcon";

export const Skill = () => {
  const { darkMode } = useTheme();
  const { skillGroups } = useSite();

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
        {skillGroups.map((group, index) => {
          const featured = group.skills.filter((skill) => skill.featured);
          const lead = (featured.length ? featured : group.skills).slice(0, 3);
          const leadIds = new Set(lead.map((skill) => skill.id));
          return (
            <motion.article className="skill-group" key={group.id} whileHover={{ y: -3 }}>
              <div className="skill-group-heading"><span className="skill-index">{String(index + 1).padStart(2, "0")}</span><h3>{group.title}</h3></div>
              <div className="lead-stack">{lead.map((skill) => <strong key={skill.id} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><SkillIcon skill={skill} darkMode={darkMode} />{skill.name}</strong>)}</div>
              <div className="skill-tags">
                {group.skills.filter((skill) => !leadIds.has(skill.id)).map((skill) => (
                  <span className="skill-tag" key={skill.id}><SkillIcon skill={skill} darkMode={darkMode} /> {skill.name}</span>
                ))}
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
};
