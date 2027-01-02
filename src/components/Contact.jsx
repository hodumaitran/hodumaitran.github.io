import { useState } from "react";
import { motion } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faPaperPlane, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import emailjs from "@emailjs/browser";
import PropTypes from "prop-types";
import { useSite } from "../cms/public/useSite";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Tên phải có ít nhất 2 ký tự").max(50, "Tên không được quá 50 ký tự"),
  email: z.string().trim().email("Email không hợp lệ"),
  message: z.string().trim().min(10, "Nội dung phải có ít nhất 10 ký tự").max(500, "Nội dung không được quá 500 ký tự"),
});

const FormField = ({ label, id, type = "text", register, error, ...props }) => {
  const errorId = `${id}-error`;
  const common = { id, "aria-required": true, "aria-invalid": Boolean(error), "aria-describedby": error ? errorId : undefined, ...register(id), ...props };
  return <div className="contact-field"><label htmlFor={id}>{label} <span className="required-mark" aria-hidden="true">*</span></label>{type === "textarea" ? <textarea {...common} className="form-input resize-none" /> : <input {...common} type={type} className="form-input" />}{error && <motion.p id={errorId} role="alert" className="field-error" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{error.message}</motion.p>}</div>;
};

FormField.propTypes = { label: PropTypes.string.isRequired, id: PropTypes.string.isRequired, type: PropTypes.string, register: PropTypes.func.isRequired, error: PropTypes.shape({ message: PropTypes.string }) };

export const Contact = () => {
  const { profile, social } = useSite();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const hasEmailJsConfig = Boolean(import.meta.env.VITE_EMAILJS_SERVICE_ID && import.meta.env.VITE_EMAILJS_TEMPLATE_ID && import.meta.env.VITE_EMAILJS_PUBLIC_KEY);
  const { register, handleSubmit, formState: { errors }, reset } = useForm({ resolver: zodResolver(contactSchema), mode: "onBlur" });

  const onSubmit = async (data) => {
    if (!hasEmailJsConfig) {
      setSubmitStatus({ type: "info", message: "Form gửi tự động đang tạm tắt. Vui lòng dùng email phía trên để liên hệ trực tiếp." });
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true); setSubmitStatus(null);
    try {
      await emailjs.send(import.meta.env.VITE_EMAILJS_SERVICE_ID, import.meta.env.VITE_EMAILJS_TEMPLATE_ID, { from_name: data.name, from_email: data.email, message: data.message, to_email: profile.email }, import.meta.env.VITE_EMAILJS_PUBLIC_KEY);
      setSubmitStatus({ type: "success", message: "Gửi tin nhắn thành công. Cảm ơn bạn đã liên hệ!" });
      reset();
    } catch (error) {
      console.error("Contact form failed", error);
      setSubmitStatus({ type: "error", message: "Không gửi được tin nhắn lúc này. Vui lòng dùng email trực tiếp phía trên." });
    } finally { setIsSubmitting(false); }
  };

  return (
    <section className="section-space contact-section" aria-labelledby="contact-title">
      <div className="section-heading-row"><div><p className="section-eyebrow">Open to a good conversation</p><h2 id="contact-title" className="section-heading">Liên hệ <span className="text-primary">với mình</span></h2></div><p className="section-note">Nếu bạn có một sản phẩm cần xây dựng hoặc một bài toán kỹ thuật đáng đào sâu, hãy gửi mình vài dòng.</p></div>
      <div className="contact-card glass-card">
        <p className="contact-fallback">Email trực tiếp: <a href={`mailto:${profile.email}`}>{profile.email}</a></p>
        {!hasEmailJsConfig && <p className="contact-config-note" role="status">Form tự động chưa được cấu hình trên môi trường này.</p>}
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <FormField label="Tên" id="name" register={register} error={errors.name} placeholder="Tên của bạn" autoComplete="name" />
          <FormField label="Email" id="email" type="email" register={register} error={errors.email} placeholder="you@example.com" autoComplete="email" />
          <FormField label="Nội dung" id="message" type="textarea" register={register} error={errors.message} rows="5" placeholder="Bạn muốn trao đổi điều gì?" />
          <button type="submit" disabled={isSubmitting} className="btn-primary contact-submit">{isSubmitting ? <><FontAwesomeIcon icon={faSpinner} spin aria-hidden="true" /> Đang gửi…</> : <><FontAwesomeIcon icon={faPaperPlane} aria-hidden="true" /> Gửi tin nhắn</>}</button>
          {submitStatus && <p className={`form-status form-status-${submitStatus.type}`} role="status">{submitStatus.message}</p>}
        </form>
        <div className="contact-socials"><span>Kết nối khác</span>{social.filter((item) => item.contact).map((item) => <a key={item.label} href={item.href} target="_blank" rel="noopener noreferrer" className="social-icon" aria-label={item.label}><FontAwesomeIcon icon={item.icon} aria-hidden="true" /></a>)}</div>
      </div>
      <p className="contact-thanks">Cảm ơn bạn đã xem đến đây <FontAwesomeIcon icon={faHeart} className="text-red-500" aria-hidden="true" /></p>
    </section>
  );
};
