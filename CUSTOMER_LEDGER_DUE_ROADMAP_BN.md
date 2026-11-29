# বাকির খাতা ও কাস্টমার লেজার (`@বাকির খাতা ও লেজার`) — পূর্ণাঙ্গ স্ট্যাটাস ও ডায়নামিক ডেভেলপমেন্ট রোডম্যাপ

> **সংস্করণ:** ২.২ (ভ্যারিয়েন্ট পণ্য-গজ-গিরা বাকি, অ্যাগ্রেগেটেড স্টক/ভ্যারিয়েন্ট সিঙ্ক, আংশিক ক্যাশ-রেজিস্টার সিঙ্ক, CSV আইটেমস ও ক্লাউড স্কিমা — **সম্পূর্ণ বাস্তবায়িত** ✓)  
> **আপডেট তারিখ:** ২৯ নভেম্বর, ২০২৬  
> **প্রজেক্ট:** পাবনা বস্ত্রালয় / Enterprise POS & Inventory System (`React 18 + Vite 6 + Google Apps Script`)  
> **ডাটা সুরক্ষা নীতি:** 🛡️ **১০০% ব্যাকওয়ার্ড কম্প্যাটিবল — বিদ্যমান `pos_customers`, `pos_customer_ledger`, `Customers` শিট এবং `CustomerLedger` শিটের পুরোনো কোনো ডেটা পরিবর্তন বা ক্ষতি করা হয়নি।**  
> **ডিজাইন মানদণ্ড:** [FRONTEND_REDESIGN_ROADMAP_BN.md](file:///d:/VS_test%20program/google%20sheet%20inventory/FRONTEND_REDESIGN_ROADMAP_BN.md) অনুযায়ী **Utilitarian Minimalism** (`#FAFAFA`/`#FFFFFF`/`#0F172A`, ডার্ক মোড কম্প্যাটিবল, `font-mono tabular-nums`, শূন্য গ্রেডিয়েন্ট/ইমোজি)।

---

## ১. মূল ফাইলসমূহ (যেখানে এই মডিউলের কোড রয়েছে)

| স্তর | ফাইল পাথ | প্রধান দায়িত্ব |
|---|---|---|
| **UI কম্পোনেন্ট** | `frontend/src/components/CustomerLedgerModal.jsx` | ড্যাশবোর্ড মেট্রিক্স, ৩টি ট্যাব, পেমেন্ট ফর্ম (অর্ডার/মেমো লিংকসহ), নতুন বাকি/পূর্বের জের (পণ্য ও গজ-গিরাসহ), সমন্বয়/মওকুফ, লিমিট, স্টেটমেন্ট, মানি রিসিট ও CSV এক্সপোর্ট |
| **গজ-গিরা ইউটিলিটি** | `frontend/src/utils/fabricUtils.js` | `isFabricProduct`, `isFabricUnit`, `calculateTotalYards`, ও `formatFabricQuantity` হিসাব ও ফরম্যাটিং |
| **লোকাল স্টোরেজ** | `frontend/src/services/storage.js` | `pos_customers`, `pos_customer_ledger`, `recordCustomerPaymentLocally`, `recordCustomerDueLocally`, `updateCustomerCreditLimitLocally` ও `saveOfflineQueue` |
| **API ক্লায়েন্ট** | `frontend/src/services/api.js` | `postRecordCustomerPayment`, `postAddCustomerDue`, ও `postUpdateCustomerCreditLimit` |
| **অর্কেস্ট্রেশন** | `frontend/src/App.jsx` | সেলস, রিটার্ন (`DeductDue`), অর্ডার, ব্যাংক অটো-ডিপোজিট, অডিট লগ এবং `handleSync`-এ অফলাইন কিউ ফ্লাশ |
| **অর্ডার ইন্টিগ্রেশন** | `frontend/src/components/OrdersPage.jsx` | ম্যানুয়াল অর্ডারে `"বাকির খাতা ও লেজারে যোগ করুন"` অপশন (`SyncToCustomerLedger`) |
| **ব্যাকএন্ড (GAS)** | `backend/Code.gs` | `handleCreateSale` (ডিউ ও লেজার সিঙ্ক), `handleAddCustomerDue`, `handleRecordCustomerPayment`, `handleCreateOrder` ও `handleCreateSalesReturn` |
| **প্রিন্ট স্টাইল** | `frontend/src/index.css` (`@media print`) | `#money-receipt-print` ও `#printable-customer-statement` প্রিন্ট সাপোর্ট |

---

## ২. কী কী কাজ সম্পন্ন হয়েছে (Implemented v1.0 + v2.0 ✓)

### ২.১ ফ্রন্টএন্ড UI (`CustomerLedgerModal.jsx`) ✓
- [x] **প্রবেশপথ:** `Sidebar.jsx` এবং `CustomersModal.jsx` (নির্দিষ্ট কাস্টমার ক্লিক করলে সরাসরি ওই কাস্টমারের নামে ফিল্টারসহ ওপেন হয়)।
- [x] **টপ ৪টি KPI কার্ড:** মোট বকেয়া পাওনা, বাকিদার কাস্টমার, চলতি মাসে আদায়, এবং লিমিট অতিক্রান্ত।
- [x] **ম্যানুয়াল বাকি / পূর্বের জের (`নতুন বাকি / পূর্বের জের`):** বিদ্যমান গ্রাহক বা নতুন গ্রাহকের জন্য `OpeningDue` (পূর্বের খাতার বাকি) অথবা `Sale` (নতুন বাকি) এন্ট্রি ফর্ম।
- [x] **বকেয়া আদায় (`Collect Payment`):** `Cash | bKash | Nagad | Bank` মাধ্যমে আংশিক/পূর্ণ টাকা গ্রহণ, কাস্টমারের বকেয়া মেমো/অর্ডার সিলেক্ট ড্রপডাউন, ও প্রিন্টযোগ্য **মানি রিসিট**।
- [x] **বকেয়া সমন্বয় / মওকুফ (`Adjustment`):** কোনো কাস্টমারের বকেয়া ছাড় বা হিসাব সমন্বয় করার মডাল ফর্ম (কারণ নোটসহ)।
- [x] **খতিয়ান স্টেটমেন্ট, ফিল্টার ও তাগাদা:** `EntryType` ফিল্টার (`সব / বাকি বিক্রয় / পূর্বের জের / পরিশোধ / সমন্বয়`), `Start Date – End Date` রেঞ্জ ফিল্টার, **CSV এক্সপোর্ট**, প্রিন্ট স্টেটমেন্ট, **WhatsApp** ও **SMS তাগাদা** বাটন।

### ২.২ ডাটা সিঙ্ক ও ব্যাকএন্ড (`Code.gs`, `storage.js`, `App.jsx`) ✓
- [x] **Google Sheet-এ POS বাকি বিক্রয় সিঙ্ক (`Code.gs -> handleCreateSale`):** `Customers` শিটের `TotalPurchases`, `TotalPaid`, `CurrentDue`, `LastPaymentDate` আপডেট এবং `dueAmount > 0` হলে `CustomerLedger` শিটে `'Sale'` (Debit) রো যোগ করা হয়েছে।
- [x] **লোকাল বাকি বিক্রয়ে `Balance` ফিক্স (`App.jsx`):** POS বাকি বিক্রয়ে কাস্টমারের সঠিক `CurrentDue` মান `Balance` হিসেবে সংরক্ষিত হচ্ছে।
- [x] **পণ্য রিটার্নে `DeductDue` ফিক্স (`App.jsx` & `Code.gs`):** `PascalCase` কী ফিক্স করা হয়েছে এবং Google Sheets-এর `CustomerLedger`-এও `'Adjustment'` রো যোগ হচ্ছে।
- [x] **ক্রেডিট লিমিট বাগ ও ফোন ম্যাচিং ফিক্স (`storage.js` & `App.jsx`):** `updateCustomerCreditLimitLocally` এখন `CustomerID` বা `Phone` দিয়ে ম্যাচ করে এবং সম্পূর্ণ `customers` অ্যারে + `{ success: true }` রিটার্ন করে।
- [x] **অফলাইন পেমেন্ট ও বাকি কিউ (`App.jsx` & `storage.js`):** নেট না থাকলে বকেয়া আদায়, নতুন বাকি এবং ক্রেডিট লিমিট `pos_offline_queue`-তে সেভ হয় এবং `handleSync` চলাকালীন ক্লাউড ফেচের আগেই পুশ হয়।
- [x] **অর্ডার থেকে বাকি সিঙ্ক (`OrdersPage.jsx` & `App.jsx` & `Code.gs`):** অর্ডার তৈরির সময় `"বাকির খাতা ও লেজারে যোগ করুন"` চেকবক্স সক্রিয় থাকলে বকেয়া কাস্টমারের লেজারে যুক্ত হয়; আবার অর্ডার সিলেক্ট করে টাকা আদায় করলে লোকাল `orders`/`salesHistory` ও `Orders` শিটের `DueAmount`/`PaymentStatus` সমন্বয় হয়।
- [x] **ব্যাংক/MFS অটো-ডিপোজিট ও অডিট লগ (`App.jsx`):** `bKash/Nagad/Bank`-এ বকেয়া আদায় করলে `BankManagement`-এ অটো-ডিপোজিট এবং প্রতিটি লেনদেন/লিমিট পরিবর্তনে `AuditLogs` এন্ট্রি হয়।
- [x] **প্রিন্ট সাপোর্ট (`index.css`):** `#money-receipt-print` ও `#printable-customer-statement` `@media print`-এ যুক্ত করা হয়েছে।

---

## ৩. মডিউল রিলেশন ম্যাট্রিক্স (আপডেটেড অবস্থা)

| সম্পর্কিত মডিউল | বর্তমান স্ট্যাটাস | বাস্তব অবস্থা |
|---|---|---|
| **Checkout & POS (`CheckoutPage.jsx` + `Code.gs`)** | ✅ **পূর্ণ যুক্ত** | বাকি বিক্রয়ে `CurrentDue`, `Balance` ও `CustomerLedger` লোকাল ও Google Sheet উভয় জায়গায় সিঙ্ক হয়। |
| **Customers (`CustomersModal.jsx`)** | ✅ **পূর্ণ যুক্ত** | `CurrentDue` ব্যাজ + নির্দিষ্ট কাস্টমারে ক্লিক করলে ওই কাস্টমার ফিল্টার হয়ে লেজার খোলে। |
| **Cash Register EOD (`CashRegisterModal.jsx`)** | ✅ **পূর্ণ যুক্ত** | `Cash` মাধ্যমে আদায়কৃত বকেয়া দৈনিক ক্যাশ ইন হিসাবে গণনা হয়। |
| **Bank / MFS (`BankManagementModal.jsx`)** | ✅ **পূর্ণ যুক্ত** | `bKash / Nagad / Bank` মাধ্যমে বকেয়া আদায় হলে অটো `DEPOSIT` লেনদেন তৈরি হয়। |
| **Sales Return (`SalesReturnModal` / `DeductDue`)** | ✅ **পূর্ণ যুক্ত** | লোকাল ও Google Sheet উভয় জায়গায় `CurrentDue` কমে এবং `Adjustment` এন্ট্রি হয়। |
| **Orders (`OrdersPage.jsx` + `Code.gs`)** | ✅ **পূর্ণ যুক্ত** | `SyncToCustomerLedger` চেকবক্সে বকেয়া যুক্ত হয় ও পেমেন্টে নির্দিষ্ট `OrderID`/`InvoiceNo` পরিশোধ সমন্বয় হয়। |
| **Analytics & P&L (`AnalyticsDashboard.jsx`)** | ✅ **পূর্ণ যুক্ত** | মোট পাওনা, সময়ের আদায় ও `Unrealized Due Profit` হিসাব করে। |
| **Audit Logs & Offline Queue** | ✅ **পূর্ণ যুক্ত** | সব পেমেন্ট/বাকি/লিমিট পরিবর্তনের অডিট লগ ও অফলাইন অটো-সিঙ্ক চালু আছে। |
| **POS Quick Side-Cart / Tailoring** | ➖ **ইচ্ছাকৃত আলাদা** | `PosCartPanel` সরাসরি `CheckoutPage`-এ পাঠায়; টেইলারিং বকেয়া `TailoringModal`-এ আলাদা থাকে। |

---

## ৪. যাচাইকরণ নোট (২৯ নভেম্বর ২০২৬)
- **ডিজাইন কনস্ট্রেইন্ট স্ক্যান:** ০ ভায়োলেশন ✓
- **সর্বশেষ প্রোডাকশন বিল্ড (`v2.2` `vite build`):** ✓ `built in 7.48s`, ২,১৩৬ মডিউল, ০ এরর।
- **গুরুত্বপূর্ণ ডিপ্লয় নোট:** যেহেতু `backend/Code.gs` আপডেট করা হয়েছে, ক্লাউডে Google Sheets সিঙ্ক (`handleCreateSale` ডিউ ও `addCustomerDue` `ItemsJSON`/স্টক/সেলস) কার্যকর করতে Google Apps Script এডিটরে নতুন `Code.gs` পেস্ট করে **Deploy → Manage Deployments → New Version** পাবলিশ করতে হবে।

---

## ৫. আপগ্রেড v2.1: ইনভেন্টরি পণ্য, গজ-গিরা, স্টক সমন্বয় ও আংশিক জমা সহ বাকি এন্ট্রি (`Implemented ✓`)

> **উদ্দেশ্য:** `@বাকির খাতা ও লেজার`-এর `"নতুন বাকি / পূর্বের জের"` ফর্মের মধ্যে (`বিদ্যমান গ্রাহক` এবং `+ নতুন গ্রাহক` উভয়ের জন্য) সরাসরি ইনভেন্টরির পণ্য সিলেক্ট করা, গজ কাপড় হলে **গজ ও গিরা** এবং দাম নির্ধারণ, **আংশিক নগদ জমা** বাদ দিয়ে নিট বাকি হিসাব, এবং প্রয়োজনে ইনভেন্টরি থেকে স্টক কমানোর পূর্ণাঙ্গ সাপোর্ট যুক্ত করা।

### ৫.১ চূড়ান্তকৃত ডিজাইন ও ব্যবসায়িক নিয়ম (Implemented Spec ✓)
1. **বাকির এন্ট্রি মোড সুইচার (ফর্মের ভেতরে):**
   - **মোড ১ — শুধু টাকা (`Direct Amount`):** দ্রুত পুরোনো জের/টাকার অঙ্ক লেখার জন্য (বিদ্যমান সাধারণ ফর্ম)।
   - **মোড ২ — ইনভেন্টরি পণ্য অনুযায়ী (`Itemized Products`):** ইনভেন্টরির (`products`) সার্চেবল তালিকা থেকে এক বা একাধিক পণ্য যুক্ত করা যাচ্ছে।
2. **গজ-গিরা ও সাধারণ পণ্যের স্মার্ট ইনপুট (`utils/fabricUtils.js` ব্যবহার করে):**
   - `isFabricProduct(prod)` বা `isFabricUnit(prod.Unit)` সত্য হলে পরিমাণের ঘরে **২টি ইনপুট** দেখায়: **[ গজ ]** ও **[ গিরা (০–১৫) ]** এবং `calculateTotalYards(goj, gira)` দিয়ে দশমিক গজ (`totalYards`) ও দাম ক্যালকুলেট হয়।
   - সাধারণ পণ্যে (`Pcs`, `Set`, `Box` ইত্যাদি) **সংখ্যা (Qty)** দেখায়।
   - প্রতিটি পণ্যে **একক বিক্রয়মূল্য (Unit Price)** ডিফল্টভাবে `SellingPrice` বসে এবং দরদাম অনুযায়ী **এডিটেবল** থাকে (প্রতি আইটেমে লাইন-সাবটোটাল = `পরিমাণ × দর` দেখায়)।
   - `+ আরও পণ্য যোগ করুন` দিয়ে একই এন্ট্রিতে গজ কাপড় ও সাধারণ পণ্য একসাথে যোগ করা যায়।
3. **আংশিক নগদ জমা ও নিট বাকি (`Partial Cash Payment`):**
   - মোট আইটেম বিলের নিচে ঐচ্ছিক **"নগদ জমা / পরিশোধ (৳)"** ইনপুট ফিল্ড যুক্ত হয়েছে (`Cash | bKash | Nagad | Bank` মাধ্যম ও `TrxID`-সহ)।
   - **ফর্মুলা:** `নিট বাকি (Net Due) = মোট পণ্যের বিল − নগদ জমা`।
   - নগদ জমা `> 0` হলে কাস্টমারের `TotalPaid` ও `LastPaymentDate` আপডেট হয়, `Net Due` `CurrentDue`-তে যোগ হয় এবং ডিজিটাল মাধ্যম হলে অটো ব্যাংক/MFS ডিপোজিট হয়।
4. **ইনভেন্টরি স্টক কমানো চেকবক্স (`Deduct Inventory Stock`):**
   - ফর্মে স্পষ্ট চেকবক্স রয়েছে: **`ইনভেন্টরি থেকে স্টক কমান ও সেলস রেকর্ড তৈরি করুন`**।
   - **স্মার্ট ডিফল্ট আচরণ:**
     - `বাকির ধরন = নতুন বাকি বিক্রয় (Sale)` সিলেক্ট করলে চেকবক্সটি ডিফল্টভাবে **চালু (Checked)** হয়।
     - `বাকির ধরন = পূর্বের খাতার জের (OpeningDue)` সিলেক্ট করলে চেকবক্সটি ডিফল্টভাবে **বন্ধ (Unchecked)** থাকে (ম্যানুয়ালি পরিবর্তনযোগ্য)।
   - টিক দেওয়া থাকলে:
     - লোকাল `products` ও Google Sheet `Products`-এর `StockQuantity` কমে এবং `StockLogs`/`StockMovements`-এ এন্ট্রি হয়।
     - পর্যাপ্ত স্টক চেক থাকে এবং `Sales` ও `CustomerLedger` উভয় জায়গায় একই ইনভয়েস রেফারেন্সে হিসাব সিঙ্ক হয়।

### ৫.২ বাস্তবায়ন চেকলিস্ট (ফাইলভিত্তিক সম্পন্ন তালিকা ✓)
- [x] **`frontend/src/App.jsx`:**
  - `CustomerLedgerModal` (embedded ও popup উভয় রেন্ডারে) `products={products}` প্রপস পাস করা হয়েছে।
  - `handleAddCustomerDue`-এ `items`, `paidAmount`, `paymentMethod`, `trxId`, `deductStock`, `totalBill` সমর্থন যুক্ত করা হয়েছে; `deductStock === true` হলে লোকাল স্টক যাচাই ও কর্তন, `recordStockMovementLocally`, `saveSaleLocally`, ডিজিটাল জমার জন্য অটো ব্যাংক/MFS ডিপোজিট এবং `postAddCustomerDue` ও অফলাইন কিউ সিঙ্ক যুক্ত হয়েছে।
- [x] **`frontend/src/components/CustomerLedgerModal.jsx`:**
  - `"নতুন বাকি / পূর্বের জের"` মডালে **`[ শুধু টাকা ]` vs `[ ইনভেন্টরি পণ্য ]`** টগল যুক্ত হয়েছে।
  - সার্চেবল প্রোডাক্ট পিকার + মাল্টি-আইটেম রো, `fabricUtils.js` দিয়ে **গজ + গিরা (০–১৫)** ও **এডিটেবল দর** ক্যালকুলেটর, **নগদ জমা** ইনপুট, এবং **ইনভেন্টরি থেকে স্টক কমান** স্মার্ট চেকবক্স যুক্ত হয়েছে।
  - `লেনদেন হিস্ট্রি` ও `খতিয়ান স্টেটমেন্ট`-এ প্রতিটি পণ্যের নাম, `গজ-গিরা` (`formatFabricQuantity`) ও দর বিস্তারিত চিপে প্রদর্শন করা হয়েছে।
- [x] **`frontend/src/services/storage.js`:**
  - `recordCustomerLedgerEntryLocally` ও `recordCustomerDueLocally`-তে `ItemsJSON`, `TotalBill`, `PaidAmount` সংরক্ষণ এবং `paidAmount > 0` ও `deductStock` হলে কাস্টমারের `TotalPaid`/`TotalOrders`/`TotalPurchases` আপডেট সাপোর্ট যুক্ত করা হয়েছে (পুরোনো ডেটা শতভাগ অক্ষুণ্ণ রেখে)।
- [x] **`backend/Code.gs`:**
  - `ensureCustomerLedgerSheet`-এ ডানপাশে ঐচ্ছিক `ItemsJSON` কলাম (মিসিং থাকলে অ্যাপেন্ড — পুরোনো ১৫ কলাম ও কোনো রো ক্ষতিগ্রস্ত হবে না) যুক্ত হয়েছে।
  - `handleAddCustomerDue`-এ `items`, `deductStock`, `paidAmount`, `paymentMethod`, `trxId`, `totalBill` হ্যান্ডেল করে প্রয়োজন হলে `Products` স্টক যাচাই ও কর্তন, `StockLogs`, `Sales` ও `CustomerLedger` (`ItemsJSON`-সহ ডাইনামিক কলাম ম্যাপে) আপডেট করা হয়েছে।
- [x] **QA ও বিল্ড যাচাই (`v2.1`):**
  - `vite build`: ✓ `built in 7.62s`, ২,১৩৬ মডিউল, ০ এরর।
  - ডিজাইন কনস্ট্রেইন্ট স্ক্যান (`CustomerLedgerModal.jsx`): ০ ভায়োলেশন ✓ (`shadow-`, `bg-gradient`, `rounded-xl/2xl/3xl` শূন্য)।
  - **ডিপ্লয় নোট:** `backend/Code.gs` আপডেট হওয়ায় Google Apps Script এডিটরে নতুন `Code.gs` পেস্ট করে **Deploy → Manage Deployments → New Version** পাবলিশ করলে ক্লাউডে `ItemsJSON` ও স্টক-সেলস সিঙ্ক কার্যকর হবে।

---

## ৬. অডিটকৃত ইস্যু সমাধান ও আপগ্রেড (v2.2: `Implemented ✓`)

> **বাস্তবায়ন তারিখ:** ২৯ নভেম্বর, ২০২৬  
> **উদ্দেশ্য:** অডিটে চিহ্নিত গ্যাপসমূহ এবং **ভ্যারিয়েন্ট পণ্য (রং/সাইজ/ডিজাইন) নির্বাচন, প্রদর্শন ও ভ্যারিয়েন্ট স্টক সিঙ্ক** সম্পূর্ণভাবে সমাধান করা।

### ৬.১ সমাধানকৃত ইস্যু ও গ্যাপ তালিকা (Resolved ✓)

1. **✅ ভ্যারিয়েন্ট পণ্য সিলেক্ট, প্রদর্শন ও স্টক সিঙ্ক (`CustomerLedgerModal.jsx`, `App.jsx`, `storage.js`, `Code.gs`):**
   - `ইনভেন্টরি পণ্য` মোডে ভ্যারিয়েন্টযুক্ত (`Variants` / `VariantsJSON`) পণ্য সিলেক্ট করলে অটো প্রথম অ্যাক্টিভ ইন-স্টক ভ্যারিয়েন্ট সিলেক্ট হয় এবং রো-এর ভেতরেই **ভ্যারিয়েন্ট ড্রপডাউন** (রং/সাইজ, নিজস্ব `SellingPrice` ও গজ-গিরা/পিস `StockQuantity`-সহ) দেখায়।
   - `ItemsJSON`, `লেনদেন হিস্ট্রি`, `খতিয়ান স্টেটমেন্ট`, `CSV এক্সপোর্ট`, `StockMovements` ও `Sales` সামারিতে পণ্যের সাথে `(ভ্যারিয়েন্ট নাম)` সংরক্ষিত ও প্রদর্শিত হয়।
   - `ইনভেন্টরি থেকে স্টক কমান` চালু থাকলে লোকাল `products.Variants`/`VariantsJSON` এবং Google Sheet `Products.VariantsJSON`-এ ওই নির্দিষ্ট ভ্যারিয়েন্টের স্টক কমে।

2. **✅ আংশিক `Cash` জমা ↔ `CashRegisterModal` ও `AnalyticsDashboard` সিঙ্ক:**
   - `App.jsx`-এ `completedSaleRecord`-এ `splitPayments: { [duePayMethod]: paidAmt }` যুক্ত হয়েছে, যাতে `deductStock = true` অবস্থায় আংশিক Cash সরাসরি `cashSales`-এ যুক্ত হয়।
   - `CashRegisterModal.jsx`-এ `deductStock = false` অবস্থায় `'Due + Cash'` এন্ট্রির `PaidAmount` ডাবল-কাউন্ট এড়িয়ে `cashIn` (`কাস্টমার বকেয়া আদায়`) ও `expectedCash`-এ যোগ করা হয়েছে।
   - `AnalyticsDashboard.jsx`-এ `dateFilteredLedgerPayments`-এ নন-সেল আংশিক নগদ জমা যুক্ত হয়েছে।

3. **✅ একই পণ্য/ভ্যারিয়েন্ট একাধিক রো-তে থাকলে অ্যাগ্রেগেটেড স্টক ভ্যালিডেশন ও কর্তন:**
   - `CustomerLedgerModal.jsx`, `App.jsx` ও `Code.gs`-এ একই `ProductID` বা `VariantID`-এর মোট চাহিদা যোগ (`sum`) করে স্টক যাচাই এবং কিউমুলেটিভভাবে ধাপে ধাপে স্টক কর্তন কার্যকর করা হয়েছে।

4. **✅ ক্লাউড সিঙ্কে `TotalBill` ও `PaidAmount` সংরক্ষণ (`Code.gs`):**
   - `ensureCustomerLedgerSheet`-এ ডানপাশে ঐচ্ছিক `TotalBill` ও `PaidAmount` কলাম যুক্ত করা হয়েছে (পুরোনো ডেটা ও কলাম অক্ষুণ্ণ রেখে)। (`Sales` শিটের বিদ্যমান ১৬-কলাম স্কিমা অপরিবর্তিত রাখা হয়েছে)।

5. **✅ `AnalyticsDashboard`-এর `liquidAssets.cashInHand` সামারি কার্ড (`AnalyticsDashboard.jsx`):**
   - `"হাতে নগদ"` (`cashInHand`) হিসাব এখন `OpeningBalance + CashSales + sessionDueCashIn (কাস্টমার বকেয়া ক্যাশ আদায়) − sessionCashExpenses (নগদ খরচ)` অনুযায়ী সমন্বিত।

6. **✅ প্রোডাক্ট সার্চ পিকার ক্লোজ ও CSV এক্সপোর্টে `Items` কলাম (`CustomerLedgerModal.jsx`):**
   - বাইরে ক্লিক (`mousedown` outside) বা `Escape` বা `X` চাপলে সার্চ ড্রপডাউন বন্ধ হয়।
   - `handleExportLedgerCSV`-তে `Items` কলাম যুক্ত করা হয়েছে (পণ্যের নাম, ভ্যারিয়েন্ট, পরিমাণ ও একক দরসহ)।

### ৬.২ v2.2 বাস্তবায়ন চেকলিস্ট (সম্পন্ন তালিকা ✓)

- [x] **`CustomerLedgerModal.jsx`:** `parseProductVariants` ও `formatVariantDisplay` হেল্পার, রো-লেভেল ভ্যারিয়েন্ট ড্রপডাউন, ভ্যারিয়েন্ট দর/স্টক অটো-পপুলেশন, অ্যাগ্রেগেটেড স্টক চেক, `variantId`/`variantName` সেভ, `লেনদেন হিস্ট্রি`/`স্টেটমেন্ট`/`CSV`-তে ভ্যারিয়েন্ট প্রদর্শন, এবং click-outside/`Escape` ড্রপডাউন ক্লোজ।
- [x] **`App.jsx` & `storage.js`:** `sanitizedItems`-এ `variantId`/`variantName`, অ্যাগ্রেগেটেড পণ্য ও ভ্যারিয়েন্ট স্টক চেক, কিউমুলেটিভ `Variants`/`VariantsJSON` স্টক কর্তন, `StockMovements`-এ ভ্যারিয়েন্ট নাম, এবং `completedSaleRecord`-এ `splitPayments` যুক্ত।
- [x] **`CashRegisterModal.jsx` & `AnalyticsDashboard.jsx`:** `'Due + Cash'` আংশিক নগদ জমা (ডাবল-কাউন্ট ছাড়া) সিঙ্ক এবং `liquidAssets.cashInHand`-এ সেশনের বকেয়া আদায় ও ক্যাশ খরচ সমন্বয়।
- [x] **`backend/Code.gs`:** `ensureCustomerLedgerSheet`-এ `TotalBill` ও `PaidAmount` কলাম, এবং `handleAddCustomerDue`-এ অ্যাগ্রেগেটেড স্টক চেক + কিউমুলেটিভ `Products` & `VariantsJSON` স্টক কর্তন + `StockLogs`/`Sales`/`CustomerLedger` ভ্যারিয়েন্ট সিঙ্ক।
- [x] **QA ও বিল্ড যাচাই (`v2.2`):** `vite build` ✓ `built in 7.48s` (২,১৩৬ মডিউল, ০ এরর), ডিজাইন কনস্ট্রেইন্ট স্ক্যান ✓ (০ ভায়োলেশন)।
