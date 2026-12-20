import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { cfg } from "./config";

/** Instagram token is kept only in an encrypted, httpOnly cookie. Nothing is stored on the server. */
export type Session = { t: string; ig: string; iat: number };

export const COOKIE = "ig_sess";
const MAX_AGE = 90 * 24 * 60 * 60; // 90 kun, keyin qayta kirasiz

const key = () => crypto.createHash("sha256").update(cfg().sessionSecret).digest();

export function seal(s: Session): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(JSON.stringify(s), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]).toString("base64url");
}

export function unseal(v?: string): Session | null {
  if (!v) return null;
  try {
    const b = Buffer.from(v, "base64url");
    const d = crypto.createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const s = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"));
    return s && typeof s.t === "string" && typeof s.ig === "string" ? (s as Session) : null;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return unseal(jar.get(COOKIE)?.value);
}

export function setSession(res: NextResponse, s: Session) {
  res.cookies.set(COOKIE, seal(s), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export function clearSession(res: NextResponse) {
  res.cookies.set(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 });
}
