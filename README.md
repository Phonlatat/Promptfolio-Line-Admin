# Promptfolio

> **Full-Stack Personal Portfolio, Self-Hosted CMS, Public AI Assistant, LINE Full CMS v2 Bot & Web Audio BGM**  
> ออกแบบในสไตล์ **Warm Minimal Software Engineer** (`#f6f2ea` / `#fbf9f5` / `amber-800` / `stone-900`) — เรียบสะอาด โหลดไวระดับ Edge/ISR พร้อม **5 Custom 3D ASCII Holograms (7,200 จุด · 60 FPS Canvas)**, ระบบเปลี่ยนภาษาอัตโนมัติ **ไทย ↔ English**, หน้า **Dynamic `/resume`** พิมพ์เป็น PDF A4 ได้ทันที, **Reborn Sky Flame BGM Player (Melody & Lo-Fi)**, **Public AI Portfolio Assistant** ที่ช่วยตอบคำถามและส่งบรีฟลูกค้าเข้า LINE, และ **LINE Remote Admin Bot (Full CMS v2)** ที่แก้ไขเนื้อหาเว็บได้ครบทุกตารางพร้อมนำเข้า **GitHub Repo → Case Study** อัตโนมัติ

---

## สารบัญ (Table of Contents)

1. [ภาพรวมโปรเจกต์ (Overview)](#1-ภาพรวมโปรเจกต์-overview)
2. [อัปเดตฟีเจอร์ล่าสุด (What's New)](#2-อัปเดตฟีเจอร์ล่าสุด-whats-new)
3. [ฟีเจอร์หลักทั้งหมด (Key Features)](#3-ฟีเจอร์หลักทั้งหมด-key-features)
4. [Tech Stack](#4-tech-stack)
5. [สถาปัตยกรรมระบบ (Architecture & Data Flow)](#5-สถาปัตยกรรมระบบ-architecture--data-flow)
6. [โครงสร้างไฟล์ (Project Structure)](#6-โครงสร้างไฟล์-project-structure)
7. [ระบบ LINE Remote Admin (Full CMS v2)](#7-ระบบ-line-remote-admin-full-cms-v2)
8. [Public AI Assistant, Security & Token Optimization](#8-public-ai-assistant-security--token-optimization)
9. [เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ (Engineering Deep Dive)](#9-เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ-engineering-deep-dive)
10. [โครงสร้างฐานข้อมูล (Database Schema)](#10-โครงสร้างฐานข้อมูล-database-schema)
11. [เส้นทางทั้งหมด (Routes & API Reference)](#11-เส้นทางทั้งหมด-routes--api-reference)
12. [การติดตั้งและรันบนเครื่อง (Local Setup)](#12-การติดตั้งและรันบนเครื่อง-local-setup)
13. [คำสั่งที่ใช้บ่อย & Deployment (Vercel)](#13-คำสั่งที่ใช้บ่อย--deployment-vercel)

---

## 1. ภาพรวมโปรเจกต์ (Overview)

**Promptfolio** พัฒนาขึ้นเพื่อเป็นแพลตฟอร์มพอร์ตโฟลิโอและระบบจัดการเนื้อหาครบวงจร 5 บทบาท:
- **Client-Ready Portfolio & Dynamic Resume**: หน้าแนะนำตัว บริการที่รับพัฒนา ขั้นตอนการทำงาน ผลงานจริงแบบ Markdown Case Study และหน้า `/resume` ที่ดึงข้อมูลสดจากฐานข้อมูลพร้อมพิมพ์เป็น PDF A4 ได้ทันที
- **Public AI Portfolio Assistant (Read-Only + LINE Lead Push)**: แชตบอทผู้ช่วย AI หน้าเว็บที่ตอบคำถามผู้เข้าชมจากข้อมูลจริงใน DB และเก็บข้อมูลบรีฟงานส่งแจ้งเตือนเป็น **Flex Card** เข้า LINE เจ้าของเว็บทันที
- **Self-Hosted Web Admin Panel (`/admin`)**: จัดการ Projects, Blocks, Profile, Skills, Experience และ Gallery Photos ในธีม Warm Minimal Beige ที่เข้าชุดกับหน้าเว็บหลัก
- **LINE Remote Admin Bot (Full CMS v2)**: ควบคุมและแก้ไขข้อมูลได้ครบทั้ง 6 ตารางจากแชต LINE (สร้าง/แก้ไข/ลบ, ก่อน→หลัง Diff Card, Interactive Carousels, Edit Focus Mode, GitHub URL → Auto Case Study และอัปโหลดรูปพร้อม Gemini Vision)
- **Ambient Web Audio Experience**: เครื่องเล่นเพลงพื้นหลังธีม **Reborn Dying Will Sky Flame** ที่สังเคราะห์เสียงสดด้วย Web Audio API + Stereo Hall Reverb สลับโหมด `Melody` และ `Lo-Fi` ได้โดยไม่ต้องโหลดไฟล์เสียง

---

## 2. อัปเดตฟีเจอร์ล่าสุด (What's New)

| หมวดหมู่ | สิ่งที่พัฒนาเพิ่ม |
|---|---|
| **Admin UI Redesign & Auth Hardening** | ออกแบบหน้า `/admin/*` ใหม่ทั้งหมดให้เข้ากับธีม Warm Minimal Beige (`AdminUI.tsx`, `admin-styles.ts`), ป้องกัน error `ECONNREFUSED` / JSON parsing บน `/api/auth/login` และ `LoginForm.tsx` พร้อมบันทึกคู่มือป้องกันปัญหาซ้ำใน [`docs/incident-report.md`](docs/incident-report.md) |
| **5 Custom 3D ASCII Holograms** | เปลี่ยนจากรูปทรงเรขาคณิตเดิมเป็นโมเดล 3 มิติ 7,200 จุดที่ออกแบบเฉพาะ 5 แบบ: **Reborn (Tsuna Hyper Dying Will — ค่าเริ่มต้น)**, **Naruto + Rasengan**, **Manchester United**, **Philadelphia Eagles** และ **D&D Dragon & D20** |
| **LINE Bot Full CMS v2** | อัปเกรดให้จัดการได้ครบทุกตาราง (**Projects, Blocks, Profile, Skills, Experience, Photos**), แสดง **Before → After Diff Flex Card**, **Interactive Carousels** (`/projects`, `/blocks`, `/photos`, `/about`), **Edit Focus Mode** และปุ่มลัดบนการ์ด |
| **GitHub URL → Auto Case Study** | ส่งลิงก์ GitHub Repo เข้า LINE → บอทดึงข้อมูล Repo, ภาษา, Topics และ README อัตโนมัติ (`src/lib/line/github.ts`) แล้วสร้าง Case Study แบบ Markdown พร้อมแสดงผลสวยงามบนหน้า `/projects/[id]` (`MarkdownArticle.tsx`) |
| **Public AI Portfolio Assistant** | วิดเจ็ตแชต AI มุมล่างขวา (`PortfolioAssistant.tsx` + `/api/assistant`) แบบ **Strictly Read-Only** พร้อมระบบ **Lead Capture** ส่งบรีฟลูกค้าเข้า LINE เจ้าของเว็บ และป้องกันสแปมด้วย Dual Per-IP Rate Limiter |
| **Dynamic Printable `/resume`** | หน้า Resume อัปเดตอัตโนมัติจาก DB เดียวกัน พร้อมแถบเครื่องมือ `ResumeToolbar.tsx` และ Print CSS ระดับ A4 (`@media print`) |
| **AI Resilience & 4-Layer Token Saving** | ระบบ Multi-Model Fallback 7 โมเดล (`src/lib/gemini.ts`) รองรับทั้ง **429 Quota** และ **503 High Demand**, ปิด/ลด Hidden Thinking Tokens, Dynamic Context Scoping, Zero-LLM Fast-Path + FAQ Cache 10 นาที, History Cap + Output Cap และย่อรูป 512px ด้วย `sharp` ก่อนส่ง Vision |
| **Reborn Sky Flame BGM Player** | ตัวเล่นเพลงพื้นหลังมุมล่างซ้าย (`RebornMusicPlayer.tsx` + `reborn-lofi-engine.ts`) สังเคราะห์เสียงสดด้วย Web Audio API + Stereo Hall Reverb มี 2 โหมด (**Melody · Felt Piano & Music Box 106 BPM** / **Lo-Fi · Cozy Rhodes 82 BPM**), แถบปรับเสียง, Mute, และอนิเมชั่นวงแหวนวองโกเล่ + เปลวไฟดับเครื่องชนเต้นตามเสียงจริง |

---

## 3. ฟีเจอร์หลักทั้งหมด (Key Features)

### ฝั่งหน้าเว็บสาธารณะ (Public Showcase)
- **Interactive 3D ASCII Hologram Engine (7,200 Points · 60 FPS)**: วางเมาส์สร้างคลื่น, ลากหมุนพร้อมแรงเฉื่อย, คลิกปล่อย ripple และ morph สลับได้ 5 แบบ (**Reborn**, **Naruto Rasengan**, **Man Utd**, **Eagles**, **D&D**) โดยตั้ง **Reborn** เป็นค่าเริ่มต้น
- **Auto Language Switcher (TH ↔ EN)**: ตรวจจับภาษาอัตโนมัติจากเบราว์เซอร์ (`navigator.languages`) ในการเข้าครั้งแรก พร้อมปุ่มสลับ `TH | EN` บน Navbar ที่บันทึกค่าไว้ใน `localStorage`
- **Projects Showcase & Markdown Case Studies**: ค้นหาโปรเจกต์ กรองตามสถานะและ Tech Stack แบบ real-time และเปิดอ่านบทความ Case Study แบบ Markdown (`MarkdownArticle.tsx`) ในหน้า `/projects/[id]`
- **Dynamic Printable Resume (`/resume`)**: ดึง Profile, Skills, Experience และ Featured Projects สดจาก DB พร้อมปุ่มพิมพ์/บันทึก PDF A4
- **Public AI Portfolio Assistant (มุมล่างขวา)**: ตอบคำถามผู้เข้าชม 2 ภาษา, มี Quick Prompts (ตอบทันที 0 โทเค่น) และส่ง Lead Brief เข้า LINE เจ้าของเว็บอัตโนมัติเมื่อลูกค้าให้ข้อมูลครบ
- **Reborn Sky Flame BGM Player (มุมล่างซ้าย)**: เล่นเพลงพื้นหลังต่อเนื่องข้ามหน้าเว็บได้โดยไม่สะดุด ปรับระดับเสียง 0–100%, ปิดเสียง, และสลับระหว่างโหมด `Melody` (เปียโน + กล่องดนตรี) กับ `Lo-Fi` (Rhodes + กลองนุ่มๆ) พร้อมอนิเมชั่นเปลวไฟ + Equalizer 12 แถว
- **Cinematic Photo Slideshow & Lightbox Gallery**: สไลด์โชว์ 3D Coverflow บนหน้าแรก และแกลเลอรีพร้อม Lightbox เต็มจอบนหน้า About
- **SEO & Social Sharing Ready**: Dynamic `opengraph-image.tsx`, `sitemap.xml`, `robots.txt` และ `generateMetadata` รายโปรเจกต์

### ฝั่งหลังบ้านผ่านเว็บ (Web Admin Panel `/admin`)
- **Warm Minimal Admin Design System**: ออกแบบร่วมกับชุดคอมโพเนนต์กลาง [`src/components/AdminUI.tsx`](src/components/AdminUI.tsx) และ [`src/lib/admin-styles.ts`](src/lib/admin-styles.ts) ใช้ `m` จาก `framer-motion` ภายใต้ `<LazyMotion>`
- **Authentication & Security**: `bcryptjs` + JWT (`jose`) เก็บใน `httpOnly` cookie ป้องกันสองชั้นใน `src/proxy.ts` และ `requireAdmin()` ในทุก mutation Server Action พร้อมจัดการ Error ของ `/api/auth/login` อย่างปลอดภัย
- **First-Time Setup (`/PKSign`)**: หน้าสร้างบัญชี Admin ครั้งแรกที่จะปิดตัวเองอัตโนมัติทันทีหลังสร้างบัญชีสำเร็จ
- **Full CRUD + Instant Cache Invalidation**: `/admin` (Overview), `/admin/projects`, `/admin/blocks`, `/admin/about` (Profile, Skills, Experience, Supabase Photo Upload + EXIF)

### ฝั่งควบคุมผ่านแชต LINE (LINE Remote Admin Bot — Full CMS v2)
- **Full CRUD ครบทั้ง 6 ตาราง**: สร้าง, แก้ไขแบบบางส่วน (Smart Patch ไม่ทับข้อมูลเดิม), และลบข้อมูล Projects, Blocks, Profile, Skills, Experience และ Photos
- **Before → After Diff Flex Cards**: เมื่อสั่งแก้ไขข้อมูลเดิม บอทจะเปรียบเทียบค่าเดิมกับค่าใหม่บน Flex Card ให้ตรวจก่อนกดยืนยัน
- **Interactive Carousels & Edit Focus Mode**: พิมพ์ `/projects`, `/blocks`, `/photos` หรือ `/about` เพื่อเปิดการ์ดแบบ Carousel พร้อมปุ่มกด **เข้าโหมดแก้ไข (Edit Focus)**, **สลับ Featured / Slideshow** และ **ลบรายการ** ได้ทันทีโดยไม่ต้องจำ ID
- **GitHub URL → Auto Case Study**: ส่งลิงก์ `https://github.com/owner/repo` เข้า LINE เพื่อดึงข้อมูลและสร้าง Case Study ภาษาสวยพร้อมแท็กและลิงก์อัตโนมัติ
- **Smart Photo Upload + Vision Downscaling**: ย่อรูปเป็น `512×512` JPEG เฉพาะตอนส่งให้ Gemini Vision เพื่อประหยัดโทเค่น ขณะที่รูปจริงที่อัปโหลดขึ้น Supabase Storage ยังคงความละเอียดเต็ม

---

## 4. Tech Stack

| Layer | Technology | Version | บทบาทหน้าที่ |
|---|---|---|---|
| **Framework** | Next.js (App Router + Turbopack) | `16.2.4` | SSR/ISR, Server Actions, Route Handlers, Proxy, Image & OG Generation |
| **UI Runtime** | React / React DOM | `19.2.4` | Server Components + Client interactivity |
| **Language** | TypeScript | `5.x` | Strict type safety ตลอดโปรเจกต์ |
| **Styling** | Tailwind CSS | `4.x` | Warm Minimal Beige design system + A4 Print CSS |
| **Animation** | Framer Motion (`LazyMotion` + `m`) | `12.38.0` | Async-loaded GPU-composited motion & layout transitions |
| **3D Visuals** | Custom HTML5 2D Canvas Engine | Native | 7,200-point Z-buffered 3D ASCII projection at 60 FPS (5 Holograms) |
| **Audio Engine** | Web Audio API (`ConvolverNode`, `AnalyserNode`) | Native | Additive Felt Piano, Music Box & Cozy Rhodes Lo-Fi Synth + Live Equalizer |
| **AI & Structured Output** | Vercel AI SDK (`ai` + `@ai-sdk/google`) + `zod` | `7.1` / `4.0` / `4.6` | `Output.object` Type-Safe Gemini + 7-Model Automatic Fallback + Low-Token Thinking Config |
| **Bot Channel** | LINE Messaging API | v2 | Webhook, HMAC-SHA256, Loading Indicator, Flex Carousels, Postback, Push API, Content API |
| **ORM & Database** | Prisma + `@prisma/adapter-pg` + PostgreSQL | `7.8.0` | Managed PostgreSQL (Supabase) + tuned `pg.Pool` |
| **Storage** | Supabase Storage | — | Public bucket (`gallery`) สำหรับรูปภาพจาก Web Admin & LINE Bot |
| **Auth** | `jose` (JWT) + `bcryptjs` | `6.2` / `3.0` | Stateless signed JWT cookies + hashed passwords |
| **Media Tools** | `sharp` + `exifr` | `0.34` / `7.1` | ย่อภาพ 512px ก่อนส่ง Gemini Vision + อ่าน EXIF (วันที่/GPS) |

---

## 5. สถาปัตยกรรมระบบ (Architecture & Data Flow)

```text
  ┌──────────────────────────────────┐         ┌────────────────────────────────────────────┐
  │       Client Browser (TH/EN)     │         │           LINE Official Account            │
  │ • 5x 3D ASCII Holograms (60 FPS) │         │  • พิมพ์คำสั่ง/ส่งรูป/วางลิงก์ GitHub Repo   │
  │ • Reborn BGM Synth (Web Audio)   │         │  • รับ Flex Diff / Carousel + กด Postback   │
  │ • Public AI Assistant Widget     │         │  • รับ Flex Card แจ้งเตือน Lead จากลูกค้า    │
  └────┬──────────┬──────────┬───────┘         └──────────────┬───────────────▲─────────────┘
       │          │          │                                │ Webhook POST  │ Push API
Public │   Chat   │   Admin  │                                ▼               │ (Lead)
(ISR)  │  (R/O)   │ (Dynamic)│                 ┌──────────────────────────────┴─────────────┐
       ▼          ▼          ▼                 │      /api/line/webhook (Node.js, 30s)      │
┌──────────┐ ┌──────────┐ ┌──────────────┐     │ • Verify HMAC-SHA256 + Admin Allowlist     │
│ Edge CDN │ │/api/     │ │ Next.js 16   │     │ • Fast-Path Commands (/projects /blocks..) │
│ (ISR 5m) │ │assistant │ │ src/proxy.ts │     └──────────┬──────────────────────┬──────────┘
└────┬─────┘ │(Rate Lim)│ └──────┬───────┘                │ AI / GitHub / Photo  │ Postback
     │       │(FAQ Cache│        │                        ▼                      ▼
     │       │ 0-LLM)   │        │             ┌─────────────────────┐ ┌────────────────────┐
     │       └────┬─────┘        │             │ src/lib/gemini.ts   │ │ line/executor.ts   │
     │            │ Read-Only    │             │ • 7-Model Fallback  │ │ • Atomic Claim     │
     │            │ (NO Prisma)  │             │   (429 + 503)       │ │ • Full CRUD (6 tbl)│
     ▼            ▼              ▼             │ • Thinking=0/min    │ │ • revalidateTag    │
┌────────────────────┐  ┌──────────────────┐   │ • Scoped DB Context │ │   ({ expire: 0 })  │
│  src/lib/queries   │  │ Admin Server     │   │ • sharp 512px Vision│ │ • Cleanup Storage  │
│  unstable_cache +  │◄─┤ Actions +        │   └──────────┬──────────┘ └─────────┬──────────┘
│  DB Fallback       │  │ requireAdmin()   │              ▼                      │
└─────────┬──────────┘  └────────┬─────────┘   ┌─────────────────────┐           │
          │                      │             │ LinePendingAction   │◄──────────┘
          │                      │             │ (Draft / Edit Focus)│
          └──────────────────────┴─────────────┴──────────┬──────────┘
                                                          ▼
                          ┌────────────────────────────────────────────────────────┐
                          │      Prisma 7 + @prisma/adapter-pg (pg.Pool max:5)     │
                          │     PostgreSQL & Storage Bucket "gallery" (Supabase)   │
                          └────────────────────────────────────────────────────────┘
```

---

## 6. โครงสร้างไฟล์ (Project Structure)

```text
Promptfolio-Line-Admin/
├── .env.example                       # เทมเพลต Environment Variables ครบทุกส่วน
├── AGENTS.md                          # กฎ Guardrails สำหรับ AI Agent ในโปรเจกต์
├── docs/
│   ├── incident-report.md             # บันทึกเหตุการณ์ Error & แนวทางป้องกัน (Login/DB/JSON)
│   └── ...
├── prisma/
│   ├── schema.prisma                  # 8 Models (รวม LinePendingAction) + @@index
│   └── seed.ts                        # ข้อมูลเริ่มต้นสำหรับ dev/testing
├── scripts/
│   └── create-admin.ts                # CLI script สร้าง/รีเซ็ตบัญชี Admin
├── next.config.ts                     # AVIF/WebP, optimizePackageImports, bodySizeLimit, remotePatterns
├── prisma.config.ts                   # Prisma 7 datasource & seed config
└── src/
    ├── proxy.ts                       # Next.js 16 Proxy ป้องกัน /admin/*
    ├── lib/
    │   ├── db.ts                      # Prisma 7 singleton + tuned pg.Pool (max: 5)
    │   ├── queries.ts                 # Cached public queries (CACHE_TAGS) + graceful DB fallback
    │   ├── gemini.ts                  # 7-Model Gemini Fallback (429 + 503) + Thinking Config
    │   ├── reborn-lofi-engine.ts      # Web Audio API Felt Piano/Music-Box & Cozy Lo-Fi Synth + Stereo Reverb
    │   ├── auth.ts / session.ts       # bcrypt + JWT (jose) + requireAdmin()
    │   ├── i18n.ts                    # พจนานุกรมภาษา TH / EN แบบ Type-safe
    │   ├── projects.ts                # ProjectStatus type & status badge config
    │   ├── profile-defaults.ts        # ค่า fallback ของ Profile
    │   ├── admin-styles.ts            # Shared Warm Minimal Tailwind tokens สำหรับ Admin UI
    │   ├── holograms/                 # ── 5 Custom 7,200-pt 3D ASCII Holograms ──
    │   │   ├── types.ts
    │   │   ├── reborn.ts              # Default: Tsuna Hyper Dying Will
    │   │   ├── naruto.ts              # Naruto + Rasengan
    │   │   ├── manutd.ts              # Manchester United Crest
    │   │   ├── eagles.ts              # Philadelphia Eagles Emblem
    │   │   └── dnd.ts                 # D&D Dragon & D20
    │   └── line/                      # ── LINE Remote Admin (Full CMS v2) ──
    │       ├── types.ts               # Webhook, Full CRUD Draft, Diff & Edit Focus types
    │       ├── client.ts              # HMAC verify, allowlist, loading, reply, pushToLineAdmins, download
    │       ├── ai.ts                  # Dynamic Context Scoping, Zero-LLM Fast-Path, Output.object, Vision sharp resize
    │       ├── github.ts              # GitHub REST API Repo + README Fetcher สำหรับ Auto Case Study
    │       ├── executor.ts            # Pending Draft / Edit Focus, EXIF, Supabase Upload/Cleanup, Atomic CRUD
    │       └── flex.ts                # Warm Minimal Flex Cards (Diff, Carousels, Lead Inquiry, Help) + safeText
    ├── components/
    │   ├── AsciiHologram3D.tsx        # 3D ASCII Canvas Engine (5 morphable holograms)
    │   ├── PortfolioAssistant.tsx     # Public AI Portfolio Assistant Drawer (มุมล่างขวา)
    │   ├── RebornMusicPlayer.tsx      # Reborn Dying Will Sky Flame BGM Player (มุมล่างซ้าย)
    │   ├── MarkdownArticle.tsx        # Markdown Case Study Renderer สำหรับหน้าโปรเจกต์
    │   ├── AdminUI.tsx / AdminNavbar.tsx # Warm Minimal Admin UI Components
    │   ├── LanguageProvider.tsx / T.tsx
    │   ├── MotionProvider.tsx / motion-features.ts
    │   ├── Navbar.tsx / Footer.tsx / ScrollProgress.tsx
    │   ├── DynamicPhotoSlideshow.tsx / PhotoSlideshow.tsx / PhotoGallery.tsx
    │   ├── ProjectsShowcase.tsx / ProjectCard.tsx / BlocksBrowser.tsx
    │   └── SpotlightCard.tsx / KineticRole.tsx / FadeUp.tsx / StaggerGrid.tsx / CountUp.tsx
    └── app/
        ├── layout.tsx                 # RootLayout + Metadata + Providers + Assistant + Reborn BGM
        ├── globals.css                # Warm beige tokens, Flame keyframes, A4 @media print
        ├── page.tsx                   # หน้าแรก (ISR 5m)
        ├── opengraph-image.tsx / apple-icon.tsx / icon.svg / sitemap.ts / robots.ts
        ├── projects/ (page.tsx, [id]/page.tsx)
        ├── about/page.tsx             # ประวัติ, Timeline, Skills, Lightbox Gallery
        ├── blocks/page.tsx            # โน้ตและบันทึกความรู้
        ├── resume/ (page.tsx, ResumeToolbar.tsx) # Dynamic Printable Resume (ISR 5m)
        ├── login/ (page.tsx, LoginForm.tsx, actions.ts)
        ├── PKSign/ (page.tsx, RegisterForm.tsx, actions.ts)
        ├── api/
        │   ├── assistant/route.ts     # POST: Read-Only Public AI Assistant + FAQ Cache + LINE Lead Push
        │   ├── auth/ (login, logout, me)
        │   └── line/webhook/route.ts  # GET (Health Probe) + POST (LINE Full CMS v2 Webhook)
        └── admin/                     # Warm Minimal Web Admin Dashboard (force-dynamic)
            ├── layout.tsx
            ├── page.tsx + overview-client.tsx
            ├── projects/ (page.tsx, projects-client.tsx, actions.ts)
            ├── blocks/   (page.tsx, blocks-client.tsx, actions.ts)
            └── about/    (page.tsx, about-client.tsx, actions.ts)
```

---

## 7. ระบบ LINE Remote Admin (Full CMS v2)

### 7.1 คำสั่งลัด Fast-Path (0 โทเค่น — ตอบกลับทันที)

| คำสั่ง | การทำงาน |
|---|---|
| `/id`, `whoami`, `myid` | แสดง `LINE User ID` (`U...`) และตรวจสถานะสิทธิ์ Admin (ใช้ตอนตั้งค่า) |
| `/help`, `help`, `คำสั่ง` | แสดง Flex Card คู่มือและตัวอย่างคำสั่งทั้งหมด |
| `/projects`, `ดูโปรเจกต์` | เปิด **Flex Carousel โปรเจกต์ทั้งหมด** พร้อมปุ่มแก้ไข (Edit Focus), สลับ Featured และลบ |
| `/blocks`, `ดูโน้ต` | เปิด **Flex Carousel โน้ตล่าสุด** พร้อมปุ่มแก้ไขและลบ |
| `/photos`, `ดูรูป` | เปิด **Flex Carousel รูปภาพล่าสุด** พร้อมปุ่มแก้ไข, สลับ Slideshow และลบ |
| `/about`, `ดูโปรไฟล์` | แสดงภาพรวม Profile, Skills และ Experience ปัจจุบัน |
| `เพิ่มสกิล <ชื่อ> ในหมวด <หมวด>` / `ลบสกิล <ชื่อ> ออกจาก <หมวด>` | **Zero-LLM Fast-Path** — สร้าง Draft Diff Flex Card ให้กดยืนยันได้ทันทีโดยไม่เรียก Gemini (0 tokens) |

### 7.2 คำสั่งภาษาธรรมชาติ Full CRUD + GitHub Auto Case Study

| หมวดข้อมูล | ตัวอย่างคำสั่งที่พิมพ์ใน LINE ได้จริง |
|---|---|
| **GitHub Auto Case Study** | *"เพิ่มโปรเจกต์จาก https://github.com/Phonlatat/V-Rent"* — ดึงข้อมูล Repo + README มาเขียน Case Study Markdown (`Overview`, `Key Features`, `Architecture & Tech Stack`) อัตโนมัติ |
| **Projects (CRUD)** | *"เพิ่มโปรเจกต์ AI Expense Tracker ..."*, *"เปลี่ยนสถานะ V-Rent เป็น completed แล้วเพิ่มแท็ก Redis"*, *"ลบโปรเจกต์ ..."* |
| **Blocks / Notes (CRUD)** | *"จดโน้ต วันนี้ทำระบบ Token Saving เสร็จแล้ว"*, *"แก้โน้ตล่าสุดให้กระชับขึ้น"*, *"ลบโน้ตล่าสุด"* |
| **Profile & Skills & Experience** | *"เปลี่ยน Bio เป็น ..."*, *"เพิ่มประสบการณ์การทำงานตำแหน่ง ..."*, *"เพิ่มสกิล Docker ในหมวด DevOps"* |
| **Photos (Vision + EXIF)** | ส่งรูปเข้าแชต LINE → ย่อภาพ 512px ส่ง Gemini Vision สร้าง `caption` + `alt` + อัปโหลดรูปความละเอียดเต็มพักไว้ใน Supabase Storage → เลือกเผยแพร่ลง Gallery หรือ Slideshow |
| **Edit Focus & Draft Editing** | กดปุ่ม **"แก้ไข"** บนการ์ด Carousel เพื่อเข้าโหมด Edit Focus แล้วพิมพ์สั่งแก้เฉพาะรายการนั้นได้ต่อเนื่อง หรือพิมพ์แก้ Draft ที่ค้างอยู่ก่อนกดยืนยัน |

### 7.3 ความปลอดภัยและความเสถียรของ LINE Webhook
- **HMAC-SHA256 Verification** (`crypto.timingSafeEqual`) + **Admin Allowlist** (`LINE_ADMIN_USER_ID`) ครบทุก event (`text`, `image`, `postback`)
- **Atomic Claim & Rollback**: ป้องกันการกดยืนยันซ้ำ (double-tap) และคืนสถานะ `pending` หากเขียน DB ล้มเหลว
- **Orphan Storage Cleanup**: ลบไฟล์รูปชั่วคราวออกจาก Supabase Storage อัตโนมัติเมื่อกดยกเลิกหรือหมดอายุ 30 นาที
- **Flex Safety (`safeText`)**: ป้องกันข้อความว่าง `""` ใน LINE Flex Message ที่ทำให้เกิด HTTP 400

---

## 8. Public AI Assistant, Security & Token Optimization

### 8.1 ความปลอดภัยของ Public AI Assistant (`/api/assistant`)
- **Strictly Read-Only by Architecture**: ไฟล์ [`src/app/api/assistant/route.ts`](src/app/api/assistant/route.ts) **ไม่ได้ import `db` (Prisma) หรือ `executor.ts` เลย** อ่านข้อมูลได้เฉพาะจาก `getCached*` ใน `src/lib/queries.ts` เท่านั้น จึงไม่มีทางแก้ไข/ลบข้อมูลในฐานข้อมูลหรือเข้าถึง `AdminUser` / `LinePendingAction` ได้ แม้จะมี Prompt Injection
- **Dual Per-IP Rate Limiter**:
  - แชตทั่วไป: สูงสุด **20 ข้อความ / 5 นาที / IP**
  - ส่ง Lead Notification เข้า LINE: สูงสุด **2 ครั้ง / 30 นาที / IP** (ต้องมีชื่อ, ช่องทางติดต่อ และสรุปงานครบทั้ง 3 อย่างก่อนส่ง)

### 8.2 ระบบ Multi-Model Fallback 7 โมเดล ([`src/lib/gemini.ts`](src/lib/gemini.ts))
- จัดลำดับโมเดลจาก **เสถียร + ประหยัดโทเค่นสุด → ลดหลั่นข้าม Pool อิสระ**:
  1. `gemini-2.5-flash-lite` *(ค่าเริ่มต้น — GA เสถียร, โควตาฟรีสูง, `thinkingBudget: 0`)*
  2. `gemini-3.5-flash-lite` *(`thinkingLevel: "minimal"`)*
  3. `gemini-3.1-flash-lite-preview`
  4. `gemini-2.5-flash` *(`thinkingBudget: 0`)*
  5. `gemini-3.5-flash`
  6. `gemini-3-flash-preview`
  7. `gemini-3.6-flash`
- สลับโมเดลสำรองอัตโนมัติทันที (`maxRetries: 0`) เมื่อเจอทั้ง **429 Quota/Rate Limit**, **503 High Demand / Overloaded**, และ **404 Model Not Found** และจะกลับมาเริ่มใช้ตัวแรกใหม่โดยอัตโนมัติในทุกคำขอเมื่อโควตารีเซ็ต

### 8.3 ระบบประหยัดโทเค่น 4 ชั้น (4-Layer Token Saving)
1. **Dynamic Context Scoping + README Cleaning**: บอท LINE โหลดเฉพาะตารางที่เกี่ยวกับคำสั่ง (หรือเฉพาะรายการเดียวใน Edit Focus Mode / Draft ปัจจุบัน) และตัด badges/HTML/รูปภาพออกจาก GitHub README ลด Input Tokens ลง **60–90%**
2. **Zero-LLM Fast-Path + 10-Min FAQ Cache**:
   - คำสั่งเพิ่ม/ลบสกิลใน LINE และ Quick Prompts / คำถามยอดฮิตใน Public Assistant ตอบทันทีจาก DB Cache (**0 tokens**)
   - แคชคำถามเดี่ยวที่ซ้ำกันใน Public Assistant นาน 10 นาที (สูงสุด 60 รายการ)
3. **Hidden Thinking Control + Caps + Prompt Caching Order**:
   - ปิด/ลด hidden thinking tokens (`thinkingBudget: 0` / `thinkingLevel: "minimal"`)
   - จำกัดประวัติแชตหน้าเว็บไว้ที่ 6 ข้อความล่าสุด (`slice(-6)`) และจำกัด `maxOutputTokens` (LINE = `900`, GitHub Case Study = `1300`, Public Assistant = `420`, Photo Vision = `160`)
   - วาง Static System Rules / ข้อมูล Portfolio ไว้ด้านบนสุดเพื่อใช้ประโยชน์จาก **Gemini Implicit Prompt Caching**
4. **Vision Image Downscaling (`sharp`)**: ย่อรูปที่ส่งจาก LINE เหลือสูงสุด `512×512` JPEG (quality 70) เฉพาะตอนส่งให้ Gemini Vision วิเคราะห์แคปชัน

---

## 9. เจาะลึกเทคนิคสำคัญสำหรับศึกษาต่อ (Engineering Deep Dive)

- **Static/ISR Unlock on Vercel Edge**: `RootLayout` ไม่แตะ `cookies()` โดยให้ `Navbar` ตรวจสถานะล็อกอินผ่าน `/api/auth/me` ทำให้ `/`, `/projects`, `/about`, `/blocks` และ `/resume` เป็น **Static/ISR (5m)** เต็มรูปแบบ
- **Multi-Layer Caching + Read-Your-Own-Writes**: Web Admin ใช้ `updateTag(...)` (Next.js 16) ส่วน LINE Webhook Route Handler ใช้ `revalidateTag(..., { expire: 0 })` + `revalidatePath(...)` เพื่อให้หน้าเว็บจริงอัปเดตทันทีหลังบันทึก
- **Gemini-Safe Structured Output**: ใช้ `generateText` คู่กับ `Output.object({ schema })` แทน Multi-Step `tools` ที่มักเจอ JSON Schema incompatibility บน `@ai-sdk/google`
- **60 FPS TypedArray 3D ASCII Canvas**: ใช้ `Float32Array` / `Uint8Array` Z-buffer สำหรับจุด 7,200 จุดที่ morph ระหว่างทั้ง 5 ฮอโลแกรมได้ลื่นไหล และหยุด loop อัตโนมัติเมื่อพ้นจอ (`IntersectionObserver`) หรือสลับแท็บ
- **Zero-Asset Studio Web Audio Synth**: สร้าง Stereo Studio Hall Impulse Response (`ConvolverNode`) และสังเคราะห์เสียง Felt Piano + Music Box / Cozy Rhodes ด้วย Pure Sine Harmonics + Stereo Panning แบบ 0 KB ไฟล์เสียง และใช้ `useSyncExternalStore` ใน React 19 เพื่อให้ SSR ตรง 100%

---

## 10. โครงสร้างฐานข้อมูล (Database Schema)

กำหนดไว้ใน [`prisma/schema.prisma`](prisma/schema.prisma) (**8 Models**):

| Model | หน้าที่ | Indexes |
|---|---|---|
| `Project` | โปรเจกต์ (title, description, longDescription Markdown, tags, status, featured, links) | `createdAt DESC`, `status`, `featured` |
| `Block` | โน้ตและบันทึกความรู้ (tag, date, title, body) | `createdAt DESC` |
| `Profile` | ข้อมูลส่วนตัวแบบ singleton (`id = "singleton"`) | PK |
| `SkillGroup` | หมวดหมู่ทักษะและรายการทักษะ (`items: String[]`) | PK |
| `Experience` | ประวัติการทำงานเรียงตาม `order` | `order` |
| `Photo` | รูปภาพ Gallery & Slideshow (`inSlideshow`, `order`) | `(inSlideshow, order)`, `order` |
| `AdminUser` | บัญชีผู้ดูแลระบบฝั่งเว็บ (`username` unique, `passwordHash` bcrypt) | `username` |
| `LinePendingAction` | เก็บ Draft ชั่วคราว & สถานะ Edit Focus ของ LINE Bot (TTL 30 นาที) | `(lineUserId, status, createdAt DESC)`, `expiresAt` |

---

## 11. เส้นทางทั้งหมด (Routes & API Reference)

| Route | Type | คำอธิบาย |
|---|---|---|
| `/` | Static / ISR (5m) | หน้าแรก (Hero + 5x 3D ASCII Holograms, Tech Marquee, Stats, Capabilities, Featured, Slideshow) |
| `/projects` | Static / ISR (5m) | รวมโปรเจกต์ทั้งหมด พร้อมค้นหา + กรองสถานะ + กรอง Tech Stack |
| `/projects/[id]` | ISR (5m) | หน้ารายละเอียดโปรเจกต์ + Markdown Case Study + Dynamic OpenGraph metadata |
| `/about` | Static / ISR (5m) | ประวัติ, Timeline ประสบการณ์, Skills, Lightbox Gallery, ช่องทางติดต่อ |
| `/blocks` | Static / ISR (5m) | โน้ตและบันทึกความรู้ พร้อมตัวกรอง Tag |
| `/resume` | Static / ISR (5m) | Dynamic Printable Resume (A4 Print CSS + PDF Export Toolbar) |
| `/login` | Static | หน้าเข้าสู่ระบบผู้ดูแล |
| `/PKSign` | Dynamic | ตั้งค่าบัญชี Admin ครั้งแรก (ปิดตัวเองอัตโนมัติหลังมี Admin แล้ว) |
| `/admin`, `/admin/*` | Dynamic (Protected) | Warm Minimal Web Dashboard จัดการ Projects, Blocks, About & Photos |
| `/api/assistant` | API (`POST`) | Public Read-Only AI Portfolio Assistant + FAQ Cache + LINE Lead Push |
| `/api/auth/login`, `logout`, `me` | API | ระบบยืนยันตัวตน JWT `httpOnly` cookie |
| `/api/line/webhook` | API (`GET`, `POST`) | Health & Config Probe (`GET`) + LINE Full CMS v2 Webhook (`POST`) |
| `/opengraph-image`, `/sitemap.xml`, `/robots.txt` | Static SEO | การ์ดพรีวิวโซเชียลและไฟล์สำหรับ Search Engine |

---

## 12. การติดตั้งและรันบนเครื่อง (Local Setup)

### 1. ติดตั้ง Dependencies
```bash
git clone https://github.com/Phonlatat/Promptfolio-Line-Admin.git
cd Promptfolio-Line-Admin
npm install
```
> `package.json` มี `"postinstall": "prisma generate"` ซึ่งจะสร้าง Prisma Client ให้อัตโนมัติหลัง `npm install`

### 2. สร้างไฟล์ `.env.local` ที่ Root ของโปรเจกต์
คัดลอกจาก [`.env.example`](.env.example) แล้วเติมค่าจริง:

```env
# PostgreSQL (Supabase)
DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres"

# Supabase Storage (public bucket: "gallery")
SUPABASE_URL="https://[ref].supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"

# Authentication (จำเป็นสำหรับ Production)
JWT_SECRET="replace-with-a-long-random-32+-char-secret"
ADMIN_NAME="H2o"

# Optional: URL ของเว็บจริงสำหรับ OpenGraph, Sitemap และลิงก์ตอบกลับใน LINE
NEXT_PUBLIC_SITE_URL="https://your-domain.vercel.app"

# LINE Bot Remote Admin (Messaging API)
LINE_CHANNEL_SECRET="your-line-channel-secret"
LINE_CHANNEL_ACCESS_TOKEN="your-line-channel-access-token"
# พิมพ์ "/id" ส่งหาบอทหลังผูก Webhook เพื่อดู LINE User ID (ใส่หลายคนคั่นด้วย ,)
LINE_ADMIN_USER_ID="Uxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

# Gemini AI (Google AI Studio — https://aistudio.google.com/apikey)
GOOGLE_GENERATIVE_AI_API_KEY="your-google-ai-studio-api-key"
# Optional: override โมเดลหลัก (ค่าเริ่มต้น: gemini-2.5-flash-lite พร้อม Auto Fallback 7 โมเดล)
# GEMINI_MODEL="gemini-2.5-flash-lite"
```
> **หมายเหตุ**: หากยังไม่ได้ตั้ง `.env.local` หน้า Public + 3D ASCII Holograms + Reborn BGM จะยังรันได้ปกติด้วยข้อมูล fallback แต่การล็อกอิน `/admin` จำเป็นต้องมี `DATABASE_URL` (ดูรายละเอียดเพิ่มเติมใน [`docs/incident-report.md`](docs/incident-report.md))

### 3. ซิงก์ Schema และสร้างบัญชี Admin
```bash
npx prisma db push
npm run create-admin
```

### 4. รัน Development Server
```bash
npm run dev
```
เปิดเบราว์เซอร์ไปที่ [http://localhost:3000](http://localhost:3000)

---

## 13. คำสั่งที่ใช้บ่อย & Deployment (Vercel)

```bash
npm run dev            # รัน dev server (Turbopack)
npm run build          # prisma generate + next build สำหรับ production
npm run start          # รัน production server หลัง build
npm run lint           # ตรวจสอบโค้ดด้วย ESLint
npx tsc --noEmit       # ตรวจสอบ TypeScript ทั้งโปรเจกต์
npm run create-admin   # สร้างหรืออัปเดตบัญชี Web Admin
npx prisma db push     # อัปเดต schema & indexes ขึ้นฐานข้อมูล
npx prisma studio      # เปิด GUI จัดการข้อมูลใน DB
```

### Checklist ก่อน Deploy ขึ้น Vercel
1. ตั้ง Environment Variables ให้ครบใน Vercel Project Settings (`DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, `ADMIN_NAME`, `NEXT_PUBLIC_SITE_URL`, `LINE_CHANNEL_SECRET`, `LINE_CHANNEL_ACCESS_TOKEN`, `LINE_ADMIN_USER_ID`, `GOOGLE_GENERATIVE_AI_API_KEY`)
2. *(แนะนำ)* ไม่ต้องตั้ง `GEMINI_MODEL` (หรือตั้งเป็น `gemini-2.5-flash-lite`) เพื่อให้ระบบใช้ลำดับ Multi-Model Fallback ที่เสถียรและประหยัดโทเค่นที่สุดโดยอัตโนมัติ
3. ตรวจสอบว่ามี public storage bucket ชื่อ `gallery` ใน Supabase Storage และรัน `npx prisma db push` กับฐานข้อมูล production เรียบร้อยแล้ว
4. ตรวจสอบ `GET https://your-domain.vercel.app/api/line/webhook` ว่าทุกค่าใน `configured` เป็น `true`
5. ตั้ง Webhook URL บน LINE Developers Console เป็น `https://your-domain.vercel.app/api/line/webhook`, กด **Verify**, เปิด **Use webhook**, และปิด Auto-reply messages

---

*Built with care by Phonlatat (H2o) — Next.js 16 · React 19 · Prisma 7 · Tailwind CSS v4 · Vercel AI SDK (Gemini) · LINE Messaging API · Web Audio API*
