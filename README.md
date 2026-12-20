# Eng ko'p izoh hisoblagichi

Instagram bilan kirasiz, postingizni tanlaysiz va ilova kim eng ko'p izoh yozganini hisoblaydi.
Next.js (App Router) loyihasi, Vercel'ga deploy qilish uchun tayyor.

## Imkoniyatlar

- Instagram'ning rasmiy "Business Login" oqimi orqali kirish. Parol saytga kelmaydi.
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
- Token shifrlangan (AES-256-GCM) httpOnly cookie'da saqlanadi. Server hech narsani bazada saqlamaydi.
  Long-lived token 60 kun yashaydi va ilova ishlatilganda avtomatik yangilanadi.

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

1. developers.facebook.com → **My Apps → Create App**. Instagram bilan ishlaydigan use case'ni tanlang
   (Instagram API / "manage messaging & content on Instagram").
2. Ilova ichida: **Instagram → API setup with Instagram login**.
3. **Set up Instagram business login → Business login settings** bo'limiga kiring:
   - **OAuth redirect URIs** ga aynan shuni yozing:
     `https://SIZNING-SAYT.vercel.app/api/auth/callback`
   - Shu yerdagi **Instagram App ID** va **Instagram App Secret** ni oling.
     ⚠️ Bular ilovaning umumiy (Facebook) App ID'sidan boshqa bo'ladi. Aynan *Instagram* App ID/Secret kerak.
4. Ilova "Development" rejimida qolaveradi. App Review **shart emas**, chunki ilova faqat o'zingiz uchun.
   Agar kirishda "Insufficient developer role" kabi xato chiqsa: **App roles → Roles** bo'limida Instagram
   akkauntingizni **Instagram Tester** qilib qo'shing. Keyin Instagram'da (Sozlamalar → Ilovalar va saytlar →
   Tester taklifnomalari, yoki instagram.com saytidagi shu bo'lim) taklifni qabul qiling.

### 4. Vercel'da environment variable'lar

Vercel → Project → **Settings → Environment Variables**:

| Nomi | Qiymati |
|---|---|
| `INSTAGRAM_APP_ID` | Instagram App ID |
| `INSTAGRAM_APP_SECRET` | Instagram App Secret |
| `APP_URL` | `https://SIZNING-SAYT.vercel.app` (oxirida `/` yo'q) |
| `SESSION_SECRET` | 32+ belgili tasodifiy qator (pastda) |
| `IG_API_VERSION` | ixtiyoriy, masalan `v24.0` |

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
  api/auth/callback        # code → token → long-lived token → shifrlangan cookie
  api/auth/logout
  api/me                   # profil + tokenni avtomatik yangilash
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

- Ruxsatlar: `instagram_business_basic`, `instagram_business_manage_comments`. Ikkinchisisiz izoh yozganlarning
  username'i qaytmaydi.
- API yashirilgan yoki o'chirilgan izohlarni qaytarmasligi mumkin. Instagram ilovasidagi umumiy izoh soni
  bilan ozgina farq bo'lishi normal.
- Natija bosilgan paytdagi holat. Tanlov tugagach yana bir marta "Yangilash"ni bosing.
- Ilova faqat siz kirgan akkauntning postlari bilan ishlaydi.
