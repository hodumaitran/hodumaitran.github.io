import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSun, faMoon } from "@fortawesome/free-solid-svg-icons";
import { useTheme } from "../contexts/ThemeContext";

export const Toggle = () => {
  const { darkMode, setDarkMode } = useTheme();

  const toggleTheme = () => setDarkMode((prev) => !prev);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="theme-toggle"
      aria-label={darkMode ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
    >
      <FontAwesomeIcon icon={darkMode ? faMoon : faSun} aria-hidden="true" />
    </button>
  );
};
