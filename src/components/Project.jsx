import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import PropTypes from "prop-types";
import { useSite } from "../cms/public/useSite";
import { getProjectMeta, PROJECT_CATEGORIES } from "../data/projectDetails";

const FEATURED_SLUGS = ["vls-academy", "golden-bee-mobile", "pharmartist", "viet-anh-mini-app"];
const INITIAL_DIRECTORY_LIMIT = 6;

const ProjectCard = ({ project, featured = false, featuredLarge = false }) => (
  <motion.article className={`project-card editorial-card ${featured ? "editorial-card-featured" : ""} ${featured ? (featuredLarge ? "featured-card-large" : "featured-card-small") : ""}`} whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
    <a className={`project-media ${project.category === "Mobile" ? "project-media-mobile" : ""}`} href={`#/project/${project.slug}`} onClick={() => sessionStorage.setItem("portfolio-card-scroll", String(window.scrollY))} aria-label={`Mở case study ${project.title}`}>
      {project.category === "Mobile" ? (
        <span className="device-frame"><img src={project.image} alt={project.title} loading={featured ? "eager" : "lazy"} width="420" height="720" /></span>
      ) : (
        <img src={project.image} alt={project.title} loading={featured ? "eager" : "lazy"} width="960" height="600" />
      )}
      <span className="project-category">{project.category}</span>
      <span className="project-preview">Case study <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></span>
    </a>
    <div className="project-content">
      <div className="project-kicker">{project.roles.slice(0, 2).join(" · ")}</div>
      <h3>{project.title}</h3>
      <p>{project.description}</p>
      <div className="project-footer">
        <div className="tag-list">{project.technologies.slice(0, 3).map((tech) => <span className="tag" key={tech}>{tech}</span>)}</div>
        <a className="text-link" href={`#/project/${project.slug}`} onClick={() => sessionStorage.setItem("portfolio-card-scroll", String(window.scrollY))}>Chi tiết <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></a>
      </div>
    </div>
  </motion.article>
);

ProjectCard.propTypes = {
  project: PropTypes.shape({
    slug: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    category: PropTypes.string.isRequired,
    roles: PropTypes.arrayOf(PropTypes.string).isRequired,
    technologies: PropTypes.arrayOf(PropTypes.string).isRequired,
    image: PropTypes.string.isRequired,
    description: PropTypes.string.isRequired,
  }).isRequired,
  featured: PropTypes.bool,
  featuredLarge: PropTypes.bool,
};

export const Project = () => {
  const { projects } = useSite();
  const [filter, setFilter] = useState("Tất cả");
  const [showAll, setShowAll] = useState(false);
  const enriched = useMemo(() => projects.map(getProjectMeta), [projects]);
  const counts = useMemo(() => Object.fromEntries(PROJECT_CATEGORIES.map((category) => [category, category === "Tất cả" ? enriched.length : enriched.filter((project) => project.category === category).length])), [enriched]);
  const visible = filter === "Tất cả" ? enriched : enriched.filter((project) => project.category === filter);
  const featured = visible.filter((project) => FEATURED_SLUGS.includes(project.slug));
  const remaining = visible.filter((project) => !FEATURED_SLUGS.includes(project.slug));
  const directoryProjects = showAll ? remaining : remaining.slice(0, INITIAL_DIRECTORY_LIMIT);

  const changeFilter = (category) => {
    setFilter(category);
    setShowAll(false);
  };

  return (
    <section className="section-space" aria-labelledby="projects-title">
      <div className="section-heading-row">
        <div><p className="section-eyebrow">Selected work · 2022—2026</p><h2 id="projects-title" className="section-heading">Dự án <span className="text-primary">tiêu biểu</span></h2></div>
        <p className="section-note">Những sản phẩm mình đã góp phần biến bài toán thật thành trải nghiệm có thể dùng mỗi ngày.</p>
      </div>

      {featured.length > 0 && <div className="featured-projects">{featured.map((project, index) => <ProjectCard key={project.id} project={project} featured featuredLarge={index === 0} />)}</div>}

      <div className="project-directory">
        <div className="directory-header">
          <div><p className="section-eyebrow">More shipped work</p><h3>Các dự án khác <span className="result-count">{remaining.length}</span></h3></div>
          <div className="filter-tabs" role="tablist" aria-label="Lọc toàn bộ dự án">
            {PROJECT_CATEGORIES.map((category) => counts[category] > 0 && <button key={category} type="button" role="tab" aria-selected={filter === category} className={filter === category ? "is-active" : ""} onClick={() => changeFilter(category)}>{category} <span>{counts[category]}</span></button>)}
          </div>
        </div>
        {directoryProjects.length > 0 ? <>
          <div className="project-directory-grid">{directoryProjects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
          {remaining.length > INITIAL_DIRECTORY_LIMIT && <button type="button" className="directory-expand" onClick={() => setShowAll((current) => !current)}>{showAll ? "Thu gọn danh sách" : `Xem tất cả ${remaining.length} dự án`} <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" /></button>}
        </> : <div className="project-empty" role="status">{featured.length ? "Bộ lọc này chỉ có các dự án tiêu biểu ở phía trên." : "Chưa có dự án nào trong nhóm này."}</div>}
      </div>
    </section>
  );
};
