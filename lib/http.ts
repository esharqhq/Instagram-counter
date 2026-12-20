import { NextResponse } from "next/server";
import { ConfigError } from "./config";
import { IgError } from "./ig";
import { clearSession } from "./session";

export function fail(e: unknown) {
  if (e instanceof ConfigError) {
    return NextResponse.json({ error: e.message, kind: "config" }, { status: 500 });
  }
  if (e instanceof IgError) {
    if (e.authFailed) {
      const res = NextResponse.json({ error: "Kirish muddati tugagan. Qayta kiring.", kind: "auth" }, { status: 401 });
      clearSession(res);
      return res;
    }
    return NextResponse.json({ error: e.message, kind: "instagram" }, { status: 502 });
  }
  console.error(e);
  return NextResponse.json({ error: "Kutilmagan xato yuz berdi", kind: "server" }, { status: 500 });
}

export const unauth = () => NextResponse.json({ error: "Avval Instagram bilan kiring", kind: "auth" }, { status: 401 });
