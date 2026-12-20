import { NextRequest, NextResponse } from "next/server";
import { fail, unauth } from "@/lib/http";
import { graph } from "@/lib/ig";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const FIELDS = "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,comments_count";

export async function GET(req: NextRequest) {
  try {
    const s = await getSession();
    if (!s) return unauth();

    const params: Record<string, string> = { fields: FIELDS, limit: "24" };
    const after = req.nextUrl.searchParams.get("after");
    if (after) params.after = after;

    const j = await graph(`/${s.ig}/media`, params, s.t);
    const posts = (j.data ?? []).map((m: any) => ({
      id: String(m.id),
      caption: m.caption ? String(m.caption) : "",
      type: String(m.media_product_type || m.media_type || ""),
      image: String((m.media_type === "VIDEO" ? m.thumbnail_url : m.media_url) || m.thumbnail_url || ""),
      permalink: m.permalink ? String(m.permalink) : "",
      timestamp: m.timestamp ? String(m.timestamp) : "",
      comments: Number(m.comments_count ?? 0),
    }));
    return NextResponse.json({ posts, next: j.paging?.next ? (j.paging?.cursors?.after ?? null) : null });
  } catch (e) {
    return fail(e);
  }
}
