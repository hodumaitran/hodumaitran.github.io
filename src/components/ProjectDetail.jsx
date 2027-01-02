import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faArrowUpRightFromSquare } from "@fortawesome/free-solid-svg-icons";
import PropTypes from "prop-types";
import { useSite } from "../cms/public/useSite";
import { getProjectCta, getProjectMeta } from "../data/projectDetails";

const HERO_TECH_LIMIT = 6;

export const ProjectDetail = ({ slug }) => {
  const { projects } = useSite();
  const project = projects.map(getProjectMeta).find((item) => item.slug === slug);

  const goBack = () => {
    sessionStorage.setItem("portfolio-return-scroll", sessionStorage.getItem("portfolio-card-scroll") || "0");
    window.location.hash = "#/project";
  };

  if (!project) {
    return <main className="detail-page empty-detail"><button className="back-link" type="button" onClick={goBack}><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> Về trang chủ</button><h1>Không tìm thấy dự án</h1><p>Case study này có thể đã được đổi tên hoặc chưa được publish.</p></main>;
  }

  return (
    <main className="detail-page" aria-labelledby="case-study-title">
      <div className="detail-topbar">
        <button className="back-link" type="button" onClick={goBack}><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> Về trang dự án</button>
        {project.link && <a className="external-link" href={project.link} target="_blank" rel="noopener noreferrer">{getProjectCta(project)} <FontAwesomeIcon icon={faArrowUpRightFromSquare} aria-hidden="true" /></a>}
      </div>

      <motion.header className="detail-hero" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <div>
          <p className="section-eyebrow">{project.eyebrow || `Case study · ${project.category}`}</p>
          <h1 id="case-study-title">{project.title}</h1>
          <p className="detail-summary">{project.summary || project.description}</p>
          <div className="tag-list detail-tags">{project.technologies.slice(0, HERO_TECH_LIMIT).map((tech) => <span className="tag" key={tech}>{tech}</span>)}</div>
        </div>
        <div className="detail-cover"><img src={project.image} alt={project.title} width="960" height="700" /></div>
      </motion.header>

      <div className="detail-layout">
        <aside className="detail-aside">
          <span>Vai trò</span><strong>{project.role || project.roles.join(" · ")}</strong>
          <span>Nhóm</span><strong>{project.category}</strong>
          <span>Trạng thái</span><strong>{project.status}</strong>
        </aside>
        <div className="detail-body">
          <DetailBlock eyebrow="The problem" title="Bài toán" body={project.problem || project.description} />
          <DetailBlock eyebrow="The approach" title="Giải pháp" body={project.solution || "Thông tin giải pháp chi tiết cần được bổ sung từ hồ sơ dự án."} />
          <section className="detail-section">
            <p className="section-eyebrow">What shipped</p>
            <h2>Tính năng chính</h2>
            {project.features.length ? <div className="feature-grid">{project.features.map((feature, index) => <div className="feature-item" key={feature}><span>0{index + 1}</span><strong>{feature}</strong></div>)}</div> : <p className="detail-missing">Chưa có danh sách tính năng được kiểm chứng cho dự án này. Vui lòng bổ sung từ hồ sơ triển khai trước khi dùng làm thông tin tuyển dụng.</p>}
          </section>
          <section className="detail-section"><p className="section-eyebrow">Architecture &amp; stack</p><h2>Nền tảng kỹ thuật</h2><div className="tag-list">{project.technologies.map((tech) => <span className="tag" key={tech}>{tech}</span>)}</div></section>
          <DetailBlock eyebrow="Outcome" title="Kết quả đã kiểm chứng" body="Chưa có số liệu định lượng được công bố trong nguồn dữ liệu hiện tại." />
        </div>
      </div>
    </main>
  );
};

const DetailBlock = ({ eyebrow, title, body }) => <section className="detail-section"><p className="section-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{body}</p></section>;
DetailBlock.propTypes = { eyebrow: PropTypes.string.isRequired, title: PropTypes.string.isRequired, body: PropTypes.string.isRequired };
ProjectDetail.propTypes = { slug: PropTypes.string.isRequired };
