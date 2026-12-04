import React, { useState, useMemo, useEffect } from 'react';
import { getFriendlyErrorMessage } from '../utils/uxFeedback';
import { EmptyState } from './ui';
import {
  X,
  Search,
  DollarSign,
  TrendingUp,
  Phone,
  MessageCircle,
  MessageSquare,
  Printer,
  CheckCircle2,
  User,
  MapPin,
  FileText,
  Banknote,
  ShieldAlert,
  RefreshCw,
  PlusCircle,
  Edit3,
  Download,
  SlidersHorizontal,
  Trash2,
  Package,
  Scissors
} from 'lucide-react';
import {
  isFabricProduct,
  isFabricUnit,
  calculateTotalYards,
  formatFabricQuantity,
} from '../utils/fabricUtils';
import { askConfirm } from '../utils/uxFeedback';

const ENTRY_TYPE_LABELS = {
  Payment: 'পরিশোধ',
  Sale: 'বাকি বিক্রয়',
  OpeningDue: 'পূর্বের জের',
  Adjustment: 'সমন্বয় / মওকুফ',
};

const parseLedgerItems = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const parseProductVariants = (product) => {
  if (!product) return [];
  let raw = [];
  if (Array.isArray(product.Variants) && product.Variants.length > 0) {
    raw = product.Variants;
  } else if (Array.isArray(product.variants) && product.variants.length > 0) {
    raw = product.variants;
  } else if (typeof product.VariantsJSON === 'string' && product.VariantsJSON.trim()) {
    try { raw = JSON.parse(product.VariantsJSON); } catch { raw = []; }
  } else if (typeof product.variantsJSON === 'string' && product.variantsJSON.trim()) {
    try { raw = JSON.parse(product.variantsJSON); } catch { raw = []; }
  }
  if (!Array.isArray(raw)) return [];
  return raw.filter((v) => v && String(v.Status || 'Active').toLowerCase() !== 'inactive');
};

const formatVariantDisplay = (v) => {
  if (!v) return '';
  if (v.VariantName && String(v.VariantName).trim()) return String(v.VariantName).trim();
  if (v.Attributes && typeof v.Attributes === 'object') {
    const entries = Object.entries(v.Attributes).filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '');
    if (entries.length > 0) {
      return entries.map(([key, val]) => {
        const k = key.toLowerCase();
        const label = k === 'color' ? 'রং' : k === 'size' ? 'সাইজ' : k === 'weight' ? 'ওজন' : key;
        return `${label}: ${val}`;
      }).join(' | ');
    }
  }
  return String(v.Color || v.Size || v.VariantID || v.variantId || '');
};

const createEmptyDueItemRow = () => ({
  rowId: `DUE-ROW-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  productId: '',
  variantId: '',
  variantName: '',
  searchTerm: '',
  goj: '1',
  gira: '0',
  qty: '1',
  unitPrice: '',
});

export default function CustomerLedgerModal({
  isOpen,
  onClose,
  embedded = false,
  customers = [],
  customerLedger = [],
  products = [],
  orders = [],
  salesHistory = [],
  bankAccounts = [],
  settings = {},
  activeUser = null,
  onRecordPayment,
  onAddCustomerDue,
  onUpdateCreditLimit,
  onSendSms,
  initialSearchQuery = '',
  currencySymbol = '৳',
  showToast
}) {
  const [activeTab, setActiveTab] = useState('due'); // 'due' | 'all' | 'transactions'
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '');
  const [entryTypeFilter, setEntryTypeFilter] = useState('ALL'); // 'ALL' | 'Sale' | 'OpeningDue' | 'Payment' | 'Adjustment'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedCustomerForPayment, setSelectedCustomerForPayment] = useState(null);
  const [selectedCustomerForStatement, setSelectedCustomerForStatement] = useState(null);
  const [selectedCustomerForLimit, setSelectedCustomerForLimit] = useState(null);
  const [selectedCustomerForAdjust, setSelectedCustomerForAdjust] = useState(null);
  const [isAddDueModalOpen, setIsAddDueModalOpen] = useState(false);
  const [printedReceiptData, setPrintedReceiptData] = useState(null);

  // পেমেন্ট কালেকশন ফর্ম স্টেট
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [selectedBankAccountId, setSelectedBankAccountId] = useState('');
  const [trxId, setTrxId] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedRefMemo, setSelectedRefMemo] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);

  // নতুন ম্যানুয়াল বাকি / পূর্বের জের ফর্ম স্টেট
  const [dueCustomerMode, setDueCustomerMode] = useState('existing'); // 'existing' | 'new'
  const [dueInputMode, setDueInputMode] = useState('direct'); // 'direct' | 'items'
  const [dueTargetCustomerId, setDueTargetCustomerId] = useState('');
  const [dueNewCustName, setDueNewCustName] = useState('');
  const [dueNewCustPhone, setDueNewCustPhone] = useState('');
  const [dueNewCustAddress, setDueNewCustAddress] = useState('');
  const [dueEntryType, setDueEntryType] = useState('OpeningDue'); // 'OpeningDue' | 'Sale'
  const [deductStock, setDeductStock] = useState(false);
  const [dueAmountInput, setDueAmountInput] = useState('');
  const [dueItems, setDueItems] = useState(() => [createEmptyDueItemRow()]);
  const [openProductPickerRowId, setOpenProductPickerRowId] = useState(null);
  const [duePaidInput, setDuePaidInput] = useState('');
  const [duePaidMethod, setDuePaidMethod] = useState('Cash');
  const [duePaidBankAccountId, setDuePaidBankAccountId] = useState('');
  const [duePaidTrxId, setDuePaidTrxId] = useState('');
  const [dueInvoiceRef, setDueInvoiceRef] = useState('');
  const [dueNotesInput, setDueNotesInput] = useState('');
  const [isSubmittingDue, setIsSubmittingDue] = useState(false);

  const safeProducts = useMemo(() => (Array.isArray(products) ? products : []), [products]);
  const activeBankAccounts = useMemo(() => {
    const raw = Array.isArray(bankAccounts) ? bankAccounts : [];
    const active = raw.filter((a) => a && a.Status !== 'Inactive');
    return active.length > 0 ? active : raw;
  }, [bankAccounts]);

  const pickDefaultBankAccountId = (method, list) => {
    if (!Array.isArray(list) || list.length === 0) return '';
    const m = String(method || '').toLowerCase();
    const isMfs = m.includes('bkash') || m.includes('nagad') || m.includes('rocket');
    const matched = list.find((a) =>
      isMfs
        ? (a.AccountType === 'MFS Merchant' || String(a.BankName || '').toLowerCase().includes(m))
        : (a.AccountType === 'Current' || a.AccountType === 'Savings')
    ) || list[0];
    return matched?.AccountID || '';
  };

  useEffect(() => {
    if (paymentMethod === 'Cash') return;
    const stillValid = activeBankAccounts.some((a) => a.AccountID === selectedBankAccountId);
    if (!selectedBankAccountId || !stillValid) {
      setSelectedBankAccountId(pickDefaultBankAccountId(paymentMethod, activeBankAccounts));
    }
  }, [paymentMethod, activeBankAccounts, selectedBankAccountId]);

  useEffect(() => {
    if (duePaidMethod === 'Cash') return;
    const stillValid = activeBankAccounts.some((a) => a.AccountID === duePaidBankAccountId);
    if (!duePaidBankAccountId || !stillValid) {
      setDuePaidBankAccountId(pickDefaultBankAccountId(duePaidMethod, activeBankAccounts));
    }
  }, [duePaidMethod, activeBankAccounts, duePaidBankAccountId]);

  // বাইরে ক্লিক করলে প্রোডাক্ট সার্চ ড্রপডাউন স্বয়ংক্রিয়ভাবে বন্ধ হওয়া
  useEffect(() => {
    if (!openProductPickerRowId) return;
    const handleDocMouseDown = (e) => {
      const wrapper = e.target?.closest?.('[data-picker-row]');
      if (!wrapper || wrapper.getAttribute('data-picker-row') !== openProductPickerRowId) {
        setOpenProductPickerRowId(null);
      }
    };
    document.addEventListener('mousedown', handleDocMouseDown);
    return () => document.removeEventListener('mousedown', handleDocMouseDown);
  }, [openProductPickerRowId]);

  const selectedDueCustomerObj = useMemo(() => {
    if (dueCustomerMode !== 'existing' || !dueTargetCustomerId) return null;
    return (customers || []).find((c) => String(c.CustomerID) === String(dueTargetCustomerId)) || null;
  }, [customers, dueCustomerMode, dueTargetCustomerId]);

  const isWholesaleDueCustomer =
    String(selectedDueCustomerObj?.CustomerType || '').trim().toLowerCase() === 'wholesale';

  const itemizedPreviewRows = useMemo(() => {
    const baseRows = dueItems.map((row) => {
      const product = safeProducts.find((p) => String(p.ProductID) === String(row.productId)) || null;
      const variants = parseProductVariants(product);
      const hasVariants = variants.length > 0;
      const selectedVariant = hasVariants
        ? (variants.find((v) => String(v.VariantID || v.variantId || '').trim() === String(row.variantId || '').trim()) || null)
        : null;
      const isFabric = product ? (isFabricProduct(product) || isFabricUnit(product.Unit)) : false;
      const quantity = product
        ? (isFabric ? calculateTotalYards(row.goj, row.gira) : Math.max(0, Number(row.qty) || 0))
        : 0;
      const defaultPrice = (() => {
        if (isWholesaleDueCustomer) {
          if (selectedVariant && Number(selectedVariant.WholesalePrice) > 0) return Number(selectedVariant.WholesalePrice);
          if (product && Number(product.WholesalePrice) > 0) return Number(product.WholesalePrice);
        }
        return selectedVariant && selectedVariant.SellingPrice !== undefined && Number(selectedVariant.SellingPrice) > 0
          ? Number(selectedVariant.SellingPrice)
          : (product ? Number(product.SellingPrice) || 0 : 0);
      })();
      const unitPrice = row.unitPrice !== ''
        ? Math.max(0, Number(row.unitPrice) || 0)
        : Math.max(0, defaultPrice);
      const lineTotal = Math.round(quantity * unitPrice * 100) / 100;
      const availableStock = selectedVariant
        ? Math.max(0, Number(selectedVariant.StockQuantity) || 0)
        : (product ? Math.max(0, Number(product.StockQuantity) || 0) : 0);
      return {
        row,
        product,
        variants,
        hasVariants,
        selectedVariant,
        isFabric,
        quantity,
        unitPrice,
        lineTotal,
        availableStock,
      };
    });

    // একই পণ্য বা ভ্যারিয়েন্ট একাধিক রো-তে থাকলে মোট চাহিদা (aggregate) হিসাব
    const productDemandMap = {};
    const variantDemandMap = {};
    baseRows.forEach((r) => {
      if (!r.product || r.quantity <= 0) return;
      const pid = String(r.product.ProductID);
      productDemandMap[pid] = (productDemandMap[pid] || 0) + r.quantity;
      if (r.selectedVariant) {
        const vid = String(r.selectedVariant.VariantID || r.selectedVariant.variantId || '').trim();
        const vKey = `${pid}::${vid}`;
        variantDemandMap[vKey] = (variantDemandMap[vKey] || 0) + r.quantity;
      }
    });

    return baseRows.map((r) => {
      let totalDemand = r.quantity;
      if (r.product) {
        const pid = String(r.product.ProductID);
        if (r.selectedVariant) {
          const vid = String(r.selectedVariant.VariantID || r.selectedVariant.variantId || '').trim();
          totalDemand = variantDemandMap[`${pid}::${vid}`] || r.quantity;
        } else {
          totalDemand = productDemandMap[pid] || r.quantity;
        }
      }
      const productTotalStock = r.product ? Math.max(0, Number(r.product.StockQuantity) || 0) : 0;
      const prodDemand = r.product ? (productDemandMap[String(r.product.ProductID)] || r.quantity) : 0;
      const isStockInsufficient = Boolean(
        deductStock &&
        r.product &&
        (totalDemand > r.availableStock || prodDemand > productTotalStock)
      );
      return {
        ...r,
        totalDemand,
        isStockInsufficient,
      };
    });
  }, [dueItems, safeProducts, deductStock]);

  const itemizedTotalBill = useMemo(() => {
    const sum = itemizedPreviewRows.reduce((acc, r) => acc + (r.product ? r.lineTotal : 0), 0);
    return Math.round(sum * 100) / 100;
  }, [itemizedPreviewRows]);

  const parsedDuePaidAmount = useMemo(() => {
    if (dueInputMode !== 'items') return 0;
    const val = Number(duePaidInput);
    return isNaN(val) || val < 0 ? 0 : Math.round(val * 100) / 100;
  }, [dueInputMode, duePaidInput]);

  const computedNetDue = useMemo(() => {
    if (dueInputMode !== 'items') return Number(dueAmountInput) || 0;
    return Math.round((itemizedTotalBill - parsedDuePaidAmount) * 100) / 100;
  }, [dueInputMode, dueAmountInput, itemizedTotalBill, parsedDuePaidAmount]);

  const handleDueEntryTypeChange = (nextType) => {
    setDueEntryType(nextType);
    setDeductStock(nextType === 'Sale');
  };

  const resetAddDueForm = () => {
    setDueInputMode('direct');
    setDueEntryType('OpeningDue');
    setDeductStock(false);
    setDueAmountInput('');
    setDueItems([createEmptyDueItemRow()]);
    setOpenProductPickerRowId(null);
    setDuePaidInput('');
    setDuePaidMethod('Cash');
    setDuePaidTrxId('');
    setDueInvoiceRef('');
    setDueNotesInput('');
    setDueNewCustName('');
    setDueNewCustPhone('');
    setDueNewCustAddress('');
  };

  // বকেয়া সমন্বয় / মওকুফ ফর্ম স্টেট
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false);

  // ক্রেডিট লিমিট ফর্ম স্টেট
  const [newCreditLimit, setNewCreditLimit] = useState('');
  const [isUpdatingLimit, setIsUpdatingLimit] = useState(false);

  // প্রি-ফিলড সার্চ (CustomersModal থেকে নির্দিষ্ট গ্রাহক ক্লিক করে আসলে)
  useEffect(() => {
    if ((isOpen || embedded) && initialSearchQuery) {
      setSearchQuery(initialSearchQuery);
      setActiveTab('all');
    }
  }, [isOpen, embedded, initialSearchQuery]);

  // Escape চাপলে খোলা সাব-মডাল বন্ধ হওয়া
  useEffect(() => {
    if (!isOpen && !embedded) return;
    const handleEsc = (e) => {
      if (e.key !== 'Escape') return;
      if (printedReceiptData) {
        setPrintedReceiptData(null);
      } else if (selectedCustomerForStatement) {
        setSelectedCustomerForStatement(null);
      } else if (selectedCustomerForPayment) {
        setSelectedCustomerForPayment(null);
      } else if (selectedCustomerForLimit) {
        setSelectedCustomerForLimit(null);
      } else if (selectedCustomerForAdjust) {
        setSelectedCustomerForAdjust(null);
      } else if (isAddDueModalOpen) {
        setIsAddDueModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [
    isOpen,
    embedded,
    printedReceiptData,
    selectedCustomerForStatement,
    selectedCustomerForPayment,
    selectedCustomerForLimit,
    selectedCustomerForAdjust,
    isAddDueModalOpen,
  ]);

  // ১. ড্যাশবোর্ড সারসংক্ষেপ মেট্রিক্স
  const metrics = useMemo(() => {
    let totalDue = 0;
    let dueCustomersCount = 0;
    let limitExceededCount = 0;

    const safeCustomers = Array.isArray(customers) ? customers : [];
    safeCustomers.forEach(c => {
      if (!c) return;
      const due = Number(c.CurrentDue || 0);
      const limit = Number(c.CreditLimit || 0);
      if (due > 0) {
        totalDue += due;
        dueCustomersCount++;
        if (limit > 0 && due > limit) {
          limitExceededCount++;
        }
      }
    });

    // চলতি মাসের আদায় (Current Month Collected)
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    let monthCollected = 0;

    const safeLedger = Array.isArray(customerLedger) ? customerLedger : [];
    safeLedger.forEach(tx => {
      if (tx && tx.EntryType === 'Payment' && Number(tx.Credit || 0) > 0) {
        const txDate = new Date(tx.Timestamp);
        if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
          monthCollected += Number(tx.Credit || 0);
        }
      }
    });

    return {
      totalDue,
      dueCustomersCount,
      limitExceededCount,
      monthCollected
    };
  }, [customers, customerLedger]);

  // ২. ফিল্টারকৃত কাস্টমার তালিকা
  const filteredCustomers = useMemo(() => {
    const safeCustomers = Array.isArray(customers) ? customers : [];
    return safeCustomers.filter(c => {
      if (!c) return false;
      const due = Number(c.CurrentDue || 0);
      if (activeTab === 'due' && due <= 0) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (c.CustomerName && String(c.CustomerName).toLowerCase().includes(q)) ||
        (c.Phone && String(c.Phone).includes(q)) ||
        (c.Address && String(c.Address).toLowerCase().includes(q)) ||
        (c.CustomerID && String(c.CustomerID).toLowerCase().includes(q))
      );
    }).sort((a, b) => Number(b?.CurrentDue || 0) - Number(a?.CurrentDue || 0));
  }, [customers, activeTab, searchQuery]);

  // ৩. ফিল্টারকৃত লেজার ট্রানজেকশন তালিকা (সার্চ + EntryType + তারিখ রেঞ্জ)
  const matchesDateRange = (ts) => {
    if (!startDate && !endDate) return true;
    const d = new Date(ts);
    if (isNaN(d.getTime())) return true;
    const dayStr = d.toISOString().slice(0, 10);
    if (startDate && dayStr < startDate) return false;
    if (endDate && dayStr > endDate) return false;
    return true;
  };

  const filteredTransactions = useMemo(() => {
    const safeLedger = Array.isArray(customerLedger) ? customerLedger : [];
    return safeLedger.filter(tx => {
      if (!tx) return false;
      if (entryTypeFilter !== 'ALL' && tx.EntryType !== entryTypeFilter) return false;
      if (!matchesDateRange(tx.Timestamp)) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      return (
        (tx.CustomerName && String(tx.CustomerName).toLowerCase().includes(q)) ||
        (tx.CustomerPhone && String(tx.CustomerPhone).includes(q)) ||
        (tx.OrderID && String(tx.OrderID).toLowerCase().includes(q)) ||
        (tx.InvoiceNo && String(tx.InvoiceNo).toLowerCase().includes(q)) ||
        (tx.TrxID && String(tx.TrxID).toLowerCase().includes(q))
      );
    });
  }, [customerLedger, searchQuery, entryTypeFilter, startDate, endDate]);

  // নির্বাচিত গ্রাহকের বকেয়া অর্ডার ও ইনভয়েস তালিকা (Collect Payment লিংকিং-এর জন্য)
  const unpaidRefsForSelectedCustomer = useMemo(() => {
    if (!selectedCustomerForPayment) return [];
    const cPhone = String(selectedCustomerForPayment.Phone || '').trim();
    const cName = String(selectedCustomerForPayment.CustomerName || '').trim().toLowerCase();
    const list = [];
    const seen = new Set();

    (Array.isArray(orders) ? orders : []).forEach((o) => {
      const due = Number(o?.DueAmount || 0);
      if (due <= 0) return;
      const matchPhone = cPhone && String(o.CustomerPhone || '').trim() === cPhone;
      const matchName = cName && String(o.CustomerName || '').trim().toLowerCase() === cName;
      if (matchPhone || matchName) {
        const refId = String(o.OrderID || o.OrderNumber || '').trim();
        if (refId && !seen.has(refId)) {
          seen.add(refId);
          list.push({ type: 'order', id: refId, invoiceNo: o.OrderNumber || refId, due, date: o.CreatedAt || o.OrderDate });
        }
      }
    });

    (Array.isArray(salesHistory) ? salesHistory : []).forEach((s) => {
      const due = Number(s?.dueAmount || 0);
      if (due <= 0) return;
      const matchPhone = cPhone && String(s.customerPhone || '').trim() === cPhone;
      const matchName = cName && String(s.customerName || '').trim().toLowerCase() === cName;
      if (matchPhone || matchName) {
        const inv = String(s.invoiceNo || s.InvoiceNumber || s.id || '').trim();
        if (inv && !seen.has(inv)) {
          seen.add(inv);
          list.push({ type: 'sale', id: inv, invoiceNo: inv, due, date: s.timestamp || s.date });
        }
      }
    });

    return list;
  }, [selectedCustomerForPayment, orders, salesHistory]);

  // নির্বাচিত কাস্টমারের খতিয়ান স্টেটমেন্ট তালিকা
  const statementTransactions = useMemo(() => {
    if (!selectedCustomerForStatement) return [];
    return (Array.isArray(customerLedger) ? customerLedger : []).filter((tx) => {
      if (!tx) return false;
      const matchId =
        tx.CustomerID &&
        selectedCustomerForStatement.CustomerID &&
        String(tx.CustomerID).trim() === String(selectedCustomerForStatement.CustomerID).trim();
      const matchPhone =
        tx.CustomerPhone &&
        selectedCustomerForStatement.Phone &&
        String(tx.CustomerPhone).trim() === String(selectedCustomerForStatement.Phone).trim();
      if (!matchId && !matchPhone) return false;
      if (entryTypeFilter !== 'ALL' && tx.EntryType !== entryTypeFilter) return false;
      if (!matchesDateRange(tx.Timestamp)) return false;
      return true;
    });
  }, [customerLedger, selectedCustomerForStatement, entryTypeFilter, startDate, endDate]);

  // CSV এক্সপোর্ট হেল্পার
  const handleExportLedgerCSV = (rows, filenamePrefix = 'Customer_Ledger') => {
    if (!rows || rows.length === 0) {
      if (showToast) showToast('এক্সপোর্ট করার মতো কোনো লেনদেন নেই।', 'warning');
      return;
    }
    const headers = [
      'LedgerID',
      'Date',
      'CustomerName',
      'Phone',
      'Order/Invoice',
      'Type',
      'Debit (Due)',
      'Credit (Paid)',
      'Balance',
      'Method',
      'TrxID',
      'Collector',
      'Notes',
      'Items',
    ];
    const csvRows = rows.map((tx) => {
      const itemsList = parseLedgerItems(tx.ItemsJSON);
      const itemsText = itemsList
        .map((it) => {
          const vLabel = it.variantName ? ` (${it.variantName})` : '';
          const qtyLabel = it.isFabric
            ? formatFabricQuantity(it.quantity, it.unit || 'গজ', false)
            : `${it.quantity} ${it.unit || 'Pcs'}`;
          return `${it.productName}${vLabel} - ${qtyLabel} x ${Number(it.sellingPrice || 0)}`;
        })
        .join(' | ');
      return [
        `"${tx.LedgerID || ''}"`,
        `"${new Date(tx.Timestamp).toLocaleString('en-GB')}"`,
        `"${String(tx.CustomerName || '').replace(/"/g, '""')}"`,
        `"${tx.CustomerPhone || ''}"`,
        `"${tx.OrderID || tx.InvoiceNo || ''}"`,
        `"${tx.EntryType || ''}"`,
        Number(tx.Debit || 0),
        Number(tx.Credit || 0),
        Number(tx.Balance || 0),
        `"${tx.PaymentMethod || ''}"`,
        `"${tx.TrxID || ''}"`,
        `"${tx.CollectedBy || ''}"`,
        `"${String(tx.Notes || '').replace(/"/g, '""')}"`,
        `"${itemsText.replace(/"/g, '""')}"`,
      ].join(',');
    });
    const content = '\uFEFF' + [headers.join(','), ...csvRows].join('\r\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenamePrefix}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // পেমেন্ট সাবমিট হ্যান্ডলার
  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomerForPayment) return;
    const amt = Number(paymentAmount);
    if (isNaN(amt) || amt <= 0) {
      if (showToast) showToast('সঠিক টাকার পরিমাণ প্রদান করুন।', 'warning');
      return;
    }

    const matchedRef = unpaidRefsForSelectedCustomer.find((r) => r.id === selectedRefMemo);

    setIsSubmittingPayment(true);
    try {
      if (onRecordPayment) {
        const res = await onRecordPayment({
          customerId: selectedCustomerForPayment.CustomerID,
          customerName: selectedCustomerForPayment.CustomerName,
          customerPhone: selectedCustomerForPayment.Phone,
          orderId: matchedRef?.type === 'order' ? matchedRef.id : matchedRef?.id || '',
          invoiceNo: matchedRef?.invoiceNo || '',
          amount: amt,
          paymentMethod: paymentMethod,
          bankAccountId: paymentMethod !== 'Cash' ? selectedBankAccountId : '',
          trxId: trxId.trim(),
          notes:
            notes.trim() ||
            (matchedRef ? `মেমো #${matchedRef.invoiceNo || matchedRef.id} পরিশোধ` : ''),
          collectedBy: activeUser?.FullName || activeUser?.Email || 'Admin'
        });

        if (res && res.success) {
          setPrintedReceiptData({
            receiptNo: res.data?.ledgerId || res.data?.LedgerID || `REC-${Date.now()}`,
            timestamp: new Date().toISOString(),
            customerName: selectedCustomerForPayment.CustomerName,
            customerPhone: selectedCustomerForPayment.Phone,
            customerAddress: selectedCustomerForPayment.Address,
            amount: amt,
            paymentMethod: paymentMethod,
            trxId: trxId.trim(),
            notes: notes.trim(),
            previousDue: Number(selectedCustomerForPayment.CurrentDue || 0),
            currentDue: Math.max(0, Number(selectedCustomerForPayment.CurrentDue || 0) - amt),
            collectedBy: activeUser?.FullName || 'Admin'
          });
          setSelectedCustomerForPayment(null);
          setPaymentAmount('');
          setTrxId('');
          setNotes('');
          setSelectedRefMemo('');
        } else {
          if (showToast) showToast(res?.message || 'বকেয়া পরিশোধ সম্পন্ন করা যায়নি।', 'error');
        }
      }
    } catch (err) {
      if (showToast) showToast(getFriendlyErrorMessage(err, 'বকেয়া আদায় সংরক্ষণ করা যায়নি।'), 'error');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  // ম্যানুয়াল বাকি / পূর্বের জের / পণ্যভিত্তিক বাকি সাবমিট হ্যান্ডলার
  const handleAddDueSubmit = async (e) => {
    e.preventDefault();

    let payload = {
      entryType: dueEntryType,
      invoiceNo: dueInvoiceRef.trim(),
      orderId: dueInvoiceRef.trim(),
      notes: dueNotesInput.trim(),
      collectedBy: activeUser?.FullName || activeUser?.Email || 'Admin',
      deductStock: false,
      paidAmount: 0,
      paymentMethod: 'Due',
    };

    if (dueInputMode === 'items') {
      const selectedRows = itemizedPreviewRows.filter((r) => Boolean(r.product));
      if (selectedRows.length === 0) {
        if (showToast) showToast('কমপক্ষে একটি ইনভেন্টরি পণ্য নির্বাচন করুন।', 'warning');
        return;
      }

      for (const r of selectedRows) {
        if (r.hasVariants && !r.selectedVariant) {
          if (showToast) showToast(`'${r.product.ProductName}'-এর একটি ভ্যারিয়েন্ট নির্বাচন করুন।`, 'warning');
          return;
        }
        if (r.quantity <= 0) {
          if (showToast) showToast(`'${r.product.ProductName}'-এর সঠিক পরিমাণ দিন।`, 'warning');
          return;
        }
        if (r.unitPrice < 0) {
          if (showToast) showToast(`'${r.product.ProductName}'-এর সঠিক বিক্রয়মূল্য দিন।`, 'warning');
          return;
        }
        if (deductStock && r.isStockInsufficient) {
          const stockTxt = r.isFabric
            ? formatFabricQuantity(r.availableStock, r.product.Unit || 'গজ')
            : `${r.availableStock} ${r.product.Unit || 'Pcs'}`;
          const nameTxt = r.selectedVariant
            ? `${r.product.ProductName} (${formatVariantDisplay(r.selectedVariant)})`
            : r.product.ProductName;
          if (showToast) showToast(`'${nameTxt}'-এর পর্যাপ্ত স্টক নেই! বর্তমান মজুদ: ${stockTxt}`, 'error');
          return;
        }
      }

      if (parsedDuePaidAmount > itemizedTotalBill) {
        if (showToast) showToast('নগদ জমা মোট পণ্যের বিলের চেয়ে বেশি হতে পারবে না।', 'warning');
        return;
      }

      if (computedNetDue <= 0) {
        if (showToast) showToast('নিট বাকি ০ টাকার বেশি হতে হবে (নগদ জমা মোট বিলের চেয়ে কম দিন)।', 'warning');
        return;
      }

      const sanitizedItems = selectedRows.map((r) => ({
        productId: r.product.ProductID,
        productName: r.product.ProductName,
        variantId: r.selectedVariant ? String(r.selectedVariant.VariantID || r.selectedVariant.variantId || '').trim() : '',
        variantName: r.selectedVariant ? formatVariantDisplay(r.selectedVariant) : '',
        unit: r.product.Unit || 'Pcs',
        isFabric: r.isFabric,
        goj: r.isFabric ? Math.max(0, parseInt(r.row.goj, 10) || 0) : 0,
        gira: r.isFabric ? Math.max(0, parseInt(r.row.gira, 10) || 0) : 0,
        quantity: r.quantity,
        sellingPrice: r.unitPrice,
        total: r.lineTotal,
      }));

      payload = {
        ...payload,
        amount: computedNetDue,
        totalBill: itemizedTotalBill,
        paidAmount: parsedDuePaidAmount,
        paymentMethod: parsedDuePaidAmount > 0 ? duePaidMethod : 'Due',
        bankAccountId: parsedDuePaidAmount > 0 && duePaidMethod !== 'Cash' ? duePaidBankAccountId : '',
        trxId: parsedDuePaidAmount > 0 ? duePaidTrxId.trim() : '',
        deductStock: Boolean(deductStock),
        items: sanitizedItems,
      };
    } else {
      const amt = Number(dueAmountInput);
      if (isNaN(amt) || amt <= 0) {
        if (showToast) showToast('সঠিক বকেয়া টাকার পরিমাণ দিন।', 'warning');
        return;
      }
      payload = {
        ...payload,
        amount: amt,
        totalBill: amt,
      };
    }

    if (dueCustomerMode === 'existing') {
      const cust = (customers || []).find((c) => String(c.CustomerID) === String(dueTargetCustomerId));
      if (!cust) {
        if (showToast) showToast('অনুগ্রহ করে একজন গ্রাহক নির্বাচন করুন।', 'warning');
        return;
      }
      payload = {
        ...payload,
        customerId: cust.CustomerID,
        customerName: cust.CustomerName,
        customerPhone: cust.Phone,
        customerAddress: cust.Address || '',
      };
    } else {
      if (!dueNewCustName.trim() || !dueNewCustPhone.trim()) {
        if (showToast) showToast('নতুন গ্রাহকের নাম এবং মোবাইল নম্বর আবশ্যক।', 'warning');
        return;
      }
      payload = {
        ...payload,
        customerName: dueNewCustName.trim(),
        customerPhone: dueNewCustPhone.trim(),
        customerAddress: dueNewCustAddress.trim(),
      };
    }

    setIsSubmittingDue(true);
    try {
      if (onAddCustomerDue) {
        const res = await onAddCustomerDue(payload);
        if (res && res.success) {
          setIsAddDueModalOpen(false);
          resetAddDueForm();
        }
      }
    } finally {
      setIsSubmittingDue(false);
    }
  };

  // বকেয়া সমন্বয় / মওকুফ সাবমিট হ্যান্ডলার
  const handleAdjustDueSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomerForAdjust) return;
    const amt = Number(adjustAmount);
    const maxDue = Number(selectedCustomerForAdjust.CurrentDue || 0);
    if (isNaN(amt) || amt <= 0 || amt > maxDue) {
      if (showToast) showToast(`১ থেকে ৳${maxDue}-এর মধ্যে সঠিক পরিমাণ দিন।`, 'warning');
      return;
    }

    setIsSubmittingAdjust(true);
    try {
      if (onAddCustomerDue) {
        const res = await onAddCustomerDue({
          customerId: selectedCustomerForAdjust.CustomerID,
          customerName: selectedCustomerForAdjust.CustomerName,
          customerPhone: selectedCustomerForAdjust.Phone,
          amount: amt,
          entryType: 'Adjustment',
          notes: adjustReason.trim() || 'বকেয়া সমন্বয় / মওকুফ',
          collectedBy: activeUser?.FullName || activeUser?.Email || 'Admin',
        });
        if (res && res.success) {
          setSelectedCustomerForAdjust(null);
          setAdjustAmount('');
          setAdjustReason('');
        }
      }
    } finally {
      setIsSubmittingAdjust(false);
    }
  };

  // ক্রেডিট লিমিট আপডেট হ্যান্ডলার
  const handleCreditLimitSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCustomerForLimit) return;
    const limit = Math.max(0, Number(newCreditLimit) || 0);

    setIsUpdatingLimit(true);
    try {
      if (onUpdateCreditLimit) {
        const res = await onUpdateCreditLimit(
          selectedCustomerForLimit.CustomerID,
          limit,
          selectedCustomerForLimit.Phone
        );
        if (res && res.success) {
          setSelectedCustomerForLimit(null);
          setNewCreditLimit('');
        } else {
          if (showToast) showToast(res?.message || 'ক্রেডিট লিমিট আপডেট করা যায়নি।', 'error');
        }
      }
    } catch (err) {
      if (showToast) showToast(getFriendlyErrorMessage(err, 'বকেয়া আদায় সংরক্ষণ করা যায়নি।'), 'error');
    } finally {
      setIsUpdatingLimit(false);
    }
  };

  // হোয়াটসঅ্যাপে বকেয়া তাগাদা পাঠানোর মেসেজ
  const handleSendWhatsAppReminder = (customer) => {
    if (!customer || !customer.Phone) return;
    let phone = String(customer.Phone).replace(/\D/g, '');
    if (phone.startsWith('01')) phone = '88' + phone;
    else if (!phone.startsWith('8801') && phone.length === 11) phone = '88' + phone;

    const storeName = settings?.StoreName || 'Enterprise POS';
    const storePhone = settings?.Phone || '';
    const due = Number(customer.CurrentDue || 0);

    const message = `আসসালামু আলাইকুম ${customer.CustomerName || 'সম্মানিত গ্রাহক'},
${storeName}-এ আপনার বর্তমান বকেয়া হিসাব ৳${due.toLocaleString('en-US')}।

অনুগ্রহ করে আপনার সুবিধাজনক সময়ে বকেয়া টাকা পরিশোধের অনুরোধ জানাচ্ছি।
বিকাশ/নগদ বা তথ্যের জন্য যোগাযোগ: ${storePhone}

ধন্যবাদান্তে,
${storeName}`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // ১-ক্লিক SMS তাগাদা
  const handleSendSmsReminder = async (customer) => {
    if (!customer || !customer.Phone) {
      if (showToast) showToast('গ্রাহকের মোবাইল নম্বর পাওয়া যায়নি।', 'warning');
      return;
    }
    const storeName = settings?.StoreName || 'Enterprise POS';
    const storePhone = settings?.Phone || '';
    const due = Number(customer.CurrentDue || 0);

    const message = `Prio ${customer.CustomerName || 'Grahok'}, ${storeName}-e apnar bokeya tk ${due} porishodher onurodh roilo. Helpline: ${storePhone}`;

    if (onSendSms) {
      const confirmed = await askConfirm({
        title: 'বকেয়া তাগাদা SMS পাঠান',
        message: `${customer.CustomerName}-কে কি বকেয়া তাগাদা SMS পাঠানো হবে?\n\nমেসেজ: "${message}"`,
        confirmLabel: 'SMS পাঠান',
      });
      if (confirmed) {
        onSendSms({
          customerName: customer.CustomerName,
          customerPhone: customer.Phone,
          message: message
        }).then(res => {
          if (res && res.success) {
            if (showToast) showToast('বকেয়া তাগাদা SMS সফলভাবে পাঠানো হয়েছে!', 'success');
          } else {
            if (showToast) showToast(res?.message || 'SMS পাঠানো ব্যর্থ হয়েছে।', 'error');
          }
        });
      }
    } else {
      if (showToast) showToast('SMS গেটওয়ে সক্রিয় নেই। Settings থেকে SMS কনফিগার করুন।', 'warning');
    }
  };

  if (!isOpen && !embedded) return null;

  return (
    <div className={embedded ? "w-full flex-1 flex flex-col min-h-0 bg-transparent animate-in fade-in duration-200" : "fixed inset-0 z-50 overflow-y-auto bg-neutral-900/40 flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-200"}>
      <div className={embedded ? "bg-white rounded-lg border border-neutral-200/80 w-full flex-1 min-h-[calc(100dvh-6.5rem)] flex flex-col overflow-hidden" : "bg-white rounded-lg border border-neutral-200/80 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"}>
        
        {/* ১. হেডার ও ম্যানুয়াল বাকি + ক্লোজ বাটন */}
        <div className="p-4 sm:p-5 bg-[#FAFAFA] border-b border-neutral-200/80 text-[#111111] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className="w-10 h-10 rounded-md bg-white border border-neutral-200/80 text-[#0F172A] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-semibold font-heading tracking-tight text-[#111111] truncate">
                  বাকির খাতা ও কাস্টমার লেজার (Due & Credit Ledger)
                </h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-emerald-50 text-[#15803D] border border-emerald-200/80">
                  Live Sync
                </span>
              </div>
              <p className="text-xs text-[#525252] mt-0.5">
                গ্রাহকদের বকেয়া, পূর্বের জের, কিস্তি পরিশোধ, ক্রেডিট লিমিট ও তাগাদা নিয়ন্ত্রণ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onAddCustomerDue && (
              <button
                type="button"
                onClick={() => {
                  resetAddDueForm();
                  setDueCustomerMode((customers || []).length > 0 ? 'existing' : 'new');
                  setDueTargetCustomerId(customers[0]?.CustomerID || '');
                  setIsAddDueModalOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>নতুন বাকি / পূর্বের জের</span>
              </button>
            )}

            <button
              onClick={onClose}
              className={`min-h-[44px] sm:min-h-[36px] rounded-md transition-colors cursor-pointer flex items-center space-x-1 shrink-0 ${
                embedded
                  ? 'px-3 py-1.5 bg-white hover:bg-[#F5F5F5] text-[#111111] font-medium text-xs border border-neutral-200/80'
                  : 'min-w-[44px] sm:min-w-[36px] p-2 hover:bg-neutral-200/60 text-[#525252] hover:text-[#111111] justify-center'
              }`}
              title={embedded ? "সেলস ক্যাটালগে ফিরে যান" : "বন্ধ করুন"}
            >
              {embedded ? (
                <>
                  <span className="text-sm font-medium">←</span>
                  <span className="hidden sm:inline">ক্যাটালগে ফিরুন</span>
                </>
              ) : (
                <X className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* ২. টপ মেট্রিক্স কার্ডস গ্রিড */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-4 sm:p-5 bg-[#F5F5F5] border-b border-neutral-200/80 shrink-0">
          <div className="bg-white p-4 rounded-lg border border-neutral-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-medium text-[#525252] uppercase tracking-wider">মোট বকেয়া পাওনা</span>
              <div className="w-7 h-7 rounded-md bg-red-50 border border-red-200/80 text-[#B91C1C] flex items-center justify-center">
                <DollarSign className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-semibold text-[#B91C1C] font-mono tabular-nums tracking-tight">
              {currencySymbol}{metrics.totalDue.toLocaleString('en-US')}
            </div>
            <span className="text-[10px] text-[#737373] mt-0.5 block">কাস্টমারদের কাছে মোট পাওনা</span>
          </div>

          <div className="bg-white p-4 rounded-lg border border-neutral-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-medium text-[#525252] uppercase tracking-wider">বাকিদার কাস্টমার</span>
              <div className="w-7 h-7 rounded-md bg-amber-50 border border-amber-200/80 text-[#B45309] flex items-center justify-center">
                <User className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-semibold text-[#B45309] font-mono tabular-nums tracking-tight">
              {metrics.dueCustomersCount} <span className="text-xs font-medium text-[#525252] font-sans">জন</span>
            </div>
            <span className="text-[10px] text-[#737373] mt-0.5 block">যাদের নিকট টাকা বাকি রয়েছে</span>
          </div>

          <div className="bg-white p-4 rounded-lg border border-neutral-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-medium text-[#525252] uppercase tracking-wider">চলতি মাসে আদায়</span>
              <div className="w-7 h-7 rounded-md bg-emerald-50 border border-emerald-200/80 text-[#15803D] flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-semibold text-[#15803D] font-mono tabular-nums tracking-tight">
              {currencySymbol}{metrics.monthCollected.toLocaleString('en-US')}
            </div>
            <span className="text-[10px] text-[#737373] mt-0.5 block">নগদ ও ডিজিটাল সংগৃহীত</span>
          </div>

          <div className="bg-white p-4 rounded-lg border border-neutral-200/80">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-medium text-[#525252] uppercase tracking-wider">লিমিট অতিক্রান্ত</span>
              <div className="w-7 h-7 rounded-md bg-red-50 border border-red-200/80 text-[#B91C1C] flex items-center justify-center">
                <ShieldAlert className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 text-xl sm:text-2xl font-semibold text-[#B91C1C] font-mono tabular-nums tracking-tight">
              {metrics.limitExceededCount} <span className="text-xs font-medium text-[#525252] font-sans">জন</span>
            </div>
            <span className="text-[10px] text-[#B91C1C] font-medium mt-0.5 block">ক্রেডিট লিমিট ছাড়া বাকি</span>
          </div>
        </div>

        {/* ৩. ট্যাব সুইচিং, সার্চ ও লেনদেন ফিল্টার বার */}
        <div className="p-4 bg-white border-b border-neutral-200/80 space-y-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-1 bg-[#F5F5F5] border border-neutral-200/80 p-1 rounded-md overflow-x-auto shrink-0">
              <button
                onClick={() => setActiveTab('due')}
                className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap font-mono tabular-nums border ${
                  activeTab === 'due'
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-transparent text-[#525252] hover:text-[#111111]'
                }`}
              >
                বকেয়া তালিকা ({metrics.dueCustomersCount})
              </button>
              <button
                onClick={() => setActiveTab('all')}
                className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap font-mono tabular-nums border ${
                  activeTab === 'all'
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-transparent text-[#525252] hover:text-[#111111]'
                }`}
              >
                সকল গ্রাহক ({customers.length})
              </button>
              <button
                onClick={() => setActiveTab('transactions')}
                className={`min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap font-mono tabular-nums border ${
                  activeTab === 'transactions'
                    ? 'border-[#0F172A] bg-[#0F172A] text-white'
                    : 'border-transparent text-[#525252] hover:text-[#111111]'
                }`}
              >
                লেনদেন হিস্ট্রি ({customerLedger.length})
              </button>
            </div>

            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="গ্রাহকের নাম, মোবাইল, অর্ডার বা ট্রানজেকশন দিয়ে খুঁজুন..."
                className="w-full min-h-[44px] sm:min-h-[36px] pl-10 pr-8 py-2 bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-xs sm:text-sm text-[#111111] placeholder-[#737373] focus:outline-none focus:bg-white focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#111111] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {activeTab === 'transactions' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-200/60">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'ALL', label: 'সব' },
                  { id: 'Sale', label: 'বাকি বিক্রয়' },
                  { id: 'OpeningDue', label: 'পূর্বের জের' },
                  { id: 'Payment', label: 'পরিশোধ' },
                  { id: 'Adjustment', label: 'সমন্বয়' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEntryTypeFilter(t.id)}
                    className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                      entryTypeFilter === t.id
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#525252] border-neutral-200/80 hover:bg-[#F5F5F5]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="min-h-[34px] px-2.5 py-1 bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono text-[11px] text-[#111111]"
                  title="শুরুর তারিখ"
                />
                <span className="text-[#737373]">–</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="min-h-[34px] px-2.5 py-1 bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono text-[11px] text-[#111111]"
                  title="শেষ তারিখ"
                />
                {(startDate || endDate || entryTypeFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                      setEntryTypeFilter('ALL');
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[11px] text-[#525252] cursor-pointer"
                  >
                    রিসেট
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExportLedgerCSV(filteredTransactions, 'Customer_Ledger_History')}
                  className="min-h-[34px] px-3 py-1 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[11px] font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV এক্সপোর্ট</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ৪. প্রধান স্ক্রোলেবল বডি কনটেন্ট */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#FAFAFA]">
          {activeTab === 'transactions' ? (
            /* ৪.১ লেনদেন হিস্ট্রি টেবিল */
            <div className="bg-white rounded-lg border border-neutral-200/80 overflow-hidden">
              {/* মোবাইল (< md) স্ট্যাকড কার্ড ফ্যালব্যাক */}
              <div className="md:hidden divide-y divide-neutral-200/80">
                {filteredTransactions.length === 0 ? (
                  <div className="p-4">
                    <EmptyState compact title="কোনো লেনদেন রেকর্ড পাওয়া যায়নি।" />
                  </div>
                ) : (
                  filteredTransactions.map((tx) => (
                    <div key={tx.LedgerID} className="p-4 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#111111]">{tx.CustomerName}</div>
                          <div className="text-[11px] font-mono tabular-nums text-[#737373]">
                            {tx.CustomerPhone} • {new Date(tx.Timestamp).toLocaleDateString('bn-BD')}
                          </div>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border shrink-0 ${
                          tx.EntryType === 'Payment'
                            ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                            : tx.EntryType === 'Adjustment'
                            ? 'bg-amber-50 text-[#B45309] border-amber-200/80'
                            : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                        }`}>
                          {ENTRY_TYPE_LABELS[tx.EntryType] || tx.EntryType || 'বাকি বিক্রয়'}
                        </span>
                      </div>
                      <div className="text-[#525252]">{tx.Notes || 'বকেয়া লেনদেন'}</div>
                      <div className="flex items-center justify-between pt-1 font-mono tabular-nums font-semibold">
                        <span className="text-[#525252]">
                          {Number(tx.Credit || 0) > 0
                            ? `জমা: ${currencySymbol}${Number(tx.Credit).toLocaleString()}`
                            : `বাকি: ${currencySymbol}${Number(tx.Debit || 0).toLocaleString()}`}
                        </span>
                        <span className="text-[#B91C1C]">
                          জের: {currencySymbol}{Number(tx.Balance || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#F5F5F5] border-b border-neutral-200/80 text-[#525252] font-medium uppercase text-[10px]">
                      <th className="p-3 pl-4">তারিখ ও সময়</th>
                      <th className="p-3">গ্রাহকের নাম ও ফোন</th>
                      <th className="p-3">বিবরণ / অর্ডার</th>
                      <th className="p-3">ধরণ</th>
                      <th className="p-3 text-right">ডেবিট (বাকি)</th>
                      <th className="p-3 text-right">ক্রেডিট (জমা)</th>
                      <th className="p-3 text-right">চলতি বকেয়া</th>
                      <th className="p-3 pr-4 text-center">মাধ্যম / রিসিভার</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200/80 font-medium text-[#525252]">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="p-4">
                          <EmptyState compact title="কোনো লেনদেন রেকর্ড পাওয়া যায়নি।" />
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.LedgerID} className="hover:bg-[#FAFAFA] transition-colors">
                          <td className="p-3 pl-4 font-mono tabular-nums text-[11px] text-[#525252] whitespace-nowrap">
                            {new Date(tx.Timestamp).toLocaleString('bn-BD', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="p-3 font-semibold text-[#111111]">
                            <div>{tx.CustomerName}</div>
                            <div className="text-[11px] text-[#737373] font-mono tabular-nums font-normal">{tx.CustomerPhone}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-medium text-[#111111]">{tx.Notes || 'বকেয়া লেনদেন'}</div>
                            {(() => {
                              const ledgerItems = parseLedgerItems(tx.ItemsJSON);
                              if (ledgerItems.length === 0) return null;
                              return (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {ledgerItems.map((it, idx) => (
                                    <span
                                      key={`${tx.LedgerID}-item-${idx}`}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-[#F5F5F5] border border-neutral-200/80 text-[10px] font-mono tabular-nums text-[#111111]"
                                    >
                                      <span className="font-sans font-medium">
                                        {it.productName}
                                        {it.variantName ? ` (${it.variantName})` : ''}
                                      </span>
                                      <span className="text-[#525252]">
                                        {it.isFabric
                                          ? formatFabricQuantity(it.quantity, it.unit || 'গজ', false)
                                          : `${it.quantity} ${it.unit || 'Pcs'}`}
                                      </span>
                                      <span className="text-[#737373]">×{currencySymbol}{Number(it.sellingPrice || 0)}</span>
                                    </span>
                                  ))}
                                </div>
                              );
                            })()}
                            {(tx.OrderID || tx.InvoiceNo) && (
                              <span className="text-[10px] font-mono tabular-nums text-[#111111] bg-[#F5F5F5] border border-neutral-200/80 px-1.5 py-0.5 rounded-md inline-block mt-1">
                                {tx.OrderID || tx.InvoiceNo}
                              </span>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium border ${
                              tx.EntryType === 'Payment'
                                ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                                : tx.EntryType === 'Adjustment'
                                ? 'bg-amber-50 text-[#B45309] border-amber-200/80'
                                : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                            }`}>
                              {ENTRY_TYPE_LABELS[tx.EntryType] || tx.EntryType || 'বাকি বিক্রয়'}
                            </span>
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#111111]">
                            {Number(tx.Debit || 0) > 0 ? `${currencySymbol}${Number(tx.Debit).toLocaleString()}` : '-'}
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                            {Number(tx.Credit || 0) > 0 ? `${currencySymbol}${Number(tx.Credit).toLocaleString()}` : '-'}
                          </td>
                          <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#B91C1C]">
                            {currencySymbol}{Number(tx.Balance || 0).toLocaleString()}
                          </td>
                          <td className="p-3 pr-4 text-center">
                            <span className="text-[10px] font-medium text-[#111111] block">{tx.PaymentMethod || 'Cash'}</span>
                            <span className="text-[9px] text-[#737373] block">{tx.CollectedBy || 'Admin'}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ৪.২ কাস্টমার বকেয়া রেজিস্টার কার্ড তালিকা */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.length === 0 ? (
                <div className="col-span-full">
                  <EmptyState
                    icon={CheckCircle2}
                    title="কোনো বকেয়া রেকর্ড পাওয়া যায়নি!"
                    description="সব কাস্টমারের হিসাব পরিশোধিত রয়েছে অথবা সার্চের সাথে কোনো গ্রাহক মিলেনি।"
                  />
                </div>
              ) : (
                filteredCustomers.map((cust) => {
                  const due = Number(cust.CurrentDue || 0);
                  const limit = Number(cust.CreditLimit || 0);
                  const isOverLimit = limit > 0 && due > limit;

                  return (
                    <div
                      key={cust.CustomerID || cust.Phone}
                      className="bg-white rounded-lg p-4 sm:p-5 border border-neutral-200/80 space-y-3.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold tracking-tight text-[#111111] leading-tight">
                              {cust.CustomerName}
                            </h3>
                            <div className="flex items-center space-x-1 text-[#525252] text-xs font-mono tabular-nums mt-0.5">
                              <Phone className="w-3 h-3 text-[#737373]" />
                              <a href={`tel:${cust.Phone}`} className="hover:text-[#0F172A]">{cust.Phone}</a>
                            </div>
                          </div>

                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 border ${
                            due > 0
                              ? isOverLimit
                                ? 'bg-red-50 text-[#B91C1C] border-red-200/80'
                                : 'bg-amber-50 text-[#B45309] border-amber-200/80'
                              : 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                          }`}>
                            {due > 0 ? (isOverLimit ? 'লিমিট অতিক্রম' : 'বকেয়া আছে') : 'পরিশোধিত'}
                          </span>
                        </div>

                        {cust.Address && (
                          <div className="text-[11px] text-[#737373] flex items-start space-x-1 truncate">
                            <MapPin className="w-3 h-3 text-[#737373] shrink-0 mt-0.5" />
                            <span className="truncate">{cust.Address}</span>
                          </div>
                        )}

                        <div className="bg-[#F5F5F5] p-3 rounded-md border border-neutral-200/80 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-[#737373] uppercase font-medium block">বর্তমান বকেয়া</span>
                            <span className="text-base font-semibold text-[#B91C1C] font-mono tabular-nums">
                              {currencySymbol}{due.toLocaleString('en-US')}
                            </span>
                          </div>

                          <div className="text-right">
                            <span className="text-[10px] text-[#737373] uppercase font-medium flex items-center justify-end gap-1">
                              <span>ক্রেডিট লিমিট</span>
                              <button
                                onClick={() => {
                                  setSelectedCustomerForLimit(cust);
                                  setNewCreditLimit(limit.toString());
                                }}
                                className="text-[#737373] hover:text-[#111111] cursor-pointer p-0.5"
                                title="ক্রেডিট লিমিট পরিবর্তন করুন"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            </span>
                            <span className="text-xs font-semibold text-[#111111] font-mono tabular-nums">
                              {limit > 0 ? `${currencySymbol}${limit.toLocaleString()}` : 'সীমাহীন'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* অ্যাকশন বাটনসমূহ */}
                      <div className="pt-2 border-t border-neutral-200/80 space-y-1.5">
                        <div className="grid grid-cols-4 gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedCustomerForPayment(cust);
                              setSelectedRefMemo('');
                              setPaymentAmount(due > 0 ? due.toString() : '');
                            }}
                            className="col-span-2 min-h-[44px] sm:min-h-[36px] py-2 px-2.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                            title="টাকা জমা / বকেয়া আদায় করুন"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>বকেয়া আদায়</span>
                          </button>

                          <button
                            onClick={() => setSelectedCustomerForStatement(cust)}
                            className="min-h-[44px] sm:min-h-[36px] py-2 px-2 rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 text-[#111111] text-xs font-medium flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                            title="খতিয়ান স্টেটমেন্ট"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline text-[10px]">খতিয়ান</span>
                          </button>

                          <button
                            onClick={() => handleSendWhatsAppReminder(cust)}
                            className="min-h-[44px] sm:min-h-[36px] py-2 px-2 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-[#15803D] text-xs font-medium flex items-center justify-center space-x-1 transition-colors cursor-pointer"
                            title="WhatsApp তাগাদা"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline text-[10px]">WA</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSendSmsReminder(cust)}
                            className="flex-1 min-h-[44px] sm:min-h-[32px] py-1 px-2 rounded-md bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 text-[#525252] hover:text-[#111111] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                            title="SMS তাগাদা পাঠান"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>SMS তাগাদা</span>
                          </button>

                          {due > 0 && onAddCustomerDue && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCustomerForAdjust(cust);
                                setAdjustAmount('');
                                setAdjustReason('');
                              }}
                              className="flex-1 min-h-[44px] sm:min-h-[32px] py-1 px-2 rounded-md bg-white hover:bg-amber-50 border border-neutral-200/80 text-[#B45309] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                              title="বকেয়া ছাড় বা সমন্বয়"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              <span>বকেয়া সমন্বয়</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* ৫. বকেয়া পরিশোধ গ্রহণ পপআপ মডাল (Collect Payment Modal) */}
      {selectedCustomerForPayment && (
        <div className="fixed inset-0 z-60 bg-neutral-900/40 flex items-center justify-center p-3">
          <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-lg p-5 sm:p-6 space-y-5 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200/80">
              <div className="flex items-center space-x-2.5">
                <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[#111111]">
                    বকেয়া টাকা গ্রহণ (Collect Payment)
                  </h3>
                  <p className="text-xs text-[#525252]">
                    গ্রাহক: <strong className="text-[#111111] font-medium">{selectedCustomerForPayment.CustomerName}</strong> (<span className="font-mono tabular-nums">{selectedCustomerForPayment.Phone}</span>)
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedCustomerForPayment(null)}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 text-[#525252] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-md flex items-center justify-between text-xs">
                <span className="font-medium text-[#B45309]">বর্তমান মোট বকেয়া:</span>
                <span className="text-base font-semibold text-[#B91C1C] font-mono tabular-nums">
                  {currencySymbol}{Number(selectedCustomerForPayment.CurrentDue || 0).toLocaleString()}
                </span>
              </div>

              {unpaidRefsForSelectedCustomer.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    নির্দিষ্ট মেমো / অর্ডার নির্বাচন (ঐচ্ছিক):
                  </label>
                  <select
                    value={selectedRefMemo}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedRefMemo(val);
                      const found = unpaidRefsForSelectedCustomer.find((r) => r.id === val);
                      if (found && found.due > 0) {
                        setPaymentAmount(String(found.due));
                      }
                    }}
                    className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111] font-mono focus:bg-white focus:outline-none focus:border-[#0F172A]"
                  >
                    <option value="">জেনারেল বকেয়া জমা (সব মিলিয়ে)</option>
                    {unpaidRefsForSelectedCustomer.map((ref) => (
                      <option key={ref.id} value={ref.id}>
                        {ref.invoiceNo || ref.id} — বাকি: {currencySymbol}{ref.due}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  জমা / পরিশোধের টাকার পরিমাণ ({currencySymbol}) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    placeholder="0.00"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="w-full min-h-[44px] px-4 py-2.5 pr-40 text-lg font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono tabular-nums text-[#111111]"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => setPaymentAmount(String(selectedCustomerForPayment.CurrentDue || 0))}
                      className="px-2 py-1 bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 rounded-md text-[10px] font-medium text-[#111111] cursor-pointer"
                    >
                      সম্পূর্ণ পরিশোধ
                    </button>
                    {Number(selectedCustomerForPayment.CurrentDue || 0) > 100 && (
                      <button
                        type="button"
                        onClick={() => setPaymentAmount(String(Math.round(Number(selectedCustomerForPayment.CurrentDue || 0) / 2)))}
                        className="px-2 py-1 bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 rounded-md text-[10px] font-medium text-[#111111] cursor-pointer"
                      >
                        অর্ধেক
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  পেমেন্ট মাধ্যম (Payment Method) *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['Cash', 'bKash', 'Nagad', 'Bank'].map(pm => (
                    <button
                      key={pm}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(pm);
                        if (pm !== 'Cash') {
                          setSelectedBankAccountId(pickDefaultBankAccountId(pm, activeBankAccounts));
                        }
                      }}
                      className={`min-h-[44px] sm:min-h-[36px] py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        paymentMethod === pm
                          ? 'border-[#0F172A] bg-[#0F172A] text-white'
                          : 'bg-white border-neutral-200/80 text-[#525252] hover:bg-[#F5F5F5]'
                      }`}
                    >
                      {pm === 'Cash' ? 'নগদ' : pm === 'Bank' ? 'ব্যাংক' : pm}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod !== 'Cash' && activeBankAccounts.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    কোন ব্যাংক / MFS অ্যাকাউন্টে জমা হবে? *
                  </label>
                  <select
                    value={selectedBankAccountId}
                    onChange={(e) => setSelectedBankAccountId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111] focus:bg-white focus:outline-none focus:border-[#0F172A]"
                    required
                  >
                    {activeBankAccounts.map((acc) => (
                      <option key={acc.AccountID} value={acc.AccountID}>
                        {acc.BankName} {acc.AccountNumber ? `(${acc.AccountNumber})` : ''} — {currencySymbol}
                        {Math.round(Number(acc.CurrentBalance || 0)).toLocaleString('bn-BD')}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {paymentMethod !== 'Cash' && (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    ট্রানজেকশন আইডি / স্লিপ নম্বর (ঐচ্ছিক):
                  </label>
                  <input
                    type="text"
                    placeholder="যেমন: TRXB9828731 বা স্লিপ #104"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  মন্তব্য / নোট (ঐচ্ছিক):
                </label>
                <input
                  type="text"
                  placeholder="যেমন: মাসিক কিস্তি পরিশোধ"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForPayment(null)}
                  className="min-h-[44px] sm:min-h-[36px] px-4 py-2 rounded-md border border-neutral-200/80 bg-white text-[#111111] text-xs font-medium hover:bg-[#F5F5F5] cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayment}
                  className="min-h-[44px] sm:min-h-[36px] px-6 py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingPayment ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>জমা হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>পরিশোধ নিশ্চিত করুন</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ৫.১ নতুন ম্যানুয়াল বাকি / পূর্বের জের যোগ মডাল */}
      {isAddDueModalOpen && (
        <div className="fixed inset-0 z-60 bg-neutral-900/40 flex items-center justify-center p-3">
          <div className={`bg-white rounded-lg border border-neutral-200/80 w-full ${dueInputMode === 'items' ? 'max-w-2xl' : 'max-w-lg'} p-5 sm:p-6 space-y-4 animate-in zoom-in-95 max-h-[92vh] overflow-y-auto`}>
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200/80">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-[#111111]">
                  নতুন বাকি / পূর্বের জের যুক্ত করুন
                </h3>
                <p className="text-xs text-[#525252] mt-0.5">
                  সরাসরি টাকার অঙ্ক অথবা ইনভেন্টরির পণ্য (গজ-গিরাসহ) দিয়ে লেজারে বাকি যোগ করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddDueModalOpen(false)}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md bg-[#F5F5F5] text-[#525252] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDueSubmit} className="space-y-4">
              {/* কাস্টমার মোড (বিদ্যমান vs নতুন) */}
              <div className="grid grid-cols-2 gap-2 bg-[#F5F5F5] p-1 rounded-md border border-neutral-200/80">
                <button
                  type="button"
                  onClick={() => setDueCustomerMode('existing')}
                  disabled={(customers || []).length === 0}
                  className={`min-h-[44px] sm:min-h-[36px] rounded-sm text-xs font-medium cursor-pointer disabled:opacity-40 ${
                    dueCustomerMode === 'existing' ? 'bg-[#0F172A] text-white' : 'text-[#525252]'
                  }`}
                >
                  বিদ্যমান গ্রাহক
                </button>
                <button
                  type="button"
                  onClick={() => setDueCustomerMode('new')}
                  className={`min-h-[44px] sm:min-h-[36px] rounded-sm text-xs font-medium cursor-pointer ${
                    dueCustomerMode === 'new' ? 'bg-[#0F172A] text-white' : 'text-[#525252]'
                  }`}
                >
                  + নতুন গ্রাহক
                </button>
              </div>

              {dueCustomerMode === 'existing' ? (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">গ্রাহক নির্বাচন করুন *</label>
                  <select
                    required
                    value={dueTargetCustomerId}
                    onChange={(e) => setDueTargetCustomerId(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111] focus:bg-white focus:border-[#0F172A]"
                  >
                    <option value="">-- গ্রাহক বাছাই করুন --</option>
                    {(customers || []).map((c) => (
                      <option key={c.CustomerID || c.Phone} value={c.CustomerID}>
                        {c.CustomerName} ({c.Phone || 'No Phone'}) — বর্তমান বাকি: {currencySymbol}{Number(c.CurrentDue || 0)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">গ্রাহকের নাম *</label>
                    <input
                      type="text"
                      required
                      value={dueNewCustName}
                      onChange={(e) => setDueNewCustName(e.target.value)}
                      placeholder="যেমন: মো. করিম"
                      className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">মোবাইল নম্বর *</label>
                    <input
                      type="text"
                      required
                      value={dueNewCustPhone}
                      onChange={(e) => setDueNewCustPhone(e.target.value)}
                      placeholder="01700-000000"
                      className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs font-mono bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#525252] mb-1">ঠিকানা (ঐচ্ছিক)</label>
                    <input
                      type="text"
                      value={dueNewCustAddress}
                      onChange={(e) => setDueNewCustAddress(e.target.value)}
                      placeholder="গ্রাহকের ঠিকানা"
                      className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                    />
                  </div>
                </div>
              )}

              {/* বাকির ধরণ + হিসাব পদ্ধতি সুইচার */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">বাকির ধরণ</label>
                  <select
                    value={dueEntryType}
                    onChange={(e) => handleDueEntryTypeChange(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                  >
                    <option value="OpeningDue">পূর্বের খাতার জের (Opening Due)</option>
                    <option value="Sale">নতুন বাকি বিক্রয় (Manual Sale)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">হিসাবের ধরন</label>
                  <div className="grid grid-cols-2 gap-1 bg-[#F5F5F5] p-1 rounded-md border border-neutral-200/80">
                    <button
                      type="button"
                      onClick={() => setDueInputMode('direct')}
                      className={`min-h-[30px] rounded-sm text-xs font-medium cursor-pointer ${
                        dueInputMode === 'direct' ? 'bg-[#0F172A] text-white' : 'text-[#525252]'
                      }`}
                    >
                      শুধু টাকা
                    </button>
                    <button
                      type="button"
                      onClick={() => setDueInputMode('items')}
                      className={`min-h-[30px] rounded-sm text-xs font-medium cursor-pointer flex items-center justify-center gap-1 ${
                        dueInputMode === 'items' ? 'bg-[#0F172A] text-white' : 'text-[#525252]'
                      }`}
                    >
                      <Package className="w-3 h-3" />
                      <span>ইনভেন্টরি পণ্য</span>
                    </button>
                  </div>
                </div>
              </div>

              {dueInputMode === 'direct' ? (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">বকেয়ার পরিমাণ ({currencySymbol}) *</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={dueAmountInput}
                    onChange={(e) => setDueAmountInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-sm font-semibold font-mono tabular-nums text-[#B91C1C] bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                  />
                </div>
              ) : (
                <div className="space-y-3 bg-[#FAFAFA] border border-neutral-200/80 rounded-lg p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111111]">
                      পণ্যের তালিকা ({dueItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setDueItems((prev) => [...prev, createEmptyDueItemRow()])}
                      className="text-xs font-medium text-[#0F172A] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>আরও পণ্য যোগ করুন</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {itemizedPreviewRows.map((preview, idx) => {
                      const {
                        row,
                        product,
                        variants,
                        hasVariants,
                        selectedVariant,
                        isFabric,
                        quantity,
                        unitPrice,
                        lineTotal,
                        availableStock,
                        isStockInsufficient,
                      } = preview;
                      const term = (row.searchTerm || '').trim().toLowerCase();
                      const filteredProds = safeProducts
                        .filter((p) => {
                          if (!term) return true;
                          return (
                            String(p.ProductName || '').toLowerCase().includes(term) ||
                            String(p.Barcode || '').toLowerCase().includes(term) ||
                            String(p.Category || '').toLowerCase().includes(term)
                          );
                        })
                        .slice(0, 30);
                      const isPickerOpen = openProductPickerRowId === row.rowId;

                      return (
                        <div
                          key={row.rowId}
                          className={`bg-white border rounded-md p-3 space-y-2.5 ${
                            isStockInsufficient ? 'border-[#B91C1C]' : 'border-neutral-200/80'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 relative" data-picker-row={row.rowId}>
                              <label className="block text-[11px] font-medium text-[#525252] mb-1">
                                পণ্য #{idx + 1} নির্বাচন করুন *
                              </label>
                              <div className="relative">
                                <Search className="w-3.5 h-3.5 text-[#737373] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                  type="text"
                                  value={product && !isPickerOpen ? product.ProductName : row.searchTerm}
                                  onFocus={() => {
                                    setOpenProductPickerRowId(row.rowId);
                                    if (product && !row.searchTerm) {
                                      setDueItems((prev) =>
                                        prev.map((r) => (r.rowId === row.rowId ? { ...r, searchTerm: '' } : r))
                                      );
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Escape') {
                                      e.stopPropagation();
                                      setOpenProductPickerRowId(null);
                                    }
                                  }}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setOpenProductPickerRowId(row.rowId);
                                    setDueItems((prev) =>
                                      prev.map((r) =>
                                        r.rowId === row.rowId
                                          ? { ...r, searchTerm: val, productId: '', variantId: '', variantName: '' }
                                          : r
                                      )
                                    );
                                  }}
                                  placeholder="নাম, বারকোড বা ক্যাটাগরি লিখে পণ্য খুঁজুন..."
                                  className="w-full min-h-[38px] pl-8 pr-8 py-1.5 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111] focus:bg-white focus:border-[#0F172A]"
                                />
                                {(product || row.searchTerm || isPickerOpen) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!product && !row.searchTerm && isPickerOpen) {
                                        setOpenProductPickerRowId(null);
                                        return;
                                      }
                                      setOpenProductPickerRowId(null);
                                      setDueItems((prev) =>
                                        prev.map((r) =>
                                          r.rowId === row.rowId
                                            ? { ...r, productId: '', variantId: '', variantName: '', searchTerm: '', unitPrice: '' }
                                            : r
                                        )
                                      );
                                    }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#111111] cursor-pointer"
                                    title="মুছে ফেলুন / বন্ধ করুন"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              {isPickerOpen && (
                                <div className="absolute left-0 right-0 mt-1 z-30 bg-white border border-neutral-200/80 rounded-md max-h-44 overflow-y-auto divide-y divide-neutral-200/80">
                                  {filteredProds.length === 0 ? (
                                    <div className="p-2.5 text-[11px] text-[#737373] text-center">
                                      কোনো পণ্য পাওয়া যায়নি
                                    </div>
                                  ) : (
                                    filteredProds.map((p) => {
                                      const pFabric = isFabricProduct(p) || isFabricUnit(p.Unit);
                                      const pVars = parseProductVariants(p);
                                      const stkText = pFabric
                                        ? formatFabricQuantity(p.StockQuantity || 0, p.Unit || 'গজ', false)
                                        : `${Number(p.StockQuantity || 0)} ${p.Unit || 'Pcs'}`;
                                      return (
                                        <button
                                          key={p.ProductID}
                                          type="button"
                                          onClick={() => {
                                            const defaultVar = pVars.length > 0
                                              ? (pVars.find((v) => Number(v.StockQuantity || 0) > 0) || pVars[0])
                                              : null;
                                            const initPrice = (() => {
                                              if (isWholesaleDueCustomer) {
                                                if (defaultVar && Number(defaultVar.WholesalePrice) > 0) return Number(defaultVar.WholesalePrice);
                                                if (Number(p.WholesalePrice) > 0) return Number(p.WholesalePrice);
                                              }
                                              return defaultVar && defaultVar.SellingPrice !== undefined && Number(defaultVar.SellingPrice) > 0
                                                ? Number(defaultVar.SellingPrice)
                                                : (Number(p.SellingPrice) || 0);
                                            })();
                                            setDueItems((prev) =>
                                              prev.map((r) =>
                                                r.rowId === row.rowId
                                                  ? {
                                                      ...r,
                                                      productId: p.ProductID,
                                                      variantId: defaultVar ? String(defaultVar.VariantID || defaultVar.variantId || '').trim() : '',
                                                      variantName: defaultVar ? formatVariantDisplay(defaultVar) : '',
                                                      searchTerm: p.ProductName,
                                                      unitPrice: String(initPrice),
                                                      goj: pFabric ? '1' : r.goj,
                                                      gira: pFabric ? '0' : r.gira,
                                                      qty: pFabric ? r.qty : '1',
                                                    }
                                                  : r
                                              )
                                            );
                                            setOpenProductPickerRowId(null);
                                          }}
                                          className="w-full text-left px-3 py-2 hover:bg-[#F5F5F5] flex items-center justify-between gap-2 text-xs cursor-pointer"
                                        >
                                          <div className="min-w-0">
                                            <div className="font-medium text-[#111111] truncate">{p.ProductName}</div>
                                            <div className="text-[10px] text-[#737373] font-mono">
                                              {p.Category || 'General'} · মজুত: {stkText}
                                              {pVars.length > 0 ? ` · ${pVars.length}টি ভ্যারিয়েন্ট` : ''}
                                            </div>
                                          </div>
                                          <div className="text-right shrink-0 font-mono tabular-nums font-semibold text-[#111111]">
                                            {currencySymbol}{isWholesaleDueCustomer && Number(p.WholesalePrice) > 0 ? Number(p.WholesalePrice) : Number(p.SellingPrice || 0)}
                                            <span className="block text-[10px] font-normal text-[#737373]">
                                              /{p.Unit || 'Pcs'}{isWholesaleDueCustomer && Number(p.WholesalePrice) > 0 ? ' (WS)' : ''}
                                            </span>
                                          </div>
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              )}
                            </div>

                            {dueItems.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setDueItems((prev) => prev.filter((r) => r.rowId !== row.rowId))}
                                className="mt-6 min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md border border-neutral-200/80 text-[#B91C1C] hover:bg-red-50 flex items-center justify-center cursor-pointer"
                                title="আইটেম মুছুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {product && (
                            <div className="space-y-2 pt-1 border-t border-neutral-200/80">
                              {hasVariants && (
                                <div>
                                  <label className="block text-[10px] font-medium text-[#525252] mb-1">
                                    ভ্যারিয়েন্ট (রং / সাইজ / ধরন) *
                                  </label>
                                  <select
                                    value={row.variantId}
                                    onChange={(e) => {
                                      const vId = e.target.value;
                                      const matchedV = variants.find((v) => String(v.VariantID || v.variantId || '').trim() === vId);
                                      const vLabel = matchedV ? formatVariantDisplay(matchedV) : '';
                                      const vPrice = (() => {
                                        if (isWholesaleDueCustomer) {
                                          if (matchedV && Number(matchedV.WholesalePrice) > 0) return Number(matchedV.WholesalePrice);
                                          if (Number(product.WholesalePrice) > 0) return Number(product.WholesalePrice);
                                        }
                                        return matchedV && matchedV.SellingPrice !== undefined && Number(matchedV.SellingPrice) > 0
                                          ? Number(matchedV.SellingPrice)
                                          : (Number(product.SellingPrice) || 0);
                                      })();
                                      setDueItems((prev) =>
                                        prev.map((r) =>
                                          r.rowId === row.rowId
                                            ? { ...r, variantId: vId, variantName: vLabel, unitPrice: String(vPrice) }
                                            : r
                                        )
                                      );
                                    }}
                                    className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111]"
                                  >
                                    <option value="">-- ভ্যারিয়েন্ট বাছাই করুন --</option>
                                    {variants.map((v) => {
                                      const vid = String(v.VariantID || v.variantId || '').trim();
                                      const vLabel = formatVariantDisplay(v);
                                      const vStk = Number(v.StockQuantity) || 0;
                                      const vPrice = (() => {
                                        if (isWholesaleDueCustomer) {
                                          if (Number(v.WholesalePrice) > 0) return Number(v.WholesalePrice);
                                          if (Number(product.WholesalePrice) > 0) return Number(product.WholesalePrice);
                                        }
                                        return v.SellingPrice !== undefined && Number(v.SellingPrice) > 0
                                          ? Number(v.SellingPrice)
                                          : (Number(product.SellingPrice) || 0);
                                      })();
                                      const vStkText = isFabric
                                        ? formatFabricQuantity(vStk, product.Unit || 'গজ', false)
                                        : `${vStk} ${product.Unit || 'Pcs'}`;
                                      return (
                                        <option key={vid} value={vid}>
                                          {vLabel} — {currencySymbol}{vPrice} (মজুত: {vStkText})
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#525252]">
                                <span className="inline-flex items-center gap-1 font-medium text-[#111111]">
                                  {isFabric ? <Scissors className="w-3 h-3" /> : <Package className="w-3 h-3" />}
                                  <span>
                                    {isFabric ? 'গজ ও গিরা পরিমাপ' : `ইউনিট: ${product.Unit || 'Pcs'}`}
                                    {selectedVariant ? ` · ${formatVariantDisplay(selectedVariant)}` : ''}
                                  </span>
                                </span>
                                <span className={`font-mono tabular-nums ${isStockInsufficient ? 'text-[#B91C1C] font-semibold' : 'text-[#525252]'}`}>
                                  মজুত: {isFabric ? formatFabricQuantity(availableStock, product.Unit || 'গজ') : `${availableStock} ${product.Unit || 'Pcs'}`}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                                {isFabric ? (
                                  <>
                                    <div>
                                      <label className="block text-[10px] font-medium text-[#525252] mb-1">গজ</label>
                                      <input
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={row.goj}
                                        onChange={(e) =>
                                          setDueItems((prev) =>
                                            prev.map((r) => (r.rowId === row.rowId ? { ...r, goj: e.target.value } : r))
                                          )
                                        }
                                        className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                                      />
                                    </div>
                                    <div>
                                      <label className="block text-[10px] font-medium text-[#525252] mb-1">গিরা (০–১৫)</label>
                                      <input
                                        type="number"
                                        min="0"
                                        max="15"
                                        step="1"
                                        value={row.gira}
                                        onChange={(e) =>
                                          setDueItems((prev) =>
                                            prev.map((r) => (r.rowId === row.rowId ? { ...r, gira: e.target.value } : r))
                                          )
                                        }
                                        className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                                      />
                                    </div>
                                  </>
                                ) : (
                                  <div className="col-span-2">
                                    <label className="block text-[10px] font-medium text-[#525252] mb-1">
                                      পরিমাণ ({product.Unit || 'Pcs'})
                                    </label>
                                    <input
                                      type="number"
                                      min="0.01"
                                      step="any"
                                      value={row.qty}
                                      onChange={(e) =>
                                        setDueItems((prev) =>
                                          prev.map((r) => (r.rowId === row.rowId ? { ...r, qty: e.target.value } : r))
                                        )
                                      }
                                      className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                                    />
                                  </div>
                                )}

                                <div>
                                  <label className="block text-[10px] font-medium text-[#525252] mb-1">
                                    একক দর ({currencySymbol})
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={row.unitPrice}
                                    onChange={(e) =>
                                      setDueItems((prev) =>
                                        prev.map((r) => (r.rowId === row.rowId ? { ...r, unitPrice: e.target.value } : r))
                                      )
                                    }
                                    className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                                  />
                                </div>

                                <div className="bg-[#F5F5F5] border border-neutral-200/80 rounded-md px-2.5 py-1.5 text-right min-h-[44px] sm:min-h-[36px] flex flex-col justify-center">
                                  <span className="text-[10px] text-[#737373] leading-none">সাবটোটাল</span>
                                  <span className="text-xs font-semibold font-mono tabular-nums text-[#111111] mt-0.5">
                                    {currencySymbol}{lineTotal.toLocaleString()}
                                  </span>
                                </div>
                              </div>

                              {isFabric && (
                                <div className="text-[11px] font-mono tabular-nums text-[#525252]">
                                  মোট কাপড়: {formatFabricQuantity(quantity, product.Unit || 'গজ')} × {currencySymbol}{unitPrice}
                                </div>
                              )}
                              {isStockInsufficient && (
                                <div className="text-[11px] text-[#B91C1C] font-medium">
                                  সতর্কতা: পর্যাপ্ত স্টক নেই (স্টক কমানো চালু রয়েছে)
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* আংশিক নগদ জমা + স্টক সমন্বয় + নিট বাকি সারাংশ */}
                  <div className="bg-white border border-neutral-200/80 rounded-md p-3 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-[#525252] mb-1">
                          নগদ জমা / পরিশোধ ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={duePaidInput}
                          onChange={(e) => setDuePaidInput(e.target.value)}
                          placeholder="0.00"
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-semibold font-mono tabular-nums text-[#15803D] bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#525252] mb-1">জমার মাধ্যম</label>
                        <select
                          value={duePaidMethod}
                          onChange={(e) => {
                            const pm = e.target.value;
                            setDuePaidMethod(pm);
                            if (pm !== 'Cash') {
                              setDuePaidBankAccountId(pickDefaultBankAccountId(pm, activeBankAccounts));
                            }
                          }}
                          disabled={parsedDuePaidAmount <= 0}
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md disabled:opacity-50"
                        >
                          <option value="Cash">Cash (নগদ)</option>
                          <option value="bKash">bKash</option>
                          <option value="Nagad">Nagad</option>
                          <option value="Bank">Bank Transfer</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#525252] mb-1">TrxID (ঐচ্ছিক)</label>
                        <input
                          type="text"
                          value={duePaidTrxId}
                          onChange={(e) => setDuePaidTrxId(e.target.value)}
                          disabled={parsedDuePaidAmount <= 0 || duePaidMethod === 'Cash'}
                          placeholder="ডিজিটাল রেফ."
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs font-mono bg-[#FAFAFA] border border-neutral-200/80 rounded-md disabled:opacity-50"
                        />
                      </div>
                    </div>

                    {parsedDuePaidAmount > 0 && duePaidMethod !== 'Cash' && activeBankAccounts.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-medium text-[#525252] mb-1">
                          কোন ব্যাংক / MFS অ্যাকাউন্টে জমা হবে? *
                        </label>
                        <select
                          value={duePaidBankAccountId}
                          onChange={(e) => setDuePaidBankAccountId(e.target.value)}
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md text-[#111111]"
                          required
                        >
                          {activeBankAccounts.map((acc) => (
                            <option key={acc.AccountID} value={acc.AccountID}>
                              {acc.BankName} {acc.AccountNumber ? `(${acc.AccountNumber})` : ''} — {currencySymbol}
                              {Math.round(Number(acc.CurrentBalance || 0)).toLocaleString('bn-BD')}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <label className="flex items-start gap-2.5 p-2.5 rounded-md bg-[#FAFAFA] border border-neutral-200/80 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deductStock}
                        onChange={(e) => setDeductStock(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-[#0F172A] cursor-pointer"
                      />
                      <span className="text-xs text-[#111111] leading-snug">
                        <strong className="font-medium block">ইনভেন্টরি থেকে স্টক কমান ও সেলস রেকর্ড তৈরি করুন</strong>
                        <span className="text-[11px] text-[#525252]">
                          {deductStock
                            ? 'চালু আছে: সংরক্ষণ করলে পণ্যের বর্তমান স্টক কমবে এবং Sales ও StockLogs-এ ইনভয়েস যুক্ত হবে।'
                            : 'বন্ধ আছে: শুধুমাত্র খাতার বকেয়া ও পণ্যের বিবরণ সেভ হবে, বর্তমান ইনভেন্টরি স্টক কমবে না।'}
                        </span>
                      </span>
                    </label>

                    <div className="pt-2 border-t border-neutral-200/80 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                      <div>
                        <span className="block text-[10px] font-sans text-[#737373]">মোট পণ্যের বিল</span>
                        <span className="font-semibold text-[#111111]">{currencySymbol}{itemizedTotalBill.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-sans text-[#737373]">নগদ জমা</span>
                        <span className="font-semibold text-[#15803D]">-{currencySymbol}{parsedDuePaidAmount.toLocaleString()}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-sans text-[#737373]">নিট বাকি (Net Due)</span>
                        <span className="text-sm font-semibold text-[#B91C1C]">{currencySymbol}{Math.max(0, computedNetDue).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">খাতা / মেমো নম্বর (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={dueInvoiceRef}
                    onChange={(e) => setDueInvoiceRef(e.target.value)}
                    placeholder="যেমন: OLD-BOOK-12"
                    className="w-full min-h-[38px] px-3 py-2 text-xs font-mono bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">নোট / বিবরণ (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={dueNotesInput}
                    onChange={(e) => setDueNotesInput(e.target.value)}
                    placeholder="যেমন: পূর্বের বাকি স্থানান্তর"
                    className="w-full min-h-[38px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddDueModalOpen(false)}
                  className="min-h-[44px] sm:min-h-[36px] px-4 py-2 rounded-md border border-neutral-200/80 bg-white text-xs font-medium text-[#111111] cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDue}
                  className="min-h-[44px] sm:min-h-[36px] px-5 py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingDue ? 'সংরক্ষণ হচ্ছে...' : 'বাকি যোগ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ৫.২ বকেয়া সমন্বয় / মওকুফ মডাল */}
      {selectedCustomerForAdjust && (
        <div className="fixed inset-0 z-60 bg-neutral-900/40 flex items-center justify-center p-3">
          <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-md p-5 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200/80">
              <h3 className="text-sm font-semibold tracking-tight text-[#111111]">
                বকেয়া সমন্বয় / মওকুফ (Adjustment)
              </h3>
              <button
                onClick={() => setSelectedCustomerForAdjust(null)}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md bg-[#F5F5F5] text-[#525252] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleAdjustDueSubmit} className="space-y-3">
              <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-md flex justify-between items-center text-xs">
                <span className="font-medium text-[#111111]">{selectedCustomerForAdjust.CustomerName}</span>
                <span className="font-mono tabular-nums font-semibold text-[#B91C1C]">
                  বর্তমান বাকি: {currencySymbol}{Number(selectedCustomerForAdjust.CurrentDue || 0).toLocaleString()}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  ছাড় / সমন্বয়ের পরিমাণ ({currencySymbol}) *
                </label>
                <input
                  type="number"
                  min="1"
                  max={Number(selectedCustomerForAdjust.CurrentDue || 0)}
                  step="any"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  placeholder="0"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-sm font-mono tabular-nums font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">সমন্বয়ের কারণ *</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="যেমন: ডিসকাউন্ট মওকুফ / হিসাব সমন্বয়"
                  className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForAdjust(null)}
                  className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs font-medium border border-neutral-200/80 rounded-md cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAdjust}
                  className="min-h-[44px] sm:min-h-[36px] px-4 py-1.5 text-xs font-medium text-white bg-[#0F172A] rounded-md cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingAdjust ? 'Processing...' : 'সমন্বয় নিশ্চিত করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ৬. ক্রেডিট লিমিট পরিবর্তন মডাল */}
      {selectedCustomerForLimit && (
        <div className="fixed inset-0 z-60 bg-neutral-900/40 flex items-center justify-center p-3">
          <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-sm p-5 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200/80">
              <h3 className="text-sm font-semibold tracking-tight text-[#111111]">ক্রেডিট লিমিট সেট করুন</h3>
              <button
                onClick={() => setSelectedCustomerForLimit(null)}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md bg-[#F5F5F5] text-[#525252] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleCreditLimitSubmit} className="space-y-3">
              <p className="text-xs text-[#525252]">
                গ্রাহক: <strong className="text-[#111111] font-medium">{selectedCustomerForLimit.CustomerName}</strong>
              </p>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  সর্বোচ্চ অনুমোদিত বাকির সীমা ({currencySymbol}):
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={newCreditLimit}
                  onChange={(e) => setNewCreditLimit(e.target.value)}
                  placeholder="যেমন: 10000 (0 হলে সীমাহীন)"
                  className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-sm font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono tabular-nums text-[#111111]"
                />
              </div>

              <div className="pt-2 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedCustomerForLimit(null)}
                  className="min-h-[44px] sm:min-h-[36px] px-3 py-2 text-xs font-medium text-[#111111] bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 rounded-md cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingLimit}
                  className="min-h-[44px] sm:min-h-[36px] px-4 py-2 text-xs font-medium text-white bg-[#0F172A] hover:bg-slate-800 rounded-md cursor-pointer disabled:opacity-50"
                >
                  {isUpdatingLimit ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ৭. কাস্টমার লেজার / খতিয়ান স্টেটমেন্ট ভিউয়ার (Customer Statement Modal) */}
      {selectedCustomerForStatement && (
        <div className="fixed inset-0 z-60 bg-neutral-900/40 flex items-center justify-center p-3">
          <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            <div className="p-4 sm:p-5 bg-[#FAFAFA] border-b border-neutral-200/80 text-[#111111] flex items-center justify-between shrink-0 no-print">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-[#111111]">
                  {selectedCustomerForStatement.CustomerName}-এর খতিয়ান স্টেটমেন্ট
                </h3>
                <p className="text-xs text-[#525252] font-mono tabular-nums mt-0.5">
                  মোবাইল: {selectedCustomerForStatement.Phone} • বর্তমান বকেয়া: {currencySymbol}{Number(selectedCustomerForStatement.CurrentDue || 0).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedCustomerForStatement(null)}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 text-[#525252] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="printable-customer-statement" className="flex-1 overflow-y-auto p-4 sm:p-5 bg-white space-y-4">
              <div className="border-b border-neutral-200/80 pb-3 flex items-start justify-between gap-4">
                <div>
                  <h4 className="text-sm font-semibold text-[#111111]">{settings?.StoreName || 'দোকান'}</h4>
                  {settings?.Address && <p className="text-[11px] text-[#525252]">{settings.Address}</p>}
                  {settings?.Phone && <p className="text-[11px] font-mono text-[#525252]">Phone: {settings.Phone}</p>}
                </div>
                <div className="text-right text-xs">
                  <div className="font-semibold text-[#111111]">গ্রাহক খতিয়ান: {selectedCustomerForStatement.CustomerName}</div>
                  <div className="font-mono text-[#525252]">{selectedCustomerForStatement.Phone}</div>
                  <div className="font-mono tabular-nums font-semibold text-[#B91C1C] mt-0.5">
                    মোট বকেয়া: {currencySymbol}{Number(selectedCustomerForStatement.CurrentDue || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#F5F5F5] border-b border-neutral-200/80 text-[#525252] font-medium uppercase text-[10px]">
                      <th className="p-2.5">তারিখ</th>
                      <th className="p-2.5">বিবরণ / মেমো নং</th>
                      <th className="p-2.5">ধরণ</th>
                      <th className="p-2.5 text-right">ডেবিট (বাকি)</th>
                      <th className="p-2.5 text-right">ক্রেডিট (জমা)</th>
                      <th className="p-2.5 text-right">বাকি ব্যালেন্স</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200/80 font-medium text-[#525252]">
                    {statementTransactions.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-4">
                          <EmptyState compact title="কোনো লেনদেন পাওয়া যায়নি।" />
                        </td>
                      </tr>
                    ) : (
                      statementTransactions.map((tx) => (
                        <tr key={tx.LedgerID} className="hover:bg-[#FAFAFA]">
                          <td className="p-2.5 font-mono tabular-nums text-[11px] text-[#525252] whitespace-nowrap">
                            {new Date(tx.Timestamp).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </td>
                          <td className="p-2.5">
                            <div className="font-medium text-[#111111]">{tx.Notes || ENTRY_TYPE_LABELS[tx.EntryType] || 'লেনদেন'}</div>
                            {(() => {
                              const ledgerItems = parseLedgerItems(tx.ItemsJSON);
                              if (ledgerItems.length === 0) return null;
                              return (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {ledgerItems.map((it, idx) => (
                                    <span
                                      key={`${tx.LedgerID}-stmt-${idx}`}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-[#F5F5F5] border border-neutral-200/80 text-[10px] font-mono tabular-nums text-[#111111]"
                                    >
                                      <span className="font-sans font-medium">
                                        {it.productName}
                                        {it.variantName ? ` (${it.variantName})` : ''}
                                      </span>
                                      <span className="text-[#525252]">
                                        {it.isFabric
                                          ? formatFabricQuantity(it.quantity, it.unit || 'গজ', false)
                                          : `${it.quantity} ${it.unit || 'Pcs'}`}
                                      </span>
                                      <span className="text-[#737373]">×{currencySymbol}{Number(it.sellingPrice || 0)}</span>
                                    </span>
                                  ))}
                                </div>
                              );
                            })()}
                            {(tx.OrderID || tx.InvoiceNo) && <span className="text-[10px] font-mono tabular-nums text-[#525252]">{tx.OrderID || tx.InvoiceNo}</span>}
                          </td>
                          <td className="p-2.5 text-[11px]">{ENTRY_TYPE_LABELS[tx.EntryType] || tx.EntryType}</td>
                          <td className="p-2.5 text-right font-mono tabular-nums font-semibold text-[#111111]">
                            {Number(tx.Debit || 0) > 0 ? `${currencySymbol}${Number(tx.Debit).toLocaleString()}` : '-'}
                          </td>
                          <td className="p-2.5 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                            {Number(tx.Credit || 0) > 0 ? `${currencySymbol}${Number(tx.Credit).toLocaleString()}` : '-'}
                          </td>
                          <td className="p-2.5 text-right font-mono tabular-nums font-semibold text-[#B91C1C]">
                            {currencySymbol}{Number(tx.Balance || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="p-3 bg-[#FAFAFA] border-t border-neutral-200/80 flex items-center justify-between gap-2 shrink-0 no-print">
              <button
                type="button"
                onClick={() => handleExportLedgerCSV(statementTransactions, `Statement_${selectedCustomerForStatement.CustomerName}`)}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-2 bg-white hover:bg-neutral-100 border border-neutral-200/80 text-[#111111] text-xs font-medium rounded-md inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV এক্সপোর্ট</span>
              </button>
              <button
                onClick={() => window.print()}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md flex items-center space-x-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>স্টেটমেন্ট প্রিন্ট</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ৮. মানি রিসিট ভাউচার প্রিন্ট প্রিভিউ (Money Receipt Modal) */}
      {printedReceiptData && (
        <div className="fixed inset-0 z-70 bg-neutral-900/40 flex items-center justify-center p-3">
          <div className="bg-white rounded-lg border border-neutral-200/80 w-full max-w-md p-6 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200/80 no-print">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-6 h-6 text-[#15803D]" />
                <h3 className="text-base font-semibold tracking-tight text-[#111111]">মানি রিসিট (Money Receipt)</h3>
              </div>
              <button
                onClick={() => setPrintedReceiptData(null)}
                className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md bg-[#F5F5F5] text-[#525252] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="money-receipt-print" className="p-4 bg-[#FAFAFA] border border-neutral-200/80 rounded-lg text-xs space-y-3 font-mono tabular-nums">
              <div className="text-center pb-2 border-b border-neutral-200/80 space-y-0.5">
                <h4 className="font-semibold text-base text-[#111111] font-sans">{settings?.StoreName || 'দোকান'}</h4>
                <p className="text-[10px] text-[#525252] font-sans">{settings?.Address}</p>
                <p className="text-[10px] text-[#525252]">ফোন: {settings?.Phone}</p>
              </div>

              <div className="flex justify-between text-[11px] pt-1">
                <span>রিসিট নং: <strong>{printedReceiptData.receiptNo}</strong></span>
                <span>{new Date(printedReceiptData.timestamp).toLocaleDateString('bn-BD')}</span>
              </div>

              <div className="pt-1 border-t border-neutral-200/80 font-sans">
                <div>গ্রাহক: <strong className="text-[#111111]">{printedReceiptData.customerName}</strong></div>
                <div className="font-mono tabular-nums">মোবাইল: {printedReceiptData.customerPhone}</div>
              </div>

              <div className="p-3 bg-white border border-neutral-200/80 rounded-md space-y-1.5 my-2">
                <div className="flex justify-between text-sm font-semibold text-[#15803D]">
                  <span>আদায়কৃত টাকা:</span>
                  <span>{currencySymbol}{printedReceiptData.amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-[11px] text-[#525252]">
                  <span>পেমেন্ট মাধ্যম:</span>
                  <span>{printedReceiptData.paymentMethod}</span>
                </div>
                {printedReceiptData.trxId && (
                  <div className="flex justify-between text-[10px] text-[#737373]">
                    <span>TrxID:</span>
                    <span>{printedReceiptData.trxId}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between text-[11px] pt-1 border-t border-neutral-200/80">
                <span>পূর্বের বকেয়া: {currencySymbol}{printedReceiptData.previousDue}</span>
                <span className="font-semibold text-[#B91C1C]">বর্তমান বকেয়া: {currencySymbol}{printedReceiptData.currentDue}</span>
              </div>

              <div className="pt-6 text-center text-[10px] text-[#737373] font-sans">
                আদায়কারী: {printedReceiptData.collectedBy}
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2 no-print">
              <button
                onClick={() => setPrintedReceiptData(null)}
                className="min-h-[44px] sm:min-h-[36px] px-4 py-2 bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 text-[#111111] text-xs font-medium rounded-md cursor-pointer"
              >
                বন্ধ করুন
              </button>
              <button
                onClick={() => window.print()}
                className="min-h-[44px] sm:min-h-[36px] px-5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md flex items-center space-x-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>প্রিন্ট রিসিট</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
