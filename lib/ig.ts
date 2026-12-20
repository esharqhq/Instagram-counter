const VERSION = process.env.IG_API_VERSION?.trim();
export const GRAPH = "https://graph.instagram.com" + (VERSION ? `/${VERSION}` : "");

export class IgError extends Error {
  constructor(message: string, public status: number, public code?: number) {
    super(message);
  }
  /** Token eskirgan yoki bekor qilingan: qayta kirish kerak. */
  get authFailed() {
    return this.code === 190 || this.status === 401;
  }
}

async function read(r: Response) {
  let j: any = null;
  try {
    j = await r.json();
  } catch {
    /* bo'sh javob */
  }
  if (!r.ok || j?.error || j?.error_message) {
    const e = j?.error;
    throw new IgError(e?.message || j?.error_message || `Instagram xatosi (${r.status})`, r.status, e?.code);
  }
  return j;
}

/** Graph API GET. `path` is like "/me" or "/123/comments". */
export async function ig(path: string, params: Record<string, string>, token: string) {
  const u = new URL(GRAPH + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set("access_token", token);
  return read(await fetch(u, { cache: "no-store" }));
}

/** Follows a `paging.next` URL returned by the API (it already carries the token). */
export async function igNext(url: string) {
  const u = new URL(url);
  if (u.hostname !== "graph.instagram.com") throw new IgError("Kutilmagan paging manzili", 400);
  return read(await fetch(u, { cache: "no-store" }));
}

export async function exchangeCode(code: string, c: { appId: string; secret: string; redirect: string }) {
  const body = new URLSearchParams({
    client_id: c.appId,
    client_secret: c.secret,
    grant_type: "authorization_code",
    redirect_uri: c.redirect,
    code,
  });
  const j = await read(await fetch("https://api.instagram.com/oauth/access_token", { method: "POST", body, cache: "no-store" }));
  const d = Array.isArray(j?.data) ? j.data[0] : j;
  if (!d?.access_token) throw new IgError("Instagram token bermadi", 400);
  return { token: String(d.access_token), uid: String(d.user_id ?? "") };
}

export async function longLived(shortToken: string, secret: string) {
  const u = new URL("https://graph.instagram.com/access_token");
  u.searchParams.set("grant_type", "ig_exchange_token");
  u.searchParams.set("client_secret", secret);
  u.searchParams.set("access_token", shortToken);
  const j = await read(await fetch(u, { cache: "no-store" }));
  return String(j.access_token);
}

export async function refresh(token: string) {
  const u = new URL("https://graph.instagram.com/refresh_access_token");
  u.searchParams.set("grant_type", "ig_refresh_token");
  u.searchParams.set("access_token", token);
  const j = await read(await fetch(u, { cache: "no-store" }));
  return String(j.access_token);
}
