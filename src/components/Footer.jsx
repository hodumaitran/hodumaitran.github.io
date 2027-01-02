import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart } from "@fortawesome/free-solid-svg-icons";
import { useSite } from "../cms/public/useSite";

const CURRENT_YEAR = new Date().getFullYear();

export const Footer = () => {
  const { profile, social } = useSite();
  const socialLinks = social.filter((item) => item.footer);

  return (
    <footer className="site-footer">
      <div className="public-shell">
        <div className="site-footer-main">
          <div>
            <span className="brand-mark">Mai Trân<span>.</span></span>
            <p>&copy; {CURRENT_YEAR} {profile.name}. All Rights Reserved.</p>
          </div>
          <div className="site-footer-social">
            {socialLinks.map((item) => (
              <a key={`${item.label}-${item.href}`} href={item.href} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label={item.label}>
                <FontAwesomeIcon icon={item.icon} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
        <p className="site-footer-note">
          Made with <FontAwesomeIcon icon={faHeart} className="text-red-500" aria-label="love" /> using React &amp; Tailwind CSS
        </p>
      </div>
    </footer>
  );
};
