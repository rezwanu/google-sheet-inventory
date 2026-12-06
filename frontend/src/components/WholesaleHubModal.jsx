import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Building2,
  Plus,
  Search,
  Phone,
  MapPin,
  FileText,
  Wallet,
  BookOpen,
  Printer,
  MessageCircle,
  Edit3,
  Trash2,
  ArrowRightLeft,
  CheckCircle2,
  AlertTriangle,
  Package,
  Tags,
  Layers,
  Percent,
  Save,
  Receipt,
  CreditCard,
  ShieldAlert,
} from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  ActionMenu,
  FieldError,
  TableSkeletonRows,
  KpiSkeletonStrip,
  StatusBadge,
} from './ui';
import {
  notifyToast,
  askConfirm,
  getFriendlyErrorMessage,
  useUnsavedChangesGuard,
} from '../utils/uxFeedback';
import {
  canViewCostPrice,
  canViewProfit,
  formatMaskedCostPrice,
} from '../utils/permissionUtils';
import {
  formatBdPhoneForWhatsApp,
  generateWhatsAppInvoiceText,
  openWhatsAppInvoice,
} from '../utils/whatsappUtils';
import { formatFabricQuantity } from '../utils/fabricUtils';

const PAYMENT_METHOD_OPTIONS = [
  { value: 'Cash', label: 'নগদ (Cash)' },
  { value: 'bKash', label: 'বিকাশ (bKash)' },
  { value: 'Nagad', label: 'নগদ (Nagad)' },
  { value: 'Bank Transfer', label: 'ব্যাংক ট্রান্সফার' },
  { value: 'Cheque', label: 'চেক / অন্যান্য' },
];

const parseSafeVariants = (rawVariants) => {
  if (Array.isArray(rawVariants)) return rawVariants;
  if (typeof rawVariants === 'string' && rawVariants.trim()) {
    try {
      const parsed = JSON.parse(rawVariants);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const parseSafeItems = (rawItems) => {
  if (Array.isArray(rawItems)) return rawItems;
  if (typeof rawItems === 'string' && rawItems.trim()) {
    try {
      const parsed = JSON.parse(rawItems);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const extractShopAndNotes = (rawNotes = '') => {
  const str = String(rawNotes || '').trim();
  if (!str) return { shopName: '', extraNotes: '' };
  const match = str.match(/^দোকান:\s*([^|]+)(?:\|\s*(.*))?$/);
  if (match) {
    return {
      shopName: String(match[1] || '').trim(),
      extraNotes: String(match[2] || '').trim(),
    };
  }
  return { shopName: '', extraNotes: str };
};

const formatDateShort = (rawDate) => {
  if (!rawDate) return '—';
  const d = new Date(rawDate);
  if (Number.isNaN(d.getTime())) return String(rawDate).slice(0, 10);
  return d.toLocaleDateString('bn-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function WholesaleHubModal({
  embedded = false,
  isOpen = true,
  onClose,
  customers = [],
  customerLedger = [],
  products = [],
  orders = [],
  salesHistory = [],
  bankAccounts = [],
  settings = {},
  activeUser = null,
  isPinAuthorized = false,
  currencySymbol = '৳',
  storeName = 'Enterprise POS',
  onSaveCustomer,
  onAddCustomerDue,
  onUpdateCreditLimit,
  onRecordPayment,
  onCompleteSale,
  onUpdateProduct,
  onOpenCustomerLedgerModal,
  onOpenStockTransferModal,
  onOpenInvoice,
  showToast,
  isLoading = false,
  loadError = '',
  onRetry,
}) {
  const toast = (msg, type = 'success', opts) => {
    if (typeof showToast === 'function') showToast(msg, type, opts);
    else notifyToast(msg, type, opts);
  };

  const showCost = canViewCostPrice(activeUser, isPinAuthorized);
  const showProfit = canViewProfit(activeUser, isPinAuthorized);

  const [activeTab, setActiveTab] = useState('parties'); // 'parties' | 'create_challan' | 'invoices' | 'price_sheet'

  // --- Tab 1: Parties state ---
  const [partySearch, setPartySearch] = useState('');
  const [partyFilter, setPartyFilter] = useState('all'); // 'all' | 'due' | 'over_limit'
  const [isPartyFormOpen, setIsPartyFormOpen] = useState(false);
  const [editingParty, setEditingParty] = useState(null);
  const [partyForm, setPartyForm] = useState({
    customerName: '',
    phone: '',
    shopName: '',
    address: '',
    creditLimit: '',
    openingDue: '',
    extraNotes: '',
  });
  const [partyErrors, setPartyErrors] = useState({});
  const [isSavingParty, setIsSavingParty] = useState(false);

  // Payment Collection sub-modal state
  const [paymentParty, setPaymentParty] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payBankAccountId, setPayBankAccountId] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState('');
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  // --- Tab 2: Quick Challan Builder state ---
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [challanItems, setChallanItems] = useState([]);
  const [challanDiscount, setChallanDiscount] = useState('');
  const [challanPaidAmount, setChallanPaidAmount] = useState('');
  const [challanPaymentMethod, setChallanPaymentMethod] = useState('Cash');
  const [challanBankAccountId, setChallanBankAccountId] = useState('');
  const [challanTxRef, setChallanTxRef] = useState('');
  const [challanNotes, setChallanNotes] = useState('');
  const [challanPrintOnSave, setChallanPrintOnSave] = useState(true);
  const [challanErrors, setChallanErrors] = useState({});
  const [isSubmittingChallan, setIsSubmittingChallan] = useState(false);

  // --- Tab 3: Invoices & Orders filter state ---
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [invoicePartyFilter, setInvoicePartyFilter] = useState('ALL');
  const [invoiceDueFilter, setInvoiceDueFilter] = useState('all'); // 'all' | 'due' | 'paid'

  // --- Tab 4: Price Sheet state ---
  const [priceSearch, setPriceSearch] = useState('');
  const [priceCategory, setPriceCategory] = useState('ALL');
  const [onlyMissingWholesale, setOnlyMissingWholesale] = useState(false);
  const [draftWholesalePrices, setDraftWholesalePrices] = useState({});
  const [bulkDiscountPct, setBulkDiscountPct] = useState('');
  const [savingProductIds, setSavingProductIds] = useState({});
  const [isBulkSavingPrices, setIsBulkSavingPrices] = useState(false);

  const hasDirtyForm =
    isPartyFormOpen ||
    Boolean(paymentParty) ||
    challanItems.length > 0 ||
    Object.keys(draftWholesalePrices).length > 0;
  useUnsavedChangesGuard(hasDirtyForm);

  const activeBankAccounts = useMemo(() => {
    const raw = Array.isArray(bankAccounts) ? bankAccounts : [];
    return raw.filter((a) => String(a?.Status || 'Active') === 'Active');
  }, [bankAccounts]);

  const pickDefaultBankAccount = (method) => {
    if (method === 'Cash' || activeBankAccounts.length === 0) return '';
    const lower = String(method || '').toLowerCase();
    const matched = activeBankAccounts.find((a) => {
      if (lower.includes('bkash') || lower.includes('nagad')) {
        return a.AccountType === 'MFS Merchant' || String(a.BankName || '').toLowerCase().includes(lower);
      }
      return a.AccountType === 'Current' || a.AccountType === 'Savings';
    });
    return matched?.AccountID || activeBankAccounts[0]?.AccountID || '';
  };

  useEffect(() => {
    if (payMethod === 'Cash') {
      setPayBankAccountId('');
      return;
    }
    const stillValid = activeBankAccounts.some((a) => a.AccountID === payBankAccountId);
    if (!payBankAccountId || !stillValid) {
      setPayBankAccountId(pickDefaultBankAccount(payMethod));
    }
  }, [payMethod, activeBankAccounts, payBankAccountId]);

  useEffect(() => {
    if (challanPaymentMethod === 'Cash') {
      setChallanBankAccountId('');
      return;
    }
    const stillValid = activeBankAccounts.some((a) => a.AccountID === challanBankAccountId);
    if (!challanBankAccountId || !stillValid) {
      setChallanBankAccountId(pickDefaultBankAccount(challanPaymentMethod));
    }
  }, [challanPaymentMethod, activeBankAccounts, challanBankAccountId]);

  // Close overlays on Escape
  useEffect(() => {
    if (!isOpen && !embedded) return undefined;
    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (paymentParty) {
        e.stopPropagation();
        setPaymentParty(null);
      } else if (isPartyFormOpen) {
        e.stopPropagation();
        setIsPartyFormOpen(false);
        setEditingParty(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, embedded, paymentParty, isPartyFormOpen]);

  // --- Derived Wholesale Parties & Metrics ---
  const safeCustomers = Array.isArray(customers) ? customers : [];
  const wholesaleParties = useMemo(() => {
    return safeCustomers
      .filter((c) => String(c?.CustomerType || '').trim().toLowerCase() === 'wholesale')
      .sort((a, b) => (Number(b?.CurrentDue) || 0) - (Number(a?.CurrentDue) || 0));
  }, [safeCustomers]);

  const wholesalePhoneSet = useMemo(() => {
    const set = new Set();
    wholesaleParties.forEach((p) => {
      const ph = String(p?.Phone || '').replace(/[^0-9]/g, '');
      if (ph) set.add(ph);
      if (p?.Phone) set.add(String(p.Phone).trim());
    });
    return set;
  }, [wholesaleParties]);

  const wholesaleIdSet = useMemo(() => {
    const set = new Set();
    wholesaleParties.forEach((p) => {
      if (p?.CustomerID) set.add(String(p.CustomerID).trim());
    });
    return set;
  }, [wholesaleParties]);

  const wholesaleNameSet = useMemo(() => {
    const set = new Set();
    wholesaleParties.forEach((p) => {
      const nm = String(p?.CustomerName || '').trim().toLowerCase();
      if (nm) set.add(nm);
    });
    return set;
  }, [wholesaleParties]);

  const isWholesaleRecord = (rec) => {
    if (!rec) return false;
    const explicitType = String(rec.CustomerType || rec.customerType || '').trim().toLowerCase();
    if (explicitType === 'wholesale') return true;
    const notesStr = String(rec.Notes || rec.notes || '');
    if (notesStr.includes('[Wholesale]')) return true;
    const cid = String(rec.CustomerID || rec.customerId || '').trim();
    if (cid && wholesaleIdSet.has(cid)) return true;
    const rawPhone = String(rec.CustomerPhone || rec.customerPhone || rec.Phone || '').trim();
    const digitsPhone = rawPhone.replace(/[^0-9]/g, '');
    if ((rawPhone && wholesalePhoneSet.has(rawPhone)) || (digitsPhone && wholesalePhoneSet.has(digitsPhone))) {
      return true;
    }
    const name = String(rec.CustomerName || rec.customerName || '').trim().toLowerCase();
    if (name && wholesaleNameSet.has(name)) return true;
    return false;
  };

  // Unified Wholesale Sales & Orders feed (deduped by InvoiceNo / OrderID)
  const wholesaleTransactions = useMemo(() => {
    const seen = new Map();
    const allSales = Array.isArray(salesHistory) ? salesHistory : [];
    const allOrders = Array.isArray(orders) ? orders : [];

    const pushNormalized = (rec, sourceKind) => {
      if (!isWholesaleRecord(rec)) return;
      const invNo = String(
        rec.invoiceNo || rec.InvoiceNumber || rec.OrderID || rec.OrderNumber || rec.saleId || ''
      ).trim();
      const key = invNo || `${sourceKind}-${rec.timestamp || rec.OrderDate || rec.Date || Math.random()}`;
      const existing = seen.get(key);
      const grandTotal = Number(rec.grandTotal ?? rec.GrandTotal ?? rec.TotalAmount ?? rec.totalAmount ?? 0);
      const paidAmount = Number(rec.paidAmount ?? rec.PaidAmount ?? rec.AdvancePaid ?? 0);
      const dueAmount = Number(
        rec.dueAmount ?? rec.DueAmount ?? Math.max(0, grandTotal - paidAmount)
      );
      const normalized = {
        id: key,
        invoiceNo: invNo || key,
        timestamp: rec.timestamp || rec.OrderDate || rec.Date || rec.createdAt || '',
        customerId: rec.customerId || rec.CustomerID || '',
        customerName: rec.customerName || rec.CustomerName || 'পাইকারি ক্রেতা',
        customerPhone: rec.customerPhone || rec.CustomerPhone || '',
        customerType: 'Wholesale',
        items: parseSafeItems(rec.items || rec.Items),
        subTotal: Number(rec.subTotal ?? rec.SubTotal ?? grandTotal),
        discountAmount: Number(rec.discountAmount ?? rec.DiscountAmount ?? rec.Discount ?? 0),
        grandTotal,
        paidAmount,
        dueAmount,
        paymentMethod: rec.paymentMethod || rec.PaymentMethod || 'Cash',
        notes: rec.notes || rec.Notes || '',
        sourceKind,
        rawRecord: rec,
      };
      if (!existing || sourceKind === 'sale') {
        seen.set(key, normalized);
      }
    };

    allOrders.forEach((o) => pushNormalized(o, 'order'));
    allSales.forEach((s) => pushNormalized(s, 'sale'));

    return Array.from(seen.values()).sort((a, b) => {
      const ta = new Date(a.timestamp || 0).getTime() || 0;
      const tb = new Date(b.timestamp || 0).getTime() || 0;
      return tb - ta;
    });
  }, [salesHistory, orders, wholesaleParties, wholesaleIdSet, wholesalePhoneSet, wholesaleNameSet]);

  // KPI metrics
  const kpiStats = useMemo(() => {
    const totalParties = wholesaleParties.length;
    const duePartiesCount = wholesaleParties.filter((p) => (Number(p.CurrentDue) || 0) > 0).length;
    const totalDue = wholesaleParties.reduce((sum, p) => sum + (Number(p.CurrentDue) || 0), 0);
    const overLimitCount = wholesaleParties.filter((p) => {
      const lim = Number(p.CreditLimit) || 0;
      const due = Number(p.CurrentDue) || 0;
      return lim > 0 && due >= lim;
    }).length;
    const totalInvoices = wholesaleTransactions.length;
    const totalRevenue = wholesaleTransactions.reduce((sum, tx) => sum + (Number(tx.grandTotal) || 0), 0);

    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const thisMonthRevenue = wholesaleTransactions.reduce((sum, tx) => {
      const d = new Date(tx.timestamp || 0);
      if (!Number.isNaN(d.getTime()) && d.getMonth() === curMonth && d.getFullYear() === curYear) {
        return sum + (Number(tx.grandTotal) || 0);
      }
      return sum;
    }, 0);

    return {
      totalParties,
      duePartiesCount,
      totalDue,
      overLimitCount,
      totalInvoices,
      totalRevenue,
      thisMonthRevenue,
    };
  }, [wholesaleParties, wholesaleTransactions]);

  // Tab 1 filtered parties
  const filteredParties = useMemo(() => {
    const q = partySearch.trim().toLowerCase();
    return wholesaleParties.filter((p) => {
      const due = Number(p.CurrentDue) || 0;
      const limit = Number(p.CreditLimit) || 0;
      if (partyFilter === 'due' && due <= 0) return false;
      if (partyFilter === 'over_limit' && !(limit > 0 && due >= limit)) return false;
      if (!q) return true;
      return (
        String(p.CustomerName || '').toLowerCase().includes(q) ||
        String(p.Phone || '').toLowerCase().includes(q) ||
        String(p.Address || '').toLowerCase().includes(q) ||
        String(p.Notes || '').toLowerCase().includes(q)
      );
    });
  }, [wholesaleParties, partySearch, partyFilter]);

  // Tab 2 helpers: Selected party & catalog & challan math
  const selectedParty = useMemo(() => {
    if (!selectedPartyId) return null;
    return wholesaleParties.find((p) => String(p.CustomerID || '') === String(selectedPartyId)) || null;
  }, [wholesaleParties, selectedPartyId]);

  const safeProducts = Array.isArray(products) ? products : [];

  const searchableCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    const list = safeProducts.filter((p) => {
      if (!q) return true;
      return (
        String(p.ProductName || '').toLowerCase().includes(q) ||
        String(p.Barcode || '').toLowerCase().includes(q) ||
        String(p.Category || '').toLowerCase().includes(q)
      );
    });
    return list.slice(0, 36);
  }, [safeProducts, catalogSearch]);

  const challanSubtotal = useMemo(() => {
    return challanItems.reduce((sum, it) => sum + (Number(it.unitPrice) || 0) * (Number(it.quantity) || 0), 0);
  }, [challanItems]);

  const numChallanDiscount = Math.max(0, Number(challanDiscount) || 0);
  const challanGrandTotal = Math.max(0, challanSubtotal - numChallanDiscount);
  const numChallanPaid = challanPaidAmount === '' ? challanGrandTotal : Math.max(0, Math.min(challanGrandTotal, Number(challanPaidAmount) || 0));
  const challanDueAmount = Math.max(0, challanGrandTotal - numChallanPaid);

  const selectedPartyCurrentDue = Number(selectedParty?.CurrentDue) || 0;
  const selectedPartyLimit = Number(selectedParty?.CreditLimit) || 0;
  const projectedTotalDue = selectedPartyCurrentDue + challanDueAmount;
  const isOverCreditLimit = Boolean(
    selectedParty && selectedPartyLimit > 0 && challanDueAmount > 0 && projectedTotalDue > selectedPartyLimit
  );

  // Tab 3 filtered wholesale invoices
  const filteredInvoices = useMemo(() => {
    const q = invoiceSearch.trim().toLowerCase();
    return wholesaleTransactions.filter((tx) => {
      if (invoicePartyFilter !== 'ALL') {
        const matchParty =
          String(tx.customerId || '') === String(invoicePartyFilter) ||
          String(tx.customerName || '').trim().toLowerCase() === String(invoicePartyFilter).trim().toLowerCase();
        if (!matchParty) return false;
      }
      if (invoiceDueFilter === 'due' && (Number(tx.dueAmount) || 0) <= 0) return false;
      if (invoiceDueFilter === 'paid' && (Number(tx.dueAmount) || 0) > 0) return false;
      if (!q) return true;
      return (
        String(tx.invoiceNo || '').toLowerCase().includes(q) ||
        String(tx.customerName || '').toLowerCase().includes(q) ||
        String(tx.customerPhone || '').toLowerCase().includes(q)
      );
    });
  }, [wholesaleTransactions, invoiceSearch, invoicePartyFilter, invoiceDueFilter]);

  // Tab 4 categories & filtered price sheet
  const productCategories = useMemo(() => {
    const cats = new Set();
    safeProducts.forEach((p) => {
      if (p.Category) cats.add(String(p.Category).trim());
    });
    return ['ALL', ...Array.from(cats).sort()];
  }, [safeProducts]);

  const filteredPriceProducts = useMemo(() => {
    const q = priceSearch.trim().toLowerCase();
    return safeProducts.filter((p) => {
      if (priceCategory !== 'ALL' && String(p.Category || '').trim() !== priceCategory) return false;
      const wsPrice = Number(p.WholesalePrice) || 0;
      if (onlyMissingWholesale && wsPrice > 0) return false;
      if (!q) return true;
      return (
        String(p.ProductName || '').toLowerCase().includes(q) ||
        String(p.Barcode || '').toLowerCase().includes(q) ||
        String(p.Category || '').toLowerCase().includes(q)
      );
    });
  }, [safeProducts, priceSearch, priceCategory, onlyMissingWholesale]);

  if (!isOpen && !embedded) return null;

  // --- Handlers: Tab 1 (Parties) ---
  const openAddPartyForm = () => {
    setEditingParty(null);
    setPartyForm({
      customerName: '',
      phone: '',
      shopName: '',
      address: '',
      creditLimit: '',
      openingDue: '',
      extraNotes: '',
    });
    setPartyErrors({});
    setIsPartyFormOpen(true);
  };

  const openEditPartyForm = (party) => {
    const parsed = extractShopAndNotes(party.Notes || '');
    setEditingParty(party);
    setPartyForm({
      customerName: party.CustomerName || '',
      phone: party.Phone || '',
      shopName: parsed.shopName,
      address: party.Address || '',
      creditLimit: party.CreditLimit ? String(party.CreditLimit) : '',
      openingDue: '',
      extraNotes: parsed.extraNotes,
    });
    setPartyErrors({});
    setIsPartyFormOpen(true);
  };

  const handleSavePartySubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    const cleanName = partyForm.customerName.trim();
    const cleanPhone = partyForm.phone.trim();
    const cleanShop = partyForm.shopName.trim();
    const cleanAddress = partyForm.address.trim();
    const cleanExtra = partyForm.extraNotes.trim();
    const numLimit = Number(partyForm.creditLimit) || 0;
    const numOpeningDue = Number(partyForm.openingDue) || 0;

    if (!cleanName) errors.customerName = 'পার্টি বা মালিকের নাম দিন';
    if (!cleanPhone) errors.phone = 'বৈধ মোবাইল নম্বর দিন';
    else if (cleanPhone.replace(/[^0-9]/g, '').length < 10) {
      errors.phone = 'কমপক্ষে ১০-১১ ডিজিটের মোবাইল নম্বর দিন';
    }
    if (numLimit < 0) errors.creditLimit = 'ক্রেডিট লিমিট ০ বা তার বেশি হতে হবে';
    if (!editingParty && numOpeningDue < 0) errors.openingDue = 'প্রারম্ভিক বকেয়া ০ বা তার বেশি হতে হবে';

    if (Object.keys(errors).length > 0) {
      setPartyErrors(errors);
      return;
    }

    const combinedNotes = cleanShop
      ? (cleanExtra ? `দোকান: ${cleanShop} | ${cleanExtra}` : `দোকান: ${cleanShop}`)
      : cleanExtra;

    setIsSavingParty(true);
    try {
      if (editingParty) {
        const updatedCust = {
          ...editingParty,
          CustomerID: editingParty.CustomerID,
          CustomerName: cleanName,
          Phone: cleanPhone,
          Address: cleanAddress,
          CustomerType: 'Wholesale',
          Notes: combinedNotes,
          CreditLimit: numLimit,
        };
        if (typeof onSaveCustomer === 'function') {
          await onSaveCustomer(updatedCust);
        }
        const prevLimit = Number(editingParty.CreditLimit) || 0;
        if (numLimit !== prevLimit && typeof onUpdateCreditLimit === 'function') {
          await onUpdateCreditLimit(editingParty.CustomerID, numLimit, cleanPhone);
        }
        toast('পাইকারি পার্টির তথ্য আপডেট করা হয়েছে।', 'success');
      } else {
        const deterministicId = `CUST-${Date.now().toString().slice(-6)}`;
        const newCust = {
          CustomerID: deterministicId,
          CustomerName: cleanName,
          Phone: cleanPhone,
          Address: cleanAddress,
          CustomerType: 'Wholesale',
          Notes: combinedNotes,
          CreditLimit: numLimit,
        };
        if (typeof onSaveCustomer === 'function') {
          await onSaveCustomer(newCust);
        }
        if (numLimit > 0 && typeof onUpdateCreditLimit === 'function') {
          await onUpdateCreditLimit(deterministicId, numLimit, cleanPhone);
        }
        if (numOpeningDue > 0 && typeof onAddCustomerDue === 'function') {
          await onAddCustomerDue({
            customerId: deterministicId,
            customerName: cleanName,
            customerPhone: cleanPhone,
            amount: numOpeningDue,
            isOpeningDue: true,
            shouldDeductStock: false,
            notes: 'পূর্বের বকেয়া (Opening Due)',
          });
        }
        if (activeTab === 'create_challan') {
          setSelectedPartyId(deterministicId);
        }
        toast(`নতুন পাইকারি পার্টি "${cleanName}" যুক্ত হয়েছে।`, 'success');
      }
      setIsPartyFormOpen(false);
      setEditingParty(null);
    } catch (err) {
      toast(getFriendlyErrorMessage(err, 'পার্টি সংরক্ষণ করতে সমস্যা হয়েছে।'), 'error');
    } finally {
      setIsSavingParty(false);
    }
  };

  const openPaymentModal = (party) => {
    setPaymentParty(party);
    const due = Number(party?.CurrentDue) || 0;
    setPayAmount(due > 0 ? String(due) : '');
    setPayMethod('Cash');
    setPayBankAccountId('');
    setPayNotes('');
    setPayError('');
  };

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentParty) return;
    const numAmt = Number(payAmount) || 0;
    if (numAmt <= 0) {
      setPayError('আদায়ের পরিমাণ ০ টাকার বেশি হতে হবে');
      return;
    }
    const currentDue = Number(paymentParty.CurrentDue) || 0;
    if (currentDue > 0 && numAmt > currentDue) {
      const proceed = await askConfirm({
        title: 'অতিরিক্ত জমা নিশ্চিত করুন',
        message: `বর্তমান বকেয়া ${currencySymbol}${currentDue.toLocaleString('en-IN')}, কিন্তু আপনি ${currencySymbol}${numAmt.toLocaleString('en-IN')} আদায় করছেন। এগিয়ে যেতে চান?`,
        confirmLabel: 'হ্যাঁ, আদায় করুন',
        cancelLabel: 'ফিরে যান',
      });
      if (!proceed) return;
    }

    setIsSavingPayment(true);
    try {
      if (typeof onRecordPayment === 'function') {
        await onRecordPayment({
          customerId: paymentParty.CustomerID,
          customerName: paymentParty.CustomerName,
          customerPhone: paymentParty.Phone,
          amount: numAmt,
          paymentMethod: payMethod,
          bankAccountId: payMethod !== 'Cash' ? payBankAccountId : '',
          notes: payNotes.trim() || `পাইকারি বকেয়া আদায় (${payMethod})`,
        });
      }
      toast(`${paymentParty.CustomerName}-এর কাছ থেকে ${currencySymbol}${numAmt.toLocaleString('en-IN')} আদায় হয়েছে।`, 'success');
      setPaymentParty(null);
    } catch (err) {
      toast(getFriendlyErrorMessage(err, 'বকেয়া আদায় রেকর্ড করা যায়নি।'), 'error');
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleSendPartyWhatsAppStatement = (party) => {
    if (!party?.Phone) {
      toast('এই পার্টির মোবাইল নম্বর নেই।', 'warning');
      return;
    }
    const formatted = formatBdPhoneForWhatsApp(party.Phone);
    if (!formatted) {
      toast('বৈধ হোয়াটসঅ্যাপ নম্বর পাওয়া যায়নি।', 'warning');
      return;
    }
    const partyDue = Number(party.CurrentDue) || 0;
    const partyLimit = Number(party.CreditLimit) || 0;
    const recentLedger = (Array.isArray(customerLedger) ? customerLedger : [])
      .filter((entry) => {
        const cidMatch = party.CustomerID && String(entry.CustomerID || '') === String(party.CustomerID);
        const phoneMatch = party.Phone && String(entry.CustomerPhone || '').trim() === String(party.Phone).trim();
        return cidMatch || phoneMatch;
      })
      .slice(-5)
      .reverse();

    const lines = recentLedger.map((l, i) => {
      const dt = formatDateShort(l.Date || l.Timestamp);
      const t = String(l.Type || l.EntryType || '').toLowerCase();
      const sign = t.includes('pay') || t.includes('credit') ? 'জমা' : 'বাকি/বিল';
      return `${i + 1}. [${dt}] ${sign}: ${currencySymbol}${Number(l.Amount || 0).toLocaleString('en-IN')}`;
    });

    const msg = [
      `*পাইকারি লেজার স্টেটমেন্ট - ${storeName}*`,
      `পার্টি: ${party.CustomerName}`,
      `মোবাইল: ${party.Phone}`,
      `------------------------`,
      `বর্তমান বকেয়া: *${currencySymbol}${partyDue.toLocaleString('en-IN')}*`,
      partyLimit > 0 ? `ক্রেডিট লিমিট: ${currencySymbol}${partyLimit.toLocaleString('en-IN')}` : '',
      lines.length > 0 ? `\nসাম্প্রতিক লেনদেন:\n${lines.join('\n')}` : '',
      `\nধন্যবাদান্তে, ${storeName}`,
    ]
      .filter(Boolean)
      .join('\n');

    const url = `https://wa.me/${formatted}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // --- Handlers: Tab 2 (Quick Challan) ---
  const addChallanProductLine = (product, variant = null) => {
    const productId = String(product.ProductID || '').trim();
    const variantId = variant ? String(variant.VariantID || variant.variantId || variant.SKU || '').trim() : '';
    const variantLabel = variant
      ? [variant.Size || variant.size, variant.Color || variant.color].filter(Boolean).join(' / ')
      : '';
    const lineKey = variantId ? `${productId}__${variantId}` : productId;

    const shopStock = variant ? (Number(variant.StockQuantity) || 0) : (Number(product.StockQuantity) || 0);
    const godownStock = Number(product.GodownStock) || 0;

    if (shopStock <= 0) {
      toast(
        godownStock > 0
          ? `"${product.ProductName}"-এর দোকান স্টক ০! গোডাউনে ${godownStock}টি আছে — গোডাউন থেকে স্টক আনুন।`
          : `"${product.ProductName}"-এর দোকান স্টক নেই!`,
        'warning'
      );
      return;
    }

    const defaultWsPrice =
      Number(variant?.WholesalePrice) > 0
        ? Number(variant.WholesalePrice)
        : Number(product.WholesalePrice) > 0
          ? Number(product.WholesalePrice)
          : Number(variant?.SellingPrice || product.SellingPrice || 0);

    setChallanErrors((prev) => ({ ...prev, items: '' }));
    setChallanItems((prev) => {
      const idx = prev.findIndex((it) => it.lineKey === lineKey);
      if (idx !== -1) {
        const existing = prev[idx];
        const nextQty = Math.min(shopStock, existing.quantity + 1);
        if (nextQty === existing.quantity) {
          toast(`দোকান স্টকে সর্বোচ্চ ${shopStock}টি আছে।`, 'warning');
          return prev;
        }
        const clone = [...prev];
        clone[idx] = { ...existing, quantity: nextQty };
        return clone;
      }
      return [
        ...prev,
        {
          lineKey,
          productId,
          variantId,
          variantName: variantLabel,
          productName: variantLabel ? `${product.ProductName} (${variantLabel})` : product.ProductName,
          unit: product.Unit || 'টি',
          barcode: variant?.Barcode || product.Barcode || '',
          sku: variant?.SKU || product.Barcode || productId,
          costPrice: Number(variant?.CostPrice || product.CostPrice || 0),
          retailPrice: Number(variant?.SellingPrice || product.SellingPrice || 0),
          wholesalePrice: defaultWsPrice,
          unitPrice: defaultWsPrice,
          quantity: 1,
          shopStock,
          godownStock,
          bundleItems: Array.isArray(product.BundleItems) ? product.BundleItems : [],
        },
      ];
    });
  };

  const updateChallanLine = (lineKey, field, rawVal) => {
    setChallanItems((prev) =>
      prev.map((it) => {
        if (it.lineKey !== lineKey) return it;
        if (field === 'quantity') {
          const val = Math.max(0, Number(rawVal) || 0);
          return { ...it, quantity: val };
        }
        if (field === 'unitPrice') {
          const val = Math.max(0, Number(rawVal) || 0);
          return { ...it, unitPrice: val };
        }
        return it;
      })
    );
  };

  const removeChallanLine = (lineKey) => {
    setChallanItems((prev) => prev.filter((it) => it.lineKey !== lineKey));
  };

  const handleSubmitChallan = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!selectedParty) errs.party = 'একজন পাইকারি পার্টি নির্বাচন করুন';
    if (challanItems.length === 0) errs.items = 'কমপক্ষে ১টি পণ্য চালানে যুক্ত করুন';

    const invalidQtyItem = challanItems.find((it) => (Number(it.quantity) || 0) <= 0);
    if (invalidQtyItem) errs.items = `"${invalidQtyItem.productName}"-এর পরিমাণ ০-এর বেশি হতে হবে`;

    const overStockItem = challanItems.find((it) => (Number(it.quantity) || 0) > (Number(it.shopStock) || 0));
    if (overStockItem) {
      errs.items = `"${overStockItem.productName}"-এর দোকান স্টক (${overStockItem.shopStock}) থেকে বেশি বিক্রয় করা যাবে না।`;
    }

    if (Object.keys(errs).length > 0) {
      setChallanErrors(errs);
      return;
    }

    if (showCost) {
      const belowCostItem = challanItems.find(
        (it) => it.costPrice > 0 && (Number(it.unitPrice) || 0) < it.costPrice
      );
      if (belowCostItem) {
        const okCost = await askConfirm({
          title: 'ক্রয়মূল্যের নিচে বিক্রয় সতর্কতা',
          message: `"${belowCostItem.productName}"-এর পাইকারি দর (${currencySymbol}${belowCostItem.unitPrice}) ক্রয়মূল্যের চেয়ে কম! তবুও চালান সম্পন্ন করতে চান?`,
          confirmLabel: 'হ্যাঁ, চালান করুন',
          cancelLabel: 'দর ঠিক করুন',
          isDestructive: true,
        });
        if (!okCost) return;
      }
    }

    if (isOverCreditLimit) {
      const okLimit = await askConfirm({
        title: 'ক্রেডিট লিমিট অতিক্রম সতর্কতা',
        message: `${selectedParty.CustomerName}-এর ক্রেডিট লিমিট ${currencySymbol}${selectedPartyLimit.toLocaleString('en-IN')}, কিন্তু এই চালান শেষে মোট বকেয়া হবে ${currencySymbol}${projectedTotalDue.toLocaleString('en-IN')}। তবুও বাকি/আংশিক চালান অনুমোদন করবেন?`,
        confirmLabel: 'অনুমোদন ও চালান করুন',
        cancelLabel: 'বাতিল',
        isDestructive: true,
      });
      if (!okLimit) return;
    }

    setIsSubmittingChallan(true);
    try {
      const formattedItems = challanItems.map((it) => ({
        productId: it.productId,
        variantId: it.variantId || null,
        variantName: it.variantName || '',
        productName: it.productName,
        quantity: Number(it.quantity),
        price: Number(it.unitPrice),
        sellingPrice: Number(it.unitPrice),
        retailPrice: it.retailPrice,
        wholesalePrice: Number(it.unitPrice),
        costPrice: it.costPrice,
        unit: it.unit,
        sku: it.sku,
        barcode: it.barcode,
        bundleItems: it.bundleItems,
        isWholesale: true,
      }));

      const noteText = challanNotes.trim();
      const finalNotes = noteText ? `[Wholesale] ${noteText}` : '[Wholesale] পাইকারি চালান';
      const resolvedPaymentMethod =
        challanDueAmount >= challanGrandTotal
          ? 'Due'
          : challanDueAmount > 0
            ? `${challanPaymentMethod} (Partial Due)`
            : challanPaymentMethod;

      const salePayload = {
        customerId: selectedParty.CustomerID,
        customerName: selectedParty.CustomerName,
        customerPhone: selectedParty.Phone || '',
        customerAddress: selectedParty.Address || '',
        customerType: 'Wholesale',
        orderNotes: finalNotes,
        partyCurrentDue: selectedPartyCurrentDue + challanDueAmount,
        items: formattedItems,
        subTotal: challanSubtotal,
        taxPercent: 0,
        taxAmount: 0,
        discountAmount: numChallanDiscount,
        grandTotal: challanGrandTotal,
        paidAmount: numChallanPaid,
        dueAmount: challanDueAmount,
        paymentMethod: resolvedPaymentMethod,
        bankAccountId: challanPaymentMethod !== 'Cash' && numChallanPaid > 0 ? challanBankAccountId : '',
        transactionRef: challanTxRef.trim(),
        loyaltyEarned: 0,
        loyaltyRedeemed: 0,
        shouldPrint: challanPrintOnSave,
        skipClearPosCart: true,
      };

      if (typeof onCompleteSale === 'function') {
        await onCompleteSale(salePayload);
      }

      setChallanItems([]);
      setChallanDiscount('');
      setChallanPaidAmount('');
      setChallanTxRef('');
      setChallanNotes('');
      setChallanErrors({});
      setActiveTab('invoices');
    } catch (err) {
      toast(getFriendlyErrorMessage(err, 'পাইকারি চালান তৈরি করতে সমস্যা হয়েছে।'), 'error');
    } finally {
      setIsSubmittingChallan(false);
    }
  };

  // --- Handlers: Tab 4 (Wholesale Price Sheet) ---
  const buildProductUpdatePayload = (prod, nextWholesalePrice) => ({
    productId: prod.ProductID,
    productName: prod.ProductName,
    barcode: prod.Barcode || '',
    category: prod.Category || '',
    subCategory: prod.SubCategory || '',
    costPrice: Number(prod.CostPrice) || 0,
    sellingPrice: Number(prod.SellingPrice) || 0,
    minSellingPrice: Number(prod.MinSellingPrice) || 0,
    wholesalePrice: nextWholesalePrice,
    WholesalePrice: nextWholesalePrice,
    stockQuantity: Number(prod.StockQuantity) || 0,
    godownStock: Number(prod.GodownStock) || 0,
    unit: prod.Unit || 'টি',
    yardsPerThan: Number(prod.YardsPerThan) || 0,
    minStockAlert: Number(prod.MinStockAlert) || 0,
    shortDescription: prod.ShortDescription || '',
    description: prod.Description || '',
    features: prod.Features || '',
    variants: prod.Variants,
    isBundle: Boolean(prod.IsBundle),
    bundleItems: prod.BundleItems,
  });

  const handleSaveSingleWholesalePrice = async (prod) => {
    const pid = String(prod.ProductID);
    const rawDraft = draftWholesalePrices[pid];
    if (rawDraft === undefined) return;
    const nextWs = Math.max(0, Number(rawDraft) || 0);

    setSavingProductIds((prev) => ({ ...prev, [pid]: true }));
    try {
      if (typeof onUpdateProduct === 'function') {
        await onUpdateProduct(buildProductUpdatePayload(prod, nextWs));
      }
      setDraftWholesalePrices((prev) => {
        const clone = { ...prev };
        delete clone[pid];
        return clone;
      });
      toast(`"${prod.ProductName}"-এর পাইকারি দর ${currencySymbol}${nextWs} সংরক্ষিত হয়েছে।`, 'success');
    } catch (err) {
      toast(getFriendlyErrorMessage(err, 'পাইকারি দর সেভ করা যায়নি।'), 'error');
    } finally {
      setSavingProductIds((prev) => ({ ...prev, [pid]: false }));
    }
  };

  const handleApplyBulkDiscountPreview = () => {
    const pct = Number(bulkDiscountPct);
    if (!pct || pct <= 0 || pct >= 90) {
      toast('১ থেকে ৮৯%-এর মধ্যে একটি বৈধ ছাড়ের হার দিন।', 'warning');
      return;
    }
    const nextDrafts = { ...draftWholesalePrices };
    let count = 0;
    filteredPriceProducts.forEach((p) => {
      const sp = Number(p.SellingPrice) || 0;
      if (sp > 0) {
        const suggested = Math.max(1, Math.round(sp * (1 - pct / 100)));
        nextDrafts[String(p.ProductID)] = String(suggested);
        count += 1;
      }
    });
    setDraftWholesalePrices(nextDrafts);
    toast(`${count}টি পণ্যে ${pct}% ছাড়ে খসড়া পাইকারি দর বসানো হয়েছে — সেভ করতে "সব পরিবর্তন সেভ করুন" চাপুন।`, 'info');
  };

  const handleSaveAllDraftPrices = async () => {
    const entries = Object.entries(draftWholesalePrices);
    if (entries.length === 0) return;

    setIsBulkSavingPrices(true);
    let saved = 0;
    try {
      for (const [pid, rawVal] of entries) {
        const prod = safeProducts.find((p) => String(p.ProductID) === String(pid));
        if (!prod) continue;
        const nextWs = Math.max(0, Number(rawVal) || 0);
        if (typeof onUpdateProduct === 'function') {
          await onUpdateProduct(buildProductUpdatePayload(prod, nextWs));
          saved += 1;
        }
      }
      setDraftWholesalePrices({});
      toast(`সর্বমোট ${saved}টি পণ্যের পাইকারি দর আপডেট হয়েছে।`, 'success');
    } catch (err) {
      toast(getFriendlyErrorMessage(err, 'সব দর আপডেট করতে সমস্যা হয়েছে।'), 'error');
    } finally {
      setIsBulkSavingPrices(false);
    }
  };

  // --- Shared Layout Content ---
  const outerWrapperClass = embedded
    ? 'w-full bg-[#FAFAFA] min-h-[calc(100vh-4rem)] p-4 sm:p-6'
    : 'fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-0 sm:p-4';

  const panelClass = embedded
    ? 'max-w-7xl mx-auto bg-white border border-neutral-200/80 rounded-lg overflow-hidden'
    : 'w-full max-w-6xl h-full sm:h-[92vh] bg-white sm:border sm:border-neutral-200/80 sm:rounded-lg flex flex-col overflow-hidden';

  const draftPriceCount = Object.keys(draftWholesalePrices).length;

  return (
    <div className={outerWrapperClass} role={embedded ? undefined : 'dialog'} aria-modal={embedded ? undefined : 'true'}>
      <div className={panelClass}>
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 bg-white border-b border-neutral-200/80 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-md bg-[#0F172A] text-white flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-semibold font-heading tracking-tight text-[#111111] truncate">
                  পাইকারি বিক্রয় ও পার্টি হাব
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded border border-neutral-200 bg-[#FAFAFA] text-[#525252]">
                  Wholesale B2B
                </span>
              </div>
              <p className="text-xs text-[#525252] mt-0.5 truncate">
                ডিলার ও পার্টি খাতা, ক্রেডিট লিমিট, দ্রুত পাইকারি চালান এবং মূল্য তালিকা পরিচালনা
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('create_challan')}
              className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>নতুন পাইকারি চালান</span>
            </button>
            {typeof onClose === 'function' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="বন্ধ করুন"
                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#525252] hover:text-[#111111] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className={embedded ? 'p-4 sm:p-6 space-y-5' : 'flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#FAFAFA]'}>
          {isLoading ? (
            <div className="space-y-4">
              <KpiSkeletonStrip count={4} />
              <div className="bg-white border border-neutral-200/80 rounded-lg p-4">
                <TableSkeletonRows rows={5} cols={5} />
              </div>
            </div>
          ) : loadError ? (
            <ErrorState
              title="পাইকারি তথ্য লোড করা যায়নি"
              message={loadError}
              onRetry={onRetry}
            />
          ) : (
            <>
              {/* KPI Strip (4 flat cards) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-neutral-200/80 rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#525252]">
                    <span>মোট পাইকারি পার্টি</span>
                    <Building2 className="w-4 h-4 text-[#525252]" />
                  </div>
                  <p className="text-lg sm:text-xl font-bold font-heading text-[#111111] mt-1 whitespace-nowrap">
                    {kpiStats.totalParties} জন
                  </p>
                  <p className="text-[11px] text-[#525252] mt-0.5">
                    বকেয়াধারী: {kpiStats.duePartiesCount} জন
                  </p>
                </div>

                <div className="bg-white border border-neutral-200/80 rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#525252]">
                    <span>মোট পাইকারি পাওনা</span>
                    <Wallet className="w-4 h-4 text-[#B45309]" />
                  </div>
                  <p className="text-lg sm:text-xl font-bold font-heading text-[#111111] mt-1 whitespace-nowrap">
                    {currencySymbol}{Math.round(kpiStats.totalDue).toLocaleString('en-IN')}
                  </p>
                  <p className={`text-[11px] mt-0.5 ${kpiStats.overLimitCount > 0 ? 'text-[#B91C1C] font-medium' : 'text-[#525252]'}`}>
                    {kpiStats.overLimitCount > 0
                      ? `লিমিট সতর্কতা: ${kpiStats.overLimitCount} জন`
                      : 'সব পার্টি লিমিটের ভেতরে'}
                  </p>
                </div>

                <div className="bg-white border border-neutral-200/80 rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#525252]">
                    <span>পাইকারি চালান ও বিক্রি</span>
                    <FileText className="w-4 h-4 text-[#525252]" />
                  </div>
                  <p className="text-lg sm:text-xl font-bold font-heading text-[#111111] mt-1 whitespace-nowrap">
                    {currencySymbol}{Math.round(kpiStats.totalRevenue).toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-[#525252] mt-0.5">
                    মোট চালান: {kpiStats.totalInvoices} টি
                  </p>
                </div>

                <div className="bg-white border border-neutral-200/80 rounded-lg p-3.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#525252]">
                    <span>চলতি মাসের পাইকারি</span>
                    <Receipt className="w-4 h-4 text-[#15803D]" />
                  </div>
                  <p className="text-lg sm:text-xl font-bold font-heading text-[#111111] mt-1 whitespace-nowrap">
                    {currencySymbol}{Math.round(kpiStats.thisMonthRevenue).toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-[#525252] mt-0.5">
                    মাসিক B2B বিক্রয় পরিমাণ
                  </p>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="bg-white border border-neutral-200/80 rounded-lg p-1.5 flex flex-wrap gap-1.5">
                {[
                  { id: 'parties', label: `পার্টি ও ক্রেডিট (${kpiStats.totalParties})`, icon: Building2 },
                  { id: 'create_challan', label: `নতুন পাইকারি চালান${challanItems.length > 0 ? ` (${challanItems.length})` : ''}`, icon: Plus },
                  { id: 'invoices', label: `চালান ও বকেয়া (${kpiStats.totalInvoices})`, icon: FileText },
                  { id: 'price_sheet', label: 'পাইকারি মূল্য তালিকা', icon: Tags },
                ].map((t) => {
                  const Icon = t.icon;
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-2 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-transparent text-[#525252] hover:text-[#111111] hover:bg-[#F5F5F5]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* ============================================================
                  TAB 1: WHOLESALE PARTIES & CREDIT LIMIT
                 ============================================================ */}
              {activeTab === 'parties' && (
                <div className="bg-white border border-neutral-200/80 rounded-lg overflow-hidden">
                  <div className="p-4 border-b border-neutral-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                      <div className="relative flex-1 min-w-[200px] max-w-sm">
                        <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={partySearch}
                          onChange={(e) => setPartySearch(e.target.value)}
                          placeholder="পার্টি, দোকান, ফোন বা ঠিকানা খুঁজুন..."
                          className="w-full min-h-[44px] sm:min-h-[36px] pl-9 pr-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111] focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>
                      <div className="flex items-center gap-1 bg-[#FAFAFA] border border-neutral-200/80 rounded-md p-1">
                        {[
                          { id: 'all', label: 'সব' },
                          { id: 'due', label: 'বকেয়া আছে' },
                          { id: 'over_limit', label: 'লিমিট সতর্কতা' },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setPartyFilter(f.id)}
                            className={`min-h-[36px] sm:min-h-[28px] px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                              partyFilter === f.id
                                ? 'bg-[#0F172A] text-white'
                                : 'text-[#525252] hover:text-[#111111]'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={openAddPartyForm}
                      className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>নতুন পার্টি যুক্ত করুন</span>
                    </button>
                  </div>

                  {filteredParties.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={Building2}
                        title="কোনো পাইকারি পার্টি পাওয়া যায়নি"
                        description="নতুন ডিলার বা পাইকারি পার্টি যোগ করে ক্রেডিট লিমিট ও দ্রুত চালান তৈরি শুরু করুন।"
                        actionLabel="প্রথম পাইকারি পার্টি যোগ করুন"
                        onAction={openAddPartyForm}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[11px] font-semibold text-[#525252]">
                              <th className="py-2.5 px-4">পার্টি ও প্রতিষ্ঠান</th>
                              <th className="py-2.5 px-4">মোবাইল ও ঠিকানা</th>
                              <th className="py-2.5 px-4 text-right">বর্তমান বকেয়া</th>
                              <th className="py-2.5 px-4">ক্রেডিট লিমিট</th>
                              <th className="py-2.5 px-4 text-right">মোট ক্রয়</th>
                              <th className="py-2.5 px-4 text-right">অ্যাকশন</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200/70 text-xs">
                            {filteredParties.map((party) => {
                              const parsedNotes = extractShopAndNotes(party.Notes || '');
                              const due = Number(party.CurrentDue) || 0;
                              const limit = Number(party.CreditLimit) || 0;
                              const ratio = limit > 0 ? Math.min(100, Math.round((due / limit) * 100)) : 0;
                              const overLimit = limit > 0 && due >= limit;
                              const partySpent = Number(party.TotalSpent) || 0;

                              return (
                                <tr key={party.CustomerID || party.Phone} className="hover:bg-[#FAFAFA] transition-colors">
                                  <td className="py-3 px-4">
                                    <div className="font-semibold text-[#111111]">{party.CustomerName}</div>
                                    {parsedNotes.shopName && (
                                      <div className="text-[11px] text-[#525252] mt-0.5">{parsedNotes.shopName}</div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center gap-1 text-[#111111]">
                                      <Phone className="w-3 h-3 text-[#525252]" />
                                      <span>{party.Phone || '—'}</span>
                                    </div>
                                    {party.Address && (
                                      <div className="flex items-center gap-1 text-[11px] text-[#525252] mt-0.5 max-w-[200px] truncate">
                                        <MapPin className="w-3 h-3 shrink-0" />
                                        <span className="truncate">{party.Address}</span>
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right font-semibold whitespace-nowrap">
                                    <span className={due > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}>
                                      {currencySymbol}{Math.round(due).toLocaleString('en-IN')}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    {limit > 0 ? (
                                      <div className="w-36">
                                        <div className="flex items-center justify-between text-[11px]">
                                          <span className={overLimit ? 'text-[#B91C1C] font-semibold' : 'text-[#525252]'}>
                                            {currencySymbol}{Math.round(limit).toLocaleString('en-IN')}
                                          </span>
                                          <span className="text-[10px] text-[#525252]">{ratio}%</span>
                                        </div>
                                        <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden mt-1">
                                          <div
                                            className={`h-full ${
                                              overLimit ? 'bg-[#B91C1C]' : ratio >= 80 ? 'bg-[#B45309]' : 'bg-[#0F172A]'
                                            }`}
                                            style={{ width: `${ratio}%` }}
                                          />
                                        </div>
                                      </div>
                                    ) : (
                                      <span className="text-[11px] text-[#525252]">লিমিট নেই</span>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right text-[#111111] whitespace-nowrap">
                                    {currencySymbol}{Math.round(partySpent).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedPartyId(party.CustomerID);
                                          setActiveTab('create_challan');
                                        }}
                                        className="min-h-[32px] px-2.5 py-1 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[11px] font-medium text-[#111111] transition-colors cursor-pointer"
                                      >
                                        চালান করুন
                                      </button>
                                      <ActionMenu
                                        items={[
                                          {
                                            id: 'collect_due',
                                            label: 'বকেয়া আদায়',
                                            icon: Wallet,
                                            onClick: () => openPaymentModal(party),
                                          },
                                          {
                                            id: 'whatsapp_stmt',
                                            label: 'হোয়াটসঅ্যাপ স্টেটমেন্ট',
                                            icon: MessageCircle,
                                            onClick: () => handleSendPartyWhatsAppStatement(party),
                                          },
                                          {
                                            id: 'view_ledger',
                                            label: 'পূর্ণ লেজার দেখুন',
                                            icon: BookOpen,
                                            onClick: () => onOpenCustomerLedgerModal && onOpenCustomerLedgerModal(party),
                                          },
                                          {
                                            id: 'edit_party',
                                            label: 'তথ্য / লিমিট এডিট',
                                            icon: Edit3,
                                            onClick: () => openEditPartyForm(party),
                                          },
                                        ]}
                                      />
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Cards */}
                      <div className="md:hidden divide-y divide-neutral-200/80">
                        {filteredParties.map((party) => {
                          const parsedNotes = extractShopAndNotes(party.Notes || '');
                          const due = Number(party.CurrentDue) || 0;
                          const limit = Number(party.CreditLimit) || 0;
                          const overLimit = limit > 0 && due >= limit;
                          return (
                            <div key={party.CustomerID || party.Phone} className="p-4 space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="text-sm font-semibold text-[#111111] truncate">{party.CustomerName}</h4>
                                  {parsedNotes.shopName && (
                                    <p className="text-xs text-[#525252] truncate">{parsedNotes.shopName}</p>
                                  )}
                                  <p className="text-xs text-[#525252] mt-0.5">{party.Phone || '—'}</p>
                                </div>
                                <ActionMenu
                                  items={[
                                    {
                                      id: 'collect_due',
                                      label: 'বকেয়া আদায়',
                                      icon: Wallet,
                                      onClick: () => openPaymentModal(party),
                                    },
                                    {
                                      id: 'whatsapp_stmt',
                                      label: 'হোয়াটসঅ্যাপ স্টেটমেন্ট',
                                      icon: MessageCircle,
                                      onClick: () => handleSendPartyWhatsAppStatement(party),
                                    },
                                    {
                                      id: 'view_ledger',
                                      label: 'পূর্ণ লেজার দেখুন',
                                      icon: BookOpen,
                                      onClick: () => onOpenCustomerLedgerModal && onOpenCustomerLedgerModal(party),
                                    },
                                    {
                                      id: 'edit_party',
                                      label: 'তথ্য / লিমিট এডিট',
                                      icon: Edit3,
                                      onClick: () => openEditPartyForm(party),
                                    },
                                  ]}
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                                <div className="bg-[#FAFAFA] border border-neutral-200/80 rounded p-2">
                                  <span className="text-[11px] text-[#525252] block">বর্তমান বকেয়া</span>
                                  <span className={`font-semibold ${due > 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'}`}>
                                    {currencySymbol}{Math.round(due).toLocaleString('en-IN')}
                                  </span>
                                </div>
                                <div className="bg-[#FAFAFA] border border-neutral-200/80 rounded p-2">
                                  <span className="text-[11px] text-[#525252] block">ক্রেডিট লিমিট</span>
                                  <span className={`font-semibold ${overLimit ? 'text-[#B91C1C]' : 'text-[#111111]'}`}>
                                    {limit > 0 ? `${currencySymbol}${Math.round(limit).toLocaleString('en-IN')}` : 'সেট নেই'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedPartyId(party.CustomerID);
                                    setActiveTab('create_challan');
                                  }}
                                  className="flex-1 min-h-[44px] px-3 py-2 rounded-md bg-[#0F172A] text-white text-xs font-medium cursor-pointer"
                                >
                                  নতুন চালান করুন
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openPaymentModal(party)}
                                  className="min-h-[44px] px-3 py-2 rounded-md border border-neutral-200/80 bg-white text-xs font-medium text-[#111111] cursor-pointer"
                                >
                                  বকেয়া আদায়
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ============================================================
                  TAB 2: B2B QUICK CHALLAN BUILDER
                 ============================================================ */}
              {activeTab === 'create_challan' && (
                <form onSubmit={handleSubmitChallan} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Left: Party & Product Catalog Picker */}
                  <div className="lg:col-span-5 space-y-4">
                    {/* Party Selector Card */}
                    <div className="bg-white border border-neutral-200/80 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="ws-challan-party" className="text-xs font-semibold text-[#111111]">
                          ১. পাইকারি পার্টি নির্বাচন করুন
                        </label>
                        <button
                          type="button"
                          onClick={openAddPartyForm}
                          className="min-h-[32px] px-2.5 py-1 rounded border border-neutral-200/80 bg-[#FAFAFA] hover:bg-[#F5F5F5] text-[11px] font-medium text-[#111111] flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>নতুন পার্টি</span>
                        </button>
                      </div>

                      <select
                        id="ws-challan-party"
                        value={selectedPartyId}
                        onChange={(e) => {
                          setSelectedPartyId(e.target.value);
                          setChallanErrors((prev) => ({ ...prev, party: '' }));
                        }}
                        aria-invalid={Boolean(challanErrors.party)}
                        aria-describedby={challanErrors.party ? 'ws-challan-party-err' : undefined}
                        className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111] focus:outline-none focus:border-[#0F172A]"
                      >
                        <option value="">-- পাইকারি পার্টি বাছাই করুন --</option>
                        {wholesaleParties.map((p) => {
                          const { shopName } = extractShopAndNotes(p.Notes || '');
                          return (
                            <option key={p.CustomerID || p.Phone} value={p.CustomerID}>
                              {p.CustomerName}
                              {shopName ? ` (${shopName})` : ''} — {p.Phone}
                            </option>
                          );
                        })}
                      </select>
                      <FieldError id="ws-challan-party-err" message={challanErrors.party} />

                      {selectedParty && (
                        <div className="p-3 rounded-md bg-[#FAFAFA] border border-neutral-200/80 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[#525252]">বর্তমান বকেয়া:</span>
                            <span className={selectedPartyCurrentDue > 0 ? 'font-semibold text-[#B91C1C]' : 'font-semibold text-[#15803D]'}>
                              {currencySymbol}{Math.round(selectedPartyCurrentDue).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-[#525252]">ক্রেডিট লিমিট:</span>
                            <span className="font-medium text-[#111111]">
                              {selectedPartyLimit > 0
                                ? `${currencySymbol}${Math.round(selectedPartyLimit).toLocaleString('en-IN')}`
                                : 'নির্ধারিত নেই'}
                            </span>
                          </div>
                          {isOverCreditLimit && (
                            <div className="mt-2 pt-2 border-t border-red-200 text-[#B91C1C] flex items-start gap-1.5 text-[11px] font-medium">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>
                                চালান শেষে বকেয়া {currencySymbol}{Math.round(projectedTotalDue).toLocaleString('en-IN')} হবে, যা ক্রেডিট লিমিটের চেয়ে বেশি!
                              </span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Product Search & Quick Add */}
                    <div className="bg-white border border-neutral-200/80 rounded-lg p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#111111]">২. পণ্য যোগ করুন (দোকান ও গোডাউন স্টক)</span>
                      </div>
                      <div className="relative">
                        <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={catalogSearch}
                          onChange={(e) => setCatalogSearch(e.target.value)}
                          placeholder="পণ্যের নাম, বারকোড বা ক্যাটাগরি..."
                          className="w-full min-h-[44px] sm:min-h-[36px] pl-9 pr-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111] focus:outline-none focus:border-[#0F172A]"
                        />
                      </div>

                      <div className="max-h-[340px] overflow-y-auto divide-y divide-neutral-200/70 border border-neutral-200/80 rounded-md">
                        {searchableCatalog.length === 0 ? (
                          <div className="p-4 text-center text-xs text-[#525252]">কোনো পণ্য পাওয়া যায়নি</div>
                        ) : (
                          searchableCatalog.map((prod) => {
                            const variants = parseSafeVariants(prod.Variants);
                            const shopStock = Number(prod.StockQuantity) || 0;
                            const godownStock = Number(prod.GodownStock) || 0;
                            const wsRate = Number(prod.WholesalePrice) > 0 ? Number(prod.WholesalePrice) : Number(prod.SellingPrice) || 0;

                            return (
                              <div key={prod.ProductID} className="p-2.5 bg-white hover:bg-[#FAFAFA] transition-colors">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-medium text-[#111111] truncate">{prod.ProductName}</div>
                                    <div className="text-[11px] text-[#525252] flex flex-wrap items-center gap-2 mt-0.5">
                                      <span>পাইকারি: {currencySymbol}{wsRate}</span>
                                      <span className={shopStock <= 0 ? 'text-[#B91C1C] font-medium' : 'text-[#15803D]'}>
                                        দোকান: {shopStock} {prod.Unit || 'টি'}
                                      </span>
                                      {godownStock > 0 && (
                                        <span className="text-[#525252]">গোডাউন: {godownStock}</span>
                                      )}
                                    </div>
                                  </div>

                                  {variants.length === 0 && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      {shopStock <= 0 && godownStock > 0 && typeof onOpenStockTransferModal === 'function' ? (
                                        <button
                                          type="button"
                                          onClick={onOpenStockTransferModal}
                                          className="min-h-[32px] px-2 py-1 rounded border border-amber-300 bg-amber-50 text-[#B45309] text-[10px] font-medium flex items-center gap-1 cursor-pointer"
                                        >
                                          <ArrowRightLeft className="w-3 h-3" />
                                          <span>গোডাউন থেকে আনুন</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => addChallanProductLine(prod, null)}
                                          disabled={shopStock <= 0}
                                          className="min-h-[36px] sm:min-h-[30px] px-2.5 py-1 rounded bg-[#0F172A] hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-medium cursor-pointer"
                                        >
                                          + যোগ
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>

                                {variants.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {variants.map((v, vIdx) => {
                                      const vStock = Number(v.StockQuantity) || 0;
                                      const vLabel = [v.Size || v.size, v.Color || v.color].filter(Boolean).join('/') || `#${vIdx + 1}`;
                                      const vRate = Number(v.WholesalePrice) > 0
                                        ? Number(v.WholesalePrice)
                                        : Number(prod.WholesalePrice) > 0
                                          ? Number(prod.WholesalePrice)
                                          : Number(v.SellingPrice || prod.SellingPrice || 0);
                                      return (
                                        <button
                                          key={v.VariantID || vIdx}
                                          type="button"
                                          disabled={vStock <= 0}
                                          onClick={() => addChallanProductLine(prod, v)}
                                          className="min-h-[32px] px-2 py-1 rounded border border-neutral-200/80 bg-[#FAFAFA] hover:bg-neutral-100 disabled:opacity-40 text-[10px] text-[#111111] flex items-center gap-1 cursor-pointer"
                                        >
                                          <span className="font-medium">{vLabel}</span>
                                          <span className="text-[#525252]">({currencySymbol}{vRate} · স্টক:{vStock})</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Challan Items Table & Payment Checkout */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="bg-white border border-neutral-200/80 rounded-lg overflow-hidden">
                      <div className="px-4 py-3 border-b border-neutral-200/80 flex items-center justify-between">
                        <h3 className="text-xs font-semibold text-[#111111]">
                          ৩. চালান আইটেম ও পাইকারি রেট ({challanItems.length})
                        </h3>
                        {challanItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setChallanItems([])}
                            className="text-[11px] font-medium text-[#B91C1C] hover:underline cursor-pointer"
                          >
                            সব সরান
                          </button>
                        )}
                      </div>

                      {challanErrors.items && (
                        <div className="px-4 pt-2">
                          <FieldError message={challanErrors.items} />
                        </div>
                      )}

                      {challanItems.length === 0 ? (
                        <div className="p-6">
                          <EmptyState
                            compact
                            icon={Package}
                            title="চালানে কোনো পণ্য যোগ করা হয়নি"
                            description="বাম দিকের তালিকা থেকে পাইকারি পণ্য ও ভ্যারিয়েন্ট ক্লিক করে যোগ করুন।"
                          />
                        </div>
                      ) : (
                        <>
                          {/* Desktop Lines Table */}
                          <div className="hidden sm:block overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[11px] font-semibold text-[#525252]">
                                  <th className="py-2 px-3">পণ্য</th>
                                  <th className="py-2 px-3 w-28">পরিমাণ</th>
                                  <th className="py-2 px-3 w-32">পাইকারি দর ({currencySymbol})</th>
                                  <th className="py-2 px-3 text-right">মোট</th>
                                  <th className="py-2 px-3 w-10"></th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-neutral-200/70 text-xs">
                                {challanItems.map((it) => {
                                  const lineTotal = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
                                  const overShopStock = (Number(it.quantity) || 0) > it.shopStock;
                                  const belowCost = showCost && it.costPrice > 0 && (Number(it.unitPrice) || 0) < it.costPrice;

                                  return (
                                    <tr key={it.lineKey}>
                                      <td className="py-2.5 px-3">
                                        <div className="font-medium text-[#111111]">{it.productName}</div>
                                        <div className="text-[10px] text-[#525252] flex flex-wrap items-center gap-2 mt-0.5">
                                          <span className={overShopStock ? 'text-[#B91C1C] font-semibold' : ''}>
                                            দোকান স্টক: {it.shopStock} {it.unit}
                                          </span>
                                          {it.godownStock > 0 && (
                                            <span>গোডাউন: {it.godownStock}</span>
                                          )}
                                          {showCost && (
                                            <span>ক্রয়: {formatMaskedCostPrice(it.costPrice, activeUser, currencySymbol)}</span>
                                          )}
                                        </div>
                                        {overShopStock && it.godownStock > 0 && typeof onOpenStockTransferModal === 'function' && (
                                          <button
                                            type="button"
                                            onClick={onOpenStockTransferModal}
                                            className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#B45309] hover:underline cursor-pointer"
                                          >
                                            <ArrowRightLeft className="w-3 h-3" />
                                            <span>গোডাউন থেকে স্টক আনুন</span>
                                          </button>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-3">
                                        <input
                                          type="number"
                                          min="0.1"
                                          step={it.unit === 'গজ' ? '0.25' : '1'}
                                          value={it.quantity}
                                          onChange={(e) => updateChallanLine(it.lineKey, 'quantity', e.target.value)}
                                          className={`w-24 min-h-[36px] px-2 py-1 rounded border text-xs bg-[#FAFAFA] ${
                                            overShopStock ? 'border-[#B91C1C] text-[#B91C1C]' : 'border-neutral-200/80 text-[#111111]'
                                          }`}
                                        />
                                      </td>
                                      <td className="py-2.5 px-3">
                                        <input
                                          type="number"
                                          min="0"
                                          step="any"
                                          value={it.unitPrice}
                                          onChange={(e) => updateChallanLine(it.lineKey, 'unitPrice', e.target.value)}
                                          className={`w-28 min-h-[36px] px-2 py-1 rounded border text-xs bg-[#FAFAFA] ${
                                            belowCost ? 'border-[#B45309] text-[#B45309]' : 'border-neutral-200/80 text-[#111111]'
                                          }`}
                                        />
                                        {belowCost && (
                                          <span className="block text-[10px] text-[#B45309] mt-0.5">ক্রয়মূল্যের নিচে</span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-semibold text-[#111111] whitespace-nowrap">
                                        {currencySymbol}{Math.round(lineTotal).toLocaleString('en-IN')}
                                      </td>
                                      <td className="py-2.5 px-3 text-right">
                                        <button
                                          type="button"
                                          onClick={() => removeChallanLine(it.lineKey)}
                                          aria-label="সরান"
                                          className="p-1.5 text-[#525252] hover:text-[#B91C1C] cursor-pointer"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>

                          {/* Mobile Challan Item Cards */}
                          <div className="sm:hidden divide-y divide-neutral-200/80">
                            {challanItems.map((it) => {
                              const lineTotal = (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0);
                              return (
                                <div key={it.lineKey} className="p-3 space-y-2">
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <div className="text-xs font-semibold text-[#111111]">{it.productName}</div>
                                      <div className="text-[11px] text-[#525252]">দোকান স্টক: {it.shopStock} {it.unit}</div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => removeChallanLine(it.lineKey)}
                                      aria-label="সরান"
                                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#B91C1C] cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="text-[10px] text-[#525252] block mb-0.5">পরিমাণ ({it.unit})</label>
                                      <input
                                        type="number"
                                        min="0.1"
                                        step={it.unit === 'গজ' ? '0.25' : '1'}
                                        value={it.quantity}
                                        onChange={(e) => updateChallanLine(it.lineKey, 'quantity', e.target.value)}
                                        className="w-full min-h-[44px] px-2.5 py-1.5 rounded border border-neutral-200/80 text-xs"
                                      />
                                    </div>
                                    <div>
                                      <label className="text-[10px] text-[#525252] block mb-0.5">দর ({currencySymbol})</label>
                                      <input
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={it.unitPrice}
                                        onChange={(e) => updateChallanLine(it.lineKey, 'unitPrice', e.target.value)}
                                        className="w-full min-h-[44px] px-2.5 py-1.5 rounded border border-neutral-200/80 text-xs"
                                      />
                                    </div>
                                  </div>
                                  <div className="text-right text-xs font-semibold text-[#111111]">
                                    মোট: {currencySymbol}{Math.round(lineTotal).toLocaleString('en-IN')}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Summary & Payment Box */}
                    <div className="bg-white border border-neutral-200/80 rounded-lg p-4 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label htmlFor="ws-challan-discount" className="block text-[11px] font-medium text-[#525252] mb-1">
                            মোট ছাড় ({currencySymbol})
                          </label>
                          <input
                            id="ws-challan-discount"
                            type="number"
                            min="0"
                            value={challanDiscount}
                            onChange={(e) => setChallanDiscount(e.target.value)}
                            placeholder="0"
                            className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                          />
                        </div>

                        <div>
                          <label htmlFor="ws-challan-paid" className="block text-[11px] font-medium text-[#525252] mb-1">
                            নগদ/জমা পরিশোধ ({currencySymbol})
                          </label>
                          <input
                            id="ws-challan-paid"
                            type="number"
                            min="0"
                            value={challanPaidAmount}
                            onChange={(e) => setChallanPaidAmount(e.target.value)}
                            placeholder={String(Math.round(challanGrandTotal))}
                            className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                          />
                        </div>

                        <div>
                          <label htmlFor="ws-challan-method" className="block text-[11px] font-medium text-[#525252] mb-1">
                            পেমেন্ট মাধ্যম
                          </label>
                          <select
                            id="ws-challan-method"
                            value={challanPaymentMethod}
                            onChange={(e) => setChallanPaymentMethod(e.target.value)}
                            className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                          >
                            {PAYMENT_METHOD_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>{opt.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {challanPaymentMethod !== 'Cash' && activeBankAccounts.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="ws-challan-bank" className="block text-[11px] font-medium text-[#525252] mb-1">
                              ব্যাংক / MFS অ্যাকাউন্ট (অটো-ক্রেডিট)
                            </label>
                            <select
                              id="ws-challan-bank"
                              value={challanBankAccountId}
                              onChange={(e) => setChallanBankAccountId(e.target.value)}
                              className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                            >
                              {activeBankAccounts.map((acc) => (
                                <option key={acc.AccountID} value={acc.AccountID}>
                                  {acc.BankName} ({acc.AccountType})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="ws-challan-ref" className="block text-[11px] font-medium text-[#525252] mb-1">
                              ট্রানজ্যাকশন রেফারেন্স / চেক নং
                            </label>
                            <input
                              id="ws-challan-ref"
                              type="text"
                              value={challanTxRef}
                              onChange={(e) => setChallanTxRef(e.target.value)}
                              placeholder="যেমন: TrxID বা চেক নং"
                              className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                            />
                          </div>
                        </div>
                      )}

                      <div>
                        <label htmlFor="ws-challan-notes" className="block text-[11px] font-medium text-[#525252] mb-1">
                          চালান নোট / পরিবহন বিবরণ (ঐচ্ছিক)
                        </label>
                        <input
                          id="ws-challan-notes"
                          type="text"
                          value={challanNotes}
                          onChange={(e) => setChallanNotes(e.target.value)}
                          placeholder="যেমন: সুন্দরবন কুরিয়ার / ট্রাক ভাড়া বা বিশেষ শর্ত..."
                          className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                        />
                      </div>

                      <div className="pt-3 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-4">
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-4">
                            <span className="text-[#525252]">সাব-টোটাল: <strong className="text-[#111111]">{currencySymbol}{Math.round(challanSubtotal).toLocaleString('en-IN')}</strong></span>
                            <span className="text-[#525252]">সর্বমোট বিল: <strong className="text-[#111111] text-sm">{currencySymbol}{Math.round(challanGrandTotal).toLocaleString('en-IN')}</strong></span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-[#15803D]">জমা: <strong>{currencySymbol}{Math.round(numChallanPaid).toLocaleString('en-IN')}</strong></span>
                            <span className={challanDueAmount > 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#525252]'}>
                              নতুন বকেয়া: {currencySymbol}{Math.round(challanDueAmount).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-2 text-xs text-[#525252] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={challanPrintOnSave}
                              onChange={(e) => setChallanPrintOnSave(e.target.checked)}
                              className="w-4 h-4 rounded border-neutral-300"
                            />
                            <span>সেভ করার পর প্রিন্ট / ইনভয়েস দেখুন</span>
                          </label>

                          <button
                            type="submit"
                            disabled={isSubmittingChallan}
                            className="min-h-[44px] sm:min-h-[38px] px-5 py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{isSubmittingChallan ? 'সংরক্ষণ হচ্ছে...' : 'পাইকারি চালান সম্পন্ন করুন'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {/* ============================================================
                  TAB 3: WHOLESALE INVOICES, ORDERS & DUES HISTORY
                 ============================================================ */}
              {activeTab === 'invoices' && (
                <div className="bg-white border border-neutral-200/80 rounded-lg overflow-hidden">
                  <div className="p-4 border-b border-neutral-200/80 flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={invoiceSearch}
                        onChange={(e) => setInvoiceSearch(e.target.value)}
                        placeholder="ইনভয়েস নং, পার্টি বা ফোন..."
                        className="w-full min-h-[44px] sm:min-h-[36px] pl-9 pr-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                      />
                    </div>

                    <select
                      value={invoicePartyFilter}
                      onChange={(e) => setInvoicePartyFilter(e.target.value)}
                      className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                    >
                      <option value="ALL">সকল পার্টি</option>
                      {wholesaleParties.map((p) => (
                        <option key={p.CustomerID || p.Phone} value={p.CustomerID}>
                          {p.CustomerName}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1 bg-[#FAFAFA] border border-neutral-200/80 rounded-md p-1">
                      {[
                        { id: 'all', label: 'সব' },
                        { id: 'due', label: 'বকেয়া/আংশিক' },
                        { id: 'paid', label: 'পরিশোধিত' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setInvoiceDueFilter(f.id)}
                          className={`min-h-[36px] sm:min-h-[28px] px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            invoiceDueFilter === f.id
                              ? 'bg-[#0F172A] text-white'
                              : 'text-[#525252] hover:text-[#111111]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredInvoices.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={FileText}
                        title="কোনো পাইকারি চালান পাওয়া যায়নি"
                        description="নতুন পাইকারি চালান তৈরি করলে সব চালান ও বকেয়ার হিসাব এখানে দেখা যাবে।"
                        actionLabel="নতুন চালান তৈরি করুন"
                        onAction={() => setActiveTab('create_challan')}
                      />
                    </div>
                  ) : (
                    <>
                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[11px] font-semibold text-[#525252]">
                              <th className="py-2.5 px-4">ইনভয়েস নং</th>
                              <th className="py-2.5 px-4">তারিখ</th>
                              <th className="py-2.5 px-4">পার্টি ও মোবাইল</th>
                              <th className="py-2.5 px-4 text-right">মোট বিল</th>
                              <th className="py-2.5 px-4 text-right">জমা</th>
                              <th className="py-2.5 px-4 text-right">বাকি</th>
                              <th className="py-2.5 px-4 text-right">অ্যাকশন</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200/70 text-xs">
                            {filteredInvoices.map((tx) => {
                              const matchedParty = wholesaleParties.find(
                                (p) =>
                                  (tx.customerId && String(p.CustomerID) === String(tx.customerId)) ||
                                  (tx.customerPhone && String(p.Phone).trim() === String(tx.customerPhone).trim())
                              );
                              return (
                                <tr key={tx.id} className="hover:bg-[#FAFAFA]">
                                  <td className="py-3 px-4 font-semibold text-[#111111] whitespace-nowrap">
                                    #{tx.invoiceNo}
                                  </td>
                                  <td className="py-3 px-4 text-[#525252] whitespace-nowrap">
                                    {formatDateShort(tx.timestamp)}
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="font-medium text-[#111111]">{tx.customerName}</div>
                                    {tx.customerPhone && (
                                      <div className="text-[11px] text-[#525252]">{tx.customerPhone}</div>
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right font-semibold text-[#111111] whitespace-nowrap">
                                    {currencySymbol}{Math.round(tx.grandTotal).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-3 px-4 text-right text-[#15803D] whitespace-nowrap">
                                    {currencySymbol}{Math.round(tx.paidAmount).toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    {tx.dueAmount > 0 ? (
                                      <span className="font-semibold text-[#B91C1C]">
                                        {currencySymbol}{Math.round(tx.dueAmount).toLocaleString('en-IN')}
                                      </span>
                                    ) : (
                                      <StatusBadge status="completed" label="পরিশোধিত" />
                                    )}
                                  </td>
                                  <td className="py-3 px-4 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => onOpenInvoice && onOpenInvoice(tx.rawRecord)}
                                        className="min-h-[32px] px-2.5 py-1 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[11px] font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Printer className="w-3 h-3" />
                                        <span>প্রিন্ট</span>
                                      </button>
                                      <ActionMenu
                                        items={[
                                          {
                                            id: 'wa_invoice',
                                            label: 'হোয়াটসঅ্যাপে পাঠান',
                                            icon: MessageCircle,
                                            onClick: () => {
                                              const txt = generateWhatsAppInvoiceText({
                                                invoice: tx.rawRecord,
                                                storeSettings: settings,
                                                currencySymbol,
                                              });
                                              openWhatsAppInvoice(tx.customerPhone, txt);
                                            },
                                          },
                                          {
                                            id: 'collect_due',
                                            label: 'বকেয়া আদায়',
                                            icon: Wallet,
                                            hidden: !matchedParty,
                                            onClick: () => matchedParty && openPaymentModal(matchedParty),
                                          },
                                          {
                                            id: 'open_ledger',
                                            label: 'লেজার দেখুন',
                                            icon: BookOpen,
                                            onClick: () =>
                                              onOpenCustomerLedgerModal &&
                                              onOpenCustomerLedgerModal(
                                                matchedParty || { CustomerName: tx.customerName, Phone: tx.customerPhone }
                                              ),
                                          },
                                        ]}
                                      />
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Cards */}
                      <div className="md:hidden divide-y divide-neutral-200/80">
                        {filteredInvoices.map((tx) => (
                          <div key={tx.id} className="p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold text-[#111111]">
                                  #{tx.invoiceNo} · {tx.customerName}
                                </div>
                                <div className="text-[11px] text-[#525252]">
                                  {formatDateShort(tx.timestamp)} {tx.customerPhone ? `· ${tx.customerPhone}` : ''}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenInvoice && onOpenInvoice(tx.rawRecord)}
                                className="min-h-[44px] px-3 py-1.5 rounded-md border border-neutral-200/80 bg-white text-xs font-medium text-[#111111] flex items-center gap-1 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>রসিদ</span>
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded p-2">
                              <div>
                                <span className="text-[10px] text-[#525252] block">মোট</span>
                                <span className="font-semibold text-[#111111]">{currencySymbol}{Math.round(tx.grandTotal).toLocaleString('en-IN')}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-[#525252] block">জমা</span>
                                <span className="font-semibold text-[#15803D]">{currencySymbol}{Math.round(tx.paidAmount).toLocaleString('en-IN')}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-[#525252] block">বাকি</span>
                                <span className={`font-semibold ${tx.dueAmount > 0 ? 'text-[#B91C1C]' : 'text-[#525252]'}`}>
                                  {currencySymbol}{Math.round(tx.dueAmount).toLocaleString('en-IN')}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ============================================================
                  TAB 4: WHOLESALE PRICE SHEET & BULK MARGIN
                 ============================================================ */}
              {activeTab === 'price_sheet' && (
                <div className="bg-white border border-neutral-200/80 rounded-lg overflow-hidden">
                  <div className="p-4 border-b border-neutral-200/80 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                        <div className="relative flex-1 min-w-[180px] max-w-xs">
                          <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={priceSearch}
                            onChange={(e) => setPriceSearch(e.target.value)}
                            placeholder="পণ্য বা বারকোড খুঁজুন..."
                            className="w-full min-h-[44px] sm:min-h-[36px] pl-9 pr-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                          />
                        </div>

                        <select
                          value={priceCategory}
                          onChange={(e) => setPriceCategory(e.target.value)}
                          className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs text-[#111111]"
                        >
                          {productCategories.map((cat) => (
                            <option key={cat} value={cat}>{cat === 'ALL' ? 'সকল ক্যাটাগরি' : cat}</option>
                          ))}
                        </select>

                        <label className="inline-flex items-center gap-2 text-xs text-[#525252] cursor-pointer min-h-[36px] px-2">
                          <input
                            type="checkbox"
                            checked={onlyMissingWholesale}
                            onChange={(e) => setOnlyMissingWholesale(e.target.checked)}
                            className="w-4 h-4 rounded border-neutral-300"
                          />
                          <span>শুধু যাদের পাইকারি দর নেই</span>
                        </label>
                      </div>

                      {draftPriceCount > 0 && (
                        <button
                          type="button"
                          onClick={handleSaveAllDraftPrices}
                          disabled={isBulkSavingPrices}
                          className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>{isBulkSavingPrices ? 'সেভ হচ্ছে...' : `সব পরিবর্তন সেভ করুন (${draftPriceCount})`}</span>
                        </button>
                      )}
                    </div>

                    {/* Bulk Discount Helper */}
                    <div className="p-3 bg-[#FAFAFA] border border-neutral-200/80 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#525252]">
                        একসাথে ফিল্টারকৃত পণ্যের পাইকারি দর সাজাতে খুচরা মূল্যের উপর % ছাড় প্রিভিউ দিন:
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="relative w-24">
                          <input
                            type="number"
                            min="1"
                            max="89"
                            value={bulkDiscountPct}
                            onChange={(e) => setBulkDiscountPct(e.target.value)}
                            placeholder="যেমন: 15"
                            className="w-full min-h-[36px] pl-2.5 pr-6 py-1 bg-white border border-neutral-200/80 rounded text-xs"
                          />
                          <Percent className="w-3 h-3 text-[#525252] absolute right-2 top-1/2 -translate-y-1/2" />
                        </div>
                        <button
                          type="button"
                          onClick={handleApplyBulkDiscountPreview}
                          className="min-h-[36px] px-3 py-1 rounded border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-xs font-medium text-[#111111] cursor-pointer"
                        >
                          খসড়া দর বসান
                        </button>
                      </div>
                    </div>
                  </div>

                  {filteredPriceProducts.length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={Tags}
                        title="কোনো পণ্য পাওয়া যায়নি"
                        description="সার্চ বা ক্যাটাগরি ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।"
                      />
                    </div>
                  ) : (
                    <>
                      {/* Desktop Price Sheet Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[11px] font-semibold text-[#525252]">
                              <th className="py-2.5 px-4">পণ্য ও ক্যাটাগরি</th>
                              <th className="py-2.5 px-4 text-right">দোকান + গোডাউন স্টক</th>
                              {showCost && <th className="py-2.5 px-4 text-right">ক্রয়মূল্য</th>}
                              <th className="py-2.5 px-4 text-right">খুচরা দর</th>
                              <th className="py-2.5 px-4 w-40">পাইকারি দর ({currencySymbol})</th>
                              {showProfit && <th className="py-2.5 px-4 text-right">মার্জিন</th>}
                              <th className="py-2.5 px-4 text-right">সংরক্ষণ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-neutral-200/70 text-xs">
                            {filteredPriceProducts.map((p) => {
                              const pid = String(p.ProductID);
                              const cost = Number(p.CostPrice) || 0;
                              const sp = Number(p.SellingPrice) || 0;
                              const savedWs = Number(p.WholesalePrice) || 0;
                              const curVal = draftWholesalePrices[pid] !== undefined ? draftWholesalePrices[pid] : (savedWs > 0 ? String(savedWs) : '');
                              const numWs = Number(curVal) || 0;
                              const hasDraft = draftWholesalePrices[pid] !== undefined && Number(draftWholesalePrices[pid]) !== savedWs;
                              const marginPct = cost > 0 && numWs > 0 ? Math.round(((numWs - cost) / cost) * 100) : null;
                              const isSavingRow = Boolean(savingProductIds[pid]);

                              return (
                                <tr key={pid} className="hover:bg-[#FAFAFA]">
                                  <td className="py-2.5 px-4">
                                    <div className="font-medium text-[#111111]">{p.ProductName}</div>
                                    <div className="text-[11px] text-[#525252]">{p.Category || 'সাধারণ'} {p.Barcode ? `· ${p.Barcode}` : ''}</div>
                                  </td>
                                  <td className="py-2.5 px-4 text-right text-[#525252] whitespace-nowrap">
                                    {Number(p.StockQuantity) || 0} + {Number(p.GodownStock) || 0} {p.Unit || 'টি'}
                                  </td>
                                  {showCost && (
                                    <td className="py-2.5 px-4 text-right text-[#525252] whitespace-nowrap">
                                      {formatMaskedCostPrice(cost, activeUser, currencySymbol)}
                                    </td>
                                  )}
                                  <td className="py-2.5 px-4 text-right font-medium text-[#111111] whitespace-nowrap">
                                    {currencySymbol}{sp.toLocaleString('en-IN')}
                                  </td>
                                  <td className="py-2.5 px-4">
                                    <input
                                      type="number"
                                      min="0"
                                      step="any"
                                      value={curVal}
                                      placeholder="সেট নেই"
                                      onChange={(e) =>
                                        setDraftWholesalePrices((prev) => ({
                                          ...prev,
                                          [pid]: e.target.value,
                                        }))
                                      }
                                      className={`w-32 min-h-[34px] px-2.5 py-1 rounded border text-xs bg-white ${
                                        hasDraft ? 'border-[#0F172A] font-semibold' : 'border-neutral-200/80'
                                      }`}
                                    />
                                  </td>
                                  {showProfit && (
                                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                                      {marginPct === null ? (
                                        <span className="text-[#525252]">—</span>
                                      ) : (
                                        <span className={marginPct < 0 ? 'text-[#B91C1C] font-semibold' : 'text-[#15803D] font-medium'}>
                                          {marginPct}%
                                        </span>
                                      )}
                                    </td>
                                  )}
                                  <td className="py-2.5 px-4 text-right">
                                    <button
                                      type="button"
                                      disabled={!hasDraft || isSavingRow}
                                      onClick={() => handleSaveSingleWholesalePrice(p)}
                                      className="min-h-[32px] px-3 py-1 rounded bg-[#0F172A] hover:bg-slate-800 disabled:opacity-35 text-white text-[11px] font-medium cursor-pointer"
                                    >
                                      {isSavingRow ? '...' : 'আপডেট'}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Mobile Price Sheet Cards */}
                      <div className="md:hidden divide-y divide-neutral-200/80">
                        {filteredPriceProducts.map((p) => {
                          const pid = String(p.ProductID);
                          const savedWs = Number(p.WholesalePrice) || 0;
                          const curVal = draftWholesalePrices[pid] !== undefined ? draftWholesalePrices[pid] : (savedWs > 0 ? String(savedWs) : '');
                          const hasDraft = draftWholesalePrices[pid] !== undefined && Number(draftWholesalePrices[pid]) !== savedWs;
                          return (
                            <div key={pid} className="p-4 space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-semibold text-[#111111]">{p.ProductName}</div>
                                  <div className="text-[11px] text-[#525252]">
                                    খুচরা: {currencySymbol}{Number(p.SellingPrice || 0).toLocaleString('en-IN')} · স্টক: {Number(p.StockQuantity || 0) + Number(p.GodownStock || 0)}
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  value={curVal}
                                  placeholder="পাইকারি দর দিন"
                                  onChange={(e) =>
                                    setDraftWholesalePrices((prev) => ({
                                      ...prev,
                                      [pid]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 min-h-[44px] px-3 py-2 rounded border border-neutral-200/80 text-xs"
                                />
                                <button
                                  type="button"
                                  disabled={!hasDraft || Boolean(savingProductIds[pid])}
                                  onClick={() => handleSaveSingleWholesalePrice(p)}
                                  className="min-h-[44px] px-4 py-2 rounded bg-[#0F172A] disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                                >
                                  সেভ
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ============================================================
          SUB-MODAL: ADD / EDIT WHOLESALE PARTY
         ============================================================ */}
      {isPartyFormOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSavePartySubmit}
            className="w-full max-w-md bg-white border border-neutral-200/80 rounded-lg overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-neutral-200/80 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#111111]">
                {editingParty ? 'পাইকারি পার্টি এডিট করুন' : 'নতুন পাইকারি পার্টি যুক্ত করুন'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setIsPartyFormOpen(false);
                  setEditingParty(null);
                }}
                aria-label="বন্ধ করুন"
                className="min-w-[36px] min-h-[36px] rounded hover:bg-[#F5F5F5] flex items-center justify-center text-[#525252] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
              <div>
                <label htmlFor="ws-party-name" className="block text-xs font-medium text-[#111111] mb-1">
                  পার্টি বা ক্রেতার নাম <span className="text-[#E11D48]">*</span>
                </label>
                <input
                  id="ws-party-name"
                  type="text"
                  value={partyForm.customerName}
                  onChange={(e) => {
                    setPartyForm((prev) => ({ ...prev, customerName: e.target.value }));
                    setPartyErrors((prev) => ({ ...prev, customerName: '' }));
                  }}
                  aria-invalid={Boolean(partyErrors.customerName)}
                  aria-describedby={partyErrors.customerName ? 'ws-party-name-err' : undefined}
                  placeholder="যেমন: মো. করিম উদ্দিন"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
                <FieldError id="ws-party-name-err" message={partyErrors.customerName} />
              </div>

              <div>
                <label htmlFor="ws-party-phone" className="block text-xs font-medium text-[#111111] mb-1">
                  মোবাইল নম্বর <span className="text-[#E11D48]">*</span>
                </label>
                <input
                  id="ws-party-phone"
                  type="tel"
                  value={partyForm.phone}
                  onChange={(e) => {
                    setPartyForm((prev) => ({ ...prev, phone: e.target.value }));
                    setPartyErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  aria-invalid={Boolean(partyErrors.phone)}
                  aria-describedby={partyErrors.phone ? 'ws-party-phone-err' : undefined}
                  placeholder="017XXXXXXXX"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
                <FieldError id="ws-party-phone-err" message={partyErrors.phone} />
              </div>

              <div>
                <label htmlFor="ws-party-shop" className="block text-xs font-medium text-[#111111] mb-1">
                  প্রতিষ্ঠান / দোকানের নাম (ঐচ্ছিক)
                </label>
                <input
                  id="ws-party-shop"
                  type="text"
                  value={partyForm.shopName}
                  onChange={(e) => setPartyForm((prev) => ({ ...prev, shopName: e.target.value }))}
                  placeholder="যেমন: নিউ ফ্যাশন হাউস, গাউছিয়া"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
              </div>

              <div>
                <label htmlFor="ws-party-address" className="block text-xs font-medium text-[#111111] mb-1">
                  ঠিকানা (ঐচ্ছিক)
                </label>
                <input
                  id="ws-party-address"
                  type="text"
                  value={partyForm.address}
                  onChange={(e) => setPartyForm((prev) => ({ ...prev, address: e.target.value }))}
                  placeholder="মার্কেট / জেলা"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ws-party-limit" className="block text-xs font-medium text-[#111111] mb-1">
                    ক্রেডিট লিমিট ({currencySymbol})
                  </label>
                  <input
                    id="ws-party-limit"
                    type="number"
                    min="0"
                    value={partyForm.creditLimit}
                    onChange={(e) => {
                      setPartyForm((prev) => ({ ...prev, creditLimit: e.target.value }));
                      setPartyErrors((prev) => ({ ...prev, creditLimit: '' }));
                    }}
                    placeholder="যেমন: 50000"
                    className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                  />
                  <FieldError message={partyErrors.creditLimit} />
                </div>

                {!editingParty && (
                  <div>
                    <label htmlFor="ws-party-due" className="block text-xs font-medium text-[#111111] mb-1">
                      পূর্বের বকেয়া ({currencySymbol})
                    </label>
                    <input
                      id="ws-party-due"
                      type="number"
                      min="0"
                      value={partyForm.openingDue}
                      onChange={(e) => {
                        setPartyForm((prev) => ({ ...prev, openingDue: e.target.value }));
                        setPartyErrors((prev) => ({ ...prev, openingDue: '' }));
                      }}
                      placeholder="0"
                      className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                    />
                    <FieldError message={partyErrors.openingDue} />
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="ws-party-notes" className="block text-xs font-medium text-[#111111] mb-1">
                  অতিরিক্ত নোট (ঐচ্ছিক)
                </label>
                <input
                  id="ws-party-notes"
                  type="text"
                  value={partyForm.extraNotes}
                  onChange={(e) => setPartyForm((prev) => ({ ...prev, extraNotes: e.target.value }))}
                  placeholder="পেমেন্ট শর্ত বা অন্যান্য তথ্য"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
              </div>
            </div>

            <div className="px-4 py-3 bg-[#FAFAFA] border-t border-neutral-200/80 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsPartyFormOpen(false);
                  setEditingParty(null);
                }}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md border border-neutral-200/80 bg-white text-xs font-medium text-[#525252] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSavingParty}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                {isSavingParty ? 'সংরক্ষণ হচ্ছে...' : editingParty ? 'আপডেট করুন' : 'পার্টি সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================
          SUB-MODAL: COLLECT WHOLESALE PARTY PAYMENT
         ============================================================ */}
      {paymentParty && (
        <div
          className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handlePaymentSubmit}
            className="w-full max-w-md bg-white border border-neutral-200/80 rounded-lg overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-neutral-200/80 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#111111]">পাইকারি বকেয়া আদায়</h3>
              <button
                type="button"
                onClick={() => setPaymentParty(null)}
                aria-label="বন্ধ করুন"
                className="min-w-[36px] min-h-[36px] rounded hover:bg-[#F5F5F5] flex items-center justify-center text-[#525252] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="p-3 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs space-y-1">
                <div className="font-semibold text-[#111111]">{paymentParty.CustomerName}</div>
                <div className="text-[#525252]">মোবাইল: {paymentParty.Phone}</div>
                <div className="text-[#B91C1C] font-semibold">
                  বর্তমান বকেয়া: {currencySymbol}{Math.round(Number(paymentParty.CurrentDue) || 0).toLocaleString('en-IN')}
                </div>
              </div>

              <div>
                <label htmlFor="ws-pay-amount" className="block text-xs font-medium text-[#111111] mb-1">
                  আদায়ের পরিমাণ ({currencySymbol}) <span className="text-[#E11D48]">*</span>
                </label>
                <input
                  id="ws-pay-amount"
                  type="number"
                  min="1"
                  step="any"
                  value={payAmount}
                  onChange={(e) => {
                    setPayAmount(e.target.value);
                    setPayError('');
                  }}
                  aria-invalid={Boolean(payError)}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
                <FieldError message={payError} />
              </div>

              <div>
                <label htmlFor="ws-pay-method" className="block text-xs font-medium text-[#111111] mb-1">
                  আদায়ের মাধ্যম
                </label>
                <select
                  id="ws-pay-method"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                >
                  {PAYMENT_METHOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              {payMethod !== 'Cash' && activeBankAccounts.length > 0 && (
                <div>
                  <label htmlFor="ws-pay-bank" className="block text-xs font-medium text-[#111111] mb-1">
                    ব্যাংক / MFS অ্যাকাউন্ট নির্বাচন
                  </label>
                  <select
                    id="ws-pay-bank"
                    value={payBankAccountId}
                    onChange={(e) => setPayBankAccountId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                  >
                    {activeBankAccounts.map((acc) => (
                      <option key={acc.AccountID} value={acc.AccountID}>
                        {acc.BankName} ({acc.AccountType})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="ws-pay-notes" className="block text-xs font-medium text-[#111111] mb-1">
                  নোট / রসিদ নং (ঐচ্ছিক)
                </label>
                <input
                  id="ws-pay-notes"
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="যেমন: ব্যাংক জমা বা চেক নম্বর"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs"
                />
              </div>
            </div>

            <div className="px-4 py-3 bg-[#FAFAFA] border-t border-neutral-200/80 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPaymentParty(null)}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md border border-neutral-200/80 bg-white text-xs font-medium text-[#525252] cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={isSavingPayment}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                {isSavingPayment ? 'সংরক্ষণ হচ্ছে...' : 'জমা নিশ্চিত করুন'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
