import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDownload,
  faEnvelope,
  faMapMarkerAlt,
} from "@fortawesome/free-solid-svg-icons";
import { useSite } from "../cms/public/useSite";

export const Information = () => {
  const { profile, social, resumes } = useSite();
  const heroSocial = social.filter((x) => x.hero);
  const cv = resumes.find((r) => r.language === "vi") ?? resumes[0];
  const otherCv = resumes.filter((r) => r !== cv);
  return (
    <section className="py-12 ">
      <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center">
        {/* Content */}
        <div className="order-2 lg:order-1">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex items-center gap-2 mb-4"
          >
            <span className="inline-block w-12 h-[2px] bg-gradient-to-r from-[#667eea] to-[#764ba2]" />
            <span className="text-sm font-medium tracking-wider uppercase text-secondary">
              Xin chào, tôi là
            </span>
          </motion.div>

          <motion.h1
            className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-primary leading-tight"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {profile.name}
          </motion.h1>

          <motion.h2
            className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-semibold mt-3 md:mt-4 text-secondary"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {profile.headline}
          </motion.h2>

          <motion.p
            className="mt-4 md:mt-6 text-sm md:text-base lg:text-lg leading-relaxed text-secondary max-w-xl"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            {profile.intro}
          </motion.p>

          <motion.div
            className="flex items-center gap-3 md:gap-4 mt-3 md:mt-4 text-secondary text-sm md:text-base"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
          >
            <FontAwesomeIcon icon={faMapMarkerAlt} className="text-[#667eea]" />
            <span>{profile.location}</span>
          </motion.div>

          <motion.div
            className="flex items-center gap-3 md:gap-4 mt-2 text-secondary text-sm md:text-base"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <FontAwesomeIcon icon={faEnvelope} className="text-[#667eea]" />
            <a
              href={`mailto:${profile.email}`}
              className="hover:text-[#667eea] transition-colors"
            >
              {profile.email}
            </a>
          </motion.div>

          {/* Actions */}
          <motion.div
            className="flex flex-wrap items-center gap-3 md:gap-4 mt-6 md:mt-8"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            {cv && (
              <a
                href={cv.url}
                download={`CV_${profile.name.replace(/\s+/g, "")}.pdf`}
                className="btn-primary"
              >
                <FontAwesomeIcon icon={faDownload} />
                <span>Download CV</span>
              </a>
            )}
            {otherCv.map((r) => (
              <a key={r.language} href={r.url} download className="btn-primary">
                <FontAwesomeIcon icon={faDownload} />
                <span>CV ({r.language.toUpperCase()})</span>
              </a>
            ))}

            {/* Social Links */}
            <div className="flex items-center gap-3">
              {heroSocial.map((social, index) => (
                <motion.a
                  key={`${social.label}-${index}`}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="social-icon"
                  aria-label={social.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.3, delay: 0.6 + index * 0.1 }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <FontAwesomeIcon icon={social.icon} />
                </motion.a>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Avatar - Hidden on small screens */}
        <motion.div
          className="order-1 lg:order-2 hidden lg:flex justify-center lg:justify-end"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="relative">
            <div className="avatar-glow rounded-3xl">
              <img
                src={profile.avatar}
                className="w-56 h-56 sm:w-72 sm:h-72 md:w-80 md:h-80 lg:w-92 lg:h-92 xl:w-96 xl:h-96 object-cover rounded-3xl"
                alt={`${profile.name} - ${profile.headline}`}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
