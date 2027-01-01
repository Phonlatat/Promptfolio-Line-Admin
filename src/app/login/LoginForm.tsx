"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const username = form.get("id") as string;
    const password = form.get("password") as string;

    startTransition(async () => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (res.ok) {
        router.push("/admin");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "เกิดข้อผิดพลาด กรุณาลองใหม่");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="id" className="mb-1.5 block text-xs font-medium text-stone-600">
          Username
        </label>
        <input
          id="id"
          name="id"
          required
          autoComplete="username"
          className="w-full rounded-xl border border-[#dfd6c5] bg-[#f6f2ea] px-4 py-3 text-sm text-stone-900 outline-none transition-all focus:border-stone-500 focus:bg-white focus:ring-2 focus:ring-stone-200"
        />
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-stone-600">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-xl border border-[#dfd6c5] bg-[#f6f2ea] px-4 py-3 text-sm text-stone-900 outline-none transition-all focus:border-stone-500 focus:bg-white focus:ring-2 focus:ring-stone-200"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="mt-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-medium text-[#f6f2ea] transition-colors hover:bg-stone-800 disabled:opacity-50"
      >
        {isPending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
