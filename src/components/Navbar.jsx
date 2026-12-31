import { faBars, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Toggle } from "./Toggle";

const NAV_ITEMS = [
  { id: "project", label: "Dự án" },
  { id: "timeline", label: "Kinh nghiệm" },
  { id: "skill", label: "Stack" },
  { id: "about", label: "Giới thiệu" },
  { id: "contact", label: "Liên hệ" },
];

const isDetailRoute = () => window.location.hash.startsWith("#/project/");

const NavLink = ({ id, children, onClick }) => {
  const href = isDetailRoute() ? `#/?section=${id}` : `#${id}`;
  return <a href={href} className="nav-link" onClick={onClick}>{children}</a>;
};

NavLink.propTypes = {
  id: PropTypes.string.isRequired,
  children: PropTypes.node,
  onClick: PropTypes.func,
};

export const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <header className="sticky top-0 z-[100] navbar-glass">
        <div className="public-shell navbar-inner">
          <a className="brand-mark" href="#/" aria-label="Về trang chủ">Mai Trân<span>.</span></a>
          <nav className="desktop-nav" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => <NavLink key={item.id} id={item.id}>{item.label}</NavLink>)}
            <Toggle />
          </nav>
          <button
            ref={menuButtonRef}
            type="button"
            className="menu-button"
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-navigation"
          >
            <FontAwesomeIcon icon={isMenuOpen ? faXmark : faBars} aria-hidden="true" />
          </button>
        </div>
      </header>

      {isMenuOpen && (
        <div className="mobile-navigation" id="mobile-navigation">
          <button type="button" className="mobile-backdrop" onClick={closeMenu} aria-label="Đóng menu" />
          <nav className="mobile-menu-panel" aria-label="Điều hướng di động">
            <div className="mobile-menu-heading">
              <span className="brand-mark">Mai Trân<span>.</span></span>
              <button type="button" className="menu-button" onClick={closeMenu} aria-label="Đóng menu">
                <FontAwesomeIcon icon={faXmark} aria-hidden="true" />
              </button>
            </div>
            <div className="mobile-nav-links">
              {NAV_ITEMS.map((item) => <NavLink key={item.id} id={item.id} onClick={closeMenu}>{item.label}</NavLink>)}
              <Toggle />
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
