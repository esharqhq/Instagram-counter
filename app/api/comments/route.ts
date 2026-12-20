import { NextRequest, NextResponse } from "next/server";
import { fail, unauth } from "@/lib/http";
import { graph, graphNext } from "@/lib/ig";
import { getSession } from "@/lib/session";
import type { IgComment } from "@/lib/count";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FIELDS = "id,text,username,timestamp,from,replies{id,text,username,timestamp,from}";
const MAX_PAGES = 400; // 50 tadan: 20 000 izohgacha

function norm(c: any, parentId: string | null): IgComment {
  return {
    id: String(c.id),
    username: String(c.username ?? c.from?.username ?? "").toLowerCase(),
    text: c.text ? String(c.text) : "",
    timestamp: c.timestamp ? String(c.timestamp) : "",
    parentId,
  };
}

export async function GET(req: NextRequest) {
  try {
    const s = await getSession();
    if (!s) return unauth();

    const id = req.nextUrl.searchParams.get("id") ?? "";
    if (!/^\d{1,40}$/.test(id)) {
      return NextResponse.json({ error: "Post ID noto'g'ri", kind: "input" }, { status: 400 });
    }

    const out: IgComment[] = [];
    let page = await graph(`/${id}/comments`, { fields: FIELDS, limit: "50" }, s.t);
    let pages = 1;
    let truncated = false;

    while (true) {
      for (const c of page.data ?? []) {
        out.push(norm(c, null));
        let rp = c.replies;
        while (rp) {
          for (const r of rp.data ?? []) out.push(norm(r, String(c.id)));
          const next = rp.paging?.next;
          if (!next) break;
          if (++pages > MAX_PAGES) { truncated = true; break; }
          rp = await graphNext(next, s.t);
        }
      }
      const next = page.paging?.next;
      if (!next) break;
      if (++pages > MAX_PAGES) { truncated = true; break; }
      page = await graphNext(next, s.t);
    }

    // Javoblar ham alohida qaytgan bo'lishi mumkin: ID bo'yicha takrorlarni olib tashlaymiz.
    const seen = new Set<string>();
    const comments = out.filter((c) => (seen.has(c.id) ? false : (seen.add(c.id), true)));

    return NextResponse.json({ comments, truncated, fetchedAt: new Date().toISOString() });
  } catch (e) {
    return fail(e);
  }
}
