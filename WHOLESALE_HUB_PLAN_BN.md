# পাইকারি বিক্রয় ও ক্রেতা হাব — ডেভেলপমেন্ট প্ল্যান (Wholesale Hub Blueprint)

> **Document Version:** 2.0.0  
> **Reference Blueprints:** `design.md` (`v3.0.0`) & `UX_DESIGN_SYSTEM_AND_AUDIT_BN.md` (`v3.0.0`)  
> **Target System:** White-Label Enterprise POS & Inventory (`frontend/src/` & `backend/Code.gs`)  
> **Created:** 2026-12-04  
> **Last Updated:** 2026-12-04  
> **Status:** ✅ **বাস্তবায়িত ও যাচাইকৃত (`v2.0.0` — সম্পূর্ণ প্রোডাকশন বিল্ড ও UX/TDZ অডিট পাস)**

---

## ১. নির্বাহী সারসংক্ষেপ ও মূল আর্কিটেকচার

বর্তমান সিস্টেমে **ক্রয় ও মহাজন পরিচালনার** জন্য সাইডবারে যেমন **`মহাজন ও প্রকিউরমেন্ট -> মহাজন ও দেনা খাতা`** ([SuppliersModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/SuppliersModal.jsx)) রয়েছে, ঠিক তার বিপরীতে বা সমকক্ষ হিসেবে **পাইকারি বিক্রয় ও ডিলার/পার্টি পরিচালনার** জন্য সাইডবারে একটি ডেডিকেটেড **`পাইকারি বিক্রয় ও পার্টি খাতা` (Wholesale Hub)** তৈরি করা হবে।

### ১.১ মহাজন মডিউল বনাম পাইকারি হাব (মিরর আর্কিটেকচার)

| তুলনামূলক ক্ষেত্র | মহাজন ও দেনা খাতা (`SuppliersModal`) | প্রস্তাবিত পাইকারি হাব (`WholesaleHubModal`) |
| :--- | :--- | :--- |
| **ব্যবসায়িক সম্পর্ক** | আপনি যাদের কাছ থেকে মালামাল **ক্রয়** করেন (B2B Vendor) | আপনার কাছ থেকে যারা **পাইকারি দরে কেনেন** (B2B Dealer / পাইকারি পার্টি) |
| **মূল প্রাইস ফিল্ড** | `CostPrice` (ক্রয়মূল্য) | `WholesalePrice` (পাইকারি বিক্রয়মূল্য, `MinSellingPrice` ফ্লোর সুরক্ষাসহ) |
| **বকেয়া হিসাব** | `CurrentPayable` (মহাজনকে দেনা) | `CurrentDue` & `CreditLimit` (পার্টির কাছে পাওনা) |
| **অর্ডার / চালান** | `PurchaseOrdersModal` (ক্রয় চালান / PO) | দ্রুত পাইকারি চালান + `Sales` / `Orders` + `InvoiceModal` (পাইকারি চালান) |
| **লেজার ও স্টেটমেন্ট** | `SupplierLedger` + পেমেন্ট + WhatsApp মেমো | `CustomerLedger` (`Wholesale`) + বাকি আদায় + WhatsApp বকেয়া স্টেটমেন্ট |

---

## ২. বিদ্যমান সিস্টেম সাপোর্ট ও ডেটা নিরাপত্তা (Zero Data Loss Architecture)

ভালো দিক হলো, আপনার বর্তমান কোডবেস ও ডাটাবেসে পাইকারির মূল ভিত্তি আগে থেকেই উপস্থিত রয়েছে:

1. **Google Sheets ও ব্যাকএন্ড স্কিমা ([Code.gs](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs)):**
   * `Products` শিটে `WholesalePrice` কলাম আগে থেকেই রয়েছে ([Code.gs#L1279-L1325](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs#L1279-L1325))।
   * `Customers` শিটে `CustomerType`, `CreditLimit`, `TotalPurchases`, `TotalPaid`, `CurrentDue`, `LastPaymentDate` কলাম সংরক্ষিত আছে ([Code.gs#L531-L541](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs#L531-L541))।
   * বিক্রয়ের সময় `payload.customerType` (`'Wholesale'`) এবং বকেয়া ও পেমেন্ট (`dueAmount`, `paidAmount`) স্বয়ংক্রিয়ভাবে `Customers` ও `CustomerLedger`-এ সংযুক্ত হয় ([Code.gs#L2325-L2345](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs#L2325-L2345))।
2. **ফ্রন্টএন্ড সার্ভিস ও UI ফাউন্ডেশন:**
   * [storage.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js#L663-L769)-এ প্রতিটি পণ্য ও ভ্যারিয়েন্টের `WholesalePrice` ও `wholesalePrice` নর্মালাইজ করা থাকে।
   * [AddProductModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/AddProductModal.jsx#L914-L931)-এ পাইকারি দর, মুনাফা ও মার্জিন (%) হিসাব হয় এবং [ProductCatalog.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductCatalog.jsx#L835-L842)-এ এডমিন মোডে `WS:` ব্যাজ প্রদর্শিত হয়।
   * [CustomersModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CustomersModal.jsx#L73-L88) ও [CheckoutPage.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CheckoutPage.jsx#L714-L718)-এ `CustomerType === 'Wholesale'` সমর্থিত।
3. **শূন্য স্কিমা পরিবর্তন নীতি ও ক্লাউড সিঙ্ক শনাক্তকরণ (Zero Regression Rule):**
   * কোনো `STORAGE_KEYS` নাম, Google Sheet হেডার বা পুরনো আর্থিক গণনা (ক্রেডিট লিমিট, ফ্লোর প্রাইস, থান-গজ-গিরা, ভ্যারিয়েন্ট স্টক) পরিবর্তন করা হবে না।
   * আগে থেকেই যে ক্রেতারা `Wholesale` হিসেবে সেভ করা আছেন এবং তাঁদের পূর্বের সব ক্রয়/বাকি নতুন পাইকারি হাবে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।
   * **গুরুত্বপূর্ণ সীমাবদ্ধতা ও সমাধান (`Sales` শিট সিঙ্ক):** [Code.gs#L1776-L1780](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs#L1776-L1780)-এ `Sales` শিটে `CustomerType` কলাম নেই এবং [storage.js#L1469](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/services/storage.js#L1469)-এর `normalizeSale()` ডিফল্টভাবে `'Regular'` ধরে নেয়। তাই ক্লাউড সিঙ্ক/রিলোডের পরও পাইকারি চালান অক্ষত রাখতে **ডাবল-চেক নিয়ম** ব্যবহার করা হবে: ① পাইকারি বিক্রয়ের `Notes`-এ `[Wholesale]` মার্কার সেভ রাখা, এবং ② `WholesaleHubModal` / `AnalyticsDashboard`-এ `Customers` (`CustomerType === 'Wholesale'`) ফোন/নাম ম্যাচিং **অথবা** `notes.includes('[Wholesale]')` দিয়ে শনাক্ত করা।
   * **দোকান বনাম গোডাউন স্টক নীতি:** [App.jsx#L1815](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L1815) ও [Code.gs#L2138-L2195](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs#L2138-L2195) কেবল `StockQuantity` (দোকান স্টক) কাটে—`GodownStock` সরাসরি কাটে না। তাই `Code.gs` সুরক্ষিত রাখতে বিক্রয় `StockQuantity` থেকেই কাটবে এবং দোকানে ঘাটতি থেকে গোডাউনে মাল থাকলে ১-ক্লিকে **"গোডাউন থেকে আনুন (StockTransfer)"** শর্টকাট দেওয়া হবে (গোডাউন-ডাইরেক্ট স্টক কাটা ভবিষ্যতের ব্যাকএন্ড এক্সটেনশন হিসেবে আলাদা থাকবে)।

---

## ৩. ধাপে ধাপে ডেভেলপমেন্ট রোডম্যাপ

### ধাপ ১: POS ও কার্টে "খুচরা ↔ পাইকারি" প্রাইসিং ইঞ্জিন
**লক্ষ্য:** POS ও কার্টে ১-ক্লিকে পাইকারি রেট প্রয়োগ করা এবং দামাদামির ক্ষেত্রে ফ্লোর-প্রাইস সুরক্ষা বজায় রাখা।

* **সংশ্লিষ্ট ফাইল:** [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx), [PosCartPanel.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/PosCartPanel.jsx), [CartPage.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CartPage.jsx), [CartDrawer.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CartDrawer.jsx), [FabricCutModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/FabricCutModal.jsx), [ProductVariantSelectModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductVariantSelectModal.jsx), [CheckoutPage.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CheckoutPage.jsx)
* **করণীয়:**
  1. `App.jsx`-এ স্টেট যোগ: `const [posPriceMode, setPosPriceMode] = useState('retail')` (`'retail' | 'wholesale'`)।
  2. `handleAddToCart()` ([App.jsx#L1794-L1875](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L1794-L1875))-এ:
     * প্রতিটি কার্ট আইটেমে `retailPrice` (`SellingPrice`) ও `wholesalePrice` (ভ্যারিয়েন্ট হলে প্রথমে `variant.WholesalePrice`, নাহলে `product.WholesalePrice`) সংরক্ষণ করা।
     * `posPriceMode === 'wholesale'` হলে এবং `wholesalePrice > 0` হলে অটোমেটিক `sellingPrice` হিসেবে পাইকারি দর বসানো।
     * **রি-অ্যাড সুরক্ষা (`existingIndex !== -1`):** একই পণ্য/ভ্যারিয়েন্ট পুনরায় স্ক্যান বা যোগ করলে active `posPriceMode` অনুযায়ী দাম বজায় রাখা এবং কাস্টম দরদাম (`isBargained: true`) করা থাকলে সেটি ওভাররাইট না করা।
     * **থান / গজ কাপড় (`FabricCutModal` পেলোড সমন্বয়):** [FabricCutModal.jsx#L38-L125](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/FabricCutModal.jsx#L38-L125)-এ বর্তমানে কেবল `SellingPrice` ভিত্তিক `isBargained` চেক আছে। তাই `FabricCutModal`-এ `priceMode` প্রপ পাস করে পাইকারি মোডে ডিফল্ট গজ-প্রতি দর `WholesalePrice` থেকে নেওয়া এবং স্ট্যান্ডার্ড পাইকারি রেট হলে সেটিকে ভুলে `isBargained: true` হিসেবে মার্ক না করা (যাতে পরেও `খুচরা <-> পাইকারি` সুইচ কাজ করে)।
     * **ভ্যারিয়েন্ট পপআপ ([ProductVariantSelectModal.jsx#L156-L235](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductVariantSelectModal.jsx#L156-L235)):** এখানে `priceMode` প্রপ পাস করে পাইকারি মোডে প্রতিটি ভ্যারিয়েন্ট কার্ডে `v.WholesalePrice || product.WholesalePrice` প্রদর্শন করা এবং `productWithVariant`-এ `SellingPrice` (রিটেইল দর) ও `WholesalePrice` (ভ্যারিয়েন্টের পাইকারি দর) দুটোই সঠিকভাবে ফরওয়ার্ড করা।
  3. হেল্পার ফাংশন `handleSwitchPriceMode(mode)` তৈরি করা — যাতে কার্টে আগে থেকেই থাকা আইটেমগুলো `retail <-> wholesale` দরের মধ্যে দ্রুত বদলানো যায় (`isBargained: true` আইটেম অপরিবর্তিত রেখে)।
     * **পাইকারি ফ্লোর-প্রাইস রুল ([App.jsx#L2917](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L2917), [CheckoutPage.jsx#L169](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CheckoutPage.jsx#L169)):** অনেক পণ্যে খুচরা ফ্লোর প্রাইস (`MinSellingPrice`) খুচরা দামাদামির সীমা হিসেবে পাইকারি দরের চেয়ে বেশি হতে পারে। তাই `posPriceMode === 'wholesale'` বা `WholesaleHubModal`-এ কার্যকর ফ্লোর হবে `Math.max(Number(costPrice || 0), Math.min(Number(minSellingPrice || 0), Number(wholesalePrice || minSellingPrice || 0)))` (যাতে পাইকারি দরে বিল করলে ফ্লোর প্রাইস অযথা ব্লক না করে এবং ক্রয়মূল্যের নিচেও না নামে)।
  4. **হোল্ড কার্ট (`HeldCarts`) ইন্টিগ্রেশন ([App.jsx#L1939-L2003](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L1939-L2003)):** হোল্ড করার সময় `priceMode: posPriceMode` সংরক্ষণ করা, যাতে পরে অর্ডার Resume করলে পাইকারি দর-মোড স্বয়ংক্রিয়ভাবে পুনরুদ্ধার হয়।
  5. **স্টাফ পারমিশন ও প্রপস ওয়্যারিং:** `PosCartPanel`, `CartPage`, ও [CartDrawer.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CartDrawer.jsx#L24-L40) (যেখানে নতুন `posPriceMode`, `onSwitchPriceMode`, `isStaff` প্রপ যোগ হবে)-এ কাস্টমার স্টোরফ্রন্ট মোড বাদ দিয়ে সকল স্টাফ (`!isCustomerUser`, অর্থাৎ Owner/Admin/Manager/Salesman) ব্যবহারকারীর জন্য সেগমেন্টেড সুইচ: **`খুচরা` | `পাইকারি`**।
  6. `CheckoutPage`-এ কোনো `Wholesale` পার্টি সিলেক্ট করলে এবং কার্ট তখনো খুচরা মোডে থাকলে একটি অ-বাধাদানকারী ব্যানার দেখানো: *"এই পার্টি পাইকারি তালিকার — ১-ক্লিকে পাইকারি দর প্রয়োগ করুন"*, এবং বিক্রয় সম্পন্ন হলে `orderNotes`-এ `[Wholesale]` ট্যাগ যুক্ত করা (এবং পাইকারি অর্ডারে ডিফল্ট `loyaltyEarned: 0` রাখা)।

---

### ধাপ ২: সাইডবার নেভিগেশন, রাউটিং ও `Cmd+K` ইন্টিগ্রেশন
**লক্ষ্য:** মহাজন অপশনের মতো সাইডবার থেকে ১-ক্লিকে পাইকারি হাব ওপেন করা।

* **সংশ্লিষ্ট ফাইল:** [Sidebar.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/Sidebar.jsx), [App.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx), [CommandPaletteModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CommandPaletteModal.jsx)
* **করণীয়:**
  1. [Sidebar.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/Sidebar.jsx#L378-L413)-এর **`গ্রাহক ও লেজার`** গ্রুপে (`বাকির খাতা ও লেজার`-এর ঠিক উপরে) **`পাইকারি বিক্রয় ও পার্টি খাতা`** আইটেম যোগ করা (`Store` বা `Building2` আইকন, ব্যাজে মোট পাইকারি পাওনা বা পার্টি সংখ্যা)।
  2. `App.jsx`-এ `SuppliersModal`-এর মতোই `lazyWithRetry(() => import('./components/WholesaleHubModal'))` দিয়ে ইম্পোর্ট, এবং **ডুয়াল ওপেন মোড**: `currentView === 'wholesale'` (এম্বেডেড মেইন ভিউ) + `isWholesaleModalOpen` (কুইক মডাল ভিউ) ওয়্যারিং করা।
  3. [CommandPaletteModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CommandPaletteModal.jsx)-এ দ্রুত অ্যাক্সেসের জন্য `"পাইকারি বিক্রয় ও ডিলার হাব (Wholesale)"` এন্ট্রি যোগ করা।

---

### ধাপ ৩: ডেডিকেটেড `WholesaleHubModal.jsx` কম্পোনেন্ট নির্মাণ
**লক্ষ্য:** পাইকারি ব্যবসার সমস্ত তথ্য, পার্টি, বাকি ও চালান এক জায়গায় নিয়ে আসা — এবং **নতুন কোনো আলাদা পেমেন্ট/সিঙ্ক লজিক না লিখে বিদ্যমান `handleCompleteSale` ও `handleRecordCustomerPayment` রিইউজ করা**, যাতে ক্যাশ ড্রয়ার (`CashRegisterModal`), ব্যাংক (`BankManagementModal`), অফলাইন কিউ (`OfflineQueue`), `StockLogs` ও গুগল শিট সিঙ্ক অক্ষুণ্ণ থাকে।

* **নতুন ফাইল:** `frontend/src/components/WholesaleHubModal.jsx` (মোডাল `isOpen` ও `embedded` ফুল-ভিউ উভয় মোড সমর্থিত)।
* **প্রস্তাবিত কম্পোনেন্ট প্রপস ও সেলস পেলোড কন্ট্রাক্ট:**
  * ডেটা প্রপস: `isOpen`, `onClose`, `embedded`, `customers`, `customerLedger`, `salesHistory`, `orders`, `products`, `bankAccounts`, `activeUser`, `currencySymbol`, `storeSettings`
  * কলব্যাক প্রপস: `onSaveCustomer` (`handleAddCustomer`), `onAddCustomerDue` (`handleAddCustomerDue`), `onUpdateCreditLimit` (`handleUpdateCustomerCreditLimit`), `onRecordPayment` (`handleRecordCustomerPayment`), `onCompleteSale` (`handleCompleteSale`), `onUpdateProduct` (`handleUpdateProduct`), `onOpenCustomerLedgerModal`, `onOpenStockTransferModal`, `onOpenInvoice` *(পার্টি ডিলিট অপশন কেবল `CustomersModal`-এ অ্যাডমিন-নিয়ন্ত্রিত রাখা হবে যাতে ভুলবশত লেজার হিস্ট্রি মুছে না যায়)*
    * **পার্টি + `OpeningDue` ও প্রোডাক্ট আপডেট ডেটা সুরক্ষা:**
      1. `handleAddCustomer` ([App.jsx#L4200](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L4200)) ও `Code.gs`-এর `addOrUpdateCustomer` ([Code.gs#L4415-L4473](file:///d:/VS_test%20program/google%20sheet%20inventory/backend/Code.gs#L4415-L4473)) কেবল `Name/Phone/Email/Address/CustomerType` সেভ করে—কিন্তু `CreditLimit` বা `OpeningDue` গুগল শিটে পাঠায় না। তাই **নতুন পার্টি তৈরির সময়ও** `await onSaveCustomer(...)` চালানোর পর সিকোয়েন্সিয়ালি: ① `creditLimit > 0` হলে `await onUpdateCreditLimit(customerId, creditLimit, phone)` ([App.jsx#L3792](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L3792)), এবং ② `openingDue > 0` হলে `await onAddCustomerDue({ ..., amount: openingDue, isOpeningDue: true, shouldDeductStock: false })` ([App.jsx#L3567](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L3567)) চালাতে হবে।
      2. `handleUpdateProduct` ([App.jsx#L6353-L6409](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L6353-L6409)) আংশিক অবজেক্ট নিলে বাকি ফিল্ড `0`/ফাঁকা করে দেয়; তাই ট্যাব ৪ থেকে `onUpdateProduct` কল করলে **অবশ্যই পণ্যের বিদ্যমান সব ফিল্ড** (`productName`, `barcode`, `costPrice`, `sellingPrice`, `stockQuantity`, `godownStock`, `unit`, `variants`, `features`, ইত্যাদি) **অক্ষুণ্ণ রেখে** কেবল `wholesalePrice`/`WholesalePrice` আপডেট করে পাঠাতে হবে।
  * `onCompleteSale(saleOrder)` পেলোড সিগনেচার ([App.jsx#L3122-L3461](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L3122-L3461)): `{ items, subTotal, taxPercent, taxAmount, discountAmount, grandTotal, paymentMethod, bankAccountId, paidAmount, dueAmount, receivedCash, changeDue, shouldPrint, skipClearPosCart: true, customerId, customerName, customerPhone, customerEmail, customerAddress, customerType: 'Wholesale', orderNotes: '[Wholesale] ...', loyaltyEarned: 0, loyaltyRedeemed: 0 }`
    * **লোকাল রেকর্ড ও ব্যাংক অ্যাকাউন্ট ম্যাচিং ([App.jsx#L3219-L3375](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L3219-L3375)):** `App.jsx#L3448` এ `saleOrder.orderNotes` পড়ে Google Sheets-এ পাঠায় এবং পাশাপাশি লোকাল `completedSaleRecord` ও `posOrderRecord`-এও `customerType` ও `notes` (`orderNotes`) কপি করতে হবে যেন অফলাইন/তাৎক্ষণিক ইনভয়েস প্রিন্ট ও `OrdersPage`-এ সাথে সাথেই পাইকারি ব্যাজ দেখা যায়; **`skipClearPosCart: true`** দিয়ে মূল POS কার্ট (`setCart([])`) অক্ষত রাখা হবে; এবং [App.jsx#L3265-L3271](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/App.jsx#L3265-L3271)-এ `saleOrder.bankAccountId` থাকলে প্রথমে `bankAccounts.find(a => a.AccountID === saleOrder.bankAccountId)` দিয়ে নির্দিষ্ট ব্যাংক অ্যাকাউন্টে অটো-ডিপোজিট করতে হবে।
* **৪টি মূল ট্যাব/অংশ:**

| ট্যাব | বিস্তারিত কাজের বিবরণ |
| :--- | :--- |
| **১. পাইকারি ড্যাশবোর্ড ও পার্টি তালিকা (`parties`)** | • ৪টি ফ্ল্যাট KPI কার্ড: ① মোট পাইকারি পার্টি, ② মোট পাইকারি বিক্রি, ③ মোট আদায়, ④ **মোট পাইকারি পাওনা (Due)**।<br>• সার্চ ও ফিল্টার (`সব পার্টি`, `বাকি আছে`, `লিমিট সতর্কতা`)।<br>• প্রতিটি পার্টির কার্ড/টেবিল সারিতে: নাম, মোবাইল, এলাকা, মোট ক্রয়, আদায়, **বর্তমান বাকি**, ক্রেডিট লিমিট বার ও অ্যাকশন: **বাকি আদায়** (`Cash / bKash / bankAccounts`), **লেজার (`CustomerLedgerModal`)**, এবং `ActionMenu (...)`-এ **WhatsApp স্টেটমেন্ট** ও **সম্পাদনা** (`onSaveCustomer` + `onUpdateCreditLimit`)।<br>• `+ নতুন পাইকারি পার্টি` ফর্মে `CustomerType: 'Wholesale'`, `CreditLimit`, এবং ঐচ্ছিক **পূর্বের বকেয়া (`OpeningDue`)** যোগের ব্যবস্থা (`await onSaveCustomer(...)` -> `await onUpdateCreditLimit(...)` -> `await onAddCustomerDue({ ..., isOpeningDue: true, shouldDeductStock: false })`)। |
| **২. দ্রুত পাইকারি অর্ডার / চালান (`create_challan`)** | • এক স্ক্রিনে দ্রুত B2B অর্ডার বিল্ডার: পাইকারি পার্টি সিলেক্ট -> পণ্য/ভ্যারিয়েন্ট খুঁজুন (দোকান ও গোডাউন উভয় স্টক দৃশ্যমান; দোকান স্টক কম থাকলে ১-ক্লিক `StockTransferModal` শর্টকাট) -> অটো `WholesalePrice` (ভ্যারিয়েন্ট ও পণ্যের নিজস্ব পাইকারি দর; এডিটযোগ্য, পাইকারি ফ্লোর-প্রাইস সুরক্ষাসহ) -> লট/পরিমাণ -> ডিসকাউন্ট -> **আংশিক পেমেন্ট ও বাকি (`Paid + Due`)**, পেমেন্ট মেথড (`Cash` / `bKash` / `Bank Account` / `Due`)।<br>• সাবমিট করলে বিদ্যমান `handleCompleteSale()`-এ `customerType: 'Wholesale'`, `orderNotes: '[Wholesale] ...'`, `loyaltyEarned: 0` ও **`skipClearPosCart: true`** সহ চালান সম্পন্ন হয়ে অটো ইনভয়েস ওপেন হবে। |
| **৩. পাইকারি চালান ও ইতিহাস (`invoices`)** | • `salesHistory` ও `orders` থেকে সব পাইকারি লেনদেন আলাদা করে প্রদর্শন (`Customers` `Wholesale` ম্যাচিং + `notes.includes('[Wholesale]')` ডাবল-চেক)।<br>• তারিখ ও পার্টি অনুযায়ী সার্চ এবং ১-ক্লিকে [InvoiceModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/InvoiceModal.jsx)-এ চালান প্রিন্ট/WhatsApp পাঠানো। |
| **৪. পাইকারি প্রাইস লিস্ট ও মার্জিন (`price_sheet`)** | • কোন কোন পণ্যে `WholesalePrice` সেট করা আছে আর কোনগুলোতে এখনো নেই তা এক নজরে দেখা + **১-ক্লিকে `WholesalePrice` ইনলাইন/দ্রুত আপডেট** (`onUpdateProduct`-এ সম্পূর্ণ প্রোডাক্ট ফিল্ড প্রিজার্ভ করে)।<br>• **রোল প্রাইভেসি গার্ড ([permissionUtils.js](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/utils/permissionUtils.js#L26-L70)):** ক্রয়মূল্য (`CostPrice`) ও পাইকারি মুনাফা (%) কেবল `canViewCostPrice(activeUser)` / `canViewProfit(activeUser)` সত্য হলেই (`Admin` / `Owner`) দৃশ্যমান হবে; সাধারণ স্টাফের জন্য `formatMaskedCostPrice()`-এ লক থাকবে। |

---

### ধাপ ৪: ইনভয়েস, অর্ডার, লেজার, এডিট ড্রয়ার ও লাভ-ক্ষতি (P&L) ইন্টিগ্রেশন
**লক্ষ্য:** প্রিন্ট করা চালান, অর্ডার তালিকা, বাকি খাতা ও প্রোডাক্ট ড্রয়ারে পাইকারি সাপোর্ট একরূপ করা।

* **সংশ্লিষ্ট ফাইল:** [InvoiceModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/InvoiceModal.jsx), [OrdersPage.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/OrdersPage.jsx), [ProductDrawer.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductDrawer.jsx), [CustomerLedgerModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CustomerLedgerModal.jsx), [AnalyticsDashboard.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/AnalyticsDashboard.jsx), [SalesReturnModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/SalesReturnModal.jsx)
* **করণীয়:**
  1. [InvoiceModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/InvoiceModal.jsx#L8-L14)-এ `customers` (অথবা `completedSaleRecord`-এ `partyCurrentDue` স্ন্যাপশট) পাস করে `customerType === 'Wholesale'` বা `[Wholesale]` হলে A4/থার্মাল হেডারে পরিষ্কার ব্যাজ: **`পাইকারি চালান / WHOLESALE`** এবং পার্টির বর্তমান বকেয়া/পরিশোধ সামারি দেখানো (প্রিন্ট CSS অক্ষুণ্ণ রেখে)।
  2. [OrdersPage.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/OrdersPage.jsx)-এ `Wholesale` বনাম `Retail` ফিল্টার অপশন ও অর্ডার রো-তে পাইকারি ব্যাজ যুক্ত করা।
  3. [ProductDrawer.jsx#L824](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductDrawer.jsx#L824)-এর ভ্যারিয়েন্ট এডিট টেবিলে প্রতিটি ভ্যারিয়েন্টের নিজস্ব **`WholesalePrice` ইনপুট ফিল্ড** যুক্ত করা (`AddProductModal`-এর সমকক্ষ)।
  4. [CustomerLedgerModal.jsx#L220-L222](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CustomerLedgerModal.jsx#L220-L222)-এ "নতুন বাকি এন্ট্রি"-তে নির্বাচিত গ্রাহক `CustomerType === 'Wholesale'` হলে পণ্যের/ভ্যারিয়েন্টের **`WholesalePrice`** অটোমেটিক প্রস্তাব করা (থাকলে, নাহলে `SellingPrice`)।
  5. [AnalyticsDashboard.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/AnalyticsDashboard.jsx)-এ P&L-এর মূল ক্যালকুলেশন অপরিবর্তিত রেখে (`canViewProfit(activeUser)` গার্ডে) অতিরিক্ত একটি কম্প্যাক্ট কার্ড যোগ: **`খুচরা বনাম পাইকারি বিক্রয় বিভাজন`** (মোট টাকা ও বিক্রির শতাংশ — ডাবল-চেক নিয়ম অনুযায়ী)।
  6. [SalesReturnModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/SalesReturnModal.jsx)-এ পাইকারি ইনভয়েস রিটার্ন করলে মূল বিক্রীত পাইকারি দর অনুযায়ী বকেয়া/ক্রেডিট-নোট সমন্বয় যাচাই করা।

---

### ধাপ ৫: UX মানদণ্ড (`UX_DESIGN_SYSTEM_AND_AUDIT_BN.md` `v3.0.0`), ৫টি UI স্টেট ও ফাইনাল ভেরিফিকেশন
* **এজ-কেস সুরক্ষা:**
  * কোনো পণ্যের `WholesalePrice` `০` হলে বা ফাঁকা থাকলে খুচরা মূল্য থেকে ফলব্যাক নেওয়া ও ইউজারকে হালকা সতর্কতা দেওয়া।
  * ক্রেডিট লিমিট ছাড়িয়ে গেলে চেকআউট ও দ্রুত চালানে সতর্কবার্তা প্রদর্শন।
  * কাস্টমার স্টোরফ্রন্ট মোডে (`!isAdmin`) কখনোই পাইকারি দর, ক্রয়মূল্য বা `WholesaleHubModal` অ্যাক্সেস না দেখানো।
* **৫টি পূর্ণ UI স্টেট ও UX মানদণ্ড (`UX_DESIGN_SYSTEM_AND_AUDIT_BN.md` `v3.0.0`):**
  * **৫টি UI স্টেট:** `Default`, `Hover/Focus` (`focus-visible`), `Loading` (`TableSkeletonRows` / `KpiSkeletonStrip`), `Empty` (`<EmptyState />`), এবং `Error` (`getFriendlyErrorMessage()` + `<ErrorState compact />`)।
  * শূন্য গ্রেডিয়েন্ট, শূন্য `shadow-lg/xl/2xl`, শূন্য নেটিভ `alert()`/`confirm()`/`prompt()`, শূন্য UI ইমোজি।
  * `<FieldError />` + `aria-invalid`, `<ActionMenu />`, `useUnsavedChangesGuard`, `min-h-[44px]` মোবাইল টাচ টার্গেট ও `md:hidden` মোবাইল স্ট্যাকড কার্ড।
* **চূড়ান্ত যাচাই:**
  * `cd frontend; npm.cmd run build` (`vite build` exit code `0`)।
  * মিসিং ইম্পোর্ট ও TDZ স্ক্যান (`0` ইস্যু)।
  * রিটেইল POS, মহাজন (`SuppliersModal`), স্টক ট্রান্সফার ও গ্রাহক লেজারের পুরনো ডেটার কোনো পরিবর্তন হয়নি তা নিশ্চিত করা।

---

## ৪. বাস্তবায়ন চেকলিস্ট ও ভেরিফিকেশন লগ

1. [x] ধাপ ১ সম্পন্ন: `storage.js` (`normalizeOrder`)-এ `CustomerType` নরমালাইজেশন এবং `App.jsx` + `PosCartPanel` / `CartPage` / `CartDrawer` / `FabricCutModal` / `ProductVariantSelectModal` / `CheckoutPage`-এ `retail <-> wholesale` প্রাইসিং, ফ্লোর-প্রাইস সুরক্ষা, রি-অ্যাড, হোল্ড কার্ট ও `skipClearPosCart` সাপোর্ট যুক্ত করা হয়েছে।
2. [x] ধাপ ২ + ৩ সম্পন্ন: `Sidebar.jsx` (`পাইকারি বিক্রয় ও পার্টি খাতা`), `CommandPaletteModal.jsx` ও `App.jsx`-এ ডুয়াল-মোড রাউটিং এবং `canViewCostPrice` / `canViewProfit` গার্ড ও ৪টি ট্যাব (`parties`, `create_challan`, `invoices`, `price_sheet`) সহ [WholesaleHubModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/WholesaleHubModal.jsx) তৈরি করা হয়েছে।
3. [x] ধাপ ৪ + ৫ সম্পন্ন: [InvoiceModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/InvoiceModal.jsx), [OrdersPage.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/OrdersPage.jsx), [ProductDrawer.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/ProductDrawer.jsx), [CustomerLedgerModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/CustomerLedgerModal.jsx), [AnalyticsDashboard.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/AnalyticsDashboard.jsx) ও [SalesReturnModal.jsx](file:///d:/VS_test%20program/google%20sheet%20inventory/frontend/src/components/SalesReturnModal.jsx) আপডেট এবং `vite build` + স্ট্যাটিক UX/ইম্পোর্ট অডিট পাস করা হয়েছে।

### ৫. যাচাইকৃত ফলাফল (`Verification Log — 2026-12-04`)
* **নিরাপত্তা ও স্কিমা অপরিবর্তিত:** `STORAGE_KEYS`, Google Sheets কলাম স্কিমা ও `backend/Code.gs` কোনো পরিবর্তন ছাড়াই সব প্রাইসিং/পার্টি/চালান হুক সংযুক্ত করা হয়েছে।
* **অডিট ফলাফল:** `MISSING_IMPORTS: []`, `WS_NATIVE_DIALOG: 0`, `WS_HEAVY_SHADOW: 0`, `WS_GRADIENT: 0`, `WS_EMOJI: 0`।
* **প্রোডাকশন বিল্ড:** `cd frontend; npm.cmd run build` সফলভাবে `exit code 0` দিয়ে সম্পন্ন হয়েছে।
