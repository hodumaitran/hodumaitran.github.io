import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrophy } from "@fortawesome/free-solid-svg-icons";
import { useSite } from "../cms/public/useSite";

const initials = (title) => title.split(/\s+/).slice(-3).map((word) => word[0]).join("").slice(0, 3).toUpperCase();
const getHighlights = (content = "") => content.split(/\.\s+/).filter(Boolean).slice(0, 3);

export const Timeline = () => {
  const { timeline } = useSite();
  const awards = timeline.filter((item) => item.title.toLowerCase().includes("hackathon") || item.icon === faTrophy);
  const experiences = timeline.filter((item) => !awards.includes(item));

  return (
    <section className="section-space" aria-labelledby="journey-title">
      <div className="section-heading-row">
        <div><p className="section-eyebrow">Experience &amp; learning</p><h2 id="journey-title" className="section-heading">Hành trình <span className="text-primary">đã đi qua</span></h2></div>
        <p className="section-note">Những môi trường giúp mình học cách đưa code đến gần hơn với nhu cầu thật của người dùng.</p>
      </div>
      <div className="experience-list">
        {experiences.map((item, index) => (
          <motion.article className="experience-item" key={`${item.title}-${index}`} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.35 }}>
            <div className="company-mark" aria-hidden="true">{initials(item.title)}</div>
            <div className="experience-main">
              <div className="experience-meta"><span>{item.time}</span><span className="experience-dot" /></div>
              <h3>{item.title}</h3>
              <ul className="experience-highlights">{getHighlights(item.content).map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
            </div>
          </motion.article>
        ))}
      </div>
      {awards.length > 0 && <div className="awards-block"><div className="section-eyebrow">Recognition</div><div className="awards-grid">{awards.map((award, index) => <article className="award-card" key={`${award.title}-${index}`}><div className="award-icon"><FontAwesomeIcon icon={faTrophy} /></div><div><span>{award.time}</span><h3>{award.title}</h3><p>{award.content}</p></div></article>)}</div></div>}
    </section>
  );
};
