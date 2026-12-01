Act as a Senior Product Designer. We are going to build the UX for Enterprise POS & Inventory System phase by phase.

In PHASE 1, focus ONLY on the Design System & Core Application Shell:
1. Establish a human-crafted visual system:
   - Strictly NO generic AI aesthetics (no purple/neon gradients, no heavy drop shadows, no glowing borders).
   - Background: `#FAFAFA`, Surface/Cards: `#FFFFFF`, Subtle Borders: `1px solid #E2E8F0`, Primary Text: `#0F172A`, Muted Text: `#64748B`, Primary Brand Accent: [আপনার পছন্দের একটি কালার, যেমন: Deep Emerald `#059669`].
   - Typography: Clean hierarchy using `Plus Jakarta Sans` (headings) and `Inter` (body) with generous whitespace.
2. Build the main responsive layout shell using [HTML/Tailwind CSS বা React/Tailwind CSS]:
   - Collapsible sidebar navigation (or clean top bar for web store) with max 5-6 essential menu items.
   - Clean top header with a global quick-search bar (`Cmd+K` style) and user/workspace switcher.
   - Leave the main content area as a structured placeholder grid ready for Phase 2.
   - Use Lucide icons sparingly and keep copy natural without buzzwords.

move to PHASE 2: Designing the Main Workspace View inside the layout shell from Phase 1.

Rules for Phase 2:
1. Asymmetric Visual Hierarchy:
   - Do NOT make everything a uniform 3-column card grid. Prioritize what the user needs to see first.
   - Top row: 3-4 compact, high-contrast KPI metric blocks separated by subtle `1px` borders (show clear numbers, small trend indicators, and realistic domain data—NO "Lorem Ipsum" or "John Doe").
2. Primary Action Area:
   - Design the core [ডেটা টেবিল / প্রোডাক্ট গ্রিড / টাস্ক লিস্ট] with clean row padding, subtle hover states, status badges (soft background tints with dark readable text), and a clear Primary CTA button.
   - Keep visual noise low—show secondary actions inside a clean three-dot (`...`) dropdown menu rather than cluttering every row with multiple buttons.

move to PHASE 3: Designing the Core User Action Flow ([যেমন: Add New Item Drawer / Checkout Modal / Order Details View]).

Rules for Phase 3:
1. Frictionless UX:
   - Use a clean slide-over drawer or centered modal with a subtle backdrop blur.
   - Group related form inputs logically with clear labels above inputs (never rely only on placeholder text).
   - Ensure mobile-friendly touch targets (minimum `44px` height for inputs and buttons) and clear keyboard focus rings.
2. Human-Centric Microcopy:
   - Write helpful, direct button labels (e.g., "Save Product" instead of "Submit") and concise helper text under complex fields.

move to PHASE 4: Real-World UX States & Final Polish.

Add and refine the following states across the interface:
1. Empty State: Design a clean, helpful empty state (minimal illustration/icon, clear 1-line explanation, and a direct CTA button) for when no data is available.
2. Loading State: Add realistic shimmer/skeleton loaders matching the exact layout proportions.
3. Validation & Feedback: Add clean inline error states for form inputs and subtle toast notifications for completed actions.
4. Final Audit: Review spacing, alignment, and contrast to ensure zero visual clutter and a refined, human-designed feel.
