import { NextRequest, NextResponse } from "next/server";
import { ADMIN_NAME } from "@/lib/auth";
import { COOKIE_NAME, verifySession } from "@/lib/session";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(COOKIE_NAME)?.value ?? "";
  const session = token ? await verifySession(token) : null;
  return NextResponse.json(
    { username: session ? ADMIN_NAME : null },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
