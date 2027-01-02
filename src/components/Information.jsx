import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowDown, faDownload, faEnvelope, faMapMarkerAlt } from "@fortawesome/free-solid-svg-icons";
import { useSite } from "../cms/public/useSite";

export const Information = () => {
  const { profile, social, resumes, projects } = useSite();
  const heroSocial = social.filter((item) => item.hero);
  const cv = resumes.find((resume) => resume.language === "vi") ?? resumes[0];
  const stats = [
    { value: "3.82/4", label: "GPA" },
    { value: String(projects.length), label: "Dự án công khai" },
    { value: "2+", label: "Năm kinh nghiệm" },
    { value: "01", label: "Quán quân Hackathon" },
  ];

  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <motion.div className="eyebrow" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <span className="eyebrow-line" /> Xin chào, mình là
          </motion.div>
          <motion.h1 id="hero-title" className="hero-title" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }}>
            Mai Trân<span className="hero-title-dot">.</span>
          </motion.h1>
          <motion.p className="hero-position" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.14 }}>
            <span className="hero-role">Full-Stack Developer</span> <span className="hero-separator" aria-hidden="true">|</span> <span className="hero-role">Software Engineer</span>
          </motion.p>
          <motion.p className="hero-intro" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.2 }}>
            Mình xây dựng web, mobile và các sản phẩm có AI từ bài toán thật — chú trọng kiến trúc rõ ràng, trải nghiệm dễ dùng và khả năng vận hành ổn định.
          </motion.p>
          <motion.div className="hero-meta" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.24 }}>
            <span><FontAwesomeIcon icon={faMapMarkerAlt} aria-hidden="true" /> {profile.location}</span>
            <a href={`mailto:${profile.email}`}><FontAwesomeIcon icon={faEnvelope} aria-hidden="true" /> {profile.email}</a>
          </motion.div>
          <motion.div className="hero-actions" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.3 }}>
            <a href="#project" className="btn-primary"><FontAwesomeIcon icon={faArrowDown} aria-hidden="true" /> Xem dự án</a>
            {cv && <a href={cv.url} download="CV_Ho_Du_Mai_Tran.pdf" className="btn-secondary"><FontAwesomeIcon icon={faDownload} aria-hidden="true" /> Tải CV</a>}
            <div className="hero-socials" aria-label="Mạng xã hội">
              {heroSocial.map((item) => <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label={item.label}><FontAwesomeIcon icon={item.icon} aria-hidden="true" /></a>)}
            </div>
          </motion.div>
        </div>
        <motion.div className="hero-portrait-wrap" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6, delay: 0.12 }}>
          <div className="hero-portrait-frame">
            <img src={profile.avatar} alt="Ảnh chân dung Mai Trân" className="hero-portrait" width="520" height="590" fetchPriority="high" />
            <span className="portrait-note">shipping with intent ↗</span>
          </div>
        </motion.div>
      </div>
      <motion.div className="quick-stats" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.42 }} aria-label="Tóm tắt nhanh">
        {stats.map((stat) => <div className="quick-stat" key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
      </motion.div>
    </section>
  );
};
