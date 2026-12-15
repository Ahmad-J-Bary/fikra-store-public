# برنامج المسوقين وكود الخصم — خطة التنفيذ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** إضافة برنامج مسوقين متكامل: صفحة انضمام/دخول للمسوق، لوحة أدمن لإدارة المسوقين والأكواد والنسب، كود خصم يدخله الزبون عند الطلب، وعمولات محسوبة ومخزّنة في الباك اند.

**Architecture:** جدول `marketers` مرتبط بـ `users` (role `marketer`) + أعمدة خصم/عمولة على `orders`. وحدة Axum جديدة `v1_marketers.rs` تقدم نقاط عامة ومسوق وأدمن. الواجهة تستدعي API عبر `src/lib/api.ts`، وتخزّن الكود المفعّل في حالة السلة فقط، ويعيد الباك اند حسابه عند `create_order`.

**Tech Stack:** Rust/Axum/sqlx/Postgres، TanStack Start/React/TypeScript، Tailwind tokens، vitest.

**Spec:** `docs/superpowers/specs/2026-12-15-marketers-design.md`

## Global Constraints

- لا commits ولا push (المشروعان غير مرفوعين، لا يُطلب commit).
- الألوان من tokens في `src/styles.css`، النصوص عبر `t()` في `src/lib/i18n.ts`.
- مدير الحزم `pnpm` فقط، والتحقق النهائي بـ `pnpm typecheck` و`cargo build` (من `D:\QMIND\mvp-store-rust`).
- الطلب يُسعَّر في الباك اند؛ لا تُقبل نسبة/قيمة خصم من الواجهة.
- لا حفظ تلقائي لكود من رابط؛ الكود يُدخل يدوياً في كل طلب.
- النسب: خصم الكود على `subtotal` بعد خصومات المنتجات، والعمولة على `total` بعد خصم الكود، مع `round2(x) = (x * 100.0).round() / 100.0`.
- `db.rs` يقسم ملف الترحيل على `;` — كل جملة SQL واحدة مستقلة.

## Review Focus

- كود غير موجود/موقوف/مرفوض/قيد المراجعة: يجب أن يفشل الطلب بـ `invalid_coupon` أبداً لا أن يُطبَّق خصم.
- كود المسوق على هاتف المسوق نفسه: يُرفض.
- نسبة خصم 100% أو أعلى: الإجمالي لا يصبح سالباً.
- إتمام طلب بعده طلب جديد: الكود يُصفَّر ولا يُحسب خصم على الطلب التالي بلا إدخال.
- إلغاء/إكمال الطلب: حالة العمولة تتغير وفق القواعد، و«مدفوعة» لا يعيدها الإلغاء.

---

### Task 1: الترحيل وحقول الطلب والخصم والعمولة في الباك اند

**Files:**

- Create: `../mvp-store-rust/migrations/0012_marketers.sql`
- Modify: `../mvp-store-rust/src/db.rs`, `../mvp-store-rust/src/errors.rs`, `../mvp-store-rust/src/v1_orders.rs`

**Interfaces:**

- Produces: جداول `marketers`, `marketer_defaults` وأعمدة `orders.coupon_code/coupon_discount_usd/marketer_id/commission_pct/commission_usd/commission_status/commission_paid_at`.
- Produces: `AppError::Coupon(String)` (400، `code = "invalid_coupon"`).
- Produces: `CreateOrderRequest.discount_code: Option<String>`.
- Produces: `OrderDto` بحقول `couponCode`, `couponDiscountUsd`, `marketerId`, `marketerName`, `commissionPct`, `commissionUsd`, `commissionStatus`.
- Produces: `pub fn round2(value: f64) -> f64` في `v1_orders.rs` (أو `pub(crate)`).
- Produces: `create_order` يستخدم `normalize_code(&str) -> String` (trim + uppercase) و`digits_only(&str) -> String`.

- [ ] **Step 1: اكتب الترحيل** بالمحتوى الحرفي من القسم 5 في وثيقة التصميم (`0012_marketers.sql`).
- [ ] **Step 2: سجّل الترحيل** في `src/db.rs` بإضافة `include_str!("../migrations/0012_marketers.sql")` في نهاية `MIGRATIONS`.
- [ ] **Step 3: أضف `Coupon`** في `AppError` (`errors.rs`): `#[error("{0}")] Coupon(String)`؛ في `status_code` → `StatusCode::BAD_REQUEST`؛ في `code()` → `Some("invalid_coupon")`؛ وأضف `pub fn coupon(msg: &str) -> Self`.
- [ ] **Step 4: عدّل `v1_orders.rs`:**
  - أضف الحقول الجديدة إلى `CreateOrderRequest` (`#[serde(default)] pub discount_code: Option<String>`)، و`OrderDto`، و`OrderRow`، و`ItemRow` لا يتغير.
  - في `load_orders`: غيّر استعلام الطلبات ليقرأ الأعمدة الجديدة مع `LEFT JOIN users mu ON mu.id = o.marketer_id` لقراءة `mu.full_name AS marketer_name`؛ املأ الحقول (مع `None`/`0.0`/`"none"` عند الغياب).
  - في `create_order` بعد حلقة البنود وقبل حساب `count`/`order_no`:
    1. إن وُجد `discount_code` غير فارغ بعد `trim`: طبّع الكود، استعلم:
       ```sql
       SELECT m.user_id, u.phone, m.customer_discount_pct, m.commission_pct
       FROM marketers m JOIN users u ON u.id = m.user_id
       WHERE upper(m.code) = $1 AND m.status = 'active' AND u.is_active = TRUE
       ```
       إن لم يوجد → `AppError::coupon("Invalid discount code")`. إن تطابق `digits_only(body.phone) == digits_only(user_phone)` → `AppError::coupon("You cannot use your own code")`. إن كانت النسبة ≤ 0 → `AppError::coupon("Invalid discount code")`.
       احسب `coupon_discount = round2(total * pct / 100.0)`، ثم `total = (total - coupon_discount).max(0.0)`، و`commission = round2(total * commission_pct / 100.0)`.
    2. إن لم يوجد كود: `coupon_discount = 0.0`, `commission = 0.0`, `commission_status = "none"`.
    3. مخزّن `orders` يشمل `coupon_code, coupon_discount_usd, marketer_id, commission_pct, commission_usd, commission_status` (القيمة `'pending'` إن وُجد مسوق وإلا `'none'`). `total_usd` يُخزَّن بعد الخصم.
  - في نص واتساب للطلب: إن وُجد خصم أضف سطراً `الخصم ({code}): -$X` واستخدم الإجمالي النهائي.
  - في `update_status` بعد تحديث الحالة:
    - `completed` → `UPDATE orders SET commission_status='earned' WHERE order_no=$1 AND commission_status='pending'`
    - `cancelled` → `UPDATE orders SET commission_status='void' WHERE order_no=$1 AND commission_status IN ('pending','earned')`
- [ ] **Step 5: أضف اختبارات وحدة صغيرة** في نهاية `v1_orders.rs` (`#[cfg(test)] mod tests`) لـ `round2(4.745) == 4.75` و`normalize_code(" sara10 ") == "SARA10"` و`digits_only("+963 900-000") == "963900000"`.
- [ ] **Step 6: تحقق** (بعد إعادة بناء الباك اند لاحقاً في Task 2): `cargo test` في `../mvp-store-rust` ينجح.

### Task 2: وحدة المسوقين `v1_marketers.rs` وربط المسارات

**Files:**

- Create: `../mvp-store-rust/src/v1_marketers.rs`
- Modify: `../mvp-store-rust/src/main.rs`, `../mvp-store-rust/src/routes.rs`, `../mvp-store-rust/src/v1_auth.rs` (دوال hash/verify عامة)

**Interfaces:**

- Consumes: جداول Task 1، `current_admin`, `create_session`, `session_cookie`.
- Produces في `v1_auth.rs`:
  - `pub fn hash_password(password: &str) -> Result<String, AppError>`
  - `pub fn verify_password(password: &str, hash: &str) -> bool`
    (يستخدمهما `register`/`login` الحاليان أيضاً لتفادي التكرار).
- Produces: `pub fn router() -> Router<AppState>` (المسارات العامة) و`pub fn admin_router() -> Router<AppState>`.
- Produces JSON (camelCase): `MarketerMe`, `MarketerAdminRow`, `MarketerDefaults`, `CodeInfo { code, customer_discount_pct }`.

- [ ] **Step 1: استخرج دوال كلمة المرور** إلى `v1_auth.rs` واستبدل الاستدعاءات في `register`/`login`.
- [ ] **Step 2: أنشئ `v1_marketers.rs`:**
  - `router()`: `/apply` POST، `/login` POST، `/code/:code` GET، `/me` GET.
  - `admin_router()`: `/` GET، `/defaults` GET/PUT، `/:id/approve` POST، `/:id/reject` POST، `/:id/status` POST، `/:id` PUT، `/:id/commissions/pay` POST.
  - `apply`: تحقق من الاسم والهاتف (8–15 رقماً بعد استخراج الأرقام) وكلمة المرور (≥ 8). تحقق ألا يوجد `users.phone` مطابق بدور `marketer`. اقرأ الافتراضيات من `marketer_defaults` (استخدم 5/5 إن لم يوجد صف). أنشئ `users(id, email = format!("{digits}@marketer.fikra.local"), password_hash, full_name, phone, role='marketer')` و`marketers(user_id, status='pending', customer_discount_pct, commission_pct, instagram, whatsapp, note)`. أنشئ جلسة وأعد `MarketerMe` مع كوكي الجلسة.
  - `login`: ابحث عن `users` بدور `marketer` حيث أرقام الهاتف تطابق (`regexp_replace(phone,'[^0-9]','','g') = $1`)، تحقق من كلمة المرور بـ `verify_password`، أنشئ جلسة، أعد `MarketerMe`.
  - `me`: `current_user` ثم تأكد `role == "marketer"` وإلا `Forbidden`، واقرأ صف `marketers` (إن لم يوجد → `Forbidden`). ابنِ `stats` و`orders` من `orders` حيث `marketer_id = user_id` (مرتبة تنازلياً بالتاريخ). `pendingUsd = sum(commission_usd) where commission_status='pending'`، وهكذا لـ earned/paid. `ordersTotalUsd = sum(total_usd)`.
  - `code_info`: طبّع الكود وتحقّق من مسوق `active` وحسابه نشط؛ أعد `{code, customer_discount_pct}` أو `AppError::coupon`.
  - `admin_*`: `current_admin` في كل دالة. `list`: كل صفوف `marketers` مع `users.full_name, phone` وإحصائيات مجمعة من `orders`. `approve`: تحقق من `code` (`^[A-Z0-9_-]{3,20}$` بعد التطبيع) وتفرّده بين `marketers` ما عدا `:id`، والنسب ضمن 0..=100 والخصم > 0؛ `UPDATE marketers SET code, customer_discount_pct, commission_pct, status='active', updated_at=now()` و`UPDATE users SET is_active=TRUE`. `reject`: `status='rejected'`. `status`: فقط `active` أو `suspended`. `PUT /:id`: تحديث الكود/النسب بتحقق مماثل (الكود الفريد يُفحص إن كان غير فارغ). `pay`: `UPDATE orders SET commission_status='paid', commission_paid_at=now() WHERE marketer_id=$1 AND order_no = ANY($2) AND commission_status='earned'`.
  - `defaults`: قراءة/تحديث صف `marketer_defaults` مع تحقق 0..=100.
- [ ] **Step 3:** `main.rs`: `mod v1_marketers;`. `routes.rs`: `.nest("/v1/marketers", v1_marketers::router())` و`.nest("/v1/admin/marketers", v1_marketers::admin_router())`.
- [ ] **Step 4: ابنِ وأعد تشغيل الباك اند:** `cargo build` ثم أوقف العملية `27388` وشغّل `./target/debug/mvp-store-rust.exe`، وتأكد `curl --noproxy '*' http://127.0.0.1:3000/api/v1/marketers/code/NOPE` يعيد 400 و`code=invalid_coupon`، و`GET /api/v1/products` يعيد 200.

### Task 3: أنواع الواجهة وعميل API ومفاتيح النصوص

**Files:**

- Modify: `src/lib/mock.ts`, `src/lib/api.ts`, `src/lib/i18n.ts`

**Interfaces:**

- Produces في `mock.ts`: حقول `Order` الجديدة (`couponCode`, `couponDiscountUsd`, `marketerId`, `marketerName`, `commissionPct`, `commissionUsd`, `commissionStatus`), نوع `CommissionStatus`, ودالة `orderGrandUsd(o: Order): number = Math.max(0, orderTotalUsd(o) - (o.couponDiscountUsd ?? 0))`.
- Produces في `api.ts`: `ApiOrder` بالحقول الجديدة و`toOrder` يملؤها بقيم افتراضية (0 / "none")، `CreateOrderInput.discount_code?: string`.
- Produces في `api.ts`: أنواع `MarketerMe`, `MarketerOrder`, `MarketerStats`, `MarketerAdminRow`, `MarketerDefaults`, `MarketerApplyInput`، ودوال:
  - `api.applyMarketer(input)`, `api.loginMarketer(phone, password)`, `api.lookupCoupon(code): Promise<{code, customerDiscountPct}>`, `api.marketerMe()`, `api.logout()`
  - `api.adminMarketers()`, `api.marketerDefaults()`, `api.saveMarketerDefaults(pct)`, `api.approveMarketer(id, {code, customer_discount_pct, commission_pct})`, `api.rejectMarketer(id)`, `api.setMarketerStatus(id, status)`, `api.updateMarketer(id, {...})`, `api.payMarketerCommissions(id, orders)`
  - `api.placeOrder`/`createOrder` تمرر `discount_code` كما هي.
- Produces في `i18n.ts`: مفاتيح `coupon.*`, `marketer.*`, `adminMarketers.*`, `footer.joinMarketer` («انضم كمسوق»), `admin.navMarketers` («المسوقون»), `status.commissionPending/Earned/Paid/Void`، `adminOrders.couponDiscount`، `adminOrders.commission`.

- [ ] **Step 1:** عدّل `mock.ts` بإضافة الحقول والدالة والنوع.
- [ ] **Step 2:** عدّل `api.ts` — تذكّر أن `request` يرفق الكوكي تلقائياً (`credentials: "include"`)، لذا جلسة المسوق تعمل بلا تغيير. أضف `toOrder` للحقول الجديدة.
- [ ] **Step 3:** أضف مفاتيح `i18n.ts` بالعربية والإنجليزية (بعض المفاتيح الحالية أحادية اللغة؛ اتبع نمط الملف القريب).
- [ ] **Step 4:** تحقق: `pnpm typecheck` يعرض أخطاء الأماكن التي تحتاج حقول `Order` الجديدة فقط (تتم معالجتها في المهام التالية). أكملها حتى يمر في نهاية Task 5.

### Task 4: حالة كود الخصم في السلة ومراجعة الطلب

**Files:**

- Modify: `src/lib/app-state.tsx`, `src/components/store/Chrome.tsx`, `src/routes/_store.checkout.tsx`

**Interfaces:**

- Consumes: `api.lookupCoupon`, `orderGrandUsd`.
- Produces في `AppContextValue`:
  - `coupon: { code: string; pct: number } | null`
  - `couponDiscountUsd: number` (`round2(cartTotalUsd * pct / 100)`)
  - `cartGrandTotalUsd: number` (`Math.max(0, cartTotalUsd - couponDiscountUsd)`)
  - `applyCoupon: (code: string) => Promise<void>` (يرمي خطأ عند كود غير صالح)
  - `removeCoupon: () => void`
- PersistedState يضيف `coupon: { code: string; pct: number } | null` بقيمة ابتدائية `null` (يُدمج تلقائياً عبر `stored` الموجود).

- [ ] **Step 1:** في `app-state.tsx` أضف الحقول أعلاه. `applyCoupon`: طبّع الكود (trim + uppercase)، إن كان فارغاً ارمِ خطأ، استدعِ `api.lookupCoupon`، ثم `patch({ coupon: { code: info.code, pct: info.customerDiscountPct } })`. `removeCoupon`: `patch({ coupon: null })`. صفّر الكود في `placeOrder` (داخل `setState` بعد النجاح `coupon: null`) وفي `clearCart`. تفعيل `value` بالحقول الجديدة وإضافتها لمصفوفة التبعيات.
- [ ] **Step 2:** في `Chrome.tsx` داخل `CartContents` (فوق سطر `cart.subtotal`) أضف صندوق الكود: إن لا يوجد `coupon` فحقل إدخال + زر «تطبيق» (يستدعي `app.applyCoupon`، وعند الخطأ `toast.error(t("coupon.invalid"))`، مع `disabled` أثناء الطلب)؛ وإن وُجد فبطاقة «كود X مطبّق — خصم Y%» + زر إزالة. ثم أسطر: المجموع الفرعي، «خصم الكود (CODE)» بـ `−app.couponDiscountUsd`، والإجمالي `app.cartGrandTotalUsd` (الأخير بخط بارز). استخدم tokens `bg-surface-muted`, `text-success`، و`ltr-iso` للكود.
- [ ] **Step 3:** في `_store.checkout.tsx`: استبدل عرض `total` في مراجعة الطلب بـ `app.cartGrandTotalUsd`، وأضف سطر خصم الكود إن وُجد، وأرسل `discount_code: app.coupon?.code` في `placeOrder` (أضفه لوسيط `placeOrder` في `app-state` ثم إلى `api.createOrder`).
- [ ] **Step 4:** تحقق لاحقاً مع Task 5 عبر `pnpm typecheck` ثم اختبار المتصفح.

### Task 5: عرض الخصم والعمولة في الطلبات والفواتير وPDF

**Files:**

- Modify: `src/components/InvoiceSheet.tsx`, `src/lib/pdf-export.ts`, `src/components/OrderWhatsAppHandoff.tsx`, `src/routes/_store.account.tsx`, `src/routes/_store.account.orders.$orderNo.tsx`, `src/routes/admin/orders/index.tsx`, `src/routes/admin/orders/$orderNo.tsx`, `src/routes/admin/customers/$id.tsx`

**Interfaces:**

- Consumes: `orderGrandUsd`, `order.couponCode/couponDiscountUsd`, `order.marketerName/commissionPct/commissionUsd/commissionStatus`.
- Produces: `OrderWhatsAppHandoff` يستخدم `orderGrandUsd` للإجمالي (القيمة الافتراضية في `orderTotalUsd` تبقى مجموع البنود).

- [ ] **Step 1:** استبدل `orderTotalUsd(order)` بـ `orderGrandUsd(order)` في الأماكن التي تعرض ما يدفعه الزبون: `InvoiceSheet`, `_store.account.tsx` (سطر 364), `_store.account.orders.$orderNo.tsx`, `admin/orders/index.tsx` (سطرا 203 و237), `admin/orders/$orderNo.tsx` (`total`), `admin/customers/$id.tsx`, `OrderWhatsAppHandoff.tsx`, `pdf-export.ts` (إجمالي HTML/Canvas).
- [ ] **Step 2:** `InvoiceSheet` و`pdf-export` و`_store.account.orders.$orderNo.tsx`: إن `couponDiscountUsd > 0` أضف سطر «خصم الكوبون (CODE)» بالقيمة السالبة قبل الإجمالي النهائي. في `pdf-export` أضف حقل `couponLine?: string` في `OrderPdfInput` (أو أضف السطر مباشرة من `order` في موضع الإجمالي) ليعمل في PDF.
- [ ] **Step 3:** `admin/orders/$orderNo.tsx`: أضف بطاقة بعد ملخص الطلب تعرض الكود (إن وُجد)، خصم الكود، اسم المسوق، نسبة العمولة، قيمة العمولة، وحالة العمولة عبر `t("status.commission...")`. أضف `marketerName` و`commission*` إلى ما يبنيه `toOrder`.
- [ ] **Step 4:** `pnpm typecheck` يجب أن يمر الآن (بعد Task 3–5). أصلح أي خطأ أنواع.

### Task 6: صفحة المسوق `/marketer` ورابط الفوتر

**Files:**

- Create: `src/routes/_store.marketer.tsx`
- Modify: `src/components/store/Chrome.tsx` (الفوتر)

**Interfaces:**

- Consumes: `api.applyMarketer`, `api.loginMarketer`, `api.marketerMe`, `api.logout`، types من Task 3.
- Produces: مسار `/marketer` بلا `validateSearch` (لا يستقبل كوداً من الرابط).

- [ ] **Step 1:** أنشئ `_store.marketer.tsx` بنمط `_store.login.tsx` (TanStack `createFileRoute("/_store/marketer")`، `head` عنوان «برنامج المسوقين | متجر فكرة»). الحالة: `loading` أثناء `api.marketerMe()` عند التركيب؛ إن 401 → نموذج الدخول/الانضمام؛ إن نجح → عرض حسب الحالة.
- [ ] **Step 2:** واجهة غير المسجّل: عنوان ووصف وثلاث خطوات مرقمة (سجّل الدخول/أنشئ حساباً — قدّم طلبك — انتظر الموافقة فيظهر كودك)، ثم تبويبان/قسمان: «تسجيل الدخول» (هاتف + كلمة مرور) و«تقديم طلب انضمام» (الاسم، الهاتف، كلمة المرور، إنستغرام/واتساب اختيارياً، ملاحظة). استخدم `Field`, `Input`, `Button`, `toast` وألوان tokens. عند النجاح حدّث الحالة بالبيانات المعادة (الجلسة تُفتح عبر الكوكي).
- [ ] **Step 3:** لمسجّل الدخول: `pending` → بطاقة «طلبك قيد المراجعة»؛ `rejected` → رسالة رفض؛ `suspended` → رسالة إيقاف؛ `active` → بطاقة الكود (خط كبير `ltr-iso`) + زر نسخ + نسب (خصم الزبون X%، عمولتك Y%) + بطاقات الإحصائيات + جدول الطلبات (رقم، تاريخ، حالة الطلب، الإجمالي، عمولة، حالة العمولة) أو حالة فارغة. زر تسجيل الخروج يستدعي `api.logout()` ويعيد الحالة لنموذج الدخول.
- [ ] **Step 4:** في فوتر `Chrome.tsx` ضمن `nav` «روابط سريعة» أضف `<Link to="/marketer" ...>{t("footer.joinMarketer")}</Link>`.
- [ ] **Step 5:** تحقق: `pnpm typecheck` يمر، ثم افتح `/marketer` في المتصفح وتأكد من الرابط في الفوتر وظهور النموذجين.

### Task 7: صفحة الأدمن `/admin/marketers` وربط التنقل

**Files:**

- Create: `src/routes/admin/marketers/index.tsx`
- Modify: `src/components/admin/AdminShell.tsx`

**Interfaces:**

- Consumes: `api.adminMarketers`, `api.marketerDefaults`, `api.saveMarketerDefaults`, `api.approveMarketer`, `api.rejectMarketer`, `api.setMarketerStatus`, `api.updateMarketer`, `api.payMarketerCommissions`.
- Produces: مسار `/admin/marketers` وعنصر تنقل `{ to: "/admin/marketers", labelKey: "admin.navMarketers", Icon: Handshake }` في مجموعة `admin.groupSales` بعد الزبائن.

- [ ] **Step 1:** أضف العنصر في `AdminShell.tsx` (استورد أيقونة من `lucide-react` مثل `Handshake` أو `UserPlus`).
- [ ] **Step 2:** أنشئ الصفحة بنمط `admin/customers/index.tsx`: `AdminShell` (أو `AdminPage` كما تستخدم الصفحة المجاورة)، جلب البيانات عند التركيب وعند التركيز (`useEffect` + `api.adminMarketers()`)، حالة تحميل/خطأ toast، بحث بالاسم/الهاتف/الكود، وفلتر حالة بقيم `all|pending|active|suspended|rejected` (استخدم `useAdminPref` كما في الزبائن).
- [ ] **Step 3:** جدول (سطح مكتب) + بطاقات (موبايل) يعرض كل صف: الاسم، الهاتف، الكود أو «—»، شارة الحالة، نسب الخصم/العمولة، الطلبات، المبيعات، العمولات (مستحقة/مدفوعة)، وأزرار حسب الحالة: «قبول» (pending)، «تعديل» (active/pending)، «رفض» (pending)، «إيقاف»/«إعادة تفعيل» (active/suspended).
- [ ] **Step 4:** نافذة `Dialog` للقبول/التعديل: الكود (مع اقتراح `FIKRA` + 3 أرقام عشوائية)، نسبة خصم الزبون، نسبة العمولة (تعبأ من الافتراضيات عند القبول)، تحقق بسيط (1..100 وcode 3..20 حرفاً كبيراً)، ثم استدعاء API وتحديث القائمة. نافذة تأكيد للرفض/الإيقاف.
- [ ] **Step 5:** بطاقة «الافتراضيات» لحفظ `defaults`، وقسم/نافذة «طلبات المسوق» لكل مسوق مع زر «تعليم مدفوعة» لكل طلب `earned` (استدعاء `payMarketerCommissions` وتحديث الصف).
- [ ] **Step 6:** تحقق: `pnpm typecheck` يمر، وافتح `/admin/marketers` وتأكد من ظهور الصفحة والتنقل.

### Task 8: التحقق الشامل

**Files:** لا تعديلات جديدة إلا إصلاح أخطاء تظهر.

- [ ] **Step 1:** شغّل `pnpm typecheck` في الواجهة و`cargo test` في الباك اند، وأعد بناء الباك اند وأعد تشغيله إن لزم.
- [ ] **Step 2:** اختبار API يدوي بـ curl (مع `--noproxy '*'`): إنشاء تطبيق مسوق، دخول الآدمن (بريد `admin@fikra.store`/`admin12345`)، قبول المسوق بكود ونسب، استدعاء `/api/v1/marketers/code/CODE`، ثم إنشاء طلب بـ `discount_code` والتحقق من `couponDiscountUsd` و`totalUsd` و`commissionUsd`، ثم إعادة الكود بمسوق آخر/جملة عادية للتأكد من الحساب.
- [ ] **Step 3:** اختبار المتصفح: إدخال كود خاطئ ثم صحيح في السلة، ظهور الخصم في السلة والمراجعة والفاتورة، صفحة `/marketer` بحالات pending/active، صفحة `/admin/marketers`، وأن الكود يُصفَّر بعد إتمام طلب.
- [ ] **Step 4:** راجع Review Focus أعلاه بنداً بنداً، وأصلح أي فشل ثم أعد نفس الفحص فقط.
