import {
  faBookmark,
  faBriefcase,
  faGraduationCap,
  faLaptopCode,
  faTrophy,
} from "@fortawesome/free-solid-svg-icons";

export const skills = [
  { id: 1, name: "HTML", image: "html.png" },
  { id: 2, name: "CSS/SCSS", image: "css.png" },
  { id: 3, name: "JavaScript", image: "javascript.png" },
  { id: 4, name: "TypeScript", image: "typescript.png" },
  { id: 5, name: "React", image: "react.png" },
  {
    id: 6,
    name: "Next.js",
    image: "nextjs-black.png",
    darkImage: "nextjs-white.png",
  },
  { id: 7, name: "React Native", image: "react.png" },
  { id: 8, name: "Tailwind CSS", image: "tailwind.png" },
  { id: 10, name: "WordPress", image: "wordpress.png" },
  { id: 11, name: "Node.js", image: "nodejs.png" },
  { id: 12, name: "NestJS", image: "nest.svg" },
  { id: 13, name: "REST API", image: "restapi.png" },
  { id: 14, name: "Prisma ORM", image: "prisma.webp" },
  { id: 16, name: "PostgreSQL", image: "Postgresql.svg" },
  { id: 17, name: "MySQL", image: "mysql.png" },
  { id: 18, name: "MongoDB", image: "mongodb.svg" },
  { id: 20, name: "Redis", image: "redis.webp" },
  {
    id: 21,
    name: "Git/GitHub",
    image: "github-black.png",
    darkImage: "github-white.png",
  },
  { id: 22, name: "Docker", image: "docker.png" },
  { id: 23, name: "Postman", image: "postman.svg" },
  { id: 24, name: "Figma", image: "figma.png" },
];

// constants.js
export const timelineData = [
  {
    index: 1,
    title: "Software Engineer - Tập đoàn BT Việt Nam",
    content:
      "Phát triển và bảo trì các hệ thống web với Next.js, NestJS và PostgreSQL. Tham gia xây dựng giao diện, REST API, cơ sở dữ liệu, authentication & authorization, tích hợp dịch vụ bên thứ ba, testing và triển khai hệ thống.",
    icon: faBriefcase,
    time: "03/2026 - Present",
  },
  {
    index: 2,
    title: "Golden Bee IT Solutions Co., Ltd",
    content:
      "Phát triển và bảo trì các website WordPress; tham gia xây dựng LMS/HRM, REST API và ứng dụng React Native. Phạm vi công việc gồm phân quyền RBAC, PostgreSQL/Prisma/Redis, tích hợp dịch vụ và đưa các thay đổi lên production.",
    icon: faBriefcase,
    time: "01/2025 - 02/2026",
  },
  {
    index: 3,
    title: "Tốt nghiệp ngành Lập trình Web - Cao đẳng FPT Polytechnic Cần Thơ",
    content:
      "Chính thức tốt nghiệp ngành Lập trình Web tại FPT Polytechnic Cần Thơ với GPA 3.82/4. Kết thúc hành trình học tập kéo dài 3 năm với nhiều trải nghiệm, thử thách và cơ hội để học hỏi, phát triển bản thân.",
    icon: faGraduationCap,
    time: "12/2024",
  },
  {
    index: 4,
    title: "AI Engineer Intern - FPT Software Quy Nhơn",
    content:
      "Thực tập tại Trung tâm Nghiên cứu và Ứng dụng Trí tuệ nhân tạo Quy Nhơn (QAI) - FPT Software Quy Nhơn với vị trí AI Engineer. Tham gia các dự án về AI và Computer Vision, học hỏi thêm kiến thức chuyên môn, kinh nghiệm làm việc và tinh thần trách nhiệm trong môi trường chuyên nghiệp.",
    icon: faBriefcase,
    time: "09/2024 - 12/2024",
  },
  {
    index: 5,
    title: "Quán quân - FPT Edu Hackathon 2024: Generative AI",
    content:
      "Đây là cuộc thi công nghệ dành cho học sinh, sinh viên, học viên của Tổ chức Giáo dục FPT trên toàn quốc với chủ đề Generative AI - GenAI cho phát triển bền vững, đời sống. Với sự cố gắng không ngừng nghỉ, tôi cùng đồng đội đã đạt giải Quán quân bảng B, mở ra thêm nhiều cơ hội trong hành trình của mình.",
    icon: faTrophy,
    time: "06/2024 - 07/2024",
  },
  {
    index: 6,
    title: "FPT Polytechnic Software Workshop",
    content:
      "Tham gia thực hiện các dự án thực tế từ khách hàng tại xưởng phần mềm của trường dưới sự hướng dẫn của giảng viên bộ môn Công nghệ thông tin.",
    icon: faLaptopCode,
    time: "02/2024",
  },
  {
    index: 7,
    title: "Bắt đầu học Lập trình Web - Cao đẳng FPT Polytechnic Cần Thơ",
    content:
      "Bắt đầu niềm đam mê lập trình và chọn học Lập trình Web vì yêu thích việc xây dựng giao diện, dành nhiều thời gian tìm hiểu và thực hành với các công nghệ như C, Java, JavaScript, PHP để tiến gần hơn tới mục tiêu trở thành lập trình viên.",
    icon: faBookmark,
    time: "08/2022",
  },
];

export const ProjectData = [
  {
    image: "17.png",
    title: "VLS Academy - Learning Management System",
    role: ["Full-Stack Developer"],
    link: "https://vlsacademy.vn/",
    descript:
      "Nền tảng LMS hỗ trợ quản lý và kinh doanh khóa học trực tuyến, bao gồm xác thực và phân quyền người dùng, quản lý khóa học, chương và bài học, học video, giỏ hàng, đơn hàng, thanh toán trực tuyến và hệ thống quản trị.",
    technology: [
      "Next.js",
      "TypeScript",
      "NestJS",
      "PostgreSQL",
      "Prisma ORM",
      "Redis",
      "REST API",
      "Docker",
      "PayOS",
      "Google Drive API",
      "Vercel",
      "Render",
    ],
  },
  {
    image: "8.png",
    title: "Bổ Túc Lái Xe Golden Bee",
    role: ["Frontend Developer"],
    link: "https://play.google.com/store/apps/details?id=com.botuclaixe.app",
    descript:
      "Ứng dụng Bổ Túc Lái Xe Golden Bee là cầu nối công nghệ trực tiếp từ Trung tâm Đào tạo và Bổ túc Lái xe Golden Bee – đơn vị uy tín hàng đầu tại TP. Hồ Chí Minh, Cần Thơ và các tỉnh lân cận (Bình Dương, Tây Ninh). Với cam kết mang đến giải pháp đào tạo thông minh.",
    technology: [
      "React Native",
      "Tailwind CSS",
      "TypeScript",
      "JavaScript",
      "React Navigation",
      "React Query",
    ],
  },
  {
    image: "1.png",
    title:
      "Hệ thống hỗ trợ khám sàng lọc bệnh tích hợp trí tuệ nhân tạo - Pharmartist",
    role: ["Full-Stack Developer"],
    link: "https://vimeo.com/1061162812?share=copy",
    descript:
      "Pharmartist là hệ thống hỗ trợ khám sàng lọc được xây dựng nhằm hỗ trợ đội ngũ y bác sĩ tại bệnh viện, tiết kiệm thời gian.",
    technology: [
      "React.js",
      "Node.js",
      "Express",
      "MongoDB",
      "Gemini API",
      "Langchain",
      "AssemblyAI API",
      "Firebase",
    ],
  },
  {
    image: "4.png",
    title: "Zalo Mini App - Trường Trung Tiểu học Việt Anh School",
    role: ["Frontend Developer"],
    link: "https://zalo.me/s/571631299348323199/",
    descript:
      "Ứng dụng mini trên Zalo, bao gồm quản lý thông tin học sinh, thời khóa biểu, điểm số, xin nghỉ phép, đăng ký khóa học, xe bus, ăn uống, thông báo và nhắn tin trực tiếp phụ huynh – giáo viên.",
    technology: ["Zalo Mini App", "React.js", "Tailwind CSS", "React Hook Form"],
  },
  {
    image: "7.png",
    title: "THS Pickleball",
    role: ["Frontend Developer", "WordPress"],
    link: "http://khoacuamekhach.space/",
    descript:
      "Website giới thiệu và đặt lịch cho bộ môn Pickleball, tích hợp các chức năng quản lý nội dung bằng WordPress.",
    technology: ["WordPress", "Tailwind CSS", "PHP", "JavaScript"],
  },
  {
    image: "2.png",
    title: "Thực Dưỡng Thiên Minh",
    role: ["Frontend Developer", "WordPress"],
    link: "https://thucduongthanhminh.com/",
    descript:
      "Website giới thiệu và bán sản phẩm thực dưỡng, tối ưu trải nghiệm người dùng với thiết kế hiện đại.",
    technology: ["WordPress", "Tailwind CSS", "PHP", "JavaScript"],
  },
  {
    image: "3.png",
    title: "2H Local Home",
    role: ["Frontend Developer", "WordPress"],
    link: "https://zfigoodmeals.com/",
    descript:
      "Website giới thiệu dịch vụ và sản phẩm của 2H Local Home, xây dựng trên nền tảng WordPress với giao diện tùy chỉnh.",
    technology: ["WordPress", "Tailwind CSS", "PHP", "JavaScript"],
  },
  {
    image: "6.png",
    title: "Bổ túc lái xe 247",
    role: ["Frontend Developer", "Design Figma", "WordPress"],
    link: "https://kienthuclaixe.com/",
    descript:
      "Website giới thiệu dịch vụ đào tạo lái xe và các khóa học liên quan, tích hợp hệ thống quản lý khóa học và đăng ký trực tuyến.",
    technology: ["WordPress", "PHP", "Bootstrap", "Figma"],
  },
  {
    image: "9.png",
    title: "Trung Tâm Nhà Đất Đà Nẵng",
    role: ["Full-Stack Developer", "WordPress"],
    link: "https://trungtamnhadatdanang.com/",
    descript:
      "Website bất động sản chuyên nghiệp tại Đà Nẵng, cung cấp thông tin mua bán, cho thuê nhà đất với giao diện hiện đại và tối ưu SEO.",
    technology: ["WordPress", "PHP", "JavaScript", "CSS"],
  },
  {
    image: "10.png",
    title: "Vua Kiểng Bến Tre",
    role: ["Frontend Developer", "WordPress"],
    link: "https://vuakiengbentre.com/",
    descript:
      "Website giới thiệu và kinh doanh cây kiểng, cây cảnh tại Bến Tre với thiết kế thân thiện và dễ sử dụng.",
    technology: ["WordPress", "PHP", "JavaScript", "CSS"],
  },
  {
    image: "11.png",
    title: "Cây Kiểng Sa Đéc",
    role: ["Frontend Developer", "WordPress"],
    link: "https://caykiengsadec.com/",
    descript:
      "Website giới thiệu và bán cây kiểng, hoa cảnh từ làng hoa Sa Đéc nổi tiếng, với giao diện đẹp mắt và trải nghiệm mượt mà.",
    technology: ["WordPress", "PHP", "JavaScript", "CSS"],
  },
  {
    image: "12.png",
    title: "Pylo Herb",
    role: ["Frontend Developer", "WordPress"],
    link: "https://pyloherb.demogoldenbee.click/",
    descript:
      "Website giới thiệu sản phẩm thảo dược và chăm sóc sức khỏe, thiết kế hiện đại với trải nghiệm người dùng tối ưu.",
    technology: ["WordPress", "PHP", "JavaScript", "Tailwind CSS"],
  },
  {
    image: "13.png",
    title: "Đá Tiến Vua",
    role: ["Full-Stack Developer"],
    link: "https://datienvua.com/",
    descript:
      "Website giới thiệu thương hiệu Đá Tiến Vua và các sản phẩm đá tự nhiên. Chi tiết tính năng và số liệu kết quả cần bổ sung từ hồ sơ dự án.",
    technology: [
      "WordPress",
      "PHP",
      "JavaScript",
      "SEO Technical",
      "E-commerce",
    ],
  },
  {
    image: "14.png",
    title: "3F Studio",
    role: ["Full-Stack Developer"],
    link: "https://3f.scvweb.io.vn/3d-models/",
    descript:
      "3F Studio là dự án bán model số về thiết kế, có luồng thanh toán online trong nước và quốc tế. Chi tiết kết quả cần bổ sung từ hồ sơ dự án.",
    technology: [
      "WordPress",
      "PHP",
      "Online Payment",
      "Tailwind CSS",
      "PayOS",
      "PayPal",
    ],
  },
  {
    image: "15.png",
    title: "Nạp mực 247",
    role: ["Full-Stack Developer / SEO"],
    link: "https://napmuc247.vn/",
    descript:
      "Website giới thiệu dịch vụ Nạp mực 247 tại TP.HCM. Chi tiết tính năng và kết quả SEO cần bổ sung từ hồ sơ dự án.",
    technology: ["WordPress", "Theme tự build", "SEO Technical", "SEO Content"],
  },
  // {
  //   image: "16.png",
  //   title: "Hệ thống quản lý nhân sự",
  //   role: ["Fullstack Developer"],
  //   link: "",
  //   descript:
  //     "Hệ thống quản lý nhân sự toàn diện giúp quản lý hồ sơ nhân viên, chấm công, tiền lương, tuyển dụng và báo cáo. Hệ thống hỗ trợ phân quyền, xuất báo cáo, thông báo nội bộ và tối ưu hóa quy trình nhân sự cho doanh nghiệp.",
  //   technology: ["ReactJs", "NodeJs", "Express", "MongoDB", "Tailwind"],
  // },
];
