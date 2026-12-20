"use client";

import { useEffect, useState } from "react";
import { api, fmtDate, type ApiError, type Post } from "@/lib/types";

type Page = { posts: Post[]; next: string | null };

export default function Posts({ onPick, onSignedOut }: { onPick: (p: Post) => void; onSignedOut: (msg?: string) => void }) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");

  const load = async (after?: string) => {
    setBusy(true);
    setErr("");
    try {
      const j = await api<Page>("/api/media" + (after ? `?after=${encodeURIComponent(after)}` : ""));
      setPosts((p) => (after ? [...p, ...j.posts] : j.posts));
      setNext(j.next);
    } catch (x) {
      const e = x as ApiError;
      if (e.kind === "auth") return onSignedOut(e.error);
      setErr(e.error);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section>
      <h2>Postni tanlang</h2>
      {err ? <p className="err">{err}</p> : null}
      {!busy && !err && !posts.length ? <p className="note">Akkauntda post topilmadi.</p> : null}
      <div className="grid">
        {posts.map((p) => (
          <button key={p.id} type="button" className="post" onClick={() => onPick(p)}>
            {p.image ? <img className="ph" src={p.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="ph" />}
            <span className="meta">
              <span className="cap">{p.caption || "Izohsiz post"}</span>
              <span className="sub">{p.comments} ta izoh · {fmtDate(p.timestamp)}</span>
            </span>
          </button>
        ))}
      </div>
      {busy ? <p className="loading">Postlar yuklanmoqda…</p> : null}
      {next && !busy ? (
        <button type="button" className="more" onClick={() => load(next)}>Yana postlar</button>
      ) : null}
    </section>
  );
}
