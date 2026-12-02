# White-Label Enterprise POS & Inventory — UX Design System, Rules & Gap Audit Blueprint

> **Document Version:** 3.0.0  
> **Source Blueprints:** `design.md` (`v3.0.0`) & `UX design Rules.md` (Phase 1–4 + Principal UX/UI Designer Standards, Laws of UX & Nielsen’s 10 Heuristics)  
> **Target System:** White-Label Enterprise POS, Inventory & Online Storefront (`frontend/src/` — `69`টি কম্পোনেন্ট/UI প্রিমিটিভ ফাইল)  
> **Created:** 2026-12-01  
> **Last Updated:** 2026-12-02  
> **Status:** `UX-1` through `UX-6` Implemented & Verified (`vite build` `2143` modules passed in `8.47s`)

---

## ১. নির্বাহী সারসংক্ষেপ (Executive Summary)

এই নথিটি প্রজেক্টের বিদ্যমান আর্কিটেকচার ডকুমেন্ট `design.md` (`v3.0.0` Editorial Minimalism), প্রোডাক্ট ডিজাইন নীতিমালা `UX design Rules.md` (Phase 1–4 এবং সর্বজনীন Core UX Principles, Laws of UX, Nielsen’s 10 Usability Heuristics, Execution Standards) এবং লাইভ ফ্রন্টএন্ড কোডবেস (`frontend/src/`) যাচাই করে তৈরি **সমন্বিত UX ডিজাইন স্ট্যান্ডার্ড ও অডিট নথি**।

### ১.১ `design.md` বনাম `UX design Rules.md` — সমন্বিত তুলনা ও বর্তমান অবস্থান

| নীতিমালা / ক্ষেত্র | `design.md` (`v3.0` বেসলাইন) | `UX design Rules.md` (টার্গেট UX রুলস ও লজ) | বর্তমান কোডবেস (`frontend/src/`) ও বাস্তব অবস্থান |
| :--- | :--- | :--- | :--- |
| **ডিজাইন ভাষা ও রঙ** | Editorial Minimalism (`0` গ্রেডিয়েন্ট/শ্যাডো) | Human-crafted, `0` AI gradients / neon / rainbow chaos | ✅ `bg-gradient-to-*` = `0`, ভারী `shadow-lg/xl/2xl` = **`0`**, নন-প্যালেট `rainbow` টোকেন (`from/to/via-*`) = **`0`**, এবং [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js)-এ নন-প্যালেট রঙ **`0`টি**। |
| **কালার টোকেন সমন্বয়** | Border `#E5E5E5`, Text `#111111`, Muted `#737373`, Accent `#0F172A` | Border `#E2E8F0`, Text `#0F172A`, Muted `#64748B`, Brand Accent (`#059669`) | ✅ `tailwind.config.js` editorial স্কেল + স্ট্যান্ডার্ড neutral-200/80 সারফেস ও `#0F172A` / `#15803D` সেমান্টিক বাটন অ্যাকশন। |
| **টাইপোগ্রাফি ও পঠনযোগ্যতা** | ক্লিন হায়ারার্কি + `tabular-nums` | `Plus Jakarta Sans` + `Inter`, পর্যাপ্ত whitespace ও পঠনযোগ্য কপি | ✅ `Plus Jakarta Sans`, `Inter`, `Noto Sans Bengali`, `JetBrains Mono` সক্রিয়; `tabular-nums` সার্বজনীন এবং [ProductDetailsModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductDetailsModal.jsx)-এ বিবরণী টেক্সট `text-sm leading-relaxed` (`max-w-prose`)-এ উন্নীত। |
| **শেল, সার্চ ও সুইচার** | `Sidebar` + `Navbar` গ্লোবাল সার্চ | Top header `Cmd+K` quick search + max 5–6 menu items + workspace switcher | ✅ `Cmd+K` [CommandPaletteModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CommandPaletteModal.jsx) ও `Sidebar`-এ ৬টি কোর আইটেম সক্রিয়; ⏳ একক-স্টোর Google Sheet স্কিমা অক্ষুণ্ণ রাখার স্বার্থে Multi-branch **Workspace Switcher** ভবিষ্যৎ ব্যাকএন্ড এক্সটেনশন হিসেবে নির্ধারিত। |
| **আইকন, ইমোজি ও A11y** | শূন্য ইমোজি + পরিমিত Lucide আইকন | Lucide sparingly, natural copy, WCAG AA+, `aria-label`, `focus-visible` | ✅ UI ও [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx) Toast-এ UI ইমোজি **`0`**, `focus-visible` ও `prefers-reduced-motion` সক্রিয়, এবং `Navbar`/`ProductCatalog`/`CommandPaletteModal`/`InventoryView` সার্চ ইনপুটে `aria-label` যুক্ত। |
| **ড্যাশবোর্ড হায়ারার্কি** | ডুয়াল-মোড (`isCustomer` vs `isAdmin`) | Asymmetric layout (3–4 KPI blocks + prioritized 2-col view) | ✅ `OverviewDashboard`-এ ৪ KPI + ৬৫%/৩৫% লেআউট ও Onboarding Checklist; `AnalyticsDashboard` ও `OrdersPage`-এ Skeleton লোডিং। |
| **সেকেন্ডারি রো অ্যাকশন** | কার্ড/টেবিলে কুইক অ্যাকশন | Three-dot (`...`) dropdown menu (`Hick’s Law`) | ✅ [ActionMenu.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ui/ActionMenu.jsx) এখন **`৮`টি** প্রধান ফিচার ফাইলে (`BankManagementModal`, `CustomersModal`, `ExpensesModal`, `InventoryView`, `PurchaseOrdersModal`, `SuppliersModal`, `TailoringModal`, `UsersModal`) সংযুক্ত। |
| **ড্রয়ার/মডাল ও ব্যাকড্রপ** | ফ্ল্যাট মডাল + `SlideOverDrawer` | Slide-over drawer / centered modal with subtle `backdrop-blur` | ✅ `ConfirmDialog`, `PromptDialog` ও `SlideOverDrawer`-এ `backdrop-blur-[2px]`, এবং `ProductDrawer.jsx`-এ Slide-Over প্যাটার্ন সক্রিয়। |
| **ফর্ম লেবেল, টাচ ও গার্ড** | `min-h-[44px]` মোবাইল কন্ট্রোল | Labels ABOVE inputs + `44px` touch targets + helper text + `beforeunload` guard | ✅ সব ৩২px/৩৬px কন্ট্রোলে মোবাইল `min-h-[44px]` নিশ্চিত (**`0`** standalone ৩২/৩৬px বাটন), ৬টি মূল ফর্মে `useUnsavedChangesGuard`, এবং `ExpensesModal` ইনপুটে `sr-only` লেবেল যুক্ত। |
| **UI স্টেট ও নেটিভ পপআপ** | `EmptyState`, `Skeleton`, `ConfirmDialog` | Complete 5 UI states + Inline errors + Stacked Toasts (No native popups) | ✅ নেটিভ `alert`/`confirm`/`prompt` = **`0`**, [`FieldError.jsx`](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ui/FieldError.jsx) + `aria-invalid` **৫**টি ফর্মে, **`0`** কাঁচা `${err.message}` এক্সপোজার (`getFriendlyErrorMessage()`), **`৪`**টি Undo টোস্ট অ্যাকশন ও **`১০`**টি ফাইলে `md:hidden` মোবাইল কার্ড। |

---

## ২. ফেজ-ভিত্তিক UX স্ট্যান্ডার্ড ও অডিট বিশ্লেষণ (`UX design Rules.md` Phase 1–4)

### Phase 1: ডিজাইন সিস্টেম, টোকেন ও কোর অ্যাপ্লিকেশন শেল
1. **সিস্টেম টোকেন, রঙ ও ডার্ক-মোড কাভারেজ:**
   * ✅ **Canvas & Surface:** `Background: #FAFAFA`, `Surface: #FFFFFF`, `Subtle: #F5F5F5`, Typography: `Plus Jakarta Sans` + `Inter` + `Noto Sans Bengali` + `JetBrains Mono` সক্রিয় এবং `StockTransferModal`, `AddProductModal`, `UsersModal` ও [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js)-এ নন-প্যালেট রঙ (`0`টি অবশিষ্ট) ও ভারী শ্যাডো (`shadow-lg/xl/2xl` = `0`টি) সম্পূর্ণ পরিষ্কার করা হয়েছে।
2. **শেল, নেভিগেশন ও ইমোজি অডিট:**
   * ✅ `Sidebar.jsx`-এ শীর্ষ ৬টি কোর ভিউ পিন করা, `Navbar.jsx` ও `useGlobalShortcuts.js`-এ `⌘K` / `Ctrl+K` দিয়ে ইউনিফাইড `CommandPaletteModal` এবং সার্চ ইনপুটে `aria-label` চালু করা হয়েছে।
   * ✅ UI ও [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx) Toast-এ ইমোজি **`0`**।
   * ⏳ **Multi-Branch Workspace Switcher (ঐচ্ছিক ভবিষ্যৎ কাজ):** বর্তমান Google Sheets/localStorage একক-স্টোর স্কিমা অপরিবর্তিত রাখায় `Admin / Customer` ভিউ সুইচার ও স্টোর সেটিংস ব্যাজ সক্রিয় রাখা হয়েছে।

### Phase 2: মেইন ওয়ার্কস্পেস ভিউ ও অ্যাসিমেট্রিক ভিজ্যুয়াল হায়ারার্কি
* ✅ `OverviewDashboard.jsx`-এ ৪টি KPI ব্লক, ৬৫%/৩৫% অ্যাসিমেট্রিক লেআউট এবং White-Label Onboarding Checklist যুক্ত।
* ✅ **`ActionMenu` (`...`) বিস্তার:** `ActionMenu` বর্তমানে **`৮`টি** ফিচার কম্পোনেন্টে (`BankManagementModal`, `CustomersModal`, `ExpensesModal`, `InventoryView`, `PurchaseOrdersModal`, `SuppliersModal`, `TailoringModal`, `UsersModal`) সংযুক্ত হয়েছে।

### Phase 3: কোর ইউজার অ্যাকশন ফ্লো, অ্যাক্সেসিবিলিটি, টাচ ও মাইক্রোকপি
* ✅ **Focus Rings & A11y:** [index.css](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/index.css)-এ গ্লোবাল `:focus-visible` রিং + `prefers-reduced-motion: reduce`, icon-only বাটনে `aria-label`, এবং সার্চ/সরাসরি খরচ ইনপুটে `aria-label` / `sr-only` `<label>` যুক্ত।
* ✅ **Mobile Touch Targets (`44px`) & Guards:** সব ৩২/৩৬px কন্ট্রোলে মোবাইল **`min-h-[44px]`** নিশ্চিত (`standalone_32_36` = **`0`**), `100vh` = **`0`** (`dvh` সক্রিয়), এবং `TailoringModal` ও `SettingsView`-সহ ৬টি ফর্মে `useUnsavedChangesGuard` যুক্ত।
* ✅ **Readability:** [ProductDetailsModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductDetailsModal.jsx)-এ সংক্ষিপ্ত ও বিস্তারিত পণ্যের বিবরণী `text-sm leading-relaxed` (`max-w-prose`)-এ উন্নীত।

### Phase 4: রিয়েল-ওয়ার্ল্ড UX স্টেট, অফলাইন/প্রিন্ট ও ফাইনাল অডিট
* ✅ নেটিভ `alert()`/`confirm()`/`prompt()` = **`0`**; `EmptyState` `১০+` কম্পোনেন্টে, `Skeleton` ৫টি ফিচার ভিউতে (`AnalyticsDashboard`, `InventoryView`, `OrdersPage`, `OverviewDashboard`, `ProductCatalog`) ও `ErrorState` (`App.jsx`, `BankManagementModal.jsx`) সক্রিয়।
* ✅ **Inline Field-Level Validation Error:** [`FieldError.jsx`](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ui/FieldError.jsx) + `aria-invalid` **৫**টি ফর্মে (`AddProductModal`, `CheckoutPage`, `CustomersModal`, `ExpensesModal`, `TailoringModal`) সংযুক্ত।
* ✅ **Graceful Error Recovery:** [`getFriendlyErrorMessage()`](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/utils/uxFeedback.js)-এর মাধ্যমে `App.jsx`, `services/api.js` এবং সকল প্রধান মডালে কাঁচা `${err.message}` এক্সপোজার **`0`**-তে নামানো হয়েছে।

---

### ২.১ আধুনিক SaaS & Mobile POS UX প্যাটার্ন (৭টি প্যাটার্নের বর্তমান স্ট্যাটাস)

1. **Stacked Toast Queue + `aria-live`:** ✅ `GlobalUxHost.jsx`-এ সর্বোচ্চ ৩টি টোস্ট কিউ, hover-pause ও `aria-live="polite"` বাস্তবায়িত।
2. **ভুল ক্লিক ফেরানোর Undo প্যাটার্ন:** ✅ `App.jsx`-এ কার্ট আইটেম রিমুভ, কার্ট ক্লিয়ার, **হোল্ড কার্ট ডিলিট (`handleDeleteHeldCart`) ও অসম্পূর্ণ কার্ট ডিলিট (`handleDeleteAbandonedCart`)**-এ ৫-সেকেন্ড `Undo` অ্যাকশন বাস্তবায়িত।
3. **Unsaved Changes / Dirty Form Guard:** ✅ `useUnsavedChangesGuard` (`beforeunload` + guarded close) `AddProductModal`, `PurchaseOrdersModal`, `StockTransferModal`, `CheckoutPage`, `TailoringModal` ও `SettingsView`-এ বাস্তবায়িত।
4. **Dedicated API / Network Error State (Retry CTA):** ✅ `App.jsx` গ্লোবাল সিঙ্ক ও `BankManagementModal.jsx`-এ `ErrorState` Retry অ্যাকশন এবং সর্বত্র `getFriendlyErrorMessage()` মানবিক বাংলা বার্তা সক্রিয়।
5. **Mobile-First Thumb Zone & Table-to-Card Fallback (`375px`):** ✅ `ProductCatalog.jsx`-এ Sticky Bottom Cart Thumb Bar এবং **`১০`টি** ফাইলে (`BankManagementModal`, `CustomerLedgerModal`, `CustomersModal`, `ExpensesModal`, `InventoryView`, `OrdersPage`, `OverviewDashboard`, `PurchaseOrdersModal`, `Sidebar`, `UsersModal`) `md:hidden` মোবাইল স্ট্যাকড কার্ড সক্রিয়।
6. **Sticky Table Headers & `prefers-reduced-motion`:** ✅ `index.css`-এ `prefers-reduced-motion` এবং `২৫`টি কম্পোনেন্টে `sticky top-0` হেডার সক্রিয়।
7. **White-Label Onboarding Checklist & Progressive Disclosure:** ✅ `OverviewDashboard`-এ ৪-ধাপের Onboarding Checklist ও `AddProductModal`-এ Batch/Expiry Progressive Disclosure একর্ডিয়ন বাস্তবায়িত।

---

### ২.২ সার্বজনীন UX নীতিমালা, মনস্তাত্ত্বিক আইন ও হিউরিস্টিকস (`UX design Rules.md` মানদণ্ড)

এই নথিতে `UX design Rules.md`-এর **Principal UX/UI Designer Specification** (Universal Principles, Laws of UX, Nielsen’s 10 Usability Heuristics এবং Execution Standards) স্থায়ী মানদণ্ড হিসেবে সংযুক্ত করা হলো:

#### ক) ৫টি মূল UX নীতিমালা (Core UX Principles)
| নীতি | সংজ্ঞা ও মানদণ্ড | বর্তমান অবস্থান ও ফলাফল |
| :--- | :--- | :--- |
| **User-Centricity & Simplicity** | শূন্য ঘর্ষণে ব্যবহারকারীর মূল কাজ সমাধান ও ভিজ্যুয়াল নয়েজ দূরীকরণ | ✅ স্টোরফ্রন্ট ও পিওএস আলাদা, `৮`টি টেবিল/কার্ডে সেকেন্ডারি রো-বাটন `ActionMenu (...)`-এ সংকুচিত। |
| **Visual Hierarchy** | সাইজ, কনট্রাস্ট, টাইপোগ্রাফি ওয়েট ও স্পেসিং দিয়ে চোখকে গাইড করা ও প্রাইমারি CTA স্পষ্ট রাখা | ✅ KPI কার্ড, ৬৫/৩৫ ড্যাশবোর্ড এবং `#0F172A` প্রাইমারি / `#15803D` রেডি/স্টক-ইন CTA সুস্পষ্ট। |
| **Consistency** | সব স্ক্রিনে একরূপ বাটন, স্পেসিং, টাইপোগ্রাফি, আইকন ও নেভিগেশন | ✅ `storage.js` (`0` রঙিন নন-প্যালেট টোকেন), UI (`0` `shadow-lg/xl/2xl`, `0` rainbow টোকেন) ও অভিন্ন editorial সারফেস সক্রিয়। |
| **Generous Whitespace** | পঠনযোগ্যতা ও চোখের স্বস্তির জন্য কার্ড/সেকশনে পর্যাপ্ত ফাঁকা জায়গা রাখা | ✅ `OverviewDashboard`, `ProductCatalog` ও প্রধান মডালগুলোতে প্রিমিয়াম স্পেসিং বজায়। |
| **Accessibility (WCAG AA+)** | উচ্চ কনট্রাস্ট, স্পষ্ট `focus-visible`, বর্ণনামূলক লেবেল ও পঠনযোগ্য কপি | ✅ `focus-visible`, icon-only ও সার্চ ইনপুটে `aria-label`, `ExpensesModal` ইনপুটে `sr-only` লেবেল ও `ProductDetailsModal` বিবরণীতে `text-sm leading-relaxed` (`max-w-prose`)। |

#### খ) মনস্তাত্ত্বিক UX আইনসমূহ (Laws of UX — Cognitive Psychology)
1. **Jakob’s Law (পরিচিত প্যাটার্ন):** লোগো টপ-লেফট, সার্চ/কার্ট/প্রোফাইল টপ-রাইট — ✅ `Navbar.jsx` ও `Sidebar.jsx`-এ বাস্তবায়িত।
2. **Fitts’s Law (টার্গেট সাইজ ও দূরত্ব):** ইন্টারেক্টিভ বাটন/ইনপুট মোবাইলে কমপক্ষে **`44px`** ও প্রাকৃতিক থাম্ব-জোন — ✅ `ProductCatalog` থাম্ব বার এবং **`0`টি** standalone `32/36px` বাটন (`min-h-[44px]`-এ পেয়ার্ড)।
3. **Hick’s Law (সিদ্ধান্ত-জট কমানো):** প্রতি স্ক্রিনে নেভিগেশন/অপশন **৫–৭টির মধ্যে** ও **Progressive Disclosure** — ✅ `Sidebar` কোর ৬ আইটেম, `AddProductModal` একর্ডিয়ন ও `৮`টি টেবিল-ফাইলে `ActionMenu (...)`।
4. **Miller’s Law (চাংকিং):** বড় ফর্ম বা ডেটা ওয়াল না দেখিয়ে ৫–৭টি আইটেমের কার্ড/সেকশন বা মাল্টি-স্টেপ ফর্মে ভাগ করা — ✅ `AddProductModal` ৩-ধাপ ও `OverviewDashboard` ৪ KPI।
5. **Doherty Threshold (`< 400ms` অনুভূত গতি):** তাৎক্ষণিক ভিজ্যুয়াল ফিডব্যাক (`hover`/`focus`, `SkeletonLoader`, অপটিমিস্টিক UI) — ✅ `৫`টি ফিচার ভিউতে `Skeleton` (`AnalyticsDashboard`, `InventoryView`, `OrdersPage`, `OverviewDashboard`, `ProductCatalog`) এবং তাৎক্ষণিক `EmptyState`/`ErrorState` সক্রিয়।
6. **Peak-End Rule (স্মরণীয় সমাপ্তি ও শুরু):** অনবোর্ডিং, চেকআউট ও কাজ শেষে আশ্বস্তকারী কনফার্মেশন — ✅ `OverviewDashboard` Onboarding Checklist, `GlobalUxHost` টোস্ট ও `playCashChime()` অডিও ফিডব্যাক।

#### গ) Nielsen’s 10 Usability Heuristics (১০টি ব্যবহারযোগ্যতা হিউরিস্টিকস)
| # | হিউরিস্টিক | কী যাচাই করা হয়েছে | বর্তমান স্ট্যাটাস |
| :---: | :--- | :--- | :---: |
| **১** | **Visibility of System Status** | লোডিং, সিঙ্ক অবস্থা, সক্রিয় ট্যাব, ধাপ ও অফলাইন কিউ স্পষ্ট দেখানো | ✅ সিঙ্ক ব্যাজ, অফলাইন কিউ ব্যানার, `ErrorState` Retry ও `Skeleton` সক্রিয়। |
| **২** | **Match Between System & Real World** | কারিগরি শব্দের বদলে সহজ মানুষ-বোধ্য বাংলা ও ব্যবসায়িক ভাষা | ✅ `getFriendlyErrorMessage()` দিয়ে কাঁচা টেকনিক্যাল এরর (`0`) লুকানো ও বাংলা কপি নিশ্চিত। |
| **৩** | **User Control & Freedom** | সহজ Exit (`Cancel`, `Back`, `Esc` ক্লোজ) ও ভুল ফেরানোর **`Undo`** | ✅ সব মডালে `Esc`/`Cancel`, plus কার্ট রিমুভ, কার্ট ক্লিয়ার, হোল্ড কার্ট ডিলিট ও অসম্পূর্ণ কার্ট ডিলিটে ৫-সেকেন্ড **`Undo`**। |
| **৪** | **Consistency & Standards** | একরূপ লেআউট, কনভেনশন ও টোকেন | ✅ `storage.js` ও UI-তে `0` rainbow টোকেন, `0` `shadow-lg/xl/2xl` এবং `0` Toast ইমোজি। |
| **৫** | **Error Prevention** | ভুল আগেই ঠেকানো (`ConfirmDialog`, স্মার্ট ডিফল্ট, ইনভ্যালিড প্রতিরোধ, `beforeunload` গার্ড) | ✅ `<ConfirmDialog />`, `৬`টি ফর্মে Dirty Guard এবং `৫`টি ফর্মে `FieldError` + `aria-invalid` সক্রিয়। |
| **৬** | **Recognition Rather Than Recall** | অপশন, লেবেল, পূর্বের ভ্যালু ও হিস্ট্রি দৃশ্যমান রাখা | ✅ `Cmd+K` কমান্ড প্যালেট, সার্চ সাজেশন, রিসেন্ট ট্রানজ্যাকশন ও প্রিভিউ কার্ড দৃশ্যমান। |
| **৭** | **Flexibility & Efficiency** | নতুনদের জন্য গাইডেড ফ্লো ও অভিজ্ঞদের জন্য শর্টকাট (`Cmd+K`, `/`, `F1–F10`) ও বাল্ক অ্যাকশন | ✅ গ্লোবাল শর্টকাট, বাল্ক ডিসপ্যাচ ও `Cmd+K` সম্পূর্ণ সক্রিয়। |
| **৮** | **Aesthetic & Minimalist Design** | অপ্রয়োজনীয় ডেকোরেটিভ নয়েজ বর্জন | ✅ `0` গ্রেডিয়েন্ট, `0` ভারী শ্যাডো, `0` নন-প্যালেট টোকেন। |
| **৯** | **Graceful Error Recovery** | কাঁচা এরর কোড (`err.message`) না দেখিয়ে সহজ ব্যাখ্যা ও **তাৎক্ষণিক সমাধান/Retry** | ✅ `0` কাঁচা `${err.message}` এক্সপোজার (`App.jsx`, `api.js` ও মডালসমূহ), `৫` ফর্মে `<FieldError />` ও `ErrorState` Retry। |
| **১০** | **Help & Documentation** | প্রয়োজনীয় জায়গায় টুলটিপ, উদাহরণ, `aria-label` ও হেল্পার টেক্সট | ✅ `KeyboardShortcutsModal`, সার্চ ইনপুটে `aria-label`, ও `ExpensesModal` ডিরেক্ট ফর্মে `sr-only` `<label>` যুক্ত। |

#### ঘ) Execution Standards (মোবাইল-ফার্স্ট, কনটেন্ট-ফার্স্ট ও ৫টি পূর্ণ UI স্টেট)
* **Mobile-First & Responsive (`375px` -> `1440px+`):** `100vh`-only ফাইল = **`0`** (`dvh` সক্রিয়), root `overflow-x-hidden`, **`0`** standalone ৩২/৩৬px বাটন (`min-h-[44px]` মোবাইল টাচ), এবং **`১০`টি** কম্পোনেন্টে `< md` (`md:hidden`) স্ট্যাকড মোবাইল কার্ড সক্রিয়।
* **Content-First:** শূন্য `Lorem Ipsum` / `John Doe` — ✅ যাচাইকৃত।
* **Complete 5 UI States (`Default`, `Hover/Focus`, `Loading`, `Empty`, `Error`):** `EmptyState`, `Skeleton`, `ErrorState`, `FieldError` ও গ্লোবাল `focus-visible` রিং দিয়ে বাস্তবায়িত।

---

## ৩. পরবর্তী UX ডেভেলপমেন্ট রোডম্যাপ (Actionable Phases)

| UX ধাপ | শিরোনাম | মূল করণীয় | অগ্রাধিকার | স্ট্যাটাস |
| :---: | :--- | :--- | :---: | :---: |
| **UX-1** | **নেটিভ ডায়ালগ, ভ্যালিডেশন ও Toast Queue** | সব নেটিভ `alert()`, `confirm()` ও `prompt()` সরিয়ে `<GlobalUxHost />` + `notifyToast` / `askConfirm` / `askPrompt` (`aria-live="polite"`, pause-on-hover, 5s Undo) | **P0** | ✅ **সম্পন্ন (`0` নেটিভ পপআপ)** |
| **UX-2** | **কেন্দ্রীয় `EmptyState`, `Skeleton`, Error Retry ও Offline** | `BankManagementModal`, `ExpensesModal`, `CustomerLedgerModal`, `CustomersModal`, `SuppliersModal`-এ `<EmptyState />`; `App.jsx`-এ Offline Sync Queue ব্যানার + `<ErrorState compact onRetry />` | **P1** | ✅ **সম্পন্ন** |
| **UX-3** | **টেবিল রো `...` অ্যাকশন মেনু, Sticky Header ও মোবাইল বার** | `ui/ActionMenu.jsx` (`...`), `BankManagementModal`/`ExpensesModal`/`CustomerLedgerModal`/`CustomersModal`/`ProductCatalog`-এ `sticky top-0`, এবং মোবাইলে (`< lg`) Sticky Bottom Cart Thumb Bar | **P1** | ✅ **সম্পন্ন** |
| **UX-4** | **কালার/ডার্ক-মোড, ইমোজি, A11y ও Dirty Form Guard** | `StockTransferModal`, `AddProductModal`, `UsersModal` রঙ (`teal`/`blue`/`rose`) ও UI ইমোজি ক্লিনআপ, `index.css` `focus-visible` + `prefers-reduced-motion`, `17` বাটনে `aria-label`, ও `useUnsavedChangesGuard` | **P2** | ✅ **সম্পন্ন** |
| **UX-5** | **Command Palette (`Cmd+K`), Onboarding ও Progressive Disclosure** | ইউনিফাইড `CommandPaletteModal` (`Ctrl+K` / `⌘K`), `OverviewDashboard`-এ White-Label সেটআপ চেকলিস্ট, এবং `AddProductModal`-এ Batch/Expiry Progressive Disclosure একর্ডিয়ন | **P3** | ✅ **সম্পন্ন** |
| **UX-6** | **Universal UX Laws, Heuristics & Mobile/Table Parity** | `storage.js` ও UI-তে `0` rainbow রঙ ও `0` `shadow-xl`; `getFriendlyErrorMessage()` দিয়ে `0` কাঁচা `err.message`; `FieldError` + `aria-invalid` (৫টি ফর্ম); `min-h-[44px]` মোবাইল টাচ টার্গেট (`0` standalone 32/36px); `ActionMenu` (৮টি ফাইল); `md:hidden` মোবাইল কার্ড (১০টি ফাইল); Undo টোস্ট (৪ অ্যাকশন); `TailoringModal` & `SettingsView` Dirty Guard; সার্চ/ফিল্ড `aria-label`/`sr-only`; `ProductDetailsModal` `text-sm leading-relaxed` | **P1–P2** | ✅ **সম্পন্ন (`0` কাঁচা এরর ও `0` ৩২/৩৬px বাটন)** |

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

## ৫. বাস্তবায়িত UX আপডেট ও ভেরিফিকেশন রিপোর্ট (Implementation Log — `UX-1` থেকে `UX-6`)

* **ডেটা ও ব্যাকএন্ড নিরাপত্তা (Zero Data Loss Guarantee):** `storage.js`-এর কোনো `STORAGE_KEYS`, Google Sheets কলাম স্কিমা কিংবা `backend/Code.gs`-এর কোনো API পেলোড পরিবর্তন করা হয়নি। প্রচলিত ব্যবসাগত হিসাব (ক্রেডিট লিমিট, লেজার, ফ্লোর প্রাইস, থান-গজ-গিরা, ভ্যারিয়েন্ট ও স্টক) সম্পূর্ণ অক্ষুণ্ণ রয়েছে।
* **নতুন শেয়ার্ড UX আর্কিটেকচার:**
  * [`uxFeedback.js`](frontend/src/utils/uxFeedback.js): `notifyToast`, `askConfirm`, `askPrompt`, `useUnsavedChangesGuard`, **`getFriendlyErrorMessage`** (Network/JSON/HTTP/Storage ত্রুটির সহজ বাংলা অনুবাদ)।
  * [`GlobalUxHost.jsx`](frontend/src/components/GlobalUxHost.jsx): সর্বোচ্চ ৩টির Stacked Toast Queue (`aria-live="polite"`, hover-pause, 5s Undo) ও প্রমিস-চালিত `<ConfirmDialog />` / `<PromptDialog />`।
  * [`FieldError.jsx`](frontend/src/components/ui/FieldError.jsx), [`PromptDialog.jsx`](frontend/src/components/ui/PromptDialog.jsx), [`ErrorState.jsx`](frontend/src/components/ui/ErrorState.jsx), [`ActionMenu.jsx`](frontend/src/components/ui/ActionMenu.jsx): কেন্দ্রীয় `ui/` প্রিমিটিভ থেকে এক্সপোর্টকৃত।
  * [`CommandPaletteModal.jsx`](frontend/src/components/CommandPaletteModal.jsx): `Cmd+K` / `Ctrl+K` গ্লোবাল প্যালেট (ভিউ, অ্যাকশন, পণ্য, ইনভয়েস সার্চ ও থিম টগল)।
* **অটোমেটেড অডিট ও প্রোডাকশন বিল্ড যাচাই (`UX-6`):**
  * **Native Dialog Code Scan (`frontend/src/**/*.js*`):** `0`টি `alert()`, `confirm()`, `prompt()` কল অবশিষ্ট।
  * **Heavy Shadows & Rainbow Palette Tokens (`frontend/src/**/*.js*`):** `0`টি `shadow-lg/xl/2xl` এবং `0`টি নন-প্যালেট `from/to/via-*` বা `storage.js` রঙিন ক্লাস অবশিষ্ট।
  * **Raw Error Message Exposure Scan (`frontend/src/**/*.js*`):** `0`টি অরক্ষিত `${err.message}` / `err.message` UI এক্সপোজার (`App.jsx`, `services/api.js` এবং সব মডালে `getFriendlyErrorMessage()` সংযুক্ত)।
  * **Mobile 44px Touch Target Compliance:** `0`টি standalone `min-h-[32px]` / `min-h-[36px]` বাটন (`min-h-[44px]`-এর সাথে পেয়ার্ড); `100vh`-only ফাইল = `0`।
  * **Component Coverage:** `ActionMenu` **৮**টি ফাইলে, `FieldError` **৫**টি ফর্মে (`aria-invalid` **৭**টি ফিল্ডে), `md:hidden` মোবাইল স্ট্যাকড কার্ড **১০**টি ফাইলে, `useUnsavedChangesGuard` **৬**টি ফর্মে এবং ৫-সেকেন্ড `Undo` **৪**টি কার্ট/হোল্ড ডিলিট অ্যাকশনে সক্রিয়।
  * **Production Build (`npm.cmd run build`):** `vite v6.4.4` দ্বারা `2143` মডিউল `8.47s`-এ সফলভাবে বিল্ড সম্পন্ন (`exit code 0`)।
