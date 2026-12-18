# خزنة الفريق (Team Vault)

منصة تخزين سحابي آمنة ومصممة للفرق الطلابية لمشاركة ملفات PDF بشكل انتقائي مع عزل الصلاحيات وقياس الاستهلاك السحابي مع حماية الخصوصية.

## المزايا الرئيسية
- واجهة ثنائية اللغة بالكامل: العربية (RTL افتراضياً) والإنجليزية (LTR) مع تبديل فوري.
- تصميم متجاوب للجوال واللابتوب ومتوافق مع معايير إتاحة الوصول WCAG 2.2 AA.
- مصادقة وحفظ بيانات وصفية في PostgreSQL مع سياسات Row Level Security (RLS).
- تخزين ملفات PDF في حاوية سحابية خاصة (`vault-files`) وتنزيل عبر روابط موقّتة (Signed URLs).
- مشاركة انتقائية مع زميلات محددات وإمكانية إلغاء المشاركة فوراً.
- لوحة إدارة للمديرة تعرض عدد الحسابات وإجمالي المساحة المستخدمة دون كشف أسماء أو محتوى الملفات.

## الأوامر الأساسية
```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

## الوثائق المرفقة
- [PROJECT_EXECUTION_STANDARD.md](PROJECT_EXECUTION_STANDARD.md) — المعايير الدولية وخطة البوابات التنفيذية.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — المعمارية وعقود API وقاعدة البيانات.
- [docs/SECURITY_AND_PRIVACY.md](docs/SECURITY_AND_PRIVACY.md) — نموذج التهديدات ومعايير OWASP والخصوصية.
- [docs/OPERATIONS_AND_RECOVERY.md](docs/OPERATIONS_AND_RECOVERY.md) — النسخ الاحتياطي وخطة التعافي RTO/RPO.
- [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) — دليل النشر على Supabase و Netlify.
- [docs/PRESENTATION_SCRIPT.md](docs/PRESENTATION_SCRIPT.md) — ترتيب شرائح العرض وسيناريو التطبيق أمام الدكتور.
