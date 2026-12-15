# برنامج المسوقين وكود الخصم — وثيقة التصميم

بتاريخ: 2026-12-15
المشروع: متجر فكرة (واجهة `mvp-store-frontend2` + باك اند Rust في `mvp-store-rust`)

## 1. الهدف والسبب

نريد برنامج مسوقين يشبه صفحة `arourtelecom.shop/customer/marketer`:

- صفحة عامة في واجهة الزبون للانضمام كمسوق، ورابط «انضم كمسوق» في الفوتر.
- المسوق يقدّم طلب انضمام، والآدمن يراجعه ويقبله ويحدد له كود خصم ونسبه.
- المسوق لديه لوحة خاصة يرى فيها كوده وحالة طلبه والطلبات التي جاءت بكوده وأرباحه.
- الزبون يدخل كود الخصم عند الطلب فيحصل على خصم، ويظهر الخصم في السلة والطلب والفاتورة.

السبب: زيادة المبيعات عبر المسوقين، وإعطاء كل مسوق حافزاً واضحاً (عمولة)، مع إبقاء التحكم الكامل لصاحب المتجر في نسب الخصم والعمولة.

## 2. القرارات التي اختارها المستخدم

1. **من يحدد النسب:** الآدمن لكل مسوق، مع نسب افتراضية عامة يضبطها الآدمن.
2. **النطاق:** تنفيذ متكامل — الباك اند Rust + الواجهة.
3. **تراكم الخصم:** خصم الكود يُطبَّق على إجمالي السلة **بعد** خصومات المنتجات.
4. **دخول المسوق:** هاتف + كلمة مرور (حساب حقيقي في الباك اند).
5. **استخدام الكود:** **لا حفظ تلقائي للكود من رابط إحالة**. على الزبون أن يدخل كود الخصم بنفسه في كل طلب؛ إن لم يُدخِل كوداً صالحاً لا يُحسب أي خصم.

## 3. الأهداف وغير الأهداف

**أهداف:**

- تقديم طلب انضمام كمسوق من الواجهة.
- قبول/رفض/إيقاف المسوق من لوحة الأدمن، وتعيين الكود ونسبة الخصم ونسبة العمولة.
- لوحة مسوق: الكود، الإحصائيات، الطلبات المنسوبة، حالة العمولة.
- إدخال الكود في السلة، والتحقق منه في الباك اند عند إنشاء الطلب، وتخزين الخصم والعمولة مع الطلب.
- ظهور الخصم في السلة، مراجعة الطلب، صفحة الطلب، الفاتورة، PDF، ورسالة واتساب.
- صفحة الأدمن: المسوقون + تفاصيل الطلب.

**غير أهداف (خارج هذه المرحلة):**

- روابط إحالة تُطبّق الكود تلقائياً أو تتبّع النقرات.
- كوبونات عامة بلا مسوق، أو أكثر من كود لنفس الطلب، أو كود بانتهاء صلاحية/حد استخدام.
- دفع الأرباح آلياً أو طلب سحب من المسوق؛ التسوية يدوية ويعلّمها الآدمن «مدفوعة».
- إشعارات للمسوق عند بيع جديد.
- تعديل الباك اند لأي دور غير admin/marketer/customer.

## 4. قيود المشروع

- الألوان من tokens في `src/styles.css`، والنصوص عبر `t()` في `src/lib/i18n.ts`.
- الثوابت التجريبية في `src/lib/store-config.ts` فقط. لا ثوابت جديدة هنا (بيانات المسوقين حقيقية في الباك اند).
- مدير الحزم `pnpm` فقط.
- الباك اند: Axum + sqlx + Postgres. الترحيلات ملفات `migrations/NNNN_*.sql` مضمّنة في `src/db.rs`.
- الطلب يُسعَّر في الباك اند (`src/v1_orders.rs::create_order`)؛ لا يُقبل أي خصم من الواجهة كقيمة نهائية.
- المشروعان غير مرفوعين إلى git، ولا commits إلا بطلب.

## 5. نموذج البيانات (migration `0012_marketers.sql`)

```sql
CREATE TABLE IF NOT EXISTS marketers (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending', -- pending | active | rejected | suspended
    customer_discount_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    commission_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    instagram TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_marketers_code
    ON marketers (upper(code)) WHERE code <> '';

CREATE TABLE IF NOT EXISTS marketer_defaults (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE,
    customer_discount_pct DOUBLE PRECISION NOT NULL DEFAULT 5,
    commission_pct DOUBLE PRECISION NOT NULL DEFAULT 5
);
INSERT INTO marketer_defaults (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_discount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS marketer_id UUID REFERENCES marketers(user_id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_pct DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_usd DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_paid_at TIMESTAMPTZ;
```

ملاحظات:

- حساب المسوق صف في `users` بدور `marketer`، وبريده الداخلي `<digits>@marketer.fikra.local` (لأن `users.email` إلزامي وفريد)، وكلمة المرور مخزّنة Argon2 كما في `v1_auth.rs`. الهاتف هو اسم الدخول.
- كود المسوق يُخزَّن بأحرف كبيرة. أثناء الانتظار/الرفض تكون قيمته `''` (الفهرس الفريد جزئي).
- النسب والأكواد تُخزَّن لقطةً (snapshot) على الطلب، فتغيير النسب لاحقاً لا يغيّر الطلبات القديمة.

### حقول `Order` الجديدة في الواجهة والـ API

`ApiOrder`/`Order` تضيف: `couponCode?: string`، `couponDiscountUsd: number`، `marketerId?: string`، `marketerName?: string`، `commissionPct: number`، `commissionUsd: number`، `commissionStatus: "none" | "pending" | "earned" | "paid" | "void"`.

## 6. قواعد المال

- **شرط الخصم:** وجود `discount_code` غير فارغ في طلب الإنشاء.
- **التحقق (في الباك اند فقط):** الكود موجود ومسوقه `status = 'active'` وحسابه `is_active`، ونسبة خصمه > 0. يُرفض أيضاً إذا كان هاتف الزبون (بعد تجريده من غير الأرقام) يساوي هاتف المسوق (لا عمولة على طلب المسوق لنفسه). الخطأ يعيد `400` مع `code: "invalid_coupon"`.
- **حساب الخصم:**
  - `subtotal` = مجموع أسعار البنود بعد خصومات المنتجات وأسعار الفئات (كما هو الآن في `create_order`).
  - `coupon_discount = round2(subtotal * customer_discount_pct / 100)`.
  - `total = max(0, subtotal - coupon_discount)`.
  - هذا هو `orders.total_usd` والرقم الذي يدفعه الزبون.
- **العمولة:**
  - `commission = round2(total * commission_pct / 100)` (نسبة من المبلغ الذي دفعه الزبون بعد خصم الكود).
  - `commission_status = 'pending'` عند إنشاء الطلب.
- **دورة حياة العمولة:**
  - عند جعل الطلب `completed`: `pending → earned`.
  - عند جعل الطلب `cancelled`: `pending|earned → void` (لا يُلغى `paid` آلياً).
  - الآدمن يعلّم `earned → paid` ويخزّن `commission_paid_at`.
- **مثال:** سلة 100$ بعد خصم المنتجات، كود بخصم 5% وعمولة 5%: خصم الزبون 5$، يدفع 95$، عمولة المسوق 4.75$.
- **الواجهة تعرض معاينة فقط:** عند إدخال الكود تستدعي `GET /marketers/code/:code` لعرض «خصم X%» وتحسب المعاينة من `cartTotalUsd`. الرقم النهائي دائماً من الباك اند عند إنشاء الطلب.

## 7. واجهات API الجديدة

مجلد جديد `src/v1_marketers.rs` يُسجَّل في `src/routes.rs` و`src/main.rs`.

**عامة (`/api/v1/marketers`):**

| الطريقة | المسار        | المدخل                                                       | المخرج                                                |
| ------- | ------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| POST    | `/apply`      | `{full_name, phone, password, instagram?, whatsapp?, note?}` | يفتح جلسة ويعيد `MarketerMe`                          |
| POST    | `/login`      | `{phone, password}`                                          | يفتح جلسة ويعيد `MarketerMe`                          |
| GET     | `/code/:code` | —                                                            | `{code, customerDiscountPct}` أو `400 invalid_coupon` |
| GET     | `/me`         | جلسة مسوق                                                    | `MarketerMe` أو `401/403`                             |

`MarketerMe`: `{id, fullName, phone, code, status, customerDiscountPct, commissionPct, createdAt, stats: {ordersCount, ordersTotalUsd, pendingUsd, earnedUsd, paidUsd}, orders: [{no, createdAt, status, totalUsd, couponDiscountUsd, commissionUsd, commissionStatus}]}`.

قواعد `apply`: الاسم مطلوب، الهاتف 8–15 رقماً بعد التطبيع (نفس `normalize_phone`)، كلمة المرور ≥ 8، لا يوجد مستخدم مسوق آخر بنفس أرقام الهاتف. إنشاء `users` (role=`marketer`) و`marketers` بقيم النسب الافتراضية من `marketer_defaults` والحالة `pending`. إنشاء جلسة عبر `create_session` وإرجاع كوكي الجلسة.

**الأدمن (`/api/v1/admin/marketers`، تتطلب `current_admin`):**

| الطريقة | المسار                 | المدخل                                                              |
| ------- | ---------------------- | ------------------------------------------------------------------- |
| GET     | `/`                    | — (قائمة مع إحصائيات)                                               |
| GET     | `/defaults`            | — → `{customerDiscountPct, commissionPct}`                          |
| PUT     | `/defaults`            | `{customer_discount_pct, commission_pct}`                           |
| POST    | `/:id/approve`         | `{code, customer_discount_pct, commission_pct}` → الحالة `active`   |
| POST    | `/:id/reject`          | — → `rejected`                                                      |
| POST    | `/:id/status`          | `{status: "active" \| "suspended"}`                                 |
| PUT     | `/:id`                 | `{code, customer_discount_pct, commission_pct}` (تعديل النسب/الكود) |
| POST    | `/:id/commissions/pay` | `{orders: ["FK-102401", ...]}` → `earned → paid` لهذا المسوق فقط    |

التحقق: `code` بعد `trim` و`to_uppercase` يطابق `^[A-Z0-9_-]{3,20}$` وغير مستخدم لمسوق آخر؛ النسب أرقام بين 0 و100 (الخصم > 0 عند القبول). `:id` هو `user_id`.

**الطلبات:** `POST /api/v1/orders` يقبل `discount_code?: string`. استجابة الطلب تضيف الحقول الجديدة. `POST /api/v1/admin/orders/:no/status` يحدّث حالة العمولة حسب القواعد أعلاه.

`AppError` يكتسب `Coupon(String)` (HTTP 400، `code = "invalid_coupon"`).

## 8. تجربة الواجهة

### 8.1 الزبون

```
السلة (درج أو صفحة /cart)
┌─────────────────────────────────────┐
│ [ كود الخصم ............ ] [ تطبيق ]│
│ أو بعد التطبيق:                      │
│ [ ✓ خصم 5% بكود SARA10 ] [ إزالة ]   │
│ المجموع الفرعي            $100.00    │
│ خصم الكود (SARA10)        −$5.00     │
│ الإجمالي                  $95.00     │
└─────────────────────────────────────┘
```

- `app.coupon = { code, pct } | null` في `app-state` يُحفظ مع السلة في localStorage، ويُصفَّر عند: إتمام الطلب، حذف الكود، إفراغ السلة.
- **لا يُقرأ أي `?ref=` أو `?code=` من الرابط** (تنفيذ لقرار المستخدم).
- الحقل يقبل الإدخال بأي حالة أحرف؛ يُحوَّل لعرضه بأحرف كبيرة. إن كان الكود غير صالح تظهر رسالة `t("coupon.invalid")`.
- مراجعة الطلب في `/checkout` تعرض سطر الخصم والإجمالي النهائي، و`placeOrder` يرسل `discount_code: app.coupon?.code`.
- بعد نجاح الطلب: يُصفَّر الكود، ويُخزَّن الطلب مع حقول الخصم من استجابة الباك اند.
- الفاتورة، صفحة الطلب للزبون، PDF، رسالة واتساب: سطر «خصم الكوبون (CODE)» وسطر الإجمالي النهائي. أسعار البنود تبقى كما هي (الخصم على مستوى الطلب).

### 8.2 صفحة المسوق `/marketer` (`src/routes/_store.marketer.tsx`)

```
┌───────────────────────────────────────────┐
│  برنامج المسوقين                           │
│  شارك كودك واربح عمولة على كل طلب           │
│  1 سجّل/أنشئ حساباً  2 قدّم طلبك  3 انتظر   │
├───────────────────────────────────────────┤
│ [تسجيل الدخول]  [تقديم طلب انضمام]          │
│  الهاتف، كلمة المرور      الاسم، الهاتف،     │
│                            كلمة المرور،     │
│                            إنستغرام/واتساب،  │
│                            ملاحظة           │
└───────────────────────────────────────────┘
```

بعد تسجيل الدخول:

- `pending`: بطاقة «طلبك قيد المراجعة».
- `rejected` / `suspended`: رسالة الحالة + (للموقوف) تواصل مع المتجر.
- `active`: بطاقة الكود مع زر نسخ، ونسبة الخصم للزبون ونسبة العمولته، بطاقات الإحصائيات (طلبات، مبيعات، عمولات معلّقة/مستحقة/مدفوعة)، وجدول الطلبات المنسوبة مع حالة العمولة لكل طلب.
- زر تسجيل الخروج يستدعي `/api/v1/auth/logout`.
- الفوتر: رابط «انضم كمسوق» في عمود «روابط سريعة» إلى `/marketer`.

### 8.3 لوحة الأدمن `/admin/marketers` (`src/routes/admin/marketers/index.tsx`)

- عنصر «المسوقون» في `AdminShell` ضمن مجموعة «المبيعات» (بعد الزبائن).
- شريط: بحث + فلتر الحالة (الكل/قيد المراجعة/نشط/موقوف/مرفوض) بنفس نمط بقية الصفحات.
- جدول: الاسم، الهاتف، الكود، حالة، خصم الزبون %، العمولة %، طلبات/مبيعات/عمولات، إجراءات.
- «قبول» يفتح نافذة تعبئة: الكود (مقترح `FIKRA` + 3 أرقام)، نسبة خصم الزبون، نسبة العمولة، مع القيم الافتراضية من `defaults`.
- «تعديل» لنفس الحقول؛ «إيقاف»/«إعادة تفعيل»؛ «رفض» لطلب قيد المراجعة.
- بطاقة «افتراضيات المسوقين» لحفظ `defaults`.
- جدول الطلبات ضمن صف قابل للتوسيع أو صفحة تفاصيل، مع زر «تعليم مدفوعة» للطلبات `earned`.
- صفحة الطلب `/admin/orders/$orderNo` تعرض بطاقة: الكود، خصم الكود، المسوق، نسبة العمولة، العمولة، حالة العمولة.

## 9. حالات وأخطاء يجب أن تعمل

- كود فارغ أو غير موجود أو بمسوق موقوف/مرفوض/قيد المراجعة → `invalid_coupon`، ولا يُطبَّق أي خصم.
- كود يستخدمه المسوق على رقمه → `invalid_coupon`.
- خصم يساوي أو يتجاوز الإجمالي (نسبة 100) → الإجمالي لا يصبح سالباً (`max(0, ...)`).
- إتمام طلب فيه كود وبعده فتح السلة → لا كود مفعّل (يجب إدخاله من جديد).
- إعادة تحميل الصفحة قبل إتمام الطلب → الكود المفعّل يبقى مع السلة، لكن لا يُملأ تلقائياً من أي رابط.
- تسجيل مسوق بهاتف مسوق موجود → خطأ واضح، ولا يتغير الحساب القديم.
- كود مستخدم لمسوق آخر → خطأ تحقق عند القبول/التعديل.
- إلغاء طلب فيه عمولة معلّقة → تصبح `void` ولا تُحتسب ضمن المستحقات.
- طلب من مسوق موقوف بعد إنشائه → العمولة تبقى كما هي (اللقطة على الطلب)، والإيقاف يمنع الأكواد الجديدة فقط.
- كلمات المرور لا تُعاد أبداً في أي استجابة.

## 10. الملفات المتأثرة

**الباك اند (`mvp-store-rust`):**

- جديد: `migrations/0012_marketers.sql`، `src/v1_marketers.rs`.
- تعديل: `src/db.rs` (إضافة الترحيل)، `src/main.rs` (mod)، `src/routes.rs` (nest)، `src/v1_orders.rs` (حقول الطلب + الكود + العمولة + حالة العمولة)، `src/v1_auth.rs` (دوال hash/verify مشتركة)، `src/errors.rs` (`Coupon`).

**الواجهة (`mvp-store-frontend2`):**

- جديد: `src/routes/_store.marketer.tsx`، `src/routes/admin/marketers/index.tsx`، `src/components/admin/MarketerDialog.tsx` (اختياري لفصل النافذة).
- تعديل: `src/lib/mock.ts`، `src/lib/api.ts`، `src/lib/app-state.tsx`، `src/lib/i18n.ts`، `src/lib/pdf-export.ts`، `src/lib/order-whatsapp.ts`، `src/components/store/Chrome.tsx` (الفوتر + `CartContents`)، `src/routes/_store.checkout.tsx`، `src/routes/_store.account.tsx`، `src/routes/_store.account.orders.$orderNo.tsx`، `src/components/InvoiceSheet.tsx`، `src/components/OrderWhatsAppHandoff.tsx`، `src/routes/admin/orders/index.tsx`، `src/routes/admin/orders/$orderNo.tsx`، `src/routes/admin/customers/$id.tsx`، `src/components/admin/AdminShell.tsx`.

## 11. ما تبقى للباني

- تفاصيل تنسيق الشاشات وفق `src/components/ui/*` وأنماط الصفحات المجاورة.
- اختيار تسميات i18n وترتيب مفاتيحها بما يطابق الموجود.
- اقتراح الكود الأولي في نافذة القبول.
- التحقق اليدوي النهائي عبر curl/المتصفح حسب خطوات الخطة.
