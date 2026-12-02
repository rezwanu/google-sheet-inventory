# White-Label POS & Inventory Storefront - Ultra-Clean UI/UX Design Specification & Architecture Blueprint

> **Document Version:** 3.1.0  
> **Benchmark Reference:** Linear / Stripe / Vercel Editorial Minimalism, `UI design Rules.md` (Principal Product Designer & Senior Frontend Engineer Rules) & Pixelstrap Fastkart Baseline  
> **Target System:** White-Label POS, Inventory & Online Storefront (React + Tailwind CSS + Vite + Google Sheets)  
> **Created:** 2026-11-03  
> **Last Updated:** 2026-12-02  
> **Status:** Phases 1–6 Implemented & Verified (`vite build` passed, `0` legacy `100vh`/boxed-icons/rainbow-classes)

---

## 1. Executive Summary & Core Objectives

### 1.1 Problem Statement
In the initial catalog implementation, product cards crammed up to 15 different metadata elements and action buttons into a single compact box alongside multi-colored badges ("rainbow effect"). Across Phases 1–6, the entire codebase was brought into alignment with Editorial Minimalism and `UI design Rules.md`: removing multi-color tokens (including all 41 remaining classes in [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js)), unboxing standalone decorative icon containers, aligning Dark Mode to `#0F1115`/`#161920`, eliminating heavy drop shadows and rigid `100vh`/`min-h-screen` viewport rules (`min-h-dvh` + root `overflow-x-hidden`), enforcing uniform `1.5px` Lucide strokes, and making tables mobile-safe (`< md` stacked key-value cards on core operational views + responsive `sticky left-0` first-column lock across wide horizontal tables).

### 1.2 Core Objectives
1. **Strict Visual Restraint (60-30-10 & Flat 1px Surfaces):** Enforce the 60-30-10 neutral/surface/accent ratio, replace all `shadow-lg`/`shadow-xl` elevation with crisp `1px` borders (`border-zinc-200/80` light, `border-white/10` dark), and keep icons strictly unboxed and monochrome.
2. **White-Label Store Identity:** Ensure no hardcoded single-store brand remains in UI templates or architectural docs; store branding comes dynamically from shop settings/profile.
3. **Preserve 100% POS Functionality (Zero Regression):** Ensure barcode scanning, Than-to-Yards fabric calculations, godown stock logs, wholesale/floor pricing, and rapid cashier checkout remain intact.
4. **Strict Dual-Mode Architectural Separation:** Enforce clean separation between **Customer Storefront Mode** (`isCustomer === true`) and **Cashier / Admin POS Mode** (`isAdmin === true`) across both Grid View and List View.
5. **Mobile-First & Responsive Safety (`375px` to `1440px+`):** Eliminate rigid `100vh` viewport clipping (`min-h-dvh`), prevent horizontal page overflow (`overflow-x-hidden`), guarantee `44×44px` mobile touch targets, and adapt wide tables cleanly on `< 768px` screens.

---

## 2. Design System, Tokens & Strict UI Rules (`UI design Rules.md`)

### 2.1 System Evolution Note (`v1.0` -> `v2.0` -> `v3.0`)
* **v1.0 Baseline (`2026-11-03`):** Drafted around Fastkart's Emerald Teal (`#0da487`), `#f8f9fa` canvas, `rounded-2xl` corners, `hover:-translate-y-1`, soft elevation shadows, and `aspect-square` (`1:1`) media frames.
* **v2.0 Editorial Baseline (`2026-11-30`):** Standardized on flat `1px` borders (`#E5E5E5`), high-contrast `#0F172A` accent, `#FAFAFA` canvas, `rounded-md` / `rounded-lg` (`0` `rounded-xl/2xl` remaining in components), zero heavy card shadows, `aspect-square` media frames, and dark mode overrides.
* **v3.0 Principal UI & Responsive Spec (`2026-12-02`):** Incorporates all 6 mandates of `UI design Rules.md` — 60-30-10 light/dark color discipline (`#0F1115` / `#161920` dark targets), fluid heading scale + `1.6` body measure, strict `8pt` spatial rhythm, `min-h-dvh` + `overflow-x-hidden` + adaptive `< 768px` tables, unboxed monochrome `1.5px`-stroke Lucide icons, and authentic copy with `150ms ease` interactive transitions.

### 2.2 Color & Surface Discipline (60-30-10 Rule)

| Layer / Ratio | Light Mode Token | Dark Mode Current -> Target Token | Application Area & Constraint |
| :--- | :--- | :--- | :--- |
| **60% Soft Canvas** | `#FAFAFA` (`editorial.canvas`) | **`#0F1115`** (`index.html`, `index.css`) | Main page & workspace backdrop |
| **30% Elevated Surface** | `#FFFFFF` (`editorial.surface`) | **`#161920`** (`index.css`) | Product cards, modals, drawers, data tables |
| **Subtle Surface / Frame** | `#F5F5F5` (`editorial.subtle`) | `#1D212B` | Product image backdrops, table `<thead>`, subtle badges |
| **Hairline Border (Zero `shadow-lg`/`xl`)** | `#E5E5E5` / `border-zinc-200/80` | **`rgba(255, 255, 255, 0.1)`** | Flat `1px` card, input, drawer, and divider borders |
| **Text Primary / Muted** | `#111111` or `#0F172A` / `#525252`, `#737373` | `#FAFAFA` / `#A1A1AA`, `#71717A` | Headings, active prices, metadata |
| **10% Single Brand Accent** | `#0F172A` (`editorial.accent`) *(CSS var `--ux-brand-accent`)* | `#FAFAFA` / unified single accent | Reserved strictly for **Primary CTAs** and **active state indicators** |
| **Semantic Status** | Success `#15803D`, Warning `#B45309`, Danger `#B91C1C` | Soft semantic tint + accessible contrast | Stock badges, expiry alerts, destructive actions |

> **Golden Rules:**
> 1. **ZERO** purple, indigo, or neon gradients (`bg-gradient-to-*` = `0`).
> 2. **ZERO** multi-color badge chaos ("rainbow effect"): `0` non-palette color tokens in [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js) and JSX components.
> 3. **ZERO** heavy drop shadows: `0` live `shadow-md`/`lg`/`xl`/`2xl` classes across JSX components; all overlays and cards use flat `1px` hairline borders.

### 2.3 Typography, Alignment & Numeric Precision
* **Default Left-Aligned Layout:** All headings, forms, cards, and tables default to left alignment for scanability; avoid centering multi-element content blocks.
* **Font Pairing (`tailwind.config.js` / `index.html`):**
  * **Headings:** `Plus Jakarta Sans` (or `Geist`) with `Inter` & `Noto Sans Bengali`.
  * **Body:** `Inter` + `Noto Sans Bengali` with relaxed line-height **`1.6`** (`leading-relaxed`) and **`60–70ch` max line width** (`max-w-prose`) on descriptive/prose blocks.
  * **Fluid Heading Scale:** Scale page headings cleanly across viewports (e.g., `text-2xl sm:text-3xl lg:text-4xl tracking-[-0.02em]`) rather than static small headers.
* **Tabular Numerals (`tabular-nums`):** Apply `font-mono tabular-nums` strictly to all currency amounts, quantities, SKU/Barcode IDs, percentages, dates, and table columns so vertical digits align (`1274` uses across `59` files already active).
* **Corner Radius:** Flat geometry standardized on `xs: 2px`, `sm: 4px`, `md: 6px`, `lg: 8px` (`0` `rounded-xl/2xl` remaining in components).

### 2.4 Layout & 8pt Spatial Rhythm (`UI design Rules.md` Rule #3)
* **8pt Spacing System:** Stick to multiples of `4px` and `8px` (`8, 12, 16, 24, 32, 48, 64` -> Tailwind `2, 3, 4, 6, 8, 12, 16`).
* **Adaptive Padding & Section Rhythm:**
  * Page / container padding: `px-4 sm:px-6 lg:px-8`
  * Generous desktop card/panel padding: `p-5 sm:p-6 lg:p-8` (and balanced vertical spacing `py-12 lg:py-20` for long storefront / settings sections).
* **Asymmetric Layouts (No Repetitive 3-Col Icon Grids):** Replace uniform centered 3-column icon-box grids with **asymmetric Bento grids**, **split layouts** (e.g., 65%/35% in `OverviewDashboard.jsx`), or **clean horizontal-bordered lists**.

### 2.5 Responsive & Mobile-First Architecture (`375px` to `1440px+`)
* **Breakpoints & Zero Page Overflow:** Built mobile-first (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`) with **`overflow-x-hidden`** on both [index.html](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/index.html) (`<body>`) and [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx) root container.
* **Navigation Adaptation (`< 1024px`):** Collapse desktop sidebars into a clean slide-over drawer (`Sidebar.jsx` mobile drawer) plus a mobile sticky bottom action bar for high-frequency POS/storefront flows ([ProductCatalog.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductCatalog.jsx) sticky cart bar).
* **Adaptive Data Tables & Grids:**
  * Stack KPI/Bento grids cleanly (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`).
  * Wide tables never break `< 768px` viewports: `OverviewDashboard`, `BankManagementModal`, `CustomerLedgerModal`, `ExpensesModal`, `InventoryView`, `OrdersPage`, and `ProductCatalog` use **stacked mobile cards (`md:hidden`)**, while all remaining horizontal `overflow-x-auto` tables automatically apply a **sticky first column (`sticky left-0`)** on viewports `< 768px` via [index.css](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/index.css).
* **Touch Ergonomics & Viewport Height Safety (`min-h-dvh`):**
  * Mobile interactive targets maintain `min-h-[44px] min-w-[44px]` spacing; continue auditing any remaining legacy desktop-sized button wrappers across secondary forms.
  * All **`100vh`** and **`min-h-screen`** usages across the app have been converted to **`dvh` (`min-h-dvh` / `100dvh`)** (`legacy_vh_screen = 0`) to prevent mobile browser address-bar clipping.
  * Avoid fixed pixel widths on containers (`w-full max-w-*` instead).

### 2.6 Iconography & Visual Restraint (`UI design Rules.md` Rule #5)
* **Unboxed & Monochrome Icons:** Standalone decorative colored circular or rounded-square icon containers have been unboxed across all components (`standalone_boxed_icons = 0`; contrast bug in `StockTransferModal.jsx` header resolved).
* **Uniform `1.5px` Stroke Width:** Single icon library (`Lucide`) with global CSS rule `svg.lucide { stroke-width: 1.5; }` enforced in [index.css](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/index.css).
* **No Fake Media:** Zero fake 3D illustrations, abstract gradient blobs, or generic stock photography.

---

## 3. Dual-Mode Architectural Separation

A clean user experience requires presenting only the information relevant to the current user's role across **both Grid View and List View**.

```
                               ┌────────────────────────────────┐
                               │     White-Label Store Core     │
                               │  (Google Sheets + Products DB) │
                               └───────────────┬────────────────┘
                                               │
                       ┌───────────────────────┴───────────────────────┐
                       ▼                                               ▼
         ┌───────────────────────────┐                   ┌───────────────────────────┐
         │     Customer Storefront   │                   │    Cashier / Admin POS    │
         │   (Clean Consumer View)   │                   │  (Editorial Clean + Tools)│
         ├───────────────────────────┤                   ├───────────────────────────┤
         │ • Clean Image Frame       │                   │ • Same Clean Visual Frame │
         │ • Category & Title        │                   │ • Shop + Godown Stock Info│
         │ • Price + MRP Strikethru  │                   │ • Responsive Quick Edit   │
         │ • Morphing Add Stepper    │                   │ • Expiry Warning Badges   │
         │ • Slide-Over Cart Drawer  │                   │ • Barcode Scan & Shortcuts│
         │ • ZERO Internal Admin Data│                   │ • Wholesale / Floor Info  │
         └───────────────────────────┘                   └───────────────────────────┘
```

### 3.1 Customer Storefront Mode (`isCustomer === true`)
* Clean `1:1` image (`aspect-square`), promotional/variant/discount tag, category name, product title, measurement unit, and clear price (plus MRP strikethrough when discounted).
* **Strictly Hidden Across All Search & Catalog Views (`ProductCatalog.jsx` Grid/List + `Navbar.jsx` + `CommandPaletteModal.jsx`):** Floor Price, Wholesale Price, Edit/Delete actions, `Barcode` (`#${product.Barcode}`), internal `ProductID` codes, expiry operational alerts, invoice records, and shop-vs-godown stock breakdowns (`stock (+godownStock)`). Customers only see combined availability (`In Stock` / `Low Stock` / `Out of Stock`).

### 3.2 Cashier / Admin POS Mode (`isAdmin === true`)
* Uses the same restrained Editorial frame with high-speed operational controls:
  * **Responsive Quick Actions (Edit / Delete):** Hover-reveal on desktop (`md:opacity-0 md:group-hover:opacity-100`), always visible (`opacity-100`) on touch devices (`< md`) with `44px` hit areas.
  * **Expiry Alert Badges:** Rendered exclusively for `isAdmin` on expiring/expired cards and rows.
  * **Wholesale & Floor Pricing:** `WholesalePrice` (`WS:...`) and `MinSellingPrice` (`Flr:...`, when below `SellingPrice`) displayed compactly in POS mode only.
  * **Keyboard & Scanner Speed:** `/` search focus, `Cmd+K` Command Palette (`CommandPaletteModal.jsx`), `F1–F10` POS hotkeys, barcode scanner input, and Than-to-Yards fabric modal.

---

## 4. Component Blueprints, Authentic Copy & Interactive States

### 4.1 Product Catalog Card & List View (`ProductCatalog.jsx`)
* Standardized `aspect-square` (`1:1`) image containers with `#F5F5F5` neutral backdrop and flat `1px` border.
* MRP strikethrough (`<del>`) when `OriginalPrice` / `MRP` / `RegularPrice` / `CompareAtPrice` > `SellingPrice`, plus calculated `-X% OFF` badge.
* Progressive catalog pagination (`CATALOG_PAGE_SIZE = 40`) via `IntersectionObserver` or manual `Load More`, plus mobile sticky bottom Cart Thumb Bar (`lg:hidden`).

### 4.2 Slide-Over Drawers (`CartDrawer.jsx`, `ProductDrawer.jsx`, `SlideOverDrawer.jsx`)
* Right-side slide-over drawer (`backdrop-blur-[2px]`, flat `1px` border separation, zero `shadow-xl`) with `Esc`/`X` close support, `- [qty] +` stepper, sticky coupon/checkout footer, and responsive `< dvh` height.

### 4.3 Authentic Copy & Interactive Transitions (`UI design Rules.md` Rule #6)
* **Domain-Specific Action Labels:** Every CTA must state its exact action (`"Export Ledger"`, `"Create Invoice"`, `"পণ্য সংরক্ষণ করুন"`, `"ডিপোজিট নিশ্চিত করুন"` — NEVER `"Submit"`, `"Learn More"`, `"OK"`).
* **Zero AI Buzzwords or Dummy Names:** Zero `"seamless"`, `"unlock the power"`, `"elevate"`, `"next-gen"`, `"Lorem Ipsum"`, `"John Doe"`, or `"Acme Corp"`.
* **Transitions & Complete States:** Consistent `transition-colors duration-150 ease-out` hover/focus states, clear keyboard `:focus-visible` rings, `EmptyState` (`10` feature components), `SkeletonLoader` (`3` feature components — expand to remaining heavy views), and `ErrorState` with retry CTA.

---

## 5. Strict Constraints & Anti-Patterns ("What NOT to Do")

1. **NO Boxed/Colored Icon Wrappers:** Do not wrap Lucide icons in colored circular or rounded-square background boxes (`bg-*-100 p-3 rounded-xl`). Keep icons unboxed, monochrome, and `1.5px` stroke width.
2. **NO Multi-Color Chaos or Heavy Shadows:** Eliminate remaining `purple`/`indigo`/`pink`/`cyan`/`rose`/`yellow` UI classes in `storage.js` and the 2 remaining `shadow-xl` classes (`CartDrawer`, `CommandPaletteModal`). Stick strictly to the 60-30-10 token palette and `1px` hairline borders.
3. **NO Fixed `100vh` or Unadapted Mobile Tables:** Never use rigid `100vh` (use `min-h-dvh`), keep root `overflow-x-hidden`, enforce `44×44px` mobile touch targets, and adapt tables `< 768px` with stacked key-value cards or a sticky first column.
4. **NO Information Cramming or Role Data Leakage:** Never expose `ProductID`, `Barcode`, `WholesalePrice`, `FloorPrice`, or `GodownStock` breakdowns in `isCustomer === true` views.
5. **NO Native Popups or Disruption of POS Math:** Keep `0` native `alert()`/`confirm()`/`prompt()` calls and preserve 100% of Than-to-Yards math, keyboard shortcuts, and backend/Google Sheets schemas.

---

## 6. Implementation & Audit Roadmap

| Phase | Milestone | Scope of Work | Status / Primary Files |
| :---: | :--- | :--- | :--- |
| **Phase 1** | **Editorial Tokens & CSS Foundation** | Editorial Minimalism palette (`#FAFAFA`, `#0F172A`, flat `1px` borders), dark mode rules (`html.dark`), print styles | Completed — `frontend/tailwind.config.js`, `frontend/src/index.css` |
| **Phase 2** | **Core Catalog, Navbar & Cart Drawer** | Flat product grid/list views, dual-mode toggle, morphing cart stepper, slide-over `CartDrawer` | Completed — `ProductCatalog.jsx`, `Navbar.jsx`, `CartDrawer.jsx` |
| **Phase 3** | **Role Visibility & Touch UX Fixes** | Hid internal POS fields in Customer Grid/List/Search; Expiry badge for `isAdmin`; mobile touch Edit/Delete; `FloorPrice` in POS mode | Completed — `ProductCatalog.jsx`, `Navbar.jsx` |
| **Phase 4** | **Storefront Search & Promo Enhancements** | MRP strikethrough + `-X% OFF` badge, `Fabric / Than` filter pill, integrated search category `<select>`, `aspect-square` (`1:1`) frames | Completed — `ProductCatalog.jsx`, `Navbar.jsx` |
| **Phase 5** | **Unified Calculators, UX Dialogs & Palette** | Consolidated 5 unit calculators, eliminated `teal`/`blue`/`rose` in large modals, replaced all 96 native dialogs, added `CommandPaletteModal` & Onboarding Checklist | Completed (`43ca7cc`) — `AddProductModal.jsx`, `StockTransferModal.jsx`, `GlobalUxHost.jsx`, `CommandPaletteModal.jsx` |
| **Phase 6** | **UI Restraint, Dark Parity & Responsive Hardening (`UI design Rules.md`)** | Unboxed standalone colored icon containers & standardized global `1.5px` SVG stroke; cleaned all `41` non-palette color classes in `storage.js` + `shadow-xl` in `CommandPaletteModal.jsx` & toast emojis in `App.jsx`; aligned Dark Mode (`#0F1115`/`#161920`, `rgba(255,255,255,0.1)` borders) + `line-height: 1.6`; converted `100vh`/`min-h-screen` (`28` total instances) to `dvh` + root `overflow-x-hidden`; added `sticky top-0` across non-print `<thead>`s, `< md` stacked key-value cards in `OverviewDashboard`, `BankManagementModal`, `CustomerLedgerModal`, `ExpensesModal`, plus mobile CSS `sticky left-0` first-column lock across wide tables; wired `TableSkeletonRows`/`KpiSkeletonStrip` into `OrdersPage` & `AnalyticsDashboard` | **Completed & Verified** — `index.html`, `index.css`, `storage.js`, `App.jsx`, `OrdersPage.jsx`, `AnalyticsDashboard.jsx`, `OverviewDashboard.jsx`, `BankManagementModal.jsx`, `CustomerLedgerModal.jsx`, `ExpensesModal.jsx`, `AbandonedCartModal.jsx`, `AddProductModal.jsx`, `FabricWastageModal.jsx`, `PurchaseOrdersModal.jsx`, `StockTransferModal.jsx`, `CommandPaletteModal.jsx` |

---

## 7. Verification Summary (`v3.1.0` Baseline)

* **Automated UI Hygiene Audit (`frontend/src/`):**
  * `native_dialogs = 0` (`alert`/`confirm`/`prompt`)
  * `live_heavy_shadows = 0` (`shadow-md`/`lg`/`xl`/`2xl` in JSX)
  * `storage_rainbow = 0` and `jsx_rainbow = 0` (all `purple`/`indigo`/`pink`/`cyan`/`teal`/`blue`/`orange`/`yellow`/`rose` cleaned)
  * `legacy_vh_screen = 0` (all `100vh` / `min-h-screen` converted to `dvh` + root `overflow-x-hidden`)
  * `standalone_boxed_icons = 0` and global `svg.lucide { stroke-width: 1.5; }` active
  * `app_toast_emojis = 0` in `App.jsx` (`1274` `tabular-nums` usages across `59` files preserved)
* **Production Build (`npm.cmd run build`):** `vite v6.4.4` transformed `2142` modules cleanly in `9.64s` (`exit code 0`), with zero changes to `STORAGE_KEYS`, Google Sheets column schemas, or `backend/Code.gs`.
