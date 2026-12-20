export type IgComment = {
  id: string;
  username: string;
  text: string;
  timestamp: string;
  parentId: string | null;
};

export type Rules = {
  exclude: string[];   // hisobga olinmaydigan usernamelar (post egasi avtomatik)
  replies: boolean;    // javoblar (reply) ham sanalsinmi
  minLen: number;      // eng kam belgi (bo'shliqsiz)
  noJunk: boolean;     // faqat emoji / raqam bo'lgan izohlar sanalmasin
  dedup: boolean;      // bir odamning bir xil matni bir marta
  until: string;       // datetime-local: shu vaqtdan keyingilar sanalmaydi
};

export type Row = IgComment & { why: string };
export type Place = { username: string; count: number; place: number };

/** Instagram "2026-12-18T10:20:30+0000" formatini JS tushunadigan ko'rinishga keltiradi. */
export const parseTime = (t: string) => new Date(t.replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));

export function tally(list: IgComment[], r: Rules) {
  const ex = new Set(r.exclude.map((u) => u.trim().replace(/^@/, "").toLowerCase()).filter(Boolean));
  const until = r.until ? new Date(r.until) : null;
  const seen = new Set<string>();
  const counts = new Map<string, number>();

  const rows: Row[] = list.map((c) => {
    let why = "";
    if (!c.username) why = "username yo'q";
    else if (ex.has(c.username)) why = "hisobga olinmaydi";
    else if (!r.replies && c.parentId) why = "javob (reply)";
    else if (until && c.timestamp && parseTime(c.timestamp) > until) why = "muddatdan keyin";
    else if (r.minLen && [...c.text.replace(/\s+/g, "")].length < r.minLen) why = "juda qisqa";
    else if (r.noJunk && !/\p{L}/u.test(c.text)) why = "faqat emoji yoki raqam";
    else if (r.dedup) {
      const k = c.username + "|" + c.text.toLowerCase().replace(/\s+/g, " ").trim();
      if (seen.has(k)) why = "takroriy";
      else seen.add(k);
    }
    if (!why) counts.set(c.username, (counts.get(c.username) ?? 0) + 1);
    return { ...c, why };
  });

  const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  let place = 0;
  let prev = -1;
  const rank: Place[] = sorted.map(([username, count], i) => {
    if (count !== prev) {
      place = i + 1;
      prev = count;
    }
    return { username, count, place };
  });

  return { rows, rank, counted: rows.filter((x) => !x.why).length };
}

export function announcement(rank: Place[], pick?: string) {
  const lines = rank.slice(0, 10).map((p) => `${p.place}. @${p.username} — ${p.count} ta izoh`);
  return ["Eng ko'p izoh yozganlar:", ...lines, ...(pick ? [`Durangdan tasodifiy tanlandi: @${pick}`] : [])].join("\n");
}

export function toCsv(rank: Place[]) {
  return "\uFEFF" + ["O'rin,Username,Izohlar soni", ...rank.map((p) => `${p.place},@${p.username},${p.count}`)].join("\n");
}
