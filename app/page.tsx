"use client";

import { useCallback, useEffect, useState } from "react";
import Login from "@/components/Login";
import Posts from "@/components/Posts";
import Results from "@/components/Results";
import { api, type Post, type User } from "@/lib/types";

const LOGIN_ERRORS: Record<string, string> = {
  denied: "Instagram'da ruxsat berilmadi. Qayta urinib, \"Ruxsat berish\"ni bosing.",
  state: "Kirish sessiyasi eskirdi. Tugmani qayta bosing.",
  token: "Meta token bermadi. META_APP_ID, META_APP_SECRET, META_CONFIG_ID va Redirect URL to'g'riligini tekshiring.",
  noaccount: "Kirishda Instagram akkaunt tanlanmadi. Qayta kirib, Instagram akkauntingizni belgilang.",
  config: "Server sozlanmagan: environment variable'larni tekshiring (README).",
};

export default function Home() {
  const [me, setMe] = useState<User | null | undefined>(undefined);
  const [post, setPost] = useState<Post | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const e = q.get("err");
    if (e) setErr(LOGIN_ERRORS[e] ?? "Kirishda xato yuz berdi.");
    if (q.toString()) window.history.replaceState(null, "", window.location.pathname);

    api<{ loggedIn: boolean; user?: User }>("/api/me")
      .then((j) => setMe(j.loggedIn && j.user ? j.user : null))
      .catch((x) => {
        if (x?.kind !== "auth") setErr(x?.error ?? "Xato");
        setMe(null);
      });
  }, []);

  const signedOut = useCallback((msg?: string) => {
    setMe(null);
    setPost(null);
    if (msg) setErr(msg);
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    signedOut();
  };

  if (me === undefined) {
    return (
      <>
        <header className="top"><div className="wrap"><h1>Kim eng ko&apos;p izoh yozdi?</h1></div></header>
        <div className="wrap loading">Yuklanmoqda…</div>
      </>
    );
  }

  if (!me) return <Login error={err} />;

  return (
    <>
      <header className="top">
        <div className="wrap">
          <h1>Kim eng ko&apos;p izoh yozdi?</h1>
          <div className="me">
            {me.picture ? <img src={me.picture} alt="" referrerPolicy="no-referrer" /> : null}
            <b>@{me.username}</b>
            <button type="button" onClick={logout}>Chiqish</button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {err ? <p className="err">{err}</p> : null}
        {post ? (
          <Results post={post} owner={me.username} onBack={() => setPost(null)} onSignedOut={signedOut} />
        ) : (
          <Posts onPick={(p) => { setErr(""); setPost(p); window.scrollTo(0, 0); }} onSignedOut={signedOut} />
        )}
      </main>
    </>
  );
}
