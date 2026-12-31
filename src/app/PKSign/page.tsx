import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import RegisterForm from "./RegisterForm";

export const dynamic = "force-dynamic";

export default async function PKSignPage() {
  const existing = await db.adminUser.count();
  if (existing > 0) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] p-8 shadow-[0_16px_40px_-20px_rgba(28,25,23,0.12)]">
        <div className="mb-8">
          <span className="rounded-md bg-amber-900/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber-900">
            First Setup
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-stone-900">
            สร้างบัญชี Admin
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            ตั้งค่าครั้งแรก — หน้านี้จะถูกปิดทันทีหลังสร้างบัญชีสำเร็จ
          </p>
        </div>
        <RegisterForm />
      </div>
    </div>
  );
}
