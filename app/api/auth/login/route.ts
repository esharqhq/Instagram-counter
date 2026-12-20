import crypto from "crypto";
import { NextResponse } from "next/server";
import { cfg, SCOPES } from "@/lib/config";
import { fail } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const c = cfg();
    const state = crypto.randomBytes(16).toString("hex");
    const u = new URL("https://www.instagram.com/oauth/authorize");
    u.searchParams.set("client_id", c.appId);
    u.searchParams.set("redirect_uri", c.redirect);
    u.searchParams.set("response_type", "code");
    u.searchParams.set("scope", SCOPES);
    u.searchParams.set("state", state);

    const res = NextResponse.redirect(u);
    res.cookies.set("ig_state", state, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
    return res;
  } catch (e) {
    return fail(e);
  }
}
