# Incident Report & Engineering Postmortem — Promptfolio

เอกสารบันทึกรายละเอียดปัญหาที่เกิดขึ้น สาเหตุเชิงลึก (Root Cause), วิธีแก้ไข, และแนวทางป้องกันไม่ให้เกิดซ้ำ — จัดทำไว้เพื่อการศึกษาทบทวนและให้ AI Agent อ่านเป็นบริบทก่อนแก้ไขโค้ดในโปรเจกต์นี้

---

## สรุปเหตุการณ์ทั้งหมด (Summary)

| ID | อาการที่พบ | สาเหตุหลัก (Root Cause) | สถานะ |
|---|---|---|---|
| **INC-01** | ย้ายโปรเจกต์ออกนอก OneDrive แล้ว แต่ยังรัน `npm` ไม่ได้ | Windows PowerShell `ExecutionPolicy` ทุก Scope เป็น `Undefined` (ค่าเริ่มต้นคือ `Restricted` บล็อกไฟล์ `npm.ps1`) | แก้ไขแล้ว |
| **INC-02** | Login `/api/auth/login` คืน HTTP 500 `PrismaClientKnownRequestError` (`code: 'ECONNREFUSED'`) | ไม่มีไฟล์ `.env` / `.env.local` ในโฟลเดอร์โปรเจกต์ใหม่ ทำให้ `process.env.DATABASE_URL` เป็น `undefined` และ `pg.Pool` เชื่อมต่อไปที่ `localhost:5432` แทน Supabase | รอวาง `.env` + ปรับ error handling แล้ว |
| **INC-03** | Browser ขึ้น `Uncaught SyntaxError: Failed to execute 'json' on 'Response': Unexpected end of JSON input` ที่ `LoginForm.tsx` | `/api/auth/login/route.ts` ไม่มี `try/catch` จึงคืน 500 แบบ body ว่าง และ `LoginForm.tsx` เรียก `await res.json()` โดยไม่ดัก error | แก้ไขแล้ว |
| **INC-04** | ดีไซน์หน้า `/admin/*` ไม่เข้ากับหน้าเว็บไซต์หลัก | หน้า `/admin` ถูกทิ้งไว้ในธีมเก่า (`bg-stone-50`, `AdminNavbar` สีดำทึบ, `motion` แทน `m`) ขณะที่หน้าสาธารณะและ `/login` ใช้ธีม Warm Minimal Beige (`#f6f2ea` / `#fbf9f5`) | Redesign แล้ว |

---

## INC-01: รัน `npm` ไม่ได้ใน Windows PowerShell (`npm.ps1 cannot be loaded`)

### อาการ (Symptom)
```text
npm : File C:\Program Files\nodejs\npm.ps1 cannot be loaded
because running scripts is disabled on this system.
    + CategoryInfo          : SecurityError: (:) [], PSSecurityException
    + FullyQualifiedErrorId : UnauthorizedAccess
```

### สาเหตุเชิงลึก (Root Cause)
- ปัญหานี้ **ไม่ได้เกิดจาก OneDrive** แต่เกิดจากนโยบายความปลอดภัยของ Windows PowerShell
- เมื่อพิมพ์คำสั่ง `npm` ใน PowerShell ระบบจะเลือกเรียก `C:\Program Files\nodejs\npm.ps1` ก่อน `npm.cmd`
- เครื่องนี้มีค่า `Get-ExecutionPolicy -List` เป็น `Undefined` ทุก Scope ซึ่งค่าเริ่มต้นของ Windows คือ `Restricted` (ห้ามรันสคริปต์ `.ps1` ทุกชนิด)

### วิธีแก้ไข (Resolution)
รันคำสั่งตั้งค่า ExecutionPolicy สำหรับผู้ใช้ปัจจุบันครั้งเดียว:
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned -Force
```
*(ทางเลือกชั่วคราวโดยไม่เปลี่ยน Policy: ใช้ `npm.cmd` แทน `npm` หรือรันใน Command Prompt / Git Bash)*

### แนวทางป้องกัน
- เมื่อย้ายเครื่องหรือลง Windows ใหม่ ให้ตรวจสอบ `Get-ExecutionPolicy -List` และทดสอบ `npm -v` ก่อนเริ่มงาน

---

## INC-02: Login พังด้วย `PrismaClientKnownRequestError` (`code: 'ECONNREFUSED'`)

### อาการ (Symptom)
```text
Error [PrismaClientKnownRequestError]:
Invalid db.adminUser.findUnique() invocation
  at verifyAdminLogin (src/lib/auth.ts:12)
  at POST (src/app/api/auth/login/route.ts:12)
{
  code: 'ECONNREFUSED',
  meta: { modelName: 'AdminUser' },
  clientVersion: '7.8.0'
}
POST /api/auth/login 500
```

### สาเหตุเชิงลึก (Root Cause)
1. ไฟล์ `.env` และ `.env.local` อยู่ใน `.gitignore` จึง **ไม่ติดมากับ Git** และมักตกหล่นเมื่อย้ายหรือ clone โฟลเดอร์โปรเจกต์ใหม่
2. ใน `src/lib/db.ts`:
   ```ts
   const pool = new Pool({
     connectionString: process.env.DATABASE_URL,
     ...
   });
   ```
   เมื่อ `process.env.DATABASE_URL` เป็น `undefined` ไลบรารี `pg` (`node-postgres`) **ไม่โยน error เรื่อง missing env ทันที** แต่จะ fallback ไปใช้ค่า default คือ `127.0.0.1:5432` (PostgreSQL บนเครื่อง local)
3. เนื่องจากเครื่องไม่ได้รัน PostgreSQL local อยู่ (ฐานข้อมูลจริงอยู่บน Supabase) การเชื่อมต่อจึงถูกปฏิเสธทันทีด้วย `ECONNREFUSED`
4. หมายเหตุ: หน้าสาธารณะ (`/`, `/projects`, `/about`, `/blocks`) ยังเปิดดูได้โดยไม่พังเพราะ `src/lib/queries.ts` มี fallback catch ไว้ แต่หน้า `/api/auth/login` ยิงตรงเข้า `db.adminUser.findUnique()` จึงพังทันทีตอนกด Login

### วิธีแก้ไข (Resolution)
1. นำไฟล์ `.env` หรือ `.env.local` จากโฟลเดอร์เดิมมาวางที่ root ของโปรเจกต์ (หรือคัดลอก `.env.example` เป็น `.env` แล้วกรอกค่า หรือรัน `vercel env pull .env.local`)
2. ตัวแปรสำคัญที่ต้องมีเพื่อให้ Login และ Admin ทำงานครบ:
   - `DATABASE_URL` (Supabase Transaction Pooler port `6543`)
   - `DIRECT_URL` (Supabase Direct Connection port `5432` สำหรับ Prisma CLI)
   - `SUPABASE_URL` และ `SUPABASE_SERVICE_ROLE_KEY` (สำหรับอัปโหลด/ลบรูปใน `/admin/about`)
   - `JWT_SECRET` (สำหรับเซ็น session cookie ใน `src/lib/session.ts`)
3. **รีสตาร์ท `npm run dev`** ทุกครั้งหลังสร้างหรือแก้ไฟล์ `.env` และตรวจสอบว่า terminal แสดงบรรทัด `- Environments: .env`

### แนวทางป้องกัน (สำหรับคน & AI)
- ก่อนรัน dev server หรือ debug DB error (`ECONNREFUSED`) ให้ตรวจก่อนเสมอว่ามีไฟล์ `.env` / `.env.local` และ `DATABASE_URL` ถูกโหลดจริงหรือไม่
- ทุก API Route ที่เรียก Prisma ต้องหุ้ม `try/catch` และตรวจ `!process.env.DATABASE_URL` เพื่อคืนข้อความที่บอกสาเหตุชัดเจนแทนการปล่อยให้ crash เป็น 500 ว่าง

---

## INC-03: Browser พังด้วย `Unexpected end of JSON input` ใน `LoginForm.tsx`

### อาการ (Symptom)
```text
[browser] Uncaught SyntaxError: Failed to execute 'json' on 'Response': Unexpected end of JSON input
    at src/app/login/LoginForm.tsx:28:32
```

### สาเหตุเชิงลึก (Root Cause)
- เป็นปัญหาต่อเนื่องจาก INC-02:
  1. `src/app/api/auth/login/route.ts` ไม่มี `try/catch` รอบ `verifyAdminLogin()` เมื่อ Prisma โยน error ออกมา Next.js จึงตอบกลับ HTTP 500 ด้วย body ว่าง (หรือ HTML error page) ไม่ใช่ JSON
  2. ฝั่ง Client ใน `src/app/login/LoginForm.tsx` บรรทัดที่ 28 เรียก `const data = await res.json();` โดยสมมติว่า response จะเป็น JSON เสมอ จึงเกิด `SyntaxError` ทันที และผู้ใช้ไม่เห็นข้อความ error บนหน้าจอ

### วิธีแก้ไข (Resolution)
1. เพิ่ม `try/catch` ใน `src/app/api/auth/login/route.ts` เพื่อคืน `NextResponse.json({ error: ... }, { status: 500 })` เสมอ พร้อมข้อความชัดเจนเมื่อขาด `DATABASE_URL`
2. เปลี่ยนใน `src/app/login/LoginForm.tsx` เป็น:
   ```ts
   const data = await res.json().catch(() => ({}));
   setError(data.error ?? "เกิดข้อผิดพลาด กรุณาลองใหม่");
   ```

### แนวทางป้องกัน (Coding Standard)
- **Server (Route Handlers)**: ทุก Route Handler ที่ติดต่อ DB / External API ต้องมี `try/catch` และส่ง JSON error response ที่มีโครงสร้าง `{ error: string }` เสมอ
- **Client (`fetch`)**: ห้ามเรียก `await res.json()` แบบเปลือยใน branch error ให้ใช้ `.json().catch(() => ({}))` หรือตรวจ `content-type` ก่อนเสมอ

---

## INC-04: หน้า Admin ดีไซน์ไม่เข้าชุดกับหน้าหลัก (Design System Drift)

### อาการ (Symptom)
- หน้าสาธารณะและ `/login` ใช้ธีม **Warm Minimal Software Engineer** (`#f6f2ea` + ลาย dot matrix + การ์ด `#fbf9f5` + ขอบ `#e2dacb`)
- แต่หน้า `/admin/*` เดิมยังใช้ `bg-stone-50` ทับพื้นหลัง, `AdminNavbar` สีดำทึบ `bg-stone-900`, การ์ดขาว `bg-white border-stone-200`, และ import `motion` แทน `m` (ไม่สอดคล้องกับ `<LazyMotion>` ใน `MotionProvider.tsx`)

### วิธีแก้ไข (Resolution)
- รวม Design Tokens ไว้ที่ `src/lib/admin-styles.ts` และคอมโพเนนต์กลางไว้ที่ `src/components/AdminUI.tsx`
- ปรับ `AdminLayout`, `AdminNavbar`, `/admin`, `/admin/projects`, `/admin/blocks`, `/admin/about` ให้ใช้ระบบสีเดียวกันทั้งหมดและใช้ `m` จาก `framer-motion`

### Design Guardrails (สำหรับ AI เมื่อต้องเพิ่ม/แก้หน้า Admin ในอนาคต)
- **ห้ามใส่พื้นหลังทึบ (`bg-white`, `bg-stone-50`) คลุมทั้งหน้า** ใน `src/app/admin/layout.tsx` เพื่อให้พื้นหลัง `#f6f2ea` + dot matrix จาก `globals.css` แสดงต่อเนื่อง
- **ใช้สีมาตรฐานของโปรเจกต์**:
  - Canvas: `#f6f2ea`
  - Surface (Card / Modal): `#fbf9f5` + `border-[#e2dacb]`
  - Recessed / Input / Pill active: `#f6f2ea` / `#efe9dd` + `border-[#dfd6c5]`
  - Divider: `#ece5d7`
  - Primary CTA: `bg-stone-900 text-[#f6f2ea] hover:bg-stone-800`
  - Accent / Eyebrow: `text-amber-800/80`, `bg-amber-900/10 text-amber-900 border-amber-800/20`
- **Reuse Shared Components**: ใช้ `AdminPageHeader`, `AdminStatCard`, `AdminModal`, `AdminConfirmDeleteModal`, `AdminToast` จาก `src/components/AdminUI.tsx` และ class tokens จาก `src/lib/admin-styles.ts`
- **Animation**: ใช้ `m` จาก `framer-motion` (ห้ามใช้ `motion`) เพราะ `RootLayout` หุ้มด้วย `<LazyMotion>`

---

## Checklist หลังย้ายโฟลเดอร์ / Clone ใหม่ (Quick Verification)

1. [ ] ตรวจสอบ `npm -v` ใน PowerShell (ถ้าติด `npm.ps1` ให้รัน `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`)
2. [ ] ตรวจสอบว่ามีไฟล์ `.env` หรือ `.env.local` ที่ root และมีค่า `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`
3. [ ] รัน `npm install` (จะรัน `postinstall` → `prisma generate` อัตโนมัติ)
4. [ ] รัน `npx tsc --noEmit` และ `npm run lint` ให้ผ่านก่อน deploy
5. [ ] รัน `npm run dev` แล้วเช็กใน terminal ว่ามีบรรทัด `- Environments: .env` ปรากฏขึ้นก่อนทดสอบ Login
