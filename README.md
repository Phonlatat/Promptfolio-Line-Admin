# Promptfolio

> **Full-Stack Personal Portfolio, Project Tracker & Content Management System**  
> ออกแบบในสไตล์ **Warm Minimal Software Engineer** — เรียบสะอาด โหลดไวระดับ Edge/ISR พร้อมงาน **Interactive 3D ASCII Art (60 FPS Canvas)**, ระบบเปลี่ยนภาษาอัตโนมัติ **ไทย ↔ English**, และ **Admin Panel** จัดการเนื้อหาทั้งหมดได้เองโดยไม่ต้องแก้โค้ด

---

## สารบัญ (Table of Contents)

1. [ภาพรวมโปรเจกต์ (Overview)](#1-ภาพรวมโปรเจกต์-overview)
2. [ฟีเจอร์หลัก (Key Features)](#2-ฟีเจอร์หลัก-key-features)
3. [Tech Stack](#3-tech-stack)
4. [สถาปัตยกรรมระบบ (Architecture & Data Flow)](#4-สถาปัตยกรรมระบบ-architecture--data-flow)
5. [โครงสร้างไฟล์ (Project Structure)](#5-โครงสร้างไฟล์-project-structure)
6. [เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ (Engineering Deep Dive)](#6-เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ-engineering-deep-dive)
7. [โครงสร้างฐานข้อมูล (Database Schema)](#7-โครงสร้างฐานข้อมูล-database-schema)
8. [เส้นทางทั้งหมด (Routes & API Reference)](#8-เส้นทางทั้งหมด-routes--api-reference)
9. [การติดตั้งและรันบนเครื่อง (Local Setup)](#9-การติดตั้งและรันบนเครื่อง-local-setup)
10. [คำสั่งที่ใช้บ่อย & Deployment (Vercel)](#10-คำสั่งที่ใช้บ่อย--deployment-vercel)

---

## 1. ภาพรวมโปรเจกต์ (Overview)

**Promptfolio** พัฒนาขึ้นเพื่อเป็นทั้ง:
- **Client-Ready Portfolio**: หน้าแนะนำตัว บริการที่รับพัฒนา ขั้นตอนการทำงาน และผลงานจริงสำหรับส่งให้ลูกค้าหรือผู้ว่าจ้าง
- **Project & Knowledge Tracker**: เก็บสถานะโปรเจกต์ (`planning`, `in-progress`, `completed`), Tech Stack, ลิงก์ Demo/GitHub และบันทึกความรู้ (Blocks)
- **Self-Hosted CMS (Admin Panel)**: จัดการโปรเจกต์, โน้ต, ประวัติส่วนตัว, ทักษะ, ประสบการณ์ และอัปโหลดรูปภาพเข้า Supabase Storage ได้ทันทีผ่านหน้า `/admin`

---

## 2. ฟีเจอร์หลัก (Key Features)

### ฝั่งหน้าเว็บสาธารณะ (Public Showcase)
- **Interactive 3D ASCII Art Engine**: โมเดล 3 มิติที่สร้างจากตัวอักษร ASCII วิ่งไหลต่อเนื่องบน HTML5 Canvas ระดับ 60 FPS โต้ตอบกับเมาส์ได้ (วางเมาส์สร้างคลื่น, ลากหมุนพร้อมแรงเฉื่อย, คลิกปล่อย ripple) และ morph เปลี่ยนรูปทรง 3 มิติได้ 4 แบบ (`Torus Knot`, `Globe`, `Tesseract 4D`, `Code Helix`)
- **Auto Language Switcher (TH ↔ EN)**: ตรวจจับภาษาอัตโนมัติจากเบราว์เซอร์ของผู้เข้าชม (`navigator.languages`) ในการเข้าครั้งแรก พร้อมปุ่มสลับ `TH | EN` บน Navbar ที่บันทึกค่าไว้ใน `localStorage` และปรับรูปแบบวันที่อัตโนมัติ
- **Projects Search & Multi-Filter**: ค้นหาโปรเจกต์ กรองตามสถานะ และกรองตาม Tech Stack แบบ real-time พร้อมแอนิเมชัน layout transition
- **Cinematic Photo Slideshow & Lightbox Gallery**: สไลด์โชว์ 3D Coverflow บนหน้าแรก (lazy-load ด้านล่างหน้าจอ) และแกลเลอรีบนหน้า About ที่คลิกขยายดูเต็มจอและกดปุ่มลูกศร/`ESC` ได้
- **SEO & Social Sharing Ready**: สร้าง `opengraph-image.tsx` สำหรับการ์ดพรีวิวสวยๆ เวลาส่งลิงก์ทาง LINE / LinkedIn / X พร้อม `sitemap.xml`, `robots.txt` และ `generateMetadata` รายโปรเจกต์

### ฝั่งหลังบ้าน (Admin Panel `/admin`)
- **Authentication & Security**: เข้าสู่ระบบด้วย `bcryptjs` + JWT (`jose`) เก็บใน `httpOnly` cookie ป้องกันสองชั้นทั้งใน `src/proxy.ts` (Next.js 16 Proxy) และ `requireAdmin()` ในทุก mutation Server Action
- **First-Time Setup (`/PKSign`)**: หน้าสร้างบัญชี Admin ครั้งแรกที่จะปิดตัวเองอัตโนมัติทันทีหลังสร้างบัญชีสำเร็จ
- **Full CRUD + Instant Cache Invalidation**:
  - `/admin/projects` — จัดการโปรเจกต์, สถานะ, Featured และลิงก์
  - `/admin/blocks` — จัดการบันทึกความคิดพร้อม Live Preview
  - `/admin/about` — แก้ไข Profile, Skills, Experience และอัปโหลดรูปเข้า **Supabase Storage** (รองรับการอ่าน EXIF GPS เพื่อช่วยตั้ง caption และลบไฟล์จาก Storage อัตโนมัติเมื่อลบรูป)

---

## 3. Tech Stack

| Layer | Technology | Version | บทบาทหน้าที่ |
|---|---|---|---|
| **Framework** | Next.js (App Router + Turbopack) | `16.2.4` | SSR/ISR, Server Actions, Proxy, Image & OG Generation |
| **UI Runtime** | React / React DOM | `19.2.4` | Server Components + Client interactivity |
| **Language** | TypeScript | `5.x` | Strict type safety ตลอดโปรเจกต์ |
| **Styling** | Tailwind CSS | `4.x` | Warm minimal beige design system |
| **Animation** | Framer Motion (`LazyMotion`) | `12.38.0` | Async-loaded GPU-composited motion & layout transitions |
| **3D Visuals** | Custom HTML5 2D Canvas Engine | Native | 4,800-point Z-buffered 3D ASCII projection at 60 FPS |
| **ORM** | Prisma + `@prisma/adapter-pg` | `7.8.0` | Type-safe PostgreSQL client & schema management |
| **Database** | PostgreSQL (Supabase) | — | Managed relational database + connection pooling (`pg`) |
| **Storage** | Supabase Storage | — | Public bucket (`gallery`) สำหรับเก็บรูปภาพ |
| **Auth** | `jose` (JWT) + `bcryptjs` | `6.2` / `3.0` | Stateless signed JWT cookies + hashed passwords |
| **Media Tools** | `exifr` + `sharp` | `7.1` | อ่าน EXIF metadata รูปภาพ + optimize JPEG/WebP/AVIF |

---

## 4. สถาปัตยกรรมระบบ (Architecture & Data Flow)

```text
                    ┌──────────────────────────────────────────┐
                    │         Client Browser (TH / EN)         │
                    │  • LanguageProvider (Auto-detect TH/EN)  │
                    │  • LazyMotion (async domMax chunk)       │
                    │  • AsciiHologram3D (60 FPS Canvas)       │
                    └──────────────┬───────────────┬───────────┘
                                   │               │
                 Public Pages      │               │  Admin & Auth
               (Static / ISR 5m)   │               │  (Dynamic / Protected)
                                   ▼               ▼
                    ┌──────────────────┐   ┌───────────────────────────┐
                    │  Vercel Edge CDN │   │  Next.js 16 Proxy         │
                    │  /, /projects,   │   │  src/proxy.ts             │
                    │  /about, /blocks │   │  verifySession(JWT)       │
                    └────────┬─────────┘   └─────────────┬─────────────┘
                             │                           │
                             ▼                           ▼
                    ┌──────────────────┐   ┌───────────────────────────┐
                    │  src/lib/queries │   │  Admin Server Actions     │
                    │  unstable_cache  │◄──┤  requireAdmin() guard     │
                    │  + DB Fallback   │   │  updateTag + revalidate   │
                    └────────┬─────────┘   └─────────────┬─────────────┘
                             │                           │
                             └─────────────┬─────────────┘
                                           ▼
                    ┌──────────────────────────────────────────┐
                    │  Prisma 7 + @prisma/adapter-pg (pg.Pool) │
                    │      PostgreSQL & Storage (Supabase)     │
                    └──────────────────────────────────────────┘
```

---

## 5. โครงสร้างไฟล์ (Project Structure)

```text
Promptfolio-Line-Admin/
├── prisma/
│   ├── schema.prisma                # 7 Models + @@index สำหรับ query ที่ใช้บ่อย
│   └── seed.ts                      # ข้อมูลเริ่มต้นสำหรับ dev/testing
├── public/
│   └── me/                          # รูปภาพ local ที่บีบอัดด้วย sharp แล้ว
├── scripts/
│   └── create-admin.ts              # CLI script สร้าง/รีเซ็ตบัญชี Admin
├── docs/                            # เอกสารเสริมเดิม (auth.md, docHere.md)
├── next.config.ts                   # AVIF/WebP, optimizePackageImports, bodySizeLimit
├── prisma.config.ts                 # Prisma 7 datasource & seed config
└── src/
    ├── proxy.ts                     # Next.js 16 Proxy (แทน middleware) ป้องกัน /admin/*
    ├── lib/
    │   ├── db.ts                    # Prisma 7 singleton + tuned pg.Pool (max: 5)
    │   ├── queries.ts               # Cached public queries + graceful fallback
    │   ├── auth.ts                  # verifyAdminLogin() + requireAdmin() guard
    │   ├── session.ts               # JWT signSession() / verifySession() ด้วย jose
    │   ├── i18n.ts                  # พจนานุกรมภาษา TH / EN แบบ Type-safe
    │   ├── projects.ts              # ProjectStatus type & status badge config
    │   ├── profile-defaults.ts      # ค่า fallback ของ Profile
    │   └── admin-styles.ts          # Shared Tailwind classes สำหรับ Admin UI
    ├── components/
    │   ├── AsciiHologram3D.tsx      # 3D ASCII Canvas Engine (4 morphable shapes)
    │   ├── LanguageProvider.tsx     # Auto-detect & persist TH/EN context
    │   ├── T.tsx                    # <T k="..." /> & <LocalizedDate /> สำหรับ RSC
    │   ├── MotionProvider.tsx       # Async <LazyMotion> + <MotionConfig>
    │   ├── motion-features.ts       # Lazy-loaded domMax features chunk
    │   ├── DynamicPhotoSlideshow.tsx# next/dynamic wrapper สำหรับสไลด์โชว์ด้านล่าง
    │   ├── Navbar.tsx               # Navigation bar + TH|EN toggle + /api/auth/me
    │   ├── Footer.tsx               # Footer (ซ่อนอัตโนมัติใน /admin)
    │   ├── ScrollProgress.tsx       # แถบ reading progress ด้านบน
    │   ├── SpotlightCard.tsx        # การ์ดแสงตามเมาส์แบบ 0 React re-renders (CSS vars)
    │   ├── KineticRole.tsx          # แอนิเมชันสลับบทบาทความเชี่ยวชาญ
    │   ├── ProjectCard.tsx          # การ์ดโปรเจกต์รองรับ TH/EN
    │   ├── ProjectsShowcase.tsx     # Search + Status/Tag Filter + Animated Grid
    │   ├── BlocksBrowser.tsx        # Tag Filter + Notes Grid
    │   ├── PhotoSlideshow.tsx       # 3D Coverflow Carousel
    │   ├── PhotoGallery.tsx         # Masonry Grid + Full-Screen Lightbox Modal
    │   ├── FadeUp.tsx / StaggerGrid.tsx / CountUp.tsx
    │   └── AdminNavbar.tsx          # แถบนำทางเฉพาะฝั่ง Admin
    └── app/
        ├── layout.tsx               # Static-friendly RootLayout + Metadata + Providers
        ├── globals.css              # Warm beige tokens, dot-grid, GPU marquee
        ├── page.tsx                 # หน้าแรก (ISR 5m)
        ├── opengraph-image.tsx      # Dynamic 1200x630 OpenGraph Card
        ├── apple-icon.tsx / icon.svg
        ├── sitemap.ts / robots.ts   # Dynamic SEO sitemap & crawler rules
        ├── projects/
        │   ├── page.tsx             # รวมโปรเจกต์ทั้งหมด (ISR 5m)
        │   └── [id]/page.tsx        # รายละเอียดโปรเจกต์ + generateMetadata (ISR 5m)
        ├── about/page.tsx           # ประวัติ ประสบการณ์ ทักษะ แกลเลอรี (ISR 5m)
        ├── blocks/page.tsx          # บันทึกและโน้ต (ISR 5m)
        ├── login/                   # หน้าเข้าสู่ระบบ Admin
        ├── PKSign/                  # ตั้งค่า Admin ครั้งแรก (force-dynamic)
        ├── api/auth/
        │   ├── login/route.ts       # POST: ตรวจรหัสผ่านและตั้ง httpOnly JWT cookie
        │   ├── logout/route.ts      # POST: ลบ session cookie
        │   └── me/route.ts          # GET: คืนสถานะ user ให้ Navbar โดยไม่ทำให้ layout เป็น dynamic
        └── admin/                   # Admin Dashboard (force-dynamic, light stone theme)
            ├── layout.tsx
            ├── page.tsx + overview-client.tsx
            ├── projects/ (page.tsx, projects-client.tsx, actions.ts)
            ├── blocks/   (page.tsx, blocks-client.tsx, actions.ts)
            └── about/    (page.tsx, about-client.tsx, actions.ts)
```

---

## 6. เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ (Engineering Deep Dive)

### 6.1 ปลดล็อก Static/ISR บน Vercel Edge ได้อย่างไร?
- **ปัญหาเดิม**: การเรียก `await cookies()` ใน `RootLayout` เพื่อเช็กปุ่ม Login ทำให้ทุกหน้า Public ถูก Next.js บังคับเป็น Dynamic (`ƒ`) และต้องรัน Serverless Function ทุกครั้ง
- **วิธีแก้**: ย้ายการเช็กสถานะ user ใน Navbar ไปเรียก `/api/auth/me` ฝั่ง client แบบเบาๆ ทำให้ `RootLayout` ไม่แตะ `cookies()` ส่งผลให้ `/`, `/projects`, `/about`, `/blocks` ถูก build เป็น **Static/ISR (`revalidate = 300`)** เสิร์ฟ HTML จาก CDN Edge ได้ทันที ส่วน `/admin/*` และ `/PKSign` ระบุ `export const dynamic = "force-dynamic"` ไว้อย่างชัดเจน

### 6.2 Multi-Layer Caching + Read-Your-Own-Writes
- ฝั่ง Public ใช้ `unstable_cache` ใน `src/lib/queries.ts` ผูกกับ tags (`projects`, `blocks`, `about`, `photos`)
- ฝั่ง Admin เมื่อมีการ Create / Update / Delete ใน Server Actions จะเรียกทั้ง `updateTag(...)` (Next.js 16 API สำหรับ invalidate ทันที) และ `revalidatePath(...)` ทำให้หลังแก้ข้อมูลใน Admin หน้าเว็บจะเห็นข้อมูลใหม่ทันทีโดยไม่ต้องรอครบ 5 นาที
- มี **Graceful DB Fallback** นอกชั้น cache: ถ้ารันเครื่องใหม่โดยยังไม่ได้ตั้ง `.env.local` หรือฐานข้อมูลล่มชั่วคราว หน้า Public จะแสดงข้อมูล fallback แทนการ crash และไม่เก็บ error ไว้ใน cache

### 6.3 60 FPS Interactive 3D ASCII Canvas Engine (`AsciiHologram3D.tsx`)
- แทนที่จะ render ตัวอักษรเป็น `<span>` นับพันใน DOM ซึ่งกิน CPU สูง โปรเจกต์นี้ใช้ `<canvas>` 2D + **TypedArray Z-buffer** (`Float32Array`, `Uint8Array`) ที่จองหน่วยความจำครั้งเดียวตอน resize
- ทั้ง 4 รูปทรง (`Torus Knot`, `Globe`, `Tesseract 4D`, `Code Helix`) ใช้จำนวนจุดเท่ากันเป๊ะ (`4,800` จุด) จึงสามารถ **linear-interpolate (morph)** จุดต่อจุดได้ลื่นไหลเมื่อเปลี่ยนโหมด และโหมด Tesseract อัปเดตจุด 4D แบบ **in-place** (0 allocations/frame)
- แบ่งตัวอักษรตามระดับแสงเงา 5 ระดับ (`BAND_CHARS`) แล้วเลื่อนตาม surface phase ทำให้ตัวอักษรวิ่งต่อเนื่องโดยไม่เสียมิติ 3D
- หยุด animation loop อัตโนมัติด้วย `IntersectionObserver` (เมื่อเลื่อนพ้นจอ) และ `document.visibilitychange` (เมื่อสลับแท็บ)

### 6.4 Defense-in-Depth Authentication
- **ชั้นที่ 1 (`src/proxy.ts`)**: ตรวจ JWT cookie ก่อนเข้าทุกเส้นทาง `/admin/:path*` ถ้าไม่ผ่านจะ redirect ไป `/login`
- **ชั้นที่ 2 (`requireAdmin()` ใน `src/lib/auth.ts`)**: ตรวจ JWT ซ้ำที่ต้นทุก mutating Server Action (`create*`, `update*`, `delete*`, `saveProfile`, `uploadPhotoFile`) ป้องกันการเรียก Server Action โดยตรงโดยไม่มี session

### 6.5 Zero-Hydration-Mismatch Auto i18n (`TH` ↔ `EN`)
- Server render ค่าตั้งต้นเป็น `th` เพื่อ SEO และให้หน้าเป็น Static/ISR ได้เต็มที่
- ฝั่ง Client (`LanguageProvider`) ตรวจสอบ `localStorage` ก่อน หากยังไม่เคยเลือกจะอ่าน `navigator.languages` อัตโนมัติ และ sync `document.documentElement.lang`
- ใช้ `<T k="..." />` และ `<LocalizedDate />` เป็น client leaf เล็กๆ ทำให้ Server Components ยังคง fetch ข้อมูลบนฝั่งเซิร์ฟเวอร์ได้เต็มประสิทธิภาพ

### 6.6 Bundle & Asset Optimization
- ใช้ `<LazyMotion features={loadFeatures}>` โหลด `domMax` แบบ async หลัง first paint + ตั้ง `optimizePackageImports: ["framer-motion"]`
- แยกโหลด `PhotoSlideshow` ด้านล่างหน้าแรกด้วย `next/dynamic`
- `SpotlightCard` อัปเดตตำแหน่งแสงตามเมาส์ด้วย CSS custom properties (`--mx`, `--my`) ทำให้มี **0 React re-renders** ขณะขยับเมาส์
- บีบอัดรูปต้นฉบับใน `public/me/` ด้วย `sharp` (ลดขนาดรวมจาก 6.21 MB เหลือ 2.22 MB) และเปิด `AVIF/WebP` ใน `next.config.ts`

---

## 7. โครงสร้างฐานข้อมูล (Database Schema)

กำหนดไว้ใน [`prisma/schema.prisma`](prisma/schema.prisma) (7 Models):

| Model | หน้าที่ | Indexes |
|---|---|---|
| `Project` | โปรเจกต์ (title, description, longDescription, tags, status, featured, links) | `createdAt DESC`, `status`, `featured` |
| `Block` | โน้ตและบทความสั้น (tag, date, title, body) | `createdAt DESC` |
| `Profile` | ข้อมูลส่วนตัวแบบ singleton (`id = "singleton"`) | PK |
| `SkillGroup` | หมวดหมู่ทักษะและรายการทักษะ (`items: String[]`) | PK |
| `Experience` | ประวัติการทำงานเรียงตาม `order` | `order` |
| `Photo` | รูปภาพ Gallery & Slideshow (`inSlideshow`, `order`) | `(inSlideshow, order)`, `order` |
| `AdminUser` | บัญชีผู้ดูแลระบบ (`username` unique, `passwordHash` bcrypt) | `username` |

---

## 8. เส้นทางทั้งหมด (Routes & API Reference)

| Route | Type | คำอธิบาย |
|---|---|---|
| `/` | Static / ISR (5m) | หน้าแรก (Hero + 3D ASCII, Tech Marquee, Stats, Capabilities, Featured, Workflow, Slideshow, CTA) |
| `/projects` | Static / ISR (5m) | รวมโปรเจกต์ทั้งหมด พร้อมค้นหา + กรองสถานะ + กรอง Tech Stack |
| `/projects/[id]` | ISR (5m) | หน้ารายละเอียดโปรเจกต์ + dynamic OpenGraph metadata |
| `/about` | Static / ISR (5m) | ประวัติ, Timeline ประสบการณ์, Skills, Lightbox Gallery, ช่องทางติดต่อ |
| `/blocks` | Static / ISR (5m) | โน้ตและบันทึกความรู้ พร้อมตัวกรอง Tag |
| `/login` | Static | หน้าเข้าสู่ระบบผู้ดูแล |
| `/PKSign` | Dynamic | ตั้งค่าบัญชี Admin ครั้งแรก (redirect ไป `/login` ทันทีเมื่อมี Admin แล้ว) |
| `/admin`, `/admin/*` | Dynamic (Protected) | Dashboard จัดการ Projects, Blocks, About/Photos |
| `/api/auth/login` | API (`POST`) | ตรวจสอบ username/password และออก `httpOnly` JWT cookie |
| `/api/auth/logout` | API (`POST`) | ลบ session cookie |
| `/api/auth/me` | API (`GET`) | ตรวจสอบสถานะ login ปัจจุบันสำหรับ Navbar |
| `/opengraph-image`, `/sitemap.xml`, `/robots.txt` | Static SEO | การ์ดพรีวิวโซเชียลและไฟล์สำหรับ Search Engine |

---

## 9. การติดตั้งและรันบนเครื่อง (Local Setup)

### 1. ติดตั้ง Dependencies
```bash
git clone https://github.com/Phonlatat/Promptfolio-Line-Admin.git
cd Promptfolio-Line-Admin
npm install
```

### 2. สร้างไฟล์ `.env.local` ที่ Root ของโปรเจกต์
```env
# PostgreSQL (Supabase)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# Supabase Storage (สำหรับอัปโหลด/ลบรูปใน bucket ชื่อ "gallery")
SUPABASE_URL="https://[ref].supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Authentication (จำเป็นมากสำหรับ Production!)
JWT_SECRET="replace-with-a-long-random-32+-char-secret"
ADMIN_NAME="H2o"

# Optional: URL ของเว็บจริงสำหรับ OpenGraph & Sitemap
NEXT_PUBLIC_SITE_URL="https://your-domain.vercel.app"
```
> **หมายเหตุ**: หากต้องการแค่ลองดูหน้า Public + เล่น 3D ASCII Art โดยยังไม่ต่อ Database สามารถรัน `npm run dev` ได้ทันที ระบบจะแสดงข้อมูล fallback อัตโนมัติโดยไม่พัง

### 3. ซิงก์ Schema และสร้างบัญชี Admin
```bash
# สร้างตารางและ Indexes บน PostgreSQL
npx prisma db push

# (ไม่บังคับ) ใส่ข้อมูลตัวอย่างเริ่มต้น — ระวัง: จะล้างข้อมูลเก่าในตารางเนื้อหาทั้งหมดยกเว้น AdminUser
npx tsx prisma/seed.ts

# สร้างบัญชี Admin (หรือเข้าหน้า /PKSign ผ่านเบราว์เซอร์เมื่อยังไม่มี Admin)
npm run create-admin
```

### 4. รัน Development Server
```bash
npm run dev
```
เปิดเบราว์เซอร์ไปที่ [http://localhost:3000](http://localhost:3000)

---

## 10. คำสั่งที่ใช้บ่อย & Deployment (Vercel)

```bash
npm run dev            # รัน dev server (Turbopack)
npm run build          # prisma generate + next build สำหรับ production
npm run start          # รัน production server หลัง build
npm run lint           # ตรวจสอบโค้ดด้วย ESLint
npx tsc --noEmit       # ตรวจสอบ TypeScript ทั้งโปรเจกต์
npm run create-admin   # สร้างหรืออัปเดตบัญชี Admin
npx prisma db push     # อัปเดต schema & indexes ขึ้นฐานข้อมูล
npx prisma studio      # เปิด GUI จัดการข้อมูลใน DB
```

### Checklist ก่อน Deploy ขึ้น Vercel
1. ตั้ง Environment Variables ให้ครบใน Vercel Project Settings: `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `ADMIN_NAME`, และ `NEXT_PUBLIC_SITE_URL`
2. ตรวจสอบว่ามี public storage bucket ชื่อ `gallery` ใน Supabase Storage
3. รัน `npx prisma db push` กับฐานข้อมูล production เพื่อให้ `@@index` ล่าสุดถูกสร้างเรียบร้อย
4. หากเพิ่มโดเมนรูปภาพใหม่นอกเหนือจาก Supabase ให้เพิ่มใน `images.remotePatterns` ใน [`next.config.ts`](next.config.ts)

---

*Built with care by Phonlatat (H2o) — Next.js 16 · React 19 · Prisma 7 · Tailwind CSS v4*
