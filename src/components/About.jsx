import { motion } from "framer-motion";
import { useSite } from "../cms/public/useSite";

const renderInline = (text) => text.split(/\*\*(.+?)\*\*/g).map((part, index) => (
  index % 2 ? <strong key={index} className="about-emphasis">{part}</strong> : part
));

export const About = () => {
  const { about, projects } = useSite();
  const highlights = about.stats.filter((item) => !/dự án|project/i.test(item.label));
  return (
    <section className="section-space about-section" aria-labelledby="about-title">
      <div className="section-heading-row">
        <div><p className="section-eyebrow">About the builder</p><h2 id="about-title" className="section-heading">Đôi nét <span className="text-primary">về mình</span></h2></div>
        <p className="section-note">Một kỹ sư thích đi từ câu hỏi “vì sao” đến một sản phẩm chạy ổn định trong đời sống thật.</p>
      </div>
      <div className="about-grid">
        <motion.div className="about-image-wrap" initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.55 }}>
          <div className="avatar-glow"><img src={about.image} width="770" height="960" loading="lazy" alt="Mai Trân trong không gian làm việc" /></div>
          <div className="about-highlights" aria-label="Thông tin nhanh">
            {highlights.map((item) => <div key={item.label}><strong>{item.number}</strong><span>{item.label}</span></div>)}
            <div><strong>{projects.length}</strong><span>Dự án công khai</span></div>
          </div>
        </motion.div>
        <motion.div className="about-copy" initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.55 }}>
          {about.paragraphs.map((text, index) => <p key={index}>{renderInline(text)}</p>)}
        </motion.div>
      </div>
    </section>
  );
};
