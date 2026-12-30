# تنقل الآدمن: شريط سفلي، إعدادات في الأعلى، وطلبات الانضمام

Date: 2026-12-29
Status: مقترح للمراجعة

## الهدف

إزالة زر الهمبرغر واللوحة الجانبية على الموبايل نهائياً، واستبدالهما بشريط سفلي بستة تبويبات مثل واجهة الزبون. تنتقل الإعدادات إلى زر ترس في الهيدر مكان زر FK، ويسكن تسجيل الخروج أسفل صفحة الإعدادات بالأحمر مع تأكيد. يصبح «زيارة المتجر» زراً مختصراً في الهيدر.

## الأهداف

- حذف الهمبرغر ولوحة الـ Sheet الجانبية من تخطيط الآدمن.
- شريط سفلي ثابت على الموبايل فقط بستة تبويبات بالترتيب: الرئيسية، الطلبات، الزبائن، طلبات الانضمام، الأقسام، المنتجات.
- تبويب «طلبات الانضمام» يجمع التجار والمسوقين في صفحة بتبويبين.
- زر ترس في الهيدر يفتح `/admin/settings` بدل قائمة FK.
- تسجيل الخروج أسفل صفحة الإعدادات بلون أحمر مع نافذة تأكيد.
- زر «زيارة المتجر» مختصر في الهيدر: أيقونة ونص على الشاشات الكبيرة، وأيقونة فقط على الموبايل.
- شارات عدّ: عدد الطلبات الجديدة، وعدد طلبات الانضمام المعلقة.
- الشريط السفلي ثابت لا يختفي مع التمرير.

## غير الأهداف

- تغيير تصميم صفحات القوائم أو الجداول أو اللوحات الجانبية للسجلات.
- إظهار الشريط السفلي على الديسكتوب.
- تعديل الـ API أو مخططات الخادم.
- تغيير صفحة تسجيل الدخول.

## القرارات المعتمدة

1. الشريط السفلي على الموبايل فقط. الديسكتوب يحتفظ بالشريط الجانبي لكن بنفس التبويبات الستة: يدمج التجار والمسوقين في «طلبات الانضمام» ويحذف مجموعة الإعدادات.
2. صفحة جديدة `/admin/join-requests` بتبويبين «التجار» و«المسوقون». الرابطان القديمان يتحولان إليها.
3. زر ترس في الهيدر يفتح صفحة الإعدادات مباشرة.
4. تسجيل الخروج زر أحمر منفصل أسفل صفحة الإعدادات مع نافذة تأكيد.
5. «زيارة المتجر» زر مختصر في الهيدر، نصه يختفي على الموبايل.
6. شارات على تبويبي الطلبات وطلبات الانضمام: الطلبات الجديدة، والطلبات المعلقة من التجار والمسوقين.
7. الشريط السفلي ثابت دائماً.

## التصميم

### الهيدر (`src/modules/admin/shell/admin-header.tsx`)

- حذف زر الهمبرغر.
- حذف قائمة المستخدم (FK) و`DropdownMenu` الخاص بها ومنطق `signOut` منها.
- زر الإعدادات: أيقونة `Settings`، رابط `AppLink` إلى `/admin/settings`، `aria-label` من `admin.navSettings`، ويتلون عندما يبدأ المسار بـ `/admin/settings`. يحتل مكان زر FK آخر عنصر في مجموعة يسار الهيدر.
- زر زيارة المتجر: يبقى رابطاً إلى `storefrontUrl("/")` لكن بشكل مضغوط. أيقونة `ExternalLink` دائماً، ونص `common.viewStore` يظهر من `sm` فما فوق (`hidden sm:inline`). يفتح في تبويب جديد (`target="_blank" rel="noreferrer"`). `aria-label` دائماً.
- ترتيب المجموعة (DOM): زيارة المتجر، التنبيهات، تبديل المظهر، الإعدادات.

### الشريط السفلي (`src/modules/admin/shell/admin-bottom-nav.tsx`)

مكوّن جديد يظهر على الموبايل فقط (`md:hidden`). يستخدم نمط شريط الزبون: `fixed inset-x-0 bottom-0 z-40 border-t bg-background/92 backdrop-blur-xl`، ارتفاع `3.75rem` مع `env(safe-area-inset-bottom)`، وشبكة من ستة أعمدة.

| التبويب | المسار | الحالة النشطة | الشارة |
| --- | --- | --- | --- |
| الرئيسية | `/admin` | مطابقة تامة | لا |
| الطلبات | `/admin/orders` | المسار أو ما تحته | الطلبات بحالة `new` |
| الزبائن | `/admin/customers` | المسار أو ما تحته | لا |
| طلبات الانضمام | `/admin/join-requests` | المسار أو ما تحته، وأيضاً `/admin/merchants` و`/admin/marketers` | طلبات التجار المعلقة + طلبات المسوقين المعلقة |
| الأقسام | `/admin/categories` | المسار أو ما تحته | لا |
| المنتجات | `/admin/products` | المسار أو ما تحته | لا |

- الحالة النشطة: كبسولة `bg-primary text-primary-foreground` حول الأيقونة، والنص `font-black text-foreground`، مثل شريط الزبون. `aria-current="page"` على النشط.
- الحجم: نص `10px`، وسط، بسطرين كحد أقصى (`line-clamp-2 leading-tight`) حتى لا يفيض «طلبات الانضمام» على الشاشات الضيقة. `aria-label` يحمل الاسم الكامل دائماً.
- الشارة: دائرة حمراء صغيرة أعلى الأيقونة، تظهر عند العدد أكبر من صفر فقط. الطلبات من `app.orders.filter(o => o.status === "new").length`. طلبات الانضمام = تطبيقات التجار بحالة `pending` من `app.merchantApplications` + عدد المسوقين بحالة `pending` عبر `api.adminMarketers()` داخل `useQuery` بمفتاح `["admin", "marketers-pending"]` و`staleTime` 60 ثانية. إذا فشل نداء المسوقين تبقى شارة التجار فقط.
- الشريط ثابت ولا يختفي مع التمرير.

### الإطار (`src/modules/admin/shell/admin-frame.tsx`)

- حذف `Sheet` واللوحة المنزلقة و`mobileNav` وكل ما يتعلق بها.
- المحتوى الرئيسي يأخذ هامشاً سفلياً حتى لا يغطيه الشريط: `pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-3` بدل `py-3`.
- يبقى الشريط الجانبي على الديسكتوب مع زر الطي، ويبقى `navCollapsed` كما هو.

### الشريط الجانبي في `AdminShell.tsx`

- نفس التبويبات الستة: مجموعة بلا عنوان للرئيسية، «المبيعات والعملاء» (الطلبات، الزبائن، طلبات الانضمام)، «الكتالوج» (الأقسام، المنتجات).
- حذف مجموعة «إدارة المتجر» ورابط الإعدادات منها.
- شارة الطلبات الجديدة كما هي، وإضافة شارة لطلبات الانضمام المعلقة.
- `AdminShell` لم يعد يحتفظ بحالة `mobileNav`، ويعرض `AdminBottomNav` داخل الجذر.

### صفحة طلبات الانضمام

- مسار جديد `apps/admin/src/routes/admin/join-requests.tsx` بـ `validateSearch` يقبل `{ tab?, application?, marketer? }`. التبويب الافتراضي `merchants`.
- العنوان `admin.navJoinRequests` («طلبات الانضمام»).
- شريط تبويبين بعرض كامل تحت صف العنوان وقبل صف الفلاتر، بـ shadcn `Tabs` (`TabsList` و`TabsTrigger`). التبويبات: «التجار» (مفتاح جديد `admin.joinTabMerchants`) و«المسوقون» (`admin.navMarketers`). تغيير التبويب ينقل عبر `useAppNavigate` إلى `/admin/join-requests?tab=...` ويحذف معامل السجل الآخر.
- يُضاف إلى `AdminPage` خيار `headerTabs?: ReactNode` يُعرض بين صف العنوان وصف الأدوات.
- نقل منطق صفحة التجار الحالية إلى `src/modules/admin/join-requests/merchants-screen.tsx` ومنطق صفحة المسوقين إلى `marketers-screen.tsx`. كل شاشة تأخذ `tabs?: ReactNode` وتعرضه في `headerTabs`. تقرأ الشاشتان معامل البحث (`application` أو `marketer`) من `useAppLocation` وتبنيان روابط الفتح والإغلاق بـ `useAppNavigate` مع `tab=` الصحيح.
- الروابط القديمة: `/admin/merchants` تحوّل في `beforeLoad` إلى `/admin/join-requests?tab=merchants` مع تمرير `application`، و`/admin/marketers` إلى `?tab=marketers` مع تمرير `marketer`. يبقى `validateSearch` في المسارين القديمين لقراءة المعامل قبل التحويل.
- الجداول واللوحات والفلاتر والمفاتيح المترجمة تبقى كما هي دون تغيير سلوك.

### صفحة الإعدادات (`apps/admin/src/routes/admin/settings/index.tsx`)

- أسفل قائمة الأقسام الـ14: `Separator` ثم زر بعرض كامل `Button variant="destructive"` بارتفاع `h-12` وزوايا `rounded-2xl`، فيه أيقونة `LogOut` ونص `common.signOut`.
- الضغط يفتح `ConfirmDialog` من `@/shared/kit`: العنوان `settings.signOutTitle`، النص `account.signOutBody`، زر التأكيد `common.signOut`، و`destructive`.
- التأكيد يستدعي `app.signOut()` ثم `navigate("/admin/login")`.
- زر «زيارة المتجر» لا يظهر في هذه الصفحة ولا في قائمة الأقسام.

### مفاتيح الترجمة

- `packages/i18n/src/adminShell.ts`: إضافة `"admin.navJoinRequests": "طلبات الانضمام"` و`"admin.joinTabMerchants": "التجار"`.
- `packages/i18n/src/adminSettings.ts`: إضافة `"settings.signOutTitle": "تسجيل الخروج من لوحة الإدارة؟"`.
- يُعاد استخدام `common.signOut` و`common.viewStore` و`admin.navSettings` و`account.signOutBody` كما هي.

## الملفات

تعديل:

- `fikra-store-frontend/src/modules/admin/AdminShell.tsx`
- `fikra-store-frontend/src/modules/admin/shell/admin-header.tsx`
- `fikra-store-frontend/src/modules/admin/shell/admin-frame.tsx`
- `fikra-store-frontend/src/modules/admin/AdminPage.tsx`
- `fikra-store-frontend/apps/admin/src/routes/admin/merchants/index.tsx`
- `fikra-store-frontend/apps/admin/src/routes/admin/marketers/index.tsx`
- `fikra-store-frontend/apps/admin/src/routes/admin/settings/index.tsx`
- `fikra-store-frontend/packages/i18n/src/adminShell.ts`
- `fikra-store-frontend/packages/i18n/src/adminSettings.ts`

إنشاء:

- `fikra-store-frontend/src/modules/admin/shell/admin-bottom-nav.tsx`
- `fikra-store-frontend/src/modules/admin/join-requests/join-request-tabs.tsx`
- `fikra-store-frontend/src/modules/admin/join-requests/merchants-screen.tsx`
- `fikra-store-frontend/src/modules/admin/join-requests/marketers-screen.tsx`
- `fikra-store-frontend/apps/admin/src/routes/admin/join-requests.tsx`

## المخاطر والحدود

- `routeTree.gen.ts` يتولد آلياً عند بناء تطبيق الآدمن أو تشغيله. يجب تشغيل بناء الآدمن بعد إضافة المسار الجديد قبل فحص الأنواع.
- عنوان «طلبات الانضمام» طويل على شاشة 320px. الحل سطران بحد أقصى، ويُراجع على 360px.
- شارة المسوقين تعتمد على نداء إضافي عند فتح الآدمن. عند فشله تظهر شارة التجار فقط دون رسالة خطأ.
- `admin-header.tsx` و`admin-frame.tsx` فيهما `// @ts-nocheck` قديم. يُحذف عند إعادة كتابة الملفين إذا سمح الوقت، وإلا يبقيان كما هما مع تنظيف الاستيرادات غير المستخدمة.
