import { unstable_cache } from "next/cache";
import type { Block, Experience, Photo, Profile, Project, SkillGroup } from "@prisma/client";
import { db } from "@/lib/db";
import { PROFILE_DEFAULTS } from "@/lib/profile-defaults";

export const CACHE_TAGS = {
  projects: "projects",
  blocks: "blocks",
  about: "about",
  photos: "photos",
} as const;

const hasDatabaseUrl = () => Boolean(process.env.DATABASE_URL?.trim());

// Clean local fallbacks used ONLY when DATABASE_URL is missing or DB is unreachable
const FALLBACK_NOW = new Date("2026-05-01T00:00:00.000Z");

const FALLBACK_PROJECTS: Project[] = [
  {
    id: "fallback-promptfolio",
    title: "Promptfolio",
    description:
      "Portfolio & project tracker ที่ช่วยบันทึกทุกโปรเจคและ prompt ที่ใช้สร้าง พร้อมระบบ Admin Panel เต็มรูปแบบ",
    longDescription:
      "Full-stack portfolio และระบบจัดการโปรเจคด้วย Next.js 16, Prisma 7, PostgreSQL และ Supabase Storage รองรับการอัปโหลดรูปภาพ อ่าน EXIF และจัดการเนื้อหาได้แบบ real-time",
    tags: ["Next.js", "TypeScript", "Tailwind CSS", "Prisma", "Supabase"],
    status: "in-progress",
    startDate: "2026-04-01",
    endDate: null,
    featured: true,
    githubUrl: "https://github.com/Phonlatat",
    liveUrl: null,
    demoUrl: null,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-line-admin",
    title: "Line Admin Bot",
    description:
      "Admin panel สำหรับจัดการ LINE OA Bot ส่งข้อความหาผู้ใช้ และเชื่อมต่อระบบ AI อัตโนมัติ",
    longDescription:
      "ระบบจัดการ LINE Messaging API สำหรับธุรกิจ พร้อม dashboard ติดตามสถานะและตอบกลับอัตโนมัติด้วย AI",
    tags: ["Next.js", "Line API", "TypeScript", "Claude API"],
    status: "planning",
    startDate: "2026-05-01",
    endDate: null,
    featured: true,
    githubUrl: "https://github.com/Phonlatat",
    liveUrl: null,
    demoUrl: null,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
];

const FALLBACK_BLOCKS: Block[] = [
  {
    id: "fallback-block-1",
    tag: "Note",
    date: "May 2026",
    title: "เริ่มต้นใช้ Prisma 7",
    body: "Prisma 7 มี breaking change สำคัญ — ต้องย้าย database URL ออกจาก schema.prisma ไปไว้ใน prisma.config.ts แทน และใช้ adapter pattern สำหรับ PostgreSQL",
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
];

const FALLBACK_SKILLS: SkillGroup[] = [
  {
    id: "fallback-skill-1",
    category: "Frontend",
    items: ["HTML / CSS", "JavaScript", "TypeScript", "React", "Next.js", "Tailwind CSS"],
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-skill-2",
    category: "Backend",
    items: ["Node.js", "Python", "FastAPI", "PostgreSQL", "REST API"],
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-skill-3",
    category: "AI & Tools",
    items: ["Claude API", "Line API", "Git", "Docker", "Figma"],
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
];

const FALLBACK_EXPERIENCE: Experience[] = [
  {
    id: "fallback-exp-1",
    year: "2024",
    role: "Software Developer Intern",
    company: "Intelligent Automation Engineering Center (Lanna)",
    desc: "พัฒนาระบบ automation ด้วย software tools สำหรับกระบวนการในโรงงานอุตสาหกรรม",
    order: 0,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-exp-2",
    year: "2025",
    role: "Freelance Front-End Developer",
    company: "Independent",
    desc: "ออกแบบและพัฒนาเว็บแอปพลิเคชันสำหรับลูกค้า ด้วย React, Next.js และ Tailwind CSS",
    order: 1,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-exp-3",
    year: "2026",
    role: "Coach Engineer Programming Technical",
    company: "iDekTep · Kasetsart University",
    desc: "สอนและ coach ด้านวิศวกรรมและการเขียนโปรแกรมให้กับเยาวชนอายุ 7–15 ปี ผ่านกระบวนการ project-based learning",
    order: 2,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
];

const FALLBACK_PHOTOS: Photo[] = [
  {
    id: "fallback-photo-1",
    src: "/me/aquarium.jpg",
    alt: "Phonlatat at an aquarium tunnel",
    caption: "Osaka · Japan",
    inSlideshow: true,
    order: 0,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-photo-2",
    src: "/me/beach.jpg",
    alt: "Photographing the ocean",
    caption: "Kamakura · Japan",
    inSlideshow: true,
    order: 1,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-photo-3",
    src: "/me/vending.jpg",
    alt: "Vending machines in the snow",
    caption: "Hokkaido · Japan",
    inSlideshow: true,
    order: 2,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-photo-4",
    src: "/me/snow.jpg",
    alt: "Snowstorm in Hokkaido",
    caption: "Hokkaido · Japan",
    inSlideshow: true,
    order: 3,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-photo-5",
    src: "/me/night.jpg",
    alt: "Nighttime in Hokkaido",
    caption: "Hokkaido · Japan",
    inSlideshow: true,
    order: 4,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
  {
    id: "fallback-photo-6",
    src: "/me/store.jpg",
    alt: "At a Japanese electronics store",
    caption: "Tokyo · Japan",
    inSlideshow: true,
    order: 5,
    createdAt: FALLBACK_NOW,
    updatedAt: FALLBACK_NOW,
  },
];

const _getCachedProjects = unstable_cache(
  async () => {
    return db.project.findMany({ orderBy: { createdAt: "desc" } });
  },
  ["public-projects"],
  { tags: [CACHE_TAGS.projects], revalidate: 300 }
);

const _getCachedProjectById = unstable_cache(
  async (id: string) => {
    return db.project.findUnique({ where: { id } });
  },
  ["public-project-by-id"],
  { tags: [CACHE_TAGS.projects], revalidate: 300 }
);

const _getCachedBlocks = unstable_cache(
  async () => {
    return db.block.findMany({ orderBy: { createdAt: "desc" } });
  },
  ["public-blocks"],
  { tags: [CACHE_TAGS.blocks], revalidate: 300 }
);

const _getCachedSlideshowPhotos = unstable_cache(
  async () => {
    return db.photo.findMany({
      where: { inSlideshow: true },
      orderBy: { order: "asc" },
    });
  },
  ["public-slideshow-photos"],
  { tags: [CACHE_TAGS.photos, CACHE_TAGS.about], revalidate: 300 }
);

const _getCachedAboutBundle = unstable_cache(
  async () => {
    const [profileRow, skills, experience, photos] = await Promise.all([
      db.profile.findUnique({ where: { id: "singleton" } }),
      db.skillGroup.findMany({ orderBy: { createdAt: "asc" } }),
      db.experience.findMany({ orderBy: { order: "asc" } }),
      db.photo.findMany({ orderBy: { order: "asc" } }),
    ]);

    return {
      profile: profileRow ?? PROFILE_DEFAULTS,
      skills,
      experience,
      photos,
    };
  },
  ["public-about-bundle"],
  { tags: [CACHE_TAGS.about, CACHE_TAGS.photos], revalidate: 300 }
);

export async function getCachedProjects(): Promise<Project[]> {
  if (!hasDatabaseUrl()) return FALLBACK_PROJECTS;
  try {
    return await _getCachedProjects();
  } catch (err) {
    console.warn("[queries] Falling back for getCachedProjects:", err);
    return FALLBACK_PROJECTS;
  }
}

export async function getCachedProjectById(id: string): Promise<Project | null> {
  if (!hasDatabaseUrl()) {
    return FALLBACK_PROJECTS.find((p) => p.id === id) ?? null;
  }
  try {
    return await _getCachedProjectById(id);
  } catch (err) {
    console.warn("[queries] Falling back for getCachedProjectById:", err);
    return FALLBACK_PROJECTS.find((p) => p.id === id) ?? null;
  }
}

export async function getCachedBlocks(): Promise<Block[]> {
  if (!hasDatabaseUrl()) return FALLBACK_BLOCKS;
  try {
    return await _getCachedBlocks();
  } catch (err) {
    console.warn("[queries] Falling back for getCachedBlocks:", err);
    return FALLBACK_BLOCKS;
  }
}

export async function getCachedSlideshowPhotos(): Promise<Photo[]> {
  if (!hasDatabaseUrl()) return FALLBACK_PHOTOS;
  try {
    return await _getCachedSlideshowPhotos();
  } catch (err) {
    console.warn("[queries] Falling back for getCachedSlideshowPhotos:", err);
    return FALLBACK_PHOTOS;
  }
}

export async function getCachedAboutBundle(): Promise<{
  profile: Omit<Profile, "id" | "createdAt" | "updatedAt"> &
    Partial<Pick<Profile, "id" | "createdAt" | "updatedAt">>;
  skills: SkillGroup[];
  experience: Experience[];
  photos: Photo[];
}> {
  if (!hasDatabaseUrl()) {
    return {
      profile: PROFILE_DEFAULTS,
      skills: FALLBACK_SKILLS,
      experience: FALLBACK_EXPERIENCE,
      photos: FALLBACK_PHOTOS,
    };
  }
  try {
    return await _getCachedAboutBundle();
  } catch (err) {
    console.warn("[queries] Falling back for getCachedAboutBundle:", err);
    return {
      profile: PROFILE_DEFAULTS,
      skills: FALLBACK_SKILLS,
      experience: FALLBACK_EXPERIENCE,
      photos: FALLBACK_PHOTOS,
    };
  }
}
