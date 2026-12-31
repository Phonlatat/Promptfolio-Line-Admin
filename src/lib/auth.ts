import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { db } from "./db";
import { COOKIE_NAME, verifySession } from "./session";

export const ADMIN_NAME = process.env.ADMIN_NAME ?? "Admin";

export async function verifyAdminLogin(
  username: string,
  password: string
): Promise<string | null> {
  const user = await db.adminUser.findUnique({ where: { username } });
  if (!user) return null;
  const valid = await bcrypt.compare(password, user.passwordHash);
  return valid ? user.id : null;
}

/**
 * Defense-in-depth auth guard for mutating Admin Server Actions.
 * Throws if the request does not carry a valid admin session cookie.
 */
export async function requireAdmin(): Promise<{ userId: string }> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value ?? "";
  const session = token ? await verifySession(token) : null;
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}
