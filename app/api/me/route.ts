import { NextResponse } from "next/server";
import { cfg } from "@/lib/config";
import { fail } from "@/lib/http";
import { graph } from "@/lib/ig";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    cfg();
    const s = await getSession();
    if (!s) return NextResponse.json({ loggedIn: false });

    const me = await graph(`/${s.ig}`, { fields: "id,username,name,profile_picture_url,media_count" }, s.t);
    return NextResponse.json({
      loggedIn: true,
      user: {
        id: String(me.id ?? s.ig),
        username: String(me.username ?? ""),
        name: me.name ? String(me.name) : "",
        picture: me.profile_picture_url ? String(me.profile_picture_url) : "",
        accountType: "",
        mediaCount: Number(me.media_count ?? 0),
      },
    });
  } catch (e) {
    return fail(e);
  }
}
