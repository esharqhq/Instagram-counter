"use client";

import { useEffect, useMemo, useState } from "react";
import { announcement, tally, toCsv, type IgComment, type Rules } from "@/lib/count";
import { api, fmtDate, type ApiError, type Post } from "@/lib/types";

type Data = { comments: IgComment[]; truncated: boolean; fetchedAt: string };

const DEFAULT_RULES: Rules = { exclude: [], replies: true, minLen: 0, noJunk: false, dedup: false, until: "" };
const RULES_KEY = "izoh-rules-v1";

function loadRules(): Rules {
  try {
    const r = JSON.parse(localStorage.getItem(RULES_KEY) || "null");
    return r ? { ...DEFAULT_RULES, ...r, until: "" } : DEFAULT_RULES;
  } catch {
    return DEFAULT_RULES;
  }
}

export default function Results({
  post, owner, onBack, onSignedOut,
}: { post: Post; owner: string; onBack: () => void; onSignedOut: (msg?: string) => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  const [rules, setRules] = useState<Rules>(DEFAULT_RULES);
  const [extra, setExtra] = useState("");
  const [q, setQ] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [pick, setPick] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const r = loadRules();
    setRules(r);
    setExtra(r.exclude.join(", "));
  }, []);

  useEffect(() => {
    try { localStorage.setItem(RULES_KEY, JSON.stringify({ ...rules, until: "" })); } catch { /* storage yo'q */ }
  }, [rules]);

  const fetchComments = async () => {
    setBusy(true);
    setErr("");
    setPick("");
    try {
      setData(await api<Data>(`/api/comments?id=${encodeURIComponent(post.id)}`));
    } catch (x) {
      const e = x as ApiError;
      if (e.kind === "auth") return onSignedOut(e.error);
      setErr(e.error);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => { fetchComments(); }, [post.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = <K extends keyof Rules>(k: K, v: Rules[K]) => { setRules((r) => ({ ...r, [k]: v })); setPick(""); };

  const result = useMemo(
    () => tally(data?.comments ?? [], { ...rules, exclude: [owner, ...rules.exclude] }),
    [data, rules, owner],
  );
  const { rank, rows, counted } = result;
  const top = rank[0]?.count ?? 0;
  const ties = rank.filter((p) => p.count === top);
  const filtered = q ? rank.filter((p) => p.username.includes(q.trim().replace(/^@/, "").toLowerCase())) : rank;
  const visible = showAll || q ? filtered : filtered.slice(0, 50);

  const tieBreak = () => {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    setPick(ties[a[0] % ties.length].username);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(announcement(rank, pick || undefined));
      setCopied("Nusxalandi");
    } catch {
      setCopied("Nusxalab bo'lmadi");
    }
    setTimeout(() => setCopied(""), 1800);
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([toCsv(rank)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `izohlar-reytingi-${post.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section>
      <button type="button" className="back" onClick={onBack}>← Postlar</button>
      <div className="head">
        {post.image ? <img src={post.image} alt="" referrerPolicy="no-referrer" /> : <span className="ph" />}
        <div>
          <p><b>{post.caption ? post.caption.slice(0, 120) + (post.caption.length > 120 ? "…" : "") : "Izohsiz post"}</b></p>
          <p className="note">
            {fmtDate(post.timestamp)}
            {post.permalink ? <> · <a href={post.permalink} target="_blank" rel="noreferrer">Instagram&apos;da ochish</a></> : null}
          </p>
        </div>
      </div>

      {err ? (
        <>
          <p className="err">{err}</p>
          <button type="button" className="more" onClick={fetchComments}>Qayta urinish</button>
        </>
      ) : null}
      {busy ? <p className="loading">Izohlar olinmoqda… Ko&apos;p izohli postda bir necha soniya ketadi.</p> : null}

      {data && !busy ? (
        <div className="cols">
          <div className="out">
            <div className="win">
              <div className="medal">1</div>
              <div>
                {!rank.length ? (
                  <>
                    <p className="lab">G&apos;olib</p>
                    <p className="big display">Hali yo&apos;q</p>
                    <p className="cnt">Sanaladigan izoh topilmadi.</p>
                  </>
                ) : ties.length > 1 ? (
                  <>
                    <p className="lab">Durang: {ties.length} kishi teng</p>
                    <p className="big display">{ties.slice(0, 4).map((t) => "@" + t.username).join(", ")}{ties.length > 4 ? " …" : ""}</p>
                    <p className="cnt">har biri <b>{top}</b> ta izoh</p>
                  </>
                ) : (
                  <>
                    <p className="lab">G&apos;olib</p>
                    <p className="big display">@{rank[0].username}</p>
                    <p className="cnt">
                      <b>{top}</b> ta izoh{rank[1] ? ` · keyingisidan ${top - rank[1].count} ta ko'p` : ""}
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="stats">
              <div><b>{rows.length}</b><span>jami izoh</span></div>
              <div><b>{counted}</b><span>hisobga olindi</span></div>
              <div><b>{rank.length}</b><span>ishtirokchi</span></div>
            </div>

            <div className="row">
              <button type="button" className="main" onClick={copy} disabled={!rank.length}>{copied || "Natijani nusxalash"}</button>
              <button type="button" onClick={download} disabled={!rank.length}>CSV yuklab olish</button>
              {ties.length > 1 ? <button type="button" onClick={tieBreak}>Durangdan tasodifiy tanlash</button> : null}
              <button type="button" onClick={fetchComments}>Yangilash</button>
            </div>
            {pick ? <p className="pick">Tasodifiy tanlandi: @{pick} ({ties.length} kishi orasidan)</p> : null}
            {data.truncated ? <p className="note">Izohlar juda ko&apos;p: dastlabki 20 000 tasi olindi.</p> : null}
            <p className="note">Olingan vaqt: {new Date(data.fetchedAt).toLocaleString("uz-UZ")}</p>

            <div className="box">
              <label htmlFor="q">Reyting</label>
              <input id="q" type="search" placeholder="Username bo'yicha qidirish" value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="none" />
              <ol className="rank">
                {visible.map((p) => (
                  <li key={p.username} className={p.place === 1 ? "top" : ""}>
                    <span className="n">{p.place}.</span>
                    <a className="u" href={`https://www.instagram.com/${p.username}/`} target="_blank" rel="noreferrer">@{p.username}</a>
                    <span className="c">{p.count}</span>
                    <span className="bar"><i style={{ width: `${(p.count / (top || 1)) * 100}%` }} /></span>
                  </li>
                ))}
                {!visible.length ? <li><span /><span className="u">Hech kim topilmadi</span></li> : null}
              </ol>
              {!showAll && !q && filtered.length > 50 ? (
                <button type="button" className="more" onClick={() => setShowAll(true)}>Hammasini ko&apos;rsatish ({filtered.length})</button>
              ) : null}
            </div>

            <details className="box">
              <summary>Barcha izohlar ({rows.length})</summary>
              <p className="note">Chizilganlari hisobga olinmagan, sababi yonida yozilgan.</p>
              <ul className="list">
                {rows.slice(0, 1000).map((c) => (
                  <li key={c.id} className={c.why ? "x" : ""}>
                    <span><b>@{c.username}</b>{c.parentId ? " ↳" : ""}: {c.text || "(stiker yoki rasm)"}</span>
                    {c.why ? <em>{c.why}</em> : null}
                    {c.timestamp ? <small>{fmtDate(c.timestamp)}</small> : null}
                  </li>
                ))}
                {rows.length > 1000 ? <li>… yana {rows.length - 1000} ta</li> : null}
              </ul>
            </details>
          </div>

          <aside className="box rules">
            <h2 style={{ margin: 0 }}>Qoidalar</h2>
            <p className="note" style={{ marginTop: -6 }}>@{owner} (siz) avtomatik hisobga olinmaydi.</p>
            <label className="chk"><input type="checkbox" checked={rules.replies} onChange={(e) => set("replies", e.target.checked)} /> Javoblar (reply) ham izoh sifatida sanalsin</label>
            <label className="chk"><input type="checkbox" checked={rules.noJunk} onChange={(e) => set("noJunk", e.target.checked)} /> Faqat emoji, raqam yoki stiker bo&apos;lgan izohlar sanalmasin</label>
            <label className="chk"><input type="checkbox" checked={rules.dedup} onChange={(e) => set("dedup", e.target.checked)} /> Bir odamning bir xil matnli izohlari bir marta sanalsin</label>
            <div>
              <label htmlFor="minlen">Eng kam belgi soni</label>
              <input id="minlen" type="number" min={0} max={200} inputMode="numeric" value={rules.minLen}
                onChange={(e) => set("minLen", Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <div>
              <label htmlFor="until">Tanlov tugash vaqti</label>
              <input id="until" type="datetime-local" value={rules.until} onChange={(e) => set("until", e.target.value)} />
              <p className="note">Shu vaqtdan keyin yozilgan izohlar sanalmaydi. Bo&apos;sh qolsa, hammasi sanaladi.</p>
            </div>
            <div>
              <label htmlFor="extra">Yana hisobga olinmasin</label>
              <input id="extra" type="text" placeholder="masalan: dostim, ikkinchi_sahifa" value={extra} autoCapitalize="none"
                onChange={(e) => { setExtra(e.target.value); set("exclude", e.target.value.split(/[\s,]+/).filter(Boolean)); }} />
            </div>
          </aside>
        </div>
      ) : null}
    </section>
  );
}
