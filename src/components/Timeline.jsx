import { useState } from "react";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrophy } from "@fortawesome/free-solid-svg-icons";
import { useSite } from "../cms/public/useSite";

const initials = (title) => title.split(/\s+/).slice(-3).map((word) => word[0]).join("").slice(0, 3).toUpperCase();
const getHighlights = (content = "") => content.split(/\.\s+/).filter(Boolean).slice(0, 3);
const isCurrentMilestone = (time = "") => /present|hiện tại|nay/i.test(time);

const TimelineNode = ({ item }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(item.image) && !imageFailed;

  return (
    <div className={`experience-node ${showImage ? "has-image" : ""}`} aria-hidden="true">
      {showImage ? (
        <img src={item.image} alt="" loading="lazy" onError={() => setImageFailed(true)} />
      ) : (
        <span>{initials(item.title)}</span>
      )}
    </div>
  );
};

TimelineNode.propTypes = {
  item: PropTypes.shape({
    image: PropTypes.string,
    title: PropTypes.string.isRequired,
  }).isRequired,
};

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
      <div className="experience-timeline">
        {experiences.map((item, index) => {
          const current = isCurrentMilestone(item.time);
          return (
            <motion.article className={`experience-item ${current ? "is-current" : ""}`} key={`${item.title}-${index}`} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.35 }}>
              <div className="experience-time"><span>{item.time}</span>{current && <strong>Hiện tại</strong>}</div>
              <TimelineNode item={item} />
              <div className="experience-main">
                <div className="experience-label">{current ? "Đang làm việc" : "Cột mốc"}</div>
                <h3>{item.title}</h3>
                <ul className="experience-highlights">{getHighlights(item.content).map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>
              </div>
            </motion.article>
          );
        })}
      </div>
      {awards.length > 0 && <div className="awards-block"><div className="section-eyebrow">Recognition</div><div className="awards-grid">{awards.map((award, index) => <article className="award-card" key={`${award.title}-${index}`}><div className="award-icon"><FontAwesomeIcon icon={faTrophy} /></div><div><span>{award.time}</span><h3>{award.title}</h3><p>{award.content}</p></div></article>)}</div></div>}
    </section>
  );
};
