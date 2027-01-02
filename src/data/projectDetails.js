export const PROJECT_CATEGORIES = ["Tất cả", "Website", "Mobile", "AI"];

const DETAIL_COPY = {
  "vls-academy": {
    category: "Website", eyebrow: "Case study · EdTech", status: "Đang vận hành / cần cập nhật số liệu kiểm chứng",
    summary: "Xây dựng một LMS có thể vận hành như một sản phẩm thật: rõ quyền, rõ luồng mua, rõ trải nghiệm học.",
    problem: "Đội ngũ cần một nơi quản lý nội dung, bán khóa học và theo dõi tiến độ học tập trong cùng một hệ thống thay vì ghép nhiều công cụ rời rạc.",
    role: "Full-Stack Developer · phụ trách kiến trúc luồng chính, giao diện và tích hợp dịch vụ.",
    solution: "Thiết kế luồng phân quyền theo vai trò, tách API và frontend, chuẩn hóa dữ liệu khóa học/chương/bài học, sau đó nối giỏ hàng với PayOS và trải nghiệm xem video.",
    features: ["Phân quyền người dùng và quản trị", "Quản lý khóa học, chương, bài học", "Giỏ hàng, đơn hàng và thanh toán PayOS", "Học video và theo dõi tiến độ"],
  },
  pharmartist: {
    category: "AI", eyebrow: "Case study · Healthtech + AI", status: "Demo video có sẵn / cần xác nhận trạng thái hiện tại",
    summary: "Đưa hội thoại và AI vào đúng điểm cần hỗ trợ để giúp đội ngũ y tế tổng hợp thông tin khám sàng lọc nhanh hơn.",
    problem: "Đội ngũ y tế cần tổng hợp thông tin khám và sàng lọc nhanh hơn, trong khi dữ liệu đầu vào thường đến từ nhiều dạng hội thoại và biểu mẫu.",
    role: "Full-Stack Developer · xây dựng giao diện nghiệp vụ, API và các tích hợp AI.",
    solution: "Kết hợp ứng dụng web với Gemini, LangChain và speech-to-text để tạo luồng nhập liệu dễ dùng, rồi lưu trữ kết quả theo từng ca khám để đội ngũ có thể kiểm tra lại.",
    features: ["Luồng sàng lọc theo ca khám", "Trích xuất thông tin từ hội thoại", "Gợi ý hỗ trợ bằng Gemini API", "Lưu trữ và xác thực kết quả trên Firebase"],
  },
  "golden-bee-mobile": {
    category: "Mobile", eyebrow: "Case study · Mobile product", status: "Đã phát hành trên Google Play / cần xác nhận bản hiện tại",
    summary: "Đưa quy trình bổ túc lái xe từ tư vấn đến đăng ký lên một trải nghiệm mobile gọn và dễ dùng.",
    problem: "Người học cần xem thông tin khóa học, chọn lịch và theo dõi đăng ký ngay trên điện thoại thay vì phải trao đổi thủ công.",
    role: "Frontend Developer · triển khai màn hình, điều hướng, form và kết nối API.",
    solution: "Tổ chức app theo các luồng tìm khóa học, đăng ký và quản lý tài khoản; dùng React Query để đồng bộ dữ liệu và giữ trải nghiệm ổn định trên thiết bị mobile.",
    features: ["Danh sách khóa học và lịch học", "Form đăng ký tối ưu cho mobile", "Điều hướng theo ngữ cảnh", "Đồng bộ dữ liệu với React Query"],
  },
  "viet-anh-mini-app": {
    category: "Mobile", eyebrow: "Case study · Zalo Mini App", status: "Mini App có URL công khai / cần xác nhận trạng thái hiện tại",
    summary: "Một điểm chạm cho phụ huynh theo dõi lịch học, điểm số, xe bus và trao đổi với nhà trường.",
    problem: "Thông tin học sinh nằm ở nhiều kênh, khiến phụ huynh khó theo dõi những việc cần làm trong ngày.",
    role: "Frontend Developer · xây dựng các màn hình nghiệp vụ và biểu mẫu trên Zalo Mini App.",
    solution: "Gom các tác vụ thường dùng thành các module ngắn, ưu tiên thao tác một tay và dùng form có trạng thái rõ ràng để giảm lỗi khi phụ huynh gửi yêu cầu.",
    features: ["Thời khóa biểu và điểm số", "Xin nghỉ phép và đăng ký dịch vụ", "Thông tin xe bus, ăn uống", "Thông báo và nhắn tin hai chiều"],
  },
};

export const slugifyProject = (title = "") => title.toLowerCase().replace(/đ/g, "d").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const getProjectCategory = (project) => {
  const title = project.title.toLowerCase();
  const technologies = project.technologies.join(" ").toLowerCase();
  if (title.includes("pharmartist") || technologies.includes("gemini") || technologies.includes("langchain")) return "AI";
  if (technologies.includes("wordpress") || technologies.includes("seo")) return "Website";
  if (/react native|mobile app|\b(ios|ipados|android)\b/.test(technologies) || title.includes("mini app") || title.includes("mobile")) return "Mobile";
  return "Website";
};

export const getProjectMeta = (project) => {
  const rawSlug = project.slug || slugifyProject(project.title);
  const title = project.title.toLowerCase();
  const slug = title.includes("vls academy") ? "vls-academy"
    : title.includes("pharmartist") ? "pharmartist"
      : title.includes("golden bee") && !title.includes("website") ? "golden-bee-mobile"
        : (title.includes("việt anh") || title.includes("viet anh")) ? "viet-anh-mini-app" : rawSlug;
  const detail = DETAIL_COPY[slug];
  return {
    ...project,
    slug,
    category: detail?.category || project.category || getProjectCategory(project),
    ...(detail || {}),
    features: detail?.features || [],
    status: detail?.status || "Cần bổ sung dữ liệu kiểm chứng cho case study",
  };
};

export const getProjectCta = (project) => {
  const link = (project.link || "").toLowerCase();
  if (link.includes("vimeo") || link.includes("youtube")) return "Xem video demo";
  if (link.includes("play.google.com")) return "Google Play";
  if (link.includes("zalo.me")) return "Mở trong Zalo";
  return "Xem website";
};

export const projectDetails = DETAIL_COPY;
