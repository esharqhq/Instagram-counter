import { NextResponse } from "next/server";
import { cfg } from "@/lib/config";
import { fail } from "@/lib/http";
import { ig, refresh } from "@/lib/ig";
import { getSession, setSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export async function GET() {
  try {
    cfg();
    const s = await getSession();
    if (!s) return NextResponse.json({ loggedIn: false });

    // Long-lived token 60 kun yashaydi. 3 kundan eski bo'lsa, yangilab qo'yamiz.
    let session = s;
    if (Date.now() - s.iat > 3 * DAY) {
      try {
        session = { ...s, t: await refresh(s.t), iat: Date.now() };
      } catch (e) {
        console.error("Token yangilanmadi", e);
      }
    }

    const me = await ig("/me", { fields: "user_id,username,name,profile_picture_url,account_type,media_count" }, session.t);
    const res = NextResponse.json({
      loggedIn: true,
      user: {
        id: String(me.user_id ?? me.id ?? ""),
        username: String(me.username ?? ""),
        name: me.name ? String(me.name) : "",
        picture: me.profile_picture_url ? String(me.profile_picture_url) : "",
        accountType: me.account_type ? String(me.account_type) : "",
        mediaCount: Number(me.media_count ?? 0),
      },
    });
    if (session !== s) setSession(res, session);
    return res;
  } catch (e) {
    return fail(e);
  }
}
