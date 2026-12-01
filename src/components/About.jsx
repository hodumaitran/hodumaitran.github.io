import { motion } from "framer-motion";
import { useSite } from "../cms/public/useSite";

// **bold** inside a paragraph becomes a highlighted span (no HTML is ever rendered).
const renderInline = (text) =>
  text.split(/\*\*(.+?)\*\*/g).map((part, i) =>
    i % 2 ? (
      <span key={i} className="font-semibold text-primary">
        {part}
      </span>
    ) : (
      part
    ),
  );

export const About = () => {
  const { about } = useSite();
  const HIGHLIGHTS = about.stats;
  const image = about.image;
  return (
    <section className="py-16 md:py-24">
      <motion.h2
        className="section-title"
        initial={{ opacity: 0, y: -30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        {about.heading} <span className="text-primary">{about.highlight}</span>
      </motion.h2>

      <div className="grid lg:grid-cols-2 gap-8 lg:gap-16 items-center max-w-6xl mx-auto px-2">
        {/* Image */}
        <motion.div
          className="flex justify-center"
          initial={{ opacity: 0, x: -50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <div className="relative">
            <div className="avatar-glow rounded-2xl">
              <img
                src={image}
                className="w-full max-w-md rounded-2xl object-cover"
                alt="About me"
              />
            </div>

            {/* Stats Card */}
            <motion.div
              className="absolute -bottom-6 -right-6 glass-card p-4 hidden sm:block"
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <div className="flex gap-6">
                {HIGHLIGHTS.map((item, index) => (
                  <div key={index} className="text-center">
                    <div className="text-2xl font-bold text-primary">
                      {item.number}
                    </div>
                    <div className="text-xs text-secondary mt-1">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Content */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
        >
          <div>
            {about.paragraphs.map((text, i) => (
              <p
                key={i}
                className={`text-sm md:text-base lg:text-lg leading-relaxed text-secondary ${
                  i < about.paragraphs.length - 1 ? "mb-4 md:mb-6" : ""
                }`}
              >
                {renderInline(text)}
              </p>
            ))}
          </div>

          {/* Mobile Stats */}
          <div className="flex justify-center gap-3 sm:gap-6 mt-6 sm:hidden">
            {HIGHLIGHTS.map((item, index) => (
              <motion.div
                key={index}
                className="glass-card p-3 text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <div className="text-xl sm:text-2xl font-bold text-primary">
                  {item.number}
                </div>
                <div className="text-xs text-secondary mt-1">{item.label}</div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
