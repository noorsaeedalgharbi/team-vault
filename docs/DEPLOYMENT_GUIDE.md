# دليل النشر والتشغيل السحابي (Supabase + Netlify)

هذا الدليل يوضح خطوات ربط تطبيق «خزنة الفريق» بالسحابة الحقيقية مجاناً وتشغيله على رابط إنترنت مفتوح للجوال واللابتوب.

---

## الخطوة 1: إعداد قاعدة البيانات والتخزين السحابي (Supabase)

1. أنشئ مشروعاً جديداً مجانياً على [Supabase](https://supabase.com/).
2. من القائمة الجانبية، افتح **SQL Editor** ثم **New query**.
3. انسخ محتوى الملف `supabase/migrations/001_initial_schema.sql` بالكامل وشغّله (`Run`).
4. افتح استعلاماً جديداً، انسخ محتوى الملف `supabase/migrations/002_rls_and_storage.sql` بالكامل وشغّله (`Run`).
   - سيتولى هذا الملف تفعيل Row Level Security، وإنشاء حاوية التخزين الخاصة `vault-files`، ودوال المشاركة والإدارة المعزولة.

---

## الخطوة 2: تجهيز الحسابات الأربعة التجريبية

من لوحة Supabase، اذهب إلى **Authentication -> Users -> Add user -> Create new user** وأنشئ الحسابات الأربعة التالية (مع تفعيل خيار Auto Confirm User):

1. `shahad@teamvault.edu` (كلمة مرور قوية تختارها للفريق، مثلاً `TeamVault!2026`)
2. `nour@teamvault.edu` (كلمة مرور مثلاً `TeamVault!2026`)
3. `ghadeer@teamvault.edu` (كلمة مرور مثلاً `TeamVault!2026`)
4. `admin@teamvault.edu` (كلمة مرور مثلاً `TeamVaultAdmin!2026`)

بعد إنشاء المستخدمين الأربعة، افتح **SQL Editor** وشغّل محتوى الملف `supabase/seed/003_seed_trial_accounts.sql` لضبط الأسماء العربية والأدوار (`student` للطالبات و`admin` للمديرة).

---

## الخطوة 3: استخراج مفاتيح الربط وتشغيل المشروع محلياً

من لوحة Supabase اذهب إلى **Project Settings -> API** وانسخ:
- **Project URL**
- **anon / public key**

أنشئ ملف `.env` في المجلد الرئيسي للمشروع (بجانب `.env.example`) وضع فيه:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT-ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
VITE_MAX_PDF_SIZE_MB=10
VITE_SIGNED_URL_TTL_SECONDS=60
VITE_APP_VERSION=1.0.0
```

لتشغيل التطبيق محلياً:
```bash
npm install
npm run dev
```

---

## الخطوة 4: النشر على الإنترنت عبر Netlify

1. ارفع مجلد المشروع إلى GitHub (أو ابنِ المشروع عبر `npm run build` ثم اسحب مجلد `dist` إلى Netlify Drop).
2. في إعدادات الموقع على Netlify، اذهب إلى **Site configuration -> Environment variables** وأضف نفس المتغيرات الموجودة في `.env`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. أعد النشر (Trigger deploy). سيعمل التطبيق عبر رابط HTTPS آمن مع جميع التوجيهات ورؤوس الأمان من `netlify.toml`.
4. في إعدادات Supabase **Authentication -> URL Configuration**، أضف رابط موقع Netlify في **Site URL** و**Redirect URLs**.
