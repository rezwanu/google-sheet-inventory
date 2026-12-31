import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import Navbar from './components/Navbar';
import ProductCatalog from './components/ProductCatalog';
import OverviewDashboard from './components/OverviewDashboard';
import Sidebar from './components/Sidebar';
import CartDrawer from './components/CartDrawer';
import PosCartPanel from './components/PosCartPanel';
import GlobalUxHost from './components/GlobalUxHost';
import CommandPaletteModal from './components/CommandPaletteModal';
import { ErrorState } from './components/ui';
import useTheme from './hooks/useTheme';
import useGlobalShortcuts from './hooks/useGlobalShortcuts';
import lazyWithRetry from './utils/lazyWithRetry';
import { notifyToast, getFriendlyErrorMessage } from './utils/uxFeedback';

// Code-Split Heavy Views & Enterprise Modals (lazyWithRetry - chunk error resilient)
const InventoryView = lazyWithRetry(() => import('./components/InventoryView'));
const SettingsView = lazyWithRetry(() => import('./components/SettingsView'));
const ProductDrawer = lazyWithRetry(() => import('./components/ProductDrawer'));
const CartPage = lazyWithRetry(() => import('./components/CartPage'));
const CheckoutPage = lazyWithRetry(() => import('./components/CheckoutPage'));
const CustomersModal = lazyWithRetry(() => import('./components/CustomersModal'));
const AddStockModal = lazyWithRetry(() => import('./components/AddStockModal'));
const AddProductModal = lazyWithRetry(() => import('./components/AddProductModal'));
const SettingsModal = lazyWithRetry(() => import('./components/SettingsModal'));
const SalesHistoryModal = lazyWithRetry(() => import('./components/SalesHistoryModal'));
const InvoiceModal = lazyWithRetry(() => import('./components/InvoiceModal'));
const InvoiceLookupModal = lazyWithRetry(() => import('./components/InvoiceLookupModal'));
const AnalyticsDashboard = lazyWithRetry(() => import('./components/AnalyticsDashboard'));
const LowStockModal = lazyWithRetry(() => import('./components/LowStockModal'));
const GodownStockAlertView = lazyWithRetry(() => import('./components/GodownStockAlertView'));
const ProductDetailsModal = lazyWithRetry(() => import('./components/ProductDetailsModal'));
const AuthModal = lazyWithRetry(() => import('./components/AuthModal'));
const CustomerOrdersModal = lazyWithRetry(() => import('./components/CustomerOrdersModal'));
const CouponModal = lazyWithRetry(() => import('./components/CouponModal'));
const UsersModal = lazyWithRetry(() => import('./components/UsersModal'));
const OrdersPage = lazyWithRetry(() => import('./components/OrdersPage'));
const CustomerOrderTrackingModal = lazyWithRetry(() => import('./components/CustomerOrderTrackingModal'));
const CustomerLedgerModal = lazyWithRetry(() => import('./components/CustomerLedgerModal'));
const AbandonedCartModal = lazyWithRetry(() => import('./components/AbandonedCartModal'));
const SuppliersModal = lazyWithRetry(() => import('./components/SuppliersModal'));
const WholesaleHubModal = lazyWithRetry(() => import('./components/WholesaleHubModal'));
const PurchaseOrdersModal = lazyWithRetry(() => import('./components/PurchaseOrdersModal'));
const BarcodePrintModal = lazyWithRetry(() => import('./components/BarcodePrintModal'));
const ExpensesModal = lazyWithRetry(() => import('./components/ExpensesModal'));
const BankManagementModal = lazyWithRetry(() => import('./components/BankManagementModal'));
const CashRegisterModal = lazyWithRetry(() => import('./components/CashRegisterModal'));
const AuditLogsModal = lazyWithRetry(() => import('./components/AuditLogsModal'));
const ExpiryAlertModal = lazyWithRetry(() => import('./components/ExpiryAlertModal'));
const ProductVariantSelectModal = lazyWithRetry(() => import('./components/ProductVariantSelectModal'));
const SalesReturnModal = lazyWithRetry(() => import('./components/SalesReturnModal'));
const StockTransferModal = lazyWithRetry(() => import('./components/StockTransferModal'));
const RFMCampaignModal = lazyWithRetry(() => import('./components/RFMCampaignModal'));
const FabricCutModal = lazyWithRetry(() => import('./components/FabricCutModal'));
const HeldCartsModal = lazyWithRetry(() => import('./components/HeldCartsModal'));
const KeyboardShortcutsModal = lazyWithRetry(() => import('./components/KeyboardShortcutsModal'));
const TailoringModal = lazyWithRetry(() => import('./components/TailoringModal'));
const FabricWastageModal = lazyWithRetry(() => import('./components/FabricWastageModal'));
const BackupRestoreModal = lazyWithRetry(() => import('./components/BackupRestoreModal'));
const AdminPinModal = lazyWithRetry(() => import('./components/AdminPinModal'));
const QuickCalculatorModal = lazyWithRetry(() => import('./components/QuickCalculatorModal'));
const PosQuickExpenseModal = lazyWithRetry(() => import('./components/PosQuickExpenseModal'));
const StaffSelfServiceModal = lazyWithRetry(() => import('./components/StaffSelfServiceModal'));
import {
  isAdminUser,
  isStaffUser,
  canAccessView,
  getFirstAllowedView,
  canDeleteOrders,
  ROLE_DEFAULT_PERMISSIONS,
  PERMISSIONS_INITIALIZED_MARKER,
} from './utils/permissionUtils';
import { isFabricUnit, calculateThanBreakdown, formatFabricQuantity } from './utils/fabricUtils';
import { Clock, CheckCircle2, AlertCircle, X, ChevronRight, RefreshCw, CloudOff } from 'lucide-react';
import {
  playBarcodeBeep,
  playCashChime,
  playHoldSound,
  playWarningBeep,
  playErrorBeep,
  isSoundEnabled,
  setSoundEnabled
} from './utils/soundEffects';

import {
  getLocalSettings,
  saveLocalSettings,
  getLocalProducts,
  saveLocalProducts,
  normalizeProduct,
  getProductDisplayUnit,
  getLocalOrders,
  saveLocalOrders,
  saveOrUpdateOrderLocally,
  updateOrderStatusLocally,
  deleteOrderLocally,
  submitOrderRmaLocally,
  resolveOrderRmaLocally,
  getLocalCategories,
  saveLocalCategories,
  getLocalUnits,
  saveLocalUnits,
  getLocalVariants,
  saveLocalVariants,
  getLocalCart,
  saveLocalCart,
  getLocalHeldCarts,
  saveLocalHeldCarts,
  deleteHeldCartLocally,
  getLocalSalesHistory,
  saveSaleLocally,
  saveLocalSalesHistory,
  updateSaleStatusLocally,
  getLocalCustomers,
  saveLocalCustomers,
  saveOrUpdateCustomerLocally,
  deleteCustomerLocally,
  clearDemoCustomers,
  isDummyCustomer,
  getLocalCustomerLedger,
  saveLocalCustomerLedger,
  recordCustomerLedgerEntryLocally,
  recordCustomerPaymentLocally,
  recordCustomerDueLocally,
  updateCustomerCreditLimitLocally,
  getLocalAbandonedCarts,
  saveLocalAbandonedCarts,
  saveOrUpdateAbandonedCartLocally,
  updateAbandonedCartStatusLocally,
  deleteAbandonedCartLocally,
  getLocalCoupons,
  saveLocalCoupons,
  saveOrUpdateCouponLocally,
  deleteCouponLocally,
  getActiveUser,
  saveActiveUser,
  normalizeUserRecord,
  findMatchingUser,
  getLocalUsers,
  saveLocalUsers,
  saveOrUpdateUserLocally,
  syncAttendanceWithRemote,
  getLocalStaffAttendance,
  clockInStaffLocally,
  clockOutStaffLocally,
  getLocalDateYYYYMMDD,
  deleteUserLocally,
  registerCustomerLocally,
  authenticateUser,
  logoutUser,
  getOfflineQueue,
  addToOfflineQueue,
  saveOfflineQueue,
  isDemoProduct,
  clearDemoData,
  sanitizeSettings,
  extractLogoFromObject,
  DEFAULT_APPS_SCRIPT_URL,
  getLocalSuppliers,
  saveLocalSuppliers,
  saveOrUpdateSupplierLocally,
  deleteSupplierLocally,
  recordSupplierPaymentLocally,
  getLocalPurchaseOrders,
  saveLocalPurchaseOrders,
  saveOrUpdatePurchaseOrderLocally,
  updatePurchaseOrderStatusLocally,
  getLocalSupplierLedger,
  saveLocalSupplierLedger,
  recordSupplierLedgerEntryLocally,
  getLocalExpenses,
  saveLocalExpenses,
  saveOrUpdateExpenseLocally,
  deleteExpenseLocally,
  getLocalDailySales,
  saveLocalDailySales,
  saveOrUpdateDailySaleLocally,
  deleteDailySaleLocally,
  getLocalBankAccounts,
  saveLocalBankAccounts,
  addBankAccountLocally,
  updateBankAccountLocally,
  deleteBankAccountLocally,
  getLocalBankTransactions,
  saveLocalBankTransactions,
  recordBankTransactionLocally,
  deleteBankTransactionLocally,
  isUntouchedDummyBankAccount,
  saveLocalMonthlyPnL,
  saveLocalCampaigns,
  getLocalCampaigns,
  saveLocalRecurringBills,
  getLocalRecurringBills,
  saveLocalExpenseBudgets,
  getLocalExpenseBudgets,
  saveLocalCustomExpenseCategories,
  getLocalCashRegisters,
  saveLocalCashRegisters,
  getActiveCashRegister,
  saveActiveCashRegister,
  openCashRegisterLocally,
  closeCashRegisterLocally,
  getLocalAuditLogs,
  saveLocalAuditLogs,
  logAuditEventLocally,
  getExpiringProductsSummary,
  getLocalSalesReturns,
  saveLocalSalesReturns,
  saveSalesReturnLocally,
  redeemStoreCreditLocally,
  getLocalStockTransfers,
  saveLocalStockTransfers,
  saveStockTransferLocally,
  updateStockTransferStatusLocally,
  deleteStockTransferLocally,
  saveCampaignLocally,
  getLocalTailoringOrders,
  saveLocalTailoringOrders,
  addTailoringOrderLocally,
  updateTailoringOrderStatusLocally,
  updateTailoringOrderLocally,
  deleteTailoringOrderLocally,
  getLocalTailorMasters,
  saveLocalTailorMasters,
  addTailorMasterLocally,
  getLocalFabricWastage,
  saveLocalFabricWastage,
  addFabricWastageLocally,
  deleteFabricWastageLocally,
  getLocalStockMovements,
  saveLocalStockMovements,
  recordStockMovementLocally,
  getGodownOutflowLedger,
  getShopOutflowLedger,
  exportGodownOutflowExcelCSV,
  exportShopOutflowExcelCSV,
  exportLocationStockExcelCSV
} from './services/storage';

import {
  fetchInitialData,
  fetchSalesHistory,
  fetchCustomers,
  fetchCoupons,
  postAddCoupon,
  postUpdateCoupon,
  postDeleteCoupon,
  postAddCustomer,
  postDeleteCustomer,
  fetchUsers,
  postAddUser,
  postRegisterUser,
  postUpdateUser,
  postDeleteUser,
  postLoginUser,
  postAddStock,
  postCreateSale,
  postAddProduct,
  postUpdateProduct,
  postDeleteProduct,
  postAddCategory,
  postAddUnit,
  postAddVariantOption,
  postUpdateSettings,
  postCreateOrder,
  postUpdateOrderStatus,
  postBulkUpdateOrderStatus,
  postSteadfastBulkDispatch,
  postSteadfastCheckStatus,
  postSendSmsNotification,
  postRecordCustomerPayment,
  postAddCustomerDue,
  postUpdateCustomerCreditLimit,
  postSaveAbandonedCart,
  postUpdateAbandonedCartStatus,
  postSaveSupplier,
  postDeleteSupplier,
  postCreatePurchaseOrder,
  postUpdatePOStatus,
  postRecordSupplierPayment,
  postSaveExpense,
  postDeleteExpense,
  postSaveDailySale,
  postDeleteDailySale,
  postOpenCashRegister,
  postCloseCashRegister,
  postLogAuditEvent,
  postCreateSalesReturn,
  postRedeemStoreCredit,
  postCreateStockTransfer,
  postUpdateStockTransferStatus,
  postDeleteStockTransfer,
  postSendBulkTargetedSms,
  postClockInStaff,
  postClockOutStaff,
  postAddBankAccount,
  postUpdateBankAccount,
  postDeleteBankAccount,
  postSaveBankTransaction,
  postDeleteBankTransaction,
  postDeleteOrder,
  postSaveTailoringOrder,
  postDeleteTailoringOrder,
  postSaveTailorMaster,
  postSaveFabricWastage,
  postDeleteFabricWastage,
  postSaveRecurringBills,
  postDeleteRecurringBill,
  postSaveExpenseBudgets,
  postSaveCustomExpenseCategory,
  postDeleteCustomExpenseCategory,
  postSaveCampaign,
  postSetupInitialAdmin
} from './services/api';

export default function App() {
  const { themeMode, setThemeMode, isDark, toggleTheme } = useTheme();
  // ১. প্রাথমিক স্টেটসমূহ লোকাল স্টোরেজ থেকে লোড (জিরো-লেটেন্সি)
  const [settings, setSettings] = useState(getLocalSettings);
  const [products, setProducts] = useState(getLocalProducts);
  const [categories, setCategories] = useState(getLocalCategories);
  const [units, setUnits] = useState(getLocalUnits);
  const [variantAttributes, setVariantAttributes] = useState(getLocalVariants);
  const [cart, setCart] = useState(getLocalCart);
  const [salesHistory, setSalesHistory] = useState(getLocalSalesHistory);
  const [orders, setOrders] = useState(getLocalOrders);
  const [customers, setCustomers] = useState(() => {
    try {
      const c = getLocalCustomers();
      return Array.isArray(c) ? c : [];
    } catch {
      return [];
    }
  });
  const [customerLedger, setCustomerLedger] = useState(() => {
    try {
      const l = getLocalCustomerLedger();
      return Array.isArray(l) ? l : [];
    } catch {
      return [];
    }
  });
  const [coupons, setCoupons] = useState(getLocalCoupons);
  const [activeUser, setActiveUser] = useState(getActiveUser);
  const [users, setUsers] = useState(getLocalUsers);
  const [abandonedCarts, setAbandonedCarts] = useState(() => {
    try {
      const c = getLocalAbandonedCarts();
      return Array.isArray(c) ? c : [];
    } catch {
      return [];
    }
  });
  // কাউন্টার অর্ডার হোল্ড স্টেট (সিরিয়ালের অন্য কাস্টমারকে বিদায় দেওয়ার জন্য)
  const [heldCarts, setHeldCarts] = useState(() => {
    try {
      const h = getLocalHeldCarts();
      return Array.isArray(h) ? h : [];
    } catch {
      return [];
    }
  });
  const [isHeldCartsModalOpen, setIsHeldCartsModalOpen] = useState(false);
  // ফেজ ১: কিবোর্ড শর্টকাট ও অডিও সাউন্ড স্টেট
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState(false);
  const [isSoundActive, setIsSoundActive] = useState(isSoundEnabled);

  // ফেজ ২: টেইলারিং ও সেলাই অর্ডার এবং কাপড়ের ছাঁট/ড্যামেজ ট্র্যাকার স্টেট
  const [tailoringOrders, setTailoringOrders] = useState(() => {
    try {
      const to = getLocalTailoringOrders();
      return Array.isArray(to) ? to : [];
    } catch {
      return [];
    }
  });
  const [tailorMasters, setTailorMasters] = useState(() => {
    try {
      const tm = getLocalTailorMasters();
      return Array.isArray(tm) ? tm : [];
    } catch {
      return [];
    }
  });
  const [fabricWastageList, setFabricWastageList] = useState(() => {
    try {
      const fw = getLocalFabricWastage();
      return Array.isArray(fw) ? fw : [];
    } catch {
      return [];
    }
  });
  const [isTailoringModalOpen, setIsTailoringModalOpen] = useState(false);
  const [isFabricWastageModalOpen, setIsFabricWastageModalOpen] = useState(false);
  const [fabricWastagePreloadData, setFabricWastagePreloadData] = useState(null);
  const [tailoringPreloadData, setTailoringPreloadData] = useState(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isPosQuickExpenseModalOpen, setIsPosQuickExpenseModalOpen] = useState(false);
  const [isStaffSelfServiceModalOpen, setIsStaffSelfServiceModalOpen] = useState(false);
  const [staffAttendance, setStaffAttendance] = useState(() => {
    try {
      const att = getLocalStaffAttendance();
      return Array.isArray(att) ? att : [];
    } catch {
      return [];
    }
  });

  // ফেজ ৪: সাপ্লায়ার ও ভেন্ডর, পারচেজ অর্ডার এবং লেজার স্টেট
  const [suppliers, setSuppliers] = useState(() => {
    try {
      const s = getLocalSuppliers();
      return Array.isArray(s) ? s : [];
    } catch {
      return [];
    }
  });
  const [purchaseOrders, setPurchaseOrders] = useState(() => {
    try {
      const po = getLocalPurchaseOrders();
      return Array.isArray(po) ? po : [];
    } catch {
      return [];
    }
  });
  const [supplierLedger, setSupplierLedger] = useState(() => {
    try {
      const sl = getLocalSupplierLedger();
      return Array.isArray(sl) ? sl : [];
    } catch {
      return [];
    }
  });

  // ফেজ ৫: খরচের খাতা, দৈনিক ক্যাশ ড্রয়ার ও অডিট ট্রেইল স্টেট
  const [expenses, setExpenses] = useState(() => {
    try {
      const exp = getLocalExpenses();
      return Array.isArray(exp) ? exp : [];
    } catch {
      return [];
    }
  });
  const [dailySales, setDailySales] = useState(() => {
    try {
      const ds = getLocalDailySales();
      return Array.isArray(ds) ? ds : [];
    } catch {
      return [];
    }
  });
  const [cashRegisters, setCashRegisters] = useState(() => {
    try {
      const cr = getLocalCashRegisters();
      return Array.isArray(cr) ? cr : [];
    } catch {
      return [];
    }
  });
  const [activeRegister, setActiveRegister] = useState(getActiveCashRegister);
  const [auditLogs, setAuditLogs] = useState(() => {
    try {
      const al = getLocalAuditLogs();
      return Array.isArray(al) ? al : [];
    } catch {
      return [];
    }
  });

  // ফেজ ৭: পণ্য বিক্রয় রিটার্ন ও গোডাউন ট্রান্সফার স্টেট (Phase 7)
  const [salesReturns, setSalesReturns] = useState(() => {
    try {
      const sr = getLocalSalesReturns();
      return Array.isArray(sr) ? sr : [];
    } catch {
      return [];
    }
  });
  const [stockTransfers, setStockTransfers] = useState(() => {
    try {
      const st = getLocalStockTransfers();
      return Array.isArray(st) ? st : [];
    } catch {
      return [];
    }
  });
  const [stockMovements, setStockMovements] = useState(() => {
    try {
      const sm = getLocalStockMovements();
      return Array.isArray(sm) ? sm : [];
    } catch {
      return [];
    }
  });
  const [isSalesReturnModalOpen, setIsSalesReturnModalOpen] = useState(false);
  const [isStockTransferModalOpen, setIsStockTransferModalOpen] = useState(false);
  const [stockTransferModalConfig, setStockTransferModalConfig] = useState({
    tab: 'overview',
    subTab: 'new',
    filter: 'ALL'
  });

  const handleOpenStockTransferModalWithConfig = (tab = 'overview', subTab = 'new', filter = 'ALL') => {
    setStockTransferModalConfig({ tab, subTab, filter });
    setIsStockTransferModalOpen(true);
  };

  // স্ট্যাকড নোটিফিকেশন টোস্ট প্রদর্শন (Undo ও aria-live সাপোর্টসহ)
  const showToast = useCallback((message, type = 'success', options = {}) => {
    notifyToast(message, type, options);
  }, []);

  // ইনভেন্টরি ও স্টক হাব গ্যাপ ১ ও ২ হ্যান্ডলার (Gap 1 & Gap 2 Inter-module Actions)
  const handleRequestStockTransferFromAlert = (product, deficitQty = 5) => {
    setIsLowStockModalOpen(false);
    handleOpenStockTransferModalWithConfig('shop_stock', 'new');
    showToast(`'${product.ProductName}' এর জন্য গোডাউন চালান উইন্ডো খোলা হয়েছে।`, 'info');
  };

  const handleRequestPOFromAlert = (product, recommendedQty = 10) => {
    setIsLowStockModalOpen(false);
    setPrefilledPOProduct({ product, quantity: recommendedQty });
    setIsPurchaseOrdersModalOpen(true);
    showToast(`'${product.ProductName}' এর জন্য মহাজন পারচেজ অর্ডার প্রস্তুত করা হয়েছে।`, 'info');
  };

  const handleWriteOffDamageFromExpiry = (product) => {
    setIsExpiryAlertModalOpen(false);
    setFabricCutProduct(product);
    setCurrentView('fabric_wastage');
    showToast(`মেয়াদোত্তীর্ণ পণ্য '${product.ProductName}' ড্যামেজ ক্ষতি রাইট-অফ উইন্ডোতে খোলা হয়েছে।`, 'warning');
  };

  const handleReturnToSupplierFromExpiry = (product) => {
    setIsExpiryAlertModalOpen(false);
    setPrefilledPOProduct({ product, quantity: product.StockQuantity || 1 });
    setIsPurchaseOrdersModalOpen(true);
    showToast(`'${product.ProductName}' মহাজনকে ফেরত (RMA) পাঠানোর উইন্ডো খোলা হয়েছে।`, 'info');
  };

  // ফেজ ৮: আরএফএম গ্রাহক সেগমেন্টেশন ও টার্গেটেড এসএমএস ক্যাম্পেইন মডাল স্টেট
  const [isRFMCampaignModalOpen, setIsRFMCampaignModalOpen] = useState(false);

  // ভিউ নেভিগেশন স্টেট ('overview' | 'pos' | 'inventory' | 'settings' | 'cart' | 'checkout' | ...)
  const [currentView, setCurrentView] = useState(() => {
    try {
      const u = getActiveUser();
      return getFirstAllowedView(u);
    } catch {
      return 'pos';
    }
  });
  const [discountAmount, setDiscountAmount] = useState(0);
  const [posPriceMode, setPosPriceMode] = useState('retail'); // 'retail' | 'wholesale'

  // ফেজ ৩: ব্যবসায়িক লাভ ও নিরাপত্তা (Role-Based Restriction & 1-Click Backup)
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isAdminPinModalOpen, setIsAdminPinModalOpen] = useState(false);
  const [adminPinActionDescription, setAdminPinActionDescription] = useState('');
  const [pendingAdminAction, setPendingAdminAction] = useState(null);
  const [isPinAuthorizedSession, setIsPinAuthorizedSession] = useState(false);

  // অস্থায়ী অ্যাডমিন পিন আনলক সেশন ১৫ মিনিট নিষ্ক্রিয় থাকলে স্বয়ংক্রিয়ভাবে রিসেট হবে
  useEffect(() => {
    if (!isPinAuthorizedSession) return undefined;
    let timerId = null;
    const resetTimer = () => {
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => {
        setIsPinAuthorizedSession(false);
      }, 15 * 60 * 1000);
    };
    resetTimer();
    const events = ['mousedown', 'keydown', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      if (timerId) clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isPinAuthorizedSession]);

  const [isCustomersModalOpen, setIsCustomersModalOpen] = useState(false);
  const [isCustomerLedgerModalOpen, setIsCustomerLedgerModalOpen] = useState(false);
  const [ledgerInitialSearch, setLedgerInitialSearch] = useState('');
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [isUsersModalOpen, setIsUsersModalOpen] = useState(false);
  const [isAbandonedCartModalOpen, setIsAbandonedCartModalOpen] = useState(false);
  const [isSuppliersModalOpen, setIsSuppliersModalOpen] = useState(false);
  const [isWholesaleModalOpen, setIsWholesaleModalOpen] = useState(false);
  const [isPurchaseOrdersModalOpen, setIsPurchaseOrdersModalOpen] = useState(false);
  const [isBarcodeModalOpen, setIsBarcodeModalOpen] = useState(false);
  const [isExpensesModalOpen, setIsExpensesModalOpen] = useState(false);
  const [expensePrefill, setExpensePrefill] = useState(null);
  const [isCashRegisterModalOpen, setIsCashRegisterModalOpen] = useState(false);
  const [isAuditLogsModalOpen, setIsAuditLogsModalOpen] = useState(false);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);

  // ব্যাংক হিসাব ও লেনদেন খতিয়ান স্টেট
  const [bankAccounts, setBankAccounts] = useState(() => {
    try {
      const ba = getLocalBankAccounts();
      return Array.isArray(ba) ? ba : [];
    } catch {
      return [];
    }
  });
  const [bankTransactions, setBankTransactions] = useState(() => {
    try {
      const bt = getLocalBankTransactions();
      return Array.isArray(bt) ? bt : [];
    } catch {
      return [];
    }
  });

  const totalBankBalance = useMemo(() => {
    return bankAccounts.reduce((sum, a) => sum + (Number(a.CurrentBalance) || 0), 0);
  }, [bankAccounts]);

  // ফেজ ৬: মেয়াদ সতর্কতা ও ভ্যারিয়েন্ট সিলেক্টর মডাল স্টেট
  const [isExpiryAlertModalOpen, setIsExpiryAlertModalOpen] = useState(false);
  const [variantSelectModalProduct, setVariantSelectModalProduct] = useState(null);
  const [fabricCutProduct, setFabricCutProduct] = useState(null);
  const [prefilledPOProduct, setPrefilledPOProduct] = useState(null);

  // মেয়াদোত্তীর্ণ ও সন্নিকটে থাকা পণ্যের মোট সংখ্যা হিসাব
  const expiringProductsSummary = useMemo(() => {
    return getExpiringProductsSummary(products);
  }, [products]);

  // পেন্ডিং অসম্পূর্ণ কার্ট গণনা
  const pendingAbandonedCartsCount = useMemo(() => {
    return Array.isArray(abandonedCarts)
      ? abandonedCarts.filter((c) => c.RecoveryStatus === 'Pending').length
      : 0;
  }, [abandonedCarts]);

  // ২. সিস্টেম স্ট্যাটাস ও মডাল স্টেট (জিরো-ডিলে রেডি স্ট্যাটাস)
  const [syncStatus, setSyncStatus] = useState(() => {
    try {
      const p = getLocalProducts();
      return (p && p.length > 0) ? 'online' : 'syncing';
    } catch {
      return 'online';
    }
  });
  const [isProcessingSale, setIsProcessingSale] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  // ইনভয়েস প্রিন্ট স্টেট
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [activeInvoiceData, setActiveInvoiceData] = useState(null);
  const [autoTriggerPrint, setAutoTriggerPrint] = useState(false);

  // ইনভয়েস অনুসন্ধান ও বিস্তারিত মেমো মডাল স্টেট
  const [isInvoiceLookupOpen, setIsInvoiceLookupOpen] = useState(false);
  const [selectedLookupInvoiceNo, setSelectedLookupInvoiceNo] = useState('');

  // অন্যান্য মডাল ভিজিবিলিটি
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [salesReturnPreloadInvoice, setSalesReturnPreloadInvoice] = useState(null); // GAP 5
  const [isLowStockModalOpen, setIsLowStockModalOpen] = useState(false);
  const [quickRestockProductId, setQuickRestockProductId] = useState('');

  // অথেনটিকেশন ও কাস্টমার পোর্টাল মডাল স্টেট
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [offlinePendingCount, setOfflinePendingCount] = useState(() => {
    try {
      const q = getOfflineQueue();
      return Array.isArray(q) ? q.length : 0;
    } catch {
      return 0;
    }
  });
  const [isCustomerOrdersOpen, setIsCustomerOrdersOpen] = useState(false);
  const [isLogoutConfirmModalOpen, setIsLogoutConfirmModalOpen] = useState(false);
  const [pendingLogoutShift, setPendingLogoutShift] = useState(null);

  // কাস্টমার সরাসরি ট্র্যাকিং পোর্টাল স্টেট (?track=ORD-XXXXX)
  const [directTrackingOrderId, setDirectTrackingOrderId] = useState('');
  const [isCustomerTrackingModalOpen, setIsCustomerTrackingModalOpen] = useState(false);

  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const trackId = urlParams.get('track') || urlParams.get('order');
      if (trackId) {
        setDirectTrackingOrderId(trackId);
        setIsCustomerTrackingModalOpen(true);
      }
    } catch {}
  }, []);

  // ওমনিচ্যানেল সেলস ও অর্ডার ডাটাবেস অটো-সিঙ্ক (Sync historical POS sales into orders if missing)
  useEffect(() => {
    try {
      const currentOrders = getLocalOrders();
      const existingOrderIds = new Set(currentOrders.map((o) => String(o.OrderID || '').trim().toLowerCase()));
      let hasNewOrder = false;

      (salesHistory || []).forEach((sale) => {
        const invNo = String(sale.invoiceNo || sale.invoiceNumber || sale.id || '').trim();
        if (invNo && !existingOrderIds.has(invNo.toLowerCase())) {
          const pastOrder = {
            OrderID: invNo,
            OrderNumber: invNo,
            OrderDate: sale.timestamp || sale.CreatedAt || new Date().toISOString(),
            CustomerName: sale.customerName || sale.CustomerName || 'কাউন্টার কাস্টমার',
            CustomerPhone: sale.customerPhone || sale.CustomerPhone || '',
            CustomerAddress: sale.customerAddress || 'ইন-স্টোর কাউন্টার',
            OrderSource: 'In-Store / POS',
            Items: (sale.items || []).map((i) => ({
              productId: i.productId || i.ProductID,
              productName: i.productName || i.ProductName || 'পণ্য',
              quantity: Number(i.quantity || i.Quantity) || 1,
              sellingPrice: Number(i.sellingPrice || i.SellingPrice) || 0,
              costPrice: Number(i.costPrice || i.CostPrice) || 0,
              category: i.category || 'General',
              barcode: i.barcode || ''
            })),
            SubTotal: Number(sale.subTotal || sale.SubTotal || sale.grandTotal) || 0,
            DiscountAmount: Number(sale.discountAmount || sale.DiscountAmount) || 0,
            DeliveryCharge: 0,
            TotalAmount: Number(sale.grandTotal || sale.GrandTotal || sale.totalAmount) || 0,
            AdvancePaid: Number(sale.grandTotal || sale.GrandTotal || sale.totalAmount) || 0,
            DueAmount: 0,
            CourierName: 'Counter Pickup',
            Status: 'Delivered',
            PaymentStatus: 'Paid',
            PaymentMethod: sale.paymentMethod || sale.PaymentMethod || 'Cash',
            RiskLevel: 'Low',
            StockReserved: true,
            CreatedBy: sale.cashierEmail || 'POS Cashier',
            ActivityLog: [
              {
                timestamp: sale.timestamp || new Date().toISOString(),
                action: 'কাউন্টার পিওএস (POS) থেকে বিক্রয় সম্পন্ন',
                actor: sale.cashierEmail || 'POS Cashier'
              }
            ]
          };
          saveOrUpdateOrderLocally(pastOrder);
          existingOrderIds.add(invNo.toLowerCase());
          hasNewOrder = true;
        }
      });

      if (hasNewOrder) {
        setOrders(getLocalOrders());
      }
    } catch (e) {
      console.warn('Omnichannel order backfill notice:', e);
    }
  }, [salesHistory]);

  // সাইডবার মেনু প্যানেল স্টেট (Sidebar Panel State)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('inventory_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem('inventory_sidebar_collapsed', String(next)); } catch {}
      return next;
    });
    setIsMobileSidebarOpen((prev) => !prev);
  };

  // একক পণ্যের পূর্ণ বিবরণ (Single Product Details) স্টেট
  const [selectedProductForDetails, setSelectedProductForDetails] = useState(null);
  const [isProductDetailsOpen, setIsProductDetailsOpen] = useState(false);

  // পণ্য সম্পাদনা (Edit Product) মডাল স্টেট
  const [isEditProductModalOpen, setIsEditProductModalOpen] = useState(false);
  const [selectedProductForEdit, setSelectedProductForEdit] = useState(null);

  // লাইভ প্রোডাক্ট অবজেক্ট বের করা
  const activeProductForDetails = React.useMemo(() => {
    if (!selectedProductForDetails) return null;
    return products.find((p) => p.ProductID === selectedProductForDetails.ProductID) || selectedProductForDetails;
  }, [products, selectedProductForDetails]);

  // পণ্যের বিবরণী ওপেন হ্যান্ডলার
  const handleOpenProductDetails = (product) => {
    setSelectedProductForDetails(product);
    setIsProductDetailsOpen(true);
  };

  // কম স্টকের পণ্যের মোট সংখ্যা (দোকান)
  const lowStockCount = React.useMemo(() => {
    return products.filter((p) => {
      const stock = Number(p.StockQuantity || 0);
      const minAlert = Number(p.MinStockAlert || 5);
      return stock <= minAlert;
    }).length;
  }, [products]);

  // গোডাউনে কম স্টকের পণ্যের মোট সংখ্যা (গোডাউন)
  const godownLowStockCount = React.useMemo(() => {
    return products.filter((p) => {
      const vars = Array.isArray(p.Variants) && p.Variants.length > 0
        ? p.Variants
        : (typeof p.VariantsJSON === 'string' && p.VariantsJSON.trim() ? (() => { try { return JSON.parse(p.VariantsJSON); } catch (e) { return []; } })() : []);
      const minAlert = Number(p.MinStockAlert || 5);
      if (vars.length > 0) {
        const gStock = vars.reduce((sum, v) => sum + (Number(v.GodownStock !== undefined ? v.GodownStock : (v.godownStock || 0)) || 0), 0);
        const hasLowVariant = vars.some((v) => {
          const vGStock = Number(v.GodownStock !== undefined ? v.GodownStock : (v.godownStock || 0));
          return vGStock <= 2;
        });
        return gStock <= minAlert || hasLowVariant;
      }
      const gStock = Number(p.GodownStock || 0);
      return gStock <= minAlert;
    }).length;
  }, [products]);

  // অপেক্ষমান অর্ডারের সংখ্যা (Badge Count)
  const pendingOrdersCount = useMemo(() => {
    return (orders || []).filter((o) => o.Status === 'Pending').length;
  }, [orders]);

  // সেলাই বা কাটিং চলমান টেইলারিং অর্ডারের সংখ্যা (Badge Count)
  const runningTailoringOrdersCount = useMemo(() => {
    return (tailoringOrders || []).filter((o) => o.Status !== 'Delivered' && o.Status !== 'Cancelled').length;
  }, [tailoringOrders]);

  // দ্রুত স্টক ইনপুট ওপেন হ্যান্ডলার
  const handleQuickRestock = (product) => {
    setQuickRestockProductId(product.ProductID);
    setIsStockModalOpen(true);
  };

  // অ্যাডমিন অনুমতি যাচাই ও পিন শিল্ড প্রোটেকশন (সব স্টেট ও showToast এর পর ডিক্লেয়ার্ড)
  const executeAdminAction = useCallback((actionCallback, actionName = 'এই সুরক্ষিত সেকশনটি ব্যবহার করতে') => {
    if (isAdminUser(activeUser) || isPinAuthorizedSession) {
      if (typeof actionCallback === 'function') actionCallback();
    } else {
      setAdminPinActionDescription(actionName);
      setPendingAdminAction(() => actionCallback);
      setIsAdminPinModalOpen(true);
    }
  }, [activeUser, isPinAuthorizedSession]);

  const handleSecureOpenModal = useCallback((permOrViewKey, openCallback, actionLabel = 'এই মডিউলটি ব্যবহার করতে') => {
    if (!isStaffUser(activeUser)) {
      setIsAuthModalOpen(true);
      showToast('স্টাফ বা অ্যাডমিন অ্যাকাউন্টে লগইন করুন।', 'warning');
      return;
    }
    if (canAccessView(activeUser, permOrViewKey, isPinAuthorizedSession)) {
      if (typeof openCallback === 'function') openCallback();
    } else {
      executeAdminAction(openCallback, `${actionLabel} অ্যাডমিন অনুমতি প্রয়োজন`);
    }
  }, [activeUser, isPinAuthorizedSession, executeAdminAction, showToast]);

  const handleSecureNavigate = useCallback((view) => {
    const publicViews = ['pos', 'cart', 'checkout'];
    if (!isStaffUser(activeUser)) {
      if (publicViews.includes(view)) {
        setCurrentView(view);
      } else {
        setCurrentView('pos');
        setIsAuthModalOpen(true);
      }
      return;
    }
    if (view === 'settings') {
      executeAdminAction(() => setCurrentView('settings'), 'সিস্টেম সেটিংস ও কনফিগারেশন পরিবর্তন করতে');
      return;
    }
    if (view === 'analytics') {
      handleSecureOpenModal('analytics', () => setCurrentView('analytics'), 'লাভ-ক্ষতি ও P&L অ্যানালিটিক্স রিপোর্ট দেখতে');
      return;
    }
    if (view === 'users') {
      executeAdminAction(() => setCurrentView('users'), 'ইউজার ও স্টাফ একাউন্ট ম্যানেজ করতে');
      return;
    }
    if (view === 'backup') {
      executeAdminAction(() => setCurrentView('backup'), '১-ক্লিক সম্পূর্ণ ডাটা ব্যাকআপ ও এক্সেল ডাউনলোড করতে');
      return;
    }
    if (canAccessView(activeUser, view, isPinAuthorizedSession)) {
      setCurrentView(view);
    } else {
      executeAdminAction(() => setCurrentView(view), `এই মডিউলে (${view}) প্রবেশ করতে অ্যাডমিন অনুমতি প্রয়োজন`);
    }
  }, [activeUser, isPinAuthorizedSession, executeAdminAction, handleSecureOpenModal]);

  // স্টাফের আজকের স্বয়ংক্রিয় হাজিরা (Clock-In) নিশ্চিত করার শেয়ার্ড হেল্পার
  const ensureTodayAutoClockIn = useCallback(async (targetUser, reasonNote = 'স্বয়ংক্রিয় লগইন শিফট শুরু') => {
    if (!targetUser || !isStaffUser(targetUser)) return false;
    const todayStr = getLocalDateYYYYMMDD();
    const attList = getLocalStaffAttendance();
    const existingAtt = attList.find(
      (r) => String(r.UserID || r.userId || '').trim() === String(targetUser.UserID || '').trim() &&
             String(r.Date || r.date || '').trim() === todayStr
    );
    if (existingAtt && (existingAtt.ClockIn || existingAtt.ClockOut || existingAtt.Status === 'Completed' || existingAtt.Status === 'AutoClosed')) {
      return false;
    }

    const nowIso = new Date().toISOString();
    const updatedAtt = clockInStaffLocally(targetUser.UserID, targetUser.FullName || targetUser.fullName, reasonNote);
    setStaffAttendance(updatedAtt);

    const clockPayload = {
      userId: targetUser.UserID,
      userName: targetUser.FullName || targetUser.fullName,
      date: todayStr,
      clockIn: nowIso,
      notes: reasonNote,
    };

    const effectiveApiUrl = (settings.apiUrl || '').trim();
    if (effectiveApiUrl) {
      try {
        const res = await postClockInStaff(effectiveApiUrl, clockPayload);
        if (res && res.success && res.data) {
          setStaffAttendance(syncAttendanceWithRemote([res.data]));
        } else if (!res || res.offline || !res.success) {
          addToOfflineQueue({ _queueType: 'CLOCK_IN_STAFF', payload: clockPayload });
        }
      } catch {
        addToOfflineQueue({ _queueType: 'CLOCK_IN_STAFF', payload: clockPayload });
      }
    } else {
      addToOfflineQueue({ _queueType: 'CLOCK_IN_STAFF', payload: clockPayload });
    }
    return true;
  }, [settings.apiUrl]);

  // ইউজার অথেনটিকেশন ও রোল হ্যান্ডলারসমূহ
  const handleLoginSuccess = async ({ identifier, pin, requestedRole }) => {
    let user = null;

    // ১. ক্লাউড API থাকলে লাইভ গুগল শিট Users ট্যাবের মাধ্যমে যাচাই করার চেষ্টা
    if (settings.apiUrl && settings.apiUrl.trim()) {
      try {
        const res = await postLoginUser(settings.apiUrl, { identifier, pin, role: requestedRole });
        if (res && res.success && res.data) {
          user = saveOrUpdateUserLocally(res.data);
        } else if (res && !res.success) {
          throw new Error(res.message || 'ভুল মোবাইল নম্বর বা পাসওয়ার্ড।');
        }
      } catch (apiErr) {
        if (apiErr.message && !apiErr.message.includes('Failed to fetch') && !apiErr.message.includes('NetworkError') && !apiErr.message.includes('সার্ভার এরর')) {
          throw apiErr;
        }
      }
    }

    // ২. অফলাইন মোডে লোকাল স্টোরেজ থেকে অথেনটিকেশন যাচাই
    if (!user) {
      user = authenticateUser({ identifier, pin, requestedRole });
    }

    if (user) {
      saveActiveUser(user);
      setActiveUser(user);
      setIsPinAuthorizedSession(false);
      setIsAuthModalOpen(false);
      setUsers(getLocalUsers());
      if (isStaffUser(user)) {
        setCurrentView(getFirstAllowedView(user));
      } else {
        setCurrentView('pos');
      }

      // ৩. স্টাফদের জন্য স্বয়ংক্রিয় ক্লক-ইন (আজকের প্রথম লগইন হলে)
      let autoClockInMessage = '';
      if (isStaffUser(user)) {
        const didClockIn = await ensureTodayAutoClockIn(user, 'স্বয়ংক্রিয় লগইন শিফট শুরু');
        if (didClockIn) {
          autoClockInMessage = ' ও উপস্থিতি (Clock-In) রেকর্ড সম্পন্ন';
        }
      }

      showToast(`স্বাগতম, ${user.FullName || user.Email}! সফলভাবে লগইন${autoClockInMessage} হয়েছে।`, 'success');
    }
  };

  const handleRegisterSuccess = async (formData) => {
    try {
      // ১. অফলাইন ফার্স্ট: লোকাল স্টোরেজে তৎক্ষণাৎ অ্যাকাউন্ট তৈরি
      const newUser = registerCustomerLocally(formData);
      setActiveUser(newUser);
      setIsAuthModalOpen(false);
      setUsers(getLocalUsers());
      setCustomers(getLocalCustomers());
      showToast(`অভিনন্দন, ${newUser.FullName}! আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে।`, 'success');

      // ২. গুগল শিট Users ও Customers ট্যাবে ক্লাউড সিঙ্ক
      if (settings.apiUrl && settings.apiUrl.trim()) {
        try {
          const res = await postRegisterUser(settings.apiUrl, {
            fullName: newUser.FullName,
            phone: newUser.Phone,
            email: newUser.Email,
            pin: newUser.PIN,
            address: newUser.Address,
            avatarUrl: newUser.AvatarUrl || formData.AvatarUrl || '',
            imageBase64: formData.imageBase64 || '',
            imageMimeType: formData.imageMimeType || '',
            role: 'Customer',
            status: 'Active'
          });
          if (res && res.success && res.data) {
            const synced = saveOrUpdateUserLocally(res.data);
            setActiveUser(synced);
            setUsers(getLocalUsers());
          }
        } catch (syncErr) {
          console.warn('Google Sheet Users registration sync delayed:', syncErr);
        }
      }
    } catch (err) {
      throw err;
    }
  };

  const handleSetupInitialAdmin = async (adminData) => {
    const apiUrl = (settings.apiUrl || DEFAULT_APPS_SCRIPT_URL || '').trim();
    if (apiUrl) {
      const res = await postSetupInitialAdmin(apiUrl, adminData);
      if (res && res.success && res.data) {
        const created = saveOrUpdateUserLocally(res.data);
        saveActiveUser(created);
        setActiveUser(created);
        setUsers(getLocalUsers());
        setIsAuthModalOpen(false);
        showToast(`প্রথম অ্যাডমিন অ্যাকাউন্ট '${created.FullName}' সফলভাবে তৈরি হয়েছে!`, 'success');
        return created;
      }
      throw new Error(res?.message || 'প্রথম অ্যাডমিন সেটআপ সম্পন্ন করা যায়নি।');
    }
    const localAdmin = saveOrUpdateUserLocally({
      ...adminData,
      Role: 'Admin',
      Status: 'Active',
      Permissions: [...ROLE_DEFAULT_PERMISSIONS.admin, PERMISSIONS_INITIALIZED_MARKER]
    });
    saveActiveUser(localAdmin);
    setActiveUser(localAdmin);
    setUsers(getLocalUsers());
    setIsAuthModalOpen(false);
    showToast(`অ্যাডমিন অ্যাকাউন্ট '${localAdmin.FullName}' লোকালভাবে তৈরি হয়েছে।`, 'success');
    return localAdmin;
  };

  // এডমিন কর্তৃক ব্যবহারকারী তৈরি ও ব্যবস্থাপনা হ্যান্ডলারসমূহ
  const handleAddUser = async (userData) => {
    try {
      const newUser = saveOrUpdateUserLocally(userData);
      setUsers(getLocalUsers());
      showToast(`ব্যবহারকারী '${newUser.FullName}' সফলভাবে তৈরি হয়েছে!`, 'success');

      const apiPayload = {
        ...userData,
        userId: newUser.UserID,
        fullName: newUser.FullName,
        phone: newUser.Phone,
        email: newUser.Email,
        role: newUser.Role,
        pin: newUser.PIN,
        address: newUser.Address,
        avatarUrl: newUser.AvatarUrl || userData.AvatarUrl || '',
        imageBase64: userData.imageBase64 || '',
        imageMimeType: userData.imageMimeType || '',
        status: newUser.Status,
        baseSalary: newUser.BaseSalary,
        commissionRate: newUser.CommissionRate,
        nid: newUser.NID,
        emergencyContact: newUser.EmergencyContact,
        emergencyPhone: newUser.EmergencyPhone,
        bloodGroup: newUser.BloodGroup,
        permissions: newUser.Permissions
      };

      if (settings.apiUrl && settings.apiUrl.trim()) {
        try {
          const res = await postAddUser(settings.apiUrl, apiPayload);
          if (res && res.success && res.data) {
            saveOrUpdateUserLocally(res.data);
            setUsers(getLocalUsers());
          } else if (!res || res.offline) {
            addToOfflineQueue({ _queueType: 'ADD_USER', payload: apiPayload });
          }
        } catch (apiErr) {
          console.warn('Add user sheet sync delayed:', apiErr);
          addToOfflineQueue({ _queueType: 'ADD_USER', payload: apiPayload });
        }
      } else {
        addToOfflineQueue({ _queueType: 'ADD_USER', payload: apiPayload });
      }
      return newUser;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'ব্যবহারকারী তৈরি ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  const handleUpdateUser = async (userData) => {
    try {
      const targetUserId = String(userData.UserID || userData.userId || '').trim();
      const targetRole = String(userData.Role || userData.role || '').trim();
      const targetStatus = String(userData.Status || userData.status || '').trim();
      const currentUsersList = getLocalUsers();
      const targetExisting = currentUsersList.find((u) => String(u.UserID || '').trim() === targetUserId);
      const isTargetAdmin = targetExisting && String(targetExisting.Role || '').trim().toLowerCase() === 'admin';

      // অ্যাডমিন সেলফ-লকআউট ও একমাত্র সক্রিয় অ্যাডমিন সুরক্ষা
      if (activeUser && targetUserId && String(activeUser.UserID || '').trim() === targetUserId && isAdminUser(activeUser)) {
        if ((targetRole && targetRole.toLowerCase() !== 'admin') || targetStatus.toLowerCase() === 'inactive') {
          throw new Error('নিরাপত্তার স্বার্থে লগইন থাকা অবস্থায় নিজের Admin রোল বা Active স্ট্যাটাস বন্ধ করা যাবে না।');
        }
      }
      if (isTargetAdmin && ((targetRole && targetRole.toLowerCase() !== 'admin') || targetStatus.toLowerCase() === 'inactive')) {
        const otherActiveAdmins = currentUsersList.filter(
          (u) => String(u.UserID || '').trim() !== targetUserId &&
                 String(u.Role || '').trim().toLowerCase() === 'admin' &&
                 String(u.Status || 'Active').trim().toLowerCase() !== 'inactive'
        );
        if (otherActiveAdmins.length === 0) {
          throw new Error('সিস্টেমে অন্তত একজন সক্রিয় অ্যাডমিন থাকা আবশ্যক!');
        }
      }

      const payloadToSave = (!targetExisting && activeUser && targetUserId && String(activeUser.UserID || '').trim() === targetUserId)
        ? { ...activeUser, ...userData }
        : userData;

      const updated = saveOrUpdateUserLocally(payloadToSave);
      if (activeUser && updated && findMatchingUser([updated], activeUser)) {
        setActiveUser(updated);
      }
      setUsers(getLocalUsers());
      showToast(`ব্যবহারকারীর তথ্য সফলভাবে আপডেট হয়েছে!`, 'success');

      if (updated) {
        const updatePayload = {
          ...userData,
          userId: updated.UserID,
          fullName: updated.FullName,
          phone: updated.Phone,
          email: updated.Email,
          role: updated.Role,
          pin: updated.PIN,
          address: updated.Address,
          avatarUrl: updated.AvatarUrl,
          status: updated.Status,
          baseSalary: updated.BaseSalary,
          commissionRate: updated.CommissionRate,
          nid: updated.NID,
          emergencyContact: updated.EmergencyContact,
          emergencyPhone: updated.EmergencyPhone,
          bloodGroup: updated.BloodGroup,
          permissions: updated.Permissions
        };

        if (settings.apiUrl && settings.apiUrl.trim()) {
          postUpdateUser(settings.apiUrl, updatePayload).then(res => {
            if (res && res.success && res.data) {
              const synced = saveOrUpdateUserLocally(res.data);
              if (activeUser && activeUser.UserID === synced.UserID) {
                setActiveUser(synced);
              }
              setUsers(getLocalUsers());
            } else if (!res || res.offline) {
              addToOfflineQueue({ _queueType: 'UPDATE_USER', payload: updatePayload });
            }
          }).catch(apiErr => {
            console.warn('Update user sheet sync delayed:', apiErr);
            addToOfflineQueue({ _queueType: 'UPDATE_USER', payload: updatePayload });
          });
        } else {
          addToOfflineQueue({ _queueType: 'UPDATE_USER', payload: updatePayload });
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'তথ্য আপডেট ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  const handleDeleteUser = async (userId) => {
    try {
      deleteUserLocally(userId);
      setUsers(getLocalUsers());
      showToast('ব্যবহারকারীকে সফলভাবে মুছে ফেলা হয়েছে।', 'info');

      if (settings.apiUrl && settings.apiUrl.trim()) {
        try {
          const res = await postDeleteUser(settings.apiUrl, userId);
          if (!res || res.offline) {
            addToOfflineQueue({ _queueType: 'DELETE_USER', payload: { userId } });
          }
        } catch (apiErr) {
          console.warn('Delete user sheet sync delayed:', apiErr);
          addToOfflineQueue({ _queueType: 'DELETE_USER', payload: { userId } });
        }
      } else {
        addToOfflineQueue({ _queueType: 'DELETE_USER', payload: { userId } });
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'মুছে ফেলতে সমস্যা হয়েছে।'), 'error');
    }
  };

  const handleLogout = () => {
    // যদি কোনো স্টাফ মেম্বারের আজকের শিফট চালু থাকে, তাহলে কনফার্মেশন ডায়ালগ দেখানো
    if (isStaffUser(activeUser)) {
      const todayStr = getLocalDateYYYYMMDD();
      const attList = getLocalStaffAttendance();
      const openShift = attList.find(
        r => String(r.UserID).trim() === String(activeUser.UserID).trim() &&
             String(r.Date || '').trim() === todayStr &&
             r.ClockIn && !r.ClockOut && r.Status !== 'AutoClosed'
      );

      if (openShift) {
        setPendingLogoutShift(openShift);
        setIsLogoutConfirmModalOpen(true);
        return;
      }
    }

    // স্বাভাবিক সরাসরি লগআউট
    executeLogout(false);
  };

  const executeLogout = (withClockOut = false) => {
    if (withClockOut && activeUser && activeUser.Role !== 'Customer') {
      const todayStr = getLocalDateYYYYMMDD();
      const nowIso = new Date().toISOString();
      const updatedAtt = clockOutStaffLocally(activeUser.UserID, 'লগআউট শিফট সমাপ্ত');
      setStaffAttendance(updatedAtt);

      const clockOutPayload = {
        userId: activeUser.UserID,
        date: todayStr,
        clockOut: nowIso,
        notes: 'লগআউট শিফট সমাপ্ত'
      };

      if (settings.apiUrl && settings.apiUrl.trim()) {
        postClockOutStaff(settings.apiUrl, clockOutPayload).then(res => {
          if (res && res.success && res.data) {
            setStaffAttendance(syncAttendanceWithRemote([res.data]));
          } else if (!res || res.offline) {
            addToOfflineQueue({ _queueType: 'CLOCK_OUT_STAFF', payload: clockOutPayload });
          }
        }).catch(err => {
          console.warn('Auto clock-out cloud sync delayed:', err);
          addToOfflineQueue({ _queueType: 'CLOCK_OUT_STAFF', payload: clockOutPayload });
        });
      } else {
        addToOfflineQueue({ _queueType: 'CLOCK_OUT_STAFF', payload: clockOutPayload });
      }
    }

    const guest = logoutUser();
    setActiveUser(guest);
    setDiscountAmount(0);
    setIsPinAuthorizedSession(false);
    setIsLogoutConfirmModalOpen(false);
    setPendingLogoutShift(null);
    showToast(withClockOut ? 'শিফট সম্পন্ন ও সফলভাবে লগআউট হয়েছে।' : 'সফলভাবে লগআউট সম্পন্ন হয়েছে।', 'info');
  };

  const handleSwitchToCustomerMode = () => {
    const users = getLocalUsers();
    const customerUser = users.find((u) => u.Role === 'Customer') || {
      UserID: 'GUEST-CUSTOMER',
      FullName: 'সম্মানিত ক্রেতা',
      Email: '',
      Phone: '',
      Role: 'Customer',
      Address: '',
    };
    saveActiveUser(customerUser);
    setActiveUser(customerUser);
    setCurrentView('pos');
    showToast('গ্রাহক স্টোর ভিউ মোডে প্রবেশ করা হয়েছে।', 'info');
  };

  // ৩. গুগল শিট API-এর সাথে ব্যাকগ্রাউন্ড ডাটা সিঙ্ক ফাংশন (Non-Blocking SWR Pattern)
  const handleSync = useCallback(async (manual = true, targetApiUrl = null) => {
    let effectiveApiUrl = (targetApiUrl || settings.apiUrl || DEFAULT_APPS_SCRIPT_URL || '').trim();
    if (!effectiveApiUrl) {
      effectiveApiUrl = DEFAULT_APPS_SCRIPT_URL;
    }

    // শুধুমাত্র ম্যানুয়াল সিঙ্কে স্পিনার দেখান, ব্যাকগ্রাউন্ড অটো-সিঙ্কে ইউজার ইন্টারফেস স্বাভাবিক থাকবে
    if (manual) {
      setSyncStatus('syncing');
    }

    // অফলাইন কিউতে জমে থাকা সমস্ত পেন্ডিং অপারেশন ক্লাউড ফেচের আগে পুশ করা
    try {
      const pendingQueue = getOfflineQueue();
      if (Array.isArray(pendingQueue) && pendingQueue.length > 0) {
        const remainingQueue = [];
        for (const item of pendingQueue) {
          if (!item || !item._queueType) continue;
          try {
            let res = null;
            switch (item._queueType) {
              case 'CUSTOMER_PAYMENT':
                res = await postRecordCustomerPayment(effectiveApiUrl, item.payload);
                break;
              case 'CUSTOMER_DUE':
                res = await postAddCustomerDue(effectiveApiUrl, item.payload);
                break;
              case 'CREDIT_LIMIT':
                res = await postUpdateCustomerCreditLimit(
                  effectiveApiUrl,
                  item.payload?.customerId,
                  item.payload?.creditLimit,
                  item.payload?.customerPhone
                );
                break;
              case 'CREATE_ORDER':
                res = await postCreateOrder(effectiveApiUrl, item.payload);
                break;
              case 'UPDATE_ORDER_STATUS':
                res = await postUpdateOrderStatus(effectiveApiUrl, item.payload);
                break;
              case 'DELETE_ORDER':
                res = await postDeleteOrder(effectiveApiUrl, item.payload?.orderId);
                break;
              case 'SAVE_EXPENSE':
                res = await postSaveExpense(effectiveApiUrl, item.payload);
                break;
              case 'SAVE_DAILY_SALE':
                res = await postSaveDailySale(effectiveApiUrl, item.payload);
                break;
              case 'DELETE_DAILY_SALE':
                res = await postDeleteDailySale(effectiveApiUrl, item.payload?.dailySaleId);
                break;
              case 'SAVE_BANK_ACCOUNT':
                res = await postAddBankAccount(effectiveApiUrl, item.payload);
                break;
              case 'UPDATE_BANK_ACCOUNT':
                res = await postUpdateBankAccount(
                  effectiveApiUrl,
                  item.payload?.accountId,
                  item.payload?.updateData || {}
                );
                break;
              case 'DELETE_BANK_ACCOUNT':
                res = await postDeleteBankAccount(
                  effectiveApiUrl,
                  item.payload?.accountId,
                  item.payload?.options || {}
                );
                break;
              case 'SAVE_BANK_TX':
                res = await postSaveBankTransaction(effectiveApiUrl, item.payload);
                break;
              case 'DELETE_BANK_TX':
                res = await postDeleteBankTransaction(
                  effectiveApiUrl,
                  item.payload?.transactionId,
                  item.payload?.options || {}
                );
                break;
              case 'SAVE_TAILORING_ORDER':
                res = await postSaveTailoringOrder(effectiveApiUrl, item.payload);
                break;
              case 'DELETE_TAILORING_ORDER':
                res = await postDeleteTailoringOrder(effectiveApiUrl, item.payload?.orderId);
                break;
              case 'SAVE_FABRIC_WASTAGE':
                res = await postSaveFabricWastage(effectiveApiUrl, item.payload);
                break;
              case 'DELETE_FABRIC_WASTAGE':
                res = await postDeleteFabricWastage(effectiveApiUrl, item.payload?.wastageId);
                break;
              case 'ADD_USER':
                res = await postAddUser(effectiveApiUrl, item.payload);
                break;
              case 'UPDATE_USER':
                res = await postUpdateUser(effectiveApiUrl, item.payload);
                break;
              case 'DELETE_USER':
                res = await postDeleteUser(effectiveApiUrl, item.payload?.userId);
                break;
              case 'CLOCK_IN_STAFF':
                res = await postClockInStaff(effectiveApiUrl, item.payload);
                break;
              case 'CLOCK_OUT_STAFF':
                res = await postClockOutStaff(effectiveApiUrl, item.payload);
                break;
              default:
                remainingQueue.push(item);
                continue;
            }
            if (!res || (!res.success && res.offline)) {
              remainingQueue.push(item);
            }
          } catch {
            remainingQueue.push(item);
          }
        }
        saveOfflineQueue(remainingQueue);
      }
    } catch {}

    let data = null;
    try {
      data = await fetchInitialData(effectiveApiUrl, manual);
    } catch (err) {
      console.warn('Initial sync failed with URL:', effectiveApiUrl, err);
      // যদি সংরক্ষিত বা কাস্টম URL কোনো কারণে ফেইল করে, কিন্তু DEFAULT_APPS_SCRIPT_URL ভিন্ন হয়,
      // তাহলে স্বয়ংক্রিয়ভাবে ডিফল্ট অফিসিয়াল লাইভ ব্যাকএন্ড দিয়ে রিকভারি করার চেষ্টা করুন
      if (effectiveApiUrl !== DEFAULT_APPS_SCRIPT_URL && DEFAULT_APPS_SCRIPT_URL) {
        try {
          console.info('Attempting fallback to DEFAULT_APPS_SCRIPT_URL...');
          data = await fetchInitialData(DEFAULT_APPS_SCRIPT_URL, manual);
          effectiveApiUrl = DEFAULT_APPS_SCRIPT_URL;
        } catch (fallbackErr) {
          if (manual) {
            setSyncStatus('offline');
            showToast(getFriendlyErrorMessage(err, 'সিঙ্ক ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
          }
          return;
        }
      } else {
        if (manual) {
          setSyncStatus('offline');
          showToast(getFriendlyErrorMessage(err, 'সিঙ্ক ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
        }
        return;
      }
    }

    try {
      // সেটিংস আপডেট (গুগল শিট থেকে আসল সেটিংস সংরক্ষণ ও ডামি ডাটা প্রতিরোধ)
      if (data && data.settings) {
        let incoming = data.settings;
        if (Array.isArray(incoming)) {
          incoming = incoming.find(s => s && (extractLogoFromObject(s) || s.StoreName)) || incoming[0] || {};
        }
        const cleanIncoming = sanitizeSettings(incoming);
        const resolvedApiUrl = (cleanIncoming.apiUrl || cleanIncoming.ApiUrl || effectiveApiUrl || DEFAULT_APPS_SCRIPT_URL || '').trim();

        const mergedSettings = {
          ...settings,
          ...cleanIncoming,
          apiUrl: resolvedApiUrl,
          ApiUrl: resolvedApiUrl,
        };

        if (cleanIncoming.LogoUrl) {
          mergedSettings.LogoUrl = cleanIncoming.LogoUrl;
          mergedSettings.logoUrl = cleanIncoming.LogoUrl;
        } else if (settings.LogoUrl) {
          mergedSettings.LogoUrl = settings.LogoUrl;
          mergedSettings.logoUrl = settings.LogoUrl;
        }

        if (cleanIncoming.StoreName) mergedSettings.StoreName = cleanIncoming.StoreName;
        if (cleanIncoming.Address) mergedSettings.Address = cleanIncoming.Address;
        if (cleanIncoming.Phone) mergedSettings.Phone = cleanIncoming.Phone;
        if (cleanIncoming.Email) mergedSettings.Email = cleanIncoming.Email;
        if (cleanIncoming.ReceiptFooter) mergedSettings.ReceiptFooter = cleanIncoming.ReceiptFooter;

        setSettings(mergedSettings);
        saveLocalSettings(mergedSettings);
      }

      // প্রোডাক্টস আপডেট (শুধুমাত্র আসল শিট পণ্য লোড হবে, ডেমো পণ্য বর্জিত)
      if (data && data.products && Array.isArray(data.products)) {
        const cleanList = data.products
          .filter(p => !isDemoProduct(p))
          .map(normalizeProduct)
          .filter(Boolean);

        // স্মার্ট প্রটেকশন: শিট রেসপন্সে যদি কোনো কারণে ইনকামিং ভ্যারিয়েন্ট স্টক ০ থাকে কিন্তু লোকাল স্টেটে সঠিক স্টক থাকে
        setProducts(prevProducts => {
          const currentList = Array.isArray(prevProducts) && prevProducts.length > 0 ? prevProducts : products;
          const merged = cleanList.map(incomingP => {
            const localP = currentList.find(lp => String(lp.ProductID || '').trim() === String(incomingP.ProductID || '').trim());
            if (!localP) return incomingP;

            let resolvedP = incomingP;

            const inVarGodown = (incomingP.Variants || []).reduce((s, v) => s + (Number(v.GodownStock) || 0), 0);
            const localVarGodown = (localP.Variants || []).reduce((s, v) => s + (Number(v.GodownStock) || 0), 0);

            if (localVarGodown > 0 && inVarGodown === 0 && Number(incomingP.GodownStock || 0) > 0) {
              resolvedP = {
                ...resolvedP,
                Variants: localP.Variants,
                VariantsJSON: localP.VariantsJSON || JSON.stringify(localP.Variants),
                variantsJSON: localP.variantsJSON || JSON.stringify(localP.Variants)
              };
            }

            // পরিমাপক একক (থান/গজ) স্মার্ট প্রটেকশন: লোকাল স্টেটে প্রোডাক্টের একক থান/গজ থাকলে শিট থেকে বাগবশত Pcs আসলে লোকাল একক অক্ষুণ্ণ রাখা
            const isLocalThan = /than|থান/i.test(String(localP.Unit || localP.unit || '')) || Number(localP.YardsPerThan || localP.yardsPerThan || 0) > 0;
            const isIncomingPcs = /^(pcs|pc|piece|পিস)$/i.test(String(incomingP.Unit || incomingP.unit || '')) && Number(incomingP.YardsPerThan || incomingP.yardsPerThan || 0) === 0;

            if (isLocalThan && isIncomingPcs) {
              const safeYpt = Number(localP.YardsPerThan || localP.yardsPerThan || 25);
              const safeTotThan = Number(localP.TotalThan || localP.totalThan || localP.ThanCount || (Number(resolvedP.GodownStock || 0) + Number(resolvedP.StockQuantity || 0)));
              resolvedP = {
                ...resolvedP,
                Unit: localP.Unit || 'থান',
                unit: localP.unit || 'থান',
                YardsPerThan: safeYpt,
                yardsPerThan: safeYpt,
                ThanCount: safeTotThan,
                thanCount: safeTotThan,
                TotalThan: safeTotThan,
                totalThan: safeTotThan,
                TotalYards: safeTotThan * safeYpt,
                totalYards: safeTotThan * safeYpt,
              };
            }

            return resolvedP;
          });
          saveLocalProducts(merged);
          return merged;
        });
      }

      // ক্যাটাগরি আপডেট
      if (data && data.categories && Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
        saveLocalCategories(data.categories);
      }

      // পরিমাপক একক (Units) আপডেট
      if (data && data.units && Array.isArray(data.units) && data.units.length > 0) {
        const mergedUnits = saveLocalUnits(data.units) || data.units;
        setUnits(mergedUnits);
      }

      // ভ্যারিয়েন্ট অপশন (Variants) আপডেট
      if (data && data.variants && Array.isArray(data.variants) && data.variants.length > 0) {
        setVariantAttributes(data.variants);
        saveLocalVariants(data.variants);
      }

      // সেলস হিস্ট্রি আপডেট (গুগল শিট থেকে ক্লাউড ডাটা)
      if (data && data.sales && Array.isArray(data.sales) && data.sales.length > 0) {
        setSalesHistory(data.sales);
        saveLocalSalesHistory(data.sales);
      }

      // কাস্টমার ডাটাবেস আপডেট (গুগল শিট থেকে আসল ক্লাউড ডাটা, ডামি গ্রাহক বাদ দিয়ে)
      if (data && data.customers && Array.isArray(data.customers)) {
        const realCusts = data.customers.filter((c) => !isDummyCustomer(c));
        setCustomers(realCusts);
        saveLocalCustomers(realCusts);
      }

      // কুপন ডাটাবেস আপডেট (গুগল শিট থেকে আসল ক্লাউড ডাটা)
      if (data && data.coupons && Array.isArray(data.coupons)) {
        setCoupons(data.coupons);
        saveLocalCoupons(data.coupons);
      }

      // ব্যবহারকারী ডাটাবেস আপডেট (পেন্ডিং অফলাইন ইউজার-কিউ সুরক্ষিত রেখে ও activeUser লাইভ রিফ্রেশসহ)
      if (data && data.users && Array.isArray(data.users) && data.users.length > 0) {
        const pendingUserOps = getOfflineQueue().filter((q) =>
          q && ['ADD_USER', 'UPDATE_USER', 'DELETE_USER'].includes(q._queueType)
        );
        const pendingDeleteIds = new Set(
          pendingUserOps.filter((q) => q._queueType === 'DELETE_USER').map((q) => String(q.payload?.userId || '').trim())
        );
        const localUsersBeforeSync = getLocalUsers();
        let mergedUsers = data.users.filter((u) => !pendingDeleteIds.has(String(u.UserID || '').trim()));

        pendingUserOps.forEach((op) => {
          const opId = String(op.payload?.userId || op.payload?.UserID || '').trim();
          if (!opId) return;
          const localMatch = localUsersBeforeSync.find((lu) => String(lu.UserID || '').trim() === opId);
          if (op._queueType === 'ADD_USER' && localMatch && !mergedUsers.some((u) => String(u.UserID || '').trim() === opId)) {
            mergedUsers.push(localMatch);
          } else if (op._queueType === 'UPDATE_USER' && localMatch) {
            mergedUsers = mergedUsers.map((u) => (String(u.UserID || '').trim() === opId ? { ...u, ...localMatch } : u));
          }
        });

        mergedUsers = mergedUsers.map(normalizeUserRecord).filter(Boolean);
        setUsers(mergedUsers);
        saveLocalUsers(mergedUsers);

        // বর্তমানে লগইন করা activeUser সেশন লাইভ রিফ্রেশ ও Inactive হলে ফোর্স-লগআউট
        const curActive = getActiveUser();
        if (curActive && curActive.Role && curActive.UserID !== 'USER-GUEST' && curActive.UserID !== 'GUEST-CUSTOMER') {
          const matchedRemote = findMatchingUser(mergedUsers, curActive);
          if (matchedRemote) {
            if (String(matchedRemote.Status || 'Active').trim().toLowerCase() === 'inactive') {
              const guest = logoutUser();
              setActiveUser(guest);
              setIsPinAuthorizedSession(false);
              setCurrentView('pos');
              setIsAuthModalOpen(true);
              showToast('অ্যাডমিন আপনার অ্যাকাউন্টটি নিষ্ক্রিয় করেছেন।', 'warning');
            } else {
              const resolvedUserId = String(matchedRemote.UserID || '').trim() || String(curActive.UserID || '').trim();
              const refreshedActive = normalizeUserRecord({
                ...curActive,
                ...matchedRemote,
                UserID: resolvedUserId,
              });
              saveActiveUser(refreshedActive);
              setActiveUser(refreshedActive);
            }
          } else if (curActive.Role !== 'Customer') {
            const guest = logoutUser();
            setActiveUser(guest);
            setIsPinAuthorizedSession(false);
            setCurrentView('pos');
            setIsAuthModalOpen(true);
            showToast('আপনার স্টাফ অ্যাকাউন্টটি সিস্টেম থেকে সরানো হয়েছে।', 'warning');
          }
        }
      }

      // ডিজিটাল হাজিরা ডাটাবেস আপডেট (গুগল শিট Attendance ট্যাব থেকে ক্লাউড ডাটা)
      if (data && data.attendance && Array.isArray(data.attendance)) {
        setStaffAttendance(syncAttendanceWithRemote(data.attendance));
      }

      // কাস্টমার লেজার ডাটাবেস আপডেট (গুগল শিট CustomerLedger ট্যাব থেকে ক্লাউড ডাটা)
      if (data && data.customerLedger && Array.isArray(data.customerLedger)) {
        setCustomerLedger(data.customerLedger);
        saveLocalCustomerLedger(data.customerLedger);
      }

      // অসম্পূর্ণ কার্ট ডাটাবেস আপডেট (গুগল শিট AbandonedCarts ট্যাব থেকে ক্লাউড ডাটা)
      if (data && data.abandonedCarts && Array.isArray(data.abandonedCarts)) {
        setAbandonedCarts(data.abandonedCarts);
        saveLocalAbandonedCarts(data.abandonedCarts);
      }

      // ফেজ ৪: সাপ্লায়ার ও ভেন্ডর ডাটাবেস আপডেট (গুগল শিট Suppliers ট্যাব)
      if (data && data.suppliers && Array.isArray(data.suppliers)) {
        setSuppliers(data.suppliers);
        saveLocalSuppliers(data.suppliers);
      }

      // ফেজ ৪: পারচেজ অর্ডার ডাটাবেস আপডেট (গুগল শিট PurchaseOrders ট্যাব)
      if (data && data.purchaseOrders && Array.isArray(data.purchaseOrders)) {
        setPurchaseOrders(data.purchaseOrders);
        saveLocalPurchaseOrders(data.purchaseOrders);
      }

      // ফেজ ৪: সাপ্লায়ার লেজার ডাটাবেস আপডেট (গুগল শিট SupplierLedger ট্যাব)
      if (data && data.supplierLedger && Array.isArray(data.supplierLedger)) {
        setSupplierLedger(data.supplierLedger);
        saveLocalSupplierLedger(data.supplierLedger);
      }

      // ফেজ ৫: খরচের খাতা ডাটাবেস আপডেট (গুগল শিট Expenses ট্যাব)
      if (data && data.expenses && Array.isArray(data.expenses)) {
        setExpenses(data.expenses);
        saveLocalExpenses(data.expenses);
      }

      // দৈনিক বিক্রির খাতা ডাটাবেস আপডেট (গুগল শিট DailySales ট্যাব, পেন্ডিং অফলাইন কিউ সুরক্ষাসহ)
      if (data && Array.isArray(data.dailySales)) {
        const pendingDailySalesOps = getOfflineQueue().filter((q) =>
          q && ['SAVE_DAILY_SALE', 'DELETE_DAILY_SALE'].includes(q._queueType)
        );
        const pendingDeleteDsIds = new Set(
          pendingDailySalesOps
            .filter((q) => q._queueType === 'DELETE_DAILY_SALE')
            .map((q) => String(q.payload?.dailySaleId || '').trim())
        );
        const localDailySalesBeforeSync = getLocalDailySales();
        let mergedDailySales = data.dailySales.filter(
          (ds) => !pendingDeleteDsIds.has(String(ds.DailySaleID || '').trim())
        );
        pendingDailySalesOps.forEach((op) => {
          if (op._queueType !== 'SAVE_DAILY_SALE') return;
          const dsId = String(op.payload?.DailySaleID || op.payload?.dailySaleId || '').trim();
          if (!dsId) return;
          const localMatch = localDailySalesBeforeSync.find(
            (lds) => String(lds.DailySaleID || '').trim() === dsId
          );
          if (!localMatch) return;
          const idx = mergedDailySales.findIndex((ds) => String(ds.DailySaleID || '').trim() === dsId);
          if (idx >= 0) {
            mergedDailySales[idx] = { ...mergedDailySales[idx], ...localMatch };
          } else {
            mergedDailySales.unshift(localMatch);
          }
        });
        saveLocalDailySales(mergedDailySales);
        setDailySales(getLocalDailySales());
      }

      // ফেজ ৫: ক্যাশ রেজিস্টার ডাটাবেস আপডেট (গুগল শিট CashRegister ট্যাব)
      if (data && data.cashRegisters && Array.isArray(data.cashRegisters)) {
        setCashRegisters(data.cashRegisters);
        saveLocalCashRegisters(data.cashRegisters);
        const openSession = data.cashRegisters.find(r => String(r.Status || '').trim().toLowerCase() === 'open');
        setActiveRegister(openSession || null);
        saveActiveCashRegister(openSession || null);
      }

      // ফেজ ৫: অডিট ট্রেইল ডাটাবেস আপডেট (গুগল শিট AuditLogs ট্যাব)
      if (data && data.auditLogs && Array.isArray(data.auditLogs)) {
        setAuditLogs(data.auditLogs);
        saveLocalAuditLogs(data.auditLogs);
      }

      // ফেজ ৭: পণ্য বিক্রয় রিটার্ন ও ভাউচার ডাটাবেস আপডেট (গুগল শিট SalesReturns ট্যাব)
      if (data && data.salesReturns && Array.isArray(data.salesReturns)) {
        setSalesReturns(data.salesReturns);
        saveLocalSalesReturns(data.salesReturns);
      }

      // ফেজ ৭: স্টক ট্রান্সফার চালান ডাটাবেস আপডেট (গুগল শিট StockTransfers ট্যাব)
      if (data && data.stockTransfers && Array.isArray(data.stockTransfers)) {
        setStockTransfers(data.stockTransfers);
        saveLocalStockTransfers(data.stockTransfers);
      }

      // ওমনিচ্যানেল অর্ডার ডাটাবেস সেফ মার্জ সিঙ্ক (Orders ট্যাব)
      if (data && Array.isArray(data.orders)) {
        const remoteOrders = data.orders;
        const remoteOrderIds = new Set(remoteOrders.map(o => String(o.OrderID || '').trim().toLowerCase()));
        const localOrders = getLocalOrders();
        const localOnlyOrders = localOrders.filter(o => {
          const oid = String(o.OrderID || '').trim().toLowerCase();
          return oid && !remoteOrderIds.has(oid) && (o.OrderSource === 'In-Store / POS' || getOfflineQueue().some(q => q?.payload?.OrderID === o.OrderID));
        });
        const mergedOrders = [...localOnlyOrders, ...remoteOrders];
        saveLocalOrders(mergedOrders);
        setOrders(getLocalOrders());
      }

      // মাসিক P&L স্টেটমেন্ট সিঙ্ক (MonthlyPnL ট্যাব)
      if (data && Array.isArray(data.monthlyPnL) && data.monthlyPnL.length > 0) {
        saveLocalMonthlyPnL(data.monthlyPnL);
      }

      // ব্যাংক অ্যাকাউন্ট ও পাসবুক সিঙ্ক (ডামি বাদ দিয়ে আসল লোকাল ডাটা নিরাপদে মাইগ্রেট সহ)
      if (data && Array.isArray(data.bankAccounts)) {
        const localTx = getLocalBankTransactions();
        const localRealAccounts = getLocalBankAccounts().filter(a => !isUntouchedDummyBankAccount(a, localTx));
        const remoteAccIds = new Set(data.bankAccounts.map(a => String(a.AccountID || '').trim()));
        const unpushedLocalAccs = localRealAccounts.filter(a => !remoteAccIds.has(String(a.AccountID || '').trim()));
        if (unpushedLocalAccs.length > 0) {
          unpushedLocalAccs.forEach(acc => {
            postAddBankAccount(effectiveApiUrl, { ...acc, skipOpeningTx: true }).catch(() => {});
          });
        }
        const mergedAccounts = [...data.bankAccounts, ...unpushedLocalAccs];
        saveLocalBankAccounts(mergedAccounts);
        setBankAccounts(getLocalBankAccounts());
      }

      if (data && Array.isArray(data.bankTransactions)) {
        const localTx = getLocalBankTransactions();
        const remoteTxIds = new Set(data.bankTransactions.map(t => String(t.TransactionID || '').trim()));
        const unpushedLocalTx = localTx.filter(t => t.TransactionID && !remoteTxIds.has(String(t.TransactionID).trim()));
        const mergedTx = [...unpushedLocalTx, ...data.bankTransactions];
        saveLocalBankTransactions(mergedTx);
        setBankTransactions(mergedTx);
      }

      // টেইলারিং অর্ডার ও কারিগর সিঙ্ক (লোকাল-টু-ক্লাউড সেফ মাইগ্রেশন সহ)
      if (data && Array.isArray(data.tailoringOrders)) {
        const localTailoring = getLocalTailoringOrders();
        const remoteIds = new Set(data.tailoringOrders.map(o => String(o.OrderID || '').trim()));
        const unpushed = localTailoring.filter(o => o.OrderID && !remoteIds.has(String(o.OrderID).trim()));
        if (unpushed.length > 0) {
          unpushed.forEach(o => postSaveTailoringOrder(effectiveApiUrl, o).catch(() => {}));
        }
        const mergedTailoring = [...unpushed, ...data.tailoringOrders];
        saveLocalTailoringOrders(mergedTailoring);
        setTailoringOrders(getLocalTailoringOrders());
      }

      if (data && Array.isArray(data.tailorMasters)) {
        const localMasters = getLocalTailorMasters();
        const remoteMasterIds = new Set(data.tailorMasters.map(m => String(m.TailorID || '').trim()));
        const unpushedMasters = localMasters.filter(m => m.TailorID && !remoteMasterIds.has(String(m.TailorID).trim()));
        if (unpushedMasters.length > 0) {
          unpushedMasters.forEach(m => postSaveTailorMaster(effectiveApiUrl, m).catch(() => {}));
        }
        const mergedMasters = [...data.tailorMasters, ...unpushedMasters];
        saveLocalTailorMasters(mergedMasters);
        setTailorMasters(mergedMasters);
      }

      // ফ্যাব্রিক ওয়েস্টেজ সিঙ্ক (লোকাল-টু-ক্লাউড সেফ মাইগ্রেশন সহ)
      if (data && Array.isArray(data.fabricWastage)) {
        const localWastage = getLocalFabricWastage();
        const remoteWastageIds = new Set(data.fabricWastage.map(w => String(w.WastageID || '').trim()));
        const unpushedWastage = localWastage.filter(w => w.WastageID && !remoteWastageIds.has(String(w.WastageID).trim()));
        if (unpushedWastage.length > 0) {
          unpushedWastage.forEach(w => postSaveFabricWastage(effectiveApiUrl, w).catch(() => {}));
        }
        const mergedWastage = [...unpushedWastage, ...data.fabricWastage];
        saveLocalFabricWastage(mergedWastage);
        setFabricWastageList(mergedWastage);
      }

      // ক্যাম্পেইন হিস্ট্রি সিঙ্ক
      if (data && Array.isArray(data.campaigns)) {
        const localCamps = getLocalCampaigns();
        const remoteCampIds = new Set(data.campaigns.map(c => String(c.CampaignID || '').trim()));
        const unpushedCamps = localCamps.filter(c => c.CampaignID && !remoteCampIds.has(String(c.CampaignID).trim()));
        saveLocalCampaigns([...unpushedCamps, ...data.campaigns]);
      }

      // পুনরাবৃত্ত বিল, খরচ বাজেট ও কাস্টম খাত সিঙ্ক
      if (data && Array.isArray(data.recurringBills)) {
        const localBills = getLocalRecurringBills();
        if (data.recurringBills.length > 0) {
          saveLocalRecurringBills(data.recurringBills);
        } else if (localBills.length > 0) {
          postSaveRecurringBills(effectiveApiUrl, localBills, false).catch(() => {});
        }
      }

      if (data && Array.isArray(data.expenseBudgets) && data.expenseBudgets.length > 0) {
        const budgetMap = {};
        data.expenseBudgets.forEach(row => {
          if (row.Category) budgetMap[row.Category] = Number(row.BudgetAmount) || 0;
        });
        saveLocalExpenseBudgets(budgetMap);
      }

      if (data && Array.isArray(data.customExpenseCategories) && data.customExpenseCategories.length > 0) {
        saveLocalCustomExpenseCategories(data.customExpenseCategories);
      }

      setSyncStatus('online');
      if (manual) {
        showToast('গুগল শিট ডাটাবেসের সাথে সফলভাবে সিঙ্ক সম্পন্ন হয়েছে!', 'success');
      }
    } catch (parseErr) {
      console.error('Error processing synced data:', parseErr);
      setSyncStatus('online');
    }
  }, [settings]);

  // সেলস ডাটা সরাসরি ক্লাউড থেকে রিফ্রেশ করার হ্যান্ডলার
  const handleRefreshSales = async () => {
    if (!settings.apiUrl || !settings.apiUrl.trim()) {
      showToast('API URL কনফিগার করা নেই। Settings এ গিয়ে URL দিন।', 'warning');
      return;
    }
    try {
      const freshSales = await fetchSalesHistory(settings.apiUrl, 1000);
      if (Array.isArray(freshSales) && freshSales.length > 0) {
        setSalesHistory(freshSales);
        saveLocalSalesHistory(freshSales);
        showToast(`গুগল শিট থেকে ${freshSales.length} টি বিক্রয় রেকর্ড সিঙ্ক হয়েছে!`, 'success');
      } else {
        showToast('কোনো নতুন বিক্রয় ডাটা পাওয়া যায়নি।', 'info');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'সেলস সিঙ্ক ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // কাস্টমার ডাটা সরাসরি ক্লাউড শিট থেকে রিফ্রেশ করার হ্যান্ডলার
  const handleRefreshCustomers = async () => {
    if (!settings.apiUrl || !settings.apiUrl.trim()) {
      showToast('API URL কনফিগার করা নেই। Settings এ গিয়ে URL দিন।', 'warning');
      return;
    }
    try {
      const freshCustomers = await fetchCustomers(settings.apiUrl);
      const realCusts = (freshCustomers || []).filter((c) => !isDummyCustomer(c));
      setCustomers(realCusts);
      saveLocalCustomers(realCusts);
      showToast(`গুগল শিট থেকে ${realCusts.length} জন গ্রাহক ডাটা সিঙ্ক হয়েছে!`, 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'গ্রাহক ডাটা সিঙ্ক ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ব্যবহারকারী ডাটা সরাসরি ক্লাউড শিট থেকে রিফ্রেশ করার হ্যান্ডলার
  const handleRefreshUsers = async () => {
    if (!settings.apiUrl || !settings.apiUrl.trim()) {
      showToast('API URL কনফিগার করা নেই। Settings এ গিয়ে URL দিন।', 'warning');
      return;
    }
    try {
      const freshUsers = await fetchUsers(settings.apiUrl);
      if (Array.isArray(freshUsers)) {
        const normalizedUsers = freshUsers.map(normalizeUserRecord).filter(Boolean);
        setUsers(normalizedUsers);
        saveLocalUsers(normalizedUsers);
        const curActive = getActiveUser();
        if (curActive && curActive.Role && curActive.UserID !== 'USER-GUEST' && curActive.UserID !== 'GUEST-CUSTOMER') {
          const matched = findMatchingUser(normalizedUsers, curActive);
          if (matched && String(matched.Status || 'Active').trim().toLowerCase() !== 'inactive') {
            const resolvedUserId = String(matched.UserID || '').trim() || String(curActive.UserID || '').trim();
            const refreshedActive = normalizeUserRecord({ ...curActive, ...matched, UserID: resolvedUserId });
            saveActiveUser(refreshedActive);
            setActiveUser(refreshedActive);
          }
        }
        showToast(`গুগল শিট থেকে ${normalizedUsers.length} জন ব্যবহারকারীর তথ্য সিঙ্ক হয়েছে!`, 'success');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'ইউজার ডাটা সিঙ্ক ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // কম্পোনেন্ট মাউন্ট হলে স্বয়ংক্রিয় ব্যাকগ্রাউন্ড সিঙ্ক ও ডেমো ডাটা পরিষ্কারকরণ
  useEffect(() => {
    const cleanReal = clearDemoData();
    setProducts(cleanReal);
    const cleanCustomers = clearDemoCustomers();
    setCustomers(Array.isArray(cleanCustomers) ? cleanCustomers : []);
    const targetUrl = (settings.apiUrl || DEFAULT_APPS_SCRIPT_URL || '').trim();
    if (targetUrl) {
      handleSync(true, targetUrl);
    }
  }, [settings.apiUrl]);

  // সেশন রিস্টোর (F5/নতুন দিনে): আগের দিন লগইন থাকা স্টাফের আজকের হাজিরা না থাকলে স্বয়ংক্রিয় Clock-In
  useEffect(() => {
    if (syncStatus === 'syncing') return;
    if (!isStaffUser(activeUser)) return;
    ensureTodayAutoClockIn(activeUser, 'নতুন দিনের স্বয়ংক্রিয় সেশন হাজিরা').catch(() => {});
  }, [activeUser?.UserID, syncStatus, ensureTodayAutoClockIn]);

  // কার্ট পরিবর্তন হলে লোকাল স্টোরেজে সংরক্ষণ
  useEffect(() => {
    saveLocalCart(cart);
  }, [cart]);

  // GAP 10: হোল্ড করা অর্ডার দীর্ঘসময় (২ ঘণ্টার বেশি) থাকলে স্বয়ংক্রিয়ভাবে অসম্পূর্ণ কার্টে স্থানান্তর
  useEffect(() => {
    const checkHeldCartTimeout = () => {
      const currentHeld = getLocalHeldCarts();
      if (!Array.isArray(currentHeld) || currentHeld.length === 0) return;
      const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
      const now = Date.now();

      currentHeld.forEach((hCart) => {
        const heldTime = new Date(hCart.createdAt || hCart.timestamp || now).getTime();
        if (now - heldTime > TWO_HOURS_MS) {
          handleMoveHeldCartToAbandoned(hCart.id);
        }
      });
    };

    checkHeldCartTimeout();
    const interval = setInterval(checkHeldCartTimeout, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [heldCarts]);

  // ফেজ ১: সাউন্ড এফেক্ট টগল হ্যান্ডলার
  const handleToggleSound = () => {
    const nextState = !isSoundActive;
    setIsSoundActive(nextState);
    setSoundEnabled(nextState);
    if (nextState) {
      playBarcodeBeep();
      showToast('সাউন্ড ইফেক্ট অন করা হয়েছে।', 'info');
    } else {
      showToast('সাউন্ড ইফেক্ট মিউট করা হয়েছে।', 'info');
    }
  };

  // অফলাইন কিউ গণনা আপডেট রাখা
  useEffect(() => {
    try {
      const q = getOfflineQueue();
      setOfflinePendingCount(Array.isArray(q) ? q.length : 0);
    } catch {
      setOfflinePendingCount(0);
    }
  }, [syncStatus, products, orders, salesHistory, expenses]);

  // ফেজ ১: গ্লোবাল পিওএস কিবোর্ড শর্টকাট ইঞ্জিন (hooks/useGlobalShortcuts.js)
  useGlobalShortcuts({
    currentView,
    cart,
    modalClosers: [
      { isOpen: isCommandPaletteOpen, close: () => setIsCommandPaletteOpen(false) },
      { isOpen: isWholesaleModalOpen, close: () => setIsWholesaleModalOpen(false) },
      { isOpen: isShortcutsModalOpen, close: () => setIsShortcutsModalOpen(false) },
      { isOpen: isHeldCartsModalOpen, close: () => setIsHeldCartsModalOpen(false) },
      { isOpen: isInvoiceModalOpen, close: () => setIsInvoiceModalOpen(false) },
      { isOpen: Boolean(fabricCutProduct), close: () => setFabricCutProduct(null) },
      { isOpen: isTailoringModalOpen, close: () => setIsTailoringModalOpen(false) },
      { isOpen: isFabricWastageModalOpen, close: () => setIsFabricWastageModalOpen(false) },
      { isOpen: isCalculatorOpen, close: () => setIsCalculatorOpen(false) },
      { isOpen: isPosQuickExpenseModalOpen, close: () => setIsPosQuickExpenseModalOpen(false) },
      { isOpen: isCartDrawerOpen, close: () => setIsCartDrawerOpen(false) },
      {
        isOpen: isEditProductModalOpen,
        close: () => {
          setIsEditProductModalOpen(false);
          setSelectedProductForEdit(null);
        },
      },
      { isOpen: isProductModalOpen, close: () => setIsProductModalOpen(false) },
      { isOpen: isSettingsModalOpen, close: () => setIsSettingsModalOpen(false) },
      { isOpen: isMobileSidebarOpen, close: () => setIsMobileSidebarOpen(false) },
      {
        isOpen: isProductDetailsOpen,
        close: () => {
          setIsProductDetailsOpen(false);
          setSelectedProductForDetails(null);
        },
      },
      { isOpen: isAuthModalOpen, close: () => setIsAuthModalOpen(false) },
      { isOpen: isInvoiceLookupOpen, close: () => setIsInvoiceLookupOpen(false) },
      {
        isOpen: isLogoutConfirmModalOpen,
        close: () => {
          setIsLogoutConfirmModalOpen(false);
          setPendingLogoutShift(null);
        },
      },
    ],
    onToggleShortcutsModal: () => setIsShortcutsModalOpen((prev) => !prev),
    onToggleQuickExpense: () => handleSecureOpenModal('quick_expense', () => setIsPosQuickExpenseModalOpen((prev) => !prev), 'কুইক খরচ এন্ট্রি করতে'),
    onToggleCalculator: () => setIsCalculatorOpen((prev) => !prev),
    onFocusPosSearch: () => {
      handleSecureNavigate('pos');
      setTimeout(() => {
        const el = document.getElementById('pos-product-search-input');
        if (el) {
          el.focus();
          el.select();
        }
      }, 50);
    },
    onHoldCart: () => handleHoldCurrentCart(),
    onToggleHeldCarts: () => handleSecureOpenModal('held_carts', () => setIsHeldCartsModalOpen((prev) => !prev), 'হোল্ড কার্ট দেখতে'),
    onOpenBarcode: () => handleSecureOpenModal('barcode', () => {
      setCurrentView('pos');
      setIsBarcodeModalOpen(true);
    }, 'বারকোড প্রিন্ট করতে'),
    onOpenTailoring: () => handleSecureOpenModal('tailoring', () => {
      setTailoringPreloadData(null);
      setCurrentView('tailoring');
      setIsTailoringModalOpen(true);
    }, 'টেইলারিং ও মাপ খুলতে'),
    onOpenCartFocusCoupon: () => {
      setCurrentView('cart');
      setTimeout(() => {
        const el = document.getElementById('pos-coupon-discount-input');
        if (el) {
          el.focus();
          el.select();
        }
      }, 50);
    },
    onGoToCheckout: () => setCurrentView('checkout'),
    onEmptyCheckoutWarn: () => {
      showToast('চেকআউটে যেতে কার্টে পণ্য যোগ করুন!', 'warning');
      playWarningBeep();
    },
    onOpenInvoiceLookup: () => handleSecureOpenModal('invoice_lookup', () => handleOpenInvoiceLookup(''), 'ইনভয়েস লুকআপ দেখতে'),
    onToggleCommandPalette: () => setIsCommandPaletteOpen((prev) => !prev),
  });

  // ৪. কার্ট অপারেশনসমূহ (সাপোর্টস সিম্পল পণ্য, সাইজ/রং ভ্যারিয়েন্ট, গজ কাপড় থান এবং কম্বো বান্ডেল)
  const handleAddToCart = (product, qtyToAdd = 1, fromFabricModal = false) => {
    // গজ কাপড়ের ক্ষেত্রে যদি পৃথক গজ-গিরা মডাল থেকে না আসে এবং পরিমাণ সুনির্দিষ্ট না থাকে, তবে গজ-গিরা সিলেক্টর ওপেন করুন
    const isFabric = isFabricUnit(product.Unit || product.unit);
    if (isFabric && !fromFabricModal && qtyToAdd === 1) {
      setFabricCutProduct(product);
      return;
    }
    const isVariant = Boolean(product.variantId || product.VariantID || product._selectedVariant);
    const variantId = product.variantId || product.VariantID || product._selectedVariant?.VariantID || null;
    const variantName = product.variantName || (product._selectedVariant ? [product._selectedVariant.Size, product._selectedVariant.Color, product._selectedVariant.Weight, product._selectedVariant.Title].filter(Boolean).join(' / ') : '');
    const cartItemId = variantId ? `${product.ProductID}__${variantId}` : product.ProductID;

    const existingIndex = cart.findIndex((item) => {
      const itemId = item.cartItemId || (item.variantId ? `${item.productId}__${item.variantId}` : item.productId);
      return itemId === cartItemId;
    });

    const isCustomerUser = Boolean(!activeUser || activeUser.Role === 'Customer');
    const godownStock = Number(product.GodownStock || 0);
    const shopStock = Number(product.StockQuantity || 0);
    // অনলাইন কাস্টমারদের জন্য গোডাউন ও দোকান মিলিয়ে মোট স্টক প্রযোজ্য; দোকানে কাউন্টার বিক্রয়ে দোকান স্টক প্রযোজ্য
    const availableStock = isCustomerUser ? (shopStock + godownStock) : shopStock;
    const addQty = Math.max(0.001, Number(qtyToAdd) || 1);
    const displayName = `${product.ProductName}${variantName ? ` (${variantName})` : ''}`;
    const retailVal = Number(product.retailPrice !== undefined ? product.retailPrice : (product.SellingPrice || 0));
    const wholesaleVal = Number(
      product.wholesalePrice !== undefined
        ? product.wholesalePrice
        : (product._selectedVariant?.WholesalePrice !== undefined
            ? product._selectedVariant.WholesalePrice
            : (product.WholesalePrice || 0))
    );

    if (existingIndex !== -1) {
      const currentQty = cart[existingIndex].quantity;
      if (currentQty + addQty > availableStock) {
        showToast(`'${displayName}' এর পর্যাপ্ত স্টক নেই! (সর্বোচ্চ: ${availableStock})`, 'warning');
        return;
      }
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += addQty;
      updatedCart[existingIndex].retailPrice = retailVal;
      updatedCart[existingIndex].wholesalePrice = wholesaleVal;
      if (product.isBargained) {
        updatedCart[existingIndex].sellingPrice = Number(product.SellingPrice);
        updatedCart[existingIndex].isBargained = true;
        if (product.originalSellingPrice) {
          updatedCart[existingIndex].originalSellingPrice = Number(product.originalSellingPrice);
        }
      } else if (!updatedCart[existingIndex].isBargained) {
        updatedCart[existingIndex].sellingPrice =
          posPriceMode === 'wholesale' && wholesaleVal > 0 ? wholesaleVal : retailVal;
      }
      setCart(updatedCart);
      playBarcodeBeep();
      showToast(`'${displayName}' কার্টে যোগ হয়েছে (+${addQty})`, 'success');
    } else {
      if (availableStock <= 0) {
        if (!isCustomerUser && godownStock > 0) {
          showToast(`'${displayName}' দোকানে স্টক শেষ, তবে গোডাউনে ${godownStock} ${product.Unit || 'টি'} আছে। চালান করে দোকানে নিয়ে আসুন।`, 'warning');
        } else {
          showToast(`'${displayName}' স্টক শেষ!`, 'error');
        }
        playWarningBeep();
        return;
      }
      if (addQty > availableStock) {
        showToast(`'${displayName}' এর পর্যাপ্ত স্টক নেই! (সর্বোচ্চ: ${availableStock})`, 'warning');
        playWarningBeep();
        return;
      }
      const resolvedSellingPrice = product.isBargained
        ? Number(product.SellingPrice)
        : (posPriceMode === 'wholesale' && wholesaleVal > 0 ? wholesaleVal : retailVal);

      const newItem = {
        cartItemId: cartItemId,
        productId: product.ProductID,
        variantId: variantId,
        variantName: variantName,
        barcode: product.Barcode || '',
        productName: product.ProductName,
        sellingPrice: resolvedSellingPrice,
        retailPrice: retailVal,
        wholesalePrice: wholesaleVal,
        costPrice: Number(product.CostPrice) || 0,
        minSellingPrice: Number(product.MinSellingPrice !== undefined ? product.MinSellingPrice : (product.minSellingPrice || product.CostPrice || 0)),
        originalSellingPrice: Number(product.originalSellingPrice || retailVal),
        isBargained: Boolean(product.isBargained),
        stockQuantity: availableStock,
        unit: product.Unit || 'Pcs',
        quantity: addQty,
        imageUrl: product.ImageUrl || '',
        isBundle: Boolean(product.IsBundle),
        bundleItems: product.BundleItems || product.bundleItems || []
      };
      setCart([...cart, newItem]);
      playBarcodeBeep();
      showToast(`'${displayName}' কার্টে যোগ হয়েছে (+${addQty})`, 'success');
    }
  };

  const handleUpdateQuantity = (itemIdentifier, newQty) => {
    if (newQty <= 0) {
      handleRemoveItem(itemIdentifier);
      return;
    }

    const updatedCart = cart.map((item) => {
      const currentId = item.cartItemId || (item.variantId ? `${item.productId}__${item.variantId}` : item.productId);
      if (currentId === itemIdentifier || item.productId === itemIdentifier) {
        const availableStock = item.stockQuantity !== undefined ? Number(item.stockQuantity) : 9999;
        const validQty = Math.min(newQty, availableStock);
        if (newQty > availableStock) {
          showToast(`সর্বোচ্চ স্টক সীমা অতিক্রম করেছে (${availableStock})`, 'warning');
        }
        return { ...item, quantity: validQty };
      }
      return item;
    });
    setCart(updatedCart);
  };

  const handleRemoveItem = (itemIdentifier) => {
    const removedItem = cart.find((item) => {
      const currentId = item.cartItemId || (item.variantId ? `${item.productId}__${item.variantId}` : item.productId);
      return currentId === itemIdentifier || item.productId === itemIdentifier;
    });
    setCart((prev) =>
      prev.filter((item) => {
        const currentId = item.cartItemId || (item.variantId ? `${item.productId}__${item.variantId}` : item.productId);
        return currentId !== itemIdentifier && item.productId !== itemIdentifier;
      })
    );
    if (removedItem) {
      showToast(`"${removedItem.productName || 'পণ্য'}" কার্ট থেকে সরানো হয়েছে`, 'info', {
        duration: 5000,
        actionLabel: 'Undo',
        onAction: () => {
          setCart((prev) => {
            const exists = prev.some((it) => {
              const cid = it.cartItemId || (it.variantId ? `${it.productId}__${it.variantId}` : it.productId);
              return cid === itemIdentifier || it.productId === itemIdentifier;
            });
            return exists ? prev : [...prev, removedItem];
          });
        },
      });
    }
  };

  const handleClearCart = () => {
    const prevSnapshot = [...cart];
    setCart([]);
    if (prevSnapshot.length > 0) {
      showToast('কার্ট খালি করা হয়েছে', 'info', {
        duration: 5000,
        actionLabel: 'Undo',
        onAction: () => setCart(prevSnapshot),
      });
    }
  };

  // কাউন্টার অর্ডার হোল্ড হ্যান্ডলার (সিরিয়ালের পরবর্তী কাস্টমারকে বিদায় দেওয়ার জন্য)
  const handleHoldCurrentCart = (customNoteOrName) => {
    if (!cart || cart.length === 0) {
      showToast('হোল্ড করার মতো কোনো পণ্য কার্টে নেই!', 'warning');
      return null;
    }

    const holdIndex = heldCarts.length + 1;
    const newHeld = {
      id: `HOLD-${Date.now()}`,
      token: customNoteOrName || `কাস্টমার #${holdIndex}`,
      customerName: customNoteOrName || '',
      items: [...cart],
      priceMode: posPriceMode,
      discountAmount: discountAmount || 0,
      subTotal: cart.reduce((acc, it) => acc + (Number(it.sellingPrice) || 0) * (Number(it.quantity) || 0), 0),
      itemCount: cart.length,
      totalUnits: cart.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0),
      createdAt: new Date().toISOString()
    };

    const updated = [newHeld, ...heldCarts];
    setHeldCarts(updated);
    saveLocalHeldCarts(updated);

    setCart([]);
    setDiscountAmount(0);
    saveLocalCart([]);

    playHoldSound();
    showToast(`${newHeld.token} এর অর্ডার হোল্ডে রাখা হয়েছে! নতুন কাস্টমারের অর্ডার নিতে পারেন।`, 'success');
    return newHeld;
  };

  // হোল্ডকৃত অর্ডার পুনরায় সক্রিয় কার্টে চালু করার হ্যান্ডলার
  const handleResumeHeldCart = (heldCartId) => {
    const target = heldCarts.find((h) => h.id === heldCartId);
    if (!target) return;

    let remaining = heldCarts.filter((h) => h.id !== heldCartId);

    // বর্তমান কার্ট যদি খালি না থাকে, তবে বর্তমান কার্টটিকে স্বয়ংক্রিয়ভাবে একটি নতুন হোল্ডে রাখা হবে
    if (cart && cart.length > 0) {
      const autoHoldCurrent = {
        id: `HOLD-${Date.now()}`,
        token: `কাস্টমার #${remaining.length + 1}`,
        customerName: '',
        items: [...cart],
        priceMode: posPriceMode,
        discountAmount: discountAmount || 0,
        subTotal: cart.reduce((acc, it) => acc + (Number(it.sellingPrice) || 0) * (Number(it.quantity) || 0), 0),
        itemCount: cart.length,
        totalUnits: cart.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0),
        createdAt: new Date().toISOString()
      };
      remaining = [autoHoldCurrent, ...remaining];
    }

    setHeldCarts(remaining);
    saveLocalHeldCarts(remaining);

    setCart(target.items || []);
    setDiscountAmount(target.discountAmount || 0);
    setPosPriceMode(target.priceMode === 'wholesale' ? 'wholesale' : 'retail');
    saveLocalCart(target.items || []);

    setCurrentView('cart');
    setIsHeldCartsModalOpen(false);
    playHoldSound();
    showToast(`${target.token} সফলভাবে কার্টে চালু করা হয়েছে!`, 'success');
  };

  // হোল্ডকৃত অর্ডার ডিলিট হ্যান্ডলার (৫-সেকেন্ড Undo সমর্থিত)
  const handleDeleteHeldCart = (heldCartId) => {
    const deletedTarget = heldCarts.find((h) => String(h.id || '').trim() === String(heldCartId || '').trim());
    const filtered = deleteHeldCartLocally(heldCartId);
    setHeldCarts(filtered);
    if (deletedTarget) {
      showToast('হোল্ডকৃত অর্ডারটি মুছে ফেলা হয়েছে।', 'info', {
        duration: 5000,
        actionLabel: 'Undo',
        onAction: () => {
          const restored = [deletedTarget, ...getLocalHeldCarts().filter((h) => h.id !== deletedTarget.id)];
          saveLocalHeldCarts(restored);
          setHeldCarts(restored);
        },
      });
    } else {
      showToast('হোল্ডকৃত অর্ডারটি মুছে ফেলা হয়েছে।', 'info');
    }
  };

  // GAP 10: হোল্ড করা অর্ডারকে অসম্পূর্ণ কার্ট তালিকায় স্থানান্তর হ্যান্ডলার
  const handleMoveHeldCartToAbandoned = (heldCartId) => {
    const target = heldCarts.find((h) => h.id === heldCartId);
    if (!target) return;

    const rawItems = Array.isArray(target.items) ? target.items : [];
    const abandonedPayload = {
      cartId: `ABN-${Date.now().toString().slice(-6)}`,
      customerName: target.customerName || target.token || 'হোল্ড কার্ট কাস্টমার',
      customerPhone: target.customerPhone || '',
      items: rawItems,
      subTotal: target.subTotal || rawItems.reduce((acc, it) => acc + (Number(it.sellingPrice) || 0) * (Number(it.quantity) || 0), 0),
      discountAmount: target.discountAmount || 0,
      itemCount: rawItems.length,
      recoveryStatus: 'Pending',
      lastStep: 'Held Cart Expiry',
      source: 'HeldCartTimeout',
      notes: `হোল্ড কার্ট (${target.token || target.id}) থেকে স্থানান্তরিত`
    };

    saveOrUpdateAbandonedCartLocally(abandonedPayload);
    setAbandonedCarts(getLocalAbandonedCarts());

    const remaining = deleteHeldCartLocally(heldCartId);
    setHeldCarts(remaining);

    showToast(`কার্ট '${target.token || heldCartId}' অসম্পূর্ণ কার্ট তালিকায় স্থানান্তরিত হয়েছে।`, 'info');
  };

  // ==========================================================================
  // ফেজ ২: টেইলারিং ও সেলাই অর্ডার ব্যবস্থাপনা হ্যান্ডলারসমূহ
  // ==========================================================================

  const handleSaveTailoringOrder = (orderPayload) => {
    // ১. থান কাপড় ব্যবহার হলে লোকেশন (দোকান বা গোডাউন) অনুযায়ী স্টক কর্তন (GAP 3 সমাধান)
    if (orderPayload.FabricSource === 'store' && orderPayload.FabricProductID && Number(orderPayload.FabricYards) > 0) {
      const pIdx = products.findIndex((p) => String(p.ProductID || p.id).trim() === String(orderPayload.FabricProductID).trim());
      if (pIdx !== -1) {
        const curP = products[pIdx];
        const cutYards = Number(orderPayload.FabricYards);
        const location = orderPayload.FabricLocation === 'Godown' ? 'Godown' : 'Shop';

        let curStock = 0;
        let newStock = 0;
        const updatedProds = [...products];

        if (location === 'Godown') {
          const curGodown = Number(curP.GodownStock !== undefined ? curP.GodownStock : (curP.godownStock || 0));
          newStock = Math.max(0, Math.round((curGodown - cutYards) * 10000) / 10000);
          curStock = curGodown;
          updatedProds[pIdx] = {
            ...curP,
            GodownStock: newStock,
            godownStock: newStock,
            UpdatedAt: new Date().toISOString()
          };
        } else {
          const curShop = Number(curP.StockQuantity !== undefined ? curP.StockQuantity : (curP.CurrentStock || curP.stock || 0));
          newStock = Math.max(0, Math.round((curShop - cutYards) * 10000) / 10000);
          curStock = curShop;
          updatedProds[pIdx] = {
            ...curP,
            StockQuantity: newStock,
            CurrentStock: newStock,
            stock: newStock,
            UpdatedAt: new Date().toISOString()
          };
        }
        setProducts(updatedProds);
        saveLocalProducts(updatedProds);

        // স্টক কমার খতিয়ানে টেইলারিং থান কাপড় কর্তন সংরক্ষণ
        recordStockMovementLocally({
          location: location,
          type: 'TAILORING',
          reasonBangla: `টেইলারিং কার্যাদেশ (${location === 'Godown' ? 'গোডাউন' : 'দোকান'} থেকে কাপড় কর্তন, অর্ডার #${orderPayload.OrderNumber || orderPayload.TokenNo || 'TLR'})`,
          productId: curP.ProductID,
          productName: curP.ProductName,
          barcode: curP.Barcode,
          unit: curP.Unit || 'গজ',
          quantity: cutYards,
          previousStock: curStock,
          remainingStock: newStock,
          referenceNo: orderPayload.OrderNumber || orderPayload.TokenNo || '',
          operatorName: activeUser?.FullName || 'Tailor Master'
        });
        setStockMovements(getLocalStockMovements());
      }
    }

    const saved = addTailoringOrderLocally(orderPayload);
    setTailoringOrders(getLocalTailoringOrders());
    showToast(`টেইলারিং অর্ডার #${saved.TokenNo} (${saved.OrderID}) সফলভাবে তৈরি হয়েছে!`, 'success');

    // অডিট লগ
    logAuditEventLocally({
      ActionType: 'CREATE_TAILORING_ORDER',
      Module: 'Tailoring',
      Details: `নতুন টেইলারিং অর্ডার #${saved.TokenNo} (${saved.OrderID}), পোশাক: ${saved.GarmentType}, মজুরি: ৳${saved.TotalAmount}, অগ্রিম: ৳${saved.AdvancePaid}`,
      UserID: activeUser?.UserID || 'ADMIN',
      UserName: activeUser?.FullName || 'Admin'
    });

    if (settings.apiUrl) {
      postSaveTailoringOrder(settings.apiUrl, saved).then(res => {
        if (!res || (!res.success && res.offline)) {
          addToOfflineQueue({ _queueType: 'SAVE_TAILORING_ORDER', payload: saved });
        }
      }).catch(() => {
        addToOfflineQueue({ _queueType: 'SAVE_TAILORING_ORDER', payload: saved });
      });
    }

    return saved;
  };

  const handleUpdateTailoringOrderStatus = (orderId, newStatus, note) => {
    const updated = updateTailoringOrderStatusLocally(orderId, newStatus, note, activeUser?.FullName || 'Admin');
    if (updated) {
      setTailoringOrders(getLocalTailoringOrders());
      showToast(`অর্ডার #${updated.TokenNo} এর স্ট্যাটাস আপডেট: ${newStatus}`, 'info');

      if (settings.apiUrl) {
        postSaveTailoringOrder(settings.apiUrl, updated).then(res => {
          if (!res || (!res.success && res.offline)) {
            addToOfflineQueue({ _queueType: 'SAVE_TAILORING_ORDER', payload: updated });
          }
        }).catch(() => {
          addToOfflineQueue({ _queueType: 'SAVE_TAILORING_ORDER', payload: updated });
        });
      }

      // GAP 8: টেইলারিং ডেলিভারি হলে SalesHistory-তে TAILORING_SALE রেকর্ড তৈরি
      if (newStatus === 'Delivered') {
        const history = getLocalSalesHistory();
        const invoiceNo = `INV-TLR-${updated.TokenNo || String(updated.OrderID).slice(-6)}`;
        const exists = history.some(
          (s) => String(s.InvoiceNo || s.invoiceNo).toLowerCase() === invoiceNo.toLowerCase()
        );
        if (!exists) {
          const totalAmt = Number(updated.TotalAmount) || 0;
          const paidAmt = Number(updated.AdvancePaid) || totalAmt;
          const tailoringSale = {
            InvoiceNo: invoiceNo,
            OrderID: updated.OrderID,
            Date: new Date().toISOString(),
            Timestamp: new Date().toISOString(),
            CustomerID: updated.CustomerID || 'GUEST',
            CustomerName: updated.CustomerName || 'টেইলারিং গ্রাহক',
            CustomerPhone: updated.CustomerPhone || '',
            CustomerType: 'Retail',
            PaymentMethod: updated.PaymentMethod || 'Cash',
            Subtotal: totalAmt,
            GrandTotal: totalAmt,
            PaidAmount: paidAmt,
            DueAmount: Math.max(0, totalAmt - paidAmt),
            Items: [
              {
                productId: updated.FabricProductID || 'TAILORING_SERVICE',
                productName: `টেইলারিং সেবা (${updated.GarmentType || 'পোশাক'}) - অর্ডার #${updated.TokenNo}`,
                quantity: Number(updated.Quantity) || 1,
                unitPrice: Number(updated.StitchingCharge) || totalAmt,
                total: totalAmt,
                unit: 'পিস'
              }
            ],
            SaleType: 'TAILORING_SALE',
            Type: 'TAILORING_SALE',
            Cashier: activeUser?.FullName || 'Tailor Master',
            Status: 'Delivered',
            Note: `টেইলারিং ডেলিভারি (কারিগর: ${updated.TailorMaster || 'N/A'})`
          };
          saveSaleLocally(tailoringSale);
          setSalesHistory(getLocalSalesHistory());
        }
      }

      logAuditEventLocally({
        ActionType: 'UPDATE_TAILORING_STATUS',
        Module: 'Tailoring',
        Details: `টেইলারিং অর্ডার #${updated.TokenNo} (${orderId}) স্ট্যাটাস পরিবর্তন: ${newStatus}`,
        UserID: activeUser?.UserID || 'ADMIN',
        UserName: activeUser?.FullName || 'Admin'
      });
    }
    return updated;
  };

  // ডিজিটাল পেমেন্ট বা বকেয়া আদায় নির্বাচিত/ম্যাচিং ব্যাংক অ্যাকাউন্টে জমা ও গুগল শিট সিঙ্ক করার শেয়ার্ড হেল্পার
  const creditBankAccountForPayment = ({
    paymentMethod = 'Cash',
    amount = 0,
    bankAccountId = '',
    referenceNo = '',
    source = '',
    notes = '',
    performedBy = 'Admin',
    sourceType = 'due_collection',
  }) => {
    const amt = Number(amount || 0);
    const pMethod = String(paymentMethod || 'Cash').trim().toLowerCase();
    if (amt <= 0 || pMethod === 'cash' || pMethod === 'due') return null;

    const currentAccounts = getLocalBankAccounts();
    if (!Array.isArray(currentAccounts) || currentAccounts.length === 0) return null;
    const activeList = currentAccounts.filter((a) => a && a.Status !== 'Inactive');
    const candidateList = activeList.length > 0 ? activeList : currentAccounts;

    let matchedAcc = null;
    if (bankAccountId) {
      matchedAcc = currentAccounts.find(
        (a) => String(a.AccountID || '').trim() === String(bankAccountId).trim()
      ) || null;
    }
    if (!matchedAcc) {
      const isMfs = pMethod.includes('bkash') || pMethod.includes('nagad') || pMethod.includes('rocket');
      matchedAcc =
        candidateList.find((a) =>
          isMfs
            ? (a.AccountType === 'MFS Merchant' || String(a.BankName || '').toLowerCase().includes(pMethod))
            : (a.AccountType === 'Current' || a.AccountType === 'Savings')
        ) || candidateList[0];
    }
    if (!matchedAcc) return null;

    const txRes = recordBankTransactionLocally({
      accountId: matchedAcc.AccountID,
      type: 'DEPOSIT',
      amount: amt,
      referenceNo,
      source,
      notes,
      date: new Date().toISOString().slice(0, 10),
      performedBy,
      sourceType,
    });
    setBankAccounts(getLocalBankAccounts());
    setBankTransactions(getLocalBankTransactions());

    if (settings.apiUrl && txRes?.transaction) {
      postSaveBankTransaction(settings.apiUrl, txRes.transaction)
        .then((apiRes) => {
          if (!apiRes || (!apiRes.success && apiRes.offline)) {
            addToOfflineQueue({ _queueType: 'SAVE_BANK_TX', payload: txRes.transaction });
          }
        })
        .catch(() => {
          addToOfflineQueue({ _queueType: 'SAVE_BANK_TX', payload: txRes.transaction });
        });
    }
    return txRes;
  };

  const handleCollectTailoringDue = (orderId, amount, method = 'Cash', bankAccountId = '') => {
    const orders = getLocalTailoringOrders();
    const target = orders.find((o) => o.OrderID === orderId);
    if (!target) return;

    const currentAdv = Number(target.AdvancePaid || 0);
    const newAdv = currentAdv + Number(amount);
    const updated = updateTailoringOrderLocally(orderId, {
      AdvancePaid: newAdv,
      PaymentMethod: method
    });

    setTailoringOrders(getLocalTailoringOrders());

    try {
      creditBankAccountForPayment({
        paymentMethod: method,
        amount,
        bankAccountId,
        referenceNo: target.TokenNo || orderId,
        source: `টেইলারিং বকেয়া আদায় (${method})`,
        notes: `গ্রাহক: ${target.CustomerName || 'Customer'} | অর্ডার: #${target.TokenNo || orderId}`,
        performedBy: activeUser?.FullName || 'Admin',
        sourceType: 'due_collection',
      });
    } catch (bankErr) {
      console.warn('Tailoring due auto bank deposit warning:', bankErr);
    }

    showToast(`অর্ডার #${target.TokenNo} এর বকেয়া ৳${amount} সফলভাবে আদায় হয়েছে!`, 'success');

    if (updated && settings.apiUrl) {
      postSaveTailoringOrder(settings.apiUrl, updated).then(res => {
        if (!res || (!res.success && res.offline)) {
          addToOfflineQueue({ _queueType: 'SAVE_TAILORING_ORDER', payload: updated });
        }
      }).catch(() => {
        addToOfflineQueue({ _queueType: 'SAVE_TAILORING_ORDER', payload: updated });
      });
    }

    logAuditEventLocally({
      ActionType: 'COLLECT_TAILORING_DUE',
      Module: 'Tailoring',
      Details: `টেইলারিং অর্ডার #${target.TokenNo} (${orderId}) এর বকেয়া ৳${amount} আদায় সম্পন্ন (${method})`,
      UserID: activeUser?.UserID || 'ADMIN',
      UserName: activeUser?.FullName || 'Admin'
    });

    return updated;
  };

  const handleAddTailorMaster = (masterData) => {
    const saved = addTailorMasterLocally(masterData);
    setTailorMasters(getLocalTailorMasters());
    showToast(`মাস্টার কারিগর '${saved.Name}' সফলভাবে যুক্ত হয়েছে!`, 'success');
    if (settings.apiUrl) {
      postSaveTailorMaster(settings.apiUrl, saved).catch(() => {});
    }
    return saved;
  };

  const handleDeleteTailoringOrder = (orderId) => {
    const orders = getLocalTailoringOrders();
    const target = orders.find((o) => (o.OrderID || o.orderId) === orderId);
    if (target && target.FabricSource === 'store' && target.FabricProductID && Number(target.FabricYards) > 0) {
      const pIdx = products.findIndex((p) => String(p.ProductID || p.id).trim() === String(target.FabricProductID).trim());
      if (pIdx !== -1) {
        const curP = products[pIdx];
        const curStock = Number(curP.StockQuantity !== undefined ? curP.StockQuantity : (curP.CurrentStock || curP.stock || 0));
        const restoredStock = Math.round((curStock + Number(target.FabricYards)) * 10000) / 10000;
        const updatedProds = [...products];
        updatedProds[pIdx] = {
          ...curP,
          StockQuantity: restoredStock,
          CurrentStock: restoredStock,
          stock: restoredStock,
          UpdatedAt: new Date().toISOString()
        };
        setProducts(updatedProds);
        saveLocalProducts(updatedProds);

        // দোকান স্টকে থান কাপড় পুনরুদ্ধার খতিয়ান সংরক্ষণ
        recordStockMovementLocally({
          location: 'Shop',
          type: 'CANCEL_RESTORE',
          reasonBangla: `টেইলারিং অর্ডার #${target.TokenNo || target.OrderID} বাতিল হওয়ায় দোকানে থান কাপড় ফেরত`,
          productId: curP.ProductID,
          productName: curP.ProductName,
          barcode: curP.Barcode,
          unit: curP.Unit || 'গজ',
          quantity: Number(target.FabricYards),
          previousStock: curStock,
          remainingStock: restoredStock,
          referenceNo: target.OrderNumber || target.TokenNo || '',
          operatorName: activeUser?.FullName || 'Admin'
        });
        setStockMovements(getLocalStockMovements());
      }
    }

    deleteTailoringOrderLocally(orderId);
    setTailoringOrders(getLocalTailoringOrders());
    if (settings.apiUrl) {
      postDeleteTailoringOrder(settings.apiUrl, orderId).then(res => {
        if (!res || (!res.success && res.offline)) {
          addToOfflineQueue({ _queueType: 'DELETE_TAILORING_ORDER', payload: { orderId } });
        }
      }).catch(() => {
        addToOfflineQueue({ _queueType: 'DELETE_TAILORING_ORDER', payload: { orderId } });
      });
    }
    showToast('টেইলারিং অর্ডারটি মুছে ফেলা হয়েছে এবং থান কাপড়ের স্টক পুনরুদ্ধার করা হয়েছে।', 'info');
  };

  const handleSendToTailoringFromCart = (fabricItem) => {
    setTailoringPreloadData({
      customerName: '',
      customerPhone: '',
      fabricItem: fabricItem
    });
    setCurrentView('tailoring');
    setIsTailoringModalOpen(true);
  };

  // ==========================================================================
  // ফেজ ২: থান কাপড়ের ছাঁট ও ড্যামেজ ট্র্যাকার হ্যান্ডলারসমূহ (Full Dual-Location & Lifecycle)
  // ==========================================================================

  const handleOpenFabricWastage = (initialData = null) => {
    setFabricWastagePreloadData(initialData);
    setIsFabricWastageModalOpen(true);
  };

  const handleRecordFabricWastage = (payload) => {
    let updatedProds = [...products];
    const isGodown = payload.Location === 'Godown';

    // ১. প্রোডাক্ট ও ভ্যারিয়েন্ট স্টক কর্তন (গোডাউন বনাম দোকান)
    if (payload.ProductID && (payload.TotalYards > 0 || payload.Thans > 0)) {
      const pIdx = updatedProds.findIndex((p) => String(p.ProductID || p.id).trim() === String(payload.ProductID).trim());
      if (pIdx !== -1) {
        const curP = updatedProds[pIdx];

        if (isGodown) {
          // গোডাউন স্টক কর্তন (থানে)
          const thansToDeduct = Number(payload.Thans) || Math.round((Number(payload.TotalYards) / (Number(curP.YardsPerThan) || 25)) * 100) / 100 || 1;
          const curGStock = Number(curP.GodownStock || 0);
          let newGStock = Math.max(0, curGStock - thansToDeduct);

          const targetVarId = String(payload.VariantID || payload.variantId || '').trim().toLowerCase();
          const targetVarName = String(payload.VariantName || payload.variantName || payload.Color || '').trim().toLowerCase();
          const targetBarcode = String(payload.Barcode || payload.barcode || payload.VariantBarcode || '').trim().toLowerCase();

          let updatedVariants = curP.Variants;
          if (Array.isArray(curP.Variants) && curP.Variants.length > 0) {
            updatedVariants = curP.Variants.map((v, vIdx) => {
              const vId = String(v.VariantID || v.variantId || '').trim().toLowerCase();
              const vCol = String(v.Attributes?.Color || v.Color || v.ColorName || v.VariantName || '').trim().toLowerCase();
              const vBar = String(v.Barcode || v.barcode || '').trim().toLowerCase();
              const isMatch = (targetVarId && (vId === targetVarId || String(vIdx) === targetVarId || vBar === targetVarId)) ||
                             (targetBarcode && vBar === targetBarcode) ||
                             (targetVarName && (vCol === targetVarName || targetVarName.includes(vCol) || vCol.includes(targetVarName)));

              if (isMatch) {
                const vGStk = Number(v.GodownStock || 0);
                return { ...v, GodownStock: Math.max(0, vGStk - thansToDeduct) };
              }
              return v;
            });

            // ভ্যারিয়েন্টগুলোর যোগফল দিয়ে মূল পণ্যের গোডাউন ও দোকান স্টক স্বয়ংক্রিয়ভাবে সিঙ্ক
            const sumVarG = updatedVariants.reduce((sum, v) => sum + (Number(v.GodownStock !== undefined ? v.GodownStock : v.godownStock) || 0), 0);
            const sumVarS = updatedVariants.reduce((sum, v) => sum + (Number(v.StockQuantity !== undefined ? v.StockQuantity : v.stockQuantity) || 0), 0);
            newGStock = sumVarG;
            const newShopStock = sumVarS;

            updatedProds[pIdx] = {
              ...curP,
              GodownStock: newGStock,
              godownStock: newGStock,
              StockQuantity: newShopStock,
              CurrentStock: newShopStock,
              ShopStock: newShopStock,
              stock: newShopStock,
              TotalStock: newGStock + newShopStock,
              Variants: updatedVariants,
              VariantsJSON: JSON.stringify(updatedVariants),
              UpdatedAt: new Date().toISOString()
            };
          } else {
            updatedProds[pIdx] = {
              ...curP,
              GodownStock: newGStock,
              godownStock: newGStock,
              TotalStock: newGStock + (Number(curP.StockQuantity) || 0),
              UpdatedAt: new Date().toISOString()
            };
          }

          recordStockMovementLocally({
            location: 'Godown',
            type: 'WASTAGE',
            reasonBangla: `গোডাউন কাপড়ের ড্যামেজ/নষ্ট কর্তন (${payload.Reason || 'ড্যামেজ'})`,
            productId: curP.ProductID,
            productName: payload.VariantName ? `${curP.ProductName} (${payload.VariantName})` : curP.ProductName,
            barcode: payload.Barcode || curP.Barcode,
            unit: 'থান',
            quantity: thansToDeduct,
            previousStock: curGStock,
            remainingStock: newGStock,
            referenceNo: payload.WastageID || '',
            operatorName: activeUser?.FullName || 'Admin',
            notes: payload.Reason || ''
          });
        } else {
          // দোকান স্টক কর্তন (গজে)
          const yardsToDeduct = Number(payload.TotalYards) || 0;
          const curStock = Number(curP.StockQuantity !== undefined ? curP.StockQuantity : (curP.CurrentStock || curP.stock || 0));
          let newStock = Math.max(0, Math.round((curStock - yardsToDeduct) * 10000) / 10000);

          const targetVarId = String(payload.VariantID || payload.variantId || '').trim().toLowerCase();
          const targetVarName = String(payload.VariantName || payload.variantName || payload.Color || '').trim().toLowerCase();
          const targetBarcode = String(payload.Barcode || payload.barcode || payload.VariantBarcode || '').trim().toLowerCase();

          let updatedVariants = curP.Variants;
          if (Array.isArray(curP.Variants) && curP.Variants.length > 0) {
            let matchedAny = false;
            updatedVariants = curP.Variants.map((v, vIdx) => {
              const vId = String(v.VariantID || v.variantId || '').trim().toLowerCase();
              const vCol = String(v.Attributes?.Color || v.Color || v.ColorName || v.VariantName || '').trim().toLowerCase();
              const vBar = String(v.Barcode || v.barcode || '').trim().toLowerCase();
              const isMatch = (targetVarId && (vId === targetVarId || String(vIdx) === targetVarId || vBar === targetVarId || (vCol && vCol === targetVarId))) ||
                             (targetBarcode && (vBar === targetBarcode || vId === targetBarcode)) ||
                             (targetVarName && (vCol === targetVarName || targetVarName.includes(vCol) || vCol.includes(targetVarName)));

              if (isMatch) {
                matchedAny = true;
                const vStk = Number(v.StockQuantity || 0);
                return {
                  ...v,
                  StockQuantity: Math.max(0, Math.round((vStk - yardsToDeduct) * 10000) / 10000),
                  stockQuantity: Math.max(0, Math.round((vStk - yardsToDeduct) * 10000) / 10000)
                };
              }
              return v;
            });

            // ফলব্যাক: যদি স্পেসিফিক কোনো ভ্যারিয়েন্ট নাম/আইডি না মেলে কিন্তু কোনো ভ্যারিয়েন্টে ছাঁট বিদ্যমান থাকে
            if (!matchedAny && targetVarName) {
              const partialIdx = updatedVariants.findIndex(v => {
                const col = String(v.Attributes?.Color || v.Color || '').toLowerCase();
                return col && (targetVarName.includes(col) || col.includes(targetVarName));
              });
              if (partialIdx !== -1) {
                const vStk = Number(updatedVariants[partialIdx].StockQuantity || 0);
                updatedVariants[partialIdx] = {
                  ...updatedVariants[partialIdx],
                  StockQuantity: Math.max(0, Math.round((vStk - yardsToDeduct) * 10000) / 10000),
                  stockQuantity: Math.max(0, Math.round((vStk - yardsToDeduct) * 10000) / 10000)
                };
              }
            }

            // ভ্যারিয়েন্টগুলোর যোগফল দিয়ে মূল পণ্যের দোকান ও গোডাউন স্টক সম্পূর্ণ সমন্বিত
            const sumVarS = updatedVariants.reduce((sum, v) => sum + (Number(v.StockQuantity !== undefined ? v.StockQuantity : v.stockQuantity) || 0), 0);
            const sumVarG = updatedVariants.reduce((sum, v) => sum + (Number(v.GodownStock !== undefined ? v.GodownStock : v.godownStock) || 0), 0);
            newStock = sumVarS;

            updatedProds[pIdx] = {
              ...curP,
              StockQuantity: newStock,
              CurrentStock: newStock,
              ShopStock: newStock,
              stock: newStock,
              GodownStock: sumVarG,
              godownStock: sumVarG,
              TotalStock: newStock + sumVarG,
              Variants: updatedVariants,
              VariantsJSON: JSON.stringify(updatedVariants),
              UpdatedAt: new Date().toISOString()
            };
          } else {
            updatedProds[pIdx] = {
              ...curP,
              StockQuantity: newStock,
              CurrentStock: newStock,
              ShopStock: newStock,
              stock: newStock,
              TotalStock: newStock + (Number(curP.GodownStock) || 0),
              UpdatedAt: new Date().toISOString()
            };
          }

          recordStockMovementLocally({
            location: 'Shop',
            type: 'WASTAGE',
            reasonBangla: `দোকান থান কাপড়ের ছাঁট/টুকরা অবশিষ্টাংশ কর্তন (${payload.Reason || 'ছাঁট'})`,
            productId: curP.ProductID,
            productName: payload.VariantName ? `${curP.ProductName} (${payload.VariantName})` : curP.ProductName,
            barcode: payload.Barcode || curP.Barcode,
            unit: curP.Unit || 'গজ',
            quantity: yardsToDeduct,
            previousStock: curStock,
            remainingStock: newStock,
            referenceNo: payload.WastageID || '',
            operatorName: activeUser?.FullName || 'Admin',
            notes: payload.Reason || ''
          });
        }

        setStockMovements(getLocalStockMovements());
      }
    }

    // ২. যদি ক্লিয়ারেন্স ছাঁট প্যাক হিসেবে ক্যাটালগে যুক্ত করতে চায়
    if (payload.CreateBundle && payload.BundlePrice > 0) {
      const bundleId = payload.BundleProductID || `BUNDLE-${Date.now().toString().slice(-6)}`;
      const bundleBarcode = payload.BundleBarcode || `BND${Date.now().toString().slice(-6)}`;
      payload.BundleProductID = bundleId;
      payload.BundleBarcode = bundleBarcode;
      payload.BundleStatus = 'Available';

      const newBundleItem = {
        ProductID: bundleId,
        ProductName: `[ছাঁট প্যাক] ${payload.ProductName} (${payload.TotalYards} গজ)`,
        Category: 'ছাঁট ও বান্ডিল',
        CostPrice: payload.LossAmount,
        SellingPrice: payload.BundlePrice,
        StockQuantity: 1,
        CurrentStock: 1,
        stock: 1,
        Unit: 'প্যাক',
        Barcode: bundleBarcode,
        IsClearanceBundle: true,
        RemnantWastageID: payload.WastageID,
        Description: `থানের শেষ অবশিষ্টাংশ ছাঁট প্যাক (${payload.TotalYards} গজ)`
      };
      updatedProds = [newBundleItem, ...updatedProds];
    }

    setProducts(updatedProds);
    saveLocalProducts(updatedProds);

    // ৩. ছাঁট ও ড্যামেজ লগে সংরক্ষণ
    const saved = addFabricWastageLocally(payload);
    setFabricWastageList(getLocalFabricWastage());

    if (settings.apiUrl && saved) {
      postSaveFabricWastage(settings.apiUrl, saved).then(res => {
        if (!res || (!res.success && res.offline)) {
          addToOfflineQueue({ _queueType: 'SAVE_FABRIC_WASTAGE', payload: saved });
        }
      }).catch(() => {
        addToOfflineQueue({ _queueType: 'SAVE_FABRIC_WASTAGE', payload: saved });
      });
    }

    // Gap 5: যদি ইউজার এই ক্ষতিটি খরচের খাতায় অন্তর্ভুক্ত করতে চান (Operational Loss Write-Off)
    if (payload.RecordAsExpense && Number(payload.LossAmount) > 0) {
      const lossExpense = {
        ExpenseID: `EXP-LOSS-${Date.now().toString().slice(-6)}`,
        Date: new Date().toISOString().split('T')[0],
        Category: 'InventoryLoss',
        Amount: Number(payload.LossAmount),
        PaymentMethod: 'Non-Cash',
        Payee: 'ইনভেন্টরি অপচয় ও ড্যামেজ ক্ষতি',
        Description: `কাপড় ক্ষতি রাইট-অফ: ${payload.ProductName} (${payload.TotalYards || 0} গজ, ${payload.Reason || 'ড্যামেজ'})`,
        CreatedBy: activeUser?.FullName || activeUser?.UserName || 'Admin'
      };
      saveOrUpdateExpenseLocally(lossExpense);
      setExpenses(getLocalExpenses());
      if (settings.apiUrl) {
        postSaveExpense(settings.apiUrl, lossExpense).then(res => {
          if (!res || (!res.success && res.offline)) {
            addToOfflineQueue({ _queueType: 'SAVE_EXPENSE', payload: lossExpense });
          }
        }).catch(() => {
          addToOfflineQueue({ _queueType: 'SAVE_EXPENSE', payload: lossExpense });
        });
      }
    }

    showToast(`ছাঁট/ড্যামেজ (${payload.TotalYards} গজ) রেকর্ড ও স্টক সফলভাবে সমন্বয় করা হয়েছে!`, 'success');

    // ৪. অডিট লগ
    logAuditEventLocally({
      ActionType: 'RECORD_FABRIC_WASTAGE',
      Module: 'Inventory',
      Details: `কাপড়ের অপচয় রেকর্ড: ${payload.ProductName}, পরিমাণ: ${payload.TotalYards} গজ (${payload.Location || 'Shop'}), ক্ষতি: ৳${payload.LossAmount}, কারণ: ${payload.Reason}`,
      UserID: activeUser?.UserID || 'ADMIN',
      UserName: activeUser?.FullName || 'Admin'
    });

    // ৫. গুগল শিট ব্যাকএন্ডে স্বয়ংক্রিয় লাইভ সিঙ্ক পাঠানো
    if (settings.apiUrl && settings.apiUrl.trim() && payload.ProductID) {
      try {
        const pToSync = updatedProds.find(p => String(p.ProductID || p.id).trim() === String(payload.ProductID).trim());
        if (pToSync) {
          const isThan = /than|থান/i.test(pToSync.Unit || pToSync.unit);
          const ypt = Number(pToSync.YardsPerThan || pToSync.yardsPerThan || 0) || 20;
          const gStk = Number(pToSync.GodownStock || 0);
          const sStk = Number(pToSync.StockQuantity || 0);
          const tStk = gStk + sStk;
          const syncPayload = {
            productId: pToSync.ProductID,
            productName: pToSync.ProductName,
            barcode: pToSync.Barcode,
            category: pToSync.Category,
            costPrice: pToSync.CostPrice,
            sellingPrice: pToSync.SellingPrice,
            godownStock: gStk,
            stockQuantity: sStk,
            totalStock: tStk,
            unit: pToSync.Unit || (isThan ? 'থান' : 'Pcs'),
            Unit: pToSync.Unit || (isThan ? 'থান' : 'Pcs'),
            yardsPerThan: ypt,
            YardsPerThan: ypt,
            thanCount: isThan ? tStk : pToSync.ThanCount,
            totalYards: isThan ? (tStk * ypt) : pToSync.TotalYards,
            hasVariants: Array.isArray(pToSync.Variants) && pToSync.Variants.length > 0,
            variants: pToSync.Variants || [],
            variantsJSON: JSON.stringify(pToSync.Variants || [])
          };
          postUpdateProduct(settings.apiUrl, syncPayload)
            .then((res) => {
              if (res?.success) {
                console.info('Fabric wastage stock successfully synced to Google Sheet');
              }
            })
            .catch((err) => {
              console.warn('Google Sheet product sync delayed for fabric wastage:', err);
            });
        }
      } catch (syncErr) {
        console.warn('Sync payload preparation error for fabric wastage:', syncErr);
      }
    }

    return saved;
  };

  const handleDeleteFabricWastage = (recordId) => {
    const list = getLocalFabricWastage();
    const target = list.find((r) => (r.WastageID || r.wastageId) === recordId);
    if (!target) return;

    let updatedProds = [...products];

    // ১. ক্লিয়ারেন্স বান্ডেল প্রোডাক্ট তৈরি করা থাকলে তা ক্যাটালগ থেকে মুছে ফেলা (ঘোস্ট বান্ডেল প্রিভেনশন)
    if (target.CreateBundle || target.BundleProductID) {
      updatedProds = updatedProds.filter(p =>
        p.ProductID !== target.BundleProductID &&
        p.RemnantWastageID !== recordId &&
        !(p.Barcode && target.BundleBarcode && p.Barcode === target.BundleBarcode)
      );
    }

    // ২. স্টক পুনরুদ্ধার (গোডাউন বনাম দোকান অনুযায়ী)
    if (target.ProductID) {
      const pIdx = updatedProds.findIndex((p) => String(p.ProductID || p.id).trim() === String(target.ProductID).trim());
      if (pIdx !== -1) {
        const curP = updatedProds[pIdx];
        const isGodown = target.Location === 'Godown';

        if (isGodown) {
          const gThansToRestore = Number(target.Thans) || Math.round((Number(target.TotalYards) / (Number(curP.YardsPerThan) || 25)) * 100) / 100 || 1;
          const curGStock = Number(curP.GodownStock || 0);
          const restoredGStock = curGStock + gThansToRestore;

          let updatedVariants = curP.Variants;
          if (target.VariantID && Array.isArray(curP.Variants)) {
            updatedVariants = curP.Variants.map(v => {
              if (String(v.VariantID || v.variantId).trim() === String(target.VariantID).trim()) {
                return { ...v, GodownStock: (Number(v.GodownStock) || 0) + gThansToRestore };
              }
              return v;
            });
          }

          updatedProds[pIdx] = {
            ...curP,
            GodownStock: restoredGStock,
            Variants: updatedVariants,
            UpdatedAt: new Date().toISOString()
          };

          recordStockMovementLocally({
            location: 'Godown',
            type: 'CANCEL_RESTORE',
            reasonBangla: `গোডাউন ড্যামেজ রেকর্ড বাতিল করায় গোডাউনে কাপড় ফেরত`,
            productId: curP.ProductID,
            productName: curP.ProductName,
            barcode: curP.Barcode,
            unit: 'থান',
            quantity: gThansToRestore,
            previousStock: curGStock,
            remainingStock: restoredGStock,
            referenceNo: target.WastageID || '',
            operatorName: activeUser?.FullName || 'Admin'
          });
        } else {
          const yardsToRestore = Number(target.TotalYards) || 0;
          const curStock = Number(curP.StockQuantity !== undefined ? curP.StockQuantity : (curP.CurrentStock || curP.stock || 0));
          const restoredStock = Math.round((curStock + yardsToRestore) * 10000) / 10000;

          let updatedVariants = curP.Variants;
          if (Array.isArray(curP.Variants) && curP.Variants.length > 0) {
            const tId = String(target.VariantID || target.variantId || target.Color || '').trim().toLowerCase();
            const tBar = String(target.Barcode || '').trim().toLowerCase();
            updatedVariants = curP.Variants.map(v => {
              const vId = String(v.VariantID || v.variantId || '').trim().toLowerCase();
              const vCol = String(v.Attributes?.Color || v.Color || v.VariantName || '').trim().toLowerCase();
              const vBar = String(v.Barcode || '').trim().toLowerCase();
              if ((tId && (vId === tId || vCol === tId)) || (tBar && vBar === tBar)) {
                return {
                  ...v,
                  StockQuantity: (Number(v.StockQuantity) || 0) + yardsToRestore,
                  stockQuantity: (Number(v.StockQuantity) || 0) + yardsToRestore
                };
              }
              return v;
            });
            const sumVarS = updatedVariants.reduce((sum, v) => sum + (Number(v.StockQuantity !== undefined ? v.StockQuantity : v.stockQuantity) || 0), 0);
            const sumVarG = updatedVariants.reduce((sum, v) => sum + (Number(v.GodownStock !== undefined ? v.GodownStock : v.godownStock) || 0), 0);
            updatedProds[pIdx] = {
              ...curP,
              StockQuantity: sumVarS,
              CurrentStock: sumVarS,
              ShopStock: sumVarS,
              stock: sumVarS,
              GodownStock: sumVarG,
              godownStock: sumVarG,
              TotalStock: sumVarS + sumVarG,
              Variants: updatedVariants,
              VariantsJSON: JSON.stringify(updatedVariants),
              UpdatedAt: new Date().toISOString()
            };
          } else {
            updatedProds[pIdx] = {
              ...curP,
              StockQuantity: restoredStock,
              CurrentStock: restoredStock,
              ShopStock: restoredStock,
              stock: restoredStock,
              TotalStock: restoredStock + (Number(curP.GodownStock) || 0),
              UpdatedAt: new Date().toISOString()
            };
          }

          recordStockMovementLocally({
            location: 'Shop',
            type: 'CANCEL_RESTORE',
            reasonBangla: `ছাঁট/ড্যামেজ রেকর্ড বাতিল হওয়ায় দোকানে কাপড় ফেরত`,
            productId: curP.ProductID,
            productName: curP.ProductName,
            barcode: curP.Barcode,
            unit: curP.Unit || 'গজ',
            quantity: yardsToRestore,
            previousStock: curStock,
            remainingStock: restoredStock,
            referenceNo: target.WastageID || '',
            operatorName: activeUser?.FullName || 'Admin'
          });
        }

        setStockMovements(getLocalStockMovements());
      }
    }

    setProducts(updatedProds);
    saveLocalProducts(updatedProds);

    // ৩. গুগল শিটে রিস্টোর হওয়া স্টক সিঙ্ক পাঠানো
    if (settings.apiUrl && settings.apiUrl.trim() && target.ProductID) {
      try {
        const pToSync = updatedProds.find(p => String(p.ProductID || p.id).trim() === String(target.ProductID).trim());
        if (pToSync) {
          const isThan = /than|থান/i.test(pToSync.Unit || pToSync.unit);
          const ypt = Number(pToSync.YardsPerThan || pToSync.yardsPerThan || 0) || 20;
          const gStk = Number(pToSync.GodownStock || 0);
          const sStk = Number(pToSync.StockQuantity || 0);
          const tStk = gStk + sStk;
          const syncPayload = {
            productId: pToSync.ProductID,
            productName: pToSync.ProductName,
            barcode: pToSync.Barcode,
            category: pToSync.Category,
            costPrice: pToSync.CostPrice,
            sellingPrice: pToSync.SellingPrice,
            godownStock: gStk,
            stockQuantity: sStk,
            totalStock: tStk,
            unit: pToSync.Unit || (isThan ? 'থান' : 'Pcs'),
            Unit: pToSync.Unit || (isThan ? 'থান' : 'Pcs'),
            yardsPerThan: ypt,
            YardsPerThan: ypt,
            thanCount: isThan ? tStk : pToSync.ThanCount,
            totalYards: isThan ? (tStk * ypt) : pToSync.TotalYards,
            hasVariants: Array.isArray(pToSync.Variants) && pToSync.Variants.length > 0,
            variants: pToSync.Variants || [],
            variantsJSON: JSON.stringify(pToSync.Variants || [])
          };
          postUpdateProduct(settings.apiUrl, syncPayload).catch(() => {});
        }
      } catch (e) {}
    }

    deleteFabricWastageLocally(recordId);
    setFabricWastageList(getLocalFabricWastage());
    if (settings.apiUrl) {
      postDeleteFabricWastage(settings.apiUrl, recordId).then(res => {
        if (!res || (!res.success && res.offline)) {
          addToOfflineQueue({ _queueType: 'DELETE_FABRIC_WASTAGE', payload: { wastageId: recordId } });
        }
      }).catch(() => {
        addToOfflineQueue({ _queueType: 'DELETE_FABRIC_WASTAGE', payload: { wastageId: recordId } });
      });
    }
    showToast('ছাঁট/ড্যামেজ রেকর্ডটি মুছে ফেলা হয়েছে এবং স্টক সফলভাবে পুনরুদ্ধার করা হয়েছে।', 'info');
  };

  // কাস্টমারের সাথে দামাদামির জন্য কার্টের পণ্যের বিক্রয়মূল্য পরিবর্তন (ফ্লোর প্রাইস সুরক্ষা সহ)
  const handleUpdateItemPrice = (itemIdentifier, newPrice) => {
    const parsedPrice = parseFloat(newPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      showToast('সঠিক মূল্য প্রদান করুন', 'error');
      return false;
    }

    let isViolatingFloor = false;
    let floorVal = 0;
    let violatingItemName = '';

    const updatedCart = cart.map((item) => {
      const currentId = item.cartItemId || (item.variantId ? `${item.productId}__${item.variantId}` : item.productId);
      if (currentId === itemIdentifier || item.productId === itemIdentifier) {
        const rawMinFloor = Number(item.minSellingPrice !== undefined ? item.minSellingPrice : (item.costPrice || 0));
        const itemCost = Number(item.costPrice || 0);
        const wsPrice = Number(item.wholesalePrice || 0);
        const minFloor = posPriceMode === 'wholesale' && wsPrice > 0
          ? Math.max(itemCost, Math.min(rawMinFloor, wsPrice))
          : rawMinFloor;
        if (parsedPrice < minFloor) {
          isViolatingFloor = true;
          floorVal = minFloor;
          violatingItemName = item.productName;
          return item;
        }
        return {
          ...item,
          sellingPrice: parsedPrice,
          isBargained: true,
        };
      }
      return item;
    });

    if (isViolatingFloor) {
      const curSym = settings.CurrencySymbol || '৳';
      playWarningBeep();
      showToast(`দামাদামির সীমা লঙ্ঘন: '${violatingItemName}' এর নূন্যতম ফ্লোর প্রাইস ${curSym}${floorVal.toFixed(2)} এর নিচে যাওয়া যাবে না!`, 'error');
      return false;
    }

    setCart(updatedCart);
    saveLocalCart(updatedCart);
    showToast('পণ্যের দরদাম মূল্য সফলভাবে প্রযোজ্য হয়েছে!', 'success');
    return true;
  };

  // খুচরা <-> পাইকারি প্রাইসিং মোড সুইচার (দরদাম করা আইটেম অক্ষুণ্ণ রেখে)
  const handleSwitchPriceMode = (nextMode) => {
    const normalized = nextMode === 'wholesale' ? 'wholesale' : 'retail';
    setPosPriceMode(normalized);
    if (!Array.isArray(cart) || cart.length === 0) {
      showToast(normalized === 'wholesale' ? 'পাইকারি প্রাইসিং মোড চালু হয়েছে।' : 'খুচরা প্রাইসিং মোড চালু হয়েছে।', 'info');
      return;
    }

    let missingWholesaleCount = 0;
    const updatedCart = cart.map((item) => {
      if (item.isBargained) return item;
      const prodMatch = products.find((p) => String(p.ProductID || '').trim() === String(item.productId || '').trim());
      const varMatch = item.variantId && Array.isArray(prodMatch?.Variants)
        ? prodMatch.Variants.find((v) => String(v.VariantID || v.variantId || '').trim() === String(item.variantId).trim())
        : null;
      const retailVal = Number(
        item.retailPrice !== undefined
          ? item.retailPrice
          : (varMatch?.SellingPrice || prodMatch?.SellingPrice || item.originalSellingPrice || item.sellingPrice || 0)
      );
      const wholesaleVal = Number(
        item.wholesalePrice !== undefined
          ? item.wholesalePrice
          : (varMatch?.WholesalePrice || prodMatch?.WholesalePrice || 0)
      );

      if (normalized === 'wholesale') {
        if (wholesaleVal <= 0) missingWholesaleCount += 1;
        return {
          ...item,
          retailPrice: retailVal,
          wholesalePrice: wholesaleVal,
          sellingPrice: wholesaleVal > 0 ? wholesaleVal : retailVal,
        };
      }
      return {
        ...item,
        retailPrice: retailVal,
        wholesalePrice: wholesaleVal,
        sellingPrice: retailVal > 0 ? retailVal : item.sellingPrice,
      };
    });

    setCart(updatedCart);
    saveLocalCart(updatedCart);
    if (normalized === 'wholesale' && missingWholesaleCount > 0) {
      showToast(`পাইকারি মোড চালু হয়েছে (${missingWholesaleCount}টি পণ্যে পাইকারি দর সেট না থাকায় খুচরা দর রাখা হয়েছে)।`, 'warning');
    } else {
      showToast(normalized === 'wholesale' ? 'কার্টের সব পণ্যে পাইকারি দর প্রযোজ্য হয়েছে।' : 'কার্টের সব পণ্যে খুচরা দর প্রযোজ্য হয়েছে।', 'success');
    }
  };

  // ৫. নতুন স্টক সাবমিট হ্যান্ডলার (Cumulative Stock Input with Variant & Location Support)
  const handleSubmitStock = async (stockPayload) => {
    const targetId = String(stockPayload.productId || '').trim();
    const incoming = Number(stockPayload.incomingQty) || 0;
    const location = stockPayload.location || 'Godown';
    const updatedVariants = stockPayload.updatedVariants || null;
    const isThanUnit = Boolean(stockPayload.isThanUnit);
    const inThans = Number(stockPayload.incomingThans) || (isThanUnit ? incoming : 0);
    const inYards = Number(stockPayload.incomingYards) || 0;

    const updatedProducts = products.map((p) => {
      const isMatch = String(p.ProductID || '').trim() === targetId ||
                      (p.Barcode && String(p.Barcode).trim() === targetId);

      if (isMatch) {
        const prevShopStock = Number(p.StockQuantity || p.StockQuantit || 0);
        const prevGodownStock = Number(p.GodownStock !== undefined ? p.GodownStock : 0);

        let newShopStock = prevShopStock;
        let newGodownStock = prevGodownStock;

        if (location === 'Godown') {
          newGodownStock = prevGodownStock + incoming;
        } else {
          newShopStock = prevShopStock + incoming;
        }

        const prevCost = Number(p.CostPrice || 0);
        const newLotCost = (stockPayload.unitCost !== '' && stockPayload.unitCost !== null && stockPayload.unitCost !== undefined)
          ? Number(stockPayload.unitCost)
          : prevCost;

        // ওয়েইটেড এভারেজ কস্ট (WAC) নির্ণয়
        const targetPrevStock = location === 'Godown' ? prevGodownStock : prevShopStock;
        const targetNewStock = location === 'Godown' ? newGodownStock : newShopStock;
        let weightedCost = newLotCost;
        if (targetNewStock > 0) {
          weightedCost = parseFloat((((targetPrevStock * prevCost) + (incoming * newLotCost)) / targetNewStock).toFixed(2));
        }

        // থান ও গজ হিসাব
        let newTotalThan = Number(p.TotalThan || p.ThanCount || 0);
        let newTotalGoj = Number(p.TotalGoj || p.TotalYards || 0);
        if (isThanUnit) {
          newTotalThan += inThans;
          newTotalGoj += inYards;
        }

        // লোকাল স্টক মুভমেন্ট লেজারে অডিট রেকর্ড
        try {
          recordStockMovementLocally({
            location: location,
            type: 'LOT_IN',
            reasonBangla: `নতুন লট রিস্টক (${stockPayload.supplierName || 'সরবরাহকারী'})${isThanUnit ? ` - ${inThans} থান (${inYards} গজ)` : ''} [${stockPayload.notes || 'লট এন্ট্রি'}]`,
            productId: p.ProductID,
            productName: p.ProductName,
            barcode: p.Barcode,
            unit: isThanUnit ? 'থান' : (p.Unit || 'Pcs'),
            quantity: incoming,
            previousStock: targetPrevStock,
            remainingStock: targetNewStock,
          });
        } catch (e) {
          console.warn('Movement logging error:', e);
        }

        return {
          ...p,
          StockQuantity: newShopStock,
          StockQuantit: newShopStock,
          CurrentStock: newShopStock,
          ShopStock: newShopStock,
          stock: newShopStock,
          GodownStock: newGodownStock,
          godownStock: newGodownStock,
          TotalStock: newShopStock + newGodownStock,
          CostPrice: weightedCost,
          Variants: updatedVariants || p.Variants,
          variants: updatedVariants || p.variants || p.Variants,
          VariantsJSON: updatedVariants ? JSON.stringify(updatedVariants) : (p.VariantsJSON || ''),
          HasVariants: (updatedVariants && updatedVariants.length > 0) ? 'TRUE' : p.HasVariants,
          hasVariants: (updatedVariants && updatedVariants.length > 0) ? true : p.hasVariants,
          TotalThan: isThanUnit ? newTotalThan : 0,
          TotalGoj: isThanUnit ? newTotalGoj : (/গজ|yard/i.test(p.Unit) ? targetNewStock : 0),
          ThanCount: isThanUnit ? newTotalThan : 0,
          TotalYards: isThanUnit ? newTotalGoj : (/গজ|yard/i.test(p.Unit) ? targetNewStock : 0),
          UpdatedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    setProducts(updatedProducts);
    saveLocalProducts(updatedProducts);

    // Gap 3(ক): যদি কোনো পেন্ডিং পারচেজ অর্ডারের মাল রিসিভ করা হয়ে থাকে, PO স্ট্যাটাস 'Received' এ আপডেট
    const linkedPoNum = String(stockPayload.linkedPONumber || '').trim();
    if (linkedPoNum) {
      const updatedPOs = updatePurchaseOrderStatusLocally(linkedPoNum, 'Received', activeUser?.FullName || 'Admin');
      setPurchaseOrders(updatedPOs);
    }

    // Gap 4: মহাজন বাকি (Due) বা পরিশোধিত ক্রয় বিল সরবরাহকারী খতিয়ান ও ব্যালেন্সে অন্তর্ভুক্তি
    const targetSupId = String(stockPayload.supplierId || '').trim();
    const isDue = stockPayload.paymentMode === 'Due';
    const dueAmt = isDue ? (Number(stockPayload.dueAmount) || 0) : 0;
    const paidAmt = !isDue ? (Number(stockPayload.paidAmount) || 0) : 0;

    if (targetSupId && (dueAmt > 0 || paidAmt > 0)) {
      const sups = getLocalSuppliers();
      const supIdx = sups.findIndex(s => 
        String(s.SupplierID).trim() === targetSupId ||
        (stockPayload.supplierName && String(s.CompanyName || s.ContactPerson).trim().toLowerCase() === stockPayload.supplierName.toLowerCase())
      );

      let curPayable = 0;
      if (supIdx !== -1) {
        const totalP = Number(sups[supIdx].TotalPurchased || 0) + (isDue ? dueAmt : paidAmt);
        const totalPd = Number(sups[supIdx].TotalPaid || 0) + (isDue ? 0 : paidAmt);
        const curDue = Math.max(0, (Number(sups[supIdx].CurrentPayable || 0) + (isDue ? dueAmt : 0)));
        sups[supIdx].TotalPurchased = totalP;
        sups[supIdx].TotalPaid = totalPd;
        sups[supIdx].CurrentPayable = curDue;
        sups[supIdx].UpdatedAt = new Date().toISOString();
        curPayable = curDue;
        saveLocalSuppliers(sups);
        setSuppliers(sups);
      }

      recordSupplierLedgerEntryLocally({
        SupplierID: targetSupId,
        SupplierName: stockPayload.supplierName || (supIdx !== -1 ? sups[supIdx].CompanyName : 'মহাজন'),
        SupplierPhone: supIdx !== -1 ? sups[supIdx].Phone : '',
        PO_ID: linkedPoNum || '',
        EntryType: 'Purchase',
        Debit: paidAmt,
        Credit: isDue ? dueAmt : paidAmt,
        Balance: curPayable,
        PaymentMethod: stockPayload.paymentMethod || (isDue ? 'Due' : 'Cash'),
        CollectedBy: activeUser?.FullName || 'Admin',
        Notes: `রিস্টক চালান: ${stockPayload.productName || targetId} (+${incoming} ${isThanUnit ? 'থান' : 'Pcs'})${isDue ? ' [মহাজন বাকি বিল]' : ' [নগদ/ব্যাংক পরিশোধিত]'}`
      });
      setSupplierLedger(getLocalSupplierLedger());
    }

    if (settings.apiUrl) {
      try {
        const res = await postAddStock(settings.apiUrl, stockPayload);
        if (res.success) {
          const confirmedStock = (res.data && res.data.newStock !== undefined) ? Number(res.data.newStock) : null;
          if (confirmedStock !== null) {
            const verifiedProducts = updatedProducts.map((p) => {
              if (String(p.ProductID || '').trim() === targetId || (p.Barcode && String(p.Barcode).trim() === targetId)) {
                if (location === 'Godown') {
                  return { ...p, GodownStock: confirmedStock };
                }
                return { ...p, StockQuantity: confirmedStock, StockQuantit: confirmedStock };
              }
              return p;
            });
            setProducts(verifiedProducts);
            saveLocalProducts(verifiedProducts);
          }
          showToast(`নতুন স্টক সফলভাবে গুগল শিটে রেকর্ড হয়েছে! (${location === 'Godown' ? 'গোডাউনে' : 'দোকানে'} বর্তমান মজুদ: ${confirmedStock ?? 'আপডেট সম্পন্ন'})`, 'success');
        } else {
          showToast(getFriendlyErrorMessage(res, 'সতর্কবার্তা ব্যর্থ হয়েছে।'), 'warning');
        }
      } catch (err) {
        showToast('নেটওয়ার্ক সমস্যা: লোকাল স্টোরেজে সেভ হয়েছে, পরবর্তীতে সিঙ্ক হবে।', 'warning');
      }
    } else {
      showToast(`অফলাইন মোড: ${location === 'Godown' ? 'গোডাউনে' : 'দোকানে'} স্টক লোকাল স্টোরেজে আপডেট হয়েছে।`, 'success');
    }
  };

  // ৬. বিক্রয় সম্পন্ন ও প্রিন্ট হ্যান্ডলার (Complete Sale & Print)
  const handleCompleteSale = async (saleOrder) => {
    setIsProcessingSale(true);

    try {
      // ১. স্থানীয়ভাবে তাৎক্ষণিক স্টক কর্তন (জিরো-লেটেন্সি) - সাপোর্টস সিম্পল, ভ্যারিয়েন্ট এবং কম্বো বান্ডেল
      let updatedProducts = [...products];

      (saleOrder.items || []).forEach((soldItem) => {
        const itemQty = Number(soldItem.quantity) || 1;
        const targetPid = String(soldItem.productId || '').trim();
        const targetVariantId = soldItem.variantId || soldItem.VariantID || null;

        // মূল পণ্য বা ভ্যারিয়েন্ট স্টক কর্তন
        updatedProducts = updatedProducts.map((p) => {
          if (String(p.ProductID || '').trim() === targetPid) {
            const currentStock = Number(p.StockQuantity) || 0;
            const newStock = Math.max(0, currentStock - itemQty);

            let updatedVariants = p.Variants;
            if (targetVariantId && Array.isArray(p.Variants)) {
              updatedVariants = p.Variants.map((v) => {
                if (String(v.VariantID || v.variantId || '').trim() === String(targetVariantId).trim()) {
                  const vStock = Number(v.StockQuantity) || 0;
                  return {
                    ...v,
                    StockQuantity: Math.max(0, vStock - itemQty)
                  };
                }
                return v;
              });
            }

            return {
              ...p,
              StockQuantity: newStock,
              Variants: updatedVariants,
              UpdatedAt: new Date().toISOString()
            };
          }
          return p;
        });

        // যদি কম্বো/বান্ডেল পণ্য হয়, তবে এর কম্পোনেন্ট সাব-আইটেমগুলোর স্টক কর্তন
        const bundleComponents = soldItem.bundleItems || soldItem.BundleItems || [];
        if (Array.isArray(bundleComponents) && bundleComponents.length > 0) {
          bundleComponents.forEach((bSub) => {
            const subPid = String(bSub.productId || bSub.ProductID || '').trim();
            const subMultiplier = Number(bSub.quantity || bSub.Quantity || 1);
            const totalSubDeduct = subMultiplier * itemQty;

            updatedProducts = updatedProducts.map((p) => {
              if (String(p.ProductID || '').trim() === subPid) {
                const subStock = Number(p.StockQuantity) || 0;
                return {
                  ...p,
                  StockQuantity: Math.max(0, subStock - totalSubDeduct),
                  UpdatedAt: new Date().toISOString()
                };
              }
              return p;
            });
          });
        }
      });

      setProducts(updatedProducts);
      saveLocalProducts(updatedProducts);

      // ২. লোকাল সেলস রেকর্ড তৈরি
      const localInvoiceNo = `INV-${new Date().getTime().toString().slice(-6)}`;

      // দোকান স্টক কমার খতিয়ানে বিক্রয় এন্ট্রি সংরক্ষণ
      (saleOrder.items || []).forEach((soldItem) => {
        const itemQty = Number(soldItem.quantity) || 1;
        const targetPid = String(soldItem.productId || '').trim();
        const foundProd = products.find((p) => String(p.ProductID || '').trim() === targetPid || String(p.Barcode || '').trim() === targetPid);
        const prev = foundProd ? Number(foundProd.StockQuantity || 0) : itemQty;
        const remaining = Math.max(0, prev - itemQty);
        recordStockMovementLocally({
          location: 'Shop',
          type: 'SALE',
          reasonBangla: `কাউন্টার পিওএস বিক্রয় (মেমো #${localInvoiceNo})`,
          productId: foundProd ? foundProd.ProductID : targetPid,
          productName: soldItem.productName || foundProd?.ProductName || 'পণ্য',
          barcode: foundProd?.Barcode || '',
          unit: soldItem.unit || foundProd?.Unit || 'Pcs',
          quantity: itemQty,
          previousStock: prev,
          remainingStock: remaining,
          referenceNo: localInvoiceNo,
          operatorName: activeUser?.FullName || 'Cashier'
        });
      });
      setStockMovements(getLocalStockMovements());
      const salePaid = Number(saleOrder.paidAmount !== undefined ? saleOrder.paidAmount : (saleOrder.paymentMethod === 'Due' ? 0 : saleOrder.grandTotal));
      const saleDue = Number(saleOrder.dueAmount !== undefined ? saleOrder.dueAmount : (saleOrder.paymentMethod === 'Due' ? saleOrder.grandTotal : 0));

      const saleStaffEmail = activeUser?.Email || activeUser?.Phone || activeUser?.UserID || '';
      const saleCreatedBy = activeUser?.FullName || activeUser?.Email || activeUser?.Phone || 'POS Cashier';
      const saleUserId = activeUser?.UserID || '';

      const completedSaleRecord = {
        saleId: `SALE-${new Date().getTime()}`,
        invoiceNo: localInvoiceNo,
        timestamp: new Date().toISOString(),
        customerId: saleOrder.customerId,
        customerName: saleOrder.customerName,
        customerPhone: saleOrder.customerPhone,
        customerType: saleOrder.customerType || 'Regular',
        notes: saleOrder.orderNotes || saleOrder.notes || '',
        partyCurrentDue: saleOrder.partyCurrentDue,
        items: saleOrder.items,
        subTotal: saleOrder.subTotal,
        taxPercent: saleOrder.taxPercent,
        taxAmount: saleOrder.taxAmount,
        discountAmount: saleOrder.discountAmount,
        grandTotal: saleOrder.grandTotal,
        paidAmount: salePaid,
        dueAmount: saleDue,
        splitPayments: saleOrder.splitPayments || null,
        paymentMethod: saleOrder.paymentMethod,
        cashierEmail: saleStaffEmail,
        CreatedBy: saleCreatedBy,
        UserID: saleUserId,
      };

      saveSaleLocally(completedSaleRecord);
      setSalesHistory([completedSaleRecord, ...salesHistory]);

      // ডিজিটাল বিক্রয়ের অর্থ স্বয়ংক্রিয়ভাবে ব্যাংক/MFS মার্চেন্ট অ্যাকাউন্টে ক্রেডিট (Auto-Credit to Bank)
      try {
        const pMethod = String(saleOrder.paymentMethod || '').toLowerCase();
        let digitalAmt = 0;
        let targetType = 'bKash';

        if (saleOrder.splitPayments && typeof saleOrder.splitPayments === 'object') {
          // স্প্লিট পেমেন্ট হ্যান্ডলিং
          Object.entries(saleOrder.splitPayments).forEach(([k, val]) => {
            const numVal = Number(val) || 0;
            const lk = String(k).toLowerCase();
            if (numVal > 0 && lk !== 'cash') {
              digitalAmt += numVal;
              if (lk.includes('bkash') || lk.includes('nagad')) targetType = 'bKash';
              else if (lk.includes('card') || lk.includes('bank')) targetType = 'Bank';
            }
          });
        } else if (pMethod !== 'cash') {
          digitalAmt = salePaid;
          if (pMethod.includes('bkash') || pMethod.includes('nagad')) targetType = 'bKash';
          else if (pMethod.includes('card') || pMethod.includes('bank')) targetType = 'Bank';
        }

        if (digitalAmt > 0 && Array.isArray(bankAccounts) && bankAccounts.length > 0) {
          const explicitBankAcc = saleOrder.bankAccountId
            ? bankAccounts.find((a) => String(a.AccountID || '').trim() === String(saleOrder.bankAccountId || '').trim())
            : null;
          const matchedAcc = explicitBankAcc || bankAccounts.find(a =>
            targetType === 'bKash'
              ? (a.AccountType === 'MFS Merchant' || String(a.BankName || '').toLowerCase().includes('bkash'))
              : (a.AccountType === 'Current' || a.AccountType === 'Savings')
          ) || bankAccounts[0];

          if (matchedAcc) {
            const saleBankTx = recordBankTransactionLocally({
              accountId: matchedAcc.AccountID,
              type: 'DEPOSIT',
              amount: digitalAmt,
              referenceNo: localInvoiceNo,
              source: `ডিজিটাল কাউন্টার বিক্রয় (${saleOrder.paymentMethod || 'Digital'})`,
              notes: `ইনভয়েস: #${localInvoiceNo} | গ্রাহক: ${saleOrder.customerName || 'কাউন্টার কাস্টমার'}`,
              date: new Date().toISOString().slice(0, 10),
              performedBy: activeUser?.FullName || 'POS System',
              sourceType: 'pos_sale'
            });
            setBankAccounts(getLocalBankAccounts());
            setBankTransactions(getLocalBankTransactions());
            if (settings.apiUrl && saleBankTx?.transaction) {
              postSaveBankTransaction(settings.apiUrl, saleBankTx.transaction).catch(() => {
                addToOfflineQueue({ _queueType: 'SAVE_BANK_TX', payload: saleBankTx.transaction });
              });
            }
          }
        }
      } catch (bankAutoCreditErr) {
        console.warn('Digital sale auto-credit to bank failed:', bankAutoCreditErr);
      }

      // ছাঁট বান্ডেল বিক্রি হলে FabricWastage স্টেটাসে Sold মার্ক করা
      try {
        const curWastage = getLocalFabricWastage();
        let wastageChanged = false;
        const updatedWastage = curWastage.map(w => {
          const matchingSaleItem = (saleOrder.items || []).find(it =>
            it.productId === w.BundleProductID ||
            (w.BundleBarcode && it.barcode === w.BundleBarcode) ||
            (it.name && it.name.includes(w.ProductName) && it.name.includes('[ছাঁট প্যাক]'))
          );
          if (matchingSaleItem && w.BundleStatus !== 'Sold') {
            wastageChanged = true;
            return {
              ...w,
              BundleStatus: 'Sold',
              SoldAt: new Date().toISOString(),
              RealizedSellingPrice: Number(matchingSaleItem.price || matchingSaleItem.unitPrice || w.BundlePrice || 0)
            };
          }
          return w;
        });
        if (wastageChanged) {
          saveLocalFabricWastage(updatedWastage);
          setFabricWastageList(updatedWastage);
          if (settings.apiUrl) {
            updatedWastage.filter(w => w.BundleStatus === 'Sold').forEach(w => {
              postSaveFabricWastage(settings.apiUrl, w).catch(() => {});
            });
          }
        }
      } catch (err) {
        console.warn('Error updating wastage bundle status on sale:', err);
      }

      // ২.১ ওমনিচ্যানেল ইউনিফাইড অর্ডার সিস্টেমে ইন-স্টোর (POS) অর্ডার তৈরি ও সেভ করা
      const posOrderRecord = {
        OrderID: localInvoiceNo,
        OrderNumber: localInvoiceNo,
        OrderDate: completedSaleRecord.timestamp,
        CustomerName: saleOrder.customerName || 'কাউন্টার কাস্টমার',
        CustomerPhone: saleOrder.customerPhone || '',
        CustomerAddress: saleOrder.customerAddress || 'ইন-স্টোর কাউন্টার',
        CustomerType: saleOrder.customerType || 'Regular',
        Notes: saleOrder.orderNotes || saleOrder.notes || '',
        OrderSource: 'In-Store / POS',
        Items: (saleOrder.items || []).map((i) => ({
          productId: i.productId,
          productName: i.productName,
          quantity: Number(i.quantity) || 1,
          sellingPrice: Number(i.sellingPrice) || 0,
          costPrice: Number(i.costPrice) || 0,
          category: i.category || 'General',
          barcode: i.barcode || ''
        })),
        SubTotal: Number(saleOrder.subTotal) || 0,
        DiscountAmount: Number(saleOrder.discountAmount) || 0,
        DeliveryCharge: 0,
        TotalAmount: Number(saleOrder.grandTotal) || 0,
        AdvancePaid: salePaid,
        DueAmount: saleDue,
        CourierName: 'Counter Pickup',
        Status: 'Delivered',
        PaymentStatus: saleDue > 0 ? (salePaid > 0 ? 'Partial' : 'Unpaid') : 'Paid',
        PaymentMethod: saleOrder.paymentMethod || 'Cash',
        RiskLevel: 'Low',
        StockReserved: true,
        CreatedBy: activeUser?.FullName || activeUser?.Email || 'POS Cashier',
        ActivityLog: [
          {
            timestamp: new Date().toISOString(),
            action: 'ইন-স্টোর পিওএস (POS) কাউন্টার থেকে সরাসরি বিক্রয় ও ক্যাশ মেমো সম্পন্ন',
            actor: activeUser?.FullName || 'POS Cashier'
          }
        ]
      };
      saveOrUpdateOrderLocally(posOrderRecord);
      setOrders(getLocalOrders());

      // ৩. কার্ট খালি করা এবং ভিউ রিসেট করা (হোলসেল হাবের চালান হলে মূল POS কার্ট অক্ষুণ্ণ থাকবে)
      if (!saleOrder.skipClearPosCart) {
        setCart([]);
        setDiscountAmount(0);
        saveLocalCart([]);
        setCurrentView('pos');
      }
      playCashChime();

      // ৩.১ গ্রাহক ডাটাবেস ও বাকির খাতা আপডেট (Customer Database & Ledger Persistence)
      if (saleOrder.customerName || saleOrder.customerPhone) {
        const updatedCustList = saveOrUpdateCustomerLocally({
          CustomerName: saleOrder.customerName,
          Phone: saleOrder.customerPhone,
          Email: saleOrder.customerEmail,
          Address: saleOrder.customerAddress,
          CustomerType: saleOrder.customerType,
          CustomerID: saleOrder.customerId,
        }, saleOrder.grandTotal, saleDue, salePaid, Number(saleOrder.loyaltyEarned) || 0, Number(saleOrder.loyaltyRedeemed) || 0);
        setCustomers(updatedCustList);

        // যদি বিক্রয়ে বকেয়া (Due) থাকে, তবে কাস্টমার লেজারে ডেবিট (Sale on Credit) এন্ট্রি সংরক্ষণ (সঠিক Balance সহ)
        if (saleDue > 0) {
          const matchedCust = updatedCustList.find(c =>
            (saleOrder.customerId && String(c.CustomerID || '').trim() === String(saleOrder.customerId).trim()) ||
            (saleOrder.customerPhone && String(c.Phone || '').trim() === String(saleOrder.customerPhone).trim()) ||
            (saleOrder.customerName && String(c.CustomerName || '').trim().toLowerCase() === String(saleOrder.customerName).trim().toLowerCase())
          );
          const custId = saleOrder.customerId || matchedCust?.CustomerID || `CUST-${saleOrder.customerPhone}`;
          const balanceAfterSale = Number(matchedCust?.CurrentDue ?? saleDue);
          recordCustomerLedgerEntryLocally({
            CustomerID: custId,
            CustomerName: saleOrder.customerName,
            CustomerPhone: saleOrder.customerPhone,
            OrderID: localInvoiceNo,
            InvoiceNo: localInvoiceNo,
            EntryType: 'Sale',
            Debit: saleDue,
            Credit: 0,
            Balance: balanceAfterSale,
            PaymentMethod: saleOrder.paymentMethod,
            TrxID: saleOrder.transactionRef || '',
            CollectedBy: activeUser?.FullName || activeUser?.Email || 'POS Cashier',
            Notes: saleOrder.paymentMethod === 'Split' ? 'মাল্টি-পেমেন্ট স্প্লিট বাকি' : 'ইনভয়েস বিক্রয়ের বাকি'
          });
          setCustomerLedger(getLocalCustomerLedger());
        }

        // অসম্পূর্ণ কার্ট যদি অর্ডার করা হয়ে থাকে, তবে স্বয়ংক্রিয়ভাবে 'Recovered' মার্ক করা
        if (saleOrder.cartId) {
          const updatedCarts = updateAbandonedCartStatusLocally(saleOrder.cartId, 'Recovered', `অর্ডার সম্পন্ন: ${localInvoiceNo}`);
          setAbandonedCarts(updatedCarts);
        }
      }

      // ৪. যদি ইউজার 'বিক্রয় ও প্রিন্ট করুন' চেপে থাকেন, তবে ইনভয়েস ডায়ালগ চালু
      if (saleOrder.shouldPrint) {
        setActiveInvoiceData(completedSaleRecord);
        setAutoTriggerPrint(true);
        setIsInvoiceModalOpen(true);
      }

      // ৫. ব্যাকএন্ড API-এ অর্ডার পুশ
      if (settings.apiUrl) {
        try {
          const response = await postCreateSale(settings.apiUrl, {
            items: saleOrder.items.map((i) => ({
              productId: i.productId,
              quantity: i.quantity,
              sellingPrice: i.sellingPrice,
              costPrice: i.costPrice,
            })),
            customerName: saleOrder.customerName,
            customerPhone: saleOrder.customerPhone,
            customerEmail: saleOrder.customerEmail || '',
            customerAddress: saleOrder.customerAddress || '',
            customerType: saleOrder.customerType || 'Regular',
            customerId: saleOrder.customerId || '',
            notes: saleOrder.orderNotes || saleOrder.notes || '',
            discountAmount: saleOrder.discountAmount,
            paymentMethod: saleOrder.paymentMethod,
            receivedCash: saleOrder.receivedCash,
            changeDue: saleOrder.changeDue,
            transactionRef: saleOrder.transactionRef,
            paidAmount: salePaid,
            dueAmount: saleDue,
            splitPayments: saleOrder.splitPayments || null,
            loyaltyEarned: Number(saleOrder.loyaltyEarned) || 0,
            loyaltyRedeemed: Number(saleOrder.loyaltyRedeemed) || 0,
            cartId: saleOrder.cartId || '',
            cashierEmail: saleStaffEmail,
            CreatedBy: saleCreatedBy,
            UserID: saleUserId,
          });

          if (response.success && response.data) {
            const serverInvoiceNo = response.data.invoiceNo;
            completedSaleRecord.invoiceNo = serverInvoiceNo;
            saveSaleLocally(completedSaleRecord);
            setSalesHistory(getLocalSalesHistory());

            // ক্লাউড ইনভয়েস নম্বরে লোকাল অর্ডারও আপডেট
            posOrderRecord.OrderID = serverInvoiceNo;
            posOrderRecord.OrderNumber = serverInvoiceNo;
            saveOrUpdateOrderLocally(posOrderRecord);
            setOrders(getLocalOrders());

            if (saleOrder.shouldPrint) {
              setActiveInvoiceData({ ...completedSaleRecord });
            }
            showToast(`অর্ডার সম্পন্ন! ইনভয়েস: ${serverInvoiceNo}`, 'success');
          } else {
            showToast('অর্ডার লোকালভাবে সফল হয়েছে, শিট সিঙ্ক অপেক্ষমান।', 'warning');
          }
        } catch (apiErr) {
          addToOfflineQueue(completedSaleRecord);
          showToast('অফলাইন মোড: অর্ডার লোকাল ক্যাশে সেভ হয়েছে।', 'info');
        }
      } else {
        showToast('অর্ডার সফলভাবে সম্পন্ন হয়েছে!', 'success');
      }

      // ফেজ ৭: স্টোর ক্রেডিট ভাউচার ব্যবহার করা হয়ে থাকলে তা রিডিম হিসেবে চিহ্নিত করা
      if (saleOrder.creditNoteCode) {
        handleRedeemStoreCredit(saleOrder.creditNoteCode).catch(() => {});
      }

    } catch (error) {
      showToast(getFriendlyErrorMessage(error, 'অর্ডার সম্পন্ন করতে সমস্যা ব্যর্থ হয়েছে।'), 'error');
    } finally {
      setIsProcessingSale(false);
    }
  };

  // ৬.১ কাস্টমার বকেয়া আদায় হ্যান্ডলার (Customer Payment / Due Collection + Bank Auto-Deposit + Audit + Offline Queue)
  const handleRecordCustomerPayment = async (paymentData) => {
    try {
      const collectorName = activeUser?.FullName || activeUser?.Email || 'POS Cashier';
      const paymentPayload = {
        ...paymentData,
        CollectedBy: collectorName,
        collectedBy: collectorName,
      };
      const result = recordCustomerPaymentLocally(paymentPayload);
      setCustomerLedger(getLocalCustomerLedger());
      setCustomers(getLocalCustomers());
      if (paymentData.orderId) setOrders(getLocalOrders());
      if (paymentData.invoiceNo || paymentData.orderId) setSalesHistory(getLocalSalesHistory());

      // ডিজিটাল মাধ্যম (bKash / Nagad / Bank) হলে নির্বাচিত/ম্যাচিং ব্যাংক/MFS অ্যাকাউন্টে DEPOSIT ও গুগল শিট সিঙ্ক
      try {
        creditBankAccountForPayment({
          paymentMethod: paymentData.paymentMethod || 'Cash',
          amount: paymentData.amount || 0,
          bankAccountId: paymentData.bankAccountId || '',
          referenceNo: result.data?.LedgerID || paymentData.trxId || '',
          source: `বকেয়া আদায় (${paymentData.paymentMethod || 'Digital'})`,
          notes: `গ্রাহক: ${paymentData.customerName || 'Customer'}${paymentData.orderId ? ` | বিল: ${paymentData.orderId}` : ''}`,
          performedBy: collectorName,
          sourceType: 'due_collection',
        });
      } catch (bankErr) {
        console.warn('Customer payment auto bank deposit warning:', bankErr);
      }

      // অডিট ট্রেইল লগ
      const auditEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: collectorName,
        userRole: activeUser?.Role || 'Admin',
        actionType: 'CUSTOMER_DUE_COLLECTION',
        module: 'CustomerLedger',
        description: `গ্রাহক "${paymentData.customerName}" (${paymentData.customerPhone || ''}) থেকে ৳${paymentData.amount} বকেয়া আদায় (${paymentData.paymentMethod || 'Cash'})`,
        details: result.data,
      });
      setAuditLogs(getLocalAuditLogs());

      showToast(`৳${paymentData.amount} বকেয়া আদায় সফলভাবে লিপিবদ্ধ হয়েছে!`, 'success');

      if (settings.apiUrl) {
        try {
          const cloudRes = await postRecordCustomerPayment(settings.apiUrl, paymentPayload);
          if (!cloudRes || !cloudRes.success) {
            addToOfflineQueue({ _queueType: 'CUSTOMER_PAYMENT', payload: paymentPayload, queuedAt: new Date().toISOString() });
          }
          postLogAuditEvent(settings.apiUrl, auditEntry).catch(() => {});
        } catch (cloudErr) {
          addToOfflineQueue({ _queueType: 'CUSTOMER_PAYMENT', payload: paymentPayload, queuedAt: new Date().toISOString() });
          showToast('অফলাইন/সিঙ্ক বিলম্বিত: বকেয়া আদায় অফলাইন কিউতে সেভ হয়েছে।', 'info');
        }
      }
      return result;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'বকেয়া আদায় এন্ট্রি ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  // ৬.১.১ ম্যানুয়াল বাকি / পূর্বের জের (OpeningDue), পণ্যভিত্তিক বাকি বিক্রয় (Sale + স্টক/সেলস সিঙ্ক) অথবা সমন্বয়/মওকুফ (Adjustment) হ্যান্ডলার
  const handleAddCustomerDue = async (dueData) => {
    try {
      const actorName = activeUser?.FullName || activeUser?.Email || 'Admin';
      const isReduction = String(dueData.entryType || '') === 'Adjustment';
      const itemsList = Array.isArray(dueData.items) ? dueData.items : [];
      const shouldDeductStock = Boolean(dueData.deductStock) && !isReduction && itemsList.length > 0;
      const paidAmt = !isReduction ? Math.max(0, Number(dueData.paidAmount || 0) || 0) : 0;
      const totalBill = Number(dueData.totalBill || dueData.amount || 0);

      // ১. যদি স্টক কর্তন চালু থাকে, আগে লোকাল পণ্যের ও ভ্যারিয়েন্টের মোট স্টক পর্যাপ্ততা (aggregated) যাচাই করা
      if (shouldDeductStock) {
        const aggProdQty = {};
        const aggVarQty = {};
        for (const it of itemsList) {
          const pid = String(it.productId || '').trim();
          const prod = products.find((p) => String(p.ProductID || '').trim() === pid);
          if (!prod) {
            const msg = `'${it.productName || pid}' ইনভেন্টরিতে পাওয়া যায়নি।`;
            showToast(msg, 'error');
            return { success: false, message: msg };
          }
          const req = Number(it.quantity) || 0;
          if (req <= 0) {
            const msg = `'${prod.ProductName}'-এর সঠিক পরিমাণ দিন।`;
            showToast(msg, 'warning');
            return { success: false, message: msg };
          }
          aggProdQty[pid] = (aggProdQty[pid] || 0) + req;
          const avail = Number(prod.StockQuantity) || 0;
          if (avail < aggProdQty[pid]) {
            const msg = `'${prod.ProductName}'-এর পর্যাপ্ত স্টক নেই! বর্তমান মজুদ: ${avail}, মোট প্রয়োজন: ${aggProdQty[pid]}`;
            showToast(msg, 'error');
            return { success: false, message: msg };
          }

          const vId = String(it.variantId || '').trim();
          if (vId) {
            let vars = Array.isArray(prod.Variants) && prod.Variants.length > 0 ? prod.Variants : [];
            if (vars.length === 0 && typeof prod.VariantsJSON === 'string' && prod.VariantsJSON.trim()) {
              try { vars = JSON.parse(prod.VariantsJSON); } catch { vars = []; }
            }
            const matchedVar = Array.isArray(vars)
              ? vars.find((v) => String(v.VariantID || v.variantId || '').trim() === vId)
              : null;
            if (matchedVar) {
              const vKey = `${pid}::${vId}`;
              aggVarQty[vKey] = (aggVarQty[vKey] || 0) + req;
              const vAvail = Number(matchedVar.StockQuantity) || 0;
              if (vAvail < aggVarQty[vKey]) {
                const msg = `'${prod.ProductName} (${it.variantName || vId})'-এর পর্যাপ্ত স্টক নেই! বর্তমান মজুদ: ${vAvail}, মোট প্রয়োজন: ${aggVarQty[vKey]}`;
                showToast(msg, 'error');
                return { success: false, message: msg };
              }
            }
          }
        }
      }

      const resolvedInvoiceNo = shouldDeductStock
        ? (String(dueData.invoiceNo || '').trim() || `INV-${Date.now().toString().slice(-6)}`)
        : String(dueData.invoiceNo || '').trim();
      const resolvedOrderId = String(dueData.orderId || '').trim() || resolvedInvoiceNo;

      const duePayload = {
        ...dueData,
        invoiceNo: resolvedInvoiceNo,
        orderId: resolvedOrderId,
        collectedBy: actorName,
        CollectedBy: actorName,
      };
      const result = recordCustomerDueLocally(duePayload);
      if (!result || !result.success) {
        showToast(result?.message || 'বকেয়া এন্ট্রি করা যায়নি।', 'error');
        return result;
      }
      setCustomers(getLocalCustomers());
      setCustomerLedger(getLocalCustomerLedger());

      // ২. যদি স্টক কর্তন চালু থাকে -> লোকাল ইনভেন্টরি (ভ্যারিয়েন্টসহ), StockMovements এবং SalesHistory আপডেট
      if (shouldDeductStock) {
        const nowIso = new Date().toISOString();
        let updatedProducts = [...products];
        itemsList.forEach((soldItem) => {
          const itemQty = Number(soldItem.quantity) || 0;
          const targetPid = String(soldItem.productId || '').trim();
          const targetVid = String(soldItem.variantId || '').trim();
          const foundProd = updatedProducts.find((p) => String(p.ProductID || '').trim() === targetPid);
          const prevStock = foundProd ? (Number(foundProd.StockQuantity) || 0) : itemQty;
          const newStock = Math.max(0, Math.round((prevStock - itemQty) * 10000) / 10000);

          updatedProducts = updatedProducts.map((p) => {
            if (String(p.ProductID || '').trim() === targetPid) {
              let updatedVars = Array.isArray(p.Variants) ? p.Variants : null;
              if (!updatedVars && typeof p.VariantsJSON === 'string' && p.VariantsJSON.trim()) {
                try { updatedVars = JSON.parse(p.VariantsJSON); } catch { updatedVars = null; }
              }
              if (targetVid && Array.isArray(updatedVars)) {
                updatedVars = updatedVars.map((v) => {
                  if (String(v.VariantID || v.variantId || '').trim() === targetVid) {
                    const vStk = Number(v.StockQuantity) || 0;
                    return {
                      ...v,
                      StockQuantity: Math.max(0, Math.round((vStk - itemQty) * 10000) / 10000),
                    };
                  }
                  return v;
                });
              }
              return {
                ...p,
                StockQuantity: newStock,
                Variants: updatedVars || p.Variants,
                variants: updatedVars || p.variants || p.Variants,
                VariantsJSON: updatedVars ? JSON.stringify(updatedVars) : (p.VariantsJSON || ''),
                UpdatedAt: nowIso,
              };
            }
            return p;
          });

          recordStockMovementLocally({
            location: 'Shop',
            type: 'SALE',
            reasonBangla: `বাকির খাতা বিক্রয় (মেমো #${resolvedInvoiceNo})`,
            productId: targetPid,
            productName: `${soldItem.productName || foundProd?.ProductName || 'পণ্য'}${soldItem.variantName ? ` (${soldItem.variantName})` : ''}`,
            barcode: foundProd?.Barcode || '',
            unit: soldItem.unit || foundProd?.Unit || 'Pcs',
            quantity: itemQty,
            previousStock: prevStock,
            remainingStock: newStock,
            referenceNo: resolvedInvoiceNo,
            operatorName: actorName,
          });
        });
        setProducts(updatedProducts);
        saveLocalProducts(updatedProducts);
        setStockMovements(getLocalStockMovements());

        const duePayMethod = dueData.paymentMethod && dueData.paymentMethod !== 'Due' ? dueData.paymentMethod : 'Cash';
        const completedSaleRecord = {
          saleId: `SALE-${Date.now()}`,
          invoiceNo: resolvedInvoiceNo,
          timestamp: nowIso,
          customerId: result.data.CustomerID,
          customerName: result.data.CustomerName,
          customerPhone: result.data.CustomerPhone,
          items: itemsList,
          subTotal: totalBill,
          taxPercent: 0,
          taxAmount: 0,
          discountAmount: 0,
          grandTotal: totalBill,
          paidAmount: paidAmt,
          dueAmount: Number(dueData.amount || 0),
          splitPayments: paidAmt > 0 ? { [duePayMethod]: paidAmt } : null,
          paymentMethod: paidAmt > 0 ? (Number(dueData.amount || 0) > 0 ? 'Split' : duePayMethod) : 'Due',
          cashierEmail: activeUser?.Email || actorName,
        };
        saveSaleLocally(completedSaleRecord);
        setSalesHistory((prev) => [completedSaleRecord, ...(Array.isArray(prev) ? prev : [])]);
      }

      // ৩. আংশিক নগদ জমা ডিজিটাল মাধ্যমে হলে নির্বাচিত/ম্যাচিং ব্যাংক/MFS অ্যাকাউন্টে DEPOSIT ও গুগল শিট সিঙ্ক
      try {
        creditBankAccountForPayment({
          paymentMethod: dueData.paymentMethod || 'Cash',
          amount: paidAmt,
          bankAccountId: dueData.bankAccountId || '',
          referenceNo: resolvedInvoiceNo || result.data?.LedgerID || dueData.trxId || '',
          source: `বাকির খাতায় আংশিক জমা (${dueData.paymentMethod || 'Digital'})`,
          notes: `গ্রাহক: ${result.data.CustomerName}${resolvedInvoiceNo ? ` | মেমো: ${resolvedInvoiceNo}` : ''}`,
          performedBy: actorName,
          sourceType: 'due_collection',
        });
      } catch (bankErr) {
        console.warn('Due entry partial payment auto bank deposit warning:', bankErr);
      }

      const auditEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: actorName,
        userRole: activeUser?.Role || 'Admin',
        actionType: isReduction ? 'CUSTOMER_DUE_ADJUSTMENT' : 'CUSTOMER_DUE_ENTRY',
        module: 'CustomerLedger',
        description: isReduction
          ? `গ্রাহক "${result.data.CustomerName}"-এর ৳${dueData.amount} বকেয়া সমন্বয়/মওকুফ (${dueData.notes || ''})`
          : `গ্রাহক "${result.data.CustomerName}"-এর ৳${dueData.amount} বাকি যোগ${itemsList.length > 0 ? ` (${itemsList.length}টি পণ্য${shouldDeductStock ? ', স্টক সমন্বয়সহ' : ''})` : ''}`,
        details: result.data,
      });
      setAuditLogs(getLocalAuditLogs());

      showToast(
        isReduction
          ? `৳${dueData.amount} বকেয়া সমন্বয় সফল হয়েছে!`
          : `৳${dueData.amount} বাকি সফলভাবে যুক্ত হয়েছে!`,
        'success'
      );

      if (settings.apiUrl) {
        const cloudPayload = {
          ...duePayload,
          ledgerId: result.data.LedgerID,
          customerId: result.data.CustomerID,
          itemsJson: result.data.ItemsJSON || '',
        };
        try {
          const cloudRes = await postAddCustomerDue(settings.apiUrl, cloudPayload);
          if (!cloudRes || !cloudRes.success) {
            addToOfflineQueue({ _queueType: 'CUSTOMER_DUE', payload: cloudPayload, queuedAt: new Date().toISOString() });
          }
          postLogAuditEvent(settings.apiUrl, auditEntry).catch(() => {});
        } catch {
          addToOfflineQueue({ _queueType: 'CUSTOMER_DUE', payload: cloudPayload, queuedAt: new Date().toISOString() });
          showToast('অফলাইন/সিঙ্ক বিলম্বিত: এন্ট্রি অফলাইন কিউতে সেভ হয়েছে।', 'info');
        }
      }
      return result;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'বকেয়া এন্ট্রি ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  // ৬.২ কাস্টমার ক্রেডিট লিমিট আপডেট হ্যান্ডলার
  const handleUpdateCustomerCreditLimit = async (customerId, creditLimit, customerPhone) => {
    try {
      const updatedCustList = updateCustomerCreditLimitLocally(customerId, creditLimit, customerPhone);
      setCustomers(updatedCustList);

      const actorName = activeUser?.FullName || activeUser?.Email || 'Admin';
      const auditEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: actorName,
        userRole: activeUser?.Role || 'Admin',
        actionType: 'UPDATE_CREDIT_LIMIT',
        module: 'CustomerLedger',
        description: `গ্রাহক (${customerId || customerPhone}) ক্রেডিট লিমিট ৳${Number(creditLimit).toLocaleString('en-IN')} সেট করা হয়েছে`,
        details: { customerId, customerPhone, creditLimit },
      });
      setAuditLogs(getLocalAuditLogs());

      showToast(`ক্রেডিট লিমিট আপডেট হয়েছে: ৳${Number(creditLimit).toLocaleString('en-IN')}`, 'success');

      if (settings.apiUrl) {
        const limitPayload = { customerId, creditLimit, customerPhone };
        try {
          const cloudRes = await postUpdateCustomerCreditLimit(settings.apiUrl, customerId, creditLimit, customerPhone);
          if (!cloudRes || !cloudRes.success) {
            addToOfflineQueue({ _queueType: 'CREDIT_LIMIT', payload: limitPayload, queuedAt: new Date().toISOString() });
          }
          postLogAuditEvent(settings.apiUrl, auditEntry).catch(() => {});
        } catch (cloudErr) {
          addToOfflineQueue({ _queueType: 'CREDIT_LIMIT', payload: limitPayload, queuedAt: new Date().toISOString() });
        }
      }
      return { success: true };
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'ক্রেডিট লিমিট আপডেট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      return { success: false, message: err.message };
    }
  };

  // ৬.৪ অর্ডার ম্যানেজমেন্ট হ্যান্ডলারসমূহ (Order Management Handlers)
  const handleSaveOrder = async (orderData) => {
    try {
      // ১. যদি স্টক রিজার্ভ অন থাকে, তাৎক্ষণিকভাবে পণ্যগুলোর স্টক কর্তন (জিরো-লেটেন্সি)
      if (orderData.StockReserved && Array.isArray(orderData.Items)) {
        const updatedProducts = products.map((p) => {
          const item = orderData.Items.find((i) => (i.productId || i.ProductID) === p.ProductID);
          if (item) {
            const currentStock = Number(p.StockQuantity) || 0;
            return {
              ...p,
              StockQuantity: Math.max(0, currentStock - Number(item.quantity)),
              UpdatedAt: new Date().toISOString(),
            };
          }
          return p;
        });
        setProducts(updatedProducts);
        saveLocalProducts(updatedProducts);
      }

      // ২. কাস্টমার ডাটাবেস ও (যদি SyncToCustomerLedger অন থাকে) বাকির খাতা আপডেট
      if (orderData.CustomerName && orderData.CustomerPhone) {
        const orderDue = orderData.SyncToCustomerLedger ? Number(orderData.DueAmount || 0) : 0;
        const orderPaid = orderData.SyncToCustomerLedger ? Number(orderData.AdvancePaid || 0) : Number(orderData.TotalAmount || 0);
        const updatedCustList = saveOrUpdateCustomerLocally({
          CustomerName: orderData.CustomerName,
          Phone: orderData.CustomerPhone,
          Address: orderData.CustomerAddress,
          CustomerType: 'Regular',
        }, orderData.TotalAmount, orderDue, orderPaid);
        setCustomers(updatedCustList);

        if (orderDue > 0) {
          const matchedCust = updatedCustList.find((c) => String(c.Phone || '').trim() === String(orderData.CustomerPhone).trim());
          recordCustomerLedgerEntryLocally({
            CustomerID: matchedCust?.CustomerID || `CUST-${orderData.CustomerPhone}`,
            CustomerName: orderData.CustomerName,
            CustomerPhone: orderData.CustomerPhone,
            OrderID: orderData.OrderID,
            InvoiceNo: orderData.OrderID,
            EntryType: 'Sale',
            Debit: orderDue,
            Credit: 0,
            Balance: Number(matchedCust?.CurrentDue ?? orderDue),
            PaymentMethod: orderData.PaymentMethod || 'COD',
            TrxID: orderData.TransactionID || '',
            CollectedBy: activeUser?.FullName || 'Admin',
            Notes: `অর্ডার #${orderData.OrderID} থেকে বকেয়া`,
          });
          setCustomerLedger(getLocalCustomerLedger());
        }
      }

      // ৩. লোকাল অর্ডারে সেভ
      const updatedOrders = saveOrUpdateOrderLocally(orderData);
      setOrders(updatedOrders);
      showToast(`অর্ডার ${orderData.OrderID} সফলভাবে তৈরি হয়েছে!`, 'success');

      // ৪. গুগল শিট ব্যাকএন্ডে সিঙ্ক
      if (settings.apiUrl) {
        try {
          const ordRes = await postCreateOrder(settings.apiUrl, orderData);
          if (!ordRes || (!ordRes.success && ordRes.offline)) {
            addToOfflineQueue({ _queueType: 'CREATE_ORDER', payload: orderData });
          }
        } catch (apiErr) {
          console.warn('Order cloud sync delayed:', apiErr);
          addToOfflineQueue({ _queueType: 'CREATE_ORDER', payload: orderData });
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'অর্ডার তৈরি করতে সমস্যা ব্যর্থ হয়েছে।'), 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus, trackingId = null, courierName = null) => {
    try {
      const targetOrder = orders.find((o) => o.OrderID === orderId);
      if (!targetOrder) return;

      const prevStatus = targetOrder.Status;

      // ১. অটোমেটিক রিস্টক (Restock on Return or Cancellation)
      if (
        (newStatus === 'Returned' || newStatus === 'Cancelled') &&
        prevStatus !== 'Returned' &&
        prevStatus !== 'Cancelled' &&
        targetOrder.StockReserved &&
        Array.isArray(targetOrder.Items)
      ) {
        const restockedProducts = products.map((p) => {
          const item = targetOrder.Items.find((i) => (i.productId || i.ProductID) === p.ProductID);
          if (item) {
            const currentStock = Number(p.StockQuantity) || 0;
            return {
              ...p,
              StockQuantity: currentStock + Number(item.quantity),
              UpdatedAt: new Date().toISOString(),
            };
          }
          return p;
        });
        setProducts(restockedProducts);
        saveLocalProducts(restockedProducts);
        showToast('রিটার্ন/বাতিলকৃত পণ্যের স্টক মূল ইনভেন্টরিতে ফেরত যোগ করা হয়েছে!', 'info');
      }

      // বিপরীতভাবে: যদি পূর্বে রিটার্ন/ক্যানসেল ছিল এবং এখন আবার কনফার্ম বা ডেলিভারি করা হয়
      if (
        (prevStatus === 'Returned' || prevStatus === 'Cancelled') &&
        newStatus !== 'Returned' &&
        newStatus !== 'Cancelled' &&
        targetOrder.StockReserved &&
        Array.isArray(targetOrder.Items)
      ) {
        const deductedProducts = products.map((p) => {
          const item = targetOrder.Items.find((i) => (i.productId || i.ProductID) === p.ProductID);
          if (item) {
            const currentStock = Number(p.StockQuantity) || 0;
            return {
              ...p,
              StockQuantity: Math.max(0, currentStock - Number(item.quantity)),
              UpdatedAt: new Date().toISOString(),
            };
          }
          return p;
        });
        setProducts(deductedProducts);
        saveLocalProducts(deductedProducts);
      }

      // ২. লোকাল স্টোরেজে স্ট্যাটাস আপডেট
      const updatedOrders = updateOrderStatusLocally(orderId, newStatus, trackingId, courierName);
      setOrders(updatedOrders);

      // GAP 7: অর্ডার স্ট্যাটাস পরিবর্তনের সাথে সাথে SalesHistory সিঙ্ক করা
      updateSaleStatusLocally(orderId, newStatus);
      if (targetOrder.InvoiceNo) {
        updateSaleStatusLocally(targetOrder.InvoiceNo, newStatus);
      }
      setSalesHistory(getLocalSalesHistory());

      showToast(`অর্ডার ${orderId} স্ট্যাটাস '${newStatus}'-এ পরিবর্তিত হয়েছে।`, 'success');

      // ৩. ক্লাউড সিঙ্ক
      if (settings.apiUrl) {
        const statusPayload = {
          orderId,
          status: newStatus,
          trackingId: trackingId !== null ? trackingId : targetOrder.TrackingID,
          courierName: courierName !== null ? courierName : targetOrder.CourierName,
        };
        try {
          const stRes = await postUpdateOrderStatus(settings.apiUrl, statusPayload);
          if (!stRes || (!stRes.success && stRes.offline)) {
            addToOfflineQueue({ _queueType: 'UPDATE_ORDER_STATUS', payload: statusPayload });
          }
        } catch (apiErr) {
          console.warn('Update order status cloud sync delayed:', apiErr);
          addToOfflineQueue({ _queueType: 'UPDATE_ORDER_STATUS', payload: statusPayload });
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'স্ট্যাটাস পরিবর্তন ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // বাল্ক অর্ডার স্ট্যাটাস আপডেট হ্যান্ডলার (Bulk Order Status Updater)
  const handleBulkUpdateStatus = async (orderIds, newStatus) => {
    if (!orderIds || orderIds.length === 0) return;
    try {
      let latestOrders = getLocalOrders();
      for (const id of orderIds) {
        latestOrders = updateOrderStatusLocally(id, newStatus, null, null, activeUser?.FullName || 'Admin');
        updateSaleStatusLocally(id, newStatus);
      }
      setOrders(latestOrders);
      setSalesHistory(getLocalSalesHistory());
      showToast(`${orderIds.length}টি অর্ডারের স্ট্যাটাস সফলভাবে '${newStatus}'-এ আপডেট হয়েছে!`, 'success');

      if (settings.apiUrl) {
        await postBulkUpdateOrderStatus(settings.apiUrl, {
          orderIds: orderIds,
          status: newStatus
        });
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'বাল্ক আপডেট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // Steadfast Courier ১-ক্লিক বাল্ক বুকিং হ্যান্ডলার
  const handleSteadfastBulkDispatch = async (selectedOrders) => {
    if (!selectedOrders || selectedOrders.length === 0) {
      return { success: false, message: 'বুকিংয়ের জন্য কোনো অর্ডার পাওয়া যায়নি।' };
    }
    if (!settings.apiUrl) {
      showToast('গুগল শিট API URL পাওয়া যায়নি। Settings চেক করুন।', 'error');
      return { success: false, message: 'API URL অনুপস্থিত' };
    }

    try {
      const res = await postSteadfastBulkDispatch(settings.apiUrl, {
        orders: selectedOrders,
        apiKey: settings.SteadfastApiKey,
        secretKey: settings.SteadfastSecretKey
      });

      if (res.success) {
        let latestOrders = getLocalOrders();
        selectedOrders.forEach(ord => {
          const inv = String(ord.OrderNumber || ord.orderNumber || ord.OrderID || ord.orderId || '').trim();
          const trk = (res.data?.trackingMap && res.data.trackingMap[inv]) || '';
          const cid = (res.data?.consignmentMap && res.data.consignmentMap[inv]) || '';
          latestOrders = updateOrderStatusLocally(
            ord.OrderID || ord.orderId,
            'In Transit',
            trk || null,
            'Steadfast',
            activeUser?.FullName || 'Admin',
            cid || null
          );
        });
        setOrders(latestOrders);
        showToast(res.message || `${selectedOrders.length}টি অর্ডার Steadfast-এ সফলভাবে বুকিং হয়েছে!`, 'success');
      } else {
        showToast(getFriendlyErrorMessage(res, 'Steadfast বুকিং ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      }
      return res;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'Steadfast সার্ভার ত্রুটি ব্যর্থ হয়েছে।'), 'error');
      return { success: false, message: err.message };
    }
  };

  // Steadfast লাইভ ট্র্যাকিং স্ট্যাটাস চেক
  const handleSteadfastCheckStatus = async (order) => {
    if (!settings.apiUrl) {
      showToast('গুগল শিট API URL পাওয়া যায়নি।', 'error');
      return null;
    }
    try {
      const res = await postSteadfastCheckStatus(settings.apiUrl, {
        consignmentId: order.ConsignmentID,
        trackingCode: order.TrackingID,
        invoice: order.OrderNumber || order.OrderID,
        apiKey: settings.SteadfastApiKey,
        secretKey: settings.SteadfastSecretKey
      });
      return res;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'ট্র্যাকিং তথ্য আনতে সমস্যা ব্যর্থ হয়েছে।'), 'error');
      return null;
    }
  };

  // কাস্টমারকে স্বয়ংক্রিয় SMS নোটিফিকেশন পাঠানো
  const handleSendSmsNotification = async ({ orderId, phone, message }) => {
    if (!settings.apiUrl) {
      showToast('গুগল শিট API URL পাওয়া যায়নি।', 'error');
      return { success: false, message: 'API URL অনুপস্থিত' };
    }
    try {
      const res = await postSendSmsNotification(settings.apiUrl, {
        orderId,
        phone,
        message,
        provider: settings.SmsProvider,
        apiKey: settings.SmsApiKey,
        senderId: settings.SmsSenderId
      });
      if (res.success) {
        if (orderId) {
          const updated = updateOrderStatusLocally(orderId, null, null, null, activeUser?.FullName || 'Admin', null, 'Sent');
          setOrders(updated);
        }
        showToast('SMS সফলভাবে পাঠানো হয়েছে!', 'success');
      } else {
        showToast(getFriendlyErrorMessage(res, 'SMS ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      }
      return res;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'SMS ত্রুটি ব্যর্থ হয়েছে।'), 'error');
      return { success: false, message: err.message };
    }
  };

  const handleDeleteOrder = async (orderId) => {
    const updated = deleteOrderLocally(orderId);
    setOrders(updated);
    showToast(`অর্ডার ${orderId} মুছে ফেলা হয়েছে।`, 'info');
    if (settings.apiUrl) {
      try {
        const res = await postDeleteOrder(settings.apiUrl, orderId);
        if (!res || (!res.success && res.offline)) {
          addToOfflineQueue({ _queueType: 'DELETE_ORDER', payload: { orderId } });
        }
      } catch {
        addToOfflineQueue({ _queueType: 'DELETE_ORDER', payload: { orderId } });
      }
    }
  };

  const handleResolveRma = async (orderId, resolution, notesOrData) => {
    try {
      if (resolution === 'Submitted') {
        const updatedOrder = submitOrderRmaLocally(orderId, notesOrData);
        if (updatedOrder) {
          setOrders(getLocalOrders());
          showToast(`অর্ডার ${orderId}-এর রিটার্ন/এক্সচেঞ্জ আবেদন সফলভাবে জমা হয়েছে।`, 'success');
          if (settings.apiUrl) {
            postUpdateOrderStatus(settings.apiUrl, {
              orderId,
              status: updatedOrder.Status || 'Delivered',
              rmaStatus: 'Requested',
              rmaReason: typeof notesOrData === 'object' ? (notesOrData.reason || notesOrData.Reason || '') : String(notesOrData || ''),
            }).catch(() => {});
          }
        }
        return;
      }

      const targetOrder = orders.find((o) => o.OrderID === orderId);
      if (!targetOrder) return;

      if (resolution === 'Approved') {
        // ১. অটোমেটিক রিস্টক (যদি স্টক রিজার্ভ থাকে)
        if (targetOrder.StockReserved && Array.isArray(targetOrder.Items)) {
          const restockedProducts = products.map((p) => {
            const item = targetOrder.Items.find((i) => (i.productId || i.ProductID) === p.ProductID);
            if (item) {
              const currentStock = Number(p.StockQuantity) || 0;
              return {
                ...p,
                StockQuantity: currentStock + Number(item.quantity),
                UpdatedAt: new Date().toISOString(),
              };
            }
            return p;
          });
          setProducts(restockedProducts);
          saveLocalProducts(restockedProducts);
          showToast('রিটার্ন অনুমোদন করায় পণ্যগুলো মূল ইনভেন্টরি স্টকে ফেরত যোগ হয়েছে!', 'info');
        }
      }

      const updated = resolveOrderRmaLocally(orderId, resolution, typeof notesOrData === 'string' ? notesOrData : '', activeUser?.FullName || 'Admin');
      setOrders(updated);
      showToast(`আবেদন ${resolution === 'Approved' ? 'অনুমোদিত' : 'প্রত্যাখ্যাত'} হয়েছে।`, 'success');

      // ক্লাউড সিঙ্ক
      if (resolution === 'Approved' && settings.apiUrl) {
        try {
          await postUpdateOrderStatus(settings.apiUrl, {
            orderId,
            status: 'Returned',
            trackingId: targetOrder.TrackingID || '',
            courierName: targetOrder.CourierName || '',
          });
        } catch (apiErr) {
          console.warn('RMA status cloud sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'RMA আপডেট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ৬.৫ নতুন গ্রাহক ম্যানুয়ালি যোগ করার হ্যান্ডলার
  const handleAddCustomer = async (newCustomerData) => {
    const updatedList = saveOrUpdateCustomerLocally(newCustomerData, 0);
    setCustomers(updatedList);
    showToast(`'${newCustomerData.CustomerName}' গ্রাহক ডাটাবেসে সফলভাবে সংরক্ষিত হয়েছে!`, 'success');

    if (settings.apiUrl) {
      try {
        const response = await postAddCustomer(settings.apiUrl, newCustomerData);
        if (response && response.success) {
          showToast('গুগল শিট ডাটাবেসে গ্রাহকের তথ্য সফলভাবে সিঙ্ক হয়েছে!', 'success');
        }
      } catch (err) {
        showToast('গ্রাহক লোকাল ডাটাবেসে সংরক্ষিত হয়েছে (অফলাইন)।', 'info');
      }
    }
  };

  // ৬.৬ গ্রাহক মুছে ফেলার হ্যান্ডলার
  const handleDeleteCustomer = async (cust) => {
    const updated = deleteCustomerLocally(cust.CustomerID, cust.Phone);
    setCustomers(updated);
    showToast(`'${cust.CustomerName}' গ্রাহক ডাটাবেস থেকে মুছে ফেলা হয়েছে।`, 'info');

    if (settings.apiUrl) {
      try {
        await postDeleteCustomer(settings.apiUrl, cust.CustomerID, cust.Phone);
        showToast('গুগল শিট ডাটাবেস থেকেও গ্রাহক সফলভাবে মুছে ফেলা হয়েছে!', 'success');
      } catch (err) {
        console.warn('Customer delete remote failed:', err);
      }
    }
  };

  // ৬.৭ কুপন তৈরি বা আপডেট করার হ্যান্ডলার
  const handleSaveCoupon = async (couponData) => {
    const updatedList = saveOrUpdateCouponLocally(couponData);
    setCoupons(updatedList);
    showToast(`'${couponData.CouponCode}' কুপন সফলভাবে সংরক্ষিত হয়েছে!`, 'success');

    if (settings.apiUrl) {
      try {
        const isUpdate = Boolean(couponData.CouponID && coupons.some(c => c.CouponID === couponData.CouponID));
        const response = isUpdate
          ? await postUpdateCoupon(settings.apiUrl, couponData)
          : await postAddCoupon(settings.apiUrl, couponData);

        if (response && response.success) {
          if (response.data) {
            const syncedList = saveOrUpdateCouponLocally(response.data);
            setCoupons(syncedList);
          }
          showToast('গুগল শিট ডাটাবেসে কুপন সফলভাবে সিঙ্ক হয়েছে!', 'success');
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'কুপন শিটে সিঙ্ক হয়নি'}`, 'warning');
        }
      } catch (err) {
        showToast('কুপন লোকাল স্টোরেজে সংরক্ষিত হয়েছে (অফলাইন)।', 'info');
      }
    }
  };

  // ৬.৮ কুপন মুছে ফেলার হ্যান্ডলার
  const handleDeleteCoupon = async (couponId, couponCode) => {
    const updated = deleteCouponLocally(couponId, couponCode);
    setCoupons(updated);
    showToast(`'${couponCode}' কুপন সফলভাবে মুছে ফেলা হয়েছে।`, 'info');

    if (settings.apiUrl) {
      try {
        await postDeleteCoupon(settings.apiUrl, couponId, couponCode);
        showToast('গুগল শিট ডাটাবেস থেকেও কুপন মুছে ফেলা হয়েছে!', 'success');
      } catch (err) {
        console.warn('Coupon delete remote failed:', err);
      }
    }
  };

  // ৬.৯ কুপন তালিকা ক্লাউড থেকে রিফ্রেশ
  const handleRefreshCoupons = async () => {
    if (!settings.apiUrl || !settings.apiUrl.trim()) {
      showToast('API URL কনফিগার করা নেই। Settings এ গিয়ে URL দিন।', 'warning');
      return;
    }
    try {
      const cloudCoupons = await fetchCoupons(settings.apiUrl);
      if (Array.isArray(cloudCoupons)) {
        setCoupons(cloudCoupons);
        saveLocalCoupons(cloudCoupons);
        showToast('গুগল শিট থেকে কুপনের তালিকা সফলভাবে রিফ্রেশ হয়েছে!', 'success');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'কুপন রিফ্রেশ ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ৬.১০ অসম্পূর্ণ কার্ট (Abandoned Cart) হ্যান্ডলারসমূহ
  const handleSaveAbandonedCart = async (cartData) => {
    try {
      const updatedList = saveOrUpdateAbandonedCartLocally(cartData);
      setAbandonedCarts(updatedList);

      if (settings.apiUrl) {
        try {
          await postSaveAbandonedCart(settings.apiUrl, cartData);
        } catch (cloudErr) {
          console.warn('Abandoned cart cloud sync delayed:', cloudErr);
        }
      }
    } catch (err) {
      console.warn('Error saving abandoned cart:', err);
    }
  };

  const handleUpdateAbandonedCartStatus = async (cartId, status, notes = '') => {
    try {
      const updatedList = updateAbandonedCartStatusLocally(cartId, status, notes);
      setAbandonedCarts(updatedList);
      showToast(`কার্ট স্ট্যাটাস '${status === 'Contacted' ? 'যোগাযোগ সম্পন্ন' : status === 'Recovered' ? 'অর্ডার রিকভার্ড' : status}' হিসেবে সংরক্ষিত হয়েছে।`, 'success');

      if (settings.apiUrl) {
        try {
          await postUpdateAbandonedCartStatus(settings.apiUrl, cartId, status, notes);
        } catch (cloudErr) {
          console.warn('Abandoned cart status cloud sync delayed:', cloudErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'কার্ট স্ট্যাটাস আপডেট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  const handleDeleteAbandonedCart = (cartId) => {
    try {
      const deletedTarget = abandonedCarts.find(
        (c) => String(c.CartID || c.cartId || '').trim() === String(cartId || '').trim()
      );
      const updatedList = deleteAbandonedCartLocally(cartId);
      setAbandonedCarts(updatedList);
      if (deletedTarget) {
        showToast('অসম্পূর্ণ কার্ট তালিকা থেকে মুছে ফেলা হয়েছে।', 'info', {
          duration: 5000,
          actionLabel: 'Undo',
          onAction: () => {
            const restoredList = saveOrUpdateAbandonedCartLocally(deletedTarget);
            setAbandonedCarts(restoredList);
          },
        });
      } else {
        showToast('অসম্পূর্ণ কার্ট তালিকা থেকে মুছে ফেলা হয়েছে।', 'info');
      }
    } catch (err) {
      showToast('কার্ট মুছতে সমস্যা হয়েছে।', 'error');
    }
  };

  const handleConvertToOrderFromAbandoned = (cartRecord) => {
    try {
      if (!cartRecord) return;
      let items = [];
      if (Array.isArray(cartRecord.CartItems)) {
        items = cartRecord.CartItems;
      } else if (typeof cartRecord.CartItemsJSON === 'string' && cartRecord.CartItemsJSON.trim()) {
        try {
          items = JSON.parse(cartRecord.CartItemsJSON);
        } catch {}
      }

      if (Array.isArray(items) && items.length > 0) {
        setCart(items);
        setCurrentView('checkout');
        setIsAbandonedCartModalOpen(false);
        showToast('অসম্পূর্ণ কার্ট আইটেমগুলো চেকআউটে লোড করা হয়েছে!', 'success');
      } else {
        showToast('এই কার্টে কোনো বৈধ পণ্য আইটেম পাওয়া যায়নি।', 'warning');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'কার্ট লোড করতে সমস্যা ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // GAP 4: অসম্পূর্ণ কার্ট গ্রাহককে ১-ক্লিক SMS পাঠানোর হ্যান্ডলার
  const handleSendAbandonedCartSms = async (phone, message) => {
    return await handleSendSmsNotification({ phone, message });
  };

  // GAP 5: বিক্রয় ইতিহাস থেকে সরাসরি রিটার্ন শুরু করার হ্যান্ডলার
  const handleInitiateReturnFromHistory = (sale) => {
    setSalesReturnPreloadInvoice(sale);
    setIsHistoryModalOpen(false);
    setCurrentView('sales_returns');
    setIsSalesReturnModalOpen(true);
  };

  // ==========================================
  // ফেজ ৪: সাপ্লায়ার, ভেন্ডর ও পারচেজ অর্ডার হ্যান্ডলারসমূহ
  // ==========================================
  const handleSaveSupplier = async (supplierData) => {
    try {
      const updatedList = saveOrUpdateSupplierLocally(supplierData);
      setSuppliers(updatedList);
      showToast('সাপ্লায়ারের তথ্য সফলভাবে সংরক্ষিত হয়েছে!', 'success');

      if (settings.apiUrl) {
        try {
          const res = await postSaveSupplier(settings.apiUrl, supplierData);
          if (res && res.data) {
            const syncedList = saveOrUpdateSupplierLocally(res.data);
            setSuppliers(syncedList);
          }
        } catch (apiErr) {
          console.warn('Supplier remote sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'সাপ্লায়ার সংরক্ষণে সমস্যা ব্যর্থ হয়েছে।'), 'error');
    }
  };

  const handleDeleteSupplier = async (supplierId) => {
    try {
      const updatedList = deleteSupplierLocally(supplierId);
      setSuppliers(updatedList);
      showToast('সাপ্লায়ার সফলভাবে মুছে ফেলা হয়েছে!', 'info');

      if (settings.apiUrl) {
        try {
          await postDeleteSupplier(settings.apiUrl, supplierId);
        } catch (apiErr) {
          console.warn('Supplier remote delete delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'সাপ্লায়ার মুছতে সমস্যা ব্যর্থ হয়েছে।'), 'error');
    }
  };

  const handleRecordSupplierPayment = async (paymentData) => {
    try {
      const updatedSuppliers = recordSupplierPaymentLocally(paymentData);
      setSuppliers(updatedSuppliers);
      setSupplierLedger(getLocalSupplierLedger());

      // যদি পেমেন্টের সাথে কোনো ব্যাংক অ্যাকাউন্ট সিলেক্ট করা থাকে এবং পেমেন্ট ক্যাশ না হয়
      if (paymentData.bankAccountId && String(paymentData.paymentMethod || paymentData.PaymentMethod || '').toLowerCase() !== 'cash') {
        try {
          recordBankTransactionLocally({
            accountId: paymentData.bankAccountId,
            type: 'WITHDRAW',
            amount: Number(paymentData.amount || paymentData.Amount),
            referenceNo: paymentData.trxId || `SUP-${Date.now().toString().slice(-5)}`,
            source: 'মহাজন/সাপ্লায়ার বিল পরিশোধ',
            notes: `সাপ্লায়ার আইডি: ${paymentData.supplierId || ''} | নোট: ${paymentData.notes || ''}`,
            date: new Date().toISOString().slice(0, 10),
            performedBy: activeUser?.FullName || 'Admin',
            sourceType: 'supplier_payment'
          });
          setBankAccounts(getLocalBankAccounts());
          setBankTransactions(getLocalBankTransactions());
        } catch (bankErr) {
          console.warn('Bank deduction for supplier payment failed:', bankErr);
        }
      }

      showToast(`৳${paymentData.amount || paymentData.Amount} সাপ্লায়ার পেমেন্ট সফলভাবে সংরক্ষিত হয়েছে!`, 'success');

      if (settings.apiUrl) {
        try {
          await postRecordSupplierPayment(settings.apiUrl, paymentData);
        } catch (apiErr) {
          console.warn('Supplier payment remote sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'পেমেন্ট সংরক্ষণে সমস্যা ব্যর্থ হয়েছে।'), 'error');
    }
  };

  const handleCreatePurchaseOrder = async (poData, receiveImmediately = false) => {
    try {
      const updatedPOs = saveOrUpdatePurchaseOrderLocally(poData);
      setPurchaseOrders(updatedPOs);

      // Gap 3(খ ও গ): যদি এখনই সরাসরি স্টক গ্রহণ করা হয় (receiveImmediately / Status === 'Received')
      if (receiveImmediately || poData.Status === 'Received') {
        const items = Array.isArray(poData.Items) ? poData.Items : [];
        if (items.length > 0) {
          let currentProds = getLocalProducts();
          const targetLoc = poData.ReceivingLocation || 'Godown';
          const isGodown = targetLoc === 'Godown';

          items.forEach(item => {
            const prodIdx = currentProds.findIndex(p => p.ProductID === item.ProductID || (p.Barcode && item.Barcode && p.Barcode === item.Barcode));
            if (prodIdx !== -1) {
              const curP = currentProds[prodIdx];
              const incomingQty = Number(item.Quantity) || 0;
              const prevShopStock = Number(curP.StockQuantity || curP.StockQuantit || 0);
              const prevGodownStock = Number(curP.GodownStock !== undefined ? curP.GodownStock : (curP.godownStock || 0));

              let newShopStock = prevShopStock;
              let newGodownStock = prevGodownStock;
              let prevTargetStock = 0;
              let newTargetStock = 0;

              if (isGodown) {
                newGodownStock = prevGodownStock + incomingQty;
                prevTargetStock = prevGodownStock;
                newTargetStock = newGodownStock;
              } else {
                newShopStock = prevShopStock + incomingQty;
                prevTargetStock = prevShopStock;
                newTargetStock = newShopStock;
              }

              const oldCost = Number(curP.CostPrice) || 0;
              const incomingCost = Number(item.UnitCost) || oldCost;
              const totalStockBefore = prevShopStock + prevGodownStock;
              const totalStockAfter = totalStockBefore + incomingQty;
              const newCost = totalStockAfter > 0 ? ((totalStockBefore * oldCost) + (incomingQty * incomingCost)) / totalStockAfter : incomingCost;

              currentProds[prodIdx].StockQuantity = newShopStock;
              currentProds[prodIdx].StockQuantit = newShopStock;
              currentProds[prodIdx].CurrentStock = newShopStock;
              currentProds[prodIdx].ShopStock = newShopStock;
              currentProds[prodIdx].stock = newShopStock;
              currentProds[prodIdx].GodownStock = newGodownStock;
              currentProds[prodIdx].godownStock = newGodownStock;
              currentProds[prodIdx].TotalStock = newShopStock + newGodownStock;
              currentProds[prodIdx].CostPrice = Math.round(newCost * 100) / 100;
              currentProds[prodIdx].UpdatedAt = new Date().toISOString();

              // অডিটযোগ্য LOT_IN মুভমেন্ট লগ নিশ্চিতকরণ (Gap 3-খ)
              try {
                recordStockMovementLocally({
                  location: isGodown ? 'Godown' : 'Shop',
                  type: 'LOT_IN',
                  reasonBangla: `সরাসরি পারচেজ অর্ডার রিসিভ (${poData.PONumber || poData.PO_ID})`,
                  productId: curP.ProductID,
                  productName: curP.ProductName,
                  barcode: curP.Barcode,
                  unit: curP.Unit || 'Pcs',
                  quantity: incomingQty,
                  previousStock: prevTargetStock,
                  remainingStock: newTargetStock,
                  referenceNo: poData.PONumber || poData.PO_ID,
                  operatorName: activeUser?.FullName || 'Admin',
                  notes: `সাপ্লায়ার: ${poData.SupplierName || 'অজানা'}`
                });
              } catch (logErr) {
                console.warn('Stock movement log error:', logErr);
              }
            }
          });
          saveLocalProducts(currentProds);
          setProducts(currentProds);
          setStockMovements(getLocalStockMovements());
        }
      }

      setSuppliers(getLocalSuppliers());
      setSupplierLedger(getLocalSupplierLedger());
      showToast(`পারচেজ অর্ডার ${poData.PONumber} সফলভাবে তৈরি হয়েছে!`, 'success');

      if (settings.apiUrl) {
        try {
          const res = await postCreatePurchaseOrder(settings.apiUrl, poData);
          if (res && res.data) {
            const syncedPOs = saveOrUpdatePurchaseOrderLocally(res.data);
            setPurchaseOrders(syncedPOs);
          }
        } catch (apiErr) {
          console.warn('Purchase order remote sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'পারচেজ অর্ডার তৈরি ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  const handleUpdatePOStatus = async (poNumber, newStatus, targetLocation = 'Godown') => {
    try {
      const currentPO = purchaseOrders.find(p => p.PONumber === poNumber || p.PO_ID === poNumber);
      const prevStatus = currentPO?.Status;

      const updatedPOs = updatePurchaseOrderStatusLocally(poNumber, newStatus, activeUser?.FullName || 'Admin');
      setPurchaseOrders(updatedPOs);

      // Gap 3(খ ও গ): যদি পূর্বে রিসিভ না হয়ে থাকে এবং এখন 'Received' স্ট্যাটাস হয় -> লোকেশন ভিত্তিক স্বয়ংক্রিয় স্টক বৃদ্ধি ও LOT_IN লগ
      if (newStatus === 'Received' && prevStatus !== 'Received' && currentPO) {
        let items = currentPO.Items;
        if (typeof items === 'string') {
          try { items = JSON.parse(items); } catch { items = []; }
        }
        if (Array.isArray(items) && items.length > 0) {
          let currentProds = getLocalProducts();
          const isGodown = targetLocation === 'Godown';

          items.forEach(item => {
            const prodIdx = currentProds.findIndex(p => p.ProductID === item.ProductID || (p.Barcode && item.Barcode && p.Barcode === item.Barcode));
            if (prodIdx !== -1) {
              const curP = currentProds[prodIdx];
              const incomingQty = Number(item.Quantity) || 0;
              const prevShopStock = Number(curP.StockQuantity || curP.StockQuantit || 0);
              const prevGodownStock = Number(curP.GodownStock !== undefined ? curP.GodownStock : (curP.godownStock || 0));

              let newShopStock = prevShopStock;
              let newGodownStock = prevGodownStock;
              let prevTargetStock = 0;
              let newTargetStock = 0;

              if (isGodown) {
                newGodownStock = prevGodownStock + incomingQty;
                prevTargetStock = prevGodownStock;
                newTargetStock = newGodownStock;
              } else {
                newShopStock = prevShopStock + incomingQty;
                prevTargetStock = prevShopStock;
                newTargetStock = newShopStock;
              }

              const oldCost = Number(curP.CostPrice) || 0;
              const incomingCost = Number(item.UnitCost) || oldCost;
              const totalStockBefore = prevShopStock + prevGodownStock;
              const totalStockAfter = totalStockBefore + incomingQty;
              const newCost = totalStockAfter > 0 ? ((totalStockBefore * oldCost) + (incomingQty * incomingCost)) / totalStockAfter : incomingCost;

              currentProds[prodIdx].StockQuantity = newShopStock;
              currentProds[prodIdx].StockQuantit = newShopStock;
              currentProds[prodIdx].CurrentStock = newShopStock;
              currentProds[prodIdx].ShopStock = newShopStock;
              currentProds[prodIdx].stock = newShopStock;
              currentProds[prodIdx].GodownStock = newGodownStock;
              currentProds[prodIdx].godownStock = newGodownStock;
              currentProds[prodIdx].TotalStock = newShopStock + newGodownStock;
              currentProds[prodIdx].CostPrice = Math.round(newCost * 100) / 100;
              currentProds[prodIdx].UpdatedAt = new Date().toISOString();

              // অডিটযোগ্য LOT_IN মুভমেন্ট লগ নিশ্চিতকরণ (Gap 3-খ)
              try {
                recordStockMovementLocally({
                  location: isGodown ? 'Godown' : 'Shop',
                  type: 'LOT_IN',
                  reasonBangla: `পারচেজ অর্ডার গ্রহণ (${poNumber})`,
                  productId: curP.ProductID,
                  productName: curP.ProductName,
                  barcode: curP.Barcode,
                  unit: curP.Unit || 'Pcs',
                  quantity: incomingQty,
                  previousStock: prevTargetStock,
                  remainingStock: newTargetStock,
                  referenceNo: poNumber,
                  operatorName: activeUser?.FullName || 'Admin',
                  notes: `সাপ্লায়ার: ${currentPO.SupplierName || 'অজানা'}, চালান: ${poNumber}`
                });
              } catch (logErr) {
                console.warn('Stock movement log error:', logErr);
              }
            }
          });
          saveLocalProducts(currentProds);
          setProducts(currentProds);
          setStockMovements(getLocalStockMovements());
          showToast(`মালামাল গ্রহণ সম্পন্ন! ${isGodown ? 'গোডাউনে' : 'দোকানে'} স্টক ও LOT_IN মুভমেন্ট সফলভাবে সংরক্ষিত হয়েছে।`, 'info');
        }
      }

      setSuppliers(getLocalSuppliers());
      setSupplierLedger(getLocalSupplierLedger());
      showToast(`অর্ডার স্ট্যাটাস "${newStatus}" এ পরিবর্তন করা হয়েছে!`, 'success');

      if (settings.apiUrl) {
        try {
          await postUpdatePOStatus(settings.apiUrl, poNumber, newStatus);
        } catch (apiErr) {
          console.warn('PO status remote sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'স্ট্যাটাস পরিবর্তন ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ফেজ ৫: খরচের ভাউচার সংরক্ষণ
  const handleSaveExpense = async (expenseData) => {
    try {
      const updatedExpenses = saveOrUpdateExpenseLocally(expenseData);
      setExpenses(updatedExpenses);

      // যদি খরচের সাথে কোনো ব্যাংক অ্যাকাউন্ট সিলেক্ট করা থাকে এবং পেমেন্ট ক্যাশ না হয়, তবে ব্যাংক ব্যালেন্স থেকে কর্তন করা
      if (expenseData.bankAccountId && String(expenseData.PaymentMethod || expenseData.paymentMethod || '').toLowerCase() !== 'cash') {
        try {
          recordBankTransactionLocally({
            accountId: expenseData.bankAccountId,
            type: 'WITHDRAW',
            amount: Number(expenseData.Amount || expenseData.amount),
            referenceNo: expenseData.ExpenseID || `EXP-${Date.now().toString().slice(-5)}`,
            source: `দোকানের খরচ (${expenseData.Category || expenseData.category || 'Expense'})`,
            notes: `প্রাপক: ${expenseData.Payee || expenseData.payee || ''} | বিবরণ: ${expenseData.Description || expenseData.description || ''}`,
            date: expenseData.Date || expenseData.date || new Date().toISOString().slice(0, 10),
            performedBy: activeUser?.FullName || 'Admin',
            sourceType: 'expense'
          });
          setBankAccounts(getLocalBankAccounts());
          setBankTransactions(getLocalBankTransactions());
        } catch (bankErr) {
          console.warn('Bank deduction for expense failed:', bankErr);
        }
      }

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'EXPENSE',
        module: 'Expenses',
        description: `নতুন খরচের ভাউচার এন্ট্রি: ${expenseData.Category} - ৳${(Number(expenseData.Amount) || 0).toLocaleString('en-IN')}`,
        details: expenseData
      });
      setAuditLogs(getLocalAuditLogs());

      showToast(`৳${(Number(expenseData.Amount) || 0).toLocaleString('en-IN')} খরচ সফলভাবে সংরক্ষিত হয়েছে!`, 'success');

      if (settings.apiUrl) {
        try {
          const expRes = await postSaveExpense(settings.apiUrl, expenseData);
          if (!expRes || (!expRes.success && expRes.offline)) {
            addToOfflineQueue({ _queueType: 'SAVE_EXPENSE', payload: expenseData });
          }
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Expense sync delayed:', apiErr);
          addToOfflineQueue({ _queueType: 'SAVE_EXPENSE', payload: expenseData });
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'খরচ সংরক্ষণ ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ফেজ ৫: খরচের ভাউচার মুছে ফেলা
  const handleDeleteExpense = async (expenseId) => {
    try {
      const updatedExpenses = deleteExpenseLocally(expenseId);
      setExpenses(updatedExpenses);

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'DELETE',
        module: 'Expenses',
        description: `খরচের ভাউচার অপসারণ: ${expenseId}`,
        details: { expenseId }
      });
      setAuditLogs(getLocalAuditLogs());

      if (settings.apiUrl) {
        try {
          const apiRes = await postDeleteExpense(settings.apiUrl, expenseId);
          if (apiRes && apiRes.success === false) {
            console.warn('Google Sheet delete warning:', apiRes.message);
            showToast(`লোকাল থেকে মুছেছে কিন্তু গুগল শিটে সতর্কবার্তা: ${apiRes.message || 'রেকর্ড পাওয়া যায়নি'}`, 'warning');
          } else {
            showToast('খরচের ভাউচারটি লোকাল ও গুগল শিট উভয় স্থান থেকেই সফলভাবে মুছে ফেলা হয়েছে!', 'success');
          }
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Expense delete sync delayed:', apiErr);
          showToast(getFriendlyErrorMessage(apiErr, 'লোকাল থেকে মুছেছে কিন্তু ক্লাউড সিঙ্ক বিলম্বিত ব্যর্থ হয়েছে।'), 'warning');
        }
      } else {
        showToast('খরচের ভাউচারটি লোকাল স্টোরেজ থেকে সফলভাবে মুছে ফেলা হয়েছে (অফলাইন)!', 'info');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'খরচ ডিলিট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // দৈনিক বিক্রির খাতা এন্ট্রি সংরক্ষণ (লোকাল + গুগল শিট সিঙ্ক)
  const handleSaveDailySale = async (saleData) => {
    try {
      const prepared = {
        ...saleData,
        DailySaleID: saleData.DailySaleID || saleData.dailySaleId || `DS-${Date.now().toString().slice(-6)}`,
      };
      const updatedList = saveOrUpdateDailySaleLocally(prepared);
      setDailySales(updatedList);
      const savedRecord = updatedList.find(
        (item) => String(item.DailySaleID || '').trim() === String(prepared.DailySaleID).trim()
      ) || prepared;

      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'SALE_BOOK',
        module: 'Expenses',
        description: `দৈনিক বিক্রির খাতা এন্ট্রি (${savedRecord.Date}): মোট ৳${(Number(savedRecord.TotalSales) || 0).toLocaleString('en-IN')}`,
        details: savedRecord,
      });
      setAuditLogs(getLocalAuditLogs());

      if (settings.apiUrl && settings.apiUrl.trim()) {
        try {
          const apiRes = await postSaveDailySale(settings.apiUrl, savedRecord);
          if (apiRes && apiRes.success) {
            showToast(`দৈনিক বিক্রি ৳${(Number(savedRecord.TotalSales) || 0).toLocaleString('en-IN')} গুগল শিটে সংরক্ষিত হয়েছে!`, 'success');
          } else {
            addToOfflineQueue({ _queueType: 'SAVE_DAILY_SALE', payload: savedRecord });
            showToast(
              apiRes?.message && apiRes.message.includes('অজানা অ্যাকশন')
                ? 'লোকাল স্টোরেজে সংরক্ষিত হয়েছে (গুগল শিটে সেভ করতে নতুন Apps Script ডিপ্লয় করুন)।'
                : 'দৈনিক বিক্রি লোকাল স্টোরেজে সংরক্ষিত হয়েছে (অনলাইন হলে সিঙ্ক হবে)।',
              'warning'
            );
          }
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          addToOfflineQueue({ _queueType: 'SAVE_DAILY_SALE', payload: savedRecord });
          showToast('দৈনিক বিক্রি লোকাল স্টোরেজে সংরক্ষিত হয়েছে (সিঙ্ক কিউতে রাখা হয়েছে)।', 'warning');
        }
      } else {
        showToast(`দৈনিক বিক্রি ৳${(Number(savedRecord.TotalSales) || 0).toLocaleString('en-IN')} লোকাল স্টোরেজে সংরক্ষিত হয়েছে!`, 'success');
      }
      return savedRecord;
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'দৈনিক বিক্রি সংরক্ষণ ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  // দৈনিক বিক্রির খাতা এন্ট্রি মুছে ফেলা
  const handleDeleteDailySale = async (dailySaleId) => {
    try {
      const updatedList = deleteDailySaleLocally(dailySaleId);
      setDailySales(updatedList);

      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'DELETE',
        module: 'Expenses',
        description: `দৈনিক বিক্রির খাতা এন্ট্রি অপসারণ: ${dailySaleId}`,
        details: { dailySaleId },
      });
      setAuditLogs(getLocalAuditLogs());

      if (settings.apiUrl && settings.apiUrl.trim()) {
        try {
          const apiRes = await postDeleteDailySale(settings.apiUrl, dailySaleId);
          if (apiRes && apiRes.success) {
            showToast('বিক্রি এন্ট্রিটি লোকাল ও গুগল শিট থেকে মুছে ফেলা হয়েছে!', 'success');
          } else {
            addToOfflineQueue({ _queueType: 'DELETE_DAILY_SALE', payload: { dailySaleId } });
            showToast('লোকাল থেকে মুছেছে (ক্লাউড সিঙ্ক কিউতে রাখা হয়েছে)।', 'warning');
          }
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          addToOfflineQueue({ _queueType: 'DELETE_DAILY_SALE', payload: { dailySaleId } });
          showToast('লোকাল থেকে মুছেছে (ক্লাউড সিঙ্ক বিলম্বিত)।', 'warning');
        }
      } else {
        showToast('বিক্রি এন্ট্রিটি লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে!', 'info');
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'দৈনিক বিক্রি ডিলিট ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ব্যাংক হিসাব ও ডিপোজিট লেনদেন হ্যান্ডলার (ক্লাউড সিঙ্ক ও অফলাইন কিউ সহ)
  const handleSaveBankTransaction = async (txData) => {
    try {
      const res = recordBankTransactionLocally(txData);
      setBankAccounts([...res.bankAccounts]);
      setBankTransactions(getLocalBankTransactions());
      setAuditLogs(getLocalAuditLogs());
      if (settings.apiUrl && res?.transaction) {
        const txPayload = {
          ...res.transaction,
          toAccountId: txData.toAccountId || '',
          sourceType: txData.sourceType || ''
        };
        postSaveBankTransaction(settings.apiUrl, txPayload).then(apiRes => {
          if (!apiRes || (!apiRes.success && apiRes.offline)) {
            addToOfflineQueue({ _queueType: 'SAVE_BANK_TX', payload: txPayload });
          }
        }).catch(() => {
          addToOfflineQueue({ _queueType: 'SAVE_BANK_TX', payload: txPayload });
        });
      }
      return res;
    } catch (err) {
      console.error('Failed to record bank transaction:', err);
      throw err;
    }
  };

  const handleAddBankAccount = async (accData) => {
    try {
      const newAcc = addBankAccountLocally(accData);
      setBankAccounts(getLocalBankAccounts());
      setBankTransactions(getLocalBankTransactions());
      setAuditLogs(getLocalAuditLogs());
      if (settings.apiUrl && newAcc) {
        try {
          const apiRes = await postAddBankAccount(settings.apiUrl, newAcc);
          if (apiRes && apiRes.success) {
            return { ...newAcc, _cloudSyncStatus: 'synced' };
          }
          addToOfflineQueue({ _queueType: 'SAVE_BANK_ACCOUNT', payload: newAcc });
          return { ...newAcc, _cloudSyncStatus: apiRes?.offline ? 'queued' : 'failed', _cloudError: apiRes?.message || '' };
        } catch (err) {
          addToOfflineQueue({ _queueType: 'SAVE_BANK_ACCOUNT', payload: newAcc });
          return { ...newAcc, _cloudSyncStatus: 'queued', _cloudError: err.message };
        }
      }
      return { ...newAcc, _cloudSyncStatus: 'local_only' };
    } catch (err) {
      console.error('Failed to add bank account:', err);
      throw err;
    }
  };

  const handleUpdateBankAccount = async (accountId, updateData) => {
    try {
      const updated = updateBankAccountLocally(accountId, updateData);
      if (!updated) {
        throw new Error('ব্যাংক অ্যাকাউন্ট পাওয়া যায়নি।');
      }
      setBankAccounts(getLocalBankAccounts());
      setBankTransactions(getLocalBankTransactions());
      setAuditLogs(getLocalAuditLogs());

      if (settings.apiUrl) {
        const cloudPayload = {
          ...updateData,
          AccountID: accountId,
          BankName: updated.BankName,
          AccountName: updated.AccountName || '',
          AccountNumber: updated.AccountNumber || '',
          Branch: updated.Branch || '',
          BranchName: updated.Branch || updated.BranchName || '',
          AccountType: updated.AccountType || 'Current',
          OpeningBalance: Number(updated.OpeningBalance) || 0,
          CurrentBalance: Number(updated.CurrentBalance) || 0,
          Status: updated.Status || 'Active',
        };
        try {
          let apiRes = await postUpdateBankAccount(settings.apiUrl, accountId, cloudPayload);
          if (apiRes && !apiRes.success && !apiRes.offline) {
            // যদি শিটে আগে থেকেই রো না থাকে, তাহলে Add/Upsert দিয়ে তৈরি করার চেষ্টা
            apiRes = await postAddBankAccount(settings.apiUrl, { ...updated, skipOpeningTx: false });
          }

          if (apiRes && apiRes.success) {
            const remoteOpening = apiRes?.data?.OpeningBalance;
            const sentOpening = updateData.OpeningBalance;
            if (
              sentOpening !== undefined &&
              remoteOpening !== undefined &&
              Number(remoteOpening) !== Number(sentOpening)
            ) {
              // পুরনো Apps Script ডিপ্লয়মেন্ট Running হলে CurrentBalance আপডেট হলেও OpeningBalance কলাম পুরনো থেকে যেতে পারে
              return { ...updated, _cloudSyncStatus: 'outdated_backend' };
            }
            return { ...updated, _cloudSyncStatus: 'synced' };
          }

          addToOfflineQueue({ _queueType: 'UPDATE_BANK_ACCOUNT', payload: { accountId, updateData: cloudPayload } });
          return {
            ...updated,
            _cloudSyncStatus: apiRes?.offline ? 'queued' : 'failed',
            _cloudError: apiRes?.message || '',
          };
        } catch (apiErr) {
          addToOfflineQueue({ _queueType: 'UPDATE_BANK_ACCOUNT', payload: { accountId, updateData: cloudPayload } });
          return { ...updated, _cloudSyncStatus: 'queued', _cloudError: apiErr.message };
        }
      }
      return { ...updated, _cloudSyncStatus: 'local_only' };
    } catch (err) {
      console.error('Failed to update bank account:', err);
      throw err;
    }
  };

  const handleDeleteBankAccount = async (accountId, options = {}) => {
    try {
      const res = deleteBankAccountLocally(accountId, options);
      if (!res) {
        throw new Error('ব্যাংক অ্যাকাউন্ট পাওয়া যায়নি।');
      }
      setBankAccounts(res.bankAccounts);
      setBankTransactions(res.bankTransactions);
      setAuditLogs(getLocalAuditLogs());
      if (settings.apiUrl) {
        postDeleteBankAccount(settings.apiUrl, accountId, options).then(apiRes => {
          if (!apiRes || (!apiRes.success && apiRes.offline)) {
            addToOfflineQueue({ _queueType: 'DELETE_BANK_ACCOUNT', payload: { accountId, options } });
          }
        }).catch(() => {
          addToOfflineQueue({ _queueType: 'DELETE_BANK_ACCOUNT', payload: { accountId, options } });
        });
      }
      return res;
    } catch (err) {
      console.error('Failed to delete bank account:', err);
      throw err;
    }
  };

  const handleDeleteBankTransaction = async (transactionId, options = { reverseBalance: true }) => {
    try {
      const res = deleteBankTransactionLocally(transactionId, options);
      if (!res) {
        throw new Error('ব্যাংক লেনদেন পাওয়া যায়নি।');
      }
      setBankAccounts(res.bankAccounts);
      setBankTransactions(res.bankTransactions);
      setAuditLogs(getLocalAuditLogs());
      if (settings.apiUrl) {
        postDeleteBankTransaction(settings.apiUrl, transactionId, options).then(apiRes => {
          if (!apiRes || (!apiRes.success && apiRes.offline)) {
            addToOfflineQueue({ _queueType: 'DELETE_BANK_TX', payload: { transactionId, options } });
          }
        }).catch(() => {
          addToOfflineQueue({ _queueType: 'DELETE_BANK_TX', payload: { transactionId, options } });
        });
      }
      return res;
    } catch (err) {
      console.error('Failed to delete bank transaction:', err);
      throw err;
    }
  };

  // ফেজ ৫: সকালের ক্যাশ রেজিস্টার সেশন ওপেন
  const handleOpenCashRegister = async (sessionData) => {
    try {
      const newSession = openCashRegisterLocally(sessionData);
      setActiveRegister(newSession);
      setCashRegisters(getLocalCashRegisters());

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'REGISTER',
        module: 'CashRegister',
        description: `সকালের ক্যাশ রেজিস্টার খোলা হয়েছে (প্রারম্ভিক ব্যালেন্স: ৳${(Number(sessionData.openingBalance) || 0).toLocaleString('en-IN')})`,
        details: sessionData
      });
      setAuditLogs(getLocalAuditLogs());

      showToast('ক্যাশ রেজিস্টার সফলভাবে চালু হয়েছে!', 'success');

      if (settings.apiUrl) {
        try {
          await postOpenCashRegister(settings.apiUrl, sessionData);
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Open register sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'রেজিস্টার ওপেন ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ফেজ ৫: দিন শেষে ক্যাশ রেজিস্টার ক্লোজ ও EOD
  const handleCloseCashRegister = async (closingData) => {
    try {
      const closedSession = closeCashRegisterLocally(closingData);
      setActiveRegister(null);
      setCashRegisters(getLocalCashRegisters());

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'REGISTER',
        module: 'CashRegister',
        description: `দিন শেষে ক্যাশ রেজিস্টার ক্লোজ সম্পন্ন (প্রত্যাশিত: ৳${closingData.expectedCash}, বাস্তবে: ৳${closingData.actualCash}, পার্থক্য: ৳${closingData.difference})`,
        details: closingData
      });
      setAuditLogs(getLocalAuditLogs());

      showToast('ক্যাশ রেজিস্টার ক্লোজ ও EOD রিপোর্ট সংরক্ষণ সম্পন্ন!', 'success');

      if (settings.apiUrl) {
        try {
          await postCloseCashRegister(settings.apiUrl, closingData);
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Close register sync delayed:', apiErr);
        }
      }
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'রেজিস্টার ক্লোজ ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ============================================================================
  // ফেজ ৭: পণ্য বিক্রয় রিটার্ন ও রিফান্ড হ্যান্ডলার (Sales Returns & Refunds)
  // ============================================================================
  const handleSaveSalesReturn = async (returnPayload) => {
    try {
      const { record, returns } = saveSalesReturnLocally(returnPayload);
      setSalesReturns(returns);

      // ১. যদি কোনো পণ্য পুনর্বিক্রয়যোগ্য (Resellable) হিসেবে ফেরত আসে, তবে মূল প্রোডাক্ট স্টকে স্বয়ংক্রিয়ভাবে যোগ করা
      const returnItems = Array.isArray(returnPayload.items) ? returnPayload.items : [];
      let updatedProducts = [...products];
      let hasRestocked = false;

      returnItems.forEach((itm) => {
        if (itm.condition === 'Resellable') {
          const qty = Number(itm.quantity) || 1;
          const pid = String(itm.productId || '').trim();
          const variantId = itm.variantId || null;

          const prodIdx = updatedProducts.findIndex(
            (p) => String(p.ProductID || '').trim() === pid || String(p.Barcode || '').trim() === pid
          );

          if (prodIdx !== -1) {
            hasRestocked = true;
            const targetProd = { ...updatedProducts[prodIdx] };
            targetProd.StockQuantity = (Number(targetProd.StockQuantity) || 0) + qty;

            // ভ্যারিয়েন্ট স্টক আপডেট
            if (variantId && Array.isArray(targetProd.Variants)) {
              const vIdx = targetProd.Variants.findIndex(
                (v) => String(v.VariantID || '').trim() === String(variantId).trim()
              );
              if (vIdx !== -1) {
                const updatedVariants = [...targetProd.Variants];
                updatedVariants[vIdx] = {
                  ...updatedVariants[vIdx],
                  StockQuantity: (Number(updatedVariants[vIdx].StockQuantity) || 0) + qty
                };
                targetProd.Variants = updatedVariants;
              }
            }

            updatedProducts[prodIdx] = targetProd;
          }
        }
      });

      if (hasRestocked) {
        setProducts(updatedProducts);
        saveLocalProducts(updatedProducts);
      }

      // GAP 1: যদি কোনো পণ্য নষ্ট/ত্রুটিপূর্ণ (Damaged / NonResellable) হিসেবে ফেরত আসে, তবে Expenses-এ InventoryLoss ভাউচার তৈরি
      const damagedReturnItems = returnItems.filter(
        (itm) => itm.condition === 'Damaged' || itm.condition === 'NonResellable'
      );
      if (damagedReturnItems.length > 0) {
        const totalLoss = damagedReturnItems.reduce(
          (sum, itm) => sum + ((Number(itm.quantity) || 1) * (Number(itm.returnPrice || itm.sellingPrice || itm.unitPrice) || 0)),
          0
        );
        if (totalLoss > 0) {
          saveOrUpdateExpenseLocally({
            ExpenseID: `EXP-LOSS-RET-${Date.now().toString().slice(-6)}`,
            Date: new Date().toISOString().split('T')[0],
            Category: 'InventoryLoss',
            Amount: totalLoss,
            PaymentMethod: 'Non-Cash',
            Payee: 'পণ্য রিটার্ন অপচয় ও ড্যামেজ ক্ষতি',
            Description: `রিটার্ন ক্ষতি রাইট-অফ (ইনভয়েস #${returnPayload.invoiceNo || 'RET'}): ${damagedReturnItems.map((d) => `${d.productName || d.name || 'পণ্য'} (${d.quantity}টি)`).join(', ')}`,
            CreatedBy: activeUser?.FullName || activeUser?.UserName || 'Admin'
          });
          setExpenses(getLocalExpenses());
        }
      }

      // রিটার্ন পণ্যের স্টক মুভমেন্ট লগ (StockMovements ট্র্যাকিং)
      returnItems.forEach((itm) => {
        const qty = Number(itm.quantity) || 1;
        const pid = String(itm.productId || '').trim();
        const pObj = products.find(
          (p) => String(p.ProductID || '').trim() === pid || String(p.Barcode || '').trim() === pid
        );
        if (pObj) {
          const isResellable = itm.condition === 'Resellable';
          recordStockMovementLocally({
            location: 'Shop',
            type: isResellable ? 'RETURN' : 'WASTAGE',
            reasonBangla: isResellable
              ? `বিক্রয় রিটার্ন থেকে দোকানে পণ্য পুনরুদ্ধার (ইনভয়েস #${returnPayload.invoiceNo || ''})`
              : `নষ্ট/ত্রুটিপূর্ণ রিটার্ন মাল ড্যামেজ হিসেবে রাইট-অফ (ইনভয়েস #${returnPayload.invoiceNo || ''})`,
            productId: pObj.ProductID,
            productName: pObj.ProductName,
            barcode: pObj.Barcode,
            unit: pObj.Unit || 'Pcs',
            quantity: qty,
            previousStock: pObj.StockQuantity,
            remainingStock: isResellable ? (Number(pObj.StockQuantity) || 0) + qty : pObj.StockQuantity,
            referenceNo: returnPayload.invoiceNo || '',
            operatorName: activeUser?.FullName || 'Admin'
          });
        }
      });
      setStockMovements(getLocalStockMovements());

      // ২. যদি রিফান্ড মেথড DeductDue হয়, তবে কাস্টমারের বকেয়া কমিয়ে লেজারে এন্ট্রি দেওয়া
      if (returnPayload.refundMethod === 'DeductDue' && returnPayload.customerId && returnPayload.customerId !== 'GUEST') {
        const refundAmt = Number(returnPayload.totalRefundAmount) || 0;
        const custIdx = customers.findIndex(
          (c) => String(c.CustomerID || '').trim() === String(returnPayload.customerId).trim()
        );
        if (custIdx !== -1) {
          const updatedCusts = [...customers];
          const curDue = Number(updatedCusts[custIdx].CurrentDue) || 0;
          const newDueAfterReturn = Math.max(0, curDue - refundAmt);
          updatedCusts[custIdx] = {
            ...updatedCusts[custIdx],
            CurrentDue: newDueAfterReturn
          };
          setCustomers(updatedCusts);
          saveLocalCustomers(updatedCusts);

          // লেজার এন্ট্রি (PascalCase অনুযায়ী)
          recordCustomerLedgerEntryLocally({
            CustomerID: returnPayload.customerId,
            CustomerName: returnPayload.customerName || updatedCusts[custIdx].CustomerName,
            CustomerPhone: returnPayload.customerPhone || updatedCusts[custIdx].Phone,
            OrderID: returnPayload.invoiceNo || '',
            InvoiceNo: returnPayload.invoiceNo || '',
            EntryType: 'Adjustment',
            Debit: 0,
            Credit: refundAmt,
            Balance: newDueAfterReturn,
            PaymentMethod: 'Return Adjustment',
            CollectedBy: activeUser?.FullName || 'Cashier',
            Notes: `পণ্য রিটার্ন ইনভয়েস #${returnPayload.invoiceNo} থেকে বকেয়া সমন্বয়`
          });
          setCustomerLedger(getLocalCustomerLedger());
        }
      }

      // ৩. অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'RETURN',
        module: 'SalesReturns',
        description: `বিক্রয় রিটার্ন প্রসেস সম্পন্ন: ইনভয়েস #${returnPayload.invoiceNo} (রিফান্ড: ৳${returnPayload.totalRefundAmount}, মাধ্যম: ${returnPayload.refundMethod})`,
        details: returnPayload
      });
      setAuditLogs(getLocalAuditLogs());

      showToast('পণ্য বিক্রয় রিটার্ন সফলভাবে সম্পন্ন হয়েছে!', 'success');

      // ৪. ব্যাকএন্ড সিঙ্ক
      if (settings.apiUrl) {
        try {
          postCreateSalesReturn(settings.apiUrl, returnPayload).catch(() => {});
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Sales return sync delayed:', apiErr);
        }
      }

      return { record, returns };
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'রিটার্ন প্রক্রিয়াকরণ ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  // স্টোর ক্রেডিট ভাউচার রিডিম হ্যান্ডলার
  const handleRedeemStoreCredit = async (creditNoteCode) => {
    try {
      const result = redeemStoreCreditLocally(creditNoteCode, activeUser?.FullName || 'Cashier');
      if (result.success) {
        setSalesReturns(getLocalSalesReturns());

        const logEntry = logAuditEventLocally({
          userId: activeUser?.UserID || 'ADMIN',
          userName: activeUser?.FullName || 'Admin',
          userRole: activeUser?.Role || 'Admin',
          actionType: 'CREDIT_REDEEM',
          module: 'SalesReturns',
          description: `স্টোর ক্রেডিট নোট ${creditNoteCode} রিডিম করা হয়েছে (৳${result.creditAmount})`,
          details: { creditNoteCode, creditAmount: result.creditAmount }
        });
        setAuditLogs(getLocalAuditLogs());

        if (settings.apiUrl) {
          postRedeemStoreCredit(settings.apiUrl, {
            creditNoteCode,
            cashier: activeUser?.FullName || 'Cashier'
          }).catch(() => {});
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        }
      }
      return result;
    } catch (err) {
      console.warn('Store credit redeem error:', err);
      return { success: false, message: err.message };
    }
  };

  // ============================================================================
  // ফেজ ৭: গোডাউন ও দোকান স্টক ট্রান্সফার চালান ও মুভমেন্ট হ্যান্ডলার (Stock Transfers)
  // ============================================================================
  const handleSaveStockTransfer = async (transferPayload) => {
    try {
      const { record, transfers } = saveStockTransferLocally(transferPayload);
      setStockTransfers(transfers);

      // প্রেরক ও প্রাপক লোকেশন নির্ধারণ
      const isFromWarehouse = /warehouse|godown|গোডাউন/i.test(transferPayload.fromLocation || '') || !/shop|store|counter|দোকান/i.test(transferPayload.fromLocation || '');
      const isFromShop = /shop|store|counter|দোকান/i.test(transferPayload.fromLocation || '');
      const isToShop = /shop|store|counter|দোকান/i.test(transferPayload.toLocation || '');
      const isReceived = (transferPayload.status === 'Received');

      // চালান তৈরি হলে প্রেরক স্থান থেকে স্টক কর্তন (এবং সরাসরি রিসিভ হলে দোকানে স্টক যোগ)
      let updatedProducts = [...products];
      const transferItems = Array.isArray(transferPayload.items) ? transferPayload.items : [];
      let hasModifiedStock = false;
      const modifiedProductIds = new Set();

      transferItems.forEach((itm) => {
        const qty = Number(itm.quantity) || 0;
        const pid = String(itm.productId || '').trim();
        const variantId = itm.variantId || null;

        const prodIdx = updatedProducts.findIndex(
          (p) => String(p.ProductID || '').trim() === pid || String(p.Barcode || '').trim() === pid
        );

        if (prodIdx !== -1) {
          hasModifiedStock = true;
          modifiedProductIds.add(updatedProducts[prodIdx].ProductID);
          const target = { ...updatedProducts[prodIdx] };
          const prevGodown = Number(target.GodownStock || 0);
          const prevShop = Number(target.StockQuantity || 0);

          let matchedVariant = null;
          if (variantId && Array.isArray(target.Variants)) {
            matchedVariant = target.Variants.find(
              (v) => String(v.VariantID || '').trim() === String(variantId).trim()
            ) || null;
          }

          if (isFromWarehouse) {
            // গোডাউন থেকে স্টক কর্তন
            const newGodown = Math.max(0, prevGodown - qty);
            target.GodownStock = newGodown;
            target.godownStock = newGodown;
            target.TotalStock = (Number(target.StockQuantity) || 0) + newGodown;

            if (variantId && Array.isArray(target.Variants)) {
              const vIdx = target.Variants.findIndex(
                (v) => String(v.VariantID || '').trim() === String(variantId).trim()
              );
              if (vIdx !== -1) {
                const uVars = [...target.Variants];
                const prevVG = Number(uVars[vIdx].GodownStock !== undefined ? uVars[vIdx].GodownStock : uVars[vIdx].StockQuantity) || 0;
                uVars[vIdx] = {
                  ...uVars[vIdx],
                  GodownStock: Math.max(0, prevVG - qty),
                  godownStock: Math.max(0, prevVG - qty)
                };
                target.Variants = uVars;
                target.VariantsJSON = JSON.stringify(uVars);
                matchedVariant = uVars[vIdx];
              }
            }

            const varName = itm.variantName || matchedVariant?.VariantName || (matchedVariant?.Color ? `রং: ${matchedVariant.Color}` : '') || (matchedVariant?.Size ? `সাইজ: ${matchedVariant.Size}` : '');
            const varColor = itm.color || matchedVariant?.Color || '';
            const varSize = itm.size || matchedVariant?.Size || '';

            recordStockMovementLocally({
              location: 'Godown',
              type: 'TRANSFER_OUT',
              reasonBangla: `দোকানে চালান স্থানান্তর (চালান #${transferPayload.challanNo})`,
              productId: target.ProductID,
              productName: target.ProductName,
              barcode: target.Barcode,
              unit: target.Unit || 'Pcs',
              quantity: qty,
              previousStock: prevGodown,
              remainingStock: newGodown,
              referenceNo: transferPayload.challanNo,
              operatorName: activeUser?.FullName || 'Admin',
              notes: transferPayload.notes || '',
              variantId: variantId || '',
              variantName: varName,
              color: varColor,
              size: varSize,
              category: target.Category || ''
            });
          } else if (isFromShop) {
            // দোকান থেকে স্টক কর্তন
            const newShop = Math.max(0, prevShop - qty);
            target.StockQuantity = newShop;
            target.CurrentStock = newShop;
            target.TotalStock = newShop + (Number(target.GodownStock) || 0);

            if (variantId && Array.isArray(target.Variants)) {
              const vIdx = target.Variants.findIndex(
                (v) => String(v.VariantID || '').trim() === String(variantId).trim()
              );
              if (vIdx !== -1) {
                const uVars = [...target.Variants];
                uVars[vIdx] = {
                  ...uVars[vIdx],
                  StockQuantity: Math.max(0, (Number(uVars[vIdx].StockQuantity) || 0) - qty),
                  CurrentStock: Math.max(0, (Number(uVars[vIdx].StockQuantity) || 0) - qty)
                };
                target.Variants = uVars;
                target.VariantsJSON = JSON.stringify(uVars);
                matchedVariant = uVars[vIdx];
              }
            }

            const varName = itm.variantName || matchedVariant?.VariantName || (matchedVariant?.Color ? `রং: ${matchedVariant.Color}` : '') || (matchedVariant?.Size ? `সাইজ: ${matchedVariant.Size}` : '');
            const varColor = itm.color || matchedVariant?.Color || '';
            const varSize = itm.size || matchedVariant?.Size || '';

            recordStockMovementLocally({
              location: 'Shop',
              type: 'TRANSFER_OUT',
              reasonBangla: `চালানে স্থানান্তর (চালান #${transferPayload.challanNo})`,
              productId: target.ProductID,
              productName: target.ProductName,
              barcode: target.Barcode,
              unit: target.Unit || 'Pcs',
              quantity: qty,
              previousStock: prevShop,
              remainingStock: newShop,
              referenceNo: transferPayload.challanNo,
              operatorName: activeUser?.FullName || 'Admin',
              notes: transferPayload.notes || '',
              variantId: variantId || '',
              variantName: varName,
              color: varColor,
              size: varSize,
              category: target.Category || ''
            });
          }

          // যদি সরাসরি দোকানে গ্রহণ করা হয় (Direct Transfer / Received):
          if (isReceived && isToShop) {
            const pUnit = getProductDisplayUnit(target);
            const isThan = /than|থান/i.test(pUnit);
            let targetVarForYpt = null;
            if (variantId && Array.isArray(target.Variants)) {
              targetVarForYpt = target.Variants.find((v) => String(v.VariantID || '').trim() === String(variantId).trim());
            }
            const yardsPerThan = isThan ? (Number(itm.yardsPerThan || targetVarForYpt?.YardsPerThan || targetVarForYpt?.yardsPerThan || target.YardsPerThan || target.yardsPerThan || 0) || 25) : 0;
            const shopIncrease = (isThan && yardsPerThan > 0) ? (qty * yardsPerThan) : qty;

            const currentShop = Number(target.StockQuantity || 0);
            const newShop = currentShop + shopIncrease;
            target.StockQuantity = newShop;
            target.CurrentStock = newShop;
            target.ShopStock = newShop;
            target.TotalStock = (Number(target.GodownStock) || 0) + newShop;

            if (variantId && Array.isArray(target.Variants)) {
              const vIdx = target.Variants.findIndex(
                (v) => String(v.VariantID || '').trim() === String(variantId).trim()
              );
              if (vIdx !== -1) {
                const uVars = [...target.Variants];
                const prevVS = Number(uVars[vIdx].StockQuantity !== undefined ? uVars[vIdx].StockQuantity : 0) || 0;
                uVars[vIdx] = {
                  ...uVars[vIdx],
                  StockQuantity: prevVS + shopIncrease,
                  CurrentStock: prevVS + shopIncrease,
                  ShopStock: prevVS + shopIncrease
                };
                target.Variants = uVars;
                target.VariantsJSON = JSON.stringify(uVars);
                matchedVariant = uVars[vIdx];
              }
            }

            const varName = itm.variantName || matchedVariant?.VariantName || (matchedVariant?.Color ? `রং: ${matchedVariant.Color}` : '') || (matchedVariant?.Size ? `সাইজ: ${matchedVariant.Size}` : '');
            const varColor = itm.color || matchedVariant?.Color || '';
            const varSize = itm.size || matchedVariant?.Size || '';

            recordStockMovementLocally({
              location: 'Shop',
              type: 'TRANSFER_IN',
              reasonBangla: `গোডাউন থেকে সরাসরি স্থানান্তর গ্রহণ (চালান #${transferPayload.challanNo})`,
              productId: target.ProductID,
              productName: target.ProductName,
              barcode: target.Barcode,
              unit: target.Unit || 'Pcs',
              quantity: qty,
              previousStock: currentShop,
              remainingStock: newShop,
              referenceNo: transferPayload.challanNo,
              operatorName: activeUser?.FullName || 'Admin',
              notes: transferPayload.notes || '',
              variantId: variantId || '',
              variantName: varName,
              color: varColor,
              size: varSize,
              category: target.Category || ''
            });
          }

          updatedProducts[prodIdx] = target;
        }
      });

      if (hasModifiedStock) {
        setProducts(updatedProducts);
        saveLocalProducts(updatedProducts);
        setStockMovements(getLocalStockMovements());

        // গুগল শিট Products ডাটাবেসে অবিলম্বে স্টক ও ভ্যারিয়েন্ট সিঙ্ক
        if (settings.apiUrl && settings.apiUrl.trim()) {
          modifiedProductIds.forEach((pid) => {
            const prod = updatedProducts.find((p) => p.ProductID === pid);
            if (prod) {
              const pUnit = getProductDisplayUnit(prod);
              const isThan = /than|থান/i.test(pUnit);
              const yardsPerThan = isThan ? (Number(prod.YardsPerThan || prod.yardsPerThan || 0) || 25) : 0;
              const totalStock = (Number(prod.GodownStock) || 0) + (Number(prod.StockQuantity) || 0);

              postUpdateProduct(settings.apiUrl, {
                productId: prod.ProductID,
                productName: prod.ProductName,
                barcode: prod.Barcode,
                category: prod.Category,
                costPrice: prod.CostPrice,
                sellingPrice: prod.SellingPrice,
                godownStock: Number(prod.GodownStock) || 0,
                stockQuantity: Number(prod.StockQuantity) || 0,
                totalStock: totalStock,
                unit: prod.Unit || pUnit,
                Unit: prod.Unit || pUnit,
                yardsPerThan: yardsPerThan,
                YardsPerThan: yardsPerThan,
                thanCount: isThan ? totalStock : 0,
                totalYards: isThan ? (totalStock * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalStock : 0),
                hasVariants: Array.isArray(prod.Variants) && prod.Variants.length > 0,
                variants: prod.Variants || [],
                variantsJSON: JSON.stringify(prod.Variants || [])
              }).catch((e) => console.warn('Product sync after transfer failed:', e));
            }
          });
        }
      }

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'TRANSFER_CREATE',
        module: 'StockTransfers',
        description: `নতুন স্টক ট্রান্সফার চালান #${transferPayload.challanNo} তৈরি হয়েছে (${transferPayload.fromLocation} -> ${transferPayload.toLocation})`,
        details: transferPayload
      });
      setAuditLogs(getLocalAuditLogs());

      showToast(
        isReceived
          ? `গোডাউন থেকে সফলভাবে ${transferPayload.items?.reduce((s, i) => s + (Number(i.quantity) || 0), 0)} টি পণ্য দোকানে স্থানান্তর ও সেভ হয়েছে!`
          : `স্টক ট্রান্সফার চালান #${transferPayload.challanNo} সফলভাবে তৈরি হয়েছে!`,
        'success'
      );

      if (settings.apiUrl) {
        try {
          postCreateStockTransfer(settings.apiUrl, transferPayload).catch(() => {});
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Stock transfer sync delayed:', apiErr);
        }
      }

      return { record, transfers };
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'চালান তৈরি ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  const handleUpdateStockTransferStatus = async ({ transferId, status, receivedBy = 'Manager' }) => {
    try {
      const { record, transfers } = updateStockTransferStatusLocally(transferId, status, receivedBy);
      setStockTransfers(transfers);

      // যদি স্ট্যাটাস Received হয়, তবে গন্তব্য দোকানে স্টক বৃদ্ধি এবং আগমন রেকর্ড
      if (status === 'Received' && record) {
        let updatedProducts = [...products];
        const transferItems = Array.isArray(record.Items) ? record.Items : (typeof record.Items === 'string' ? JSON.parse(record.Items || '[]') : []);
        let hasRestocked = false;

        transferItems.forEach((itm) => {
          const qty = Number(itm.quantity) || 0;
          const pid = String(itm.productId || '').trim();
          const variantId = itm.variantId || null;

          const prodIdx = updatedProducts.findIndex(
            (p) => String(p.ProductID || '').trim() === pid || String(p.Barcode || '').trim() === pid
          );

          if (prodIdx !== -1) {
            hasRestocked = true;
            const target = { ...updatedProducts[prodIdx] };
            const pUnit = getProductDisplayUnit(target);
            const isThan = /than|থান/i.test(pUnit);
            let targetVarForYpt = null;
            if (variantId && Array.isArray(target.Variants)) {
              targetVarForYpt = target.Variants.find((v) => String(v.VariantID || '').trim() === String(variantId).trim());
            }
            const yardsPerThan = isThan ? (Number(itm.yardsPerThan || targetVarForYpt?.YardsPerThan || targetVarForYpt?.yardsPerThan || target.YardsPerThan || target.yardsPerThan || 0) || 25) : 0;
            const shopIncrease = (isThan && yardsPerThan > 0) ? (qty * yardsPerThan) : qty;

            const prevShop = Number(target.StockQuantity) || 0;
            const newShop = prevShop + shopIncrease;
            target.StockQuantity = newShop;
            target.CurrentStock = newShop;
            target.TotalStock = newShop + (Number(target.GodownStock) || 0);

            if (variantId && Array.isArray(target.Variants)) {
              const vIdx = target.Variants.findIndex(
                (v) => String(v.VariantID || '').trim() === String(variantId).trim()
              );
              if (vIdx !== -1) {
                const uVars = [...target.Variants];
                uVars[vIdx] = {
                  ...uVars[vIdx],
                  StockQuantity: (Number(uVars[vIdx].StockQuantity) || 0) + shopIncrease
                };
                target.Variants = uVars;
              }
            }

            updatedProducts[prodIdx] = target;

            // দোকানে চালান আগমনের খতিয়ান সংরক্ষণ
            recordStockMovementLocally({
              location: 'Shop',
              type: 'TRANSFER_IN',
              reasonBangla: `গোডাউন থেকে চালানে গ্রহণ (চালান #${record?.ChallanNo || transferId})`,
              productId: target.ProductID,
              productName: target.ProductName,
              barcode: target.Barcode,
              unit: target.Unit || 'Pcs',
              quantity: qty,
              previousStock: prevShop,
              remainingStock: newShop,
              referenceNo: record?.ChallanNo || transferId,
              operatorName: receivedBy || activeUser?.FullName || 'Manager'
            });
          }
        });

        if (hasRestocked) {
          setProducts(updatedProducts);
          saveLocalProducts(updatedProducts);
          setStockMovements(getLocalStockMovements());

          // গুগল শিট ডাটাবেসে রিসিভ হওয়া প্রোডাক্ট সিঙ্ক
          if (settings.apiUrl && settings.apiUrl.trim()) {
            transferItems.forEach((itm) => {
              const pid = String(itm.productId || '').trim();
              const prod = updatedProducts.find((p) => p.ProductID === pid);
              if (prod) {
                const pUnit = getProductDisplayUnit(prod);
                const isThan = /than|থান/i.test(pUnit);
                const yardsPerThan = isThan ? (Number(prod.YardsPerThan || prod.yardsPerThan || 0) || 25) : 0;
                const totalStock = (Number(prod.GodownStock) || 0) + (Number(prod.StockQuantity) || 0);

                postUpdateProduct(settings.apiUrl, {
                  productId: prod.ProductID,
                  productName: prod.ProductName,
                  barcode: prod.Barcode,
                  category: prod.Category,
                  costPrice: prod.CostPrice,
                  sellingPrice: prod.SellingPrice,
                  godownStock: Number(prod.GodownStock) || 0,
                  stockQuantity: Number(prod.StockQuantity) || 0,
                  totalStock: totalStock,
                  unit: prod.Unit || pUnit,
                  Unit: prod.Unit || pUnit,
                  yardsPerThan: yardsPerThan,
                  YardsPerThan: yardsPerThan,
                  thanCount: isThan ? totalStock : 0,
                  totalYards: isThan ? (totalStock * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalStock : 0),
                  hasVariants: Array.isArray(prod.Variants) && prod.Variants.length > 0,
                  variants: prod.Variants || [],
                  variantsJSON: JSON.stringify(prod.Variants || [])
                }).catch((e) => console.warn('Product sync after challan receive failed:', e));
              }
            });
          }
        }
      } else if (status === 'Cancelled' && record) {
        // যদি চালান বাতিল হয়, তবে গোডাউনে স্টক ফেরত দেওয়া
        let updatedProducts = [...products];
        const transferItems = Array.isArray(record.Items) ? record.Items : (typeof record.Items === 'string' ? JSON.parse(record.Items || '[]') : []);
        let hasRestored = false;

        transferItems.forEach((itm) => {
          const qty = Number(itm.quantity) || 0;
          const pid = String(itm.productId || '').trim();
          const prodIdx = updatedProducts.findIndex(
            (p) => String(p.ProductID || '').trim() === pid || String(p.Barcode || '').trim() === pid
          );

          if (prodIdx !== -1) {
            hasRestored = true;
            const target = { ...updatedProducts[prodIdx] };
            const prevGodown = Number(target.GodownStock || 0);
            const newGodown = prevGodown + qty;
            target.GodownStock = newGodown;
            target.godownStock = newGodown;
            target.TotalStock = (Number(target.StockQuantity) || 0) + newGodown;
            updatedProducts[prodIdx] = target;

            recordStockMovementLocally({
              location: 'Godown',
              type: 'CANCEL_RESTORE',
              reasonBangla: `চালান #${record?.ChallanNo || transferId} বাতিল হওয়ায় গোডাউনে স্টক ফেরত`,
              productId: target.ProductID,
              productName: target.ProductName,
              barcode: target.Barcode,
              unit: target.Unit || 'Pcs',
              quantity: qty,
              previousStock: prevGodown,
              remainingStock: newGodown,
              referenceNo: record?.ChallanNo || transferId,
              operatorName: receivedBy || 'Manager'
            });
          }
        });

        if (hasRestored) {
          setProducts(updatedProducts);
          saveLocalProducts(updatedProducts);
          setStockMovements(getLocalStockMovements());

          // গুগল শিট ডাটাবেসে ফেরত পাওয়া প্রোডাক্ট সিঙ্ক
          if (settings.apiUrl && settings.apiUrl.trim()) {
            transferItems.forEach((itm) => {
              const pid = String(itm.productId || '').trim();
              const prod = updatedProducts.find((p) => p.ProductID === pid);
              if (prod) {
                const pUnit = getProductDisplayUnit(prod);
                const isThan = /than|থান/i.test(pUnit);
                const yardsPerThan = isThan ? (Number(prod.YardsPerThan || prod.yardsPerThan || 0) || 25) : 0;
                const totalStock = (Number(prod.GodownStock) || 0) + (Number(prod.StockQuantity) || 0);

                postUpdateProduct(settings.apiUrl, {
                  productId: prod.ProductID,
                  productName: prod.ProductName,
                  barcode: prod.Barcode,
                  category: prod.Category,
                  costPrice: prod.CostPrice,
                  sellingPrice: prod.SellingPrice,
                  godownStock: Number(prod.GodownStock) || 0,
                  stockQuantity: Number(prod.StockQuantity) || 0,
                  totalStock: totalStock,
                  unit: prod.Unit || pUnit,
                  Unit: prod.Unit || pUnit,
                  yardsPerThan: yardsPerThan,
                  YardsPerThan: yardsPerThan,
                  thanCount: isThan ? totalStock : 0,
                  totalYards: isThan ? (totalStock * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalStock : 0),
                  hasVariants: Array.isArray(prod.Variants) && prod.Variants.length > 0,
                  variants: prod.Variants || [],
                  variantsJSON: JSON.stringify(prod.Variants || [])
                }).catch((e) => console.warn('Product sync after challan cancel failed:', e));
              }
            });
          }
        }
      }

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'TRANSFER_STATUS',
        module: 'StockTransfers',
        description: `চালান #${record?.ChallanNo || transferId}-এর স্ট্যাটাস পরিবর্তিত হয়ে '${status}' হয়েছে।`,
        details: { transferId, status, receivedBy }
      });
      setAuditLogs(getLocalAuditLogs());

      showToast(`চালান স্ট্যাটাস '${status}' হিসেবে আপডেট হয়েছে!`, 'success');

      if (settings.apiUrl) {
        try {
          postUpdateStockTransferStatus(settings.apiUrl, { transferId, status, receivedBy }).catch(() => {});
          postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
        } catch (apiErr) {
          console.warn('Update transfer status sync delayed:', apiErr);
        }
      }

      return { record, transfers };
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'চালান স্ট্যাটাস আপডেট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  const handleDeleteStockTransfer = async ({ transferId, challanNo }) => {
    try {
      const targetId = transferId || challanNo;
      const targetChallan = stockTransfers.find((t) => 
        String(t.TransferID).trim() === String(targetId).trim() ||
        String(t.ChallanNo).trim() === String(targetId).trim()
      );

      // যদি চালানটি রিসিভ না হয়ে থাকে (In Transit বা Pending), তবে গোডাউনে স্টক ফিরিয়ে দেওয়া হবে
      if (targetChallan && (targetChallan.Status === 'In Transit' || targetChallan.Status === 'Pending')) {
        let updatedProducts = [...products];
        const rawItems = targetChallan.Items || targetChallan.items || [];
        const transferItems = Array.isArray(rawItems) ? rawItems : (typeof rawItems === 'string' ? JSON.parse(rawItems || '[]') : []);
        let hasRestored = false;
        const modifiedProductIds = new Set();

        transferItems.forEach((itm) => {
          const qty = Number(itm.quantity || itm.Quantity || 0);
          const pid = String(itm.productId || itm.ProductID || '').trim();
          const variantId = itm.variantId || itm.VariantID || null;

          const prodIdx = updatedProducts.findIndex(
            (p) => String(p.ProductID || '').trim() === pid || String(p.Barcode || '').trim() === pid
          );

          if (prodIdx !== -1) {
            hasRestored = true;
            modifiedProductIds.add(updatedProducts[prodIdx].ProductID);
            const target = { ...updatedProducts[prodIdx] };
            const prevGodown = Number(target.GodownStock || 0);
            const newGodown = prevGodown + qty;
            target.GodownStock = newGodown;
            target.godownStock = newGodown;
            target.TotalStock = (Number(target.StockQuantity) || 0) + newGodown;

            if (variantId && Array.isArray(target.Variants)) {
              const vIdx = target.Variants.findIndex(
                (v) => String(v.VariantID || '').trim() === String(variantId).trim()
              );
              if (vIdx !== -1) {
                const uVars = [...target.Variants];
                const prevVG = Number(uVars[vIdx].GodownStock !== undefined ? uVars[vIdx].GodownStock : (uVars[vIdx].godownStock || 0)) || 0;
                uVars[vIdx] = {
                  ...uVars[vIdx],
                  GodownStock: prevVG + qty,
                  godownStock: prevVG + qty
                };
                target.Variants = uVars;
                target.VariantsJSON = JSON.stringify(uVars);
              }
            }

            recordStockMovementLocally({
              location: 'Godown',
              type: 'RESTORE_ON_DELETE',
              reasonBangla: `চালান #${targetChallan.ChallanNo || targetId} মুছে ফেলায় গোডাউনে স্টক ফেরত`,
              productId: target.ProductID,
              productName: target.ProductName,
              barcode: target.Barcode,
              unit: target.Unit || 'Pcs',
              quantity: qty,
              previousStock: prevGodown,
              remainingStock: newGodown,
              referenceNo: targetChallan.ChallanNo || targetId,
              operatorName: activeUser?.FullName || 'Admin',
              notes: 'চালান মুছে ফেলা হয়েছে'
            });

            updatedProducts[prodIdx] = target;
          }
        });

        if (hasRestored) {
          setProducts(updatedProducts);
          saveLocalProducts(updatedProducts);
          setStockMovements(getLocalStockMovements());

          // গুগল শিটে রিস্টোর হওয়া স্টক সিঙ্ক
          if (settings.apiUrl && settings.apiUrl.trim()) {
            modifiedProductIds.forEach((pid) => {
              const prod = updatedProducts.find((p) => p.ProductID === pid);
              if (prod) {
                const pUnit = getProductDisplayUnit(prod);
                const isThan = /than|থান/i.test(pUnit);
                const yardsPerThan = isThan ? (Number(prod.YardsPerThan || prod.yardsPerThan || 0) || 25) : 0;
                const totalStock = (Number(prod.GodownStock) || 0) + (Number(prod.StockQuantity) || 0);

                postUpdateProduct(settings.apiUrl, {
                  productId: prod.ProductID,
                  productName: prod.ProductName,
                  barcode: prod.Barcode,
                  category: prod.Category,
                  costPrice: prod.CostPrice,
                  sellingPrice: prod.SellingPrice,
                  godownStock: Number(prod.GodownStock) || 0,
                  stockQuantity: Number(prod.StockQuantity) || 0,
                  totalStock: totalStock,
                  unit: prod.Unit || pUnit,
                  Unit: prod.Unit || pUnit,
                  yardsPerThan: yardsPerThan,
                  YardsPerThan: yardsPerThan,
                  thanCount: isThan ? totalStock : 0,
                  totalYards: isThan ? (totalStock * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalStock : 0),
                  hasVariants: Array.isArray(prod.Variants) && prod.Variants.length > 0,
                  variants: prod.Variants || [],
                  variantsJSON: JSON.stringify(prod.Variants || [])
                }).catch((e) => console.warn('Product sync after transfer delete failed:', e));
              }
            });
          }
        }
      }

      // লোকাল স্টোরেজ থেকে চালান মুছে ফেলা
      const { removedRecord, transfers } = deleteStockTransferLocally(targetId);
      setStockTransfers(transfers);

      // গুগল শিট ডাটাবেস থেকে মুছে ফেলা
      if (settings.apiUrl && settings.apiUrl.trim()) {
        postDeleteStockTransfer(settings.apiUrl, {
          transferId: targetId,
          deletedBy: activeUser?.FullName || 'Admin'
        }).catch((e) => console.warn('Delete transfer backend sync failed:', e));
      }

      // অডিট লগ
      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'TRANSFER_DELETE',
        module: 'StockTransfers',
        description: `স্টক স্থানান্তর চালান #${targetChallan?.ChallanNo || targetId} মুছে ফেলা হয়েছে`,
        details: { targetId }
      });
      setAuditLogs(getLocalAuditLogs());
      if (settings.apiUrl) {
        postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
      }

      showToast(`চালান #${targetChallan?.ChallanNo || targetId} সফলভাবে মুছে ফেলা হয়েছে!`, 'success');
      return { success: true, transfers };
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'চালান মুছতে সমস্যা হয়েছে ব্যর্থ হয়েছে।'), 'error');
      throw err;
    }
  };

  // গোডাউন থেকে দোকানে সরাসরি তাৎক্ষণিক পণ্য আনা (ইন-ডেপথ ও ডাটাবেস অটো-সেভ)
  const handleDirectGodownToShopTransfer = async ({
    product,
    items = [], // array of { variantId, variantName, quantity }
    notes = '',
    operatorName = activeUser?.FullName || 'Admin'
  }) => {
    if (!product || !Array.isArray(items) || items.length === 0) {
      throw new Error('স্থানান্তরের জন্য অন্তত ১টি পণ্য বা ভ্যারিয়েন্ট নির্বাচন করুন।');
    }

    const challanNo = `TRF-${Date.now().toString().slice(-6)}`;
    const transferItems = items.map((itm) => {
      let vName = itm.variantName || '';
      if (!vName && itm.variantId && Array.isArray(product.Variants)) {
        const vr = product.Variants.find((v) => String(v.VariantID || v.variantId) === String(itm.variantId));
        if (vr) {
          const attrs = vr.Attributes || {};
          vName = Object.values(attrs).filter(Boolean).join(' / ') || vr.VariantID;
        }
      }
      const targetV = Array.isArray(product.Variants)
        ? product.Variants.find((v) => String(v.VariantID || v.variantId) === String(itm.variantId))
        : null;
      const vYpt = Number(itm.yardsPerThan || targetV?.YardsPerThan || targetV?.yardsPerThan || product.YardsPerThan || product.yardsPerThan || 25);
      return {
        productId: product.ProductID,
        productName: product.ProductName,
        variantId: itm.variantId || null,
        variantName: vName,
        quantity: Number(itm.quantity) || 1,
        unit: product.Unit || 'Pcs',
        yardsPerThan: vYpt,
        costPrice: Number(product.CostPrice) || 0
      };
    });

    const payload = {
      challanNo,
      fromLocation: 'Main Warehouse',
      toLocation: 'Main Shop',
      driverName: 'সরাসরি স্থানান্তর',
      notes: notes || 'গোডাউন থেকে সরাসরি দোকানে স্থানান্তর',
      items: transferItems,
      status: 'Received',
      createdBy: operatorName
    };

    return await handleSaveStockTransfer(payload);
  };

  // গোডাউন ও দোকান সরাসরি স্টক অ্যাডজাস্টমেন্ট হ্যান্ডলার
  const handleAdjustLocationStock = ({ productId, variantId = null, location = 'Godown', actionType = 'ADD', quantity = 1, reason = '', notes = '' }) => {
    try {
      let updatedProducts = [...products];
      const idx = updatedProducts.findIndex(p => p.ProductID === productId || p.Barcode === productId);
      if (idx === -1) {
        showToast('পণ্যটি খুঁজে পাওয়া যায়নি!', 'error');
        return;
      }
      const prod = { ...updatedProducts[idx] };
      const numQty = Math.max(0, Number(quantity) || 0);

      let prevStock = 0;
      let newStock = 0;

      let matchedVariant = null;
      if (variantId && Array.isArray(prod.Variants)) {
        const vIdx = prod.Variants.findIndex(v => String(v.VariantID || '').trim() === String(variantId).trim());
        if (vIdx !== -1) {
          const uVars = [...prod.Variants];
          matchedVariant = uVars[vIdx];
          const prevVG = Number(uVars[vIdx].GodownStock !== undefined ? uVars[vIdx].GodownStock : 0) || 0;
          const prevVS = Number(uVars[vIdx].StockQuantity !== undefined ? uVars[vIdx].StockQuantity : 0) || 0;
          if (location === 'Godown') {
            const newVG = actionType === 'ADD' ? prevVG + numQty : actionType === 'DEDUCT' ? Math.max(0, prevVG - numQty) : numQty;
            uVars[vIdx] = { ...uVars[vIdx], GodownStock: newVG, godownStock: newVG };
          } else {
            const newVS = actionType === 'ADD' ? prevVS + numQty : actionType === 'DEDUCT' ? Math.max(0, prevVS - numQty) : numQty;
            uVars[vIdx] = { ...uVars[vIdx], StockQuantity: newVS, CurrentStock: newVS };
          }
          prod.Variants = uVars;
          prod.VariantsJSON = JSON.stringify(uVars);
        }
      }

      if (location === 'Godown') {
        prevStock = Number(prod.GodownStock || 0);
        if (actionType === 'ADD') newStock = prevStock + numQty;
        else if (actionType === 'DEDUCT') newStock = Math.max(0, prevStock - numQty);
        else if (actionType === 'SET') newStock = numQty;
        prod.GodownStock = newStock;
        prod.godownStock = newStock;
      } else {
        prevStock = Number(prod.StockQuantity || 0);
        if (actionType === 'ADD') newStock = prevStock + numQty;
        else if (actionType === 'DEDUCT') newStock = Math.max(0, prevStock - numQty);
        else if (actionType === 'SET') newStock = numQty;
        prod.StockQuantity = newStock;
        prod.StockQuantit = newStock;
        prod.CurrentStock = newStock;
      }
      prod.TotalStock = (Number(prod.StockQuantity) || 0) + (Number(prod.GodownStock) || 0);
      prod.UpdatedAt = new Date().toISOString();
      updatedProducts[idx] = prod;

      setProducts(updatedProducts);
      saveLocalProducts(updatedProducts);

      const moveType = actionType === 'DEDUCT' ? (reason?.includes('ড্যামেজ') ? 'DAMAGE' : 'ADJUSTMENT') : 'ADJUSTMENT';
      const varName = matchedVariant?.VariantName || (matchedVariant?.Color ? `রং: ${matchedVariant.Color}` : '') || (matchedVariant?.Size ? `সাইজ: ${matchedVariant.Size}` : '');
      const { entry, movements } = recordStockMovementLocally({
        location,
        type: moveType,
        reasonBangla: reason || `${location === 'Godown' ? 'গোডাউন' : 'দোকান'} স্টক সমন্বয় (${actionType === 'ADD' ? 'যোগ' : actionType === 'DEDUCT' ? 'কর্তন' : 'নতুন মান নির্ধারণ'})`,
        productId: prod.ProductID,
        productName: prod.ProductName,
        barcode: prod.Barcode,
        unit: prod.Unit || 'Pcs',
        quantity: numQty,
        previousStock: prevStock,
        remainingStock: newStock,
        referenceNo: `ADJ-${Date.now().toString().slice(-6)}`,
        operatorName: activeUser?.FullName || 'Admin',
        notes: notes || '',
        variantId: variantId || '',
        variantName: varName,
        color: matchedVariant?.Color || '',
        size: matchedVariant?.Size || '',
        category: prod.Category || ''
      });
      setStockMovements(movements);
      showToast(`${location === 'Godown' ? 'গোডাউন' : 'দোকান'} স্টক সফলভাবে আপডেট হয়েছে!`, 'success');
    } catch (err) {
      showToast(getFriendlyErrorMessage(err, 'স্টক অ্যাডজাস্ট ব্যর্থ ব্যর্থ হয়েছে।'), 'error');
    }
  };

  // ============================================================================
  // ফেজ ৮: টার্গেটেড আরএফএম এসএমএস ক্যাম্পেইন ও ডিরেক্ট রি-অ্যাক্টিভেশন
  // ============================================================================
  const handleSendBulkSmsCampaign = async (campaignPayload) => {
    try {
      const sentBy = activeUser?.FullName || 'Admin';
      const payloadWithUser = {
        ...campaignPayload,
        storeName: settings?.StoreName || '',
        sentBy
      };

      const logEntry = logAuditEventLocally({
        userId: activeUser?.UserID || 'ADMIN',
        userName: activeUser?.FullName || 'Admin',
        userRole: activeUser?.Role || 'Admin',
        actionType: 'SMS_CAMPAIGN',
        module: 'CustomerCampaigns',
        description: `টার্গেটেড এসএমএস ক্যাম্পেইন: "${campaignPayload.title}" (${campaignPayload.recipients?.length || 0} প্রাপক, সেগমেন্ট: ${campaignPayload.segment || 'All'})`,
        details: payloadWithUser
      });
      setAuditLogs(getLocalAuditLogs());

      if (!settings?.apiUrl) {
        showToast('SMS পাঠাতে Google Sheet API URL ও SMS API Key কনফিগার করা আবশ্যক।', 'error');
        return { success: false, message: 'API URL কনফিগার করা নেই।' };
      }

      postLogAuditEvent(settings.apiUrl, logEntry).catch(() => {});
      const res = await postSendBulkTargetedSms(settings.apiUrl, payloadWithUser);

      if (res && res.success) {
        const sentCount = res.sentCount || res.data?.successCount || campaignPayload.recipients?.length || 0;
        saveCampaignLocally({
          ...payloadWithUser,
          SuccessCount: sentCount,
          Status: res.data?.failCount > 0 ? 'Partial' : 'Sent'
        });
        showToast(`এসএমএস ক্যাম্পেইন সফল: ${sentCount} টি এসএমএস পাঠানো হয়েছে!`, 'success');
        return { success: true, count: sentCount };
      } else {
        showToast(`এসএমএস ব্যর্থ: ${res?.message || 'SMS গেটওয়ে থেকে পাঠানো যায়নি'}`, 'error');
        return { success: false, message: res?.message || 'SMS পাঠানো যায়নি।' };
      }
    } catch (err) {
      console.error('Campaign dispatch error:', err);
      showToast(getFriendlyErrorMessage(err, 'ক্যাম্পেইন ত্রুটি ব্যর্থ হয়েছে।'), 'error');
      return { success: false, message: err.message };
    }
  };

  // ৭. অতীত ইনভয়েস রি-প্রিন্ট ওপেন করা
  const handleOpenReprintInvoice = (sale) => {
    setActiveInvoiceData(sale);
    setAutoTriggerPrint(false);
    setIsInvoiceModalOpen(true);
  };

  // ৭.১ ইনভয়েস নম্বর দিয়ে বিস্তারিত মেমো অনুসন্ধান ওপেন করা
  const handleOpenInvoiceLookup = (initialInvoice = '') => {
    const invStr = typeof initialInvoice === 'string' 
      ? initialInvoice 
      : (initialInvoice?.invoiceNo || initialInvoice?.InvoiceNo || '');
    setSelectedLookupInvoiceNo(invStr);
    setIsInvoiceLookupOpen(true);
  };

  // ৮. নতুন পণ্য তৈরির হ্যান্ডলার
  const handleSubmitProduct = async (productData) => {
    const effectiveUnit = getProductDisplayUnit({
      Unit: productData.unit || productData.Unit,
      Category: productData.category,
    });
    const isThan = /than|থান/i.test(effectiveUnit);
    const yardsPerThan = isThan ? Number(productData.yardsPerThan !== undefined ? productData.yardsPerThan : (productData.YardsPerThan || 25)) : 0;
    const thanCount = isThan ? (Number(productData.thanCount !== undefined ? productData.thanCount : (productData.initialGodownStock || productData.initialStock || 0))) : 0;
    const totalYards = isThan
      ? (thanCount * yardsPerThan)
      : (/গজ|yard/i.test(effectiveUnit) ? (Number(productData.initialGodownStock || 0) + Number(productData.initialStock || 0)) : 0);

    const newProd = {
      ProductID: `PROD-${Date.now().toString().slice(-4)}`,
      Barcode: productData.barcode || '',
      ProductName: productData.productName,
      Category: productData.category || 'General',
      SubCategory: productData.subCategory || '',
      SupplierID: productData.supplierId || productData.SupplierID || '',
      SupplierName: productData.supplierName || productData.SupplierName || productData.supplier || '',
      Supplier: productData.supplierName || productData.SupplierName || productData.supplier || '',
      ImageUrl: productData.imageUrl || productData.imageBase64 || '',
      ImageCaption: productData.imageCaption || '',
      CostPrice: Number(productData.costPrice) || 0,
      WholesalePrice: Number(productData.wholesalePrice !== undefined ? productData.wholesalePrice : (productData.WholesalePrice || 0)) || 0,
      wholesalePrice: Number(productData.wholesalePrice !== undefined ? productData.wholesalePrice : (productData.WholesalePrice || 0)) || 0,
      MinSellingPrice: productData.minSellingPrice !== undefined && productData.minSellingPrice !== '' ? Number(productData.minSellingPrice) : (Number(productData.costPrice) || 0),
      SellingPrice: Number(productData.sellingPrice),
      StockQuantity: Number(productData.initialStock) || 0,
      CurrentStock: Number(productData.initialStock) || 0,
      ShopStock: Number(productData.initialStock) || 0,
      GodownStock: Number(productData.initialGodownStock !== undefined ? productData.initialGodownStock : (productData.godownStock || 0)),
      godownStock: Number(productData.initialGodownStock !== undefined ? productData.initialGodownStock : (productData.godownStock || 0)),
      TotalStock: (Number(productData.initialStock) || 0) + Number(productData.initialGodownStock !== undefined ? productData.initialGodownStock : (productData.godownStock || 0)),
      YardsPerThan: yardsPerThan,
      yardsPerThan: yardsPerThan,
      ThanCount: thanCount,
      thanCount: thanCount,
      TotalThan: isThan ? thanCount : 0,
      totalThan: isThan ? thanCount : 0,
      TotalYards: totalYards,
      totalYards: totalYards,
      MinStockAlert: Number(productData.minStockAlert) || 5,
      Unit: effectiveUnit,
      unit: effectiveUnit,
      ShortDescription: productData.shortDescription || '',
      Description: productData.description || '',
      Features: Array.isArray(productData.features) ? productData.features : [],
      HasVariants: Boolean(productData.hasVariants),
      Variants: Array.isArray(productData.variants) ? productData.variants : [],
      VariantsJSON: productData.variantsJSON || (Array.isArray(productData.variants) ? JSON.stringify(productData.variants) : ''),
      BatchNumber: productData.batchNumber || '',
      ExpiryDate: productData.expiryDate || '',
      MfgDate: productData.mfgDate || '',
      IsBundle: Boolean(productData.isBundle),
      BundleItems: Array.isArray(productData.bundleItems) ? productData.bundleItems : [],
      BundleItemsJSON: productData.bundleItemsJSON || (Array.isArray(productData.bundleItems) ? JSON.stringify(productData.bundleItems) : ''),
      CreatedAt: new Date().toISOString(),
    };

    const updatedList = [newProd, ...products];
    setProducts(updatedList);
    saveLocalProducts(updatedList);

    // গোডাউন ও দোকান প্রাথমিক স্টক ট্র্যাকিং রেকর্ড সংরক্ষণ
    const initialGodown = Number(newProd.GodownStock || 0);
    if (initialGodown > 0) {
      recordStockMovementLocally({
        location: 'Godown',
        type: 'ADJUSTMENT',
        reasonBangla: `নতুন পণ্য গোডাউনে প্রাথমিক সংযোজন (${initialGodown} ${newProd.Unit}${newProd.YardsPerThan > 0 ? ` - ${initialGodown * newProd.YardsPerThan} গজ` : ''})`,
        productId: newProd.ProductID,
        productName: newProd.ProductName,
        barcode: newProd.Barcode,
        unit: newProd.Unit,
        quantity: initialGodown,
        previousStock: 0,
        remainingStock: initialGodown,
        referenceNo: `IN-GD-${Date.now().toString().slice(-6)}`,
        operatorName: activeUser?.FullName || 'Admin',
        notes: 'গোডাউনে প্রাথমিক আগমন'
      });
    }
    const initialShop = Number(newProd.StockQuantity || 0);
    if (initialShop > 0) {
      recordStockMovementLocally({
        location: 'Shop',
        type: 'ADJUSTMENT',
        reasonBangla: `নতুন পণ্য দোকানে প্রাথমিক স্টক (${initialShop} ${newProd.Unit})`,
        productId: newProd.ProductID,
        productName: newProd.ProductName,
        barcode: newProd.Barcode,
        unit: newProd.Unit,
        quantity: initialShop,
        previousStock: 0,
        remainingStock: initialShop,
        referenceNo: `IN-SH-${Date.now().toString().slice(-6)}`,
        operatorName: activeUser?.FullName || 'Admin',
        notes: 'দোকানে প্রাথমিক আগমন'
      });
    }

    // লোকাল ক্যাটাগরি তালিকায় না থাকলে স্বয়ংক্রিয়ভাবে লোকাল ক্যাটাগরিতেও যুক্ত করা
    if (productData.category) {
      const exists = categories.some(
        c => c.CategoryName === productData.category &&
             (c.SubCategoryName || '') === (productData.subCategory || '')
      );
      if (!exists) {
        const newCat = {
          CategoryID: `CAT-${Date.now().toString().slice(-4)}`,
          CategoryName: productData.category,
          SubCategoryName: productData.subCategory || '',
          Status: 'Active',
        };
        const updatedCats = [...categories, newCat];
        setCategories(updatedCats);
        saveLocalCategories(updatedCats);
      }
    }

    if (settings.apiUrl) {
      try {
        const response = await postAddProduct(settings.apiUrl, productData);
        if (response && response.success) {
          if (response.data) {
            const synced = updatedList.map(p =>
              p.ProductID === newProd.ProductID
                ? { 
                    ...p, 
                    ProductID: response.data.productId || p.ProductID,
                    ImageUrl: response.data.imageUrl || p.ImageUrl
                  }
                : p
            );
            setProducts(synced);
            saveLocalProducts(synced);
          }
          if (response.imageUploadError) {
            showToast(response.message || `পণ্য ডাটাবেসে সেভ হয়েছে, কিন্তু ছবি ড্রাইভে সেভ হয়নি (${response.imageUploadError})`, 'warning');
          } else {
            showToast(response.message || 'নতুন পণ্য ডাটাবেসে (Google Sheets) সফলভাবে যুক্ত হয়েছে!', 'success');
          }
        } else {
          showToast(`ডাটাবেস সংরক্ষণ ব্যর্থ: ${response?.message || 'অজানা ত্রুটি'}`, 'warning');
        }
      } catch (e) {
        console.error('Failed to add product to database:', e);
        showToast(`ডাটাবেসে পাঠাতে ব্যর্থ: ${e.message || 'নেটওয়ার্ক বা পারমিশন এরর'} (অফলাইনে সংরক্ষিত)`, 'error');
      }
    } else {
      showToast('সতর্কবার্তা: API URL কনফিগার করা নেই! পণ্য শুধুমাত্র অফলাইনে সংরক্ষিত হয়েছে। Settings-এ গিয়ে Web App URL দিন।', 'warning');
    }
  };

  // ৮.১ নতুন ক্যাটাগরি তৈরির হ্যান্ডলার
  const handleAddCategory = async (catData) => {
    const catName = catData.categoryName || catData.CategoryName;
    const subCatName = catData.subCategoryName || catData.SubCategoryName || '';

    const newCat = {
      CategoryID: `CAT-${Date.now().toString().slice(-4)}`,
      CategoryName: catName,
      SubCategoryName: subCatName,
      Status: 'Active',
    };
    const updatedCats = [...categories, newCat];
    setCategories(updatedCats);
    saveLocalCategories(updatedCats);

    if (settings.apiUrl) {
      try {
        const response = await postAddCategory(settings.apiUrl, catData);
        if (response && response.success) {
          showToast('নতুন ক্যাটাগরি ডাটাবেসে সফলভাবে যুক্ত হয়েছে!', 'success');
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'ক্যাটাগরি শিটে যুক্ত হয়নি'}`, 'warning');
        }
      } catch (e) {
        showToast('ক্যাটাগরি লোকাল স্টোরেজে সংরক্ষিত হয়েছে (অফলাইন)।', 'info');
      }
    } else {
      showToast('ক্যাটাগরি লোকাল স্টোরেজে সংরক্ষিত হয়েছে।', 'success');
    }
  };

  // ৮.২ নতুন পরিমাপক একক (Unit) তৈরির হ্যান্ডলার
  const handleAddUnit = async (unitData) => {
    const unitName = unitData.unitName || unitData.UnitName;
    const shortName = unitData.shortName || unitData.ShortName || unitName;

    const newUnit = {
      UnitID: `UNT-${Date.now().toString().slice(-4)}`,
      UnitName: unitName,
      ShortName: shortName,
      Status: 'Active',
    };
    const updatedUnits = [...units, newUnit];
    setUnits(updatedUnits);
    saveLocalUnits(updatedUnits);

    if (settings.apiUrl) {
      try {
        const response = await postAddUnit(settings.apiUrl, unitData);
        if (response && response.success) {
          showToast('নতুন পরিমাপক একক ডাটাবেসে সফলভাবে যুক্ত হয়েছে!', 'success');
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'একক শিটে যুক্ত হয়নি'}`, 'warning');
        }
      } catch (e) {
        showToast('একক লোকাল স্টোরেজে সংরক্ষিত হয়েছে (অফলাইন)।', 'info');
      }
    } else {
      showToast('একক লোকাল স্টোরেজে সংরক্ষিত হয়েছে।', 'success');
    }
  };

  // ৮.২.১ ভ্যারিয়েন্ট অপশন (রং, সাইজ ইত্যাদি) ডাটাবেসে যোগ
  const handleAddVariantOption = async (optionData) => {
    const type = optionData.type || optionData.Type || 'Color';
    const name = String(optionData.name || optionData.Name || '').trim();
    if (!name) return null;

    const newId = `VAR-${type.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
    const newOption = {
      VariantID: newId,
      Type: type,
      Name: name,
      Value: optionData.value || '',
      Status: 'Active',
      CreatedAt: new Date().toISOString()
    };

    let wasAdded = false;
    setVariantAttributes(prev => {
      const exists = prev.some(v => 
        String(v.Type || 'Color').toLowerCase() === type.toLowerCase() && 
        String(v.Name || '').trim().toLowerCase() === name.toLowerCase()
      );
      if (exists) return prev;
      wasAdded = true;
      const updated = [...prev, newOption];
      saveLocalVariants(updated);
      return updated;
    });

    if (settings.apiUrl) {
      try {
        const response = await postAddVariantOption(settings.apiUrl, { type, name, value: optionData.value || '' });
        if (response && response.success) {
          showToast(`'${name}' ভ্যারিয়েন্ট ডাটাবেসে সংরক্ষিত হয়েছে!`, 'success');
        } else {
          showToast(`ভ্যারিয়েন্ট লোকাল স্টোরেজে সংরক্ষিত হয়েছে (${response?.message || 'অফলাইন'})`, 'info');
        }
      } catch (err) {
        showToast('ভ্যারিয়েন্ট লোকাল স্টোরেজে সংরক্ষিত হয়েছে (অফলাইন)।', 'info');
      }
    } else {
      showToast(`'${name}' ভ্যারিয়েন্ট লোকাল ডাটাবেসে যুক্ত হয়েছে!`, 'success');
    }

    return newOption;
  };

  // ৮.৩ পণ্য সম্পাদনা মডাল ওপেন
  const handleOpenEditProduct = (product) => {
    setSelectedProductForEdit(product);
    setIsEditProductModalOpen(true);
  };

  // ৮.৪ বিদ্যমান পণ্য সম্পাদনা সংরক্ষণ (Edit/Update Product)
  const handleUpdateProduct = async (productData) => {
    const pId = productData.productId || productData.ProductID;
    const updatedList = products.map((p) => {
      if (p.ProductID === pId) {
        const effectiveUnit = getProductDisplayUnit({
          Unit: productData.unit || productData.Unit || p.Unit,
          Category: productData.category || p.Category,
        });
        const isThan = /than|থান/i.test(effectiveUnit);
        const yardsPerThan = isThan ? Number(productData.yardsPerThan !== undefined ? productData.yardsPerThan : (p.YardsPerThan || 25)) : 0;
        const thanCount = isThan ? Number(productData.thanCount !== undefined ? productData.thanCount : (p.ThanCount || (Number(productData.godownStock !== undefined ? productData.godownStock : p.GodownStock || 0) + Number(productData.stockQuantity !== undefined ? productData.stockQuantity : p.StockQuantity || 0)))) : 0;
        const totalYards = isThan
          ? (thanCount * yardsPerThan)
          : (/গজ|yard/i.test(effectiveUnit) ? (Number(productData.stockQuantity || 0) + (productData.godownStock !== undefined ? Number(productData.godownStock) : Number(p.GodownStock || 0))) : 0);

        return {
          ...p,
          Barcode: productData.barcode || '',
          ProductName: productData.productName,
          Category: productData.category || 'General',
          SubCategory: productData.subCategory || '',
          ImageUrl: productData.imageUrl || (productData.imageBase64 ? productData.imageBase64 : p.ImageUrl || ''),
          ImageCaption: productData.imageCaption !== undefined ? productData.imageCaption : (p.ImageCaption || ''),
          CostPrice: Number(productData.costPrice) || 0,
          WholesalePrice: productData.wholesalePrice !== undefined ? Number(productData.wholesalePrice) : (productData.WholesalePrice !== undefined ? Number(productData.WholesalePrice) : Number(p.WholesalePrice || 0)),
          wholesalePrice: productData.wholesalePrice !== undefined ? Number(productData.wholesalePrice) : (productData.WholesalePrice !== undefined ? Number(productData.WholesalePrice) : Number(p.WholesalePrice || 0)),
          MinSellingPrice: productData.minSellingPrice !== undefined && productData.minSellingPrice !== '' ? Number(productData.minSellingPrice) : (Number(productData.costPrice) || 0),
          SellingPrice: Number(productData.sellingPrice) || 0,
          StockQuantity: Number(productData.stockQuantity) || 0,
          CurrentStock: Number(productData.stockQuantity) || 0,
          ShopStock: Number(productData.stockQuantity) || 0,
          GodownStock: productData.godownStock !== undefined ? Number(productData.godownStock) : Number(p.GodownStock || 0),
          godownStock: productData.godownStock !== undefined ? Number(productData.godownStock) : Number(p.GodownStock || 0),
          TotalStock: (Number(productData.stockQuantity) || 0) + (productData.godownStock !== undefined ? Number(productData.godownStock) : Number(p.GodownStock || 0)),
          YardsPerThan: yardsPerThan,
          yardsPerThan: yardsPerThan,
          ThanCount: thanCount,
          thanCount: thanCount,
          TotalThan: isThan ? thanCount : 0,
          totalThan: isThan ? thanCount : 0,
          TotalYards: totalYards,
          totalYards: totalYards,
          MinStockAlert: Number(productData.minStockAlert) || 5,
          Unit: effectiveUnit,
          unit: effectiveUnit,
          ShortDescription: productData.shortDescription || '',
          Description: productData.description || '',
          Features: Array.isArray(productData.features) ? productData.features : [],
          HasVariants: Boolean(productData.hasVariants !== undefined ? productData.hasVariants : p.HasVariants),
          Variants: Array.isArray(productData.variants) ? productData.variants : (p.Variants || []),
          VariantsJSON: productData.variantsJSON || (Array.isArray(productData.variants) ? JSON.stringify(productData.variants) : (p.VariantsJSON || '')),
          BatchNumber: productData.batchNumber !== undefined ? productData.batchNumber : (p.BatchNumber || ''),
          ExpiryDate: productData.expiryDate !== undefined ? productData.expiryDate : (p.ExpiryDate || ''),
          MfgDate: productData.mfgDate !== undefined ? productData.mfgDate : (p.MfgDate || ''),
          IsBundle: Boolean(productData.isBundle !== undefined ? productData.isBundle : p.IsBundle),
          BundleItems: Array.isArray(productData.bundleItems) ? productData.bundleItems : (p.BundleItems || []),
          BundleItemsJSON: productData.bundleItemsJSON || (Array.isArray(productData.bundleItems) ? JSON.stringify(productData.bundleItems) : (p.BundleItemsJSON || '')),
          UpdatedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    setProducts(updatedList);
    saveLocalProducts(updatedList);

    // কার্টে যদি পণ্যটি থাকে তবে তার তথ্য আপডেট করা
    const updatedCart = cart.map((item) => {
      if (item.productId === pId) {
        return {
          ...item,
          productName: productData.productName,
          sellingPrice: Number(productData.sellingPrice) || 0,
          costPrice: Number(productData.costPrice) || 0,
          minSellingPrice: productData.minSellingPrice !== undefined && productData.minSellingPrice !== '' ? Number(productData.minSellingPrice) : (Number(productData.costPrice) || 0),
          unit: productData.unit || 'Pcs',
          stockQuantity: Number(productData.stockQuantity) || 0,
        };
      }
      return item;
    });
    setCart(updatedCart);
    saveLocalCart(updatedCart);

    // ডিটেইলস মডাল ওপেন থাকলে সেটির সিলেক্টেড অবজেক্টও রিফ্রেশ করা
    if (selectedProductForDetails && selectedProductForDetails.ProductID === pId) {
      const refreshedObj = updatedList.find(p => p.ProductID === pId);
      if (refreshedObj) {
        setSelectedProductForDetails(refreshedObj);
      }
    }

    showToast(`'${productData.productName}' পণ্যের তথ্য আপডেট হয়েছে!`, 'success');

    if (settings.apiUrl) {
      try {
        const response = await postUpdateProduct(settings.apiUrl, productData);
        if (response && response.success) {
          if (response.data && response.data.imageUrl) {
            const synced = updatedList.map(p =>
              p.ProductID === pId
                ? { ...p, ImageUrl: response.data.imageUrl }
                : p
            );
            setProducts(synced);
            saveLocalProducts(synced);
          }
          if (response.imageUploadError) {
            showToast(response.message || `পণ্য আপডেট হয়েছে, কিন্তু ছবি ড্রাইভে সেভ হয়নি (${response.imageUploadError})`, 'warning');
          } else {
            showToast(response.message || 'গুগল শিট ও ড্রাইভে পণ্য সফলভাবে আপডেট হয়েছে!', 'success');
          }
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'শিট সিঙ্ক ব্যর্থ'}`, 'warning');
        }
      } catch (err) {
        showToast('পণ্য লোকালভাবে আপডেট হয়েছে (অফলাইন)।', 'info');
      }
    }
  };

  // ৮.৫ পণ্য মুছে ফেলা ও ডাটাবেসের সাথে অটো-সিঙ্ক (Delete/Remove Product & Auto-sync)
  const handleDeleteProduct = async (productId) => {
    const cleanId = String(productId || '').trim();
    if (!cleanId) return false;

    const targetProduct = products.find(
      (p) => String(p.ProductID || '').trim() === cleanId || (p.Barcode && String(p.Barcode).trim() === cleanId)
    );
    const prodName = targetProduct?.ProductName || cleanId;
    const resolvedId = targetProduct?.ProductID || cleanId;
    const resolvedBarcode = targetProduct?.Barcode || '';

    // ১. ফ্রন্টএন্ড প্রোডাক্ট তালিকা ও লোকালস্টোরেজ থেকে অপসারণ
    const filteredProducts = products.filter(
      (p) => String(p.ProductID || '').trim() !== resolvedId && (resolvedBarcode ? String(p.Barcode || '').trim() !== resolvedBarcode : true)
    );
    setProducts(filteredProducts);
    saveLocalProducts(filteredProducts);

    // ২. কার্ট থেকে অপসারণ
    const filteredCart = cart.filter((item) => String(item.productId || '').trim() !== resolvedId);
    setCart(filteredCart);
    saveLocalCart(filteredCart);

    // ৩. ডিটেইলস ও এডিট মডাল বন্ধ করা
    if (selectedProductForDetails && String(selectedProductForDetails.ProductID || '').trim() === resolvedId) {
      setSelectedProductForDetails(null);
      setIsProductDetailsOpen(false);
    }
    if (selectedProductForEdit && String(selectedProductForEdit.ProductID || '').trim() === resolvedId) {
      setSelectedProductForEdit(null);
      setIsEditProductModalOpen(false);
    }

    showToast(`'${prodName}' ফ্রন্টএন্ড থেকে মুছে ফেলা হয়েছে...`, 'info');

    // ৪. গুগল শিট ডাটাবেস থেকে রিমুভ ও অটো-সিঙ্ক
    if (settings.apiUrl && settings.apiUrl.trim()) {
      try {
        const response = await postDeleteProduct(settings.apiUrl, resolvedId, resolvedBarcode);
        if (response && response.success) {
          showToast(`'${prodName}' গুগল শিট ডাটাবেস থেকে সফলভাবে মুছে ফেলা হয়েছে!`, 'success');
          // ডাটাবেস ও ফ্রন্টএন্ড ১০০% মেলানোর জন্য স্বয়ংক্রিয় ব্যাকগ্রাউন্ড সিঙ্ক
          setTimeout(() => {
            handleSync(false);
          }, 300);
          return true;
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'গুগল শিট থেকে ডিলিট ব্যর্থ'}`, 'warning');
          return false;
        }
      } catch (err) {
        showToast('অফলাইন মোড: পণ্য লোকাল স্টোরেজ থেকে মুছে ফেলা হয়েছে। নেটওয়ার্ক পেলে সিঙ্ক হবে।', 'warning');
        return true;
      }
    } else {
      showToast('অফলাইন মোড: পণ্য লোকাল স্টোরেজ থেকে সফলভাবে মুছে ফেলা হয়েছে।', 'success');
      return true;
    }
  };

  // ৮.৬ ভ্যারিয়েন্ট লেভেল রিস্টক ও ডিলিট হ্যান্ডলার (Variant-wise Restock & Remove with Auto Sum & DB Sync)
  const handleUpdateProductVariants = async (productId, updatedVariants, changeMeta = null) => {
    const cleanId = String(productId || '').trim();
    const targetProduct = products.find((p) => String(p.ProductID || '').trim() === cleanId);
    if (!targetProduct) return false;

    const safeVariants = Array.isArray(updatedVariants) ? updatedVariants : [];

    // ১. ভ্যারিয়েন্টগুলোর যোগফল বের করা
    const totalGodown = safeVariants.reduce(
      (sum, v) => sum + (Number(v.GodownStock !== undefined ? v.GodownStock : (v.godownStock !== undefined ? v.godownStock : 0)) || 0), 0
    );
    const totalShop = safeVariants.reduce(
      (sum, v) => sum + (Number(v.StockQuantity !== undefined ? v.StockQuantity : (v.stockQuantity !== undefined ? v.stockQuantity : (v.ShopStock !== undefined ? v.ShopStock : 0))) || 0), 0
    );
    const totalAll = totalGodown + totalShop;
    const pUnit = getProductDisplayUnit(targetProduct);
    const isThan = /than|থান/i.test(pUnit);
    const yardsPerThan = isThan ? (Number(targetProduct.YardsPerThan || targetProduct.yardsPerThan || 0) || 25) : 0;

    const updatedProd = {
      ...targetProduct,
      Unit: pUnit,
      unit: pUnit,
      HasVariants: safeVariants.length > 0,
      Variants: safeVariants,
      VariantsJSON: JSON.stringify(safeVariants),
      GodownStock: totalGodown,
      godownStock: totalGodown,
      StockQuantity: totalShop,
      CurrentStock: totalShop,
      ShopStock: totalShop,
      TotalStock: totalAll,
      YardsPerThan: isThan ? yardsPerThan : 0,
      yardsPerThan: isThan ? yardsPerThan : 0,
      TotalThan: isThan ? totalAll : 0,
      totalThan: isThan ? totalAll : 0,
      ThanCount: isThan ? totalAll : 0,
      thanCount: isThan ? totalAll : 0,
      TotalGoj: isThan ? (totalAll * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalAll : 0),
      TotalYards: isThan ? (totalAll * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalAll : 0),
      totalYards: isThan ? (totalAll * yardsPerThan) : (/গজ|yard/i.test(pUnit) ? totalAll : 0),
      UpdatedAt: new Date().toISOString()
    };

    const nextProducts = products.map((p) => String(p.ProductID || '').trim() === cleanId ? updatedProd : p);
    setProducts(nextProducts);
    saveLocalProducts(nextProducts);

    // ডিটেইলস মডাল ওপেন থাকলে রিফ্রেশ
    if (selectedProductForDetails && String(selectedProductForDetails.ProductID || '').trim() === cleanId) {
      setSelectedProductForDetails(updatedProd);
    }

    // মুভমেন্ট হিস্ট্রি লগ
    if (changeMeta) {
      try {
        recordStockMovementLocally({
          location: changeMeta.location || 'Godown',
          type: changeMeta.type || 'ADJUSTMENT',
          reasonBangla: changeMeta.reason || `ভ্যারিয়েন্ট আপডেট (${changeMeta.variantName || 'সকল'})`,
          productId: targetProduct.ProductID,
          productName: targetProduct.ProductName,
          barcode: targetProduct.Barcode,
          unit: targetProduct.Unit || 'Pcs',
          quantity: Number(changeMeta.qty || 0),
          previousStock: Number(changeMeta.prevStock || 0),
          remainingStock: Number(changeMeta.newStock || 0),
          operatorName: activeUser?.FullName || 'Admin',
          notes: changeMeta.notes || 'ভ্যারিয়েন্ট স্টক সমন্বয়',
          variantId: changeMeta.variantId || '',
          variantName: changeMeta.variantName || '',
          color: changeMeta.color || '',
          size: changeMeta.size || '',
          category: targetProduct.Category || ''
        });
      } catch (e) {
        console.warn('Stock movement logging error:', e);
      }
    }

    showToast(`'${targetProduct.ProductName}' পণ্যের ভ্যারিয়েন্ট স্টক সফলভাবে সংরক্ষিত হয়েছে!`, 'success');

    // গুগল শিট ডাটাবেসে সেভ ও অটো সিঙ্ক
    if (settings.apiUrl && settings.apiUrl.trim()) {
      try {
        const payload = {
          productId: targetProduct.ProductID,
          productName: targetProduct.ProductName,
          barcode: targetProduct.Barcode,
          category: targetProduct.Category,
          costPrice: targetProduct.CostPrice,
          sellingPrice: targetProduct.SellingPrice,
          godownStock: totalGodown,
          stockQuantity: totalShop,
          totalStock: totalAll,
          unit: targetProduct.Unit || (isThan ? 'থান' : 'Pcs'),
          Unit: targetProduct.Unit || (isThan ? 'থান' : 'Pcs'),
          yardsPerThan: yardsPerThan,
          YardsPerThan: yardsPerThan,
          thanCount: isThan ? totalAll : targetProduct.ThanCount,
          totalYards: isThan ? (totalAll * yardsPerThan) : targetProduct.TotalYards,
          hasVariants: safeVariants.length > 0,
          variants: safeVariants,
          variantsJSON: JSON.stringify(safeVariants)
        };
        const response = await postUpdateProduct(settings.apiUrl, payload);
        if (response && response.success) {
          showToast('গুগল শিট ডাটাবেসে ভ্যারিয়েন্ট স্টক সিঙ্ক সম্পন্ন হয়েছে!', 'success');
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'শিট সিঙ্ক ব্যর্থ'}`, 'warning');
        }
      } catch (err) {
        showToast('অফলাইন মোড: লোকাল স্টোরেজে সেভ হয়েছে।', 'info');
      }
    }
    return true;
  };

  // ৯. সেটিংস আপডেট হ্যান্ডলার - সংরক্ষণ করেই অবিলম্বে গুগল শিটের সাথে ডাটা সিঙ্ক
  const handleSaveSettings = async (newSettings) => {
    setSettings(newSettings);
    saveLocalSettings(newSettings);
    showToast('সেটিংস সংরক্ষণ করা হচ্ছে...', 'info');

    if (newSettings.apiUrl && newSettings.apiUrl.trim()) {
      try {
        const response = await postUpdateSettings(newSettings.apiUrl, newSettings);
        if (response && response.success) {
          showToast('গুগল শিটে সেটিংস সফলভাবে আপডেট হয়েছে!', 'success');
        } else {
          showToast(`সতর্কবার্তা: ${response?.message || 'শিট আপডেট ব্যর্থ'}`, 'warning');
        }
      } catch (e) {
        showToast('নেটওয়ার্ক সমস্যা: সেটিংস লোকাল স্টোরেজে সংরক্ষিত হয়েছে।', 'warning');
      }

      // নতুন API URL দিয়ে সরাসরি গুগল শিট Products ডাটাবেস থেকে রিয়েল পণ্য সিঙ্ক করা
      await handleSync(true, newSettings.apiUrl);
    } else {
      showToast('সেটিংস লোকাল স্টোরেজে সংরক্ষিত হয়েছে।', 'success');
    }
  };

  // ১০. API কানেকশন টেস্ট
  const handleTestConnection = async (apiUrl) => {
    const data = await fetchInitialData(apiUrl);
    if (data.products && Array.isArray(data.products)) {
      const cleanList = data.products
        .filter(p => !isDemoProduct(p))
        .map(normalizeProduct)
        .filter(Boolean);
      setProducts(cleanList);
      saveLocalProducts(cleanList);
    }
    if (data.units && Array.isArray(data.units)) {
      setUnits(data.units);
      saveLocalUnits(data.units);
    }
    if (data.variants && Array.isArray(data.variants)) {
      setVariantAttributes(data.variants);
      saveLocalVariants(data.variants);
    }
    setSyncStatus('online');
    return true;
  };

  const isLoggedIn = Boolean(activeUser && activeUser.Role && activeUser.UserID !== 'USER-GUEST');
  const isStaff = isStaffUser(activeUser);
  const isTrueAdmin = isAdminUser(activeUser);
  const isAdmin = isStaff; // সাইডবার ও স্টাফ ওয়ার্কস্পেস লেআউটের জন্য

  return (
    <div className="min-h-dvh bg-[#FAFAFA] flex flex-col font-sans text-[#111111] overflow-x-hidden">
      
      {/* টপ নেভিগেশন বার (সরাসরি স্টোর লোগো, নাম, সিঙ্ক, হিস্ট্রি, সেটিংস ও প্রোফাইল আইকন) */}
      <Navbar
        settings={settings}
        activeUser={activeUser}
        syncStatus={syncStatus}
        onSync={() => handleSync(true)}
        onOpenSettingsModal={() => handleSecureNavigate('settings')}
        onOpenHistoryModal={() => handleSecureOpenModal('orders', () => setIsHistoryModalOpen(true), 'বিক্রয়ের ইতিহাস দেখতে')}
        onOpenUsersModal={() => executeAdminAction(() => setIsUsersModalOpen(true), 'ইউজার ও স্টাফ একাউন্ট ম্যানেজ করতে')}
        onOpenSelfService={() => setIsStaffSelfServiceModalOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenCustomerOrdersModal={() => setIsCustomerOrdersOpen(true)}
        onSwitchToCustomerMode={handleSwitchToCustomerMode}
        onLogout={handleLogout}
        onNavigate={handleSecureNavigate}
        onToggleSidebar={handleToggleSidebar}
        isSidebarCollapsed={isSidebarCollapsed}
        lowStockCount={lowStockCount}
        cartCount={Array.isArray(cart) ? cart.length : 0}
        heldCartsCount={heldCarts.length}
        onOpenHeldCartsModal={() => setIsHeldCartsModalOpen(true)}
        onOpenTailoringModal={() => {
          setTailoringPreloadData(null);
          setCurrentView('tailoring');
        }}
        tailoringOrdersCount={runningTailoringOrdersCount}
        onOpenShortcutsModal={() => setIsShortcutsModalOpen(true)}
        isSoundActive={isSoundActive}
        onToggleSound={handleToggleSound}
        currentView={currentView}
        onOpenCartDrawer={() => setIsCartDrawerOpen(true)}
        products={products}
        salesHistory={salesHistory}
        onAddToCart={handleAddToCart}
        onOpenInvoiceLookup={handleOpenInvoiceLookup}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
      />

      {/* মূল বডি লেআউট: স্থায়ী সাইডবার প্যানেল (শুধুমাত্র এডমিনের জন্য) এবং মূল অ্যাপ্লিকেশন কন্টেন্ট */}
      <div className="flex-1 flex w-full relative">
        
        {/* সাইডবার মেনু প্যানেল (শুধুমাত্র এডমিন লগইন থাকলে দৃশ্যমান) */}
        {isAdmin && (
          <Sidebar
            isCollapsed={isSidebarCollapsed}
            onToggleCollapse={handleToggleSidebar}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            settings={settings}
            activeUser={activeUser}
            isPinAuthorized={isPinAuthorizedSession}
            currentView={currentView}
            onNavigate={handleSecureNavigate}
            cartCount={Array.isArray(cart) ? cart.length : 0}
            cartTotal={Array.isArray(cart) ? cart.reduce((a, b) => a + (Number(b.sellingPrice) || 0) * (Number(b.quantity) || 0), 0) : 0}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onOpenCartDrawer={() => setIsCartDrawerOpen(true)}
            lowStockCount={lowStockCount}
            godownLowStockCount={godownLowStockCount}
            pendingOrdersCount={pendingOrdersCount}
            onOpenStockModal={() => {
              setQuickRestockProductId('');
              setIsStockModalOpen(true);
            }}
            onOpenProductModal={() => setIsProductModalOpen(true)}
            onOpenAnalyticsModal={() => executeAdminAction(() => setIsAnalyticsModalOpen(true), 'লাভ-ক্ষতি ও P&L অ্যানালিটিক্স রিপোর্ট দেখতে')}
            onOpenBackupModal={() => executeAdminAction(() => setIsBackupModalOpen(true), '১-ক্লিক সম্পূর্ণ ডাটা ব্যাকআপ ও এক্সেল ডাউনলোড করতে')}
            onOpenLowStockModal={() => setIsLowStockModalOpen(true)}
            onOpenGodownLowStockModal={() => setCurrentView('godown_low_stock')}
            onOpenExpiryAlertModal={() => setIsExpiryAlertModalOpen(true)}
            expiringProductsCount={expiringProductsSummary.totalAlerts}
            onOpenCustomersModal={() => setIsCustomersModalOpen(true)}
            onOpenWholesaleModal={() => setIsWholesaleModalOpen(true)}
            onOpenCustomerLedgerModal={() => setIsCustomerLedgerModalOpen(true)}
            onOpenRFMCampaignModal={() => setIsRFMCampaignModalOpen(true)}
            customers={customers}
            suppliersCount={suppliers.length}
            pendingPOCount={purchaseOrders.filter(po => po.Status === 'Ordered').length}
            onOpenSuppliersModal={() => setIsSuppliersModalOpen(true)}
            onOpenPurchaseOrdersModal={() => setIsPurchaseOrdersModalOpen(true)}
            onOpenBarcodeModal={() => setIsBarcodeModalOpen(true)}
            onOpenExpensesModal={() => setIsExpensesModalOpen(true)}
            onOpenBankModal={() => setIsBankModalOpen(true)}
            totalBankBalance={totalBankBalance}
            bankAccountsCount={bankAccounts.length}
            onOpenCashRegisterModal={() => setIsCashRegisterModalOpen(true)}
            onOpenAuditLogsModal={() => setIsAuditLogsModalOpen(true)}
            onOpenSalesReturnModal={() => setIsSalesReturnModalOpen(true)}
            onOpenStockTransferModal={() => handleOpenStockTransferModalWithConfig('overview', 'new', 'ALL')}
            onOpenShopStockModal={() => handleOpenStockTransferModalWithConfig('shop_stock', 'new', 'IN_SHOP')}
            onOpenShopOutflowModal={() => handleOpenStockTransferModalWithConfig('shop_outflow', 'new', 'ALL')}
            onOpenShopChallansModal={() => handleOpenStockTransferModalWithConfig('transfers', 'list', 'ALL')}
            onOpenGodownStockModal={() => handleOpenStockTransferModalWithConfig('godown_stock', 'new', 'IN_GODOWN')}
            onOpenGodownOutflowModal={() => handleOpenStockTransferModalWithConfig('godown_outflow', 'new', 'ALL')}
            onOpenGodownTransferModal={() => handleOpenStockTransferModalWithConfig('transfers', 'new', 'ALL')}
            onOpenTailoringModal={() => {
              setTailoringPreloadData(null);
              setCurrentView('tailoring');
            }}
            tailoringOrdersCount={runningTailoringOrdersCount}
            onOpenFabricWastageModal={() => setCurrentView('fabric_wastage')}
            fabricWastageCount={fabricWastageList.length}
            returnsCount={salesReturns.length}
            transfersInTransitCount={stockTransfers.filter(t => t.Status === 'In Transit').length}
            isRegisterOpen={Boolean(activeRegister && activeRegister.Status === 'Open')}
            expensesCount={expenses.length}
            abandonedCartsCount={pendingAbandonedCartsCount}
            heldCartsCount={heldCarts.length}
            onOpenAbandonedCartModal={() => setIsAbandonedCartModalOpen(true)}
            onOpenHeldCartsModal={() => setIsHeldCartsModalOpen(true)}
            onOpenUsersModal={() => executeAdminAction(() => setIsUsersModalOpen(true), 'ইউজার ও স্টাফ একাউন্ট ম্যানেজ করতে')}
            onOpenSettingsModal={() => handleSecureNavigate('settings')}
            onOpenCouponModal={() => setIsCouponModalOpen(true)}
            onOpenInvoiceLookupModal={handleOpenInvoiceLookup}
            onOpenCustomerOrdersModal={() => setIsCustomerOrdersOpen(true)}
            onSwitchToCustomerMode={handleSwitchToCustomerMode}
            onOpenCalculator={() => setIsCalculatorOpen(true)}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onLogout={handleLogout}
            syncStatus={syncStatus}
          />
        )}

        {/* প্রধান লেআউট ভিউ: ক্যাটালগ | কার্ট পেজ | চেকআউট পেজ | অর্ডার পেজ */}
        <main className={`flex-1 min-w-0 p-3 sm:p-4 lg:p-6 flex flex-col ${!isAdmin ? 'max-w-7xl mx-auto w-full' : ''}`}>

          {/* অফলাইন সিঙ্ক কিউ ও ত্রুটি স্ট্যাটাস ব্যানার (UX-4) */}
          {syncStatus === 'error' ? (
            <div className="mb-3.5">
              <ErrorState
                compact
                title="ক্লাউড সিঙ্ক ব্যর্থ হয়েছে"
                message="গুগল শিট API-এর সাথে যোগাযোগ করা যায়নি। আপনার লোকাল ডাটা নিরাপদ রয়েছে।"
                onRetry={() => handleSync(true)}
              />
            </div>
          ) : (offlinePendingCount > 0 || (syncStatus === 'offline' && isAdmin)) && (
            <div className="mb-3.5 bg-amber-50 border border-amber-200/80 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#B45309] font-medium">
                <CloudOff className="w-4 h-4 shrink-0" />
                <span>
                  {offlinePendingCount > 0
                    ? `অফলাইন কিউতে ${offlinePendingCount}টি পেন্ডিং ডাটা ক্লাউডে সিঙ্কের অপেক্ষায় রয়েছে।`
                    : 'অফলাইন মোড: গুগল শিট সিঙ্ক আপাতত বিচ্ছিন্ন রয়েছে।'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleSync(true)}
                className="min-h-[44px] sm:min-h-[36px] px-3 py-1 rounded-md bg-white border border-amber-300 hover:bg-amber-100/70 text-[#111111] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>এখনই সিঙ্ক করুন</span>
              </button>
            </div>
          )}

          {/* স্টোরফ্রন্ট প্রমোশনাল অফার ব্যানার */}
          {settings?.StorefrontBannerText && settings?.StorefrontEnabled !== false && (
            <div className="mb-3.5 bg-white border border-neutral-200/80 text-[#111111] text-xs font-medium py-2 px-4 rounded-md text-center">
              <span className="tracking-normal">{settings.StorefrontBannerText}</span>
            </div>
          )}

          {currentView === 'overview' && (
            <OverviewDashboard
              products={products}
              salesHistory={salesHistory}
              orders={orders}
              expenses={expenses}
              settings={settings}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              isPinAuthorized={isPinAuthorizedSession}
              onRequestAdminUnlock={() => executeAdminAction(() => {}, 'গোপন তথ্য ও লাভ দেখতে')}
              isLoading={syncStatus === 'syncing'}
              onNavigate={handleSecureNavigate}
              onQuickRestock={handleQuickRestock}
              onReprintInvoice={handleOpenReprintInvoice}
            />
          )}

          {currentView === 'pos' && (
            <div className="flex-1 flex flex-col lg:flex-row gap-3 min-h-[calc(100dvh-5.5rem)] lg:h-[calc(100dvh-5.5rem)] pb-16 lg:pb-0">
              {/* বামপাশ: আধুনিক পণ্য ক্যাটালগ হাব */}
              <div className="flex-1 min-w-0 bg-white rounded-lg border border-neutral-200/80 overflow-hidden flex flex-col">
                <ProductCatalog
                  products={products}
                  currencySymbol={settings.CurrencySymbol || '৳'}
                  onAddToCart={handleAddToCart}
                  onUpdateCartQuantity={handleUpdateQuantity}
                  onRemoveFromCart={handleRemoveItem}
                  onOpenCartDrawer={() => setIsCartDrawerOpen(true)}
                  cartItems={cart}
                  onOpenProductDetails={handleOpenProductDetails}
                  onOpenInvoiceLookup={handleOpenInvoiceLookup}
                  onDeleteProduct={handleDeleteProduct}
                  onEditProduct={handleOpenEditProduct}
                  activeUser={activeUser}
                  apiUrl={settings.apiUrl}
                  onOpenSettings={() => handleSecureNavigate('settings')}
                  onSync={() => handleSync(true)}
                  coupons={coupons}
                  onOpenVariantSelector={(prod) => setVariantSelectModalProduct(prod)}
                  heldCartsCount={heldCarts.length}
                  onOpenHeldCartsModal={() => setIsHeldCartsModalOpen(true)}
                  isLoading={syncStatus === 'syncing'}
                />
              </div>

              {/* ডানপাশ: স্থায়ী লাইভ কাউন্টার ও কার্ট টার্মিনাল (ডেস্কটপ / পিওএস কাউন্টারে দৃশ্যমান) */}
              <div className="hidden lg:flex w-80 xl:w-96 shrink-0 bg-white rounded-lg border border-neutral-200/80 overflow-hidden flex-col">
                <PosCartPanel
                  cartItems={cart}
                  currencySymbol={settings.CurrencySymbol || '৳'}
                  taxRatePercent={settings.TaxRatePercent || 0}
                  onUpdateQuantity={handleUpdateQuantity}
                  onUpdateItemPrice={handleUpdateItemPrice}
                  onRemoveItem={handleRemoveItem}
                  onClearCart={handleClearCart}
                  discountAmount={discountAmount}
                  setDiscountAmount={setDiscountAmount}
                  coupons={coupons}
                  activeUser={activeUser}
                  heldCarts={heldCarts}
                  onHoldCart={handleHoldCurrentCart}
                  onResumeHeldCart={handleResumeHeldCart}
                  onOpenHeldCartsModal={() => setIsHeldCartsModalOpen(true)}
                  onSendToTailoring={handleSendToTailoringFromCart}
                  onNavigateToCheckout={() => setCurrentView('checkout')}
                  onQuickCashCheckout={() => setCurrentView('checkout')}
                  onDirectCompleteSale={handleCompleteSale}
                  isProcessingSale={isProcessingSale}
                  onOpenQuickExpenseModal={() => handleSecureOpenModal('quick_expense', () => setIsPosQuickExpenseModalOpen(true), 'কুইক খরচ এন্ট্রি করতে')}
                  posPriceMode={posPriceMode}
                  onSwitchPriceMode={handleSwitchPriceMode}
                  isStaff={isStaff}
                />
              </div>
            </div>
          )}

          <Suspense
            fallback={
              <div className="space-y-4">
                <div className="h-10 bg-white border border-neutral-200/80 rounded-lg animate-pulse" />
                <div className="h-64 bg-white border border-neutral-200/80 rounded-lg animate-pulse" />
              </div>
            }
          >
          {currentView === 'inventory' && (
            <InventoryView
              products={products}
              categories={categories}
              units={units}
              suppliers={suppliers}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              isPinAuthorized={isPinAuthorizedSession}
              onRequestAdminUnlock={() => executeAdminAction(() => {}, 'কেনা দাম ও ইনভেন্টরি ম্যানেজ করতে')}
              isLoading={syncStatus === 'syncing'}
              onSubmitProduct={handleSubmitProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onAddCategory={handleAddCategory}
              onAddUnit={handleAddUnit}
              onQuickRestock={handleQuickRestock}
              onNavigate={handleSecureNavigate}
            />
          )}

          {currentView === 'settings' && (isTrueAdmin || isPinAuthorizedSession) && (
            <SettingsView
              settings={settings}
              onSaveSettings={handleSaveSettings}
              onTestConnection={handleTestConnection}
              themeMode={themeMode}
              onChangeTheme={setThemeMode}
            />
          )}

          {currentView === 'cart' && (
            <CartPage
              cartItems={cart}
              currencySymbol={settings.CurrencySymbol || '৳'}
              taxRatePercent={settings.TaxRatePercent || 0}
              onUpdateQuantity={handleUpdateQuantity}
              onUpdateItemPrice={handleUpdateItemPrice}
              onRemoveItem={handleRemoveItem}
              onClearCart={handleClearCart}
              onNavigateToCatalog={() => setCurrentView('pos')}
              onNavigateToCheckout={() => setCurrentView('checkout')}
              discountAmount={discountAmount}
              setDiscountAmount={setDiscountAmount}
              coupons={coupons}
              activeUser={activeUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              heldCarts={heldCarts}
              onHoldCart={handleHoldCurrentCart}
              onResumeHeldCart={handleResumeHeldCart}
              onOpenHeldCartsModal={() => setIsHeldCartsModalOpen(true)}
              onSendToTailoring={handleSendToTailoringFromCart}
              posPriceMode={posPriceMode}
              onSwitchPriceMode={handleSwitchPriceMode}
              isStaff={Boolean(activeUser && activeUser.Role !== 'Customer')}
            />
          )}

          {currentView === 'checkout' && (
            <CheckoutPage
              cartItems={cart}
              currencySymbol={settings.CurrencySymbol || '৳'}
              taxRatePercent={settings.TaxRatePercent || 0}
              discountAmount={discountAmount}
              customers={customers}
              salesReturns={salesReturns}
              settings={settings}
              onNavigateToCart={() => setCurrentView('cart')}
              onNavigateToCatalog={() => setCurrentView('pos')}
              onCompleteSale={handleCompleteSale}
              onSaveAbandonedCart={handleSaveAbandonedCart}
              isProcessing={isProcessingSale}
              activeUser={activeUser}
              onOpenAuthModal={() => setIsAuthModalOpen(true)}
              posPriceMode={posPriceMode}
              onSwitchPriceMode={handleSwitchPriceMode}
            />
          )}

          {currentView === 'orders' && (
            <OrdersPage
              orders={orders}
              setOrders={setOrders}
              products={products}
              customers={customers}
              settings={settings}
              activeUser={activeUser}
              onSaveOrder={handleSaveOrder}
              onUpdateStatus={handleUpdateOrderStatus}
              onBulkUpdateStatus={handleBulkUpdateStatus}
              onSteadfastBulkDispatch={handleSteadfastBulkDispatch}
              onSteadfastCheckStatus={handleSteadfastCheckStatus}
              onSendSmsNotification={handleSendSmsNotification}
              onResolveRma={handleResolveRma}
              onDeleteOrder={canDeleteOrders(activeUser, isPinAuthorizedSession) ? handleDeleteOrder : undefined}
              showToast={showToast}
              currencySymbol={settings.CurrencySymbol || '৳'}
              isLoading={syncStatus === 'syncing'}
            />
          )}

          {/* পূর্ণাঙ্গ ইন-প্লেস পেজ ভিউসমূহ (SPA Page Views - No Discarding Popups) */}
          {currentView === 'analytics' && canAccessView(activeUser, 'analytics', isPinAuthorizedSession) && (
            <AnalyticsDashboard
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              salesHistory={salesHistory}
              orders={orders}
              products={products}
              categories={categories}
              customers={customers}
              customerLedger={customerLedger}
              expenses={expenses}
              fabricWastage={fabricWastageList}
              users={users}
              salesReturns={salesReturns}
              stockTransfers={stockTransfers}
              bankAccounts={bankAccounts}
              activeRegister={activeRegister}
              activeUser={activeUser}
              apiUrl={settings.ApiUrl || ''}
              showToast={showToast}
              currencySymbol={settings.CurrencySymbol || '৳'}
              storeSettings={settings}
              onRefreshSales={handleRefreshSales}
              isLoading={syncStatus === 'syncing'}
            />
          )}

          {currentView === 'customers' && (
            <CustomersModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              customers={customers}
              currencySymbol={settings.CurrencySymbol || '৳'}
              settings={settings}
              onAddCustomer={handleAddCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onRefreshCustomers={handleRefreshCustomers}
              onOpenCustomerLedgerModal={(cust) => {
                setLedgerInitialSearch(cust?.Phone || cust?.CustomerName || '');
                setCurrentView('customer_ledger');
              }}
              showToast={showToast}
            />
          )}

          {currentView === 'customer_ledger' && (
            <CustomerLedgerModal
              embedded={true}
              isOpen={true}
              onClose={() => {
                setLedgerInitialSearch('');
                setCurrentView('pos');
              }}
              customers={customers}
              customerLedger={customerLedger}
              products={products}
              orders={orders}
              salesHistory={salesHistory}
              bankAccounts={bankAccounts}
              settings={settings}
              activeUser={activeUser}
              onRecordPayment={handleRecordCustomerPayment}
              onAddCustomerDue={handleAddCustomerDue}
              onUpdateCreditLimit={handleUpdateCustomerCreditLimit}
              onSendSms={handleSendSmsNotification}
              initialSearchQuery={ledgerInitialSearch}
              currencySymbol={settings.CurrencySymbol || '৳'}
              showToast={showToast}
            />
          )}

          {currentView === 'sales_returns' && (
            <SalesReturnModal
              embedded={true}
              isOpen={true}
              onClose={() => {
                setSalesReturnPreloadInvoice(null);
                setCurrentView('pos');
              }}
              salesHistory={salesHistory}
              customers={customers}
              products={products}
              salesReturns={salesReturns}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              storeSettings={settings}
              initialInvoice={salesReturnPreloadInvoice}
              onSaveSalesReturn={handleSaveSalesReturn}
              onRedeemStoreCredit={handleRedeemStoreCredit}
            />
          )}

          {(currentView === 'stock_transfers' ||
            currentView === 'shop_stock' ||
            currentView === 'shop_outflow' ||
            currentView === 'shop_challans' ||
            currentView === 'godown_stock' ||
            currentView === 'godown_outflow' ||
            currentView === 'godown_transfer') && (
            <StockTransferModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              products={products}
              stockTransfers={stockTransfers}
              stockMovements={stockMovements}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              storeSettings={settings}
              onSaveStockTransfer={handleSaveStockTransfer}
              onUpdateStockTransferStatus={handleUpdateStockTransferStatus}
              onDeleteStockTransfer={handleDeleteStockTransfer}
              onAdjustLocationStock={handleAdjustLocationStock}
              onDeleteProduct={handleDeleteProduct}
              onUpdateProductVariants={handleUpdateProductVariants}
              onDirectGodownToShopTransfer={handleDirectGodownToShopTransfer}
              onEditProduct={handleOpenEditProduct}
              variantAttributes={variantAttributes}
              onAddVariantOption={handleAddVariantOption}
              onOpenFabricWastageModal={handleOpenFabricWastage}
              initialTab={
                currentView === 'shop_stock'
                  ? 'shop_stock'
                  : currentView === 'shop_outflow'
                  ? 'shop_outflow'
                  : currentView === 'shop_challans'
                  ? 'transfers'
                  : currentView === 'godown_stock'
                  ? 'godown_stock'
                  : currentView === 'godown_outflow'
                  ? 'godown_outflow'
                  : currentView === 'godown_transfer'
                  ? 'transfers'
                  : 'overview'
              }
              initialTransferSubTab={
                currentView === 'shop_challans' ? 'list' : currentView === 'godown_transfer' ? 'new' : 'new'
              }
              initialFilter={
                currentView === 'shop_stock' ? 'IN_SHOP' : currentView === 'godown_stock' ? 'IN_GODOWN' : 'ALL'
              }
            />
          )}

          {currentView === 'rfm_campaigns' && (
            <RFMCampaignModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              customers={customers}
              salesHistory={salesHistory}
              orders={orders}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              storeSettings={settings}
              onSendBulkSmsCampaign={handleSendBulkSmsCampaign}
            />
          )}

          {currentView === 'purchase_orders' && (
            <PurchaseOrdersModal
              embedded={true}
              isOpen={true}
              onClose={() => {
                setPrefilledPOProduct(null);
                setCurrentView('pos');
              }}
              purchaseOrders={purchaseOrders}
              suppliers={suppliers}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              storeName={settings.StoreName || 'Enterprise POS'}
              storeSettings={settings}
              onCreatePO={handleCreatePurchaseOrder}
              onUpdatePOStatus={handleUpdatePOStatus}
              onOpenSuppliersModal={() => setCurrentView('suppliers')}
              initialPrefill={prefilledPOProduct}
            />
          )}

          {currentView === 'wholesale' && (
            <WholesaleHubModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              customers={customers}
              customerLedger={customerLedger}
              products={products}
              orders={orders}
              salesHistory={salesHistory}
              bankAccounts={bankAccounts}
              settings={settings}
              activeUser={activeUser}
              isPinAuthorized={isPinAuthorizedSession}
              currencySymbol={settings.CurrencySymbol || '৳'}
              storeName={settings.StoreName || 'Enterprise POS'}
              onSaveCustomer={handleAddCustomer}
              onAddCustomerDue={handleAddCustomerDue}
              onUpdateCreditLimit={handleUpdateCustomerCreditLimit}
              onRecordPayment={handleRecordCustomerPayment}
              onCompleteSale={handleCompleteSale}
              onUpdateProduct={handleUpdateProduct}
              onOpenCustomerLedgerModal={(cust) => {
                setLedgerInitialSearch(cust?.Phone || cust?.CustomerName || '');
                setIsCustomerLedgerModalOpen(true);
              }}
              onOpenStockTransferModal={() => handleOpenStockTransferModalWithConfig('transfers', 'new', 'ALL')}
              onOpenInvoice={handleOpenReprintInvoice}
              showToast={showToast}
            />
          )}

          {currentView === 'suppliers' && (
            <SuppliersModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              suppliers={suppliers}
              supplierLedger={supplierLedger}
              purchaseOrders={purchaseOrders}
              bankAccounts={bankAccounts}
              currencySymbol={settings.CurrencySymbol || '৳'}
              storeName={settings.StoreName || 'Enterprise POS'}
              onSaveSupplier={handleSaveSupplier}
              onDeleteSupplier={handleDeleteSupplier}
              onRecordPayment={handleRecordSupplierPayment}
              onOpenCreatePO={() => setCurrentView('purchase_orders')}
              showToast={showToast}
            />
          )}

          {currentView === 'expenses' && (
            <ExpensesModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              expenses={expenses}
              dailySales={dailySales}
              salesHistory={salesHistory}
              activeRegister={activeRegister}
              bankAccounts={bankAccounts}
              users={users}
              attendance={staffAttendance}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              onSaveExpense={handleSaveExpense}
              onDeleteExpense={handleDeleteExpense}
              onSaveDailySale={handleSaveDailySale}
              onDeleteDailySale={handleDeleteDailySale}
              initialPrefill={expensePrefill}
              onClearPrefill={() => setExpensePrefill(null)}
              apiUrl={settings.apiUrl}
              storeName={settings.StoreName || 'Enterprise POS'}
              storeAddress={settings.Address || settings.StoreAddress || ''}
              storePhone={settings.Phone || settings.StorePhone || ''}
            />
          )}

          {currentView === 'cash_register' && (
            <CashRegisterModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              activeRegister={activeRegister}
              cashRegisters={cashRegisters}
              salesHistory={salesHistory}
              dailySales={dailySales}
              customerLedger={customerLedger}
              supplierLedger={supplierLedger}
              expenses={expenses}
              tailoringOrders={tailoringOrders}
              bankTransactions={bankTransactions}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              storeSettings={settings}
              onOpenRegister={handleOpenCashRegister}
              onCloseRegister={handleCloseCashRegister}
            />
          )}

          {currentView === 'bank_accounts' && (
            <BankManagementModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              bankAccounts={bankAccounts}
              bankTransactions={bankTransactions}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              activeRegister={activeRegister}
              storeSettings={settings}
              onSaveBankTransaction={handleSaveBankTransaction}
              onAddBankAccount={handleAddBankAccount}
              onUpdateBankAccount={handleUpdateBankAccount}
              onDeleteBankAccount={handleDeleteBankAccount}
              onDeleteBankTransaction={handleDeleteBankTransaction}
            />
          )}

          {currentView === 'coupons' && (
            <CouponModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              coupons={coupons}
              products={products}
              salesHistory={salesHistory}
              currencySymbol={settings.CurrencySymbol || '৳'}
              onSaveCoupon={handleSaveCoupon}
              onDeleteCoupon={handleDeleteCoupon}
              onRefreshCoupons={handleRefreshCoupons}
            />
          )}

          {currentView === 'abandoned_carts' && (
            <AbandonedCartModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              abandonedCarts={abandonedCarts}
              onUpdateStatus={handleUpdateAbandonedCartStatus}
              onDeleteCart={handleDeleteAbandonedCart}
              onConvertToOrder={handleConvertToOrderFromAbandoned}
              onSendSms={handleSendAbandonedCartSms}
              currencySymbol={settings.CurrencySymbol || '৳'}
              settings={settings}
              showToast={showToast}
            />
          )}

          {currentView === 'audit_logs' && (
            <AuditLogsModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              auditLogs={auditLogs}
            />
          )}

          {currentView === 'users' && (isTrueAdmin || isPinAuthorizedSession) && (
            <UsersModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              users={users}
              customers={customers}
              orders={orders}
              attendance={staffAttendance}
              onAttendanceChange={setStaffAttendance}
              activeUser={activeUser}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
              onRefreshUsers={handleRefreshUsers}
              onOpenPaySalary={(staffUser, amountDue = 0) => {
                if (!staffUser) return;
                setExpensePrefill({
                  category: 'Salary',
                  staffId: staffUser.UserID || staffUser.id || '',
                  payee: `${staffUser.FullName || ''} (${staffUser.Role || 'Staff'})`,
                  amount: amountDue > 0 ? String(Math.round(amountDue)) : '',
                  isKhuraki: false,
                  description: `${staffUser.FullName || ''} — মাসিক বেতন/বকেয়া পরিশোধ`
                });
                setCurrentView('expenses');
              }}
              isLoading={syncStatus === 'syncing'}
              salesHistory={salesHistory}
              expenses={expenses}
              auditLogs={auditLogs}
              settings={settings}
              currencySymbol={settings.CurrencySymbol || '৳'}
            />
          )}

          {currentView === 'low_stock' && (
            <LowStockModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              onQuickRestock={handleQuickRestock}
              onAddToCart={handleAddToCart}
            />
          )}

          {currentView === 'godown_low_stock' && (
            <GodownStockAlertView
              onClose={() => setCurrentView('pos')}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              settings={settings}
              onQuickRestock={handleQuickRestock}
              onRequestPO={handleRequestPOFromAlert}
            />
          )}

          {currentView === 'expiry_alerts' && (
            <ExpiryAlertModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              onAddToCart={handleAddToCart}
              onEditProduct={(prod) => {
                handleOpenEditProduct(prod);
              }}
              onWriteOffDamage={handleWriteOffDamageFromExpiry}
              onReturnToSupplier={handleReturnToSupplierFromExpiry}
              settings={settings}
            />
          )}

          {currentView === 'barcode_print' && (
            <BarcodePrintModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              storeName={settings.StoreName || 'Enterprise POS'}
            />
          )}

          {currentView === 'invoice_lookup' && (
            <InvoiceLookupModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              salesHistory={salesHistory}
              currencySymbol={settings.CurrencySymbol || '৳'}
              settings={settings}
              apiUrl={settings.apiUrl}
              initialInvoiceNo={selectedLookupInvoiceNo}
              onOpenPrintInvoice={(sale) => {
                handleOpenReprintInvoice(sale);
              }}
            />
          )}

          {currentView === 'add_product' && (
            <AddProductModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              currencySymbol={settings.CurrencySymbol || '৳'}
              onSubmitProduct={handleSubmitProduct}
              categories={categories}
              onAddCategory={handleAddCategory}
              units={units}
              onAddUnit={handleAddUnit}
              suppliers={suppliers}
              onSaveSupplier={handleSaveSupplier}
              variantAttributes={variantAttributes}
              onAddVariantOption={handleAddVariantOption}
              products={products}
              settings={settings}
            />
          )}

          {currentView === 'stock_restock' && (
            <AddStockModal
              embedded={true}
              isOpen={true}
              onClose={() => {
                setQuickRestockProductId('');
                setCurrentView('pos');
              }}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              onSubmitStock={handleSubmitStock}
              initialProductId={quickRestockProductId}
              settings={settings}
              suppliers={suppliers}
              onSaveSupplier={handleSaveSupplier}
              variantAttributes={variantAttributes}
              onAddVariantOption={handleAddVariantOption}
              purchaseOrders={purchaseOrders}
            />
          )}

          {currentView === 'tailoring' && (
            <TailoringModal
              embedded={true}
              isOpen={true}
              onClose={() => {
                setTailoringPreloadData(null);
                setCurrentView('pos');
              }}
              tailoringOrders={tailoringOrders}
              tailorMasters={tailorMasters}
              products={products}
              customers={customers}
              bankAccounts={bankAccounts}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              storeSettings={settings}
              initialPreload={tailoringPreloadData}
              onSaveOrder={handleSaveTailoringOrder}
              onUpdateOrderStatus={handleUpdateTailoringOrderStatus}
              onCollectDue={handleCollectTailoringDue}
              onDeleteOrder={handleDeleteTailoringOrder}
              onAddTailorMaster={handleAddTailorMaster}
            />
          )}

          {currentView === 'fabric_wastage' && (
            <FabricWastageModal
              embedded={true}
              isOpen={true}
              onClose={() => {
                setFabricWastagePreloadData(null);
                setCurrentView('pos');
              }}
              fabricWastageList={fabricWastageList}
              products={products}
              currencySymbol={settings.CurrencySymbol || '৳'}
              activeUser={activeUser}
              storeSettings={settings}
              initialProduct={fabricWastagePreloadData}
              onRecordWastage={handleRecordFabricWastage}
              onDeleteWastageRecord={handleDeleteFabricWastage}
            />
          )}

          {currentView === 'backup' && (
            <BackupRestoreModal
              embedded={true}
              isOpen={true}
              onClose={() => setCurrentView('pos')}
              products={products}
              salesHistory={salesHistory}
              customers={customers}
              tailoringOrders={tailoringOrders}
              storeSettings={settings}
              onRestoreComplete={() => {
                setProducts(getLocalProducts());
                setCategories(getLocalCategories());
                setUnits(getLocalUnits());
                setSalesHistory(getLocalSalesHistory());
                setOrders(getLocalOrders());
                setCustomers(getLocalCustomers());
                setCustomerLedger(getLocalCustomerLedger());
                setExpenses(getLocalExpenses());
                setTailoringOrders(getLocalTailoringOrders());
                setFabricWastageList(getLocalFabricWastage());
                setSuppliers(getLocalSuppliers());
                setPurchaseOrders(getLocalPurchaseOrders());
                showToast('ডাটাবেস সফলভাবে রিস্টোর হয়েছে!', 'success');
              }}
            />
          )}
          </Suspense>
        </main>
      </div>

      {/* মোবাইল স্টিকি বটম কার্ট সামারি বার (৩৭৫px / ট্যাবলেটে দৃশ্যমান) */}
      {Array.isArray(cart) && cart.length > 0 && currentView === 'pos' && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-neutral-200/80 px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#525252] font-mono tabular-nums">
              {cart.reduce((a, b) => a + (Number(b.quantity) || 0), 0)} items in cart
            </div>
            <div className="text-sm font-semibold font-mono tabular-nums text-[#111111]">
              {settings.CurrencySymbol || '৳'}
              {Math.round(cart.reduce((a, b) => a + (Number(b.sellingPrice) || 0) * (Number(b.quantity) || 0), 0)).toLocaleString('en-IN')}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCartDrawerOpen(true)}
            className="min-h-[44px] px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>View Cart & Pay</span>
          </button>
        </div>
      )}

      {/* কোড-স্প্লিটেড এন্টারপ্রাইজ মডালসমূহ (শুধুমাত্র খোলা অবস্থায় মাউন্ট হয়) */}
      <Suspense fallback={null}>
        {isProductDetailsOpen && (
          <ProductDetailsModal
            isOpen={isProductDetailsOpen}
            onClose={() => {
              setIsProductDetailsOpen(false);
              setSelectedProductForDetails(null);
            }}
            product={activeProductForDetails || selectedProductForDetails}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onAddToCart={handleAddToCart}
            onQuickRestock={handleQuickRestock}
            onEditProduct={handleOpenEditProduct}
            onDeleteProduct={handleDeleteProduct}
            activeUser={activeUser}
            isPinAuthorized={isPinAuthorizedSession}
            settings={settings}
            cartQuantity={
              (activeProductForDetails || selectedProductForDetails)
                ? (cart.find((c) => c.productId === (activeProductForDetails || selectedProductForDetails).ProductID)?.quantity || 0)
                : 0
            }
          />
        )}

        {isEditProductModalOpen && (
          <ProductDrawer
            isOpen={isEditProductModalOpen}
            onClose={() => {
              setIsEditProductModalOpen(false);
              setSelectedProductForEdit(null);
            }}
            product={selectedProductForEdit}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onSubmitUpdate={handleUpdateProduct}
            categories={categories}
            onAddCategory={handleAddCategory}
            units={units}
            onAddUnit={handleAddUnit}
            suppliers={suppliers}
            products={products}
          />
        )}

        {isAnalyticsModalOpen && currentView !== 'analytics' && canAccessView(activeUser, 'analytics', isPinAuthorizedSession) && (
          <AnalyticsDashboard
            isOpen={isAnalyticsModalOpen}
            onClose={() => setIsAnalyticsModalOpen(false)}
            salesHistory={salesHistory}
            orders={orders}
            products={products}
            categories={categories}
            customers={customers}
            customerLedger={customerLedger}
            expenses={expenses}
            fabricWastage={fabricWastageList}
            users={users}
            salesReturns={salesReturns}
            stockTransfers={stockTransfers}
            bankAccounts={bankAccounts}
            activeRegister={activeRegister}
            activeUser={activeUser}
            apiUrl={settings.ApiUrl || ''}
            showToast={showToast}
            currencySymbol={settings.CurrencySymbol || '৳'}
            storeSettings={settings}
            onRefreshSales={handleRefreshSales}
            isLoading={syncStatus === 'syncing'}
          />
        )}

        {isLowStockModalOpen && currentView !== 'low_stock' && (
          <LowStockModal
            isOpen={isLowStockModalOpen}
            onClose={() => setIsLowStockModalOpen(false)}
            products={products}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onQuickRestock={handleQuickRestock}
            onAddToCart={handleAddToCart}
            onRequestStockTransfer={handleRequestStockTransferFromAlert}
            onRequestPO={handleRequestPOFromAlert}
          />
        )}

        {isInvoiceModalOpen && (
          <InvoiceModal
            isOpen={isInvoiceModalOpen}
            onClose={() => setIsInvoiceModalOpen(false)}
            saleData={activeInvoiceData}
            settings={settings}
            customers={customers}
            autoPrint={autoTriggerPrint}
          />
        )}

        {isStockModalOpen && currentView !== 'stock_restock' && (
          <AddStockModal
            isOpen={isStockModalOpen}
            onClose={() => {
              setIsStockModalOpen(false);
              setQuickRestockProductId('');
            }}
            products={products}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            onSubmitStock={handleSubmitStock}
            initialProductId={quickRestockProductId}
            settings={settings}
            suppliers={suppliers}
            onSaveSupplier={handleSaveSupplier}
            variantAttributes={variantAttributes}
            onAddVariantOption={handleAddVariantOption}
            purchaseOrders={purchaseOrders}
          />
        )}

        {isProductModalOpen && (
          <ProductDrawer
            isOpen={isProductModalOpen}
            onClose={() => setIsProductModalOpen(false)}
            product={null}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onSubmitProduct={handleSubmitProduct}
            categories={categories}
            onAddCategory={handleAddCategory}
            units={units}
            onAddUnit={handleAddUnit}
            suppliers={suppliers}
            products={products}
          />
        )}

        {isSettingsModalOpen && (isTrueAdmin || isPinAuthorizedSession) && (
          <SettingsModal
            isOpen={isSettingsModalOpen}
            onClose={() => setIsSettingsModalOpen(false)}
            settings={settings}
            onSaveSettings={handleSaveSettings}
            onTestConnection={handleTestConnection}
            themeMode={themeMode}
            onChangeTheme={setThemeMode}
          />
        )}

        {isHistoryModalOpen && (
          <SalesHistoryModal
            isOpen={isHistoryModalOpen}
            onClose={() => setIsHistoryModalOpen(false)}
            salesHistory={salesHistory}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onReprintInvoice={handleOpenReprintInvoice}
            onViewInvoiceDetails={(sale) => {
              setIsHistoryModalOpen(false);
              handleOpenInvoiceLookup(sale.invoiceNo);
            }}
            onInitiateReturn={handleInitiateReturnFromHistory}
          />
        )}

        {isInvoiceLookupOpen && currentView !== 'invoice_lookup' && (
          <InvoiceLookupModal
            isOpen={isInvoiceLookupOpen}
            onClose={() => {
              setIsInvoiceLookupOpen(false);
              setSelectedLookupInvoiceNo('');
            }}
            salesHistory={salesHistory}
            currencySymbol={settings.CurrencySymbol || '৳'}
            settings={settings}
            apiUrl={settings.apiUrl}
            initialInvoiceNo={selectedLookupInvoiceNo}
            onOpenPrintInvoice={(sale) => {
              setIsInvoiceLookupOpen(false);
              handleOpenReprintInvoice(sale);
            }}
          />
        )}

        {isCustomersModalOpen && currentView !== 'customers' && (
          <CustomersModal
            isOpen={isCustomersModalOpen}
            onClose={() => setIsCustomersModalOpen(false)}
            customers={customers}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onAddCustomer={handleAddCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            onRefreshCustomers={handleRefreshCustomers}
            onOpenCustomerLedgerModal={(cust) => {
              setLedgerInitialSearch(cust?.Phone || cust?.CustomerName || '');
              setIsCustomersModalOpen(false);
              setIsCustomerLedgerModalOpen(true);
            }}
          />
        )}

        {isCustomerLedgerModalOpen && currentView !== 'customer_ledger' && (
          <CustomerLedgerModal
            isOpen={isCustomerLedgerModalOpen}
            onClose={() => {
              setLedgerInitialSearch('');
              setIsCustomerLedgerModalOpen(false);
            }}
            customers={customers}
            customerLedger={customerLedger}
            products={products}
            orders={orders}
            salesHistory={salesHistory}
            bankAccounts={bankAccounts}
            settings={settings}
            activeUser={activeUser}
            onRecordPayment={handleRecordCustomerPayment}
            onAddCustomerDue={handleAddCustomerDue}
            onUpdateCreditLimit={handleUpdateCustomerCreditLimit}
            onSendSms={handleSendSmsNotification}
            initialSearchQuery={ledgerInitialSearch}
            currencySymbol={settings.CurrencySymbol || '৳'}
            showToast={showToast}
          />
        )}

        {isCouponModalOpen && currentView !== 'coupons' && (
          <CouponModal
            isOpen={isCouponModalOpen}
            onClose={() => setIsCouponModalOpen(false)}
            coupons={coupons}
            products={products}
            salesHistory={salesHistory}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onSaveCoupon={handleSaveCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onRefreshCoupons={handleRefreshCoupons}
          />
        )}

        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            onClose={() => setIsAuthModalOpen(false)}
            activeUser={activeUser}
            isPinAuthorized={isPinAuthorizedSession}
            settings={settings}
            isInitialSetup={users.length === 0 && syncStatus !== 'syncing'}
            onSetupInitialAdmin={handleSetupInitialAdmin}
            onLoginSuccess={handleLoginSuccess}
            onRegisterSuccess={handleRegisterSuccess}
            onLogout={handleLogout}
          />
        )}

        {isUsersModalOpen && currentView !== 'users' && (isTrueAdmin || isPinAuthorizedSession) && (
          <UsersModal
            isOpen={isUsersModalOpen}
            onClose={() => setIsUsersModalOpen(false)}
            users={users}
            activeUser={activeUser}
            onAddUser={handleAddUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
            onRefreshUsers={handleRefreshUsers}
            isLoading={syncStatus === 'syncing'}
            salesHistory={salesHistory}
            expenses={expenses}
            auditLogs={auditLogs}
            settings={settings}
            currencySymbol={settings.CurrencySymbol || '৳'}
          />
        )}

        {isCustomerOrdersOpen && (
          <CustomerOrdersModal
            isOpen={isCustomerOrdersOpen}
            onClose={() => setIsCustomerOrdersOpen(false)}
            activeUser={activeUser}
            isPinAuthorized={isPinAuthorizedSession}
            settings={settings}
            salesHistory={salesHistory}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onViewInvoice={(sale) => {
              setIsCustomerOrdersOpen(false);
              setActiveInvoiceData(sale);
              setIsInvoiceModalOpen(true);
            }}
            onNavigateToCatalog={() => {
              setCurrentView('pos');
            }}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
          />
        )}

        {isCustomerTrackingModalOpen && (
          <CustomerOrderTrackingModal
            isOpen={isCustomerTrackingModalOpen}
            onClose={() => {
              setIsCustomerTrackingModalOpen(false);
              setDirectTrackingOrderId('');
            }}
            orders={orders}
            initialOrderId={directTrackingOrderId}
            settings={settings}
            onSubmitRma={(orderId, rmaData) => {
              handleResolveRma(orderId, 'Submitted', rmaData);
            }}
            currencySymbol={settings.CurrencySymbol || '৳'}
          />
        )}

        {isAbandonedCartModalOpen && currentView !== 'abandoned_carts' && (
          <AbandonedCartModal
            isOpen={isAbandonedCartModalOpen}
            onClose={() => setIsAbandonedCartModalOpen(false)}
            abandonedCarts={abandonedCarts}
            onUpdateStatus={handleUpdateAbandonedCartStatus}
            onDeleteCart={handleDeleteAbandonedCart}
            onConvertToOrder={handleConvertToOrderFromAbandoned}
            onSendSms={handleSendAbandonedCartSms}
            currencySymbol={settings.CurrencySymbol || '৳'}
            settings={settings}
            showToast={showToast}
          />
        )}

        {isWholesaleModalOpen && currentView !== 'wholesale' && (
          <WholesaleHubModal
            isOpen={isWholesaleModalOpen}
            onClose={() => setIsWholesaleModalOpen(false)}
            customers={customers}
            customerLedger={customerLedger}
            products={products}
            orders={orders}
            salesHistory={salesHistory}
            bankAccounts={bankAccounts}
            settings={settings}
            activeUser={activeUser}
            isPinAuthorized={isPinAuthorizedSession}
            currencySymbol={settings.CurrencySymbol || '৳'}
            storeName={settings.StoreName || 'Enterprise POS'}
            onSaveCustomer={handleAddCustomer}
            onAddCustomerDue={handleAddCustomerDue}
            onUpdateCreditLimit={handleUpdateCustomerCreditLimit}
            onRecordPayment={handleRecordCustomerPayment}
            onCompleteSale={handleCompleteSale}
            onUpdateProduct={handleUpdateProduct}
            onOpenCustomerLedgerModal={(cust) => {
              setIsWholesaleModalOpen(false);
              setLedgerInitialSearch(cust?.Phone || cust?.CustomerName || '');
              setIsCustomerLedgerModalOpen(true);
            }}
            onOpenStockTransferModal={() => {
              setIsWholesaleModalOpen(false);
              handleOpenStockTransferModalWithConfig('transfers', 'new', 'ALL');
            }}
            onOpenInvoice={handleOpenReprintInvoice}
            showToast={showToast}
          />
        )}

        {isSuppliersModalOpen && currentView !== 'suppliers' && (
          <SuppliersModal
            isOpen={isSuppliersModalOpen}
            onClose={() => setIsSuppliersModalOpen(false)}
            suppliers={suppliers}
            supplierLedger={supplierLedger}
            purchaseOrders={purchaseOrders}
            bankAccounts={bankAccounts}
            currencySymbol={settings.CurrencySymbol || '৳'}
            storeName={settings.StoreName || 'Enterprise POS'}
            onSaveSupplier={handleSaveSupplier}
            onDeleteSupplier={handleDeleteSupplier}
            onRecordPayment={handleRecordSupplierPayment}
            onOpenCreatePO={() => {
              setIsSuppliersModalOpen(false);
              setIsPurchaseOrdersModalOpen(true);
            }}
          />
        )}

        {isPurchaseOrdersModalOpen && currentView !== 'purchase_orders' && (
          <PurchaseOrdersModal
            isOpen={isPurchaseOrdersModalOpen}
            onClose={() => {
              setIsPurchaseOrdersModalOpen(false);
              setPrefilledPOProduct(null);
            }}
            purchaseOrders={purchaseOrders}
            suppliers={suppliers}
            products={products}
            currencySymbol={settings.CurrencySymbol || '৳'}
            storeName={settings.StoreName || 'Enterprise POS'}
            storeSettings={settings}
            onCreatePO={handleCreatePurchaseOrder}
            onUpdatePOStatus={handleUpdatePOStatus}
            onOpenSuppliersModal={() => {
              setIsPurchaseOrdersModalOpen(false);
              setIsSuppliersModalOpen(true);
            }}
            initialPrefill={prefilledPOProduct}
          />
        )}

        {isBarcodeModalOpen && currentView !== 'barcode_print' && (
          <BarcodePrintModal
            isOpen={isBarcodeModalOpen}
            onClose={() => setIsBarcodeModalOpen(false)}
            products={products}
            currencySymbol={settings.CurrencySymbol || '৳'}
            storeName={settings.StoreName || 'Enterprise POS'}
          />
        )}

        {isExpensesModalOpen && currentView !== 'expenses' && (
          <ExpensesModal
            isOpen={isExpensesModalOpen}
            onClose={() => setIsExpensesModalOpen(false)}
            expenses={expenses}
            dailySales={dailySales}
            salesHistory={salesHistory}
            activeRegister={activeRegister}
            bankAccounts={bankAccounts}
            users={users}
            attendance={getLocalStaffAttendance()}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            onSaveExpense={handleSaveExpense}
            onDeleteExpense={handleDeleteExpense}
            onSaveDailySale={handleSaveDailySale}
            onDeleteDailySale={handleDeleteDailySale}
            initialPrefill={expensePrefill}
            onClearPrefill={() => setExpensePrefill(null)}
            apiUrl={settings.apiUrl}
            storeName={settings.StoreName || 'Enterprise POS'}
            storeAddress={settings.Address || settings.StoreAddress || ''}
            storePhone={settings.Phone || settings.StorePhone || ''}
          />
        )}

        {isCashRegisterModalOpen && currentView !== 'cash_register' && (
          <CashRegisterModal
            isOpen={isCashRegisterModalOpen}
            onClose={() => setIsCashRegisterModalOpen(false)}
            activeRegister={activeRegister}
            cashRegisters={cashRegisters}
            salesHistory={salesHistory}
            dailySales={dailySales}
            customerLedger={customerLedger}
            supplierLedger={supplierLedger}
            expenses={expenses}
            tailoringOrders={tailoringOrders}
            bankTransactions={bankTransactions}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            storeSettings={settings}
            onOpenRegister={handleOpenCashRegister}
            onCloseRegister={handleCloseCashRegister}
          />
        )}

        {isBankModalOpen && currentView !== 'bank_accounts' && (
          <BankManagementModal
            isOpen={isBankModalOpen}
            onClose={() => setIsBankModalOpen(false)}
            bankAccounts={bankAccounts}
            bankTransactions={bankTransactions}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            activeRegister={activeRegister}
            storeSettings={settings}
            onSaveBankTransaction={handleSaveBankTransaction}
            onAddBankAccount={handleAddBankAccount}
            onUpdateBankAccount={handleUpdateBankAccount}
            onDeleteBankAccount={handleDeleteBankAccount}
            onDeleteBankTransaction={handleDeleteBankTransaction}
          />
        )}

        {isAuditLogsModalOpen && currentView !== 'audit_logs' && (
          <AuditLogsModal
            isOpen={isAuditLogsModalOpen}
            onClose={() => setIsAuditLogsModalOpen(false)}
            auditLogs={auditLogs}
          />
        )}

        {isExpiryAlertModalOpen && currentView !== 'expiry_alerts' && (
          <ExpiryAlertModal
            isOpen={isExpiryAlertModalOpen}
            onClose={() => setIsExpiryAlertModalOpen(false)}
            products={products}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onAddToCart={handleAddToCart}
            onEditProduct={(prod) => {
              setIsExpiryAlertModalOpen(false);
              handleOpenEditProduct(prod);
            }}
            onWriteOffDamage={handleWriteOffDamageFromExpiry}
            onReturnToSupplier={handleReturnToSupplierFromExpiry}
            settings={settings}
          />
        )}

        {Boolean(variantSelectModalProduct) && (
          <ProductVariantSelectModal
            isOpen={true}
            onClose={() => setVariantSelectModalProduct(null)}
            product={variantSelectModalProduct}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onAddToCart={handleAddToCart}
            cartItems={cart}
            priceMode={posPriceMode}
          />
        )}

        {Boolean(fabricCutProduct) && (
          <FabricCutModal
            isOpen={Boolean(fabricCutProduct)}
            onClose={() => setFabricCutProduct(null)}
            product={fabricCutProduct}
            currencySymbol={settings.CurrencySymbol || '৳'}
            storeName={settings.StoreName || 'Enterprise POS'}
            cartItems={cart}
            priceMode={posPriceMode}
            onConfirmAddToCart={(prod, totalYards) => {
              handleAddToCart(prod, totalYards, true);
            }}
          />
        )}

        {isSalesReturnModalOpen && currentView !== 'sales_returns' && (
          <SalesReturnModal
            isOpen={isSalesReturnModalOpen}
            onClose={() => {
              setSalesReturnPreloadInvoice(null);
              setIsSalesReturnModalOpen(false);
            }}
            salesHistory={salesHistory}
            customers={customers}
            products={products}
            salesReturns={salesReturns}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            storeSettings={settings}
            initialInvoice={salesReturnPreloadInvoice}
            onSaveSalesReturn={handleSaveSalesReturn}
            onRedeemStoreCredit={handleRedeemStoreCredit}
          />
        )}

        {isStockTransferModalOpen && (
          <StockTransferModal
            isOpen={isStockTransferModalOpen}
            onClose={() => setIsStockTransferModalOpen(false)}
            products={products}
            stockTransfers={stockTransfers}
            stockMovements={stockMovements}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            storeSettings={settings}
            onSaveStockTransfer={handleSaveStockTransfer}
            onUpdateStockTransferStatus={handleUpdateStockTransferStatus}
            onDeleteStockTransfer={handleDeleteStockTransfer}
            onAdjustLocationStock={handleAdjustLocationStock}
            onDeleteProduct={handleDeleteProduct}
            onUpdateProductVariants={handleUpdateProductVariants}
            onDirectGodownToShopTransfer={handleDirectGodownToShopTransfer}
            onEditProduct={handleOpenEditProduct}
            variantAttributes={variantAttributes}
            onAddVariantOption={handleAddVariantOption}
            onOpenFabricWastageModal={handleOpenFabricWastage}
            initialTab={stockTransferModalConfig.tab || 'overview'}
            initialTransferSubTab={stockTransferModalConfig.subTab || 'new'}
            initialFilter={stockTransferModalConfig.filter || 'ALL'}
          />
        )}

        {isRFMCampaignModalOpen && currentView !== 'rfm_campaigns' && (
          <RFMCampaignModal
            isOpen={isRFMCampaignModalOpen}
            onClose={() => setIsRFMCampaignModalOpen(false)}
            customers={customers}
            salesHistory={salesHistory}
            orders={orders}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            storeSettings={settings}
            onSendBulkSmsCampaign={handleSendBulkSmsCampaign}
          />
        )}

        {isHeldCartsModalOpen && (
          <HeldCartsModal
            isOpen={isHeldCartsModalOpen}
            onClose={() => setIsHeldCartsModalOpen(false)}
            heldCarts={heldCarts}
            activeCartItems={cart}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onHoldCurrentCart={handleHoldCurrentCart}
            onResumeHeldCart={handleResumeHeldCart}
            onDeleteHeldCart={handleDeleteHeldCart}
            onMoveToAbandonedCart={handleMoveHeldCartToAbandoned}
          />
        )}

        {isShortcutsModalOpen && (
          <KeyboardShortcutsModal
            isOpen={isShortcutsModalOpen}
            onClose={() => setIsShortcutsModalOpen(false)}
          />
        )}

        {isTailoringModalOpen && currentView !== 'tailoring' && (
          <TailoringModal
            isOpen={isTailoringModalOpen}
            onClose={() => {
              setIsTailoringModalOpen(false);
              setTailoringPreloadData(null);
            }}
            tailoringOrders={tailoringOrders}
            tailorMasters={tailorMasters}
            products={products}
            customers={customers}
            bankAccounts={bankAccounts}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            storeSettings={settings}
            initialPreload={tailoringPreloadData}
            onSaveOrder={handleSaveTailoringOrder}
            onUpdateOrderStatus={handleUpdateTailoringOrderStatus}
            onCollectDue={handleCollectTailoringDue}
            onDeleteOrder={handleDeleteTailoringOrder}
            onAddTailorMaster={handleAddTailorMaster}
          />
        )}

        {isFabricWastageModalOpen && currentView !== 'fabric_wastage' && (
          <FabricWastageModal
            isOpen={isFabricWastageModalOpen}
            onClose={() => {
              setFabricWastagePreloadData(null);
              setIsFabricWastageModalOpen(false);
            }}
            fabricWastageList={fabricWastageList}
            products={products}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
            storeSettings={settings}
            initialProduct={fabricWastagePreloadData}
            onRecordWastage={handleRecordFabricWastage}
            onDeleteWastageRecord={handleDeleteFabricWastage}
          />
        )}

        {isBackupModalOpen && currentView !== 'backup' && (
          <BackupRestoreModal
            isOpen={isBackupModalOpen}
            onClose={() => setIsBackupModalOpen(false)}
            products={products}
            salesHistory={salesHistory}
            customers={customers}
            tailoringOrders={tailoringOrders}
            storeSettings={settings}
            onRestoreComplete={() => {
              setProducts(getLocalProducts());
              setCategories(getLocalCategories());
              setUnits(getLocalUnits());
              setSalesHistory(getLocalSalesHistory());
              setOrders(getLocalOrders());
              setCustomers(getLocalCustomers());
              setCustomerLedger(getLocalCustomerLedger());
              setExpenses(getLocalExpenses());
              setTailoringOrders(getLocalTailoringOrders());
              setFabricWastageList(getLocalFabricWastage());
              setSuppliers(getLocalSuppliers());
              setPurchaseOrders(getLocalPurchaseOrders());
              showToast('ডাটাবেস সফলভাবে রিস্টোর হয়েছে!', 'success');
            }}
          />
        )}

        {isAdminPinModalOpen && (
          <AdminPinModal
            isOpen={isAdminPinModalOpen}
            onClose={() => {
              setIsAdminPinModalOpen(false);
              setPendingAdminAction(null);
            }}
            onSuccess={() => {
              setIsPinAuthorizedSession(true);
              setIsAdminPinModalOpen(false);
              if (typeof pendingAdminAction === 'function') {
                const action = pendingAdminAction;
                setPendingAdminAction(null);
                action();
              }
            }}
            users={users}
            settings={settings}
            actionDescription={adminPinActionDescription}
          />
        )}

        {isCalculatorOpen && (
          <QuickCalculatorModal
            isOpen={isCalculatorOpen}
            onClose={() => setIsCalculatorOpen(false)}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onAddToCart={handleAddToCart}
          />
        )}

        {isPosQuickExpenseModalOpen && canAccessView(activeUser, 'quick_expense', isPinAuthorizedSession) && (
          <PosQuickExpenseModal
            isOpen={isPosQuickExpenseModalOpen}
            onClose={() => setIsPosQuickExpenseModalOpen(false)}
            onSaveExpense={handleSaveExpense}
            currencySymbol={settings.CurrencySymbol || '৳'}
            activeUser={activeUser}
          />
        )}

        {isStaffSelfServiceModalOpen && isStaffUser(activeUser) && (
          <StaffSelfServiceModal
            isOpen={isStaffSelfServiceModalOpen}
            onClose={() => setIsStaffSelfServiceModalOpen(false)}
            activeUser={activeUser}
            attendance={staffAttendance}
            salesHistory={salesHistory}
            currencySymbol={settings.CurrencySymbol || '৳'}
            onClockIn={async (u) => {
              await ensureTodayAutoClockIn(u, 'স্টাফ সেলফ-সার্ভিস ক্লক-ইন');
              showToast('আজকের হাজিরা (Clock-In) সম্পন্ন হয়েছে!', 'success');
            }}
            onClockOut={async (u) => {
              const todayStr = getLocalDateYYYYMMDD();
              const nowIso = new Date().toISOString();
              const updatedAtt = clockOutStaffLocally(u.UserID, 'স্টাফ সেলফ-ক্লক-আউট');
              setStaffAttendance(updatedAtt);
              const payload = { userId: u.UserID, date: todayStr, clockOut: nowIso, notes: 'স্টাফ সেলফ-ক্লক-আউট' };
              if (settings.apiUrl && settings.apiUrl.trim()) {
                try {
                  const res = await postClockOutStaff(settings.apiUrl, payload);
                  if (res && res.success && res.data) {
                    setStaffAttendance(syncAttendanceWithRemote([res.data]));
                  } else if (!res || res.offline) {
                    addToOfflineQueue({ _queueType: 'CLOCK_OUT_STAFF', payload });
                  }
                } catch {
                  addToOfflineQueue({ _queueType: 'CLOCK_OUT_STAFF', payload });
                }
              } else {
                addToOfflineQueue({ _queueType: 'CLOCK_OUT_STAFF', payload });
              }
              showToast('শিফট প্রস্থান (Clock-Out) সম্পন্ন হয়েছে!', 'success');
            }}
            onUpdatePin={async (u, newPin) => {
              await handleUpdateUser({
                UserID: u.UserID,
                FullName: u.FullName,
                Phone: u.Phone,
                Email: u.Email,
                Role: u.Role,
                Address: u.Address,
                Status: u.Status,
                PIN: newPin
              });
            }}
          />
        )}
      </Suspense>

      {/* Offcanvas / Mobile Full-Height Cart Drawer */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
        cartItems={cart}
        currencySymbol={settings.CurrencySymbol || '৳'}
        taxRatePercent={settings.TaxRatePercent || 0}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onNavigateToCheckout={() => {
          setIsCartDrawerOpen(false);
          setCurrentView('checkout');
        }}
        onDirectCompleteSale={handleCompleteSale}
        isProcessingSale={isProcessingSale}
        discountAmount={discountAmount}
        setDiscountAmount={setDiscountAmount}
        coupons={coupons}
        posPriceMode={posPriceMode}
        onSwitchPriceMode={handleSwitchPriceMode}
        isStaff={Boolean(activeUser && activeUser.Role !== 'Customer')}
      />

      {/* =========================================================================
          স্টাফ লগআউট ও শিফট সমাপ্তি কনফার্মেশন ডায়ালগ (Logout & Shift Attendance Modal)
          ========================================================================= */}
      {isLogoutConfirmModalOpen && (
        <div className="fixed inset-0 bg-neutral-900/40 flex items-center justify-center p-4 z-[120]">
          <div className="bg-white rounded-lg border border-neutral-200/80 max-w-md w-full overflow-hidden">
            {/* হেডার */}
            <div className="p-4 border-b border-neutral-200/80 bg-[#FAFAFA] flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-md bg-amber-50 border border-amber-200/80 text-[#B45309] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-tight text-[#111111]">লগআউট ও শিফট হাজিরা</h3>
                  <p className="text-[11px] text-[#525252]">
                    {activeUser?.FullName} ({activeUser?.Role})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsLogoutConfirmModalOpen(false);
                  setPendingLogoutShift(null);
                }}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] flex items-center justify-center rounded-md hover:bg-neutral-100 text-[#525252] hover:text-[#111111] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* বডি */}
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-md text-[#B45309] flex items-start space-x-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-xs">আপনার আজকের শিফট এখনো চালু আছে</p>
                  <p className="text-[11px] text-[#525252] mt-0.5 leading-relaxed">
                    প্রবেশ সময়: <span className="font-mono tabular-nums font-semibold text-[#111111]">{pendingLogoutShift?.ClockIn ? new Date(pendingLogoutShift.ClockIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'আজ'}</span>। দোকান ছেড়ে যাওয়ার আগে প্রস্থান (Clock-Out) করতে চান?
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {/* অপশন ১: পদ্ধতি ১ - শিফট শেষ ও লগআউট */}
                <button
                  type="button"
                  onClick={() => executeLogout(true)}
                  className="w-full p-3.5 rounded-md border border-[#0F172A] bg-[#FAFAFA] hover:bg-neutral-100 text-left flex items-center justify-between transition-colors cursor-pointer group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-md bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-[#111111]">পদ্ধতি ১: শিফট সমাপ্ত ও প্রস্থান (Clock-Out)</p>
                      <p className="text-[11px] text-[#525252] mt-0.5">কাজের সময় সমাপ্ত করে প্রস্থান রেকর্ড ও লগআউট সম্পন্ন করুন</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#525252] group-hover:translate-x-0.5 transition-transform" />
                </button>

                {/* অপশন ২: পদ্ধতি ২ - শুধু সাময়িক লগআউট / স্টাফ সুইচ */}
                <button
                  type="button"
                  onClick={() => executeLogout(false)}
                  className="w-full p-3 rounded-md border border-neutral-200/80 bg-white hover:bg-neutral-50 text-left flex items-center justify-between transition-colors cursor-pointer group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-md bg-neutral-100 text-[#525252] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-[#111111]">পদ্ধতি ২: শিফট চালু রেখে স্টাফ সুইচ / লগআউট</p>
                      <p className="text-[11px] text-[#525252] mt-0.5">ক্লক-আউট ছাড়াই অন্য স্টাফ লগইন করবে (আপনার হাজিরা চালু থাকবে)</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#525252] group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>

            {/* ফুটার */}
            <div className="p-3 bg-[#FAFAFA] border-t border-neutral-200/80 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsLogoutConfirmModalOpen(false);
                  setPendingLogoutShift(null);
                  setIsAuthModalOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                সরাসরি স্টাফ সুইচ করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLogoutConfirmModalOpen(false);
                  setPendingLogoutShift(null);
                }}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md border border-neutral-200/80 bg-white text-xs font-medium text-[#525252] hover:text-[#111111] hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                বাতিল (লগইন থাকুন)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cmd+K / Ctrl+K গ্লোবাল কমান্ড প্যালেট (UX-5) */}
      <CommandPaletteModal
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={handleSecureNavigate}
        onOpenModal={(key) => {
          if (key === 'addProduct') handleSecureOpenModal('add_product', () => setIsProductModalOpen(true), 'নতুন পণ্য যোগ করতে');
          else if (key === 'expenses') handleSecureOpenModal('expenses', () => setIsExpensesModalOpen(true), 'খরচের খাতা দেখতে');
          else if (key === 'wholesale') handleSecureOpenModal('wholesale', () => setIsWholesaleModalOpen(true), 'পাইকারি হাব দেখতে');
          else if (key === 'ledger') handleSecureOpenModal('customer_ledger', () => setIsCustomerLedgerModalOpen(true), 'গ্রাহক লেজার দেখতে');
          else if (key === 'bank') handleSecureOpenModal('bank', () => setIsBankModalOpen(true), 'ব্যাংক ও MFS হিসাব দেখতে');
          else if (key === 'tailoring') {
            handleSecureOpenModal('tailoring', () => {
              setTailoringPreloadData(null);
              setCurrentView('tailoring');
            }, 'টেইলারিং মডিউল খুলতে');
          }
        }}
        onSync={() => handleSync(true)}
        onToggleTheme={toggleTheme}
        isDark={isDark}
        isAdmin={isAdmin}
        activeUser={activeUser}
        isPinAuthorized={isPinAuthorizedSession}
        products={products}
        salesHistory={salesHistory}
        currencySymbol={settings.CurrencySymbol || '৳'}
        onAddToCart={handleAddToCart}
        onSelectInvoice={(invNo) => handleOpenInvoiceLookup(invNo)}
      />

      {/* স্ট্যাকড লাইভ টোস্ট কিউ ও গ্লোবাল Confirm/Prompt ডায়ালগ হোস্ট */}
      <GlobalUxHost
        externalToast={toastMessage}
        onClearExternalToast={() => setToastMessage(null)}
      />

    </div>
  );
}
