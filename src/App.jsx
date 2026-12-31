import "./App.css";
import { useEffect, useState } from "react";
import { Information } from "./components/Information";
import { Header } from "./components/Navbar";
import { About } from "./components/About";
import { Skill } from "./components/Skill";
import { Timeline } from "./components/Timeline";
import { Project } from "./components/Project";
import { ProjectDetail } from "./components/ProjectDetail";
import { Contact } from "./components/Contact";
import { Footer } from "./components/Footer";
import { ThemeContext } from "./contexts/ThemeContext";

const getProjectSlug = () => {
  const match = window.location.hash.match(/^#\/project\/([^?]+)$/);
  return match ? decodeURIComponent(match[1]) : null;
};

const getRequestedSection = () => {
  if (window.location.hash.startsWith("#/?section=")) {
    return decodeURIComponent(window.location.hash.split("=")[1] || "");
  }
  return window.location.hash.startsWith("#/") ? null : window.location.hash.slice(1);
};

const updateSeo = (slug) => {
  const title = slug ? `Case study ${slug.replaceAll("-", " ")} · Mai Trân` : "Mai Trân | Full-Stack Developer & Software Engineer";
  document.title = title;
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", title);
  document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", title);
  const canonical = document.querySelector('link[rel="canonical"]');
  canonical?.setAttribute("href", slug ? `https://hodumaitran.github.io/#/project/${slug}` : "https://hodumaitran.github.io/");
};

function App() {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("theme") !== "light");
  const [projectSlug, setProjectSlug] = useState(getProjectSlug);

  useEffect(() => {
    document.body.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const onHashChange = () => {
      const nextSlug = getProjectSlug();
      setProjectSlug(nextSlug);
      updateSeo(nextSlug);
      if (!nextSlug) {
        const section = getRequestedSection();
        const savedPosition = sessionStorage.getItem("portfolio-return-scroll");
        sessionStorage.removeItem("portfolio-return-scroll");
        requestAnimationFrame(() => {
          if (section) document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
          else if (savedPosition) window.scrollTo({ top: Number(savedPosition), behavior: "auto" });
        });
      } else {
        window.scrollTo({ top: 0, behavior: "auto" });
      }
    };
    window.addEventListener("hashchange", onHashChange);
    updateSeo(getProjectSlug());
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const context = { darkMode, setDarkMode };
  if (projectSlug) {
    return <ThemeContext.Provider value={context}><Header /><ProjectDetail slug={projectSlug} /></ThemeContext.Provider>;
  }

  return (
    <ThemeContext.Provider value={context}>
      <div className="min-h-screen">
        <a className="skip-link" href="#main-content">Bỏ qua đến nội dung chính</a>
        <Header />
        <main id="main-content" className="public-shell">
          <Information />
          <div className="section-divider" />
          <section id="project"><Project /></section>
          <div className="section-divider" />
          <section id="timeline"><Timeline /></section>
          <div className="section-divider" />
          <section id="skill"><Skill /></section>
          <div className="section-divider" />
          <section id="about"><About /></section>
          <div className="section-divider" />
          <section id="contact"><Contact /></section>
        </main>
        <Footer />
      </div>
    </ThemeContext.Provider>
  );
}

export default App;
