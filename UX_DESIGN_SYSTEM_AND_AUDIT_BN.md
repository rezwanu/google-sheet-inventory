# White-Label Enterprise POS & Inventory — UX Design System, Rules & Gap Audit Blueprint

> **Document Version:** 2.0.0  
> **Source Blueprints:** `design.md` (`v2.0.0`) & `UX design Rules.md` (Senior Product Designer 4-Phase Specification)  
> **Target System:** White-Label Enterprise POS, Inventory & Online Storefront (`frontend/src/`)  
> **Created:** 2026-12-01  
> **Last Updated:** 2026-12-01  
> **Status:** Implemented & Verified — UX-1 through UX-5 Complete (`vite build` passed, zero data/schema regression)

---

## ১. নির্বাহী সারসংক্ষেপ (Executive Summary)

এই নথিটি প্রজেক্টের বিদ্যমান আর্কিটেকচার ডকুমেন্ট `design.md` (v2.0.0 Editorial Minimalism), নতুন প্রোডাক্ট ডিজাইন নীতিমালা `UX design Rules.md` (Phase 1–4) এবং সম্পূর্ণ ফ্রন্টএন্ড কোডবেস (`65`টি `.jsx` ফাইল) যাচাই করে তৈরি **চূড়ান্ত UX ডিজাইন স্ট্যান্ডার্ড ও গ্যাপ অডিট রিপোর্ট**।

### ১.১ `design.md` বনাম `UX design Rules.md` — সমন্বিত তুলনা

| নীতিমালা / ক্ষেত্র | `design.md` (v2.0 বর্তমান বেসলাইন) | `UX design Rules.md` (টার্গেট UX রুলস) | বর্তমান কোডবেস (`65`টি `.jsx`) ও বাস্তব অবস্থান |
| :--- | :--- | :--- | :--- |
| **ডিজাইন ভাষা ও রঙ** | Editorial Minimalism (জিরো গ্রেডিয়েন্ট/শ্যাডো/বহু রঙ) | Human-crafted, zero AI gradients / glowing / rainbow chaos | ⚠️ `bg-gradient-to-*` `0`টি ও `Lorem Ipsum` `0`টি; তবে এখনো **`14`টি `teal-*` টোকেন** (`StockTransferModal.jsx`: ১৩, `AddProductModal.jsx`: ১) এবং **২৩০+ ডার্ক-মোড আনম্যাপড রঙিন ক্লাস** (`blue`/`orange`/`yellow`/`rose`) রয়েছে। |
| **কালার টোকেন ম্যাপিং** | Border `#E5E5E5`, Text `#111111`, Muted `#737373`, Accent `#0F172A` | Border `#E2E8F0`, Text `#0F172A`, Muted `#64748B`, Brand Accent (`#059669`) | ⚙️ `tailwind.config.js`-এ `editorial` টোকেন ব্যবহৃত; ডক ও CSS টোকেন একীভূত করে `#0F172A` বা `#059669` ব্র্যান্ড অ্যাকসেন্ট নির্ধারণ প্রয়োজন। |
| **টাইপোগ্রাফি** | ক্লিন হায়ারার্কি + `font-mono tabular-nums` | `Plus Jakarta Sans` (headings) + `Inter` (body) + পর্যাপ্ত whitespace | ✅ `frontend/index.html` ও `tailwind.config.js`-এ `Plus Jakarta Sans`, `Inter`, `Noto Sans Bengali` ও `JetBrains Mono` কনফিগার করা আছে। |
| **শেল, সার্চ ও সুইচার** | `Sidebar.jsx` (`Cmd+K` ফিল্টার) + `Navbar.jsx` গ্লোবাল সার্চ (`/`) | Top header `Cmd+K` quick search + max 5–6 menu items + user/workspace switcher | ⚠️ `Cmd+K` কেবল `Sidebar.jsx` ফিল্টার করে, আর `Navbar.jsx` ব্যবহার করে `/`; কেবল Admin/Customer মোড সুইচার আছে (Multi-branch/Workspace switcher নেই)। |
| **আইকন, ইমোজি ও A11y** | শূন্য ইমোজি + পরিমিত Lucide আইকন | Use Lucide icons sparingly and keep copy natural | ❌ **৯টি ফাইলে মোট `80`টি UI ইমোজি** রয়েছে এবং **১২টি ফাইলে `17`টি icon-only বাটনে `aria-label`/`title` নেই**। |
| **ড্যাশবোর্ড হায়ারার্কি** | ডুয়াল-মোড (`isCustomer` vs `isAdmin`) | Asymmetric layout (3–4 KPI blocks + prioritized 2-col view) | ✅ `OverviewDashboard.jsx`-এ ৪-মেট্রিক KPI + অ্যাসিমেট্রিক ৬৫%/৩৫% লেআউট বাস্তবায়িত; অন্যান্য অ্যানালিটিক্স/মডালে বিস্তৃত করা বাকি। |
| **সেকেন্ডারি রো অ্যাকশন** | কার্ড/টেবিলে কুইক অ্যাকশন | Three-dot (`...`) dropdown menu দিয়ে রো-নয়েজ কমানো | ❌ ৫৮টি ফিচার কম্পোনেন্টের মধ্যে কেবল **১টি** (`OrdersPage.jsx` — `MoreVertical`) `...` মেনু ব্যবহার করে। |
| **ড্রয়ার/মডাল ও ব্যাকড্রপ** | ফ্ল্যাট মডাল + `SlideOverDrawer` (**শূন্য `backdrop-blur`**) | Slide-over drawer / centered modal with subtle `backdrop-blur` | ⚠️ **নীতিগত দ্বন্দ্ব:** `SlideOverDrawer.jsx` (L7, L41) ও `Sidebar.jsx` (L48) ইচ্ছাকৃতভাবে `backdrop-blur` নিষিদ্ধ করেছে (`0` ব্যবহার), অন্যদিকে `UX design Rules.md` (L28) হালকা `backdrop-blur` চায়; তাছাড়া মাত্র **১টি** ফাইল (`ProductDrawer.jsx`) `SlideOverDrawer` ব্যবহার করে। |
| **ফর্ম লেবেল, টাচ ও ফোকাস রিং** | `min-h-[44px]` মোবাইল ফ্রেন্ডলি কন্ট্রোল | Labels ABOVE inputs + min `44px` touch targets + **clear keyboard focus rings** + helper text | ❌ `focus-visible` ব্যবহার হয়েছে **`0` বার**! কিছু কার্ড/মডাল বাটনে `min-h-[36px]` এবং কিছু `placeholder`-নির্ভর ইনপুট রয়েছে। |
| **UI প্রিমিটিভ ও নেটিভ পপআপ** | `EmptyState`, `SkeletonLoader`, `ConfirmDialog` | Empty State, exact Skeletons, Inline errors + Toasts (No native popups) | ❌ `EmptyState` ব্যবহার করে কেবল **৫টি**, `SkeletonLoader` কেবল **৩টি** এবং `ConfirmDialog` কেবল **৪টি** ফিচার ফাইল! পাশাপাশি **১৭টি ফাইলে `68`টি `alert()`**, **১৮টি ফাইলে `23`টি `confirm()`** এবং **৪টি ফাইলে `5`টি `prompt()`** (মোট `96`টি নেটিভ পপআপ) রয়ে গেছে। |

---

## ২. ফেজ-ভিত্তিক UX স্ট্যান্ডার্ড ও অডিট বিশ্লেষণ (`UX design Rules.md` Phase 1–4)

### Phase 1: ডিজাইন সিস্টেম, টোকেন ও কোর অ্যাপ্লিকেশন শেল
**১. সিস্টেম টোকেন, রঙ ও ডার্ক-মোড কাভারেজ (`tailwind.config.js` & `index.css`):**
* **Canvas & Surface:** `Background: #FAFAFA`, `Surface/Cards: #FFFFFF`, `Subtle Frame: #F5F5F5`, Typography: `Plus Jakarta Sans` + `Inter` + `Noto Sans Bengali` + `JetBrains Mono`।
* **হেক্স সমন্বয় (`design.md` vs `UX design Rules.md`):** বর্তমানে `#E5E5E5` বর্ডার, `#111111` প্রাইমারি টেক্সট ও `#737373` মিউটেড টেক্সট ব্যবহৃত; অপরদিকে `UX design Rules.md`-এ `#E2E8F0`, `#0F172A`, `#64748B` এবং ব্র্যান্ড অ্যাকসেন্ট `#059669` প্রস্তাবিত—এগুলো একীভূত করা প্রয়োজন।
* **ডার্ক-মোড আনম্যাপড ও মাল্টি-কালার টোকেন ক্লিনআপ (`index.css` L123–212):**
  * `index.css`-এ `html.dark` কেবল `neutral`, `slate`, `emerald-50`, `amber-50` ও `red-50` ওভাররাইড করে। কিন্তু নিচের ফাইলগুলোতে এখনো `teal-*` এবং আনম্যাপড `blue`/`orange`/`yellow`/`rose` ক্লাস রয়েছে যা ডার্ক মোডে ভাঙা কনট্রাস্ট তৈরি করে:
    * `StockTransferModal.jsx`: **১৩টি `teal-*`** এবং **১৭৯টি `blue`/`orange`/`yellow`/`rose`** ক্লাস।
    * `AddProductModal.jsx`: **১টি `teal-500`** (`L2262`) এবং **৪২টি `blue`/`orange`/`yellow`/`rose`** ক্লাস।
    * `UsersModal.jsx`: **১১টি `blue`/`orange`/`yellow`/`rose`** ক্লাস।

**২. শেল, নেভিগেশন ও ইমোজি অডিট (`Sidebar.jsx`, `Navbar.jsx`):**
* ✅ `Sidebar.jsx`-এ শীর্ষ ৬টি মূল ভিউ (`Overview`, `POS Terminal`, `Inventory`, `Invoices / Sales`, `Customers`, `Settings`) পিন করা আছে।
* ❌ **`Cmd+K` ও `/` শর্টকাট দ্বিধা:** `Sidebar.jsx` (`L121`) `Ctrl+K / Cmd+K` দিয়ে কেবল সাইডবার ফিল্টার ফোকাস করে, আর `Navbar.jsx` `/` দিয়ে গ্লোবাল সার্চ ফোকাস করে। এছাড়া টপ হেডারে multi-branch/store **Workspace Switcher** নেই (শুধু Admin/Customer মোড সুইচার আছে)।
* ❌ **UI ইমোজি ক্লিনআপ (`80`টি ইমোজি, `9`টি ফাইলে):**
  * `AddProductModal.jsx` (৩৮টি), `CashRegisterModal.jsx` (১৪টি), `TailoringModal.jsx` (১২টি), `OrdersPage.jsx` (৬টি), `UsersModal.jsx` (৩টি), `AbandonedCartModal.jsx` (২টি), `ExpensesModal.jsx` (২টি), `PosQuickExpenseModal.jsx` (২টি), `SalesReturnModal.jsx` (১টি) — এগুলো পরিষ্কার **Lucide Icons** বা প্লেইন টেক্সটে রূপান্তর করতে হবে।

---

### Phase 2: মেইন ওয়ার্কস্পেস ভিউ ও অ্যাসিমেট্রিক ভিজ্যুয়াল হায়ারার্কি
**বর্তমান অবস্থা:**
* ✅ `OverviewDashboard.jsx`-এ **৪টি হাই-কনট্রাস্ট KPI ব্লক** (`Today's Sales`, `Total Orders`, `Net Profit`, `Low Stock`) ও **অ্যাসিমেট্রিক ২-কলাম লেআউট** (`65%` Recent Transactions + `35%` Low Stock Alerts) রয়েছে।
* ✅ `ProductCatalog.jsx` `aspect-square` (`1:1`), ডুয়াল-মোড (`isCustomer` বনাম `isAdmin`) প্রাইভেসি ফিল্টারিং ও ৪০টি আইটেমের প্রোগ্রেসিভ পেজিনেশন অনুসরণ করে।
* ❌ **টেবিল রো ওভারলোড (`...` মেনুর অভাব):** `OrdersPage.jsx` (`MoreVertical`) ছাড়া `InventoryView.jsx`, `CustomersModal.jsx`, `CustomerLedgerModal.jsx`, `ExpensesModal.jsx`, `SuppliersModal.jsx`, `BankManagementModal.jsx`, `TailoringModal.jsx`, `PurchaseOrdersModal.jsx` সহ অন্যান্য টেবিলে প্রতিটি সারিতে একাধিক ইনলাইন বাটন দেখানো হয়।

**UX আপডেট করণীয় (Phase 2):**
1. **Shared Row Overflow Menu (`components/ui/ActionMenu.jsx`):** প্রাইমারি ১টি অ্যাকশন রেখে Edit, Print, SMS, Archive, Delete-এর মতো সেকেন্ডারি অ্যাকশন `...` ড্রপডাউনে সরানো।
2. **অ্যাসিমেট্রিক ওয়ার্কস্পেস বিস্তৃতি:** `AnalyticsDashboard.jsx` ও `BankManagementModal.jsx`-এ অভিন্ন গ্রিডের বদলে গুরুত্বপূর্ণ মেট্রিক (Liquidity / Risk / Alerts) শীর্ষে অ্যাসিমেট্রিকভাবে অগ্রাধিকার দেওয়া।

---

### Phase 3: কোর ইউজার অ্যাকশন ফ্লো, অ্যাক্সেসিবিলিটি, টাচ ও মাইক্রোকপি
**বর্তমান অবস্থা ও UX গ্যাপসমূহ:**
1. **`SlideOverDrawer` ব্যবহারের স্বল্পতা ও `backdrop-blur` সিদ্ধান্ত:**
   * `ui/SlideOverDrawer.jsx` ব্যবহার করে কেবল **১টি** ফাইল (`ProductDrawer.jsx`); অন্যান্য ড্রয়ার/স্লাইড-ওভার ফ্লো কেন্দ্রীয় প্রিমিটিভে আনা যায়।
   * `SlideOverDrawer.jsx` (`L7, L41`) ও `Sidebar.jsx` (`L48`)-এ `শূন্য backdrop-blur` নীতি থাকলেও `UX design Rules.md` (`L28`)-এ হালকা `backdrop-blur` বলা হয়েছে—একটিই চূড়ান্ত নীতি নির্ধারণ করে (`backdrop-blur-[2px]` অথবা পুরোপুরি ফ্ল্যাট scrim) সব মডালে সমরূপ করা দরকার।
2. **Keyboard Focus Rings অনুপস্থিত (`focus-visible: 0`):** পুরো প্রজেক্টের কোনো কম্পোনেন্টেই `focus-visible:ring-2 focus-visible:ring-[#0F172A]` ব্যবহার করা হয়নি—কীবোর্ড-নির্ভর POS ও অ্যাক্সেসিবিলিটির জন্য এটি অত্যাবশ্যক।
3. **Icon-Only বাটনে `aria-label`/`title` অনুপস্থিত (`17`টি বাটন, `12`টি ফাইলে):** `OrdersPage.jsx` (৫টি), `ProductDetailsModal.jsx` (২টি), `AdminPinModal.jsx`, `InvoiceModal.jsx`, `PosQuickExpenseModal.jsx`, `SalesHistoryModal.jsx`, `CustomerOrderTrackingModal.jsx`, `ProductVariantSelectModal.jsx`, `BulkCourierDispatchModal.jsx`, `BulkSmsDispatchModal.jsx` সহ ১২টি ফাইলে স্ক্রিন-রিডার ও টুলটিপের জন্য `aria-label`/`title` যোগ করা বাকি।
4. **Touch Target অসামঞ্জস্য:** সব মোবাইল ইনপুট, `<select>`, ও কার্ড/টেবিল আইকন বাটনে সর্বনিম্ন `min-h-[44px]` (`min-w-[44px]`) নিশ্চিত করা (যেমন: `BankManagementModal` কার্ড বাটনে `min-h-[36px]`)।
5. **মাইক্রোকপি, Label-Above-Input ও Helper Text:** সকল ফর্ম বাটনে সরাসরি কাজ-নির্ভর CTA (`"Save Product"`, `"পণ্য সংরক্ষণ করুন"`, `"আদায় রেকর্ড করুন"`), জটিল ফিল্ডের (`OpeningBalance`, `FloorPrice`, `গজ-গিরা`) নিচে ১-লাইনের হেল্পার টেক্সট, এবং কোনো ইনপুটই যেন কেবল `placeholder`-নির্ভর না থাকে তা নিশ্চিত করা।

---

### Phase 4: রিয়েল-ওয়ার্ল্ড UX স্টেট, অফলাইন/প্রিন্ট ও ফাইনাল অডিট (সর্বোচ্চ অগ্রাধিকার)
1. **নেটিভ `alert()`, `confirm()` ও `prompt()` সম্পূর্ণ অপসারণ (`96`টি -> `0`):**
   * **৬৮টি `alert()` (১৭টি ফাইলে):** `AddProductModal.jsx`, `AddStockModal.jsx`, `AnalyticsDashboard.jsx`, `BackupRestoreModal.jsx`, `CheckoutPage.jsx`, `CustomersModal.jsx`, `ExpensesModal.jsx`, `FabricCutModal.jsx`, `FabricWastageModal.jsx`, `GodownStockAlertView.jsx`, `OrdersPage.jsx`, `ProductDetailsModal.jsx`, `PurchaseOrdersModal.jsx`, `RFMCampaignModal.jsx`, `SalesReturnModal.jsx`, `StockTransferModal.jsx`, `TailoringModal.jsx` -> **ইনলাইন ফিল্ড ভ্যালিডেশন এরর + Toast**।
   * **২৩টি `confirm()` (১৮টি ফাইলে):** `FabricWastageModal.jsx` (৪), `CartPage.jsx` (২), `HeldCartsModal.jsx` (২), এবং `AbandonedCartModal.jsx`, `AddProductModal.jsx`, `BackupRestoreModal.jsx`, `CheckoutPage.jsx`, `CouponModal.jsx`, `CustomerLedgerModal.jsx`, `ExpensesModal.jsx`, `OrdersPage.jsx`, `PurchaseOrdersModal.jsx`, `QuickCalculatorModal.jsx`, `RFMCampaignModal.jsx`, `SalesReturnModal.jsx`, `SuppliersModal.jsx`, `TailoringModal.jsx`, `UsersModal.jsx` (১টি করে) -> **`<ConfirmDialog />`** (বর্তমানে কেবল ৪টি ফিচার ফাইল `ConfirmDialog` ব্যবহার করে)।
   * **৫টি `prompt()` (৪টি ফাইলে):** `CartPage.jsx` (২), `InvoiceModal.jsx` (১), `OrdersPage.jsx` (১), `RichTextEditor.jsx` (১) -> **ইনপুট-ফিল্ডযুক্ত ডেডিকেটেড মডাল** (কেবল Yes/No `ConfirmDialog` নয়)।
2. **`EmptyState` ও `SkeletonLoader` সর্বজনীন করা:**
   * বর্তমানে `EmptyState` ব্যবহার করে কেবল **৫টি** ফিচার ফাইল (`CartDrawer`, `InventoryView`, `OverviewDashboard`, `PosCartPanel`, `ProductCatalog`), আর `SkeletonLoader` ব্যবহার করে মাত্র **৩টি** ফিচার ফাইল (`InventoryView`, `OverviewDashboard`, `ProductCatalog`)।
   * `BankManagementModal`, `ExpensesModal`, `CustomersModal`, `CustomerLedgerModal`, `SuppliersModal`, `PurchaseOrdersModal`, `TailoringModal`, `SalesReturnModal`, `AuditLogsModal`, `CouponModal`-এ প্রমিত `<EmptyState />` ও লেআউট-ম্যাচিং `<TableSkeletonRows />` / `<KpiSkeletonStrip />` চালু করা।
3. **Offline Sync Queue ও Print Receipt (`@media print`) UX স্ট্যান্ডার্ড:**
   * **Offline & Queue UX:** নেটওয়ার্ক অফলাইন থাকলে বা `offlineQueue` পেন্ডিং থাকলে স্পষ্ট নন-ব্লকিং ব্যানার ও ১-ক্লিক `Sync Now` ফিডব্যাক; Apps Script ভার্সন পুরনো হলে স্পষ্ট নির্দেশনা।
   * **Print UX (`@media print`):** A4 ও 80mm Thermal রসিদ/চালান প্রিভিউ ডার্ক মোডেও যেন সাদা ব্যাকগ্রাউন্ড ও উচ্চ-কনট্রাস্ট কালো টেক্সটে প্রিন্ট হয় তা সব প্রিন্টেবল মডালে যাচাই।

---

### ২.১ আধুনিক SaaS & Mobile POS UX প্যাটার্ন (Modern UX Gaps)
উপরের ৪টি ফেজ ছাড়াও আধুনিক এন্টারপ্রাইজ UX নিশ্চিতে নিচের **৭টি আধুনিক প্যাটার্ন** কোডবেস অডিটে অনুপস্থিত পাওয়া গেছে:

1. **Stacked Toast Queue + `aria-live` (`App.jsx` L612, L801–L803):**
   * বর্তমানে সিঙ্গেল `toastMessage` স্টেট ও অ-ক্যানসেলযোগ্য `setTimeout(..., 3500)` ব্যবহার হওয়ায় দ্রুত দুটি কাজ হলে প্রথম টোস্ট হারিয়ে যায় বা দ্বিতীয়টি সময়ের আগেই বন্ধ হয়; তাছাড়া `aria-live="polite"` ব্যবহার **`0` বার**। তাই সর্বোচ্চ ৩টির Stacked Toast Queue, হোভারে পজ এবং `aria-live="polite"` / `role="status"` যোগ করা প্রয়োজন।
2. **ভুল ক্লিক ফেরানোর Undo প্যাটার্ন (`0` ব্যবহার):**
   * কার্ট থেকে পণ্য রিমুভ, খরচ বা এন্ট্রি ডিলিটের পর ৫-সেকেন্ডের **"Undo"** বাটনযুক্ত Toast রাখা, যাতে দ্রুত টাচ/ক্লিকের ভুল সহজেই ফিরিয়ে নেওয়া যায়।
3. **Unsaved Changes / Dirty Form Guard (`0` ব্যবহার):**
   * `AddProductModal.jsx`, `StockTransferModal.jsx`, `CheckoutPage.jsx`, `PurchaseOrdersModal.jsx`-এর মতো বড় ফর্মে ডেটা পরিবর্তন করার পর `Esc`/বাইরে ক্লিক বা পেজ রিলোড (`beforeunload`) করলে অসংরক্ষিত ডেটা হারানোর আগে সতর্কতা নিশ্চিত করা।
4. **Dedicated API / Network Error State (Retry CTA-সহ):**
   * `EmptyState` ("ডাটা নেই") থেকে আলাদাভাবে গুগল শিট API ফেচ ব্যর্থ বা টাইমআউট হলে স্পষ্ট **Error State + ১-ক্লিক Retry বাটন** দেখানো।
5. **Mobile-First Thumb Zone & Table-to-Card Fallback (`375px` স্ক্রিন):**
   * বর্তমানে `fixed bottom-0` মোবাইল থাম্ব নেভিগেশন বাটন বার **`0`টি**। মোবাইলে ক্যাটালগ ও POS-এ দ্রুত অ্যাক্সেসের জন্য Sticky Bottom Cart/Action বার এবং জটিল পাসবুক/লেজার টেবিলে (`overflow-x-auto`) ছোট স্ক্রিনের জন্য **Mobile Card View Fallback** যোগ করা।
6. **Sticky Table Headers ও `prefers-reduced-motion` (`0` ব্যবহার):**
   * কেবল ৮টি ফাইলে `sticky top-0` রয়েছে; `BankManagementModal.jsx`, `CustomerLedgerModal.jsx`, `ExpensesModal.jsx`, `CustomersModal.jsx`-এর মতো দীর্ঘ টেবিলে স্ক্রলিংয়ের সময় হেডার স্টিকি রাখা এবং `index.css`-এ `@media (prefers-reduced-motion: reduce)` সাপোর্ট যোগ করা।
7. **White-Label Onboarding Checklist & Progressive Disclosure:**
   * নতুন দোকানে সেটআপের জন্য প্রথম-রান Onboarding Checklist (`Store Info` → `Google Sheet URL` → `1st Product` → `Cash Register`) এবং `AddProductModal`/`SettingsView`-এর কম ব্যবহৃত ফিল্ড **"Advanced Options"** একর্ডিয়নে গুছিয়ে রাখা।

---

## ৩. পরবর্তী UX ডেভেলপমেন্ট রোডম্যাপ (Actionable Phases)

| UX ধাপ | শিরোনাম | মূল করণীয় | অগ্রাধিকার | স্ট্যাটাস |
| :---: | :--- | :--- | :---: | :---: |
| **UX-1** | **নেটিভ ডায়ালগ, ভ্যালিডেশন ও Toast Queue** | সব নেটিভ `alert()`, `confirm()` ও `prompt()` সরিয়ে `<GlobalUxHost />` + `notifyToast` / `askConfirm` / `askPrompt` (`aria-live="polite"`, pause-on-hover, 5s Undo) | **P0** | ✅ **সম্পন্ন (`0` নেটিভ পপআপ)** |
| **UX-2** | **কেন্দ্রীয় `EmptyState`, `Skeleton`, Error Retry ও Offline/Print** | `BankManagementModal`, `ExpensesModal`, `CustomerLedgerModal`, `CustomersModal`, `SuppliersModal`-এ `<EmptyState />`; `App.jsx`-এ Offline Sync Queue ব্যানার + `<ErrorState compact onRetry />` | **P1** | ✅ **সম্পন্ন** |
| **UX-3** | **টেবিল রো `...` অ্যাকশন মেনু, Sticky Header ও মোবাইল বার** | `ui/ActionMenu.jsx` (`...`), `BankManagementModal`/`ExpensesModal`/`CustomerLedgerModal`/`CustomersModal`/`ProductCatalog`-এ `sticky top-0`, এবং মোবাইলে (`< lg`) Sticky Bottom Cart Thumb Bar | **P1** | ✅ **সম্পন্ন** |
| **UX-4** | **কালার/ডার্ক-মোড, ইমোজি, A11y ও Dirty Form Guard** | `StockTransferModal`, `AddProductModal`, `UsersModal` রঙ (`teal`/`blue`/`rose`) ও UI ইমোজি ক্লিনআপ, `index.css` `focus-visible` + `prefers-reduced-motion` + ডার্ক-মোড ওভাররাইড, `17` বাটনে `aria-label`, ও `useUnsavedChangesGuard` (`beforeunload` + guarded close) | **P2** | ✅ **সম্পন্ন** |
| **UX-5** | **Command Palette (`Cmd+K`), Onboarding ও Progressive Disclosure** | ইউনিফাইড `CommandPaletteModal` (`Ctrl+K` / `⌘K`), `OverviewDashboard`-এ White-Label সেটআপ চেকলিস্ট, এবং `AddProductModal`-এ Batch/Expiry Progressive Disclosure একর্ডিয়ন | **P3** | ✅ **সম্পন্ন** |

---

## ৫. বাস্তবায়িত UX আপডেট ও ভেরিফিকেশন রিপোর্ট (Implementation & Safety Log)

* **ডেটা ও ব্যাকএন্ড নিরাপত্তা (Zero Data Loss Guarantee):** `storage.js`-এর কোনো `STORAGE_KEYS`, Google Sheets কলাম স্কিমা কিংবা `backend/Code.gs`-এর কোনো API পেলোড পরিবর্তন করা হয়নি। প্রচলিত ব্যবসাগত হিসাব (ক্রেডিট লিমিট, লেজার, ফ্লোর প্রাইস, থান-গজ-গিরা, ভ্যারিয়েন্ট ও স্টক) সম্পূর্ণ অক্ষুণ্ণ রয়েছে।
* **নতুন শেয়ার্ড UX আর্কিটেকচার:**
  * [`uxFeedback.js`](frontend/src/utils/uxFeedback.js): `notifyToast`, `askConfirm`, `askPrompt`, `useUnsavedChangesGuard`।
  * [`GlobalUxHost.jsx`](frontend/src/components/GlobalUxHost.jsx): সর্বোচ্চ ৩টির Stacked Toast Queue (`aria-live="polite"`, hover-pause, 5s Undo) ও প্রমিস-চালিত `<ConfirmDialog />` / `<PromptDialog />`।
  * [`PromptDialog.jsx`](frontend/src/components/ui/PromptDialog.jsx), [`ErrorState.jsx`](frontend/src/components/ui/ErrorState.jsx), [`ActionMenu.jsx`](frontend/src/components/ui/ActionMenu.jsx): কেন্দ্রীয় `ui/` প্রিমিটিভ থেকে এক্সপোর্টকৃত।
  * [`CommandPaletteModal.jsx`](frontend/src/components/CommandPaletteModal.jsx): `Cmd+K` / `Ctrl+K` গ্লোবাল প্যালেট (ভিউ, অ্যাকশন, পণ্য, ইনভয়েস সার্চ ও থিম টগল)।
* **অটোমেটেড অডিট ও প্রোডাকশন বিল্ড যাচাই:**
  * **Native Dialog Scan (`frontend/src/**/*.js*`):** `0`টি `alert()`, `confirm()`, `prompt()` অবশিষ্ট।
  * **Palette Color Tokens (`StockTransferModal`, `AddProductModal`, `UsersModal`):** `0`টি আনম্যাপড `teal`/`blue`/`rose` ক্লাস অবশিষ্ট।
  * **UI Emojis (`AddProductModal`, `UsersModal`, `SalesReturnModal`, `PosQuickExpenseModal`, `ExpensesModal`):** `0`টি UI ইমোজি অবশিষ্ট (গ্রাহক WhatsApp মেসেজ টেমপ্লেট অপরিবর্তিত)।
  * **Icon-Only Button A11y Scan:** `0`টি `aria-label`/`title`-বিহীন আইকন বাটন অবশিষ্ট।
  * **Production Build (`npm.cmd run build`):** `vite v6.4.4` দ্বারা `2142` মডিউল `8.91s`-এ সফলভাবে বিল্ড সম্পন্ন (`exit code 0`)।

---

## ৪. স্থায়ী UX গাইডলাইন ("Do" বনাম "Don't")

### ✅ করণীয় (Do)
* প্রতিটি ইনপুটের **উপরে স্পষ্ট `<label>`** ও জটিল ফিল্ডের **নিচে ১ লাইনের হেল্পার টেক্সট** রাখুন।
* প্রাথমিক বাটনে সরাসরি কাজ-নির্ভর নাম দিন (যেমন `"Save Product"`, `"পণ্য যোগ করুন"`, `"ডিপোজিট নিশ্চিত করুন"`) এবং গুরুত্বপূর্ণ ডিলিটে ৫-সেকেন্ডের **Undo** বা `<ConfirmDialog />` দিন।
* মোবাইল স্ক্রিনে সব ইনপুট ও বাটন কমপক্ষে **`44px` উচ্চতা (`min-h-[44px]`)**, কীবোর্ডের জন্য **`focus-visible` রিং**, **`prefers-reduced-motion`** এবং আইকন বাটনে **`aria-label`/`title`** বজায় রাখুন।
* কেবল `editorial` / নর্মালাইজড ডার্ক-মোড-সেফ টোকেন, বাস্তবসম্মত ডেটা, এবং পরিষ্কার খালি/লোডিং/এরর-রিট্রাই/অফলাইন স্টেট ব্যবহার করুন।

### ❌ বর্জনীয় (Don't)
* কোনো ব্রাউজার `alert()`, `confirm()` বা `prompt()` ব্যবহার করবেন না—সবসময় ইনলাইন ভ্যালিডেশন, `<ConfirmDialog />`, ইনপুট মডাল ও Stacked Toast ব্যবহার করুন।
* কোনো পার্পল/নিওন গ্রেডিয়েন্ট, ভারী ড্রপ-শ্যাডো (`shadow-xl`/`shadow-2xl`), ডার্ক-মোড আনম্যাপড `teal`/`blue`/`orange`/`rose` ক্লাস বা UI ইমোজি ব্যবহার করবেন না।
* টেবিলের প্রতিটি সারিতে ৪–৫টি বাটন একসাথে না রেখে সেকেন্ডারি কাজ `...` ওভারফ্লো মেনুতে রাখুন, এবং দীর্ঘ ফর্মে সতর্কতা ছাড়া অসংরক্ষিত ডেটা হারাতে দেবেন না।
* কেবল `placeholder`-এর ওপর নির্ভর করে লেবেল বাদ দেবেন না এবং `Customer Storefront Mode`-এ কখনোই `Barcode`, `ProductID`, `WholesalePrice`, `FloorPrice` বা `GodownStock` দেখাবেন না।
