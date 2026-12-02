# White-Label Enterprise POS & Inventory — UX Design System, Rules & Gap Audit Blueprint

> **Document Version:** 2.1.0  
> **Source Blueprints:** `design.md` (`v2.0.0`) & `UX design Rules.md` (Phase 1–4 + Principal UX/UI Designer Standards, Laws of UX & Nielsen’s 10 Heuristics)  
> **Target System:** White-Label Enterprise POS, Inventory & Online Storefront (`frontend/src/` — `68`টি কম্পোনেন্ট ফাইল)  
> **Created:** 2026-12-01  
> **Last Updated:** 2026-12-02  
> **Status:** UX-1 through UX-5 Implemented & Verified (`43ca7cc`) • `UX-6` Universal UX Laws & Heuristics Audit Added (Awaiting Approval for Next Phase)

---

## ১. নির্বাহী সারসংক্ষেপ (Executive Summary)

এই নথিটি প্রজেক্টের বিদ্যমান আর্কিটেকচার ডকুমেন্ট `design.md` (`v2.0.0` Editorial Minimalism), প্রোডাক্ট ডিজাইন নীতিমালা `UX design Rules.md` (Phase 1–4 এবং সর্বজনীন Core UX Principles, Laws of UX, Nielsen’s 10 Usability Heuristics, Execution Standards) এবং লাইভ ফ্রন্টএন্ড কোডবেস (`frontend/src/`) যাচাই করে তৈরি **সমন্বিত UX ডিজাইন স্ট্যান্ডার্ড ও গ্যাপ অডিট নথি**।

### ১.১ `design.md` বনাম `UX design Rules.md` — সমন্বিত তুলনা ও বর্তমান অবস্থান

| নীতিমালা / ক্ষেত্র | `design.md` (`v2.0` বেসলাইন) | `UX design Rules.md` (টার্গেট UX রুলস ও লজ) | বর্তমান কোডবেস (`frontend/src/`) ও বাস্তব অবস্থান |
| :--- | :--- | :--- | :--- |
| **ডিজাইন ভাষা ও রঙ** | Editorial Minimalism (`0` গ্রেডিয়েন্ট/শ্যাডো) | Human-crafted, `0` AI gradients / neon / rainbow chaos | ✅ `bg-gradient-to-*` `0`টি, কম্পোনেন্টে `rounded-xl/2xl` `0`টি ও মূল মডালগুলোর `teal`/`blue`/`rose` ক্লিনআপ সম্পন্ন; ⚠️ তবে এখনো [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js)-এ **`৪১`টি বহু-রঙের ক্লাস** (`purple`/`indigo`/`pink`/`cyan`/`rose`/`yellow`) এবং `CartDrawer` + `CommandPaletteModal`-এ **`২`টি `shadow-xl`** রয়ে গেছে। |
| **কালার টোকেন সমন্বয়** | Border `#E5E5E5`, Text `#111111`, Muted `#737373`, Accent `#0F172A` | Border `#E2E8F0`, Text `#0F172A`, Muted `#64748B`, Brand Accent (`#059669`) | ⚠️ `tailwind.config.js`-এ `editorial` (`#0F172A`) এবং কিছু CTA-তে `#15803D`/`emerald-600` একসাথে ব্যবহৃত; ব্র্যান্ড অ্যাকসেন্ট একীভূত করা বাকি। |
| **টাইপোগ্রাফি ও পঠনযোগ্যতা** | ক্লিন হায়ারার্কি + `tabular-nums` | `Plus Jakarta Sans` + `Inter`, পর্যাপ্ত whitespace ও **body text `>= 16px`** (WCAG AA+) | ✅ `Plus Jakarta Sans`, `Inter`, `Noto Sans Bengali`, `JetBrains Mono` কনফিগার করা আছে ও `৫৯` ফাইলে `tabular-nums` (`১২৭৪` বার); ⚠️ তবে বর্ণনামূলক কপিতে `text-xs`/`10px–11px` (`২২০৩` বার) বেশি ব্যবহৃত। |
| **শেল, সার্চ ও সুইচার** | `Sidebar` + `Navbar` গ্লোবাল সার্চ | Top header `Cmd+K` quick search + max 5–6 menu items + user/workspace switcher | ✅ `Cmd+K` [CommandPaletteModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CommandPaletteModal.jsx) + `Sidebar`-এ ৬টি কোর আইটেম পিন করা; ⚠️ Multi-branch/Store **Workspace Switcher** এখনো নেই। |
| **আইকন, ইমোজি ও A11y** | শূন্য ইমোজি + পরিমিত Lucide আইকন | Lucide sparingly, natural copy, WCAG AA+, `aria-label`, `focus-visible` | ✅ মডালের ৮০টি UI ইমোজি ও ১৭টি `aria-label` ফিক্স সম্পন্ন, গ্লোবাল `focus-visible` সক্রিয়; ⚠️ [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx)-এর Toast/Audit লগে এখনো **`৫`টি ইমোজি** (`✓`, `🏭`, `🏬`) আছে (WhatsApp মেসেজ টেমপ্লেট আলাদা)। |
| **ড্যাশবোর্ড হায়ারার্কি** | ডুয়াল-মোড (`isCustomer` vs `isAdmin`) | Asymmetric layout (3–4 KPI blocks + prioritized 2-col view) | ✅ `OverviewDashboard`-এ ৪ KPI + ৬৫%/৩৫% লেআউট ও Onboarding Checklist; ⚠️ `AnalyticsDashboard`/`BankManagementModal`-এ আরও অ্যাসিমেট্রিক অগ্রাধিকার দেওয়া যায়। |
| **সেকেন্ডারি রো অ্যাকশন** | কার্ড/টেবিলে কুইক অ্যাকশন | Three-dot (`...`) dropdown menu (`Hick’s Law`) | ⚠️ `ActionMenu.jsx` তৈরি হয়ে মাত্র **`২`টি** ফিচার ফাইলে (`OrdersPage`, `BankManagementModal`) যুক্ত; বাকি ৮+ টেবিলে একাধিক ইনলাইন বাটন রয়ে গেছে। |
| **ড্রয়ার/মডাল ও ব্যাকড্রপ** | ফ্ল্যাট মডাল + `SlideOverDrawer` | Slide-over drawer / centered modal with subtle `backdrop-blur` | ✅ `ConfirmDialog`, `PromptDialog` ও `SlideOverDrawer`-এ `backdrop-blur-[2px]` যুক্ত; ⚠️ `SlideOverDrawer` ব্যবহার করে কেবল `১`টি ফাইল (`ProductDrawer.jsx`)। |
| **ফর্ম লেবেল, টাচ ও গার্ড** | `min-h-[44px]` মোবাইল কন্ট্রোল | Labels ABOVE inputs + `44px` touch targets + helper text + `beforeunload` guard | ✅ ৪টি প্রধান ফর্মে `useUnsavedChangesGuard` ও `AddProductModal`-এ Progressive Disclosure; ⚠️ `৪০১` `<input>` বনাম `৩৯৩` `<label>` (কিছু placeholder-নির্ভর সার্চ ইনপুট) এবং বেশ কিছু বাটনে `min-h-[36px]` রয়ে গেছে। |
| **UI স্টেট ও নেটিভ পপআপ** | `EmptyState`, `Skeleton`, `ConfirmDialog` | Complete 5 UI states + Inline errors + Stacked Toasts (No native popups) | ✅ নেটিভ `alert`/`confirm`/`prompt` = **`0`**, Stacked Toast (`aria-live="polite"`) + Undo, `EmptyState` `১০`টি ফিচার ফাইলে; ❌ **Inline field-level error (`aria-invalid`)** এখনো বেশিরভাগ ফর্মে অনুপস্থিত এবং `SkeletonLoader` মাত্র `৩`টি ফিচার ফাইলে সীমিত। |

---

## ২. ফেজ-ভিত্তিক UX স্ট্যান্ডার্ড ও অডিট বিশ্লেষণ (`UX design Rules.md` Phase 1–4)

### Phase 1: ডিজাইন সিস্টেম, টোকেন ও কোর অ্যাপ্লিকেশন শেল
1. **সিস্টেম টোকেন, রঙ ও ডার্ক-মোড কাভারেজ:**
   * ✅ **Canvas & Surface:** `Background: #FAFAFA`, `Surface: #FFFFFF`, `Subtle: #F5F5F5`, Typography: `Plus Jakarta Sans` + `Inter` + `Noto Sans Bengali` + `JetBrains Mono` সক্রিয় এবং `StockTransferModal`, `AddProductModal`, `UsersModal`-এর রঙিন ক্লাস পরিষ্কার করা হয়েছে।
   * ⚠️ **বাকি থাকা টোকেন ও ডার্ক-মোড কাজ:**
     * `#E5E5E5`/`#111111`/`#0F172A` (`design.md`) বনাম `#E2E8F0`/`#0F172A`/`#059669` (`UX design Rules.md` Phase 1 L6)-এর মধ্যে একটি অভিন্ন Brand Accent ও Border টোকেন চূড়ান্ত করা।
     * [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js)-এর **`৪১`টি non-palette ক্লাস** (`purple`, `indigo`, `pink`, `cyan`, `rose`, `yellow`) সিস্টেম টোকেনে আনা।
     * [CartDrawer.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CartDrawer.jsx) ও [CommandPaletteModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CommandPaletteModal.jsx)-এর **`২`টি `shadow-xl`** সরিয়ে ফ্ল্যাট `1px` বর্ডার করা।
2. **শেল, নেভিগেশন ও ইমোজি অডিট:**
   * ✅ `Sidebar.jsx`-এ শীর্ষ ৬টি কোর ভিউ পিন করা, `Navbar.jsx` ও `useGlobalShortcuts.js`-এ `⌘K` / `Ctrl+K` দিয়ে ইউনিফাইড `CommandPaletteModal` চালু করা হয়েছে।
   * ⚠️ Multi-Branch / Store Workspace Switcher এখনো যুক্ত হয়নি।
   * ⚠️ UI-এর ৮০টি ইমোজি পরিষ্কার হলেও [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx)-এ **`৫`টি Toast/Audit ইমোজি** (`L1965`, `L2002`, `L3094`, `L4632`, `L5447`) অবশিষ্ট আছে।

### Phase 2: মেইন ওয়ার্কস্পেস ভিউ ও অ্যাসিমেট্রিক ভিজ্যুয়াল হায়ারার্কি
* ✅ `OverviewDashboard.jsx`-এ ৪টি KPI ব্লক, ৬৫%/৩৫% অ্যাসিমেট্রিক লেআউট এবং White-Label Onboarding Checklist যুক্ত।
* ⚠️ **`ActionMenu` (`...`) ও অ্যাসিমেট্রিক লেআউট বিস্তার বাকি:** `ActionMenu` বর্তমানে কেবল `OrdersPage` ও `BankManagementModal`-এ আছে। `InventoryView`, `CustomersModal`, `CustomerLedgerModal`, `ExpensesModal`, `SuppliersModal`, `PurchaseOrdersModal`, `TailoringModal`, `UsersModal` টেবিল/কার্ডগুলোতেও সেকেন্ডারি অ্যাকশন `...` মেনুতে সরানো বাকি।

### Phase 3: কোর ইউজার অ্যাকশন ফ্লো, অ্যাক্সেসিবিলিটি, টাচ ও মাইক্রোকপি
* ✅ **Focus Rings & A11y:** [index.css](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/index.css)-এ গ্লোবাল `:focus-visible` রিং + `prefers-reduced-motion: reduce` এবং `১৭`টি icon-only বাটনে `aria-label` যুক্ত হয়েছে।
* ⚠️ **বাকি থাকা ফ্লো ও টাচ কাজ:**
  * `SlideOverDrawer` এখনো কেবল `ProductDrawer.jsx`-এ সীমিত; বিস্তারিত প্রিভিউ/ডিটেইলস মডালগুলোতে এটি ব্যবহার করা যায়।
  * মোবাইলের জন্য কার্ড/টেবিল বাটনগুলোতে সর্বজনীন **`min-h-[44px] min-w-[44px]`** নিশ্চিত করা (`min-h-[36px]`-এর পরিবর্তে টাচ ডিভাইসে ৪৪px ধরে রাখা) এবং `১০০vh`/`min-h-screen`-এর বদলে **`min-h-dvh`** ব্যবহার করা।
  * সব `<input>`-এ ওপরের `<label>` (`label-above-input`) এবং জটিল আর্থিক/মাপ ফিল্ডের (`OpeningBalance`, `FloorPrice`, `গজ-গিরা`) নিচে ১ লাইনের হেল্পার টেক্সট সর্বজনীন করা।

### Phase 4: রিয়েল-ওয়ার্ল্ড UX স্টেট, অফলাইন/প্রিন্ট ও ফাইনাল অডিট
* ✅ নেটিভ `alert()`/`confirm()`/`prompt()` সম্পূর্ণভাবে **`0`**-তে নামানো হয়েছে; `EmptyState` `১০`টি ফিচার কম্পোনেন্টে ও `App.jsx`-এ অফলাইন কিউ + `ErrorState` Retry ব্যানার যুক্ত হয়েছে।
* ⚠️ **বাকি থাকা বাস্তব-বিশ্ব UX স্টেট:**
  * **Inline Field-Level Validation Error:** ফর্ম ভ্যালিডেশন কেবল `notifyToast` না দেখিয়ে নির্দিষ্ট ইনপুটের নিচে লাল ইনলাইন এরর টেক্সট ও `aria-invalid="true"` দেখানো (`AddProductModal`, `AddStockModal`, `CheckoutPage`, `ExpensesModal`, `CustomersModal`, `TailoringModal`)।
  * **Skeleton Loaders:** `SkeletonLoader` (`InventoryView`, `OverviewDashboard`, `ProductCatalog` ছাড়াও) বাকি প্রধান ডেটা ভিউ ও মডালগুলোতে (`OrdersPage`, `AnalyticsDashboard`, `BankManagementModal`, `CustomerLedgerModal`, `ExpensesModal`, `UsersModal`) যোগ করা।
  * **Graceful Error Recovery:** API/কুরিয়ার ব্যর্থতায় কাঁচা `${err.message}`-এর বদলে মানবিক বাংলা ব্যাখ্যা + `Retry` অ্যাকশন দেখানো।

---

### ২.১ আধুনিক SaaS & Mobile POS UX প্যাটার্ন (৭টি প্যাটার্নের বর্তমান স্ট্যাটাস)

1. **Stacked Toast Queue + `aria-live`:** ✅ `GlobalUxHost.jsx`-এ সর্বোচ্চ ৩টি টোস্ট কিউ, hover-pause ও `aria-live="polite"` বাস্তবায়িত।
2. **ভুল ক্লিক ফেরানোর Undo প্যাটার্ন:** ⚠️ `App.jsx`-এ কার্ট আইটেম রিমুভ ও ক্লিয়ারে ৫-সেকেন্ড Undo বাস্তবায়িত; **খরচ/হোল্ড কার্ট/অর্ডার ডিলিটে** Undo বিস্তৃত করা বাকি।
3. **Unsaved Changes / Dirty Form Guard:** ✅ `useUnsavedChangesGuard` (`beforeunload` + guarded close) `AddProductModal`, `PurchaseOrdersModal`, `StockTransferModal` ও `CheckoutPage`-এ বাস্তবায়িত; `TailoringModal`/`SettingsView`-তেও যোগ করা যায়।
4. **Dedicated API / Network Error State (Retry CTA):** ⚠️ `App.jsx` গ্লোবাল সিঙ্কে `ErrorState` যুক্ত হয়েছে; পৃথক কুরিয়ার/অ্যানালিটিক্স/রিপোর্ট প্যানেলে বিস্তৃত করা বাকি।
5. **Mobile-First Thumb Zone & Table-to-Card Fallback (`375px`):** ⚠️ `ProductCatalog.jsx`-এ `lg:hidden` Sticky Bottom Cart Thumb Bar যোগ হয়েছে; কিন্তু `২৪`টি `<thead>`-যুক্ত ফাইলের মধ্যে **`১৯`টি ফাইলে এখনো `< md` মোবাইল স্ট্যাকড কার্ড ফ্যালব্যাক নেই**।
6. **Sticky Table Headers & `prefers-reduced-motion`:** ⚠️ `index.css`-এ `prefers-reduced-motion` এবং `BankManagementModal`/`ExpensesModal`/`CustomerLedgerModal`/`CustomersModal`/`ProductCatalog`-এ `sticky top-0` যোগ হলেও **`১৩`টি টেবিল-ফাইলে** এখনো `sticky top-0` বাকি।
7. **White-Label Onboarding Checklist & Progressive Disclosure:** ✅ `OverviewDashboard`-এ ৪-ধাপের Onboarding Checklist ও `AddProductModal`-এ Batch/Expiry Progressive Disclosure একর্ডিয়ন বাস্তবায়িত।

---

### ২.২ সার্বজনীন UX নীতিমালা, মনস্তাত্ত্বিক আইন ও হিউরিস্টিকস (`UX design Rules.md` মানদণ্ড)

এই নথিতে `UX design Rules.md`-এর **Principal UX/UI Designer Specification** (Universal Principles, Laws of UX, Nielsen’s 10 Usability Heuristics এবং Execution Standards) স্থায়ী মানদণ্ড হিসেবে সংযুক্ত করা হলো:

#### ক) ৫টি মূল UX নীতিমালা (Core UX Principles)
| নীতি | সংজ্ঞা ও মানদণ্ড | বর্তমান অবস্থান ও করণীয় |
| :--- | :--- | :--- |
| **User-Centricity & Simplicity** | শূন্য ঘর্ষণে ব্যবহারকারীর মূল কাজ সমাধান ও ভিজ্যুয়াল নয়েজ দূরীকরণ | ✅ স্টোরফ্রন্ট ও পিওএস-এ অপ্রয়োজনীয় তথ্য আলাদা করা হয়েছে; তবে টেবিল রো বাটন আরও কমানো বাকি। |
| **Visual Hierarchy** | সাইজ, কনট্রাস্ট, টাইপোগ্রাফি ওয়েট ও স্পেসিং দিয়ে চোখকে গাইড করা ও প্রাইমারি CTA স্পষ্ট রাখা | ✅ KPI কার্ড ও ৬৫/৩৫ ড্যাশবোর্ড; তবে সব মডালে একমাত্র প্রাইমারি CTA `#0F172A` বনাম `#15803D` একরূপ করা দরকার। |
| **Consistency** | সব স্ক্রিনে একরূপ বাটন, স্পেসিং, টাইপোগ্রাফি, আইকন ও নেভিগেশন | ⚠️ `storage.js`-এর ৪১ রঙিন টোকেন ও `২`টি `shadow-xl` একরূপ করা বাকি। |
| **Generous Whitespace** | পঠনযোগ্যতা ও চোখের স্বস্তির জন্য কার্ড/সেকশনে পর্যাপ্ত ফাঁকা জায়গা রাখা | ✅ `OverviewDashboard` ও `ProductCatalog`-এ উন্নত হয়েছে; বড় মডালগুলোতেও বজায় রাখা জরুরি। |
| **Accessibility (WCAG AA+)** | উচ্চ কনট্রাস্ট, স্পষ্ট `focus-visible`, বর্ণনামূলক লেবেল ও **body text `>= 16px`** (পঠনযোগ্য কপিতে) | ✅ `focus-visible` ও `aria-label` যুক্ত হয়েছে; ⚠️ `text-xs`/`10–11px` নির্ভরতা কমিয়ে বিবরণী টেক্সট `14–16px` (`line-height: 1.6`) উন্নত করা প্রয়োজন। |

#### খ) মনস্তাত্ত্বিক UX আইনসমূহ (Laws of UX — Cognitive Psychology)
1. **Jakob’s Law (পরিচিত প্যাটার্ন):** লোগো টপ-লেফট, সার্চ/কার্ট/প্রোফাইল টপ-রাইট — ✅ `Navbar.jsx` ও `Sidebar.jsx`-এ বাস্তবায়িত।
2. **Fitts’s Law (টার্গেট সাইজ ও দূরত্ব):** ইন্টারেক্টিভ বাটন/ইনপুট কমপক্ষে **`44×44px`** ও পর্যাপ্ত ফাঁকায় রাখা, এবং মোবাইলের মূল অ্যাকশন প্রাকৃতিক থাম্ব-জোনে রাখা — ⚠️ `ProductCatalog` থাম্ব বার হয়েছে; তবে অন্যান্য ভিউর `min-h-[36px]` ও ছোট টেবিল বাটনে `44px` মোবাইল টার্গেট নিশ্চিত করা বাকি।
3. **Hick’s Law (সিদ্ধান্ত-জট কমানো):** প্রতি স্ক্রিনে নেভিগেশন/অপশন **৫–৭টির মধ্যে** রাখা ও অ্যাডভান্সড অপশন লুকিয়ে রাখা (**Progressive Disclosure**) — ✅ `Sidebar` কোর ৬ আইটেম ও `AddProductModal` একর্ডিয়ন; ⚠️ বাকি ৮+ টেবিলে অতিরিক্ত ইনলাইন রো-বাটন `ActionMenu` (`...`)-এ নেওয়া বাকি।
4. **Miller’s Law (চাংকিং):** বড় ফর্ম বা ডেটা ওয়াল না দেখিয়ে ৫–৭টি আইটেমের কার্ড/সেকশন বা মাল্টি-স্টেপ ফর্মে ভাগ করা — ✅ `AddProductModal` ৩-ধাপ ও `OverviewDashboard` ৪ KPI।
5. **Doherty Threshold (`< 400ms` অনুভূত গতি):** তাৎক্ষণিক ভিজ্যুয়াল ফিডব্যাক (hover/active স্টেট, **Skeleton Loader**, প্রোগ্রেস বার, অপটিমিস্টিক UI) — ⚠️ ভারী মডাল/অ্যানালিটিক্সে `SkeletonLoader` (`৩` -> `১০+` ফাইলে) বিস্তৃত করা বাকি।
6. **Peak-End Rule (স্মরণীয় সমাপ্তি ও শুরু):** অনবোর্ডিং, চেকআউট ও কাজ শেষে আশ্বস্তকারী কনফার্মেশন — ✅ `OverviewDashboard` Onboarding Checklist, `GlobalUxHost` টোস্ট ও `playCashChime()` অডিও ফিডব্যাক।

#### গ) Nielsen’s 10 Usability Heuristics (১০টি ব্যবহারযোগ্যতা হিউরিস্টিকস)
| # | হিউরিস্টিক | কী যাচাই করতে হবে | বর্তমান স্ট্যাটাস |
| :---: | :--- | :--- | :---: |
| **১** | **Visibility of System Status** | লোডিং, সিঙ্ক অবস্থা, সক্রিয় ট্যাব, ধাপ ও অফলাইন কিউ স্পষ্ট দেখানো | ✅ সিঙ্ক ব্যাজ, অফলাইন কিউ ব্যানার ও লোডিং স্টেট সক্রিয়। |
| **২** | **Match Between System & Real World** | কারিগরি শব্দের বদলে সহজ মানুষ-বোধ্য বাংলা ও ব্যবসায়িক ভাষা | ✅ ব্যবহৃত; আরও কড়াভাবে `Error` কোড/টেকনিক্যাল স্ট্যাক লুকানো দরকার। |
| **৩** | **User Control & Freedom** | সহজ Exit (`Cancel`, `Back`, `Esc` ক্লোজ) ও ভুল ফেরানোর **`Undo`** | ⚠️ সব মডালে `Esc` ও `Cancel` আছে; `Undo` শুধু কার্টে—অন্যান্য ডিলিটে বিস্তৃত বাকি। |
| **৪** | **Consistency & Standards** | একরূপ লেআউট, কনভেনশন ও টোকেন | ⚠️ ডুয়াল ব্র্যান্ড অ্যাকসেন্ট (`#0F172A` vs `#059669`) ও `storage.js` রঙ একরূপ করা বাকি। |
| **৫** | **Error Prevention** | ভুল আগেই ঠেকানো (Confirm ডায়ালগ, স্মার্ট ডিফল্ট, ইনভ্যালিড সাবমিট প্রতিরোধ, `beforeunload` গার্ড) | ✅ Confirm + Dirty Guard সক্রিয়; ইনপুটে **`aria-invalid` ও লিমিট মাস্ক** বিস্তৃত বাকি। |
| **৬** | **Recognition Rather Than Recall** | অপশন, লেবেল, পূর্বের ভ্যালু ও হিস্ট্রি দৃশ্যমান রাখা | ✅ সার্চ সাজেশন, রিসেন্ট ট্রানজ্যাকশন ও প্রিভিউ কার্ড দৃশ্যমান। |
| **৭** | **Flexibility & Efficiency** | নতুনদের জন্য গাইডেড ফ্লো ও অভিজ্ঞদের জন্য শর্টকাট (`Cmd+K`, `/`, `F1–F10`) ও বাল্ক অ্যাকশন | ✅ গ্লোবাল শর্টকাট, বাল্ক ডিসপ্যাচ ও `Cmd+K` সম্পূর্ণ সক্রিয়। |
| **৮** | **Aesthetic & Minimalist Design** | অপ্রয়োজনীয় ডেকোরেটিভ নয়েজ বর্জন | ⚠️ `storage.js`-এর ৪১ রঙিন ক্লাস ও `২`টি `shadow-xl` পরিষ্কার করা বাকি। |
| **৯** | **Graceful Error Recovery** | কাঁচা এরর কোড (`err.message`) না দেখিয়ে সহজ ব্যাখ্যা ও **তাৎক্ষণিক সমাধান/Retry** | ❌ ফর্মে নির্দিষ্ট ফিল্ডের নিচে **inline error** এবং API ব্যর্থতায় সহজ বাংলায় **Retry CTA** সর্বজনীন করা বাকি। |
| **১০** | **Help & Documentation** | প্রয়োজনীয় জায়গায় টুলটিপ, উদাহরণ ও হেল্পার টেক্সট | ✅ `KeyboardShortcutsModal`; ⚠️ `placeholder`-নির্ভর ইনপুটে `<label>` ও ১-লাইনের হেল্পার টেক্সট যোগ বাকি। |

#### ঘ) Execution Standards (মোবাইল-ফার্স্ট, কনটেন্ট-ফার্স্ট ও ৫টি পূর্ণ UI স্টেট)
* **Mobile-First & Responsive (`375px` -> `1440px+`):** রিজিড `100vh`/`min-h-screen` (`২৪`টি ফাইলে `২৬`+`৪` বার) বদলে **`min-h-dvh`**, পেজ রুটে **`overflow-x-hidden`**, এবং ১৯টি টেবিলে মোবাইল কার্ড ফ্যালব্যাক বাকি।
* **Content-First:** শূন্য `Lorem Ipsum` / `John Doe` — ✅ যাচাইকৃত।
* **Complete 5 UI States (`Default`, `Hover/Focus`, `Loading`, `Empty`, `Error`):** প্রতিটি ডেটা মডিউলে ৫টি স্টেটই নিশ্চিত করতে বাকি মডালগুলোতে `SkeletonLoader` ও `ErrorState` যুক্ত করা প্রয়োজন।

---

## ৩. পরবর্তী UX ডেভেলপমেন্ট রোডম্যাপ (Actionable Phases)

| UX ধাপ | শিরোনাম | মূল করণীয় | অগ্রাধিকার | স্ট্যাটাস |
| :---: | :--- | :--- | :---: | :---: |
| **UX-1** | **নেটিভ ডায়ালগ, ভ্যালিডেশন ও Toast Queue** | সব নেটিভ `alert()`, `confirm()` ও `prompt()` সরিয়ে `<GlobalUxHost />` + `notifyToast` / `askConfirm` / `askPrompt` (`aria-live="polite"`, pause-on-hover, 5s Undo) | **P0** | ✅ **সম্পন্ন (`0` নেটিভ পপআপ)** |
| **UX-2** | **কেন্দ্রীয় `EmptyState`, `Skeleton`, Error Retry ও Offline** | `BankManagementModal`, `ExpensesModal`, `CustomerLedgerModal`, `CustomersModal`, `SuppliersModal`-এ `<EmptyState />`; `App.jsx`-এ Offline Sync Queue ব্যানার + `<ErrorState compact onRetry />` | **P1** | ✅ **সম্পন্ন** |
| **UX-3** | **টেবিল রো `...` অ্যাকশন মেনু, Sticky Header ও মোবাইল বার** | `ui/ActionMenu.jsx` (`...`), `BankManagementModal`/`ExpensesModal`/`CustomerLedgerModal`/`CustomersModal`/`ProductCatalog`-এ `sticky top-0`, এবং মোবাইলে (`< lg`) Sticky Bottom Cart Thumb Bar | **P1** | ✅ **সম্পন্ন** |
| **UX-4** | **কালার/ডার্ক-মোড, ইমোজি, A11y ও Dirty Form Guard** | `StockTransferModal`, `AddProductModal`, `UsersModal` রঙ (`teal`/`blue`/`rose`) ও UI ইমোজি ক্লিনআপ, `index.css` `focus-visible` + `prefers-reduced-motion`, `17` বাটনে `aria-label`, ও `useUnsavedChangesGuard` | **P2** | ✅ **সম্পন্ন** |
| **UX-5** | **Command Palette (`Cmd+K`), Onboarding ও Progressive Disclosure** | ইউনিফাইড `CommandPaletteModal` (`Ctrl+K` / `⌘K`), `OverviewDashboard`-এ White-Label সেটআপ চেকলিস্ট, এবং `AddProductModal`-এ Batch/Expiry Progressive Disclosure একর্ডিয়ন | **P3** | ✅ **সম্পন্ন** |
| **UX-6** | **Universal UX Laws, Heuristics & Mobile/Table Parity** | `storage.js`-এর ৪১ rainbow রঙ + `App.jsx`-এর ৫ toast ইমোজি + ২টি `shadow-xl` ক্লিনআপ; ফর্মগুলোতে **inline field error (`aria-invalid`)** + `<label>` + helper text; `19`টি টেবিলে মোবাইল কার্ড ফ্যালব্যাক ও `13`টিতে `sticky top-0`; `100vh` -> `min-h-dvh` ও `overflow-x-hidden`; বাকি মডিউলে `ActionMenu`, `SkeletonLoader` ও `SlideOverDrawer` বিস্তার; একক Brand Accent ও WCAG `16px` readable body text, Multi-Branch Switcher (ঐচ্ছিক) | **P1–P2** | 📋 **পরবর্তী ধাপ (প্রস্তাবিত)** |

---

## ৪. স্থায়ী UX গাইডলাইন ("Do" বনাম "Don't")

### ✅ করণীয় (Do)
* প্রতিটি ইনপুটের **উপরে স্পষ্ট `<label>`** ও জটিল ফিল্ডের **নিচে ১ লাইনের হেল্পার টেক্সট** রাখুন; ফর্ম ভ্যালিডেশনে ইনপুটের নিচে **ইনলাইন লাল এরর (`aria-invalid="true"`)** দেখান।
* **Fitts’s Law ও Hick’s Law** মেনে মোবাইল স্ক্রিনে সব ইনপুট/বাটনে কমপক্ষে **`44px` উচ্চতা (`min-h-[44px]`)** ও **`min-h-dvh`** ব্যবহার করুন এবং প্রতি স্ক্রিনে বা সারি-প্রতি পছন্দ সংখ্যা `5–7` বা `ActionMenu (...)`-এ সীমিত রাখুন।
* **Doherty Threshold & 5 UI States** মেনে প্রতিটি ডেটা-নির্ভর স্ক্রিনে `Default`, `Hover/Focus` (`focus-visible` রিং + `prefers-reduced-motion`), `Loading` (`SkeletonLoader`), `Empty` (`EmptyState`) এবং `Error` (`ErrorState` + মানবিক ভাষায় Retry) নিশ্চিত করুন।
* **Peak-End Rule & Nielsen #3/#9** মেনে প্রাথমিক বাটনে সরাসরি কাজ-নির্ভর নাম দিন (`"Save Product"`, `"পণ্য যোগ করুন"`), ধ্বংসাত্মক কাজে `<ConfirmDialog />` বা ৫-সেকেন্ডের **Undo** দিন এবং কখনোই কাঁচা `${err.message}`/এরর কোড সরাসরি ব্যবহারকারীকে দেখাবেন না।
* কেবল একরূপ `editorial` / নর্মালাইজড ডার্ক-মোড-সেফ টোকেন, `tabular-nums`, বাস্তবসম্মত ডেটা, এবং বর্ণনামূলক কপিতে পঠনযোগ্য `14–16px` (`leading-relaxed`) টাইপোগ্রাফি বজায় রাখুন।

### ❌ বর্জনীয় (Don't)
* কোনো ব্রাউজার `alert()`, `confirm()` বা `prompt()` ব্যবহার করবেন না—সবসময় ইনলাইন ভ্যালিডেশন, `<ConfirmDialog />`, `<PromptDialog />` ও Stacked Toast ব্যবহার করুন।
* কোনো পার্পল/নিওন গ্রেডিয়েন্ট, ভারী ড্রপ-শ্যাডো (`shadow-lg`/`shadow-xl`/`shadow-2xl`), `storage.js` বা UI-তে ডার্ক-মোড আনম্যাপড `teal`/`blue`/`orange`/`purple`/`pink`/`indigo`/`rose` ক্লাস বা UI/Toast ইমোজি ব্যবহার করবেন না।
* টেবিলের প্রতিটি সারিতে ৪–৫টি বাটন একসাথে না রেখে সেকেন্ডারি কাজ `...` (`ActionMenu`) মেনুতে রাখুন, রিজিড `100vh` এড়িয়ে চলুন, এবং দীর্ঘ ফর্মে `useUnsavedChangesGuard` ছাড়া অসংরক্ষিত ডেটা হারাতে দেবেন না।
* কেবল `placeholder`-এর ওপর নির্ভর করে লেবেল বাদ দেবেন না এবং `Customer Storefront Mode`-এ কখনোই `Barcode`, `ProductID`, `WholesalePrice`, `FloorPrice` বা `GodownStock` দেখাবেন না।

---

## ৫. বাস্তবায়িত UX আপডেট ও ভেরিফিকেশন রিপোর্ট (Implementation Log — `UX-1` থেকে `UX-5`)

* **ডেটা ও ব্যাকএন্ড নিরাপত্তা (Zero Data Loss Guarantee):** `storage.js`-এর কোনো `STORAGE_KEYS`, Google Sheets কলাম স্কিমা কিংবা `backend/Code.gs`-এর কোনো API পেলোড পরিবর্তন করা হয়নি। প্রচলিত ব্যবসাগত হিসাব (ক্রেডিট লিমিট, লেজার, ফ্লোর প্রাইস, থান-গজ-গিরা, ভ্যারিয়েন্ট ও স্টক) সম্পূর্ণ অক্ষুণ্ণ রয়েছে।
* **নতুন শেয়ার্ড UX আর্কিটেকচার:**
  * [`uxFeedback.js`](frontend/src/utils/uxFeedback.js): `notifyToast`, `askConfirm`, `askPrompt`, `useUnsavedChangesGuard`।
  * [`GlobalUxHost.jsx`](frontend/src/components/GlobalUxHost.jsx): সর্বোচ্চ ৩টির Stacked Toast Queue (`aria-live="polite"`, hover-pause, 5s Undo) ও প্রমিস-চালিত `<ConfirmDialog />` / `<PromptDialog />`।
  * [`PromptDialog.jsx`](frontend/src/components/ui/PromptDialog.jsx), [`ErrorState.jsx`](frontend/src/components/ui/ErrorState.jsx), [`ActionMenu.jsx`](frontend/src/components/ui/ActionMenu.jsx): কেন্দ্রীয় `ui/` প্রিমিটিভ থেকে এক্সপোর্টকৃত।
  * [`CommandPaletteModal.jsx`](frontend/src/components/CommandPaletteModal.jsx): `Cmd+K` / `Ctrl+K` গ্লোবাল প্যালেট (ভিউ, অ্যাকশন, পণ্য, ইনভয়েস সার্চ ও থিম টগল)।
* **অটোমেটেড অডিট ও প্রোডাকশন বিল্ড যাচাই (`43ca7cc`):**
  * **Native Dialog Scan (`frontend/src/**/*.js*`):** `0`টি `alert()`, `confirm()`, `prompt()` অবশিষ্ট।
  * **Target Modal Color Tokens (`StockTransferModal`, `AddProductModal`, `UsersModal`):** `0`টি আনম্যাপড `teal`/`blue`/`rose` ক্লাস অবশিষ্ট।
  * **Target Modal UI Emojis (`AddProductModal`, `UsersModal`, `SalesReturnModal`, `PosQuickExpenseModal`, `ExpensesModal`):** `0`টি UI ইমোজি অবশিষ্ট (গ্রাহক WhatsApp মেসেজ টেমপ্লেট অপরিবর্তিত)।
  * **Icon-Only Button A11y Scan:** `0`টি `aria-label`/`title`-বিহীন আইকন বাটন অবশিষ্ট।
  * **Production Build (`npm.cmd run build`):** `vite v6.4.4` দ্বারা `2142` মডিউল `8.91s`-এ সফলভাবে বিল্ড সম্পন্ন (`exit code 0`)।
