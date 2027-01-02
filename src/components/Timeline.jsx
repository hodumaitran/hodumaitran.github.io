import { useState } from "react";
import PropTypes from "prop-types";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useSite } from "../cms/public/useSite";

/** The CMS logo when there is one, otherwise the icon of the milestone type. */
const TimelineIcon = ({ item, className }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(item.image) && !imageFailed;

  return (
    <div className={`timeline-icon ${className} ${showImage ? "has-image" : ""}`} aria-hidden="true">
      {showImage ? <img src={item.image} alt="" loading="lazy" onError={() => setImageFailed(true)} /> : <FontAwesomeIcon icon={item.icon} />}
    </div>
  );
};

TimelineIcon.propTypes = {
  item: PropTypes.shape({
    image: PropTypes.string,
    icon: PropTypes.object.isRequired,
  }).isRequired,
  className: PropTypes.string.isRequired,
};

export const Timeline = () => {
  const { timeline } = useSite();

  return (
    <section className="timeline-section" aria-labelledby="journey-title">
      <motion.h2 id="journey-title" className="timeline-heading" initial={{ opacity: 0, y: -30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
        Hành trình <span className="text-primary">đã đi qua</span>
      </motion.h2>

      <div className="timeline-list">
        <div className="timeline-line" aria-hidden="true" />
        {timeline.map((item, index) => (
          <motion.article className="timeline-item" key={`${item.title}-${index}`} initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: index * 0.1 }}>
            {/* On the centre line (desktop) or inside the card (tablet, mobile): CSS shows one of the two. */}
            <TimelineIcon item={item} className="timeline-icon-center" />
            <div className="timeline-card">
              <TimelineIcon item={item} className="timeline-icon-inline" />
              <div className="timeline-content">
                {item.time && <span className="timeline-badge">{item.time}</span>}
                <h3>{item.title}</h3>
                <p>{item.content}</p>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
};
