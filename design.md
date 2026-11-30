# White-Label POS & Inventory Storefront - Ultra-Clean UI/UX Design Specification & Architecture Blueprint

> **Document Version:** 2.0.0  
> **Benchmark Reference:** Linear / Stripe Editorial Minimalism & [Pixelstrap Fastkart Frontend](https://themes.pixelstrap.com/fastkart/front-end/index.html) (v1.0.0 baseline)  
> **Target System:** White-Label POS, Inventory & Online Storefront (React + Tailwind CSS + Vite + Google Sheets)  
> **Created:** 2026-11-03  
> **Last Updated:** 2026-11-30  
> **Status:** Implemented (Phases 1–5 Completed & Build Verified)

---

## 1. Executive Summary & Core Objectives

### 1.1 Problem Statement
In the initial catalog implementation, product cards crammed up to 15 different metadata elements and action buttons into a single compact box (image, coupon, variant, combo, expiry, stock, barcode `#1234`, category, unit/bolt measurement, title, selling price, floor price, wholesale price, edit, delete, add to cart), combined with multi-colored badges ("rainbow effect"). That made the interface resemble a dense operational spreadsheet rather than a polished retail storefront and POS.

### 1.2 Core Objectives
1. **Editorial Visual Simplicity:** Maintain a clean, breathable, flat Editorial Minimalism layout (clear whitespace, structured typography, crisp `1px` borders, unified color tokens, and dark-mode parity).
2. **White-Label Store Identity:** Ensure no hardcoded single-store brand (such as legacy `Pabna Bostraloy` strings) remains in UI templates or architectural docs; store branding must come dynamically from shop settings/profile.
3. **Preserve 100% POS Functionality (Zero Regression):** Ensure barcode scanning, Than-to-Yards fabric calculations, godown stock logs, wholesale/floor pricing, and rapid cashier checkout remain intact.
4. **Strict Dual-Mode Architectural Separation:** Enforce clean separation between **Customer Storefront Mode** (`isCustomer === true`) and **Cashier / Admin POS Mode** (`isAdmin === true`) across both Grid View and List View.

---

## 2. Design System & Visual Tokens

### 2.1 System Evolution Note (v1.0 Fastkart Baseline -> v2.0 Editorial Minimalism)
* **v1.0 Baseline (`2026-11-03`):** Originally drafted around Fastkart's Emerald Teal (`#0da487`), `#f8f9fa` canvas, `rounded-2xl` corners, `hover:-translate-y-1`, soft elevation shadows, and `aspect-square` (1:1) media frames.
* **v2.0 Active Implementation (`frontend/tailwind.config.js` & `frontend/src/index.css`):** Standardized on **Editorial Minimalism (Linear & Stripe Inspired)**—flat `1px` borders (`#E5E5E5`), high-contrast `#0F172A` accent, `#FAFAFA` canvas, `rounded-md` / `rounded-lg`, zero heavy drop shadows, `aspect-square` (`1:1`) catalog product media frames, and built-in `html.dark` support.

### 2.2 Active Color Palette & Design Tokens (`tailwind.config.js` / `index.css`)

| Token Name | Value / CSS Token | Application Area |
| :--- | :--- | :--- |
| **Canvas Background** | `#FAFAFA` (`editorial.canvas`) | Main application backdrop |
| **Card Surface** | `#FFFFFF` (`editorial.surface`) | Product cards, modals, slide-over panels |
| **Subtle Surface / Frame** | `#F5F5F5` (`editorial.subtle`) | Product image frame backdrop, subtle pills, table headers |
| **Hairline Border** | `#E5E5E5` (`editorial.border`) | Flat `1px` card, input, drawer, and divider borders |
| **Border Hover** | `#D4D4D4` (`editorial.border-hover`) | Interactive card and input hover borders |
| **Text Primary** | `#111111` (`editorial.primary`) | Product titles, active prices, modal headings |
| **Text Secondary** | `#525252` (`editorial.secondary`) | Category labels, secondary descriptions |
| **Text Muted** | `#737373` (`editorial.muted`) | Metadata, unit tags, strikethrough MRP |
| **Primary Accent** | `#0F172A` (`editorial.accent`) | Primary buttons (`.btn-editorial-primary`), active filters, cart stepper |
| **Semantic Success** | `#15803D` (`editorial.success`) | In-stock status, completed indicators |
| **Semantic Warning / Highlight** | `#B45309` (`editorial.warning` / `highlight`) | Low-stock warnings, expiry alerts |
| **Semantic Danger** | `#B91C1C` (`editorial.danger`) | Out-of-stock alerts, discount badges, delete actions |

> **Golden Rule:** Eliminate random `pink`, `purple`, `violet`, `cyan`, `indigo`, or `fuchsia` utility classes across all modals and cards. Every interactive element must use the unified `editorial` / neutral + semantic token system with `html.dark` parity.

### 2.3 Typography, Radius & Layout Rules
* **Category / Sub-title:** `11px`, subtle neutral muted text (`#737373` / `#525252`)
* **Product Title:** `13px`–`14px`, crisp semi-bold/bold, `line-clamp-2`, `leading-snug`
* **Selling Price:** Tabular monospace numerals (`font-mono tabular-nums font-semibold`), `#111111`
* **Original MRP (Strikethrough — Target):** `12px`, muted strikethrough (`<del>`) when `originalPrice > SellingPrice`
* **Corner Radius (`tailwind.config.js`):** `xs: 2px`, `sm: 4px`, `md: 6px`, `lg: 8px` (flat editorial geometry; avoid mixing `rounded-2xl` unless reverting to Fastkart spec)
* **Surface Elevation:** Flat `1px` borders (`border-neutral-200/80`) with no `shadow-xl` or `shadow-2xl`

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
* **100% Consumer-Grade Experience:**
  * Clean `1:1` image, promotional/variant/discount tag, category name, product title, measurement unit (e.g., Yards or Pcs), and clear price (plus MRP comparison when discounted).
  * **Strictly Hidden Across All Search & Catalog Views (`ProductCatalog.jsx` Grid/List + `Navbar.jsx` Global Search):** Floor Price, Wholesale Price, Edit/Delete buttons, `Barcode` (`#${product.Barcode}`), internal `ProductID` codes, expiry operational alerts, invoice results, and internal shop-vs-godown stock breakdown (`stock (+godownStock)`). Customers only see combined availability (`In Stock` / `Low Stock` / `Out of Stock`).

### 3.2 Cashier / Admin POS Mode (`isAdmin === true`)
* **Clean Editorial Visuals with High-Speed POS Power:**
  * Uses the same clean card and table baseline as the storefront.
  * **Responsive Quick Actions (Edit / Delete):** On desktop (`md+`), Edit and Delete icons reveal cleanly on hover (`md:opacity-0 md:group-hover:opacity-100`); on mobile/tablet touch devices (`< md`), they remain visible (`opacity-100`) so touch users always have direct access.
  * **Expiry Alert Badges:** Rendered exclusively for **Admin / Cashier (`isAdmin`)** on expiring/expired cards (`bottom-1.5 left-1.5` in Grid View, inline badge in List View).
  * **Wholesale & Floor Pricing:** `WholesalePrice` (`WS:...`) and `MinSellingPrice` / Floor Price (`Flr:...`, when below `SellingPrice`) are shown unobtrusively on POS cards with combined tooltip details.
  * **Stock Overview & Keyboard Speed:** Compact `Shop+Godown` badge, barcode scanner (`/` / camera scan), and instant add-to-cart remain immediate.

---

## 4. Component Blueprints & Implemented Enhancements

### 4.1 Product Catalog Card & List View (`ProductCatalog.jsx`)
* **Image Container (`aspect-square`):** Standardized to `aspect-square` (`1:1`) with `#F5F5F5` neutral backdrop and clean `1px` border.
* **Promotional Pricing & Discount Badge:**
  * Displays original MRP strikethrough (`<del>`) when `OriginalPrice` / `MRP` / `RegularPrice` / `CompareAtPrice` exceeds `SellingPrice`.
  * Shows calculated `-X% OFF` danger badge (from original MRP difference or `SpecificProduct` active coupon percentage/fixed discount), falling back cleanly to `Promo` or `{Variants.length} Vars`.
* **Progressive Catalog Scaling:**
  * Initial render window is capped at `CATALOG_PAGE_SIZE = 40` across both Grid View and List View, expanding automatically via `IntersectionObserver` scroll sentinel or manual `Load More` trigger (and resetting cleanly on filter/search changes).

### 4.2 Slide-Over Offcanvas Cart Drawer (`CartDrawer.jsx`)
* Right-side slide-over drawer allowing checkout without leaving catalog context:
  * Header with item count and `Esc` / `X` close support.
  * Scrollable item rows with thumbnail, fabric/unit breakdown, unit price, line total, inline `- [qty] +` stepper, and delete control.
  * Sticky footer with coupon input (`Apply`), inline payment method selector, order totals, and primary checkout CTA.
  * Maintains flat `1px` border separation consistent with Editorial Minimalism.

### 4.3 Header, Category Navigation & Search (`Navbar.jsx` & `ProductCatalog.jsx`)
* **Central & Global Command Search Bars:**
  * Inline Category `<select>` dropdown integrated directly inside both `ProductCatalog.jsx` (`#pos-product-search-input`) and `Navbar.jsx` (`#global-top-search-input`) search containers, alongside clear (`X`), shortcut hint (`/`), and camera barcode scanner buttons.
  * `Navbar.jsx` global search results enforce role separation (hiding `ProductID`, `Barcode`, stock counts, and invoice matches from non-admin storefront users).
* **Horizontal Scrollable Category Chips:**
  * Active category highlighted cleanly using `#0F172A` (Editorial Accent).
* **Quick Filter Pills:**
  * Stock & catalog filters: `ALL`, `IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`, **`FABRIC` (`Fabric / Than`)**, and `WITH_COUPON` (`Offers`).

### 4.4 Product Entry & Edit Modal (`AddProductModal.jsx`)
* **Unified Unit Calculator Architecture & Color Cleanup:**
  * Consolidated the 5 duplicated unit calculator blocks (`weight`, `dozen`, `box`, `length`, `liquid`) into a single data-driven configuration using unified Editorial tokens (`neutral-50`, `white`, `#0F172A` primary CTA, crisp `#111111`/`#525252` text), eliminating all 24 leftover `cyan-*` classes and fixing `bg-[#0F172A]/80` dark-on-dark contrast issues.

---

## 5. Strict Constraints & Anti-Patterns ("What NOT to Do")

1. **NO Information Cramming:** Do not display Floor Price, Wholesale Price, barcode numbers, expiry warnings, and permanent action toolbars simultaneously on customer-facing cards.
2. **NO Multi-Color Chaos ("Rainbow Effect"):** Never introduce random `pink`, `cyan`, `purple`, `violet`, `indigo`, or `fuchsia` accents. Stick strictly to the `editorial` neutral + `#0F172A` accent + semantic (`success`, `warning`, `danger`) palette.
3. **NO Heavy Murky Shadows:** Maintain flat `1px` borders (`#E5E5E5`) instead of `shadow-xl` / `shadow-2xl`.
4. **NO Disruption of POS Speed or Fabric Calculations:** Preserve Than-to-Yards math, keyboard shortcuts (`/` search), and barcode reader support.
5. **NO Role Data Leakage:** Never expose internal `ProductID`, `Barcode`, `WholesalePrice`, `FloorPrice`, or `GodownStock` breakdowns in `isCustomer === true` views.

---

## 6. Implementation & Audit Roadmap

| Phase | Milestone | Scope of Work | Status / Primary Files |
| :---: | :--- | :--- | :--- |
| **Phase 1** | **Editorial Tokens & CSS Foundation** | Editorial Minimalism palette (`#FAFAFA`, `#0F172A`, flat `1px` borders), dark mode rules (`html.dark`), print styles | Completed — `frontend/tailwind.config.js`, `frontend/src/index.css` |
| **Phase 2** | **Core Catalog, Navbar & Cart Drawer** | Flat product grid/list views, dual-mode toggle, morphing cart stepper, slide-over `CartDrawer` | Completed — `ProductCatalog.jsx`, `Navbar.jsx`, `CartDrawer.jsx` |
| **Phase 3** | **Role Visibility & Touch UX Fixes** | Hid `Barcode`/`ProductID`/`GodownStock` in Customer Grid, List & Navbar search; fixed Expiry badge for `isAdmin`; made Edit/Delete visible on touch (`< md`); surfaced `FloorPrice` (`Flr`) beside `WS` in POS mode | Completed — `frontend/src/components/ProductCatalog.jsx`, `frontend/src/components/Navbar.jsx` |
| **Phase 4** | **Storefront Search & Promo Enhancements** | Added MRP strikethrough + `-X% OFF` badge, `Fabric / Than` quick filter pill, integrated search category `<select>` dropdown, standardized on `aspect-square` (`1:1`) frames | Completed — `frontend/src/components/ProductCatalog.jsx`, `frontend/src/components/Navbar.jsx` |
| **Phase 5** | **Modal Color Cleanup & Large-Catalog Scaling** | Unified all 5 unit calculators in `AddProductModal.jsx`, eliminated 24 `cyan-*`/multi-color & contrast issues; added 40-item progressive load + `IntersectionObserver` pagination in Grid & List views | Completed — `frontend/src/components/AddProductModal.jsx`, `frontend/src/components/ProductCatalog.jsx` |

---

## 7. Verification & Conclusion

All Phases 1–5 have been implemented and verified with `npm run build` (`vite build`, 2136 modules transformed cleanly) and zero remaining `pink`/`purple`/`violet`/`cyan`/`indigo`/`fuchsia` or `bg-[#0F172A]/` contrast tokens in `AddProductModal.jsx`, aligning `design.md` (`v2.0.0`) cleanly with the live Editorial Minimalism codebase.
