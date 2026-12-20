import crypto from "crypto";

const VERSION = process.env.GRAPH_VERSION?.trim();
export const GRAPH = "https://graph.facebook.com" + (VERSION ? `/${VERSION}` : "");

export class IgError extends Error {
  constructor(message: string, public status: number, public code?: number) {
    super(message);
  }
  get authFailed() {
    return this.code === 190 || this.status === 401;
  }
}

const proof = (token: string) =>
  crypto.createHmac("sha256", process.env.META_APP_SECRET?.trim() ?? "").update(token).digest("hex");

async function read(r: Response) {
  let j: any = null;
  try { j = await r.json(); } catch { /* empty body */ }
  if (!r.ok || j?.error) {
    const e = j?.error;
    throw new IgError(e?.error_user_msg || e?.message || `Meta API xatosi (${r.status})`, r.status, e?.code);
  }
  return j;
}

export async function graph(path: string, params: Record<string, string>, token: string) {
  const u = new URL(GRAPH + path);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set("access_token", token);
  u.searchParams.set("appsecret_proof", proof(token));
  return read(await fetch(u, { cache: "no-store" }));
}

export async function graphNext(url: string, token: string) {
  const u = new URL(url);
  if (u.hostname !== "graph.facebook.com") throw new IgError("Kutilmagan paging manzili", 400);
  if (!u.searchParams.has("access_token")) u.searchParams.set("access_token", token);
  if (!u.searchParams.has("appsecret_proof")) u.searchParams.set("appsecret_proof", proof(token));
  return read(await fetch(u, { cache: "no-store" }));
}

export async function exchangeCode(code: string, c: { appId: string; secret: string; redirect: string }) {
  const u = new URL(GRAPH + "/oauth/access_token");
  u.searchParams.set("client_id", c.appId);
  u.searchParams.set("client_secret", c.secret);
  u.searchParams.set("redirect_uri", c.redirect);
  u.searchParams.set("code", code);
  const j = await read(await fetch(u, { cache: "no-store" }));
  if (!j?.access_token) throw new IgError("Meta token bermadi", 400);
  return String(j.access_token);
}

export async function assignedAccounts(token: string): Promise<{ id: string; username: string }[]> {
  const j = await graph("/me/assigned_instagram_accounts", { fields: "id,username" }, token);
  return (j.data ?? []).map((a: any) => ({ id: String(a.id), username: String(a.username ?? "") }));
}
