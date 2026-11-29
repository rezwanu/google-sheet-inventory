# বাকির খাতা ও কাস্টমার লেজার (`@বাকির খাতা ও লেজার`) — পূর্ণাঙ্গ স্ট্যাটাস ও ডায়নামিক ডেভেলপমেন্ট রোডম্যাপ

> **সংস্করণ:** ২.০ (ডায়নামিক দুই-মুখী সিঙ্ক, ম্যানুয়াল জের, অর্ডার-লিংকিং, ব্যাংক ইন্টিগ্রেশন ও প্রিন্ট — **সম্পূর্ণ বাস্তবায়িত** ✓)  
> **আপডেট তারিখ:** ২৯ নভেম্বর, ২০২৬  
> **প্রজেক্ট:** পাবনা বস্ত্রালয় / Enterprise POS & Inventory System (`React 18 + Vite 6 + Google Apps Script`)  
> **ডাটা সুরক্ষা নীতি:** 🛡️ **১০০% ব্যাকওয়ার্ড কম্প্যাটিবল — বিদ্যমান `pos_customers`, `pos_customer_ledger`, `Customers` শিট এবং `CustomerLedger` শিটের পুরোনো কোনো ডেটা পরিবর্তন বা ক্ষতি করা হয়নি।**  
> **ডিজাইন মানদণ্ড:** [FRONTEND_REDESIGN_ROADMAP_BN.md](file:///d:/VS_test%20program/google%20sheet%20inventory/FRONTEND_REDESIGN_ROADMAP_BN.md) অনুযায়ী **Utilitarian Minimalism** (`#FAFAFA`/`#FFFFFF`/`#0F172A`, ডার্ক মোড কম্প্যাটিবল, `font-mono tabular-nums`, শূন্য গ্রেডিয়েন্ট/ইমোজি)।

---

## ১. মূল ফাইলসমূহ (যেখানে এই মডিউলের কোড রয়েছে)

| স্তর | ফাইল পাথ | প্রধান দায়িত্ব |
|---|---|---|
| **UI কম্পোনেন্ট** | `frontend/src/components/CustomerLedgerModal.jsx` | ড্যাশবোর্ড মেট্রিক্স, ৩টি ট্যাব, পেমেন্ট ফর্ম (অর্ডার/মেমো লিংকসহ), নতুন বাকি/পূর্বের জের, সমন্বয়/মওকুফ, লিমিট, স্টেটমেন্ট, মানি রিসিট ও CSV এক্সপোর্ট |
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

## ৪. চূড়ান্ত যাচাইকরণ (২৯ নভেম্বর ২০২৬)
- **ডিজাইন কনস্ট্রেইন্ট স্ক্যান:** ০ ভায়োলেশন ✓
- **প্রোডাকশন বিল্ড (`vite build`):** ✓ `built in 8.01s`, ২,১৩৬ মডিউল, ০ এরর।
- **গুরুত্বপূর্ণ ডিপ্লয় নোট:** যেহেতু `backend/Code.gs` আপডেট করা হয়েছে, ক্লাউডে Google Sheets সিঙ্ক (`handleCreateSale` ডিউ ও `addCustomerDue`) কার্যকর করতে Google Apps Script এডিটরে নতুন `Code.gs` পেস্ট করে **Deploy → Manage Deployments → New Version** পাবলিশ করতে হবে।
