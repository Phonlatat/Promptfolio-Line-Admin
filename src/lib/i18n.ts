export type Lang = "th" | "en";

export const TRANSLATIONS = {
  th: {
    // Navbar & Footer
    "nav.home": "หน้าแรก",
    "nav.projects": "โปรเจค",
    "nav.blocks": "บันทึก",
    "nav.about": "เกี่ยวกับฉัน",
    "nav.contact": "ติดต่องาน",
    "nav.login": "เข้าสู่ระบบ",
    "footer.tagline": "software engineering · full-stack · ai systems",

    // Project Statuses
    "status.planning": "วางแผน",
    "status.in-progress": "กำลังพัฒนา",
    "status.completed": "เสร็จแล้ว",
    "status.all": "ทั้งหมด",

    // ASCII 3D Widget
    "ascii.hint": "ลากเพื่อหมุน · วางเมาส์เพื่อสร้างคลื่น",

    // Home Hero
    "home.badge": "available_for_projects = true",
    "home.headline1": "ออกแบบและพัฒนา",
    "home.headline2": "ซอฟต์แวร์ที่ใช้งานได้จริง",
    "home.intro":
      "Promptfolio — พื้นที่รวมผลงานด้านวิศวกรรมซอฟต์แวร์ เว็บแอปพลิเคชัน และระบบอัตโนมัติ ที่ตั้งใจสร้างขึ้นให้เร็ว สะอาดตา และแก้ปัญหาให้ธุรกิจได้จริง",
    "home.ctaProjects": "ดูผลงานทั้งหมด",
    "home.ctaContact": "คุยรายละเอียดโปรเจค",
    "home.ctaAbout": "เกี่ยวกับฉัน →",
    "home.cred1Sub": "โครงสร้างโค้ดสะอาด",
    "home.cred2Sub": "UI · API · Cloud DB",
    "home.cred3Sub": "LLM & LINE Bot",

    // Home Stats
    "home.statTotal": "โปรเจคทั้งหมด",
    "home.statActive": "กำลังพัฒนา",
    "home.statPlanned": "วางแผนไว้",
    "home.statShipped": "เสร็จสมบูรณ์",

    // Home Capabilities
    "home.capHeading": "สิ่งที่รับออกแบบและพัฒนา",
    "home.capSub":
      "ครอบคลุมทั้งหน้าบ้านที่ใช้งานลื่นไหล หลังบ้านที่เสถียร และการเชื่อมต่อ AI ให้เหมาะกับขนาดงานและเป้าหมายของลูกค้า",
    "home.cap1Title": "Full-Stack Web Applications",
    "home.cap1Sub": "Web & Admin Systems",
    "home.cap1Desc":
      "ออกแบบและพัฒนาเว็บแอปพลิเคชันที่โหลดเร็ว โครงสร้างสะอาด และขยายต่อได้ง่าย ตั้งแต่หน้าเว็บแนะนำธุรกิจ SaaS Dashboard ไปจนถึงระบบ Admin จัดการข้อมูลครบวงจร",
    "home.cap2Title": "AI Systems & LINE Automation",
    "home.cap2Sub": "LLM & Messaging Bots",
    "home.cap2Desc":
      "เชื่อมต่อ AI เข้ากับระบบธุรกิจจริง เช่น LINE OA Bot, ระบบตอบคำถามและสรุปข้อมูลอัตโนมัติ รวมถึง Workflow ที่ช่วยลดงานซ้ำซ้อนให้ทีมทำงานไวขึ้น",
    "home.cap3Title": "Backend & Database Architecture",
    "home.cap3Sub": "APIs & Cloud Data",
    "home.cap3Desc":
      "วางโครงสร้างฐานข้อมูล PostgreSQL, ระบบ Authentication, File Storage และ Caching เพื่อความเสถียร ปลอดภัย และรองรับผู้ใช้งานจริงได้อย่างมั่นใจ",
    "home.cap4Title": "Interactive UI & Motion Craft",
    "home.cap4Sub": "Canvas & Micro-UX",
    "home.cap4Desc":
      "สร้างประสบการณ์หน้าเว็บที่แตกต่างและน่าจดจำด้วยแอนิเมชันที่นุ่มนวล Interactive Canvas และดีไซน์ที่เน้นความสะอาดตา อ่านง่าย ลื่นไหลทุกอุปกรณ์",

    // Home Featured & Workflow & Slideshow & CTA
    "home.featuredHeading": "โปรเจคเด่น",
    "home.viewAll": "ดูทั้งหมด",
    "home.workflowHeading": "ขั้นตอนการทำงาน",
    "home.wf1Title": "Discovery & Scope",
    "home.wf1Desc":
      "พูดคุยเก็บโจทย์ เป้าหมายธุรกิจ และวางโครงสร้างระบบที่ตอบโจทย์ที่สุดก่อนเริ่มลงมือ",
    "home.wf2Title": "Prototype & Design",
    "home.wf2Desc":
      "ออกแบบโครงสร้างหน้าจอและ UX ให้เห็นภาพตรงกัน พร้อมปรับรายละเอียดได้รวดเร็ว",
    "home.wf3Title": "Clean Engineering",
    "home.wf3Desc":
      "พัฒนาด้วยโค้ด Type-safe ที่อ่านง่าย บำรุงรักษาต่อได้ และปรับจูนความเร็วเต็มที่",
    "home.wf4Title": "Deploy & Support",
    "home.wf4Desc":
      "ทดสอบครบทุกเคส ส่งมอบขึ้นระบบจริง พร้อมคู่มือและการดูแลต่อยอดในอนาคต",
    "home.journeyHeading": "ชีวิตนอกหน้าจอ",
    "home.ctaBannerTitle": "มีไอเดียหรือโปรเจคที่อยากเริ่มต้น?",
    "home.ctaBannerDesc":
      "ไม่ว่าจะเป็นเว็บแอปพลิเคชัน ระบบบริหารจัดการ LINE OA Bot หรือการเชื่อมต่อ AI ทักมาพูดคุยรายละเอียดและประเมินแนวทางได้ตลอดครับ",
    "home.ctaEmail": "ส่งอีเมลติดต่อ",
    "home.ctaAllChannels": "ช่องทางทั้งหมด",

    // Project Card & Projects Page
    "project.viewDetail": "ดูรายละเอียด",
    "projects.title": "โปรเจคทั้งหมด",
    "projects.sub":
      "รวมผลงานและระบบที่กำลังพัฒนา วางแผน และส่งมอบแล้ว พร้อมเทคโนโลยีที่ใช้ในแต่ละชิ้นงาน",
    "projects.searchPlaceholder": "ค้นหาโปรเจค หรือ Tech Stack...",
    "projects.clearFilters": "ล้างตัวกรอง",
    "projects.empty": "ยังไม่มีโปรเจค",
    "projects.noMatch": "ไม่พบโปรเจคที่ตรงกับเงื่อนไขการค้นหา",

    // Project Detail
    "detail.start": "เริ่มต้น",
    "detail.end": "สิ้นสุด",
    "detail.status": "สถานะ",
    "detail.aiPromptsEmpty": "บันทึก prompt ที่ใช้สร้างโปรเจคนี้ — ยังไม่มีข้อมูล",
    "detail.back": "← กลับไปหน้าโปรเจคทั้งหมด",

    // About Page
    "about.expHeading": "ประสบการณ์การทำงาน",
    "about.skillsHeading": "ทักษะและเครื่องมือที่ใช้",
    "about.galleryHeading": "บันทึกภาพการเดินทาง",
    "about.galleryHint": "คลิกที่รูปเพื่อดูขนาดเต็ม",
    "about.connectHeading": "สนใจร่วมงานกัน?",
    "about.connectDesc": "พร้อมรับโปรเจคใหม่และโอกาสใหม่ๆ เสมอ",
    "about.viewProjects": "ดูโปรเจค →",

    // Blocks Page
    "blocks.sub":
      "สิ่งที่อยากแชร์ — ความคิด เทคนิค สิ่งที่เรียนรู้ และบันทึกระหว่างทางของการสร้างซอฟต์แวร์",
    "blocks.empty": "ยังไม่มี blocks — กลับมาเร็วๆ นี้",
    "blocks.all": "ทั้งหมด",

    // Slideshow & Gallery Empty
    "slideshow.empty": "ยังไม่มีรูปใน Slideshow — เพิ่มที่ Admin → About → Gallery",
    "gallery.empty": "ยังไม่มีรูปใน Gallery — เพิ่มที่ Admin → About → Gallery",
  },
  en: {
    // Navbar & Footer
    "nav.home": "Home",
    "nav.projects": "Projects",
    "nav.blocks": "Blocks",
    "nav.about": "About",
    "nav.contact": "Contact",
    "nav.login": "Login",
    "footer.tagline": "software engineering · full-stack · ai systems",

    // Project Statuses
    "status.planning": "Planning",
    "status.in-progress": "In Progress",
    "status.completed": "Completed",
    "status.all": "All",

    // ASCII 3D Widget
    "ascii.hint": "drag to rotate · hover to ripple",

    // Home Hero
    "home.badge": "available_for_projects = true",
    "home.headline1": "Designing & Engineering",
    "home.headline2": "Software Built to Ship",
    "home.intro":
      "Promptfolio — a curated showcase of full-stack web applications, AI automation systems, and thoughtful software engineering built for speed, clarity, and real business impact.",
    "home.ctaProjects": "Explore Projects",
    "home.ctaContact": "Start a Project",
    "home.ctaAbout": "About Me →",
    "home.cred1Sub": "Clean Architecture",
    "home.cred2Sub": "UI · API · Cloud DB",
    "home.cred3Sub": "LLM & LINE Bot",

    // Home Stats
    "home.statTotal": "Total Projects",
    "home.statActive": "In Progress",
    "home.statPlanned": "Planned",
    "home.statShipped": "Completed",

    // Home Capabilities
    "home.capHeading": "What I Design & Build",
    "home.capSub":
      "End-to-end delivery spanning fast frontends, resilient backend systems, and practical AI integrations tailored to your goals.",
    "home.cap1Title": "Full-Stack Web Applications",
    "home.cap1Sub": "Web & Admin Systems",
    "home.cap1Desc":
      "Fast, maintainable web applications with clean architecture — from high-converting landing pages and SaaS dashboards to custom admin CMS platforms.",
    "home.cap2Title": "AI Systems & LINE Automation",
    "home.cap2Sub": "LLM & Messaging Bots",
    "home.cap2Desc":
      "Practical AI integrations for real operations: LINE OA bots, automated summarization & Q&A assistants, and custom LLM workflows that eliminate repetitive work.",
    "home.cap3Title": "Backend & Database Architecture",
    "home.cap3Sub": "APIs & Cloud Data",
    "home.cap3Desc":
      "Reliable PostgreSQL schemas, secure authentication, cloud file storage, and multi-layer caching engineered for stability and low latency.",
    "home.cap4Title": "Interactive UI & Motion Craft",
    "home.cap4Sub": "Canvas & Micro-UX",
    "home.cap4Desc":
      "Distinctive interfaces with fluid 60 FPS motion, interactive HTML5 Canvas visuals, and calm editorial typography that feels effortless on every device.",

    // Home Featured & Workflow & Slideshow & CTA
    "home.featuredHeading": "Featured Projects",
    "home.viewAll": "View All",
    "home.workflowHeading": "How We Work",
    "home.wf1Title": "Discovery & Scope",
    "home.wf1Desc":
      "Align on business objectives, technical constraints, and system architecture before writing code.",
    "home.wf2Title": "Prototype & Design",
    "home.wf2Desc":
      "Craft clear interfaces and interactive flows early so every detail matches your vision.",
    "home.wf3Title": "Clean Engineering",
    "home.wf3Desc":
      "Implement with strict TypeScript, modular code, and tuned Core Web Vitals performance.",
    "home.wf4Title": "Deploy & Support",
    "home.wf4Desc":
      "Thorough verification, smooth production deployment, and clear handover for future scaling.",
    "home.journeyHeading": "Life Outside the Screen",
    "home.ctaBannerTitle": "Have a project or idea in mind?",
    "home.ctaBannerDesc":
      "Whether it's a web application, custom admin dashboard, LINE OA bot, or AI integration — let's talk through your scope and timeline.",
    "home.ctaEmail": "Send an Email",
    "home.ctaAllChannels": "All Contact Channels",

    // Project Card & Projects Page
    "project.viewDetail": "View details",
    "projects.title": "All Projects",
    "projects.sub":
      "A living archive of shipped products, active builds, and upcoming ideas with their full tech stacks.",
    "projects.searchPlaceholder": "Search projects or tech stack...",
    "projects.clearFilters": "Clear filters",
    "projects.empty": "No projects yet",
    "projects.noMatch": "No projects match your current filters",

    // Project Detail
    "detail.start": "Started",
    "detail.end": "Completed",
    "detail.status": "Status",
    "detail.aiPromptsEmpty": "Recorded AI prompts for this project — coming soon",
    "detail.back": "← Back to all projects",

    // About Page
    "about.expHeading": "Experience",
    "about.skillsHeading": "Skills & Tooling",
    "about.galleryHeading": "Photo Journal",
    "about.galleryHint": "Click any photo to view full size",
    "about.connectHeading": "Interested in working together?",
    "about.connectDesc": "Always open to exciting projects and new opportunities.",
    "about.viewProjects": "View Projects →",

    // Blocks Page
    "blocks.sub":
      "Short technical notes, lessons learned, and ideas documented along the engineering journey.",
    "blocks.empty": "No blocks yet — check back soon",
    "blocks.all": "All",

    // Slideshow & Gallery Empty
    "slideshow.empty": "No slideshow photos yet — add them in Admin → About → Gallery",
    "gallery.empty": "No gallery photos yet — add them in Admin → About → Gallery",
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.th;
