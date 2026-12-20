const STEPS = [
  ["Kirasiz", "Tugmani bosing. Instagram'ning o'z sahifasi ochiladi, login va parolni o'sha yerda kiritasiz."],
  ["Postni tanlaysiz", "Ruxsat bergach, postlaringiz rasmlari bilan ro'yxat bo'lib chiqadi."],
  ["Natijani olasiz", "Ilova postdagi hamma izohlarni oladi, har bir odamnikini sanaydi va g'olibni ko'rsatadi."],
];

export default function Login({ error }: { error: string }) {
  return (
    <>
      <header className="top">
        <div className="wrap"><h1>Kim eng ko&apos;p izoh yozdi?</h1></div>
      </header>
      <section className="hero">
        <div className="wrap">
          <p>Instagram akkauntingiz bilan kiring, postni tanlang. Izohlarni sanash va g&apos;olibni topish ilovaning ishi.</p>
          <a className="btn light" href="/api/auth/login">Instagram bilan kirish</a>
          {error ? <p className="err" style={{ maxWidth: 640 }}>{error}</p> : null}
        </div>
      </section>
      <section className="wrap flow">
        {STEPS.map(([h, p]) => (
          <div key={h}>
            <h3>{h}</h3>
            <p>{p}</p>
          </div>
        ))}
      </section>
      <p className="wrap note" style={{ paddingBottom: 40 }}>
        Business yoki Creator akkaunt kerak. Parolingiz bu saytga kelmaydi: kirish Instagram&apos;ning rasmiy oynasida bo&apos;ladi.
      </p>
    </>
  );
}
