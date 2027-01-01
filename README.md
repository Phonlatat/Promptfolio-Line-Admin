# Promptfolio

> **Full-Stack Personal Portfolio, Project Tracker, Self-Hosted CMS & LINE AI Remote Admin**  
> ออกแบบในสไตล์ **Warm Minimal Software Engineer** — เรียบสะอาด โหลดไวระดับ Edge/ISR พร้อมงาน **Interactive 3D ASCII Art (60 FPS Canvas)**, ระบบเปลี่ยนภาษาอัตโนมัติ **ไทย ↔ English**, **Admin Panel** จัดการเนื้อหาได้เอง และ **LINE Remote Admin Bot** ที่ให้เจ้าของเว็บสั่งเพิ่มโปรเจกต์ เขียนโน้ต และอัปโหลดรูปขึ้นเว็บจริงได้ทันทีผ่านแชต LINE ด้วย **Gemini AI + Flex Message Confirmation**

---

## สารบัญ (Table of Contents)

1. [ภาพรวมโปรเจกต์ (Overview)](#1-ภาพรวมโปรเจกต์-overview)
2. [ฟีเจอร์หลัก (Key Features)](#2-ฟีเจอร์หลัก-key-features)
3. [Tech Stack](#3-tech-stack)
4. [สถาปัตยกรรมระบบ (Architecture & Data Flow)](#4-สถาปัตยกรรมระบบ-architecture--data-flow)
5. [โครงสร้างไฟล์ (Project Structure)](#5-โครงสร้างไฟล์-project-structure)
6. [ระบบ LINE Remote Admin (AI-Powered Bot)](#6-ระบบ-line-remote-admin-ai-powered-bot)
7. [เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ (Engineering Deep Dive)](#7-เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ-engineering-deep-dive)
8. [โครงสร้างฐานข้อมูล (Database Schema)](#8-โครงสร้างฐานข้อมูล-database-schema)
9. [เส้นทางทั้งหมด (Routes & API Reference)](#9-เส้นทางทั้งหมด-routes--api-reference)
10. [การติดตั้งและรันบนเครื่อง (Local Setup)](#10-การติดตั้งและรันบนเครื่อง-local-setup)
11. [คำสั่งที่ใช้บ่อย & Deployment (Vercel)](#11-คำสั่งที่ใช้บ่อย--deployment-vercel)

---

## 1. ภาพรวมโปรเจกต์ (Overview)

**Promptfolio** พัฒนาขึ้นเพื่อเป็นระบบครบวงจรทั้ง 4 บทบาท:
- **Client-Ready Portfolio**: หน้าแนะนำตัว บริการที่รับพัฒนา ขั้นตอนการทำงาน และผลงานจริงสำหรับส่งให้ลูกค้าหรือผู้ว่าจ้าง
- **Project & Knowledge Tracker**: เก็บสถานะโปรเจกต์ (`planning`, `in-progress`, `completed`), Tech Stack, ลิงก์ Demo/GitHub และบันทึกความรู้ (Blocks)
- **Self-Hosted CMS (Web Admin Panel)**: จัดการโปรเจกต์, โน้ต, ประวัติส่วนตัว, ทักษะ, ประสบการณ์ และอัปโหลดรูปภาพเข้า Supabase Storage ได้ทันทีผ่านหน้า `/admin`
- **LINE Remote Admin Bot (AI-Powered)**: อัปเดตเว็บไซต์จากมือถือได้ทุกที่ผ่านห้องแชต LINE Official Account — พิมพ์ภาษาคนไทย/อังกฤษหรือส่งรูปภาพเข้ามา ระบบจะใช้ **Gemini AI** แปลงเป็น Draft ให้ตรวจสอบผ่าน **LINE Flex Message Card**, พิมพ์แก้ไขซ้ำในแชตได้ และกดปุ่มยืนยันเพื่อบันทึกลงฐานข้อมูลพร้อมสั่งอัปเดตแคชหน้าเว็บจริงทันที

---

## 2. ฟีเจอร์หลัก (Key Features)

### ฝั่งหน้าเว็บสาธารณะ (Public Showcase)
- **Interactive 3D ASCII Art Engine**: โมเดล 3 มิติที่สร้างจากตัวอักษร ASCII วิ่งไหลต่อเนื่องบน HTML5 Canvas ระดับ 60 FPS โต้ตอบกับเมาส์ได้ (วางเมาส์สร้างคลื่น, ลากหมุนพร้อมแรงเฉื่อย, คลิกปล่อย ripple) และ morph เปลี่ยนรูปทรง 3 มิติได้ 4 แบบ (`Torus Knot`, `Globe`, `Tesseract 4D`, `Code Helix`)
- **Auto Language Switcher (TH ↔ EN)**: ตรวจจับภาษาอัตโนมัติจากเบราว์เซอร์ของผู้เข้าชม (`navigator.languages`) ในการเข้าครั้งแรก พร้อมปุ่มสลับ `TH | EN` บน Navbar ที่บันทึกค่าไว้ใน `localStorage` และปรับรูปแบบวันที่อัตโนมัติ
- **Projects Search & Multi-Filter**: ค้นหาโปรเจกต์ กรองตามสถานะ และกรองตาม Tech Stack แบบ real-time พร้อมแอนิเมชัน layout transition
- **Cinematic Photo Slideshow & Lightbox Gallery**: สไลด์โชว์ 3D Coverflow บนหน้าแรก (lazy-load ด้านล่างหน้าจอ) และแกลเลอรีบนหน้า About ที่คลิกขยายดูเต็มจอและกดปุ่มลูกศร/`ESC` ได้
- **SEO & Social Sharing Ready**: สร้าง `opengraph-image.tsx` สำหรับการ์ดพรีวิวสวยๆ เวลาส่งลิงก์ทาง LINE / LinkedIn / X พร้อม `sitemap.xml`, `robots.txt` และ `generateMetadata` รายโปรเจกต์

### ฝั่งหลังบ้านผ่านเว็บ (Web Admin Panel `/admin`)
- **Authentication & Security**: เข้าสู่ระบบด้วย `bcryptjs` + JWT (`jose`) เก็บใน `httpOnly` cookie ป้องกันสองชั้นทั้งใน `src/proxy.ts` (Next.js 16 Proxy) และ `requireAdmin()` ในทุก mutation Server Action
- **First-Time Setup (`/PKSign`)**: หน้าสร้างบัญชี Admin ครั้งแรกที่จะปิดตัวเองอัตโนมัติทันทีหลังสร้างบัญชีสำเร็จ
- **Full CRUD + Instant Cache Invalidation**:
  - `/admin/projects` — จัดการโปรเจกต์, สถานะ, Featured และลิงก์
  - `/admin/blocks` — จัดการบันทึกความคิดพร้อม Live Preview
  - `/admin/about` — แก้ไข Profile, Skills, Experience และอัปโหลดรูปเข้า **Supabase Storage** (รองรับการอ่าน EXIF GPS เพื่อช่วยตั้ง caption และลบไฟล์จาก Storage อัตโนมัติเมื่อลบรูป)

### ฝั่งควบคุมผ่านแชต LINE (LINE Remote Admin Bot)
- **Natural Language CMS Commands (TH / EN)**: สั่งงานด้วยภาษาธรรมชาติ เช่น จดโน้ต (Block), เพิ่มโปรเจกต์ใหม่, อัปเดตสถานะ/ลิงก์/แท็กของโปรเจกต์ที่มีอยู่ หรือขอดูรายการโปรเจกต์และโน้ตล่าสุด
- **Human-in-the-Loop Confirmation (Flex Card)**: AI จะไม่เขียนลงฐานข้อมูลจริงโดยพลการ แต่จะสร้าง Draft เก็บไว้ในตาราง `LinePendingAction` (อายุ 30 นาที) แล้วส่ง **Flex Message Card** ธีม Warm Minimal ให้เจ้าของเว็บตรวจเช็กก่อนกดยืนยัน
- **Conversational Draft Editing**: ก่อนกดยืนยัน สามารถพิมพ์แก้ Draft ที่ค้างอยู่ได้ต่อเนื่องในแชต เช่น *"แก้หัวข้อเป็น ..."*, *"เพิ่มแท็ก Tailwind"*, *"เปลี่ยนแคปชันเป็น Shibuya · Japan"* ระบบจะอัปเดต Draft เดิมและส่งการ์ดใหม่พร้อมต่ออายุให้ 30 นาที
- **Smart Photo Upload Pipeline**: ส่งรูปเข้าแชต LINE ได้ทันที — ระบบจะดาวน์โหลดรูปจาก LINE Content API, อ่าน EXIF (วันที่/พิกัด GPS), อัปโหลดพักไว้ใน Supabase Storage, ให้ **Gemini Vision** ช่วยคิด `Caption` และ `Alt Text` แล้วส่งการ์ดพรีวิวรูปให้เลือกได้ว่าจะ **เผยแพร่ลง Gallery** หรือ **เผยแพร่ + ใส่ Slideshow หน้าแรก** (และลบไฟล์ขยะออกจาก Storage อัตโนมัติหากกดยกเลิกหรือปล่อยหมดอายุ)
- **Instant Live Publishing**: เมื่อกดปุ่มยืนยันใน LINE ระบบจะบันทึกข้อมูลลง PostgreSQL พร้อมเรียก `revalidateTag(..., { expire: 0 })` + `revalidatePath(...)` และส่งลิงก์หน้าเว็บจริงกลับมาในแชตทันที

---

## 3. Tech Stack

| Layer | Technology | Version | บทบาทหน้าที่ |
|---|---|---|---|
| **Framework** | Next.js (App Router + Turbopack) | `16.2.4` | SSR/ISR, Server Actions, Route Handlers, Proxy, Image & OG Generation |
| **UI Runtime** | React / React DOM | `19.2.4` | Server Components + Client interactivity |
| **Language** | TypeScript | `5.x` | Strict type safety ตลอดโปรเจกต์ |
| **Styling** | Tailwind CSS | `4.x` | Warm minimal beige design system |
| **Animation** | Framer Motion (`LazyMotion`) | `12.38.0` | Async-loaded GPU-composited motion & layout transitions |
| **3D Visuals** | Custom HTML5 2D Canvas Engine | Native | 4,800-point Z-buffered 3D ASCII projection at 60 FPS |
| **AI & Structured Output** | Vercel AI SDK (`ai` + `@ai-sdk/google`) + `zod` | `7.1` / `4.0` / `4.6` | แปลงคำสั่งภาษาธรรมชาติ & วิเคราะห์รูปภาพด้วย Google Gemini (`gemini-3.5-flash-lite`) แบบ type-safe |
| **Bot Channel** | LINE Messaging API | v2 | Webhook, HMAC-SHA256 verification, Loading Animation, Flex Messages, Postback, Content API |
| **ORM** | Prisma + `@prisma/adapter-pg` | `7.8.0` | Type-safe PostgreSQL client & schema management |
| **Database** | PostgreSQL (Supabase) | — | Managed relational database + connection pooling (`pg`) |
| **Storage** | Supabase Storage | — | Public bucket (`gallery`) สำหรับเก็บรูปภาพจากทั้ง Web Admin และ LINE Bot |
| **Auth** | `jose` (JWT) + `bcryptjs` | `6.2` / `3.0` | Stateless signed JWT cookies + hashed passwords |
| **Media Tools** | `exifr` + `sharp` | `7.1` | อ่าน EXIF metadata (วันที่/GPS) + optimize JPEG/WebP/AVIF |

---

## 4. สถาปัตยกรรมระบบ (Architecture & Data Flow)

```text
  ┌──────────────────────────────┐         ┌────────────────────────────────────────────┐
  │    Client Browser (TH/EN)    │         │           LINE Official Account            │
  │ • LanguageProvider (TH/EN)   │         │  • พิมพ์คำสั่งภาษาไทย/อังกฤษ หรือส่งรูปภาพ    │
  │ • LazyMotion (async domMax)  │         │  • รับ Flex Card Preview + กดปุ่ม Postback  │
  │ • AsciiHologram3D (60 FPS)   │         └─────────────────────┬──────────────────────┘
  └───────┬──────────────┬───────┘                               │ HTTPS Webhook (POST)
          │              │                                       │ + x-line-signature
  Public  │              │ Web Admin                             ▼
  (ISR 5m)│              │ (Dynamic)        ┌────────────────────────────────────────────┐
          ▼              ▼                  │     /api/line/webhook (Node.js, max 30s)   │
  ┌──────────────┐ ┌─────────────────────┐  │  1. Verify HMAC-SHA256 (timingSafeEqual)   │
  │ Vercel Edge  │ │ Next.js 16 Proxy    │  │  2. Check LINE_ADMIN_USER_ID allowlist     │
  │ CDN          │ │ src/proxy.ts (JWT)  │  │  3. Show LINE Loading Indicator            │
  └──────┬───────┘ └──────────┬──────────┘  └───────┬──────────────────────────┬─────────┘
         │                    │                     │ Text / Image             │ Postback
         ▼                    ▼                     ▼ (AI Draft)               ▼ (Confirm/Cancel)
  ┌──────────────┐ ┌─────────────────────┐  ┌─────────────────────┐  ┌───────────────────┐
  │ queries.ts   │ │ Admin Server Actions│  │ Gemini AI (AI SDK)  │  │ line/executor.ts  │
  │ unstable_    │◄┤ requireAdmin()      │  │ • parseLineCommand  │  │ • Atomic Claim    │
  │ cache +      │ │ updateTag +         │  │ • analyzePhoto      │  │ • Write DB        │
  │ DB Fallback  │ │ revalidatePath      │  │   (+ EXIF + Vision) │  │ • revalidateTag   │
  └──────┬───────┘ └──────────┬──────────┘  └──────────┬──────────┘  │   ({ expire: 0 }) │
         │                    │                        │             │ • Cleanup Storage │
         │                    │                        ▼             └─────────┬─────────┘
         │                    │             ┌─────────────────────┐            │
         │                    │             │ LinePendingAction   │◄───────────┘
         │                    │             │ (Draft TTL 30 min)  │
         │                    │             └──────────┬──────────┘
         └────────────────────┴────────────────────────┴───────────────────────┐
                                                                               ▼
                                ┌────────────────────────────────────────────────────────┐
                                │      Prisma 7 + @prisma/adapter-pg (pg.Pool max:5)     │
                                │     PostgreSQL & Storage Bucket "gallery" (Supabase)   │
                                └────────────────────────────────────────────────────────┘
```

---

## 5. โครงสร้างไฟล์ (Project Structure)

```text
Promptfolio-Line-Admin/
├── .env.example                     # เทมเพลต Environment Variables ครบทุกส่วน (DB, Auth, LINE, Gemini)
├── prisma/
│   ├── schema.prisma                # 8 Models (รวม LinePendingAction) + @@index สำหรับ query ที่ใช้บ่อย
│   └── seed.ts                      # ข้อมูลเริ่มต้นสำหรับ dev/testing
├── public/
│   └── me/                          # รูปภาพ local ที่บีบอัดด้วย sharp แล้ว
├── scripts/
│   └── create-admin.ts              # CLI script สร้าง/รีเซ็ตบัญชี Admin
├── docs/                            # เอกสารเสริมเดิม (auth.md, docHere.md)
├── next.config.ts                   # AVIF/WebP, optimizePackageImports, bodySizeLimit, remotePatterns
├── prisma.config.ts                 # Prisma 7 datasource & seed config (โหลด .env.local / .env)
└── src/
    ├── proxy.ts                     # Next.js 16 Proxy (แทน middleware) ป้องกัน /admin/*
    ├── lib/
    │   ├── db.ts                    # Prisma 7 singleton + tuned pg.Pool (max: 5)
    │   ├── queries.ts               # Cached public queries (CACHE_TAGS) + graceful DB fallback
    │   ├── auth.ts                  # verifyAdminLogin() + requireAdmin() guard
    │   ├── session.ts               # JWT signSession() / verifySession() ด้วย jose
    │   ├── i18n.ts                  # พจนานุกรมภาษา TH / EN แบบ Type-safe
    │   ├── projects.ts              # ProjectStatus type & status badge config
    │   ├── profile-defaults.ts      # ค่า fallback ของ Profile
    │   ├── admin-styles.ts          # Shared Tailwind classes สำหรับ Admin UI
    │   └── line/                    # ── ระบบ LINE Remote Admin ──
    │       ├── types.ts             # Type definitions สำหรับ Webhook, Draft payloads, Flex messages
    │       ├── client.ts            # LINE API client (HMAC verify, allowlist, loading, reply, download)
    │       ├── ai.ts                # Gemini AI (Structured Intent Parser & Multimodal Photo Analyzer)
    │       ├── executor.ts          # Pending Draft CRUD, EXIF, Supabase Upload/Cleanup, Atomic Confirm
    │       └── flex.ts              # LINE Flex Message Builder (Warm Minimal theme) + List/Help templates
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
        ├── api/
        │   ├── auth/
        │   │   ├── login/route.ts   # POST: ตรวจรหัสผ่านและตั้ง httpOnly JWT cookie
        │   │   ├── logout/route.ts  # POST: ลบ session cookie
        │   │   └── me/route.ts      # GET: คืนสถานะ user ให้ Navbar
        │   └── line/
        │       └── webhook/route.ts # GET (Health Check) + POST (LINE Messaging API Webhook)
        └── admin/                   # Web Admin Dashboard (force-dynamic, light stone theme)
            ├── layout.tsx
            ├── page.tsx + overview-client.tsx
            ├── projects/ (page.tsx, projects-client.tsx, actions.ts)
            ├── blocks/   (page.tsx, blocks-client.tsx, actions.ts)
            └── about/    (page.tsx, about-client.tsx, actions.ts)
```

---

## 6. ระบบ LINE Remote Admin (AI-Powered Bot)

ระบบ LINE Remote Admin ออกแบบให้เจ้าของเว็บไซต์สามารถอัปเดตเนื้อหา Portfolio จากแอป LINE บนมือถือได้ทันทีโดยไม่ต้องเปิดคอมพิวเตอร์หรือล็อกอินเข้าหน้า `/admin` โดยยังคงความปลอดภัยสูงด้วยแนวคิด **Human-in-the-Loop (AI สร้าง Draft → คนตรวจและกดยืนยัน)**

### 6.1 การทำงานแบบ Human-in-the-Loop (Draft → Edit → Confirm)

1. **Receive & Authenticate**: LINE ส่ง event มาที่ `POST /api/line/webhook` → ตรวจสอบลายเซ็น `x-line-signature` ด้วย HMAC-SHA256 และเช็กว่า `source.userId` อยู่ใน `LINE_ADMIN_USER_ID`
2. **Loading Feedback**: เรียก `POST /v2/bot/chat/loading/start` แสดงแอนิเมชันกำลังพิมพ์บนห้องแชต LINE (20 วินาทีสำหรับข้อความ / 25 วินาทีสำหรับรูปภาพ) เพื่อให้ผู้ใช้รู้ว่าระบบกำลังทำงาน
3. **Context-Aware AI Parsing**: โหลดข้อมูลบริบทจาก DB แบบ parallel (`projects`, `recentBlocks` 10 รายการล่าสุด, และ `activePending` Draft ที่ยังไม่หมดอายุ) พร้อมวันที่ปัจจุบันตามเวลาประเทศไทย (`Asia/Bangkok`) ส่งให้ **Gemini AI** ผ่าน Vercel AI SDK (`generateText` + `Output.object`)
4. **Stage Draft in DB**: สร้างเรคคอร์ดในตาราง `LinePendingAction` สถานะ `pending` พร้อมกำหนดเวลาหมดอายุ **30 นาที** (`PENDING_TTL_MS`)
5. **Interactive Flex Card**: ส่ง **LINE Flex Message (Mega Bubble)** ธีมสี Warm Minimal (`#FAF9F6` / `#1C1917` / `#78716C`) แสดงรายละเอียดที่จะเผยแพร่พร้อมปุ่ม Postback:
   - รายการข้อความ/โปรเจกต์: **`ยืนยันเผยแพร่ขึ้นเว็บ`** | **`ยกเลิก`**
   - รายการรูปภาพ (มี Hero Image พรีวิว 4:3): **`เผยแพร่ลง Gallery`** | **`เผยแพร่ + ใส่ Slideshow`** | **`ยกเลิก`**
6. **Refine Before Publish (Optional)**: หากอยากแก้ข้อความ แท็ก ลิงก์ หรือแคปชันก่อนยืนยัน เพียงพิมพ์บอกในแชต ระบบจะตรวจเจอ `activePending` แล้วอัปเดต Draft เดิมพร้อมส่งการ์ดใหม่และรีเซ็ตเวลา 30 นาทีให้ใหม่
7. **Atomic Execution & Instant Live Sync**: เมื่อกดยืนยัน ระบบจะ claim สถานะแบบ atomic, บันทึกลงตารางจริง (`Block`, `Project`, `Photo`), สั่งล้างแคชหน้าเว็บด้วย `revalidateTag(..., { expire: 0 })` + `revalidatePath(...)` และตอบกลับพร้อมลิงก์หน้าเว็บจริง

---

### 6.2 คำสั่งทั้งหมดที่รองรับ (Supported Commands & Intents)

#### A. คำสั่งลัดแบบ Fast-Path (ไม่เรียก Gemini — ตอบกลับทันที 0 ค่าใช้จ่าย AI)

| คำสั่ง | สิทธิ์ที่ใช้ได้ | การทำงาน |
|---|---|---|
| `/id`, `whoami`, `myid` | ทุกคน (ใช้ตอน Onboarding) | แสดง `LINE User ID` (`U...`) ของบัญชีที่ทักเข้ามา พร้อมบอกว่าได้รับสิทธิ์ Admin แล้วหรือยัง |
| `/help`, `help`, `คำสั่ง` | Admin เท่านั้น | แสดงคู่มือและตัวอย่างคำสั่งทั้งหมดที่บอทรองรับ |

#### B. คำสั่งภาษาธรรมชาติผ่าน Gemini AI (`LineIntentSchema` — 8 Intents)

| Intent | Action / ผลลัพธ์ | ตัวอย่างข้อความที่พิมพ์ได้จริง |
|---|---|---|
| `create_block` | สร้าง Draft โน้ต/บทความสั้น (`Block`) ปรับสำนวนให้อ่านง่าย พร้อม Tag และเดือน/ปีอัตโนมัติ | *"จดโน้ต วันนี้ทำ LINE webhook เชื่อม Gemini เสร็จแล้ว ใช้ Flex card ยืนยันก่อนเผยแพร่"* |
| `create_project` | สร้าง Draft โปรเจกต์ใหม่ (`Project`) แยกชื่อ, คำอธิบาย, status, tags, startDate, URLs ให้ครบ | *"เพิ่มโปรเจกต์ AI Expense Tracker ใช้ Next.js, Supabase, Tailwind สถานะ planning"* |
| `update_project` | จับคู่โปรเจกต์เดิมจาก DB ด้วย `projectId` อัปเดตเฉพาะฟิลด์ที่สั่ง (ไม่เขียนทับฟิลด์อื่น) | *"เปลี่ยนสถานะ Line Admin Bot เป็น completed แล้วตั้งเป็น featured พร้อมใส่ลิงก์ https://..."* |
| `edit_pending_draft` | แก้ไข Draft ล่าสุดที่ยัง `pending` อยู่ (รองรับทั้ง Block, Project, Project Update และ Photo) | *"แก้หัวข้อเป็น LINE Remote CMS"*, *"เพิ่มแท็ก Zod"*, *"เปลี่ยนแคปชันเป็น Shibuya · Japan"*, *"ใส่ slideshow ด้วย"* |
| `list_projects` | แสดงรายการโปรเจกต์ทั้งหมดพร้อมไอคอนสถานะ (`✅` / `🚧` / `📝`), ดาว `⭐` Featured และ Tech Stack | *"ดูโปรเจกต์ทั้งหมด"*, *"มีโปรเจกต์อะไรบ้าง"* |
| `list_blocks` | แสดง Block/Note ล่าสุด 10 รายการพร้อม Tag, วันที่ และเนื้อหาย่อ | *"ดูโน้ตล่าสุด"*, *"เช็ก blocks"* |
| `help` | แสดงคู่มือการใช้งาน | *"ทำอะไรได้บ้าง"*, *"ขอตัวอย่างคำสั่ง"* |
| `chat` | ตอบคำถามทั่วไป หรือถามกลับเมื่อข้อมูลไม่ชัดเจน (เช่น หาโปรเจกต์ที่ต้องการอัปเดตไม่เจอ) | *"อัปเดตโปรเจกต์หน่อย"* (บอทจะถามกลับว่าหมายถึงโปรเจกต์ไหน) |

> **ข้อควรรู้เรื่อง AI Safety**: ใน system prompt มีกฎห้าม AI คิด URL ขึ้นมาเอง (`Never invent URLs that the user did not provide`) และหากสั่งอัปเดตโปรเจกต์แต่ไม่ตรงกับชื่อใดใน DB ระบบจะไม่เดามั่ว แต่จะถามกลับด้วย `intent = "chat"`

---

### 6.3 ระบบจัดการรูปภาพอัตโนมัติ (Image Pipeline)

เมื่อเจ้าของเว็บส่งรูปภาพเข้ามาในห้องแชต LINE (`message.type === "image"`):

```text
ส่งรูปใน LINE
   │
   ├─► 1. downloadLineContent(messageId) จาก api-data.line.me
   ├─► 2. ทำงานพร้อมกัน (Promise.all):
   │       • extractExifHint(buffer) — ดึงวันที่ถ่าย + พิกัด GPS ด้วย exifr
   │       • uploadLinePhotoToSupabase() — อัปโหลดพักไว้ใน bucket "gallery" (line-{timestamp}.{ext})
   ├─► 3. analyzePhotoWithGemini(buffer, contentType, exifHint)
   │       • Gemini Vision สร้าง editorial caption (2-6 คำ) + descriptive English alt text
   │       • หากเรียก AI ไม่สำเร็จ มี fallback เป็น EXIF hint หรือ "Captured on Mobile"
   ├─► 4. บันทึก LinePendingAction (type: "create_photo") + ส่ง Flex Card พร้อมรูปพรีวิว 4:3
   │
   ├─► [กดยืนยัน Gallery / Slideshow] ──► db.photo.create() + revalidateTag("photos", "about")
   └─► [กดยกเลิก หรือปล่อยหมดอายุ >30 นาที] ──► ลบไฟล์ line-{timestamp}.{ext} ออกจาก Supabase Storage อัตโนมัติ
```

---

### 6.4 ความปลอดภัยและความเสถียร (Security & Reliability)

| มาตรการ | รายละเอียดการทำงานในโค้ด |
|---|---|
| **HMAC-SHA256 Signature Verification** | ตรวจ header `x-line-signature` กับ raw request body ด้วย `crypto.createHmac("sha256", secret)` และเปรียบเทียบด้วย `crypto.timingSafeEqual()` ป้องกัน Timing Attack และการปลอมแปลง Webhook (คืน `401 Invalid signature`) |
| **Admin Allowlist Guard** | ตรวจ `LINE_ADMIN_USER_ID` (รองรับหลายคนโดยคั่นด้วยเครื่องหมายจุลภาค `,`) ครบทุกช่องทางทั้ง `text`, `image` และ `postback` |
| **Atomic Claim (Idempotency)** | ตอนกด Confirm ใช้ `db.linePendingAction.updateMany({ where: { id, lineUserId, status: "pending" }, data: { status: "confirmed" } })` — ป้องกันการกดปุ่มซ้ำรัวๆ (double-tap) แล้วเกิดข้อมูลซ้ำในฐานข้อมูล |
| **Error Rollback** | หากการเขียนลงตารางปลายทางล้มเหลว ระบบจะ rollback สถานะ Draft กลับเป็น `pending` อัตโนมัติเพื่อให้กดลองใหม่ได้ |
| **Orphan Storage Cleanup** | รูปที่อัปโหลดพักไว้ใน Supabase Storage จะถูกลบออกทันทีเมื่อกดยกเลิก หรือเมื่อพยายามกดยืนยันหลังหมดอายุ 30 นาที |
| **Serverless-Safe Execution** | Webhook ใช้ `export const runtime = "nodejs"`, `export const maxDuration = 30` และ `await Promise.allSettled(...)` ประมวลผลทุก event ให้จบก่อนคืน `200 OK` เพื่อไม่ให้ Vercel Serverless ตัดการทำงานก่อน LINE Reply API หรือ `revalidateTag` เสร็จ |
| **Env Sanitization** | ฟังก์ชัน `cleanEnv()` ใน `client.ts` และ `ai.ts` ช่วยตัดช่องว่างและเครื่องหมาย `"` / `'` ที่อาจเผลอติดมาจากการวางค่าใน Vercel Dashboard |
| **Safe Health Probe** | `GET /api/line/webhook` คืนเฉพาะสถานะ `boolean` ว่าตั้งค่า env ครบ 5 ตัวหรือไม่ โดยไม่เปิดเผยค่า Secret ใดๆ |

---

### 6.5 ขั้นตอนการตั้งค่า LINE Official Account & Webhook

1. **สร้าง LINE Messaging API Channel**:
   - เข้า [LINE Developers Console](https://developers.line.biz/console/) → สร้าง Provider และ Messaging API Channel
   - คัดลอก **Channel secret** (แท็บ Basic settings) → ใส่ใน `LINE_CHANNEL_SECRET`
   - กดออก **Channel access token (long-lived)** (แท็บ Messaging API) → ใส่ใน `LINE_CHANNEL_ACCESS_TOKEN`
2. **รับ Google Gemini API Key**:
   - เข้า [Google AI Studio](https://aistudio.google.com/apikey) → สร้าง API Key → ใส่ใน `GOOGLE_GENERATIVE_AI_API_KEY`
   - ค่าเริ่มต้นใช้โมเดล `gemini-3.5-flash-lite` (เปลี่ยนได้ผ่าน `GEMINI_MODEL`)
3. **Deploy ขึ้น Vercel และตรวจสอบ Health Check**:
   - ตั้งค่า Env ทั้งหมดบน Vercel แล้ว Deploy
   - เปิด `https://your-domain.vercel.app/api/line/webhook` ในเบราว์เซอร์ ควรได้ JSON:
     ```json
     {
       "ok": true,
       "service": "promptfolio-line-webhook",
       "configured": {
         "lineChannelSecret": true,
         "lineChannelAccessToken": true,
         "lineAdminUserId": false,
         "geminiApiKey": true,
         "supabaseStorage": true
       }
     }
     ```
4. **ผูก Webhook URL ใน LINE Developers Console**:
   - ไปที่แท็บ **Messaging API** → ตั้ง **Webhook URL** เป็น `https://your-domain.vercel.app/api/line/webhook`
   - กดปุ่ม **Verify** (ระบบรองรับ `{ events: [] }` และจะตอบ `200 OK`) และเปิดสวิตช์ **Use webhook**
   - ปิด **Auto-reply messages** และ **Greeting messages** (แนะนำ) ใน LINE Official Account Manager เพื่อไม่ให้ข้อความตอบกลับอัตโนมัติของ LINE ตีกับบอท
5. **ดึง `LINE_ADMIN_USER_ID` ด้วยคำสั่ง `/id`**:
   - แอดเพื่อน LINE OA ของคุณ แล้วพิมพ์ `/id`
   - บอทจะตอบกลับรหัส `Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` ของคุณ
   - นำค่านั้นไปใส่ใน `LINE_ADMIN_USER_ID` บน Vercel (รองรับหลายคนคั่นด้วย `,`) แล้ว Redeploy — จากนั้นลองพิมพ์ `/help` เพื่อเริ่มใช้งานได้เลย

---

## 7. เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ (Engineering Deep Dive)

### 7.1 ปลดล็อก Static/ISR บน Vercel Edge ได้อย่างไร?
- **ปัญหาเดิม**: การเรียก `await cookies()` ใน `RootLayout` เพื่อเช็กปุ่ม Login ทำให้ทุกหน้า Public ถูก Next.js บังคับเป็น Dynamic (`ƒ`) และต้องรัน Serverless Function ทุกครั้ง
- **วิธีแก้**: ย้ายการเช็กสถานะ user ใน Navbar ไปเรียก `/api/auth/me` ฝั่ง client แบบเบาๆ ทำให้ `RootLayout` ไม่แตะ `cookies()` ส่งผลให้ `/`, `/projects`, `/about`, `/blocks` ถูก build เป็น **Static/ISR (`revalidate = 300`)** เสิร์ฟ HTML จาก CDN Edge ได้ทันที ส่วน `/admin/*` และ `/PKSign` ระบุ `export const dynamic = "force-dynamic"` ไว้อย่างชัดเจน

### 7.2 Multi-Layer Caching + Read-Your-Own-Writes (Web Admin & LINE Bot)
- ฝั่ง Public ใช้ `unstable_cache` ใน `src/lib/queries.ts` ผูกกับ `CACHE_TAGS` (`projects`, `blocks`, `about`, `photos`)
- ฝั่ง **Web Admin Server Actions** เรียก `updateTag(...)` (Next.js 16 API สำหรับ Server Actions) + `revalidatePath(...)`
- ฝั่ง **LINE Webhook Route Handler** เรียก `revalidateTag(tag, { expire: 0 })` + `revalidatePath(...)` เนื่องจาก `updateTag` ใช้ได้เฉพาะใน Server Actions จึงใช้ `revalidateTag` พร้อม `{ expire: 0 }` เพื่อให้แคชหมดอายุทันทีจาก Route Handler เช่นเดียวกัน
- มี **Graceful DB Fallback** นอกชั้น cache: ถ้ารันเครื่องใหม่โดยยังไม่ได้ตั้ง `.env.local` หรือฐานข้อมูลล่มชั่วคราว หน้า Public จะแสดงข้อมูล fallback แทนการ crash และไม่เก็บ error ไว้ใน cache

### 7.3 Structured AI Output ด้วย Vercel AI SDK + Zod
- แทนที่จะให้ LLM ตอบเป็นข้อความดิบแล้วมานั่ง parse JSON เอง (ซึ่งพังง่าย) ระบบใช้ `generateText` คู่กับ `Output.object({ schema: LineIntentSchema })` ทำให้ผลลัพธ์จาก Gemini ถูกรับรองโครงสร้างตรงตาม Zod schema 100% ก่อนนำมาสร้าง Flex Card และเขียนลงฐานข้อมูล

### 7.4 60 FPS Interactive 3D ASCII Canvas Engine (`AsciiHologram3D.tsx`)
- แทนที่จะ render ตัวอักษรเป็น `<span>` นับพันใน DOM ซึ่งกิน CPU สูง โปรเจกต์นี้ใช้ `<canvas>` 2D + **TypedArray Z-buffer** (`Float32Array`, `Uint8Array`) ที่จองหน่วยความจำครั้งเดียวตอน resize
- ทั้ง 4 รูปทรง (`Torus Knot`, `Globe`, `Tesseract 4D`, `Code Helix`) ใช้จำนวนจุดเท่ากันเป๊ะ (`4,800` จุด) จึงสามารถ **linear-interpolate (morph)** จุดต่อจุดได้ลื่นไหลเมื่อเปลี่ยนโหมด และโหมด Tesseract อัปเดตจุด 4D แบบ **in-place** (0 allocations/frame)
- แบ่งตัวอักษรตามระดับแสงเงา 5 ระดับ (`BAND_CHARS`) แล้วเลื่อนตาม surface phase ทำให้ตัวอักษรวิ่งต่อเนื่องโดยไม่เสียมิติ 3D
- หยุด animation loop อัตโนมัติด้วย `IntersectionObserver` (เมื่อเลื่อนพ้นจอ) และ `document.visibilitychange` (เมื่อสลับแท็บ)

### 7.5 Defense-in-Depth Authentication
- **Web Admin ชั้นที่ 1 (`src/proxy.ts`)**: ตรวจ JWT cookie ก่อนเข้าทุกเส้นทาง `/admin/:path*` ถ้าไม่ผ่านจะ redirect ไป `/login`
- **Web Admin ชั้นที่ 2 (`requireAdmin()` ใน `src/lib/auth.ts`)**: ตรวจ JWT ซ้ำที่ต้นทุก mutating Server Action (`create*`, `update*`, `delete*`, `saveProfile`, `uploadPhotoFile`) ป้องกันการเรียก Server Action โดยตรงโดยไม่มี session
- **LINE Admin (`src/lib/line/client.ts`)**: ตรวจ HMAC-SHA256 signature + `LINE_ADMIN_USER_ID` allowlist + Human-in-the-Loop Postback confirmation

### 7.6 Zero-Hydration-Mismatch Auto i18n (`TH` ↔ `EN`)
- Server render ค่าตั้งต้นเป็น `th` เพื่อ SEO และให้หน้าเป็น Static/ISR ได้เต็มที่
- ฝั่ง Client (`LanguageProvider`) ตรวจสอบ `localStorage` ก่อน หากยังไม่เคยเลือกจะอ่าน `navigator.languages` อัตโนมัติ และ sync `document.documentElement.lang`
- ใช้ `<T k="..." />` และ `<LocalizedDate />` เป็น client leaf เล็กๆ ทำให้ Server Components ยังคง fetch ข้อมูลบนฝั่งเซิร์ฟเวอร์ได้เต็มประสิทธิภาพ

### 7.7 Bundle & Asset Optimization
- ใช้ `<LazyMotion features={loadFeatures}>` โหลด `domMax` แบบ async หลัง first paint + ตั้ง `optimizePackageImports: ["framer-motion"]`
- แยกโหลด `PhotoSlideshow` ด้านล่างหน้าแรกด้วย `next/dynamic`
- `SpotlightCard` อัปเดตตำแหน่งแสงตามเมาส์ด้วย CSS custom properties (`--mx`, `--my`) ทำให้มี **0 React re-renders** ขณะขยับเมาส์
- บีบอัดรูปต้นฉบับใน `public/me/` ด้วย `sharp` (ลดขนาดรวมจาก 6.21 MB เหลือ 2.22 MB) และเปิด `AVIF/WebP` ใน `next.config.ts`

---

## 8. โครงสร้างฐานข้อมูล (Database Schema)

กำหนดไว้ใน [`prisma/schema.prisma`](prisma/schema.prisma) (**8 Models**):

| Model | หน้าที่ | Indexes |
|---|---|---|
| `Project` | โปรเจกต์ (title, description, longDescription, tags, status, featured, links) | `createdAt DESC`, `status`, `featured` |
| `Block` | โน้ตและบทความสั้น (tag, date, title, body) | `createdAt DESC` |
| `Profile` | ข้อมูลส่วนตัวแบบ singleton (`id = "singleton"`) | PK |
| `SkillGroup` | หมวดหมู่ทักษะและรายการทักษะ (`items: String[]`) | PK |
| `Experience` | ประวัติการทำงานเรียงตาม `order` | `order` |
| `Photo` | รูปภาพ Gallery & Slideshow (`inSlideshow`, `order`) | `(inSlideshow, order)`, `order` |
| `AdminUser` | บัญชีผู้ดูแลระบบฝั่งเว็บ (`username` unique, `passwordHash` bcrypt) | `username` |
| `LinePendingAction` | เก็บ Draft ชั่วคราวจาก LINE Bot ก่อนกดยืนยัน (TTL 30 นาที) | `(lineUserId, status, createdAt DESC)`, `expiresAt` |

### รายละเอียดตาราง `LinePendingAction`

| Field | Type | คำอธิบาย |
|---|---|---|
| `id` | `String` (`cuid`) | Primary key (ส่งแนบไปกับปุ่ม Postback `action=confirm&id=...`) |
| `lineUserId` | `String` | เจ้าของ Draft (ป้องกันผู้ใช้คนอื่นกดยืนยันข้ามบัญชี) |
| `actionType` | `String` | ประเภทงาน: `create_block`, `create_project`, `update_project`, `create_photo` |
| `status` | `String` | วงจรสถานะ: `pending` → `confirmed` / `cancelled` / `expired` |
| `summary` | `String` | สรุปสั้นๆ ของรายการ เช่น `Block: ...`, `Photo: ...` |
| `payload` | `Json` | ข้อมูล Draft เต็มรูปแบบ (อัปเดตได้เมื่อผู้ใช้พิมพ์แก้ไขในแชต) |
| `expiresAt` | `DateTime` | เวลาหมดอายุ (ค่าเริ่มต้น +30 นาที และต่ออายุใหม่ทุกครั้งที่แก้ไข) |

---

## 9. เส้นทางทั้งหมด (Routes & API Reference)

| Route | Type | คำอธิบาย |
|---|---|---|
| `/` | Static / ISR (5m) | หน้าแรก (Hero + 3D ASCII, Tech Marquee, Stats, Capabilities, Featured, Workflow, Slideshow, CTA) |
| `/projects` | Static / ISR (5m) | รวมโปรเจกต์ทั้งหมด พร้อมค้นหา + กรองสถานะ + กรอง Tech Stack |
| `/projects/[id]` | ISR (5m) | หน้ารายละเอียดโปรเจกต์ + dynamic OpenGraph metadata |
| `/about` | Static / ISR (5m) | ประวัติ, Timeline ประสบการณ์, Skills, Lightbox Gallery, ช่องทางติดต่อ |
| `/blocks` | Static / ISR (5m) | โน้ตและบันทึกความรู้ พร้อมตัวกรอง Tag |
| `/login` | Static | หน้าเข้าสู่ระบบผู้ดูแล |
| `/PKSign` | Dynamic | ตั้งค่าบัญชี Admin ครั้งแรก (redirect ไป `/login` ทันทีเมื่อมี Admin แล้ว) |
| `/admin`, `/admin/*` | Dynamic (Protected) | Web Dashboard จัดการ Projects, Blocks, About/Photos |
| `/api/auth/login` | API (`POST`) | ตรวจสอบ username/password และออก `httpOnly` JWT cookie |
| `/api/auth/logout` | API (`POST`) | ลบ session cookie |
| `/api/auth/me` | API (`GET`) | ตรวจสอบสถานะ login ปัจจุบันสำหรับ Navbar |
| `/api/line/webhook` | API (`GET`) | Health & configuration probe (คืนสถานะ boolean ของ env ที่จำเป็น) |
| `/api/line/webhook` | API (`POST`) | LINE Messaging API Webhook (รับข้อความ, รูปภาพ, Postback + Gemini AI + Flex Reply) |
| `/opengraph-image`, `/sitemap.xml`, `/robots.txt` | Static SEO | การ์ดพรีวิวโซเชียลและไฟล์สำหรับ Search Engine |

---

## 10. การติดตั้งและรันบนเครื่อง (Local Setup)

### 1. ติดตั้ง Dependencies
```bash
git clone https://github.com/Phonlatat/Promptfolio-Line-Admin.git
cd Promptfolio-Line-Admin
npm install
```
> `package.json` มีสคริปต์ `"postinstall": "prisma generate"` ซึ่งจะสร้าง Prisma Client ให้อัตโนมัติหลัง `npm install`

### 2. สร้างไฟล์ `.env.local` ที่ Root ของโปรเจกต์
สามารถคัดลอกจาก [`.env.example`](.env.example) แล้วเติมค่าจริงได้เลย:

```env
# PostgreSQL (Supabase)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# Supabase Storage (สำหรับอัปโหลด/ลบรูปใน public bucket ชื่อ "gallery")
SUPABASE_URL="https://[ref].supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Authentication (จำเป็นมากสำหรับ Production!)
JWT_SECRET="replace-with-a-long-random-32+-char-secret"
ADMIN_NAME="H2o"

# Optional: URL ของเว็บจริงสำหรับ OpenGraph, Sitemap และลิงก์ตอบกลับใน LINE
NEXT_PUBLIC_SITE_URL="https://your-domain.vercel.app"

# LINE Bot Remote Admin (Messaging API)
LINE_CHANNEL_SECRET="your-line-channel-secret"
LINE_CHANNEL_ACCESS_TOKEN="your-line-channel-access-token"
# พิมพ์ "/id" ส่งหาบอทหลังผูก Webhook เพื่อดู LINE User ID ของคุณ (ใส่หลายคนได้โดยคั่นด้วย ,)
LINE_ADMIN_USER_ID="Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

# Gemini AI (Google AI Studio — https://aistudio.google.com/apikey)
GOOGLE_GENERATIVE_AI_API_KEY="your-google-ai-studio-api-key"
# Optional: เปลี่ยนรุ่นโมเดล Gemini (ค่าเริ่มต้น: gemini-3.5-flash-lite)
# GEMINI_MODEL="gemini-3.5-flash-lite"
```
> **หมายเหตุ**: หากต้องการแค่ลองดูหน้า Public + เล่น 3D ASCII Art โดยยังไม่ต่อ Database สามารถรัน `npm run dev` ได้ทันที ระบบจะแสดงข้อมูล fallback อัตโนมัติโดยไม่พัง

### 3. ซิงก์ Schema และสร้างบัญชี Admin
```bash
# สร้างตาราง (รวม LinePendingAction) และ Indexes บน PostgreSQL
npx prisma db push

# (ไม่บังคับ) ใส่ข้อมูลตัวอย่างเริ่มต้น — ระวัง: จะล้างข้อมูลเก่าในตารางเนื้อหาทั้งหมดยกเว้น AdminUser
npx tsx prisma/seed.ts

# สร้างบัญชี Web Admin (หรือเข้าหน้า /PKSign ผ่านเบราว์เซอร์เมื่อยังไม่มี Admin)
npm run create-admin
```

### 4. รัน Development Server
```bash
npm run dev
```
เปิดเบราว์เซอร์ไปที่ [http://localhost:3000](http://localhost:3000)

> **ทดสอบ LINE Webhook บนเครื่อง (Local)**: หากต้องการทดสอบบอท LINE กับ `localhost:3000` ให้เปิด tunnel เช่น `ngrok http 3000` หรือ `cloudflared tunnel --url http://localhost:3000` แล้วนำ HTTPS URL + `/api/line/webhook` ไปใส่ใน LINE Developers Console

---

## 11. คำสั่งที่ใช้บ่อย & Deployment (Vercel)

```bash
npm run dev            # รัน dev server (Turbopack)
npm run build          # prisma generate + next build สำหรับ production
npm run start          # รัน production server หลัง build
npm run lint           # ตรวจสอบโค้ดด้วย ESLint
npx tsc --noEmit       # ตรวจสอบ TypeScript ทั้งโปรเจกต์
npm run create-admin   # สร้างหรืออัปเดตบัญชี Web Admin
npx prisma db push     # อัปเดต schema & indexes ขึ้นฐานข้อมูล
npx prisma studio      # เปิด GUI จัดการข้อมูลใน DB (ดูตาราง LinePendingAction ได้ด้วย)
```

### Checklist ก่อน Deploy ขึ้น Vercel
1. ตั้ง Environment Variables ให้ครบใน Vercel Project Settings:
   - **Core & Auth**: `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `ADMIN_NAME`, `NEXT_PUBLIC_SITE_URL`
   - **LINE Remote Admin & AI**: `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_ADMIN_USER_ID`, `GOOGLE_GENERATIVE_AI_API_KEY` (และ `GEMINI_MODEL` หากต้องการ override)
2. ตรวจสอบว่ามี public storage bucket ชื่อ `gallery` ใน Supabase Storage
3. รัน `npx prisma db push` กับฐานข้อมูล production เพื่อให้ตาราง `LinePendingAction` และ `@@index` ล่าสุดถูกสร้างเรียบร้อย
4. ตรวจสอบ `GET https://your-domain.vercel.app/api/line/webhook` ว่าทุกฟิลด์ใน `configured` เป็น `true`
5. ตั้ง Webhook URL บน LINE Developers Console เป็น `https://your-domain.vercel.app/api/line/webhook`, กด **Verify**, เปิด **Use webhook**, และปิด Auto-reply messages
6. พิมพ์ `/id` เพื่อตรวจสิทธิ์ Admin (หรือนำ ID ไปใส่ใน `LINE_ADMIN_USER_ID` แล้ว Redeploy) จากนั้นทดสอบพิมพ์ `/help`
7. หากเพิ่มโดเมนรูปภาพใหม่นอกเหนือจาก Supabase ให้เพิ่มใน `images.remotePatterns` ใน [`next.config.ts`](next.config.ts)

---

*Built with care by Phonlatat (H2o) — Next.js 16 · React 19 · Prisma 7 · Tailwind CSS v4 · Vercel AI SDK (Gemini) · LINE Messaging API*
