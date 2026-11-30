# সিস্টেম অডিট ও ডাইনামিক সিঙ্ক রিপোর্ট (Updated Post-Development)

> **সর্বশেষ আপডেট:** ৩০ নভেম্বর, ২০২৬  
> **স্ট্যাটাস:** Phase 1–4 ডেভেলপমেন্ট সম্পন্ন (`vite build` ও Backend JS Syntax পাস হয়েছে)।  
> **সতর্কীকরণ:** লাইভ প্রোডাকশনে কার্যকর করতে আপডেটকৃত `backend/Code.gs` Google Apps Script এডিটরে পেস্ট/পুশ করে **নতুন Web App ভার্সন ডিপ্লয় (Deploy > New deployment / Manage deployments)** করতে হবে এবং কাজের আগে বর্তমান Google Sheet ও POS JSON ব্যাকআপ রাখা উচিত।

---

## ১. সম্পূর্ণ ডাইনামিক মডিউলসমূহ (Google Sheets + Apps Script + API + Sync)

নিচের সকল মডিউল এখন **Google Sheets (`SHEETS`) + `backend/Code.gs` + `frontend/src/services/api.js` + `frontend/src/App.jsx` (`handleSync`)** এর মাধ্যমে সম্পূর্ণ ডাইনামিক ও ক্লাউড-সিঙ্কড:

| মডিউল | Google Sheet ট্যাব | Backend (`Code.gs`) অ্যাকশন | Frontend সিঙ্ক ও অফলাইন সাপোর্ট |
| :--- | :--- | :--- | :--- |
| **Store Settings** | `Settings` | `getSettings`, `updateSettings` | `App.jsx` (`handleSync`) |
| **Products & Stock** | `Products`, `StockLogs` | `getProducts`, `getStockLogs`, `addProduct`, `updateProduct`, `deleteProduct`, `addStock`, `uploadProductImage` | `App.jsx` (`handleSync`) |
| **Categories, Units, Variants** | `Categories`, `Units`, `Variants` | `getUnits`, `getVariants`, `ensureVariants`, `addCategory`, `addUnit`, `addVariantOption` | `App.jsx` (`handleSync`) |
| **POS Sales** | `Sales` | `getSales`, `getSaleByInvoice`, `createSale` | `App.jsx` (`handleSync`) + ডিজিটাল পেমেন্ট অটো-ব্যাংক সিঙ্ক |
| **Orders & RMA** *(আপডেটেড)* | `Orders` | `getOrders`, `createOrder`, `updateOrderStatus` (RMA সহ), `bulkUpdateOrderStatus`, `deleteOrder` | `App.jsx` (`handleSync` সেফ মার্জ, `handleDeleteOrder`, RMA সিঙ্ক, অফলাইন কিউ `CREATE_ORDER`, `UPDATE_ORDER_STATUS`, `DELETE_ORDER`) |
| **Customers & Due Ledger** | `Customers`, `CustomerLedger` | `getCustomers`, `addCustomer`, `updateCustomer`, `deleteCustomer`, `recordCustomerPayment`, `addCustomerDue`, `updateCustomerCreditLimit`, `updateCustomerLoyalty` | `App.jsx` (`handleSync` + অফলাইন কিউ) |
| **Coupons** | `Coupons` | `getCoupons`, `addCoupon`, `updateCoupon`, `deleteCoupon` | `App.jsx` (`handleSync`) |
| **Users, Setup & Attendance** *(আপডেটেড)* | `Users`, `Attendance` | `getUsers`, `setupInitialAdmin`, `loginUser`, `registerUser`, `addUser`, `updateUser`, `deleteUser`, `uploadUserAvatar`, `getAttendance`, `clockInStaff`, `clockOutStaff`, `bulkClockInStaff`, `adjustAttendance` | `App.jsx` (`handleSync`) + প্রথমবার খালি সিস্টেমে `AuthModal` অ্যাডমিন সেটআপ |
| **Abandoned Carts** | `AbandonedCarts` | `saveAbandonedCart`, `updateAbandonedCartStatus` | `App.jsx` (`handleSync`) |
| **Suppliers & PO** | `Suppliers`, `PurchaseOrders`, `SupplierLedger` | `saveSupplier`, `deleteSupplier`, `createPurchaseOrder`, `updatePOStatus`, `recordSupplierPayment` | `App.jsx` (`handleSync`) |
| **Expenses & Config** *(আপডেটেড)* | `Expenses`, `RecurringBills`, `ExpenseBudgets`, `CustomExpenseCategories` | `saveExpense`, `deleteExpense`, `getRecurringBills`, `saveRecurringBills`, `deleteRecurringBill`, `getExpenseBudgets`, `saveExpenseBudgets`, `getCustomExpenseCategories`, `saveCustomExpenseCategory`, `deleteCustomExpenseCategory` | `App.jsx` (`handleSync` + `SAVE_EXPENSE` অফলাইন কিউ), `ExpensesModal.jsx` কাস্টম ক্যাটাগরি সিঙ্ক |
| **Bank Accounts & Passbook** *(নতুন)* | `BankAccounts`, `BankTransactions` | `getBankAccounts`, `getBankTransactions`, `addBankAccount`, `updateBankAccount`, `saveBankTransaction` | `App.jsx` (`handleSync` সেফ মাইগ্রেশন + `SAVE_BANK_ACCOUNT`, `SAVE_BANK_TX` অফলাইন কিউ) |
| **Tailoring & Masters** *(নতুন)* | `TailoringOrders`, `TailorMasters` | `getTailoringOrders`, `saveTailoringOrder`, `deleteTailoringOrder`, `getTailorMasters`, `saveTailorMaster` | `App.jsx` (`handleSync` সেফ মাইগ্রেশন + `SAVE_TAILORING_ORDER`, `DELETE_TAILORING_ORDER` অফলাইন কিউ) |
| **Fabric Wastage** *(নতুন)* | `FabricWastage` | `getFabricWastage`, `saveFabricWastage`, `deleteFabricWastage` | `App.jsx` (`handleSync` সেফ মাইগ্রেশন + `SAVE_FABRIC_WASTAGE`, `DELETE_FABRIC_WASTAGE` কিউ + `RecordAsExpense` -> `postSaveExpense`) |
| **Monthly P&L Archive** *(আপডেটেড)* | `MonthlyPnL` | `getMonthlyPnL`, `saveMonthlyPnL` | `App.jsx` (`handleSync`) + `AnalyticsDashboard.jsx` |
| **SMS Campaigns & Steadfast** *(আপডেটেড)* | `Campaigns`, `Orders`, `Settings` | `sendSmsNotification`, `sendBulkTargetedSms` (`sendSingleSmsViaGateway`), `getCampaigns`, `saveCampaign`, `steadfastBulkDispatch`, `steadfastCheckStatus` | `App.jsx` + `RFMCampaignModal.jsx` (সার্ভার রেসপন্স ভেরিফাইড) |
| **Cash Register, Returns, Transfers, Audit** | `CashRegister`, `SalesReturns`, `StockTransfers`, `AuditLogs` | `openCashRegister`, `closeCashRegister`, `getSalesReturns`, `createSalesReturn`, `redeemStoreCredit`, `getStockTransfers`, `createStockTransfer`, `updateStockTransferStatus`, `deleteStockTransfer`, `logAuditEvent` | `App.jsx` (`handleSync`) |

---

## ২. ডামি ও হার্ডকোডেড ডাটা ক্লিনআপ স্ট্যাটাস (সমাধানকৃত)

| # | পূর্বের সমস্যা | কী সমাধান করা হয়েছে | সংশ্লিষ্ট ফাইল |
| :--- | :--- | :--- | :--- |
| **১** | **ফেক ব্যাংক ব্যালেন্স (৳৯৫,০০০ / ৳৯০,০০০)** | `BASELINE_BANK_ACCOUNTS = []` করা হয়েছে, `ensureBankAccountsSheet` থেকে ৩টি ডামি রো সরানো হয়েছে, এবং `getLocalBankAccounts()` + `handleSync` এ `isUntouchedDummyBankAccount()` দিয়ে আগের আনটাচড ডামি অ্যাকাউন্ট ফিল্টার করা হয়েছে (আসল ইউজার অ্যাকাউন্ট নিরাপদ রেখে)। | `storage.js`, `Code.gs`, `App.jsx` |
| **২** | **ডামি প্রোডাক্ট, ক্যাটাগরি, ইউজার ও বিল/বাজেট সিড** | `BASELINE_PRODUCTS = []`, `BASELINE_CATEGORIES = []`, `BASELINE_USERS = []`, `DEFAULT_USERS = []`, `DEFAULT_CATEGORIES = []`, `DEFAULT_RECURRING_BILLS = []`, `DEFAULT_EXPENSE_BUDGETS = {}` করা হয়েছে। `Code.gs`, `Config.gs`, `DatabaseSetup.gs`-এর `ensureCategoriesSheet`, `ensureUsersSheet`, `setupDatabase` থেকে সব ডামি/টেস্ট রো সরানো হয়েছে। | `baselineData.js`, `storage.js`, `Code.gs`, `Config.gs`, `DatabaseSetup.gs` |
| **৩** | **কৃত্রিম `GodownStock` তৈরি** | `normalizeProduct()`-এ `Math.max(15, Math.round(stock * 2))` সরিয়ে `0` করা হয়েছে। | `storage.js` |
| **৪** | **মাস্টার/বাইপাস PIN `'1234'`** | `AdminPinModal.jsx` ও `AnalyticsDashboard.jsx` থেকে `'1234'` বাইপাস ও UI টেক্সট সরানো হয়েছে; `UsersModal.jsx` ও `storage.js` (`saveOrUpdateUserLocally`) থেকে ডিফল্ট `'1234'` ইনজেকশন সরানো হয়েছে। | `AdminPinModal.jsx`, `AnalyticsDashboard.jsx`, `UsersModal.jsx`, `storage.js` |
| **৫** | **মক SMS ও অসম্পূর্ণ Bulk SMS** | `Code.gs`-এ `sendSingleSmsViaGateway()` যুক্ত করা হয়েছে, `apiKey` না থাকলে `success: false` রিটার্ন করা হয়েছে; `RFMCampaignModal.jsx`-এ সার্ভার `res.success` চেক করে হিস্ট্রি সেভ হয়; `BulkSmsDispatchModal.jsx`-এ `'Sent (Mock)'` সরিয়ে স্পষ্ট error স্টেট দেওয়া হয়েছে। | `Code.gs`, `RFMCampaignModal.jsx`, `BulkSmsDispatchModal.jsx`, `App.jsx` |
| **৬** | **ফেক ফোন, টেইলার, Grocery ও ইমেজ ফলব্যাক** | `OrdersPage.jsx` (`01712345678`, `01675934919`), `TailoringModal.jsx` (`মাস্টার বশির আহমেদ`), `AddProductModal.jsx` (`Grocery`/`Rice & Grain`, `via.placeholder.com`), `BankManagementModal.jsx` (`0000`, `Main Branch`) এবং সকল কম্পোনেন্ট থেকে `'Pabna Bostraloy'`/`'পাবনা বস্ত্রালয়'`/`'Super Shop POS'`/`'guest@store.local'`/`'USER-ADMIN-01'` ফলব্যাক সরানো হয়েছে। | `App.jsx`, `OrdersPage.jsx`, `TailoringModal.jsx`, `AddProductModal.jsx`, `BankManagementModal.jsx`, `SalesReturnModal.jsx`, `StockTransferModal.jsx`, `whatsappUtils.js`, ইত্যাদি |

---

## ৩. অবশিষ্ট সীমাবদ্ধতা ও প্রোডাকশন নোট (Intentionally Client-Side / Manual)

1. **Google Apps Script রি-ডিপ্লয়মেন্ট আবশ্যক:** নতুন শিট ও অ্যাকশনগুলো (`bankAccounts`, `tailoringOrders`, `fabricWastage`, `deleteOrder`, `setupInitialAdmin`, `sendSingleSmsViaGateway`, ইত্যাদি) লাইভ হতে হলে আপডেটকৃত `backend/Code.gs` Apps Script প্রোজেক্টে পেস্ট করে নতুন Web App ভার্সন হিসেবে ডিপ্লয় করতে হবে।
2. **Modular Backend Files (`Main.gs`, `ProductService.gs`, `SalesService.gs`, `StockService.gs`):** Apps Script-এ যদি মনোলিথিক `Code.gs` ব্যবহার করেন তবে অন্য `.gs` ফাইলগুলো ডিপ্লয়ে রাখবেন না (ডুপ্লিকেট ফাংশন নামের কারণে ওভাররাইট রোধ করতে)।
3. **ইচ্ছাকৃতভাবে লোকাল-ভিত্তিক / কনফিগ আইটেম:**
   - `pos_held_carts` (কাউন্টার টেম্পোরারি হোল্ড কার্ট) এবং `pos_stock_movements` (লোকাল UI খতিয়ান; মূল অডিট ট্রেইল `StockLogs` শিটে থাকে)।
   - `BackupRestoreModal.jsx` (স্থানীয় `.json` ব্যাকআপ ও রিস্টোর; বাল্ক ক্লাউড পুশ যুক্ত করা হয়নি)।
   - `DEFAULT_APPS_SCRIPT_URL`, `frontend/.env`, `secureStorage.js` (`APP_SALT_KEY`), `DEFAULT_VARIANTS` (রঙ/সাইজ অপশন), `GARMENT_PRESETS` (টেইলারিং মেজারমেন্ট টেমপ্লেট) ও `SettingsView.jsx` (L341 থার্মাল রিসিপ্ট প্রিন্ট প্রিভিউ)।

---

## ৪. সম্পন্নকৃত কাজের চেকলিস্ট ও ভেরিফিকেশন

- [x] **Phase 0 & 1:** ডামি ব্যাংক ব্যালেন্স (`BASELINE_BANK_ACCOUNTS`, `ensureBankAccountsSheet`) অপসারণ + `BankAccounts`/`BankTransactions` ফুল সিঙ্ক + কৃত্রিম `GodownStock` অপসারণ + `'1234'` মাস্টার PIN ব্যাকডোর অপসারণ।
- [x] **Phase 2:** `Orders` ও `MonthlyPnL` সিঙ্ক, `deleteOrder` ও RMA সিঙ্ক, `FabricWastage -> Expense` ক্লাউড সিঙ্ক, এবং `sendSingleSmsViaGateway` + `RFMCampaignModal` বাস্তব SMS চেক।
- [x] **Phase 3:** `TailoringOrders`, `TailorMasters`, `FabricWastage`, `Campaigns`, `RecurringBills`, `ExpenseBudgets`, `CustomExpenseCategories` এর Google Sheet স্কিমা, Backend হ্যান্ডলার, `api.js` এবং `App.jsx` সেফ মাইগ্রেশন + অফলাইন কিউ।
- [x] **Phase 4:** `baselineData.js`, `storage.js`, `Code.gs`, `Config.gs`, `DatabaseSetup.gs` ও সকল UI কম্পোনেন্ট থেকে ডামি/হার্ডকোডেড স্ট্রিং অপসারণ + `AuthModal`-এ প্রথমবার খালি সিস্টেমের জন্য `Initial Admin Setup`।
- [x] **Build & Syntax Verification:**
  - `frontend`: `cmd /c "npm run build"` সফল (`vite build`, ২,১৩৬ মডিউল)।
  - `backend`: `backend/Code.gs`, `backend/Config.gs`, `backend/DatabaseSetup.gs` Node.js সিনট্যাক্স চেক পাস।
  - রেসিডুয়াল ডামি স্ট্রিং স্ক্যান পাস (শুধুমাত্র স্ক্রাবার ব্লকলিস্ট ছাড়া কোনো ডামি ডাটা অবশিষ্ট নেই)।
