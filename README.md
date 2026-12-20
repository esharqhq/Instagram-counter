# Eng ko'p izoh hisoblagichi

Instagram bilan kirasiz, postingizni tanlaysiz va ilova kim eng ko'p izoh yozganini hisoblaydi.
Next.js (App Router) loyihasi, Vercel'ga deploy qilish uchun tayyor.

## Imkoniyatlar

- Instagram'ning rasmiy "Unified Login (Facebook Login for Business)" oqimi orqali kirish. Parol saytga kelmaydi.
- Postlar ro'yxati rasmlari va izoh soni bilan chiqadi, "Yana postlar" tugmasi bilan davom ettiriladi.
- Postdagi hamma izohlar va javoblar (reply) Graph API orqali sahifama-sahifa olinadi. Limit 20 000 ta izoh.
- G'olib, durang va to'liq reyting ko'rsatiladi. Durangda tasodifiy tanlash mumkin (`crypto.getRandomValues`).
- Qoidalar:
  - post egasi avtomatik chiqariladi;
  - javoblarni sanash yoki sanamaslik;
  - faqat emoji yoki raqamli izohlarni chiqarish;
  - takroriy matnlarni bir marta sanash;
  - eng kam belgi soni;
  - **tanlov tugash vaqti**;
  - qo'shimcha istisno qilinadigan usernamelar.
- Natijani nusxalash (e'lon uchun matn) va CSV yuklab olish.
- "Barcha izohlar" ro'yxatida har bir izoh nima uchun sanalmagani yozilgan.
- Token shifrlangan (AES-256-GCM) httpOnly cookie'da 90 kun saqlanadi. Unified Login token'i system user token: muddati tugamaydi, ruxsat bekor qilinsa ilova qayta kirishni so'raydi. Server hech narsani bazada saqlamaydi.

## Sozlash (bir marta, ~15 daqiqa)

### 1. Instagram akkaunt Professional bo'lsin

Instagram → Sozlamalar → Akkaunt turi → **Business** yoki **Creator** ga o'tkazing (bepul).
Oddiy shaxsiy akkauntga API ruxsat bermaydi.

### 2. Loyihani Vercel'ga joylang

1. Zip'ni oching va GitHub'ga yangi repo qilib push qiling.
2. vercel.com → **Add New → Project** → repo'ni import qiling → **Deploy**.
3. Sayt manzilini yozib oling, masalan `https://izoh-hisoblagich.vercel.app`. Bu sizning `APP_URL`.

Birinchi deploy'da env yo'qligi uchun kirish ishlamaydi. Bu normal, 4-qadamda to'g'rilanadi.

### 3. Meta ilovasini yarating

Ilova Meta'ning **Unified Login** (Facebook Login for Business) oqimi bilan ishlaydi. Eski "Instagram Login"
yangi ilovalar uchun endi ochilmaydi.

1. developers.facebook.com → **My Apps → Create App**. Use case sifatida
   **Manage messaging & content on Instagram** ni tanlang.
2. Ilovani **business portfolio** (Business Manager) ga ulang. Bu shart: portfoliosiz Unified Login sozlanmaydi.
   Portfolio bo'lmasa, business.facebook.com'da bepul yarating.
3. **Use cases → Manage messaging & content on Instagram → Customize → API setup with Unified login**:
   - **Create new configuration** ni bosing va ruxsatlar sifatida `instagram_basic` va
     `instagram_manage_comments` ni belgilang.
   - Token turi yoki muddati so'ralsa: system user token va 'Never' (muddatsiz) ni tanlang.
   - Saqlangach chiqadigan **Configuration ID** ni yozib oling. Bu sizning `META_CONFIG_ID`.
   - **Redirect URL** ga aynan shuni yozing (`APP_URL` + `/api/auth/callback`):
     `https://SIZNING-SAYT.vercel.app/api/auth/callback`
4. **App settings → Basic** bo'limidan **App ID** va **App Secret** ni oling. Bular `META_APP_ID` va
   `META_APP_SECRET`.
5. Ilova "Development" rejimida qolaveradi. App Review **shart emas**, chunki ilova faqat o'zingiz uchun.
   **App roles → Roles** bo'limida o'z Instagram akkauntingizni **Instagram Tester** qilib qo'shing. Keyin
   Instagram'da (Sozlamalar → Ilovalar va saytlar → Tester taklifnomalari, yoki instagram.com saytidagi shu
   bo'lim) taklifni qabul qiling.
6. Kirish paytida Meta oynasida Instagram akkauntingizni belgilashni unutmang. Akkaunt tanlanmasa, ilova
   "Instagram akkaunt tanlanmadi" xatosini ko'rsatadi.

### 4. Vercel'da environment variable'lar

Vercel → Project → **Settings → Environment Variables**:

| Nomi | Qiymati |
|---|---|
| `META_APP_ID` | App ID (App settings → Basic) |
| `META_APP_SECRET` | App Secret (App settings → Basic) |
| `META_CONFIG_ID` | Unified login configuration ID |
| `APP_URL` | `https://SIZNING-SAYT.vercel.app` (oxirida `/` yo'q) |
| `SESSION_SECRET` | 32+ belgili tasodifiy qator (pastda) |
| `GRAPH_VERSION` | ixtiyoriy, masalan `v24.0` |

`SESSION_SECRET` yaratish:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Saqlang va **Deployments → Redeploy** qiling.

### 5. Ishlating

Saytni oching → **Instagram bilan kirish** → Instagram oynasida "Ruxsat berish" → postni tanlang.

## Lokal ishga tushirish

```bash
npm install
cp .env.example .env.local   # qiymatlarni to'ldiring
npm run dev
```

Instagram redirect URI faqat `https` qabul qiladi. Shuning uchun lokalda kirishni sinash uchun
tunnel (masalan ngrok) ishlating: `APP_URL` ni tunnel manzili qiling va o'sha manzilni Meta'dagi
redirect URI'larga ham qo'shing.

## Tuzilma

```
app/
  page.tsx                 # holat: kirish → postlar → natija
  api/auth/login           # Instagram OAuth'ga yo'naltiradi (state cookie bilan)
  api/auth/callback        # code → token → ulashilgan Instagram akkaunt
  api/auth/logout
  api/me                   # profil
  api/media                # postlar (24 tadan, cursor bilan)
  api/comments             # bitta postning hamma izohlari va javoblari
components/  Login, Posts, Results
lib/
  count.ts                 # sanash qoidalari va reyting (sof funksiya)
  ig.ts                    # Graph API yordamchilari
  session.ts               # AES-GCM cookie sessiya
  config.ts                # env tekshiruvi
```

## Bilish kerak

- Ruxsatlar: `instagram_basic`, `instagram_manage_comments` (Unified login configuration'da belgilanadi). Ikkinchisisiz izoh yozganlarning
  username'i qaytmaydi.
- API yashirilgan yoki o'chirilgan izohlarni qaytarmasligi mumkin. Instagram ilovasidagi umumiy izoh soni
  bilan ozgina farq bo'lishi normal.
- Natija bosilgan paytdagi holat. Tanlov tugagach yana bir marta "Yangilash"ni bosing.
- Ilova faqat siz kirgan akkauntning postlari bilan ishlaydi.
