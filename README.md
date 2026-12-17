# Kilo Family (React + Supabase)

Onlayn do'kon: bolalar va kattalar kiyimlari, **narx kiyim og'irligi bo'yicha**, Google orqali kirish,
izohlar, sevimlilar, savat/buyurtma va **admin boshqaruv paneli** (rasm yuklash bilan).

Texnologiyalar: React 18, Vite, React Router, Supabase (baza + login + rasm saqlash). Server kodi yozish shart emas.

---

## 1-qadam: Node.js o'rnatish
https://nodejs.org dan **LTS** versiyasini o'rnating. Tekshirish: terminalda `node -v` (18 yoki undan yuqori chiqsin).

## 2-qadam: Supabase loyihasini yaratish (bepul)
1. https://supabase.com ga kiring (GitHub yoki Google bilan) va **New project** bosing.
2. Nom: `kilo-family`, baza paroli: o'zingiz o'ylab toping (saqlab qo'ying), region: Europe (Frankfurt) kabi yaqin joy.
3. Loyiha tayyor bo'lishini kuting (1-2 daqiqa).
4. Chap menyuda **SQL Editor** -> **New query** -> `supabase/schema.sql` faylidagi **hamma matnni** tashlab **Run** bosing. "Success" chiqsin.
5. (Ixtiyoriy) Sinash uchun namunaviy mahsulotlar: yangi query ochib `supabase/seed.sql` ni ham **bir marta** ishga tushiring.

## 3-qadam: Kalitlarni ulash
1. Supabase: **Project Settings -> API** (yoki yuqoridagi **Connect** tugmasi).
2. **Project URL** va **anon public** (yangi panelda **publishable**) kalitni nusxalang.
3. Loyiha papkasida `.env.example` faylidan nusxa olib, nomini `.env` qiling va to'ldiring:

       VITE_SUPABASE_URL=https://abcdxyz.supabase.co
       VITE_SUPABASE_ANON_KEY=eyJhbGciOi...

## 4-qadam: Ishga tushirish
Loyiha papkasida terminal oching (VS Code: Terminal -> New Terminal) va birma-bir yozing:

    npm install
    npm run dev

Brauzerda **http://localhost:5173** oching. To'xtatish: `Ctrl + C`.

## 5-qadam: Email bilan ro'yxatdan o'tishni qulaylashtirish (sinash vaqtida)
Supabase: **Authentication -> Sign In / Providers -> Email**. Sinash paytida **Confirm email** ni o'chirib qo'ying
(shunda tasdiqlash xati kutmasdan darhol kirasiz). Sayt ochilgandan keyin yoqib qo'yish tavsiya etiladi.

**Authentication -> URL Configuration** bo'limida:
- Site URL: `http://localhost:5173`
- Redirect URLs: `http://localhost:5173/**` ni qo'shing (keyin saytingiz manzilini ham: `https://domeningiz.uz/**`).

## 6-qadam: O'zingizni admin qilish
1. Saytda **Ro'yxatdan o'tish** orqali akkaunt oching (yoki Google bilan kiring).
2. Supabase **SQL Editor** da (email o'rniga o'zingiznikini yozing):

       update public.profiles set is_admin = true where email = 'SIZNING_EMAIL@gmail.com';

3. Saytni yangilang (F5). Tepada **"Boshqaruv paneli"** havolasi chiqadi (manzil: `/admin`).
4. Keyin oyingiz ham ro'yxatdan o'tadi va siz **Admin -> Foydalanuvchilar** bo'limidan uni "Admin qilish" tugmasi bilan admin qilasiz.

## 7-qadam: Google orqali kirish (ixtiyoriy)
1. https://console.cloud.google.com -> yangi Project -> **APIs & Services -> OAuth consent screen** (ilova nomi, email).
2. **Credentials -> Create credentials -> OAuth client ID -> Web application**.
3. **Authorized redirect URIs** ga Supabase ko'rsatgan manzilni yozing:
   Supabase: **Authentication -> Sign In / Providers -> Google** ichida "Callback URL" turadi
   (ko'rinishi: `https://XXXX.supabase.co/auth/v1/callback`).
4. Google bergan **Client ID** va **Client secret** ni o'sha Supabase Google bo'limiga yozib, **Enable** qiling va saqlang.
5. Google loyihasi "Testing" holatida bo'lsa, faqat test foydalanuvchilar kira oladi: hamma kirishi uchun **Publish app** bosing.

## Admin panel imkoniyatlari (`/admin`)
- **Boshqaruv:** ro'yxatdan o'tganlar (jami, bugun, 7 kun, Google orqali), yangi buyurtmalar, oylik tushum, grafiklar, qoldig'i kam mahsulotlar.
- **Mahsulotlar:** qo'shish, tahrirlash, o'chirish, **bir nechta rasm yuklash** (birinchisi asosiy), o'lcham/og'irlik/qoldiq,
  narxning jonli hisobi; bir nechta mahsulotga bir tugma bilan **chegirma** qo'yish yoki sotuvdan olish.
- **Buyurtmalar:** holatni o'zgartirish (bekor qilinsa ombor qoldig'i qaytadi).
- **Foydalanuvchilar, Izohlar, Kategoriyalar, Bannerlar (slayder), Filiallar.**

## Narx qanday hisoblanadi
`narx = og'irlik (kg) × 1 kg narxi`, 100 so'mgacha yaxlitlanadi, keyin chegirma ayiriladi.
Masalan: 250 g × 120 000 so'm/kg = 30 000 so'm; 20% chegirma bilan 24 000 so'm.
Buyurtma narxi serverda (bazada) qayta hisoblanadi, shuning uchun mijoz narxni soxtalashtira olmaydi.

## Internetga chiqarish (bepul, oson): Vercel yoki Netlify
1. Loyihani GitHub'ga yuklang (`.env` fayli yuklanmaydi).
2. https://vercel.com -> **Add New Project** -> GitHub'dagi loyihani tanlang.
3. **Environment Variables** ga `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` ni kiriting -> **Deploy**.
4. Chiqqan manzilni Supabase **Authentication -> URL Configuration** ga (Site URL va Redirect URLs) qo'shing.
5. Domen (masalan `.uz`) ni Vercel **Domains** bo'limida ulang.

## Loyiha tuzilmasi
    supabase/schema.sql    baza jadvallari, xavfsizlik qoidalari, buyurtma funksiyasi
    supabase/seed.sql      namunaviy mahsulotlar
    src/pages/             do'kon sahifalari (Home, Products, ProductDetail, Cart, Login ...)
    src/admin/             boshqaruv paneli sahifalari
    src/components/        Header, ProductCard, Carousel ...
    src/contexts.jsx       kirish, savat, sevimlilar, xabarlar
    src/lib/               narx formulasi, ma'lumot olish, rasm yuklash
    src/styles.css         do'kon dizayni (ranglar tepasidagi :root da)
    src/admin.css          admin dizayni

## Xatolar bo'lsa
- **"Sozlash kerak" sahifasi chiqsa:** `.env` yo'q yoki noto'g'ri; tuzatgach `npm run dev` ni qayta ishga tushiring.
- **Mahsulotlar chiqmasa / "permission denied":** `schema.sql` to'liq ishga tushmagan; uni qaytadan Run qiling.
- **Rasm yuklanmasa:** siz admin ekaningizni (6-qadam) va `shop-images` bucket borligini (Storage bo'limi) tekshiring.
- **"Invalid login credentials":** email yoki parol xato; yoki email tasdiqlanmagan (5-qadam).
