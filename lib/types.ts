export type User = {
  id: string;
  username: string;
  name: string;
  picture: string;
  accountType: string;
  mediaCount: number;
};

export type Post = {
  id: string;
  caption: string;
  type: string;
  image: string;
  permalink: string;
  timestamp: string;
  comments: number;
};

export type ApiError = { error: string; kind: "auth" | "config" | "instagram" | "server" | "input" };

/** fetch + JSON; throws ApiError-shaped object on non-2xx. */
export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, { cache: "no-store", ...init });
  } catch {
    throw { error: "Server bilan aloqa yo'q. Internetni tekshiring.", kind: "server" } as ApiError;
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw { error: j.error || `Xato (${r.status})`, kind: j.kind || "server" } as ApiError;
  return j as T;
}

export const fmtDate = (t: string) => {
  if (!t) return "";
  const d = new Date(t.replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
  return d.toLocaleDateString("uz-UZ", { day: "numeric", month: "short", year: "numeric" });
};
