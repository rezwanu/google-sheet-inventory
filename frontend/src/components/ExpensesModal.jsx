import React, { useState, useMemo, useEffect } from 'react';
import { notifyToast, askConfirm, getFriendlyErrorMessage } from '../utils/uxFeedback';
import { EmptyState, FieldError, ActionMenu } from './ui';
import {
  X,
  Receipt,
  PlusCircle,
  Search,
  Building2,
  Zap,
  Users,
  Coffee,
  Truck,
  Package,
  Wrench,
  Megaphone,
  FileText,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Wallet,
  Printer,
  Edit2,
  Download,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  ArrowDownRight,
  Banknote,
  Eye,
  Info,
  Camera,
  Copy,
  Check,
  Share2,
  TrendingUp,
  AlertTriangle,
  Clock,
  CalendarDays,
  BookmarkCheck
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  getLocalExpenseCategories,
  saveCustomExpenseCategory,
  deleteCustomExpenseCategory,
  getLocalRecurringBills,
  saveLocalRecurringBills,
  getLocalExpenseBudgets,
  saveLocalExpenseBudgets,
  getStaffKhurakiSummary,
  getLocalDateYYYYMMDD
} from '../services/storage';
import { postSaveCustomExpenseCategory } from '../services/api';

// ক্যাটাগরি আইকন ম্যাপার
const CATEGORY_ICONS = {
  Rent: Building2,
  Utility: Zap,
  Salary: Users,
  Refreshments: Coffee,
  Transport: Truck,
  Packaging: Package,
  Maintenance: Wrench,
  Marketing: Megaphone,
  Other: FileText
};

export default function ExpensesModal({
  isOpen = false,
  onClose,
  embedded = false,
  expenses = [],
  dailySales = [],
  salesHistory = [],
  activeRegister = null,
  bankAccounts = [],
  users = [],
  attendance = [],
  currencySymbol = '৳',
  activeUser = null,
  onSaveExpense,
  onDeleteExpense,
  onSaveDailySale,
  onDeleteDailySale,
  initialPrefill = null,
  onClearPrefill,
  apiUrl = '',
  storeName = 'দোকানের খরচের খাতা',
  storeAddress = '',
  storePhone = ''
}) {
  const [activeTab, setActiveTab] = useState('list'); // 'list' | 'add' | 'recurring' | 'sales'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [selectedMethodFilter, setSelectedMethodFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('month'); // 'today' | 'month' | 'all' | 'custom'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [quickChip, setQuickChip] = useState('month'); // 'all' | 'today' | 'month' | 'cash' | 'digital' | 'khuraki'

  // এডিটিং স্টেট
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  // ভাউচার স্লিপ ও রসিদ প্রিভিউ স্টেট
  const [viewingVoucher, setViewingVoucher] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  // পেজিনেশন
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // স্মার্ট ইনপুট ও পুনরাবৃত্ত বিল স্টেট
  const [smartInputText, setSmartInputText] = useState('');
  const [recurringBills, setRecurringBills] = useState(() => getLocalRecurringBills());
  const [expenseBudgets, setExpenseBudgets] = useState(() => getLocalExpenseBudgets());
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // ডাইনামিক ক্যাটাগরি ও ইনস্ট্যান্ট কুইক এন্ট্রি স্টেট
  const [categories, setCategories] = useState(() => getLocalExpenseCategories());
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [directAmount, setDirectAmount] = useState('');
  const [directCategory, setDirectCategory] = useState('Refreshments');
  const [directNote, setDirectNote] = useState('');

  // দৈনিক বিক্রির খাতা (Daily Sales) স্টেট
  const [selectedSalesDate, setSelectedSalesDate] = useState(() => getLocalDateYYYYMMDD());
  const [dailySaleSearch, setDailySaleSearch] = useState('');
  const [dailySaleFilter, setDailySaleFilter] = useState('month'); // 'today' | 'month' | 'all' | 'custom'
  const [dailySaleStartDate, setDailySaleStartDate] = useState('');
  const [dailySaleEndDate, setDailySaleEndDate] = useState('');
  const [editingDailySaleId, setEditingDailySaleId] = useState(null);
  const [dailySaleSubmitting, setDailySaleSubmitting] = useState(false);
  const [dailySaleStatus, setDailySaleStatus] = useState(null);
  const [dailySaleForm, setDailySaleForm] = useState({
    itemName: '',
    cashSales: '',
    digitalSales: '',
    bankAccountId: '',
    dueSales: '',
    description: '',
    sourceType: 'MANUAL'
  });

  // ১-ক্লিক এক্সপ্রেস প্রিসেটস
  const QUICK_PRESETS = [
    { title: 'চা-নাস্তা ৫০৳', amount: 50, category: 'Refreshments', icon: Coffee, desc: 'দোকানের চা-নাস্তা খরচ' },
    { title: 'চা-নাস্তা ১০০৳', amount: 100, category: 'Refreshments', icon: Coffee, desc: 'দোকানের চা-নাস্তা খরচ' },
    { title: 'যাতায়াত ৫০৳', amount: 50, category: 'Transport', icon: Truck, desc: 'মালামাল/স্টাফ যাতায়াত' },
    { title: 'কুরিয়ার ১৫০৳', amount: 150, category: 'Transport', icon: Truck, desc: 'পার্সেল বুকিং ফি' },
    { title: 'পরিচ্ছন্নতা ১০০৳', amount: 100, category: 'Maintenance', icon: Wrench, desc: 'দোকান ঝাড়ু/পরিচ্ছন্নতা' },
    { title: 'পলিথিন ব্যাগ ৫০০৳', amount: 500, category: 'Packaging', icon: Package, desc: 'প্যাকেজিং পলিথিন/ব্যাগ' }
  ];

  // খরচের ফর্ম স্টেট
  const [formData, setFormData] = useState({
    date: getLocalDateYYYYMMDD(),
    category: 'Refreshments',
    amount: '',
    paymentMethod: 'Cash',
    bankAccountId: '',
    staffId: '',
    payee: '',
    description: '',
    receiptImage: '',
    isKhuraki: false,
    recurringBillId: null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  // পে-রোল বা অন্য মডিউল থেকে সরাসরি প্রিফিল করা হলে ফর্ম সেট করা
  useEffect(() => {
    if (!initialPrefill) return;
    setFormData(prev => ({
      ...prev,
      date: initialPrefill.date || getLocalDateYYYYMMDD(),
      category: initialPrefill.category || 'Salary',
      staffId: initialPrefill.staffId || '',
      payee: initialPrefill.payee || '',
      amount: initialPrefill.amount || '',
      isKhuraki: Boolean(initialPrefill.isKhuraki),
      description: initialPrefill.description || ''
    }));
    setEditingExpenseId(null);
    setActiveTab('add');
    if (typeof onClearPrefill === 'function') {
      onClearPrefill();
    }
  }, [initialPrefill, onClearPrefill]);

  // নির্বাচিত স্টাফের চলতি মাসের উপস্থিতি দিন সংখ্যা
  const selectedStaffAttendanceDays = useMemo(() => {
    if (!formData.staffId || !Array.isArray(attendance)) return null;
    const currentMonth = (formData.date || getLocalDateYYYYMMDD()).slice(0, 7);
    const validStatuses = new Set(['present', 'onduty', 'completed', 'autoclosed']);
    return attendance.filter(a => {
      const matchesUser = String(a.UserID || a.userId || '').trim() === String(formData.staffId).trim();
      const matchesMonth = String(a.Date || a.date || '').startsWith(currentMonth);
      const stLower = String(a.Status || a.status || '').trim().toLowerCase();
      const hasShiftRecord = validStatuses.has(stLower) || Boolean(a.ClockIn || a.clockIn);
      return matchesUser && matchesMonth && hasShiftRecord;
    }).length;
  }, [formData.staffId, formData.date, attendance]);

  // ফিল্টারকৃত খরচের তালিকা
  const filteredExpenses = useMemo(() => {
    const list = Array.isArray(expenses) ? expenses : [];
    const today = new Date().toISOString().split('T')[0];
    const currentYearMonth = today.slice(0, 7);

    return list.filter(item => {
      const itemDate = String(item.Date || item.date || '');
      const method = String(item.PaymentMethod || item.paymentMethod || 'Cash');

      // কুইক চিপ ফিল্টার
      if (quickChip === 'today' && itemDate !== today) return false;
      if (quickChip === 'month' && !itemDate.startsWith(currentYearMonth)) return false;
      if (quickChip === 'cash' && method !== 'Cash') return false;
      if (quickChip === 'digital' && method === 'Cash') return false;
      if (quickChip === 'khuraki' && !item.isKhuraki && !String(item.Description || '').toLowerCase().includes('খোরাকি')) return false;

      // তারিখ ড্রপডাউন ফিল্টার (যদি কুইক চিপ 'all' হয় তবে কাজ করবে)
      if (quickChip === 'all') {
        if (dateRangeFilter === 'today' && itemDate !== today) return false;
        if (dateRangeFilter === 'month' && !itemDate.startsWith(currentYearMonth)) return false;
        if (dateRangeFilter === 'custom') {
          if (customStartDate && itemDate < customStartDate) return false;
          if (customEndDate && itemDate > customEndDate) return false;
        }
      }

      // ক্যাটাগরি ফিল্টার
      if (selectedCategoryFilter !== 'all' && item.Category !== selectedCategoryFilter) {
        return false;
      }

      // পেমেন্ট মেথড ফিল্টার
      if (selectedMethodFilter !== 'all' && method !== selectedMethodFilter) {
        return false;
      }

      // সার্চ ফিল্টার (ভাউচার আইডি, বিবরণ, ক্যাটাগরি, প্রাপক, ইউজার)
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase();
        const desc = String(item.Description || '').toLowerCase();
        const cat = String(item.Category || '').toLowerCase();
        const by = String(item.CreatedBy || '').toLowerCase();
        const payee = String(item.Payee || '').toLowerCase();
        const id = String(item.ExpenseID || '').toLowerCase();
        const met = method.toLowerCase();

        return (
          desc.includes(query) ||
          cat.includes(query) ||
          by.includes(query) ||
          payee.includes(query) ||
          id.includes(query) ||
          met.includes(query)
        );
      }

      return true;
    }).sort((a, b) => {
      const dateA = String(a.Date || a.date || '');
      const dateB = String(b.Date || b.date || '');
      if (dateA !== dateB) return dateB.localeCompare(dateA);
      return String(b.ExpenseID || '').localeCompare(String(a.ExpenseID || ''));
    });
  }, [
    expenses,
    quickChip,
    dateRangeFilter,
    customStartDate,
    customEndDate,
    selectedCategoryFilter,
    selectedMethodFilter,
    searchTerm
  ]);

  // পেজিনেশন স্লাইস
  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage) || 1;
  const paginatedExpenses = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredExpenses.slice(start, start + itemsPerPage);
  }, [filteredExpenses, currentPage, itemsPerPage]);

  // পেজ অ্যাডজাস্টমেন্ট যখন ফিল্টার বদলে যায়
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategoryFilter, selectedMethodFilter, quickChip, dateRangeFilter]);

  // পরিসংখ্যান হিসাব
  const stats = useMemo(() => {
    const list = Array.isArray(expenses) ? expenses : [];
    const today = new Date().toISOString().split('T')[0];
    const currentYearMonth = today.slice(0, 7);

    let totalThisMonth = 0;
    let cashThisMonth = 0;
    let digitalThisMonth = 0;

    let totalToday = 0;
    let cashToday = 0;

    const catSums = {};

    list.forEach(item => {
      const amt = Number(item.Amount) || 0;
      const itemDate = String(item.Date || item.date || '');
      const method = String(item.PaymentMethod || item.paymentMethod || 'Cash');

      if (itemDate === today) {
        totalToday += amt;
        if (method === 'Cash') cashToday += amt;
      }

      if (itemDate.startsWith(currentYearMonth)) {
        totalThisMonth += amt;
        if (method === 'Cash') {
          cashThisMonth += amt;
        } else {
          digitalThisMonth += amt;
        }

        const cat = item.Category || 'Other';
        catSums[cat] = (catSums[cat] || 0) + amt;
      }
    });

    let topCat = 'নাই';
    let maxCatAmt = 0;
    Object.entries(catSums).forEach(([c, amt]) => {
      if (amt > maxCatAmt) {
        maxCatAmt = amt;
        const found = EXPENSE_CATEGORIES.find(cat => cat.id === c);
        topCat = found ? found.name.split(' ')[0] : c;
      }
    });

    // ফিল্টারকৃত তালিকার সর্বমোট যোগফল
    const filteredTotalSum = filteredExpenses.reduce((sum, item) => sum + (Number(item.Amount) || 0), 0);
    const filteredCashSum = filteredExpenses
      .filter(i => (i.PaymentMethod || i.paymentMethod || 'Cash') === 'Cash')
      .reduce((sum, item) => sum + (Number(item.Amount) || 0), 0);

    return {
      totalThisMonth,
      cashThisMonth,
      digitalThisMonth,
      totalToday,
      cashToday,
      totalVouchers: list.length,
      topCategory: topCat,
      topCategoryAmount: maxCatAmt,
      filteredTotalSum,
      filteredCashSum,
      catSums
    };
  }, [expenses, filteredExpenses]);

  // নির্বাচিত স্টাফের চলতি মাসের খোরাকি / অগ্রিম হিসাব
  const currentStaffKhuraki = useMemo(() => {
    if (!formData.staffId) return { totalKhuraki: 0, entries: [] };
    const month = (formData.date || new Date().toISOString().split('T')[0]).slice(0, 7);
    return getStaffKhurakiSummary(formData.staffId, month);
  }, [formData.staffId, formData.date, expenses]);

  // তারিখ অনুযায়ী খরচের যোগফল ম্যাপ (বিক্রি বনাম খরচ তুলনার জন্য)
  const expenseByDateMap = useMemo(() => {
    const map = {};
    (Array.isArray(expenses) ? expenses : []).forEach((item) => {
      const d = String(item.Date || item.date || '').slice(0, 10);
      if (!d) return;
      map[d] = (map[d] || 0) + (Number(item.Amount !== undefined ? item.Amount : item.amount) || 0);
    });
    return map;
  }, [expenses]);

  // আজকের POS ইনভয়েস বিক্রির রেফারেন্স সারাংশ
  const posTodaySummary = useMemo(() => {
    const todayDhaka = getLocalDateYYYYMMDD();
    let count = 0;
    let cashTotal = 0;
    let digitalTotal = 0;
    let total = 0;

    (Array.isArray(salesHistory) ? salesHistory : []).forEach((sale) => {
      const rawTs = sale.Timestamp || sale.timestamp || sale.Date || sale.date || sale.CreatedAt;
      if (!rawTs) return;
      const saleDate = /^\d{4}-\d{2}-\d{2}$/.test(String(rawTs).trim())
        ? String(rawTs).trim()
        : getLocalDateYYYYMMDD(rawTs);
      if (saleDate !== todayDhaka) return;

      const grand = Number(sale.GrandTotal !== undefined ? sale.GrandTotal : (sale.grandTotal ?? sale.FinalTotal ?? sale.TotalAmount ?? 0)) || 0;
      const method = String(sale.PaymentMethod || sale.paymentMethod || 'Cash').toLowerCase();
      count++;
      total += grand;
      if (method === 'cash') {
        cashTotal += grand;
      } else {
        digitalTotal += grand;
      }
    });

    return { todayDhaka, count, cashTotal, digitalTotal, total };
  }, [salesHistory]);

  // দৈনিক বিক্রির খাতার ফিল্টারকৃত তালিকা
  const filteredDailySales = useMemo(() => {
    const list = Array.isArray(dailySales) ? dailySales : [];
    const todayDhaka = getLocalDateYYYYMMDD();
    const currentMonth = todayDhaka.slice(0, 7);

    return list
      .filter((item) => {
        const d = String(item.Date || item.date || '').slice(0, 10);
        if (dailySaleFilter === 'today' && d !== todayDhaka) return false;
        if (dailySaleFilter === 'month' && !d.startsWith(currentMonth)) return false;
        if (dailySaleFilter === 'custom') {
          if (dailySaleStartDate && d < dailySaleStartDate) return false;
          if (dailySaleEndDate && d > dailySaleEndDate) return false;
        }
        if (dailySaleSearch.trim()) {
          const q = dailySaleSearch.trim().toLowerCase();
          return (
            String(item.DailySaleID || '').toLowerCase().includes(q) ||
            String(item.ItemName || item.itemName || '').toLowerCase().includes(q) ||
            d.toLowerCase().includes(q) ||
            String(item.Description || '').toLowerCase().includes(q) ||
            String(item.CreatedBy || '').toLowerCase().includes(q) ||
            String(item.BankAccountName || '').toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const da = String(a.Date || a.date || '');
        const db = String(b.Date || b.date || '');
        if (da !== db) return db.localeCompare(da);
        return String(b.DailySaleID || '').localeCompare(String(a.DailySaleID || ''));
      });
  }, [dailySales, dailySaleFilter, dailySaleStartDate, dailySaleEndDate, dailySaleSearch]);

  // দৈনিক বিক্রির খাতা পরিসংখ্যান (আজ + মাস + ফিল্টার)
  const dailySalesStats = useMemo(() => {
    const list = Array.isArray(dailySales) ? dailySales : [];
    const todayDhaka = getLocalDateYYYYMMDD();
    const currentMonth = todayDhaka.slice(0, 7);

    let todaySalesTotal = 0;
    let todayCashSales = 0;
    let todayDigitalSales = 0;
    let todayDueSales = 0;
    let monthSalesTotal = 0;
    let monthCashSales = 0;
    let monthDigitalSales = 0;
    let monthDueSales = 0;

    list.forEach((item) => {
      const d = String(item.Date || item.date || '').slice(0, 10);
      const cash = Number(item.CashSales !== undefined ? item.CashSales : item.cashSales) || 0;
      const digital = Number(item.DigitalSales !== undefined ? item.DigitalSales : item.digitalSales) || 0;
      const due = Number(item.DueSales !== undefined ? item.DueSales : item.dueSales) || 0;
      const tot = Number(item.TotalSales !== undefined ? item.TotalSales : item.totalSales) || (cash + digital + due);

      if (d === todayDhaka) {
        todaySalesTotal += tot;
        todayCashSales += cash;
        todayDigitalSales += digital;
        todayDueSales += due;
      }
      if (d.startsWith(currentMonth)) {
        monthSalesTotal += tot;
        monthCashSales += cash;
        monthDigitalSales += digital;
        monthDueSales += due;
      }
    });

    const todayExpenseTotal = expenseByDateMap[todayDhaka] || 0;
    const todayNetBalance = todaySalesTotal - todayExpenseTotal;

    const filteredTotals = filteredDailySales.reduce(
      (acc, item) => {
        const cash = Number(item.CashSales !== undefined ? item.CashSales : item.cashSales) || 0;
        const digital = Number(item.DigitalSales !== undefined ? item.DigitalSales : item.digitalSales) || 0;
        const due = Number(item.DueSales !== undefined ? item.DueSales : item.dueSales) || 0;
        const tot = Number(item.TotalSales !== undefined ? item.TotalSales : item.totalSales) || (cash + digital + due);
        return {
          cash: acc.cash + cash,
          digital: acc.digital + digital,
          due: acc.due + due,
          total: acc.total + tot,
        };
      },
      { cash: 0, digital: 0, due: 0, total: 0 }
    );

    return {
      todaySalesTotal,
      todayCashSales,
      todayDigitalSales,
      todayDueSales,
      todayExpenseTotal,
      todayNetBalance,
      monthSalesTotal,
      monthCashSales,
      monthDigitalSales,
      monthDueSales,
      filteredTotals,
    };
  }, [dailySales, filteredDailySales, expenseByDateMap]);

  // ১-ক্লিক এক্সপ্রেস প্রিসেট হ্যান্ডলার
  const handleQuickPresetSave = async (preset) => {
    setIsSubmitting(true);
    setStatusMessage({ type: 'info', text: `${preset.title} সংরক্ষণ হচ্ছে...` });
    try {
      const payload = {
        ExpenseID: `EXP-QCK-${Date.now().toString().slice(-6)}`,
        Date: new Date().toISOString().split('T')[0],
        Category: preset.category,
        Amount: preset.amount,
        PaymentMethod: 'Cash',
        Payee: 'কাউন্টার ক্যাশ',
        Description: preset.desc,
        CreatedBy: activeUser?.FullName || activeUser?.UserName || 'Admin',
        isQuickPreset: true,
        sourceType: 'EXPENSES_MODAL_PRESET'
      };
      if (typeof onSaveExpense === 'function') {
        await onSaveExpense(payload);
      }
      setStatusMessage({ type: 'success', text: `${preset.title} সফলভাবে ক্যাশ ড্রয়ার ও খরচে সংরক্ষিত হয়েছে!` });
      setTimeout(() => setStatusMessage(null), 2500);
    } catch (err) {
      setStatusMessage({ type: 'error', text: getFriendlyErrorMessage(err, 'খরচ সংরক্ষণ করা যায়নি।') });
    } finally {
      setIsSubmitting(false);
    }
  };

  // স্মার্ট ন্যাচারাল ল্যাঙ্গুয়েজ টেক্সট পার্সার
  const parseSmartExpense = (text) => {
    if (!text || !text.trim()) return null;
    const t = text.toLowerCase().trim();
    const bnToEnMap = { '০':'0', '১':'1', '২':'2', '৩':'3', '৪':'4', '৫':'5', '৬':'6', '৭':'7', '৮':'8', '৯':'9' };
    const normalizedText = t.replace(/[০-৯]/g, d => bnToEnMap[d] || d);
    const matchAmount = normalizedText.match(/\b\d+(\.\d+)?\b/);
    const parsedAmount = matchAmount ? matchAmount[0] : '';

    let detectedCat = 'Other';
    if (/চা|নাস্তা|কফি|মিষ্টি|বিস্কুট|আপ্যায়ন|refreshment/.test(t)) detectedCat = 'Refreshments';
    else if (/রিকশা|ভাড়া|যাতায়াত|কুরিয়ার|পার্সেল|transport|truck/.test(t)) detectedCat = 'Transport';
    else if (/বিদ্যুৎ|ডেসকো|নেসকো|কারেন্ট|ওয়াইফাই|ইন্টারনেট|ডিশ|utility|bill/.test(t)) detectedCat = 'Utility';
    else if (/দোকান ভাড়া|ঘর ভাড়া|rent/.test(t)) detectedCat = 'Rent';
    else if (/বেতন|খোরাকি|বোনাস|অগ্রিম|salary|staff/.test(t)) detectedCat = 'Salary';
    else if (/ব্যাগ|পলিথিন|প্যাকেট|প্যাকেজিং|packaging/.test(t)) detectedCat = 'Packaging';
    else if (/ঝাড়ু|পরিচ্ছন্ন|মেরামত|লাইট|সুইচ|সাবান|maintenance|clean/.test(t)) detectedCat = 'Maintenance';
    else if (/বিজ্ঞাপন|ফেসবুক|পোস্টার|প্রচার|marketing/.test(t)) detectedCat = 'Marketing';

    let detectedMethod = 'Cash';
    if (/বিকাশ|bkash/.test(t)) detectedMethod = 'bKash';
    else if (/নগদ|nagad/.test(t)) detectedMethod = 'Nagad';
    else if (/ব্যাংক|bank|চেক|check/.test(t)) detectedMethod = 'Bank';
    else if (/কার্ড|card/.test(t)) detectedMethod = 'Card';

    const isKhurakiDetected = /খোরাকি|অগ্রিম/.test(t);

    return {
      amount: parsedAmount,
      category: detectedCat,
      paymentMethod: detectedMethod,
      isKhuraki: isKhurakiDetected,
      description: text.trim()
    };
  };

  const handleApplySmartInput = () => {
    const parsed = parseSmartExpense(smartInputText);
    if (!parsed || !parsed.amount) {
      notifyToast('অনুগ্রহ করে খরচের টাকার পরিমাণ সহ লিখুন (যেমন: "চা নাস্তা ৬০" বা "ডেসকো ৪৫০০ বিকাশ")', 'error');
      return;
    }
    setFormData(prev => ({
      ...prev,
      amount: parsed.amount,
      category: parsed.category,
      paymentMethod: parsed.paymentMethod,
      isKhuraki: parsed.isKhuraki,
      description: parsed.description
    }));
    setActiveTab('add');
    setStatusMessage({ type: 'success', text: `স্মার্ট পার্স সম্পন্ন: ${parsed.category} - ৳${parsed.amount} (${parsed.paymentMethod})` });
  };

  // রিকারিং বিল ১-ক্লিকে পরিশোধ প্রিপেয়ার
  const handlePayRecurringBill = (bill) => {
    setFormData({
      date: new Date().toISOString().split('T')[0],
      category: bill.category,
      amount: String(bill.defaultAmount || ''),
      paymentMethod: 'Cash',
      bankAccountId: '',
      staffId: '',
      payee: bill.payee || '',
      description: `${bill.title} পরিশোধ (চলতি মাস)`,
      receiptImage: '',
      isKhuraki: false,
      recurringBillId: bill.id
    });
    setEditingExpenseId(null);
    setStatusMessage(null);
    setActiveTab('add');
  };

  // ফর্ম এডিটিং সেটআপ
  const handleStartEdit = (expense) => {
    setEditingExpenseId(expense.ExpenseID);
    setFormData({
      date: expense.Date || expense.date || new Date().toISOString().split('T')[0],
      category: expense.Category || expense.category || 'Other',
      amount: String(expense.Amount !== undefined ? expense.Amount : ''),
      paymentMethod: expense.PaymentMethod || expense.paymentMethod || 'Cash',
      bankAccountId: expense.bankAccountId || expense.BankAccountId || '',
      staffId: expense.staffId || expense.StaffId || '',
      payee: expense.Payee || expense.payee || '',
      description: expense.Description || expense.description || '',
      receiptImage: expense.ReceiptImage || expense.receiptImage || '',
      isKhuraki: Boolean(expense.isKhuraki),
      recurringBillId: expense.recurringBillId || null
    });
    setStatusMessage(null);
    setActiveTab('add');
  };

  const handleCancelEdit = () => {
    setEditingExpenseId(null);
    setFormData({
      date: new Date().toISOString().split('T')[0],
      category: 'Refreshments',
      amount: '',
      paymentMethod: 'Cash',
      bankAccountId: '',
      staffId: '',
      payee: '',
      description: '',
      receiptImage: '',
      isKhuraki: false,
      recurringBillId: null
    });
    setStatusMessage(null);
    setActiveTab('list');
  };

  // ছবি আপলোড হ্যান্ডলার (রসিদ/মেমো)
  const handleReceiptImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      notifyToast('ছবির আকার সর্বোচ্চ ২ মেগাবাইট (2MB) হতে পারবে।', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setFormData(prev => ({ ...prev, receiptImage: event.target?.result || '' }));
    };
    reader.readAsDataURL(file);
  };

  // ফর্ম হ্যান্ডলার
  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = Number(formData.amount);
    if (!numAmount || numAmount <= 0) {
      setStatusMessage({ type: 'error', text: 'অনুগ্রহ করে খরচের সঠিক পরিমাণ লিখুন।' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const selectedBank = (bankAccounts || []).find(b => b.AccountID === formData.bankAccountId);

      const payload = {
        ExpenseID: editingExpenseId || undefined,
        Date: formData.date,
        Category: formData.category,
        Amount: numAmount,
        PaymentMethod: formData.paymentMethod,
        bankAccountId: formData.paymentMethod !== 'Cash' ? (formData.bankAccountId || '') : '',
        bankAccountName: selectedBank ? `${selectedBank.BankName} (${selectedBank.AccountNumber})` : '',
        staffId: formData.category === 'Salary' ? (formData.staffId || '') : '',
        Payee: formData.payee.trim(),
        Description: formData.description.trim(),
        ReceiptImage: formData.receiptImage,
        CreatedBy: activeUser?.FullName || activeUser?.UserName || 'Admin',
        isKhuraki: Boolean(formData.isKhuraki),
        recurringBillId: formData.recurringBillId || null,
        sourceType: 'EXPENSES_MODAL'
      };

      if (typeof onSaveExpense === 'function') {
        await onSaveExpense(payload);
      }

      const successText = editingExpenseId
        ? `ভাউচার #${editingExpenseId} সফলভাবে আপডেট হয়েছে!`
        : `৳${numAmount.toLocaleString('en-IN')} খরচ সফলভাবে এন্ট্রি হয়েছে!`;

      setStatusMessage({ type: 'success', text: successText });

      // ফর্ম রিসেট
      setFormData({
        date: new Date().toISOString().split('T')[0],
        category: 'Refreshments',
        amount: '',
        paymentMethod: 'Cash',
        bankAccountId: '',
        staffId: '',
        payee: '',
        description: '',
        receiptImage: '',
        isKhuraki: false,
        recurringBillId: null
      });
      setEditingExpenseId(null);

      setTimeout(() => {
        setActiveTab('list');
        setStatusMessage(null);
      }, 1200);
    } catch (err) {
      setStatusMessage({ type: 'error', text: getFriendlyErrorMessage(err, 'খরচ সংরক্ষণ করা যায়নি।') });
    } finally {
      setIsSubmitting(false);
    }
  };

  // কাস্টম ক্যাটাগরি তৈরি হ্যান্ডলার
  const handleCreateCustomCategory = (e) => {
    if (e) e.preventDefault();
    if (!newCategoryName.trim()) return;
    const created = saveCustomExpenseCategory(newCategoryName);
    if (created) {
      if (apiUrl) {
        postSaveCustomExpenseCategory(apiUrl, { CategoryID: created.id, Label: created.name }).catch(() => {});
      }
      const refreshed = getLocalExpenseCategories();
      setCategories(refreshed);
      setFormData(prev => ({ ...prev, category: created.id }));
      setDirectCategory(created.id);
      setNewCategoryName('');
      setShowAddCategoryModal(false);
      setStatusMessage({ type: 'success', text: `নতুন ব্যয়ের খাত "${created.name}" যুক্ত হয়েছে!` });
      setTimeout(() => setStatusMessage(null), 3000);
    }
  };

  // সরাসরি কুইক ইনপুট বার থেকে খরচ সংরক্ষণ
  const handleDirectQuickSubmit = async (e) => {
    if (e) e.preventDefault();
    const num = Number(directAmount);
    if (!num || num <= 0) {
      setStatusMessage({ type: 'error', text: 'অনুগ্রহ করে খরচের সঠিক টাকার পরিমাণ লিখুন।' });
      notifyToast('অনুগ্রহ করে খরচের সঠিক টাকার পরিমাণ লিখুন।', 'error');
      return;
    }
    setIsSubmitting(true);
    setStatusMessage({ type: 'info', text: 'খরচ সংরক্ষণ হচ্ছে...' });
    try {
      const payload = {
        ExpenseID: `EXP-DIR-${Date.now().toString().slice(-6)}`,
        Date: new Date().toISOString().split('T')[0],
        Category: directCategory,
        Amount: num,
        PaymentMethod: 'Cash',
        Payee: directNote.trim() || 'কাউন্টার ক্যাশ',
        Description: directNote.trim() || `${directCategory} বাবদ সরাসরি খরচ`,
        CreatedBy: activeUser?.FullName || activeUser?.UserName || 'Admin',
        isQuickPreset: false,
        sourceType: 'EXPENSES_DIRECT_BAR'
      };
      if (typeof onSaveExpense === 'function') {
        await onSaveExpense(payload);
      }
      setDirectAmount('');
      setDirectNote('');
      setStatusMessage({ type: 'success', text: `৳${num.toLocaleString('en-IN')} খরচ সফলভাবে সংরক্ষিত ও ড্রয়ারে সমন্বয় হয়েছে!` });
      setTimeout(() => setStatusMessage(null), 3000);
    } catch (err) {
      setStatusMessage({ type: 'error', text: getFriendlyErrorMessage(err, 'খরচ সংরক্ষণ করা যায়নি।') });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (expense) => {
    const expId = typeof expense === 'object' ? (expense.ExpenseID || expense.expenseId) : expense;
    const expObj = typeof expense === 'object' ? expense : expenses.find(e => (e.ExpenseID || e.expenseId) === expId);
    const amountTxt = expObj ? `৳${Number(expObj.Amount || expObj.amount || 0).toLocaleString('en-IN')}` : '';
    const catTxt = expObj ? ` (${expObj.Category || expObj.category || ''})` : '';

    const confirmed = await askConfirm({
      title: 'খরচের ভাউচার মুছে ফেলুন',
      message: `আপনি কি নিশ্চিত যে ভাউচার #${expId}${catTxt} ${amountTxt} মুছে ফেলতে চান?\n\nসতর্কতা: এটি আপনার ডিভাইস এবং ক্লাউড গুগল শিট ডাটাবেস উভয় স্থান থেকেই মুছে ফেলা হবে।`,
      confirmLabel: 'মুছে ফেলুন',
      isDestructive: true,
    });
    if (confirmed) {
      if (typeof onDeleteExpense === 'function') {
        onDeleteExpense(expId);
      }
    }
  };

  // CSV এক্সপোর্ট ফাংশন
  const handleExportCSV = () => {
    if (filteredExpenses.length === 0) {
      notifyToast('এক্সপোর্ট করার মতো কোনো খরচের রেকর্ড পাওয়া যায়নি।', 'error');
      return;
    }

    const headers = ['ভাউচার আইডি', 'তারিখ', 'ক্যাটাগরি', 'প্রাপক', 'বিবরণ', 'পেমেন্ট মাধ্যম', 'পরিমাণ (টাকা)', 'এন্ট্রি করেছেন'];
    const rows = filteredExpenses.map(item => {
      const catObj = EXPENSE_CATEGORIES.find(c => c.id === item.Category);
      const catName = catObj ? catObj.name : (item.Category || 'Other');
      return [
        `"${item.ExpenseID || ''}"`,
        `"${item.Date || item.date || ''}"`,
        `"${catName.replace(/"/g, '""')}"`,
        `"${(item.Payee || '').replace(/"/g, '""')}"`,
        `"${(item.Description || '').replace(/"/g, '""')}"`,
        `"${item.PaymentMethod || 'Cash'}"`,
        `"${Number(item.Amount) || 0}"`,
        `"${(item.CreatedBy || 'Admin').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStr = new Date().toISOString().split('T')[0];
    link.setAttribute('download', `দোকানের_খরচ_রিপোর্ট_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // থার্মাল প্রিন্ট হ্যান্ডলার
  const handlePrintThermal = () => {
    window.print();
  };

  // দৈনিক বিক্রি ফর্ম মোট হিসাব
  const dailySaleComputedTotal =
    (Number(dailySaleForm.cashSales) || 0) +
    (Number(dailySaleForm.digitalSales) || 0) +
    (Number(dailySaleForm.dueSales) || 0);

  const resetDailySaleForm = () => {
    setEditingDailySaleId(null);
    setDailySaleForm({
      itemName: '',
      cashSales: '',
      digitalSales: '',
      bankAccountId: '',
      dueSales: '',
      description: '',
      sourceType: 'MANUAL'
    });
    setDailySaleStatus(null);
  };

  // নির্বাচিত তারিখের (selectedSalesDate) অধীনে এন্ট্রিকৃত বিক্রির তালিকা ও যোগফল
  const selectedDateEntries = useMemo(() => {
    const targetDate = String(selectedSalesDate || getLocalDateYYYYMMDD()).slice(0, 10);
    return (Array.isArray(dailySales) ? dailySales : [])
      .filter((item) => String(item.Date || item.date || '').slice(0, 10) === targetDate)
      .sort((a, b) => String(b.Timestamp || b.DailySaleID || '').localeCompare(String(a.Timestamp || a.DailySaleID || '')));
  }, [dailySales, selectedSalesDate]);

  const selectedDateSummary = useMemo(() => {
    const targetDate = String(selectedSalesDate || getLocalDateYYYYMMDD()).slice(0, 10);
    const totals = selectedDateEntries.reduce(
      (acc, item) => {
        const cash = Number(item.CashSales !== undefined ? item.CashSales : item.cashSales) || 0;
        const digital = Number(item.DigitalSales !== undefined ? item.DigitalSales : item.digitalSales) || 0;
        const due = Number(item.DueSales !== undefined ? item.DueSales : item.dueSales) || 0;
        const tot = Number(item.TotalSales !== undefined ? item.TotalSales : item.totalSales) || (cash + digital + due);
        return {
          cash: acc.cash + cash,
          digital: acc.digital + digital,
          due: acc.due + due,
          total: acc.total + tot,
        };
      },
      { cash: 0, digital: 0, due: 0, total: 0 }
    );
    const dayExpense = expenseByDateMap[targetDate] || 0;
    return {
      ...totals,
      expense: dayExpense,
      net: totals.total - dayExpense,
    };
  }, [selectedDateEntries, selectedSalesDate, expenseByDateMap]);

  const handleDailySaleSubmit = async (e) => {
    e.preventDefault();
    const cleanItem = dailySaleForm.itemName.trim();
    const cash = Number(dailySaleForm.cashSales) || 0;
    const digital = Number(dailySaleForm.digitalSales) || 0;
    const due = Number(dailySaleForm.dueSales) || 0;
    const total = cash + digital + due;

    if (!cleanItem) {
      setDailySaleStatus({ type: 'error', text: 'অনুগ্রহ করে কী আইটেম বা পণ্য বিক্রি হয়েছে তা লিখুন।' });
      return;
    }
    if (cash < 0 || digital < 0 || due < 0 || total <= 0) {
      setDailySaleStatus({ type: 'error', text: 'অনুগ্রহ করে নগদ, ডিজিটাল বা বাকি খাতে ০-এর বেশি বিক্রির পরিমাণ লিখুন।' });
      return;
    }

    const activeDate = selectedSalesDate || getLocalDateYYYYMMDD();
    setDailySaleSubmitting(true);
    setDailySaleStatus(null);
    try {
      const selectedBank = (bankAccounts || []).find((b) => b.AccountID === dailySaleForm.bankAccountId);
      const payload = {
        DailySaleID: editingDailySaleId || undefined,
        Date: activeDate,
        ItemName: cleanItem,
        CashSales: cash,
        DigitalSales: digital,
        BankAccountId: digital > 0 ? (dailySaleForm.bankAccountId || '') : '',
        BankAccountName: digital > 0 && selectedBank ? `${selectedBank.BankName} (${selectedBank.AccountNumber})` : '',
        DueSales: due,
        TotalSales: total,
        PaymentMethod: digital > 0 && cash === 0 ? 'Digital' : (cash > 0 && digital > 0 ? 'Mixed' : 'Cash'),
        SourceType: dailySaleForm.sourceType || 'MANUAL',
        Description: dailySaleForm.description.trim() || cleanItem,
        CreatedBy: activeUser?.FullName || activeUser?.UserName || 'Admin',
      };

      if (typeof onSaveDailySale === 'function') {
        await onSaveDailySale(payload);
      }

      setDailySaleStatus({
        type: 'success',
        text: editingDailySaleId
          ? `এন্ট্রি #${editingDailySaleId} (${cleanItem}) সফলভাবে আপডেট হয়েছে!`
          : `"${cleanItem}" — ৳${total.toLocaleString('en-IN')} (${activeDate}) সংরক্ষিত হয়েছে!`,
      });
      setEditingDailySaleId(null);
      setDailySaleForm({
        itemName: '',
        cashSales: '',
        digitalSales: '',
        bankAccountId: '',
        dueSales: '',
        description: '',
        sourceType: 'MANUAL'
      });
      setTimeout(() => setDailySaleStatus(null), 3000);
    } catch (err) {
      setDailySaleStatus({ type: 'error', text: getFriendlyErrorMessage(err, 'দৈনিক বিক্রি সংরক্ষণ করা যায়নি।') });
    } finally {
      setDailySaleSubmitting(false);
    }
  };

  const handleStartEditDailySale = (record) => {
    const recDate = String(record.Date || record.date || getLocalDateYYYYMMDD()).slice(0, 10);
    setSelectedSalesDate(recDate);
    setEditingDailySaleId(record.DailySaleID);
    setDailySaleForm({
      itemName: String(record.ItemName || record.itemName || record.Description || ''),
      cashSales: String(record.CashSales ?? ''),
      digitalSales: String(record.DigitalSales ?? ''),
      bankAccountId: String(record.BankAccountId || ''),
      dueSales: String(record.DueSales ?? ''),
      description: String(record.Description || ''),
      sourceType: String(record.SourceType || record.sourceType || 'MANUAL')
    });
    setDailySaleStatus(null);
    setActiveTab('sales');
  };

  const handleDeleteDailySaleRecord = async (record) => {
    const id = typeof record === 'object' ? record.DailySaleID : record;
    const itemTxt = typeof record === 'object' && (record.ItemName || record.itemName)
      ? ` "${record.ItemName || record.itemName}"`
      : '';
    const totalTxt = typeof record === 'object' ? ` (৳${(Number(record.TotalSales) || 0).toLocaleString('en-IN')})` : '';
    const confirmed = await askConfirm({
      title: 'দৈনিক বিক্রি এন্ট্রি মুছে ফেলুন',
      message: `আপনি কি নিশ্চিত যে${itemTxt}${totalTxt} (#${id}) এন্ট্রিটি মুছে ফেলতে চান?\n\nএটি লোকাল স্টোরেজ, ক্যাশ ড্রয়ার ও গুগল শিট ডাটাবেস থেকে মুছে যাবে।`,
      confirmLabel: 'মুছে ফেলুন',
      isDestructive: true,
    });
    if (confirmed && typeof onDeleteDailySale === 'function') {
      if (editingDailySaleId && String(editingDailySaleId) === String(id)) {
        resetDailySaleForm();
      }
      await onDeleteDailySale(id);
    }
  };

  const handleFillFromPosToday = () => {
    setSelectedSalesDate(posTodaySummary.todayDhaka);
    setDailySaleForm((prev) => ({
      ...prev,
      itemName: prev.itemName || `POS বিক্রি (${posTodaySummary.count}টি বিল)`,
      cashSales: posTodaySummary.cashTotal > 0 ? String(posTodaySummary.cashTotal) : prev.cashSales,
      digitalSales: posTodaySummary.digitalTotal > 0 ? String(posTodaySummary.digitalTotal) : prev.digitalSales,
      description: prev.description || `POS থেকে প্রাপ্ত আজকের ${posTodaySummary.count}টি বিলের বিক্রি`,
      sourceType: 'POS_SYNC'
    }));
  };

  const handleExportDailySalesCSV = () => {
    if (filteredDailySales.length === 0) {
      notifyToast('এক্সপোর্ট করার মতো কোনো দৈনিক বিক্রির রেকর্ড পাওয়া যায়নি।', 'error');
      return;
    }
    const headers = ['বিক্রি আইডি', 'তারিখ', 'বিক্রিত আইটেম', 'নগদ বিক্রি', 'ডিজিটাল/ব্যাংক বিক্রি', 'অ্যাকাউন্ট', 'বাকি বিক্রি', 'মোট বিক্রি', 'বিবরণ', 'এন্ট্রি করেছেন'];
    const rows = filteredDailySales.map((item) => [
      `"${item.DailySaleID || ''}"`,
      `"${item.Date || ''}"`,
      `"${(item.ItemName || item.itemName || '').replace(/"/g, '""')}"`,
      `"${Number(item.CashSales) || 0}"`,
      `"${Number(item.DigitalSales) || 0}"`,
      `"${(item.BankAccountName || '').replace(/"/g, '""')}"`,
      `"${Number(item.DueSales) || 0}"`,
      `"${Number(item.TotalSales) || 0}"`,
      `"${(item.Description || '').replace(/"/g, '""')}"`,
      `"${(item.CreatedBy || 'Admin').replace(/"/g, '""')}"`
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `দৈনিক_বিক্রির_হিসাব_${getLocalDateYYYYMMDD()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const buildWhatsAppDailySummaryText = () => {
    const today = getLocalDateYYYYMMDD();
    const todayList = (expenses || []).filter(e => String(e.Date || e.date || '') === today);
    const catBreakdown = {};
    todayList.forEach(e => {
      const c = e.Category || 'Other';
      catBreakdown[c] = (catBreakdown[c] || 0) + (Number(e.Amount) || 0);
    });
    const catLines = Object.entries(catBreakdown).map(([cat, amt]) => {
      const found = EXPENSE_CATEGORIES.find(c => c.id === cat);
      const name = found ? found.name.split(' ')[0] : cat;
      return `• ${name}: ৳${amt.toLocaleString('en-IN')}`;
    }).join('\n');

    return `${storeName || 'Enterprise POS'} — দৈনিক আয়-ব্যয়ের সারাংশ
তারিখ: ${new Date().toLocaleDateString('bn-BD')}
------------------------------------
আজকের বিক্রি (খাতা): ৳${dailySalesStats.todaySalesTotal.toLocaleString('en-IN')}
• নগদ বিক্রি: ৳${dailySalesStats.todayCashSales.toLocaleString('en-IN')}
• ডিজিটাল/ব্যাংক: ৳${dailySalesStats.todayDigitalSales.toLocaleString('en-IN')}
• বাকি বিক্রি: ৳${dailySalesStats.todayDueSales.toLocaleString('en-IN')}
------------------------------------
মোট ব্যয়: ৳${dailySalesStats.todayExpenseTotal.toLocaleString('en-IN')} (মোট ${todayList.length}টি ভাউচার)
• ক্যাশ ড্রয়ার থেকে: ৳${stats.cashToday.toLocaleString('en-IN')}
• ব্যাংক/ডিজিটাল: ৳${(dailySalesStats.todayExpenseTotal - stats.cashToday).toLocaleString('en-IN')}
------------------------------------
নিট জমা (বিক্রি − খরচ): ${dailySalesStats.todayNetBalance < 0 ? '-' : ''}৳${Math.abs(dailySalesStats.todayNetBalance).toLocaleString('en-IN')}
------------------------------------
খাতভিত্তিক ব্যয়ের বিবরণ:
${catLines || '• আজ কোনো খরচ হয়নি'}
------------------------------------
রিপোর্ট প্রস্তুতকারী: ${activeUser?.FullName || 'Admin'}`;
  };

  if (!isOpen && !embedded) return null;

  return (
    <div
      className={
        embedded
          ? "w-full flex-1 flex flex-col min-h-0 bg-transparent"
          : "fixed inset-0 bg-neutral-900/40 flex items-center justify-center p-2 sm:p-4 z-[100]"
      }
      style={embedded ? {} : { zIndex: 100 }}
    >
      <div
        className={
          embedded
            ? "bg-white w-full flex-1 min-h-[calc(100dvh-6.5rem)] rounded-lg flex flex-col overflow-hidden border border-neutral-200/80"
            : "bg-white w-full max-w-5xl rounded-lg flex flex-col max-h-[94vh] overflow-hidden border border-neutral-200/80"
        }
      >
        {/* =========================================================================
            ১. আধুনিক হেডার বার
            ========================================================================= */}
        <div className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[#111111] px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[#111111]">
                  দোকানের খরচের খাতা
                </h2>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F5F5F5] text-[#525252] border border-neutral-200/80">
                  দৈনন্দিন ব্যয় ও হিসাব
                </span>
              </div>
              <p className="text-xs text-[#525252] mt-0.5">
                দোকান ভাড়া, ইউটিলিটি বিল, স্টাফ বেতন, নাস্তা ও দৈনন্দিন ব্যয়ের পূর্ণাঙ্গ খতিয়ান
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* হোয়াটসঅ্যাপ সারাংশ বাটন */}
            <button
              type="button"
              onClick={() => setShowWhatsAppModal(true)}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-[#15803D] text-xs font-medium border border-emerald-200/80 transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
              title="আজকের খরচের হোয়াটসঅ্যাপ সারাংশ দেখুন ও কপি করুন"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp সারাংশ</span>
            </button>

            {/* কুইক অ্যাকশন বাটন */}
            {activeTab === 'list' && (
              <>
                <button
                  onClick={handleExportCSV}
                  className="hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-[#F5F5F5] text-[#111111] text-xs font-medium border border-neutral-200/80 transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
                  title="ফিল্টারকৃত ডেটা এক্সেল / CSV ফাইলে ডাউনলোড করুন"
                >
                  <Download className="w-3.5 h-3.5 text-[#15803D]" />
                  <span>এক্সপোর্ট CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sales')}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-[#15803D] text-xs font-medium border border-emerald-200/80 transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>বিক্রির হিসাব</span>
                </button>
                <button
                  onClick={() => {
                    handleCancelEdit();
                    setActiveTab('add');
                  }}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>নতুন খরচ</span>
                </button>
              </>
            )}
            {activeTab === 'sales' && (
              <button
                type="button"
                onClick={handleExportDailySalesCSV}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-[#F5F5F5] text-[#111111] text-xs font-medium border border-neutral-200/80 transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
                title="দৈনিক বিক্রির হিসাব CSV ফাইলে ডাউনলোড করুন"
              >
                <Download className="w-3.5 h-3.5 text-[#15803D]" />
                <span>বিক্রি CSV</span>
              </button>
            )}

            <button
              onClick={onClose}
              className={`transition-colors cursor-pointer flex items-center justify-center rounded-md border border-neutral-200/80 min-h-[44px] sm:min-h-[36px] ${
                embedded
                  ? 'px-3 py-1.5 bg-white hover:bg-[#F5F5F5] text-[#111111] font-medium text-xs'
                  : 'min-w-[44px] sm:min-w-[36px] bg-white hover:bg-[#F5F5F5] text-[#737373] hover:text-[#111111]'
              }`}
              title={embedded ? "ক্যাটালগে ফিরে যান" : "বন্ধ করুন"}
            >
              {embedded ? (
                <>
                  <span className="text-sm font-semibold mr-1">←</span>
                  <span>ক্যাটালগ</span>
                </>
              ) : (
                <X className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* =========================================================================
            ২. স্মার্ট ফাইন্যান্সিয়াল KPI কার্ড
            ========================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 p-3.5 sm:p-4 bg-[#FAFAFA] border-b border-neutral-200/80 shrink-0">
          
          {/* কার্ড ১: চলতি মাসের মোট খরচ */}
          <div className="bg-white p-3 sm:p-3.5 rounded-lg border border-neutral-200/80 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#525252]">চলতি মাসের খরচ</span>
              <div className="w-6 h-6 rounded-md bg-red-50 text-[#B91C1C] flex items-center justify-center">
                <Receipt className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#B91C1C] mt-1">
              {currencySymbol}{stats.totalThisMonth.toLocaleString('en-IN')}
            </p>
            <div className="flex items-center justify-between text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80 font-mono tabular-nums">
              <span>নগদ: {currencySymbol}{stats.cashThisMonth.toLocaleString('en-IN')}</span>
              <span>অনলাইন: {currencySymbol}{stats.digitalThisMonth.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* কার্ড ২: আজকের খরচ (নগদ সহ) */}
          <div className="bg-white p-3 sm:p-3.5 rounded-lg border border-neutral-200/80 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#525252]">আজকের খরচ</span>
              <div className="w-6 h-6 rounded-md bg-amber-50 text-[#B45309] flex items-center justify-center">
                <Calendar className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#B45309] mt-1">
              {currencySymbol}{stats.totalToday.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80 flex items-center justify-between">
              <span>ক্যাশ ড্রয়ার থেকে:</span>
              <span className="font-semibold font-mono tabular-nums text-[#B45309]">{currencySymbol}{stats.cashToday.toLocaleString('en-IN')}</span>
            </p>
          </div>

          {/* কার্ড ৩: নগদ ক্যাশ ব্যয় (ক্যাশ ড্রয়ার কর্তন) */}
          <div className="bg-white p-3 sm:p-3.5 rounded-lg border border-neutral-200/80 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#525252]">নগদ ক্যাশ ব্যয় (মাসিক)</span>
              <div className="w-6 h-6 rounded-md bg-emerald-50 text-[#15803D] flex items-center justify-center">
                <Banknote className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#15803D] mt-1">
              {currencySymbol}{stats.cashThisMonth.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80 flex items-center space-x-1">
              <ArrowDownRight className="w-3 h-3 text-[#15803D]" />
              <span>ক্যাশ ড্রয়ার EOD ক্লোজিংয়ে যুক্ত</span>
            </p>
          </div>

          {/* কার্ড ৪: সর্বোচ্চ ব্যয়ের খাত */}
          <div className="bg-white p-3 sm:p-3.5 rounded-lg border border-neutral-200/80 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#525252]">সর্বোচ্চ ব্যয়ের খাত</span>
              <div className="w-6 h-6 rounded-md bg-[#F5F5F5] text-[#0F172A] flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            </div>
            <p className="text-base sm:text-lg font-semibold text-[#111111] mt-1 truncate" title={stats.topCategory}>
              {stats.topCategory}
            </p>
            <p className="text-[11px] text-[#525252] font-mono tabular-nums font-medium mt-1 pt-1 border-t border-neutral-200/80">
              ব্যয়: {currencySymbol}{stats.topCategoryAmount.toLocaleString('en-IN')}
            </p>
          </div>

        </div>

        {/* =========================================================================
            ২.৫. ৩-সেকেন্ড ১-ট্যাপ কুইক এক্সপ্রেস বার (Quick Presets)
            ========================================================================= */}
        <div className="bg-[#F5F5F5] px-4 sm:px-6 py-2.5 border-b border-neutral-200/80 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center space-x-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#0F172A] shrink-0" />
            <span className="text-xs font-semibold text-[#111111] flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-[#B45309]" />
              <span>১-ট্যাপ কুইক খরচ (৩ সেকেন্ড):</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {QUICK_PRESETS.map((preset, pIdx) => {
              const IconComp = preset.icon;
              return (
                <button
                  key={pIdx}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleQuickPresetSave(preset)}
                  className="px-2.5 py-1.5 rounded-md bg-white hover:bg-[#0F172A] text-[#111111] hover:text-white border border-neutral-200/80 hover:border-[#0F172A] text-xs font-medium transition-colors flex items-center space-x-1.5 shrink-0 cursor-pointer disabled:opacity-50 min-h-[44px] sm:min-h-[36px] group"
                  title={`${preset.desc} — ক্লিক করলেই ক্যাশ ড্রয়ার ও খরচে সেভ হবে`}
                >
                  <IconComp className="w-3.5 h-3.5 text-[#525252] group-hover:text-white" />
                  <span className="font-mono tabular-nums">{preset.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* =========================================================================
            ৩. ট্যাব নেভিগেশন
            ========================================================================= */}
        <div className="flex items-center justify-between border-b border-neutral-200/80 px-4 sm:px-6 bg-white shrink-0 overflow-x-auto">
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setActiveTab('list');
                setEditingExpenseId(null);
              }}
              className={`py-2.5 px-4 font-medium text-xs sm:text-sm transition-colors border-b-2 flex items-center space-x-2 cursor-pointer whitespace-nowrap min-h-[44px] sm:min-h-[36px] ${
                activeTab === 'list'
                  ? 'border-[#0F172A] text-[#111111] font-semibold'
                  : 'border-transparent text-[#525252] hover:text-[#111111]'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>খরচের তালিকা (<span className="font-mono tabular-nums">{filteredExpenses.length}</span>)</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('add');
              }}
              className={`py-2.5 px-4 font-medium text-xs sm:text-sm transition-colors border-b-2 flex items-center space-x-2 cursor-pointer whitespace-nowrap min-h-[44px] sm:min-h-[36px] ${
                activeTab === 'add'
                  ? 'border-[#0F172A] text-[#111111] font-semibold'
                  : 'border-transparent text-[#525252] hover:text-[#111111]'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>{editingExpenseId ? `ভাউচার সংশোধন (#${editingExpenseId})` : 'নতুন খরচ যোগ করুন'}</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('recurring');
                setEditingExpenseId(null);
              }}
              className={`py-2.5 px-4 font-medium text-xs sm:text-sm transition-colors border-b-2 flex items-center space-x-2 cursor-pointer whitespace-nowrap min-h-[44px] sm:min-h-[36px] ${
                activeTab === 'recurring'
                  ? 'border-[#0F172A] text-[#111111] font-semibold'
                  : 'border-transparent text-[#525252] hover:text-[#111111]'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span>মাসিক ফিক্সড বিল (<span className="font-mono tabular-nums">{recurringBills.length}</span>)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('sales');
                setEditingExpenseId(null);
              }}
              className={`py-2.5 px-4 font-medium text-xs sm:text-sm transition-colors border-b-2 flex items-center space-x-2 cursor-pointer whitespace-nowrap min-h-[44px] sm:min-h-[36px] ${
                activeTab === 'sales'
                  ? 'border-[#15803D] text-[#15803D] font-semibold'
                  : 'border-transparent text-[#525252] hover:text-[#15803D]'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>বিক্রির খাতা (<span className="font-mono tabular-nums">{(dailySales || []).length}</span>)</span>
            </button>
          </div>

          {activeTab === 'list' && (
            <div className="hidden sm:flex items-center text-xs text-[#525252] space-x-2">
              <span>মোট ভাউচার: <strong className="text-[#111111] font-mono tabular-nums">{expenses.length}</strong> টি</span>
            </div>
          )}
        </div>

        {/* =========================================================================
            ৪. বডি কন্টেন্ট (ট্যাব ১: তালিকা | ট্যাব ২: যোগ/এডিট ফর্ম)
            ========================================================================= */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 bg-[#FAFAFA]">
          
          {/* ট্যাব ১: খরচের তালিকা ভিউ */}
          {activeTab === 'list' && (
            <div className="space-y-3.5">

              {/* সরাসরি কুইক ইনপুট বার (Direct 1-Line Quick Expense Bar) */}
              <div className="bg-white p-3.5 sm:p-4 rounded-lg border border-neutral-200/80 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-md bg-[#0F172A] text-white flex items-center justify-center text-xs font-semibold">
                      <PlusCircle className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-[#111111]">
                      সরাসরি যেকোনো কাস্টম খরচ এন্ট্রি করুন:
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddCategoryModal(true)}
                    className="text-[11px] font-medium text-[#111111] bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 px-2.5 py-1 rounded-md transition-colors cursor-pointer flex items-center gap-1 self-start sm:self-auto min-h-[44px] sm:min-h-[36px]"
                    title="নিজের ইচ্ছেমতো নতুন খাতের নাম যোগ করুন"
                  >
                    <PlusCircle className="w-3 h-3" />
                    <span>+ নতুন ব্যয়ের খাত (Category) তৈরি</span>
                  </button>
                </div>

                <form onSubmit={handleDirectQuickSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                  {/* টাকার পরিমাণ */}
                  <div className="sm:col-span-3">
                    <label htmlFor="exp-direct-amount" className="sr-only">খরচের টাকার পরিমাণ</label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono font-semibold text-[#737373]">
                        {currencySymbol}
                      </span>
                      <input
                        id="exp-direct-amount"
                        type="number"
                        min="1"
                        step="any"
                        required
                        aria-invalid={Boolean(statusMessage?.type === 'error' && (!Number(directAmount) || Number(directAmount) <= 0))}
                        placeholder="টাকার পরিমাণ *"
                        value={directAmount}
                        onChange={(e) => setDirectAmount(e.target.value)}
                        className="w-full pl-7 pr-2.5 py-2 text-xs font-mono tabular-nums font-semibold text-[#B91C1C] bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>
                  </div>

                  {/* ক্যাটাগরি */}
                  <div className="sm:col-span-3">
                    <label htmlFor="exp-direct-cat" className="sr-only">খরচের ক্যাটাগরি</label>
                    <select
                      id="exp-direct-cat"
                      value={directCategory}
                      onChange={(e) => setDirectCategory(e.target.value)}
                      className="w-full px-2.5 py-2 text-xs font-medium bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    >
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* প্রাপক ও বিবরণ */}
                  <div className="sm:col-span-4">
                    <label htmlFor="exp-direct-note" className="sr-only">প্রাপক বা খরচের বিবরণ</label>
                    <input
                      id="exp-direct-note"
                      type="text"
                      placeholder="প্রাপক বা খরচের বিবরণ (যেমন: দোকান ডেকোরেশন)..."
                      value={directNote}
                      onChange={(e) => setDirectNote(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                  </div>

                  {/* সাবমিট বাটন */}
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      disabled={isSubmitting || !directAmount}
                      className="w-full py-2 bg-[#0F172A] hover:bg-slate-800 text-white font-medium text-xs rounded-md transition-colors flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 min-h-[44px] sm:min-h-[36px]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>খরচ সেভ</span>
                    </button>
                  </div>
                </form>
                <FieldError message={statusMessage?.type === 'error' ? statusMessage.text : ''} />

                {statusMessage && activeTab === 'list' && (
                  <div
                    className={`p-2 rounded-md text-[11px] font-medium flex items-center space-x-1.5 border ${
                      statusMessage.type === 'success'
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                        : statusMessage.type === 'info'
                        ? 'bg-[#F5F5F5] text-[#111111] border-neutral-200/80'
                        : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                    }`}
                  >
                    {statusMessage.type === 'success' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#15803D]" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#B91C1C]" />
                    )}
                    <span>{statusMessage.text}</span>
                  </div>
                )}
              </div>
              
              {/* ফিল্টার কন্ট্রোল বক্স */}
              <div className="bg-white p-3.5 rounded-lg border border-neutral-200/80 space-y-3">
                
                {/* সার্চ বক্স ও কুইক চিপস */}
                <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
                  {/* সার্চ বক্স */}
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="ভাউচার নং, প্রাপক, বিবরণ বা ইউজার দিয়ে খুঁজুন..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-8 py-1.5 text-xs sm:text-sm rounded-md border border-neutral-200/80 focus:outline-none focus:border-[#0F172A] bg-[#FAFAFA] focus:bg-white text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                    {searchTerm && (
                      <button
                        onClick={() => setSearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#111111]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* কুইক ফিল্টার চিপস */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'month', label: 'চলতি মাস' },
                      { id: 'today', label: 'আজকের' },
                      { id: 'cash', label: 'ক্যাশ খরচ' },
                      { id: 'digital', label: 'ডিজিটাল/ব্যাংক' },
                      { id: 'khuraki', label: 'স্টাফ খোরাকি' },
                      { id: 'all', label: 'সকল ভাউচার' }
                    ].map(chip => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => {
                          setQuickChip(chip.id);
                          if (chip.id !== 'all') {
                            setDateRangeFilter(chip.id === 'today' ? 'today' : chip.id === 'month' ? 'month' : 'all');
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer border min-h-[44px] sm:min-h-[36px] ${
                          quickChip === chip.id
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#F5F5F5] hover:bg-neutral-200/70 text-[#525252] border-neutral-200/80'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* অ্যাডভান্সড ড্রপডাউন ফিল্টারসমূহ */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-200/80 text-xs">
                  
                  {/* ক্যাটাগরি ফিল্টার */}
                  <div>
                    <label className="block text-[11px] font-medium text-[#525252] mb-1">ক্যাটাগরি</label>
                    <select
                      value={selectedCategoryFilter}
                      onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200/80 bg-white text-[#111111] focus:outline-none focus:border-[#0F172A] cursor-pointer min-h-[44px] sm:min-h-[36px]"
                    >
                      <option value="all">সকল খাত</option>
                      {categories.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* পেমেন্ট মেথড ফিল্টার */}
                  <div>
                    <label className="block text-[11px] font-medium text-[#525252] mb-1">পেমেন্ট মাধ্যম</label>
                    <select
                      value={selectedMethodFilter}
                      onChange={(e) => setSelectedMethodFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200/80 bg-white text-[#111111] focus:outline-none focus:border-[#0F172A] cursor-pointer min-h-[44px] sm:min-h-[36px]"
                    >
                      <option value="all">সকল মাধ্যম</option>
                      <option value="Cash">Cash (ক্যাশ)</option>
                      <option value="bKash">bKash (বিকাশ)</option>
                      <option value="Nagad">Nagad (নগদ)</option>
                      <option value="Bank">Bank (ব্যাংক)</option>
                      <option value="Card">Card (কার্ড)</option>
                    </select>
                  </div>

                  {/* কাস্টম তারিখ রেঞ্জ (শুরু) */}
                  <div>
                    <label className="block text-[11px] font-medium text-[#525252] mb-1">তারিখ হতে</label>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => {
                        setCustomStartDate(e.target.value);
                        setQuickChip('all');
                        setDateRangeFilter('custom');
                      }}
                      className="w-full px-2 py-1 rounded-md border border-neutral-200/80 bg-white text-[#111111] font-mono tabular-nums focus:outline-none focus:border-[#0F172A] min-h-[44px] sm:min-h-[36px]"
                    />
                  </div>

                  {/* কাস্টম তারিখ রেঞ্জ (শেষ) */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] font-medium text-[#525252]">পর্যন্ত</label>
                      {(customStartDate || customEndDate || selectedCategoryFilter !== 'all' || selectedMethodFilter !== 'all' || searchTerm) && (
                        <button
                          onClick={() => {
                            setSearchTerm('');
                            setSelectedCategoryFilter('all');
                            setSelectedMethodFilter('all');
                            setCustomStartDate('');
                            setCustomEndDate('');
                            setQuickChip('month');
                            setDateRangeFilter('month');
                          }}
                          className="text-[10px] text-[#B91C1C] hover:underline font-medium cursor-pointer flex items-center space-x-0.5"
                          title="ফিল্টার রিসেট করুন"
                        >
                          <RotateCcw className="w-2.5 h-2.5" />
                          <span>রিসেট</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => {
                        setCustomEndDate(e.target.value);
                        setQuickChip('all');
                        setDateRangeFilter('custom');
                      }}
                      className="w-full px-2 py-1 rounded-md border border-neutral-200/80 bg-white text-[#111111] font-mono tabular-nums focus:outline-none focus:border-[#0F172A] min-h-[44px] sm:min-h-[36px]"
                    />
                  </div>

                </div>

              </div>

              {/* খরচের টেবিল */}
              {filteredExpenses.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title="কোনো খরচের রেকর্ড পাওয়া যায়নি"
                  description="নির্বাচিত ফিল্টারে কোনো খরচ নেই অথবা নতুন খরচ এন্ট্রি করা হয়নি।"
                  actionLabel="নতুন খরচ এন্ট্রি করুন"
                  onAction={() => {
                    handleCancelEdit();
                    setActiveTab('add');
                  }}
                />
              ) : (
                <div className="bg-white rounded-lg border border-neutral-200/80 overflow-hidden flex flex-col">
                  {/* মোবাইল (< md) স্ট্যাকড কার্ড ফ্যালব্যাক */}
                  <div className="md:hidden divide-y divide-neutral-200/80">
                    {paginatedExpenses.map((exp, idx) => {
                      const catObj = EXPENSE_CATEGORIES.find(c => c.id === exp.Category) || {
                        name: exp.Category || 'Other',
                        color: 'text-[#525252] bg-[#F5F5F5] border-neutral-200/80'
                      };
                      const IconComp = CATEGORY_ICONS[exp.Category] || FileText;
                      return (
                        <div key={exp.ExpenseID || idx} className="p-4 space-y-2 text-xs">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-mono tabular-nums font-semibold text-[#111111]">
                                {exp.Date || exp.date || 'N/A'} • #{exp.ExpenseID || 'EXP'}
                              </div>
                              <div className="text-[#525252] truncate mt-0.5">
                                {exp.Payee ? `${exp.Payee} — ` : ''}{exp.Description || 'কোনো বিবরণ নেই'}
                              </div>
                            </div>
                            <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10.5px] font-medium border shrink-0 ${catObj.color}`}>
                              <IconComp className="w-3 h-3" />
                              <span>{catObj.name.split(' ')[0]}</span>
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="font-semibold font-mono tabular-nums text-sm text-[#B91C1C]">
                              {currencySymbol}{(Number(exp.Amount) || 0).toLocaleString('en-IN')}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingVoucher(exp)}
                                aria-label="ভাউচার স্লিপ প্রিন্ট করুন"
                                className="min-w-[44px] min-h-[44px] rounded-md border border-neutral-200/80 text-[#525252] hover:text-[#111111] flex items-center justify-center cursor-pointer"
                              >
                                <Printer className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartEdit(exp)}
                                aria-label="ভাউচার সংশোধন করুন"
                                className="min-w-[44px] min-h-[44px] rounded-md border border-neutral-200/80 text-[#525252] hover:text-[#B45309] flex items-center justify-center cursor-pointer"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(exp)}
                                aria-label="ভাউচার মুছুন"
                                className="min-w-[44px] min-h-[44px] rounded-md border border-neutral-200/80 text-[#737373] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="sticky top-0 z-10">
                        <tr className="bg-[#F5F5F5] text-[#525252] font-semibold border-b border-neutral-200/80 text-xs">
                          <th className="py-3 px-3.5 whitespace-nowrap">তারিখ ও ভাউচার</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">ক্যাটাগরি</th>
                          <th className="py-3 px-3.5">প্রাপক ও বিবরণ</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">পেমেন্ট মাধ্যম</th>
                          <th className="py-3 px-3.5 text-right whitespace-nowrap">পরিমাণ</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">ইউজার</th>
                          <th className="py-3 px-3.5 text-center whitespace-nowrap">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200/80">
                        {paginatedExpenses.map((exp) => {
                          const catObj = EXPENSE_CATEGORIES.find(c => c.id === exp.Category) || {
                            name: exp.Category || 'Other',
                            color: 'text-[#525252] bg-[#F5F5F5] border-neutral-200/80'
                          };
                          const IconComp = CATEGORY_ICONS[exp.Category] || FileText;
                          const isCash = (exp.PaymentMethod || 'Cash') === 'Cash';

                          return (
                            <tr key={exp.ExpenseID || Math.random()} className="hover:bg-[#FAFAFA] transition-colors">
                              {/* তারিখ ও ভাউচার */}
                              <td className="py-3 px-3.5 whitespace-nowrap">
                                <p className="font-mono tabular-nums font-semibold text-[#111111] text-xs">
                                  {exp.Date || exp.date || 'N/A'}
                                </p>
                                <p className="font-mono tabular-nums text-[11px] text-[#737373]">
                                  #{exp.ExpenseID || 'EXP'}
                                </p>
                              </td>

                              {/* ক্যাটাগরি */}
                              <td className="py-3 px-3.5 whitespace-nowrap">
                                <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                                  <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${catObj.color}`}>
                                    <IconComp className="w-3.5 h-3.5" />
                                    <span>{catObj.name.split(' ')[0]}</span>
                                  </span>
                                  {exp.isKhuraki && (
                                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-[#F5F5F5] text-[#111111] border border-neutral-200/80 shrink-0">
                                      খোরাকি
                                    </span>
                                  )}
                                  {exp.isQuickPreset && (
                                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-amber-50 text-[#B45309] border border-amber-200/80 shrink-0 inline-flex items-center gap-0.5" title="১-ট্যাপ এক্সপ্রেস">
                                      <Zap className="w-2.5 h-2.5" />
                                      <span>কুইক</span>
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* প্রাপক ও বিবরণ */}
                              <td className="py-3 px-3.5 max-w-xs">
                                {exp.Payee ? (
                                  <div className="font-semibold text-[#111111] text-xs flex items-center space-x-1">
                                    <span className="text-[#737373] font-normal">প্রাপক:</span>
                                    <span>{exp.Payee}</span>
                                  </div>
                                ) : null}
                                <div className="text-[#525252] text-xs truncate" title={exp.Description}>
                                  {exp.Description || <span className="text-[#737373] italic">কোনো বিবরণ নেই</span>}
                                </div>
                                {exp.ReceiptImage && (
                                  <button
                                    onClick={() => setPreviewImage(exp.ReceiptImage)}
                                    className="inline-flex items-center space-x-1 text-[11px] text-[#0F172A] hover:underline font-medium mt-0.5 cursor-pointer"
                                  >
                                    <ImageIcon className="w-3 h-3" />
                                    <span>রসিদ দেখুন</span>
                                  </button>
                                )}
                              </td>

                              {/* পেমেন্ট মাধ্যম */}
                              <td className="py-3 px-3.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-medium border ${
                                    isCash
                                      ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                                      : 'bg-[#F5F5F5] text-[#111111] border-neutral-200/80'
                                  }`}
                                >
                                  <Wallet className="w-3 h-3" />
                                  <span>{exp.PaymentMethod || 'Cash'}</span>
                                </span>
                              </td>

                              {/* পরিমাণ */}
                              <td className="py-3 px-3.5 text-right whitespace-nowrap">
                                <span className="font-semibold font-mono tabular-nums text-sm text-[#B91C1C]">
                                  {currencySymbol}{(Number(exp.Amount) || 0).toLocaleString('en-IN')}
                                </span>
                              </td>

                              {/* ইউজার */}
                              <td className="py-3 px-3.5 text-[#525252] text-xs whitespace-nowrap">
                                {exp.CreatedBy || 'Admin'}
                              </td>

                              {/* অ্যাকশন বাটনসমূহ */}
                              <td className="py-3 px-3.5 text-center whitespace-nowrap">
                                <div className="flex items-center justify-center space-x-1">
                                  {/* থার্মাল স্লিপ প্রিন্ট */}
                                  <button
                                    onClick={() => setViewingVoucher(exp)}
                                    className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-md hover:bg-[#F5F5F5] text-[#525252] hover:text-[#111111] flex items-center justify-center transition-colors cursor-pointer"
                                    title="ভাউচার স্লিপ দেখুন ও প্রিন্ট করুন"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                  </button>
                                  <ActionMenu
                                    label="খরচ অ্যাকশন"
                                    items={[
                                      {
                                        id: 'edit',
                                        label: 'সংশোধন করুন',
                                        icon: Edit2,
                                        onClick: () => handleStartEdit(exp),
                                      },
                                      {
                                        id: 'delete',
                                        label: 'মুছে ফেলুন',
                                        icon: Trash2,
                                        destructive: true,
                                        onClick: () => handleDelete(exp),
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

                  {/* টেবিল সামারি ও পেজিনেশন বার */}
                  <div className="bg-[#FAFAFA] p-3 sm:px-4 border-t border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    
                    {/* ফিল্টারকৃত মোট যোগফল */}
                    <div className="flex flex-wrap items-center gap-3 text-[#525252]">
                      <span className="font-medium">
                        প্রদর্শিত মোট ব্যয়: <strong className="text-[#B91C1C] font-mono tabular-nums text-sm font-semibold">{currencySymbol}{stats.filteredTotalSum.toLocaleString('en-IN')}</strong>
                      </span>
                      <span className="text-neutral-300">|</span>
                      <span>নগদ ক্যাশ: <strong className="text-[#15803D] font-mono tabular-nums font-semibold">{currencySymbol}{stats.filteredCashSum.toLocaleString('en-IN')}</strong></span>
                      <span className="text-neutral-300">|</span>
                      <span>ভাউচার: <strong className="font-mono tabular-nums text-[#111111]">{filteredExpenses.length}</strong> টি</span>
                    </div>

                    {/* পেজিনেশন কন্ট্রোল */}
                    {totalPages > 1 && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="px-2.5 py-1.5 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#111111] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed flex items-center space-x-1 min-h-[44px] sm:min-h-[36px]"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>পূর্ববর্তী</span>
                        </button>
                        <span className="text-[#525252] font-mono tabular-nums font-medium px-1">
                          পেজ {currentPage} / {totalPages}
                        </span>
                        <button
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                          className="px-2.5 py-1.5 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#111111] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed flex items-center space-x-1 min-h-[44px] sm:min-h-[36px]"
                        >
                          <span>পরবর্তী</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              )}

            </div>
          )}

          {/* ট্যাব ২: নতুন খরচের ভাউচার এন্ট্রি ও এডিট ফর্ম */}
          {activeTab === 'add' && (
            <div className="max-w-3xl mx-auto bg-white p-5 sm:p-7 rounded-lg border border-neutral-200/80">
              
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-neutral-200/80">
                <div className="flex items-center space-x-2">
                  <div className="w-9 h-9 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center">
                    <Receipt className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-[#111111]">
                      {editingExpenseId ? `ভাউচার তথ্য সংশোধন করুন (#${editingExpenseId})` : 'নতুন ব্যয়ের ভাউচার তথ্য পূরণ করুন'}
                    </h3>
                    <p className="text-xs text-[#525252]">
                      দোকানের সঠিক ব্যয়ের হিসাব রাখতে নির্ভুলভাবে তথ্য ইনপুট দিন
                    </p>
                  </div>
                </div>

                {editingExpenseId && (
                  <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-amber-50 text-[#B45309] border border-amber-200/80">
                    এডিট মোড
                  </span>
                )}
              </div>

              {statusMessage && (
                <div
                  className={`p-3 rounded-md mb-4 text-xs sm:text-sm flex items-center space-x-2 border ${
                    statusMessage.type === 'success'
                      ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                      : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 text-[#B91C1C]" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {/* স্মার্ট ন্যাচারাল ল্যাঙ্গুয়েজ টেক্সট বক্স */}
              {!editingExpenseId && (
                <div className="p-3 bg-[#FAFAFA] rounded-lg border border-neutral-200/80 mb-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#111111]">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#0F172A]" />
                      <span>স্মার্ট কুইক এন্ট্রি (বাংলায় লিখুন, সিস্টেম একা বুঝে নেবে):</span>
                    </span>
                    <span className="text-[10px] text-[#525252] font-medium hidden sm:inline">
                      যেমন: "চা নাস্তা ৬০" বা "ডেসকো ৪৫০০ বিকাশ"
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={smartInputText}
                      onChange={(e) => setSmartInputText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplySmartInput();
                        }
                      }}
                      placeholder='যেমন লিখুন: "চা নাস্তা ৬০" অথবা "রিকশা ৫০" অথবা "ডেসকো ৪৫০০ বিকাশ"'
                      className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-white focus:outline-none focus:border-[#0F172A] font-medium text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                    <button
                      type="button"
                      onClick={handleApplySmartInput}
                      className="px-3.5 py-2 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-medium transition-colors cursor-pointer shrink-0 min-h-[44px] sm:min-h-[36px]"
                    >
                      পার্স ও প্রয়োগ
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* ব্যয়ের খাত (Category) নির্বাচন */}
                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-2">
                    ব্যয়ের খাত (Category) নির্বাচন করুন *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {categories.map((cat) => {
                      const IconComp = CATEGORY_ICONS[cat.id] || FileText;
                      const isSelected = formData.category === cat.id;

                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, category: cat.id }))}
                          className={`p-2.5 rounded-md border text-left flex items-center space-x-2.5 transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px] ${
                            isSelected
                              ? 'border-[#0F172A] bg-[#F5F5F5] text-[#111111] font-semibold'
                              : 'border-neutral-200/80 bg-white hover:bg-[#FAFAFA] text-[#525252]'
                          }`}
                        >
                          <div className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${isSelected ? 'bg-[#0F172A] text-white' : 'bg-[#F5F5F5] text-[#525252]'}`}>
                            <IconComp className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-xs truncate">{cat.name.split(' ')[0]}</span>
                        </button>
                      );
                    })}

                    {/* নতুন ক্যাটাগরি তৈরি বাটন টাইল */}
                    <button
                      type="button"
                      onClick={() => setShowAddCategoryModal(true)}
                      className="p-2.5 rounded-md border border-dashed border-neutral-300 bg-[#FAFAFA] hover:bg-[#F5F5F5] text-[#111111] text-left flex items-center space-x-2.5 transition-colors cursor-pointer font-medium min-h-[44px] sm:min-h-[36px]"
                    >
                      <div className="w-7 h-7 rounded-md bg-[#0F172A] text-white flex items-center justify-center shrink-0">
                        <PlusCircle className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs truncate">+ নতুন খাত তৈরি</span>
                    </button>
                  </div>
                </div>

                {/* তারিখ ও পরিমাণ */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#111111] mb-1">
                      তারিখ (Date) *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.date}
                      onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111111] mb-1">
                      খরচের পরিমাণ (Amount in {currencySymbol}) *
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-semibold text-[#737373]">
                        {currencySymbol}
                      </span>
                      <input
                        type="number"
                        min="1"
                        step="any"
                        required
                        placeholder="যেমন: 500"
                        value={formData.amount}
                        onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                        className="w-full pl-9 pr-3 py-2 text-sm font-mono tabular-nums font-semibold text-[#B91C1C] rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>
                    {/* কুইক অ্যামাউন্ট বাটন */}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[100, 200, 500, 1000, 2000, 5000].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, amount: String((Number(prev.amount) || 0) + val) }))}
                          className="px-2 py-1 text-[11px] font-mono tabular-nums rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 text-[#111111] font-medium cursor-pointer transition-colors"
                        >
                          +{val}
                        </button>
                      ))}
                      {formData.amount && (
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, amount: '' }))}
                          className="px-2 py-1 text-[11px] rounded-md bg-red-50 hover:bg-red-100 border border-red-200/80 text-[#B91C1C] font-medium cursor-pointer transition-colors"
                        >
                          মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* পেমেন্ট মেথড */}
                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1.5">
                    টাকা পরিশোধের মাধ্যম (Payment Method) *
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {['Cash', 'bKash', 'Nagad', 'Bank', 'Card'].map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, paymentMethod: m }))}
                        className={`py-2 px-3 rounded-md border text-xs font-medium text-center transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px] ${
                          formData.paymentMethod === m
                            ? 'border-[#0F172A] bg-[#0F172A] text-white font-semibold'
                            : 'border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#525252]'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {/* ক্যাশ খরচ সতর্কবার্তা */}
                  {formData.paymentMethod === 'Cash' && (
                    <div className="mt-2 p-2.5 rounded-md bg-amber-50 border border-amber-200/80 text-[11px] text-[#B45309] flex items-center space-x-2">
                      <AlertCircle className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
                      <span>
                        এই খরচটি <strong>দৈনিক ক্যাশ ড্রয়ারের</strong> ব্যালেন্স থেকে কর্তন হবে এবং EOD ক্লোজিংয়ে ক্যাশ আউট হিসাবে দেখাবে।
                      </span>
                    </div>
                  )}

                  {/* ব্যাংক ও ডিজিটাল মেথডে ব্যাংক অ্যাকাউন্ট নির্বাচন */}
                  {formData.paymentMethod !== 'Cash' && (
                    <div className="mt-2.5 p-3 rounded-md bg-[#FAFAFA] border border-neutral-200/80 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-medium text-[#111111]">
                          পরিশোধের ব্যাংক বা MFS অ্যাকাউন্ট নির্বাচন করুন:
                        </label>
                        <span className="text-[10px] text-[#15803D] font-mono bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200/80">
                          ব্যাংক ব্যালেন্স থেকে কর্তন হবে
                        </span>
                      </div>
                      <select
                        value={formData.bankAccountId}
                        onChange={(e) => setFormData(prev => ({ ...prev, bankAccountId: e.target.value }))}
                        className="w-full px-3 py-2 text-xs bg-white border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A] text-[#111111] font-medium min-h-[44px] sm:min-h-[36px]"
                      >
                        <option value="">-- ব্যাংক অ্যাকাউন্ট বাছাই করুন --</option>
                        {(bankAccounts || []).map(b => (
                          <option key={b.AccountID} value={b.AccountID}>
                            {b.BankName} — {b.AccountNumber} (বর্তমান ব্যালেন্স: ৳{Number(b.CurrentBalance || 0).toLocaleString('bn-BD')})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* স্টাফ বেতন লিঙ্ক (যদি ক্যাটাগরি Salary হয়) */}
                {formData.category === 'Salary' && (
                  <div className="p-3.5 rounded-lg bg-[#FAFAFA] border border-neutral-200/80 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-200/80 pb-2">
                      <div className="flex items-center gap-4">
                        <label className="flex items-center space-x-1.5 text-xs font-semibold text-[#111111] cursor-pointer">
                          <input
                            type="radio"
                            name="salaryMode"
                            checked={!formData.isKhuraki}
                            onChange={() => setFormData(prev => ({ ...prev, isKhuraki: false }))}
                            className="text-[#0F172A] focus:ring-[#0F172A]"
                          />
                          <span>মাসিক মূল বেতন (Final Settlement)</span>
                        </label>
                        <label className="flex items-center space-x-1.5 text-xs font-semibold text-[#525252] cursor-pointer">
                          <input
                            type="radio"
                            name="salaryMode"
                            checked={formData.isKhuraki}
                            onChange={() => setFormData(prev => ({ ...prev, isKhuraki: true }))}
                            className="text-[#0F172A] focus:ring-[#0F172A]"
                          />
                          <span>দৈনিক খোরাকি / অগ্রিম (Khuraki / Advance)</span>
                        </label>
                      </div>

                      {selectedStaffAttendanceDays !== null && (
                        <span className="text-[10px] font-medium bg-emerald-50 text-[#15803D] border border-emerald-200/80 px-2 py-0.5 rounded-md font-mono tabular-nums shrink-0">
                          চলতি মাসে {selectedStaffAttendanceDays} দিন উপস্থিত
                        </span>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#111111] mb-1">
                        স্টাফ / সেলসম্যান নির্বাচন করুন:
                      </label>
                      <select
                        value={formData.staffId || ''}
                        onChange={(e) => {
                          const sId = e.target.value;
                          const selectedUser = (users || []).find(u => String(u.UserID || u.id) === String(sId));
                          setFormData(prev => ({
                            ...prev,
                            staffId: sId,
                            payee: selectedUser ? `${selectedUser.FullName || selectedUser.Name} (${selectedUser.Role || 'Staff'})` : prev.payee
                          }));
                        }}
                        className="w-full px-3 py-2 text-xs bg-white border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A] text-[#111111] font-medium min-h-[44px] sm:min-h-[36px]"
                      >
                        <option value="">-- স্টাফ নির্বাচন করুন (বা নিচে সরাসরি নাম লিখুন) --</option>
                        {(users || []).map(u => (
                          <option key={u.UserID || u.id} value={u.UserID || u.id}>
                            {u.FullName || u.Name} — {u.Role || 'Staff'} {u.Phone ? `(${u.Phone})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* যদি ফাইনাল বেতন মোড হয় এবং স্টাফের খোরাকি থাকে */}
                    {!formData.isKhuraki && currentStaffKhuraki.totalKhuraki > 0 && (
                      <div className="p-2.5 rounded-md bg-amber-50 border border-amber-200/80 text-xs text-[#B45309] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold font-mono tabular-nums">
                            চলতি মাসে এই স্টাফ মোট ৳{currentStaffKhuraki.totalKhuraki.toLocaleString('en-IN')} খোরাকি/অগ্রিম নিয়েছেন ({currentStaffKhuraki.entries.length} টি ভাউচার)।
                          </p>
                          {Number(formData.amount) > 0 && (
                            <p className="text-[11px] text-[#B45309] mt-0.5 font-mono tabular-nums">
                              মূল বেতন {currencySymbol}{Number(formData.amount).toLocaleString('en-IN')} হলে খোরাকি বাদে নিট প্রদেয়: <strong className="text-[#111111] font-semibold">{currencySymbol}{Math.max(0, Number(formData.amount) - currentStaffKhuraki.totalKhuraki).toLocaleString('en-IN')}</strong>
                            </p>
                          )}
                        </div>
                        {Number(formData.amount) > currentStaffKhuraki.totalKhuraki && (
                          <button
                            type="button"
                            onClick={() => {
                              setFormData(prev => ({
                                ...prev,
                                amount: String(Math.max(0, Number(prev.amount) - currentStaffKhuraki.totalKhuraki)),
                                description: `মূল বেতন থেকে খোরাকি ৳${currentStaffKhuraki.totalKhuraki} কর্তনপূর্বক নিট বেতন পরিশোধ`
                              }));
                            }}
                            className="px-2.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-[11px] font-medium shrink-0 cursor-pointer min-h-[44px] sm:min-h-[36px]"
                          >
                            খোরাকি বাদ দিন
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* প্রাপক ও বিস্তারিত বিবরণ */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#111111] mb-1">
                      প্রাপক বা সুবিধাভোগী (Payee / Vendor) - ঐচ্ছিক
                    </label>
                    <input
                      type="text"
                      placeholder="যেমন: রহিম (স্টাফ), ডেসকো, আলমগীর স্টোর..."
                      value={formData.payee}
                      onChange={(e) => setFormData(prev => ({ ...prev, payee: e.target.value }))}
                      className="w-full px-3 py-2 text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#111111] mb-1">
                      রসিদ বা মেমোর ছবি (Receipt Photo) - ঐচ্ছিক
                    </label>
                    <div className="flex items-center space-x-2">
                      <label className="flex-1 px-3 py-2 text-xs rounded-md border border-dashed border-neutral-300 hover:border-[#0F172A] bg-[#FAFAFA] text-[#525252] hover:text-[#111111] flex items-center justify-center space-x-1.5 cursor-pointer transition-colors min-h-[44px] sm:min-h-[36px]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{formData.receiptImage ? 'ছবি পরিবর্তন' : 'ফাইল আপলোড (2MB)'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleReceiptImageUpload}
                          className="hidden"
                        />
                      </label>

                      {/* মোবাইল ক্যামেরা ডাইরেক্ট স্ন্যাপ */}
                      <label
                        className="px-2.5 py-2 text-xs rounded-md border border-neutral-200/80 bg-[#F5F5F5] hover:bg-neutral-200/70 text-[#111111] flex items-center space-x-1 cursor-pointer transition-colors shrink-0 min-h-[44px] sm:min-h-[36px]"
                        title="সরাসরি ক্যামেরা দিয়ে ছবি তুলুন"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">ক্যামেরা স্ন্যাপ</span>
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={handleReceiptImageUpload}
                          className="hidden"
                        />
                      </label>

                      {formData.receiptImage && (
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => setPreviewImage(formData.receiptImage)}
                            className="p-2 rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 text-[#111111] cursor-pointer min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center"
                            title="ছবি প্রিভিউ করুন"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, receiptImage: '' }))}
                            className="p-2 rounded-md bg-red-50 hover:bg-red-100 border border-red-200/80 text-[#B91C1C] cursor-pointer min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center"
                            title="ছবি মুছুন"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* বিস্তারিত বিবরণ */}
                <div>
                  <label className="block text-xs font-semibold text-[#111111] mb-1">
                    খরচের বিস্তারিত বিবরণ বা ভাউচার নোট (Description)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="যেমন: দোকানের জন্য নাস্তা ও চা বাবদ খরচ, অথবা মে মাসের দোকান ভাড়া..."
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] resize-none text-[#111111]"
                  />
                </div>

                {/* সাবমিট বাটনসমূহ */}
                <div className="pt-3 flex items-center justify-end space-x-3 border-t border-neutral-200/80">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-[#525252] bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] rounded-md transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
                  >
                    বাতিল
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2 bg-[#0F172A] hover:bg-slate-800 text-white font-medium text-xs sm:text-sm rounded-md transition-colors flex items-center space-x-2 cursor-pointer disabled:opacity-50 min-h-[44px] sm:min-h-[36px]"
                  >
                    {isSubmitting ? (
                      <span>সংরক্ষণ হচ্ছে...</span>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{editingExpenseId ? 'আপডেট সম্পন্ন করুন' : 'খরচ সংরক্ষণ করুন'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

            </div>
          )}

          {/* ট্যাব ৩: মাসিক ফিক্সড বিল ও চেকলিস্ট ভিউ */}
          {activeTab === 'recurring' && (
            <div className="space-y-4 max-w-4xl mx-auto">
              {/* ব্যানার */}
              <div className="bg-[#0F172A] text-white p-4 sm:p-5 rounded-lg border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-300 shrink-0">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-semibold tracking-tight">মাসিক নির্ধারিত ও পুনরাবৃত্ত বিল চেকলিস্ট</h3>
                    <p className="text-xs text-slate-300">
                      দোকান ভাড়া, বিদ্যুৎ ও ইন্টারনেট বিল চলতি মাসে পরিশোধ হয়েছে কিনা তা নিশ্চিত করুন
                    </p>
                  </div>
                </div>
                <div className="text-xs font-medium px-3 py-1.5 rounded-md bg-slate-800 text-slate-200 border border-slate-700 shrink-0 font-mono tabular-nums">
                  চলতি মাস: <strong className="text-white">{new Date().toLocaleString('bn-BD', { month: 'long', year: 'numeric' })}</strong>
                </div>
              </div>

              {/* বিল তালিকা কার্ডসমূহ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {recurringBills.map((bill) => {
                  const currentMonth = new Date().toISOString().slice(0, 7);
                  // চেক করুন চলতি মাসে এই বিল পরিশোধ হয়েছে কিনা
                  const paidRecord = expenses.find(e => {
                    const eDate = String(e.Date || e.date || '');
                    const isSameMonth = eDate.startsWith(currentMonth);
                    const isSameRecId = e.recurringBillId && e.recurringBillId === bill.id;
                    const isSameCategory = e.Category === bill.category && String(e.Description || '').includes(bill.title);
                    return isSameMonth && (isSameRecId || isSameCategory);
                  });

                  const isPaid = Boolean(paidRecord);

                  return (
                    <div
                      key={bill.id}
                      className={`p-4 rounded-lg border transition-colors ${
                        isPaid
                          ? 'bg-emerald-50/50 border-emerald-200/80'
                          : 'bg-white border-neutral-200/80 hover:border-neutral-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center space-x-2.5">
                          <div
                            className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${
                              isPaid ? 'bg-[#15803D] text-white' : 'bg-red-50 text-[#B91C1C] border border-red-200/80'
                            }`}
                          >
                            {isPaid ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                          </div>
                          <div>
                            <h4 className="text-xs sm:text-sm font-semibold text-[#111111]">{bill.title}</h4>
                            <p className="text-[11px] text-[#525252]">
                              প্রাপক: <strong className="text-[#111111]">{bill.payee}</strong> • প্রতি মাসের <span className="font-mono tabular-nums">{bill.dueDay}</span> তারিখ
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-medium border shrink-0 ${
                            isPaid
                              ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                              : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                          }`}
                        >
                          {isPaid ? 'পরিশোধিত' : 'বকেয়া'}
                        </span>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-neutral-200/80 flex items-center justify-between">
                        <div>
                          <span className="text-[11px] text-[#737373] block">আনুমানিক বিল</span>
                          <span className="text-sm font-semibold text-[#111111] font-mono tabular-nums">
                            {currencySymbol}{bill.defaultAmount.toLocaleString('en-IN')}
                          </span>
                        </div>

                        {isPaid ? (
                          <div className="text-right text-[11px] text-[#15803D] font-medium font-mono tabular-nums">
                            <span>পরিশোধ তারিখ: {paidRecord.Date || paidRecord.date}</span>
                            <span className="block text-[10px] text-[#525252]">#{paidRecord.ExpenseID}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePayRecurringBill(bill)}
                            className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px]"
                          >
                            ১-ক্লিকে পরিশোধ করুন
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ট্যাব ৪: প্রতিদিনের বিক্রির খাতা (Daily Sales Book) */}
          {activeTab === 'sales' && (
            <div className="space-y-4 max-w-5xl mx-auto">

              {/* ১. আজকের বিক্রি বনাম খরচ সামারি কার্ড */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
                <div className="bg-white p-3.5 rounded-lg border border-neutral-200/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#525252]">আজকের বিক্রি (খাতা)</span>
                    <div className="w-6 h-6 rounded-md bg-emerald-50 text-[#15803D] flex items-center justify-center">
                      <TrendingUp className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#15803D] mt-1">
                    {currencySymbol}{dailySalesStats.todaySalesTotal.toLocaleString('en-IN')}
                  </p>
                  <div className="text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80 flex items-center justify-between font-mono tabular-nums">
                    <span>নগদ: {currencySymbol}{dailySalesStats.todayCashSales.toLocaleString('en-IN')}</span>
                    <span>অন্যান্য: {currencySymbol}{(dailySalesStats.todayDigitalSales + dailySalesStats.todayDueSales).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-lg border border-neutral-200/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#525252]">আজকের মোট খরচ</span>
                    <div className="w-6 h-6 rounded-md bg-red-50 text-[#B91C1C] flex items-center justify-center">
                      <Receipt className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#B91C1C] mt-1">
                    {currencySymbol}{dailySalesStats.todayExpenseTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80">
                    খরচের খাতার আজকের এন্ট্রি
                  </p>
                </div>

                <div className="bg-white p-3.5 rounded-lg border border-neutral-200/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#525252]">আজকের নিট (বিক্রি − খরচ)</span>
                    <div className={`w-6 h-6 rounded-md flex items-center justify-center ${
                      dailySalesStats.todayNetBalance >= 0 ? 'bg-emerald-50 text-[#15803D]' : 'bg-red-50 text-[#B91C1C]'
                    }`}>
                      <Wallet className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className={`text-lg sm:text-xl font-semibold font-mono tabular-nums mt-1 ${
                    dailySalesStats.todayNetBalance >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}>
                    {dailySalesStats.todayNetBalance < 0 ? '-' : ''}{currencySymbol}{Math.abs(dailySalesStats.todayNetBalance).toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80">
                    আজকের বিক্রি ও ব্যয়ের পার্থক্য
                  </p>
                </div>

                <div className="bg-white p-3.5 rounded-lg border border-neutral-200/80">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#525252]">চলতি মাসের বিক্রি</span>
                    <div className="w-6 h-6 rounded-md bg-[#F5F5F5] text-[#0F172A] flex items-center justify-center">
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <p className="text-lg sm:text-xl font-semibold font-mono tabular-nums text-[#111111] mt-1">
                    {currencySymbol}{dailySalesStats.monthSalesTotal.toLocaleString('en-IN')}
                  </p>
                  <div className="text-[11px] text-[#525252] mt-1 pt-1 border-t border-neutral-200/80 flex items-center justify-between font-mono tabular-nums">
                    <span>নগদ: {currencySymbol}{dailySalesStats.monthCashSales.toLocaleString('en-IN')}</span>
                    <span>বাকি: {currencySymbol}{dailySalesStats.monthDueSales.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>

              {/* ২. আজকের POS বিলিং রেফারেন্স ও ক্যাশ ড্রয়ার EOD সংযোগ ব্যানার */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                <div className={`rounded-lg p-3 border flex items-center justify-between gap-2.5 ${
                  activeRegister && activeRegister.Status === 'Open'
                    ? 'bg-emerald-50/70 border-emerald-200/80'
                    : 'bg-[#F5F5F5] border-neutral-200/80'
                }`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-8 h-8 rounded-md border flex items-center justify-center shrink-0 ${
                      activeRegister && activeRegister.Status === 'Open'
                        ? 'bg-white border-emerald-200 text-[#15803D]'
                        : 'bg-white border-neutral-200 text-[#525252]'
                    }`}>
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="text-xs min-w-0">
                      <p className="font-semibold text-[#111111]">
                        {activeRegister && activeRegister.Status === 'Open'
                          ? 'দৈনিক ক্যাশ ড্রয়ার ও EOD সেশন চালু আছে'
                          : 'ক্যাশ ড্রয়ার সেশন এখনো ওপেন করা হয়নি'}
                      </p>
                      <p className="text-[11px] text-[#525252] truncate">
                        {activeRegister && activeRegister.Status === 'Open'
                          ? 'এখানে এন্ট্রিকৃত নগদ বিক্রি স্বয়ংক্রিয়ভাবে EOD ক্যাশ ক্লোজিংয়ে যোগ হবে।'
                          : 'ক্যাশ রেজিস্টার চালু করলে আজকের নগদ বিক্রি স্বয়ংক্রিয়ভাবে EOD-তে যোগ হবে।'}
                      </p>
                    </div>
                  </div>
                </div>

                {posTodaySummary.count > 0 && (
                  <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-start sm:items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-white border border-emerald-200 text-[#15803D] flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="text-xs text-[#111111]">
                        <p className="font-semibold">
                          আজ POS-এ <span className="font-mono tabular-nums">{posTodaySummary.count}</span>টি বিলে{' '}
                          <span className="font-mono tabular-nums text-[#15803D]">{currencySymbol}{posTodaySummary.total.toLocaleString('en-IN')}</span>
                        </p>
                        <p className="text-[11px] text-[#525252] font-mono tabular-nums mt-0.5">
                          নগদ: {currencySymbol}{posTodaySummary.cashTotal.toLocaleString('en-IN')} • ডিজিটাল: {currencySymbol}{posTodaySummary.digitalTotal.toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleFillFromPosToday}
                      className="px-3 py-1.5 rounded-md bg-white hover:bg-emerald-100 text-[#15803D] border border-emerald-300 text-xs font-semibold transition-colors cursor-pointer shrink-0 min-h-[44px] sm:min-h-[36px]"
                    >
                      POS হিসাব বসান
                    </button>
                  </div>
                )}
              </div>

              {/* ৩. দৈনিক বিক্রি এন্ট্রি ও সংশোধন ফর্ম (তারিখ একবার সিলেক্ট করে তার অধীনে আইটেম ও নগদ বিক্রি) */}
              <div className="bg-white p-4 sm:p-5 rounded-lg border border-neutral-200/80 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/80">
                  <div className="flex items-center space-x-2">
                    <div className="w-7 h-7 rounded-md bg-[#0F172A] text-white flex items-center justify-center">
                      <PlusCircle className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs sm:text-sm font-semibold text-[#111111]">
                        {editingDailySaleId ? `বিক্রি এন্ট্রি সংশোধন (#${editingDailySaleId})` : 'প্রতিদিনের বিক্রির হিসাব এন্ট্রি করুন'}
                      </h3>
                      <p className="text-[11px] text-[#525252]">
                        একবার তারিখ সিলেক্ট করে ঐ তারিখের অধীনে প্রতিটি নগদ বিক্রি ও বিক্রিত আইটেম যুক্ত করুন
                      </p>
                    </div>
                  </div>
                  <div className="px-3 py-1.5 rounded-md bg-emerald-50 border border-emerald-200/80 text-xs font-semibold text-[#15803D] font-mono tabular-nums">
                    এই এন্ট্রির মোট: {currencySymbol}{dailySaleComputedTotal.toLocaleString('en-IN')}
                  </div>
                </div>

                {/* একবার তারিখ নির্বাচন বার */}
                <div className="p-3 bg-[#FAFAFA] rounded-lg border border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#0F172A]" />
                      <span>বিক্রির তারিখ নির্বাচন করুন:</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={selectedSalesDate}
                      onChange={(e) => setSelectedSalesDate(e.target.value || getLocalDateYYYYMMDD())}
                      className="px-3 py-1.5 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-white focus:outline-none focus:border-[#0F172A] font-mono tabular-nums text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedSalesDate(getLocalDateYYYYMMDD())}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-medium border cursor-pointer min-h-[44px] sm:min-h-[36px] ${
                        selectedSalesDate === getLocalDateYYYYMMDD()
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white text-[#525252] border-neutral-200/80 hover:text-[#111111]'
                      }`}
                    >
                      আজ
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const y = new Date(Date.now() - 86400000);
                        setSelectedSalesDate(getLocalDateYYYYMMDD(y));
                      }}
                      className="px-2.5 py-1.5 rounded-md text-xs font-medium border bg-white text-[#525252] border-neutral-200/80 hover:text-[#111111] cursor-pointer min-h-[44px] sm:min-h-[36px]"
                    >
                      গতকাল
                    </button>
                  </div>

                  <div className="text-xs text-[#525252] font-mono tabular-nums">
                    এই তারিখে এন্ট্রি: <strong className="text-[#111111]">{selectedDateEntries.length}</strong>টি • মোট:{' '}
                    <strong className="text-[#15803D]">{currencySymbol}{selectedDateSummary.total.toLocaleString('en-IN')}</strong>
                  </div>
                </div>

                {dailySaleStatus && (
                  <div
                    className={`p-3 rounded-md text-xs font-medium flex items-center space-x-2 border ${
                      dailySaleStatus.type === 'success'
                        ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                        : 'bg-red-50 text-[#B91C1C] border-red-200'
                    }`}
                  >
                    {dailySaleStatus.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{dailySaleStatus.text}</span>
                  </div>
                )}

                <form onSubmit={handleDailySaleSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="sm:col-span-2 lg:col-span-1">
                      <label className="block text-xs font-semibold text-[#111111] mb-1">
                        আইটেমের নাম (Item Name) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="যেমন: থান কাপড় ৫ গজ, শাড়ি..."
                        value={dailySaleForm.itemName}
                        onChange={(e) => setDailySaleForm((prev) => ({
                          ...prev,
                          itemName: e.target.value,
                          sourceType: prev.sourceType === 'POS_SYNC' ? 'MANUAL' : prev.sourceType
                        }))}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#111111] mb-1">
                        নগদ বিক্রি (Cash)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        value={dailySaleForm.cashSales}
                        onChange={(e) => setDailySaleForm((prev) => ({
                          ...prev,
                          cashSales: e.target.value,
                          sourceType: prev.sourceType === 'POS_SYNC' ? 'MANUAL' : prev.sourceType
                        }))}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] font-mono tabular-nums text-[#111111] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#111111] mb-1">
                        বিকাশ / নগদ / ব্যাংক বিক্রি
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        value={dailySaleForm.digitalSales}
                        onChange={(e) => setDailySaleForm((prev) => ({ ...prev, digitalSales: e.target.value }))}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] font-mono tabular-nums text-[#111111] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#111111] mb-1">
                        বাকি বিক্রি (Due)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0"
                        value={dailySaleForm.dueSales}
                        onChange={(e) => setDailySaleForm((prev) => ({ ...prev, dueSales: e.target.value }))}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] font-mono tabular-nums text-[#111111] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {Number(dailySaleForm.digitalSales) > 0 && Array.isArray(bankAccounts) && bankAccounts.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold text-[#111111] mb-1">
                          ডিজিটাল/ব্যাংক অ্যাকাউন্ট (ঐচ্ছিক)
                        </label>
                        <select
                          value={dailySaleForm.bankAccountId}
                          onChange={(e) => setDailySaleForm((prev) => ({ ...prev, bankAccountId: e.target.value }))}
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                        >
                          <option value="">সাধারণ (নির্দিষ্ট অ্যাকাউন্ট ছাড়া)</option>
                          {bankAccounts.map((acc) => (
                            <option key={acc.AccountID} value={acc.AccountID}>
                              {acc.BankName} - {acc.AccountNumber}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className={Number(dailySaleForm.digitalSales) > 0 && Array.isArray(bankAccounts) && bankAccounts.length > 0 ? 'sm:col-span-2' : 'sm:col-span-3'}>
                      <label className="block text-xs font-semibold text-[#111111] mb-1">
                        মন্তব্য / কাস্টমার / মেমো নোট (ঐচ্ছিক)
                      </label>
                      <input
                        type="text"
                        placeholder="যেমন: কাস্টমার নাম, মেমো নং বা অতিরিক্ত বিবরণ..."
                        value={dailySaleForm.description}
                        onChange={(e) => setDailySaleForm((prev) => ({ ...prev, description: e.target.value }))}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-end gap-2 border-t border-neutral-200/80">
                    {editingDailySaleId && (
                      <button
                        type="button"
                        onClick={resetDailySaleForm}
                        className="px-4 py-2 text-xs font-medium text-[#525252] bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] rounded-md cursor-pointer min-h-[44px] sm:min-h-[36px]"
                      >
                        বাতিল
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={dailySaleSubmitting || !dailySaleForm.itemName.trim() || dailySaleComputedTotal <= 0}
                      className="px-5 py-2 bg-[#15803D] hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm rounded-md transition-colors flex items-center space-x-2 cursor-pointer disabled:opacity-50 min-h-[44px] sm:min-h-[36px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {dailySaleSubmitting
                          ? 'সংরক্ষণ হচ্ছে...'
                          : (editingDailySaleId ? 'বিক্রি আপডেট করুন' : `${selectedSalesDate} তারিখে বিক্রি যোগ করুন`)}
                      </span>
                    </button>
                  </div>
                </form>

                {/* নির্বাচিত তারিখের অধীনে এন্ট্রিকৃত বিক্রির তালিকা (ভুল এন্ট্রি রিমুভ ও এডিট সহ) */}
                <div className="pt-3 border-t border-neutral-200/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#15803D]" />
                      <span><span className="font-mono tabular-nums">{selectedSalesDate}</span> তারিখের বিক্রিত আইটেমসমূহ ({selectedDateEntries.length}টি)</span>
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono tabular-nums text-[#525252]">
                      <span>নগদ: <strong className="text-[#111111]">{currencySymbol}{selectedDateSummary.cash.toLocaleString('en-IN')}</strong></span>
                      <span>মোট বিক্রি: <strong className="text-[#15803D]">{currencySymbol}{selectedDateSummary.total.toLocaleString('en-IN')}</strong></span>
                      <span>খরচ: <strong className="text-[#B91C1C]">{currencySymbol}{selectedDateSummary.expense.toLocaleString('en-IN')}</strong></span>
                      <span>নিট: <strong className={selectedDateSummary.net >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>{selectedDateSummary.net < 0 ? '-' : ''}{currencySymbol}{Math.abs(selectedDateSummary.net).toLocaleString('en-IN')}</strong></span>
                    </div>
                  </div>

                  {selectedDateEntries.length === 0 ? (
                    <div className="p-3 rounded-md bg-[#FAFAFA] border border-dashed border-neutral-200 text-xs text-[#737373] text-center">
                      {selectedSalesDate} তারিখে এখনো কোনো বিক্রি এন্ট্রি করা হয়নি — উপরের ফর্ম থেকে আইটেম ও নগদ বিক্রির পরিমাণ যোগ করুন।
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-200/80 rounded-md border border-neutral-200/80 bg-[#FAFAFA]">
                      {selectedDateEntries.map((entry) => (
                        <div key={entry.DailySaleID} className="p-2.5 sm:px-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white transition-colors">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-[#111111]">
                                {entry.ItemName || entry.itemName || entry.Description || 'বিক্রিত আইটেম'}
                              </span>
                              <span className="text-[10px] font-mono text-[#737373] bg-white px-1.5 py-0.5 rounded border border-neutral-200/80">
                                #{entry.DailySaleID}
                              </span>
                            </div>
                            {entry.Description && entry.Description !== (entry.ItemName || entry.itemName) && (
                              <p className="text-[11px] text-[#525252] mt-0.5">{entry.Description}</p>
                            )}
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                            <div className="text-right font-mono tabular-nums text-[11px]">
                              <span className="text-xs font-semibold text-[#15803D] block">
                                {currencySymbol}{(Number(entry.TotalSales) || 0).toLocaleString('en-IN')}
                              </span>
                              <span className="text-[#525252]">
                                নগদ: {currencySymbol}{(Number(entry.CashSales) || 0).toLocaleString('en-IN')}
                                {(Number(entry.DigitalSales) || 0) > 0 ? ` • ডিজি: ${currencySymbol}${Number(entry.DigitalSales).toLocaleString('en-IN')}` : ''}
                                {(Number(entry.DueSales) || 0) > 0 ? ` • বাকি: ${currencySymbol}${Number(entry.DueSales).toLocaleString('en-IN')}` : ''}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEditDailySale(entry)}
                                className="p-1.5 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#111111] cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
                                title="সংশোধন করুন"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDailySaleRecord(entry)}
                                className="px-2 py-1.5 rounded-md border border-red-200/80 bg-red-50 hover:bg-red-100 text-[#B91C1C] cursor-pointer min-h-[36px] inline-flex items-center gap-1 text-[11px] font-medium"
                                title="ভুল এন্ট্রি মুছুন"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>মুছুন</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ৪. ফিল্টার ও সার্চ বার */}
              <div className="bg-white p-3.5 rounded-lg border border-neutral-200/80 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'today', label: 'আজকের' },
                      { id: 'month', label: 'এই মাস' },
                      { id: 'all', label: 'সব সময়' },
                      { id: 'custom', label: 'কাস্টম তারিখ' }
                    ].map((chip) => (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setDailySaleFilter(chip.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer min-h-[44px] sm:min-h-[36px] ${
                          dailySaleFilter === chip.id
                            ? 'bg-[#0F172A] text-white border-[#0F172A]'
                            : 'bg-[#FAFAFA] text-[#525252] border-neutral-200/80 hover:text-[#111111]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full md:w-64">
                    <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="তারিখ, আইডি বা নোট দিয়ে খুঁজুন..."
                      value={dailySaleSearch}
                      onChange={(e) => setDailySaleSearch(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] text-[#111111] min-h-[44px] sm:min-h-[36px]"
                    />
                  </div>
                </div>

                {dailySaleFilter === 'custom' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-neutral-200/80">
                    <div>
                      <label className="block text-[11px] font-medium text-[#525252] mb-1">শুরুর তারিখ</label>
                      <input
                        type="date"
                        value={dailySaleStartDate}
                        onChange={(e) => setDailySaleStartDate(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-md border border-neutral-200/80 bg-[#FAFAFA] font-mono tabular-nums min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#525252] mb-1">শেষ তারিখ</label>
                      <input
                        type="date"
                        value={dailySaleEndDate}
                        onChange={(e) => setDailySaleEndDate(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-md border border-neutral-200/80 bg-[#FAFAFA] font-mono tabular-nums min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525252] font-mono tabular-nums">
                  <span>রেকর্ড: <strong className="text-[#111111]">{filteredDailySales.length}</strong> টি</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <span>নগদ: <strong className="text-[#111111]">{currencySymbol}{dailySalesStats.filteredTotals.cash.toLocaleString('en-IN')}</strong></span>
                    <span>ডিজিটাল: <strong className="text-[#111111]">{currencySymbol}{dailySalesStats.filteredTotals.digital.toLocaleString('en-IN')}</strong></span>
                    <span>বাকি: <strong className="text-[#B45309]">{currencySymbol}{dailySalesStats.filteredTotals.due.toLocaleString('en-IN')}</strong></span>
                    <span>মোট বিক্রি: <strong className="text-[#15803D]">{currencySymbol}{dailySalesStats.filteredTotals.total.toLocaleString('en-IN')}</strong></span>
                  </div>
                </div>
              </div>

              {/* ৫. দৈনিক বিক্রির তালিকা */}
              {filteredDailySales.length === 0 ? (
                <div className="bg-white rounded-lg border border-neutral-200/80 p-6">
                  <EmptyState
                    icon={TrendingUp}
                    title="কোনো দৈনিক বিক্রির হিসাব পাওয়া যায়নি"
                    description="উপরের ফর্মে আজকের নগদ, ডিজিটাল বা বাকি বিক্রি লিখে সেভ করুন।"
                  />
                </div>
              ) : (
                <div className="bg-white rounded-lg border border-neutral-200/80 overflow-hidden">
                  {/* ডেস্কটপ টেবিল */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[11px] font-semibold text-[#525252]">
                          <th className="py-2.5 px-3.5">তারিখ ও আইডি</th>
                          <th className="py-2.5 px-3.5">বিক্রিত আইটেম ও নোট</th>
                          <th className="py-2.5 px-3.5 text-right">নগদ</th>
                          <th className="py-2.5 px-3.5 text-right">ডিজিটাল/ব্যাংক</th>
                          <th className="py-2.5 px-3.5 text-right">বাকি</th>
                          <th className="py-2.5 px-3.5 text-right">মোট বিক্রি</th>
                          <th className="py-2.5 px-3.5 text-right">ঐ দিনের খরচ</th>
                          <th className="py-2.5 px-3.5 text-right">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200/80 text-xs">
                        {filteredDailySales.map((item) => {
                          const d = String(item.Date || '').slice(0, 10);
                          const dayExpense = expenseByDateMap[d] || 0;
                          return (
                            <tr key={item.DailySaleID} className="hover:bg-[#FAFAFA] transition-colors">
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <div className="font-semibold font-mono tabular-nums text-[#111111]">{d}</div>
                                <div className="text-[10px] font-mono text-[#737373]">{item.DailySaleID}</div>
                              </td>
                              <td className="py-2.5 px-3.5 max-w-[230px]">
                                <div className="font-semibold text-[#111111] truncate" title={item.ItemName || item.itemName || item.Description}>
                                  {item.ItemName || item.itemName || item.Description || 'দৈনিক বিক্রির হিসাব'}
                                </div>
                                <div className="text-[10px] text-[#737373] truncate">
                                  {item.Description && item.Description !== (item.ItemName || item.itemName) ? `${item.Description} • ` : ''}
                                  {item.CreatedBy || 'Admin'}
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#111111]">
                                {currencySymbol}{(Number(item.CashSales) || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#111111]">
                                <div>{currencySymbol}{(Number(item.DigitalSales) || 0).toLocaleString('en-IN')}</div>
                                {item.BankAccountName && (
                                  <div className="text-[10px] font-sans text-[#525252] truncate max-w-[140px] ml-auto" title={item.BankAccountName}>
                                    {item.BankAccountName}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#B45309]">
                                {currencySymbol}{(Number(item.DueSales) || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums font-semibold text-[#15803D]">
                                {currencySymbol}{(Number(item.TotalSales) || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-[#B91C1C]">
                                {dayExpense > 0 ? `${currencySymbol}${dayExpense.toLocaleString('en-IN')}` : '—'}
                              </td>
                              <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditDailySale(item)}
                                    className="p-1.5 rounded-md border border-neutral-200/80 hover:bg-[#F5F5F5] text-[#111111] cursor-pointer"
                                    title="সংশোধন করুন"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteDailySaleRecord(item)}
                                    className="p-1.5 rounded-md border border-red-200/80 hover:bg-red-50 text-[#B91C1C] cursor-pointer"
                                    title="মুছে ফেলুন"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* মোবাইল কার্ড ভিউ */}
                  <div className="md:hidden divide-y divide-neutral-200/80">
                    {filteredDailySales.map((item) => {
                      const d = String(item.Date || '').slice(0, 10);
                      const dayExpense = expenseByDateMap[d] || 0;
                      return (
                        <div key={item.DailySaleID} className="p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-xs font-semibold text-[#111111] block">
                                {item.ItemName || item.itemName || item.Description || 'দৈনিক বিক্রি'}
                              </span>
                              <span className="text-[11px] font-mono tabular-nums text-[#525252]">{d} • {item.DailySaleID} • {item.CreatedBy || 'Admin'}</span>
                            </div>
                            <span className="text-sm font-semibold font-mono tabular-nums text-[#15803D]">
                              {currencySymbol}{(Number(item.TotalSales) || 0).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-[11px] bg-[#FAFAFA] p-2 rounded-md border border-neutral-200/80 font-mono tabular-nums">
                            <div>
                              <span className="text-[#737373] block font-sans">নগদ</span>
                              <span className="font-semibold text-[#111111]">{currencySymbol}{(Number(item.CashSales) || 0).toLocaleString('en-IN')}</span>
                            </div>
                            <div>
                              <span className="text-[#737373] block font-sans">ডিজিটাল</span>
                              <span className="font-semibold text-[#111111]">{currencySymbol}{(Number(item.DigitalSales) || 0).toLocaleString('en-IN')}</span>
                            </div>
                            <div>
                              <span className="text-[#737373] block font-sans">বাকি</span>
                              <span className="font-semibold text-[#B45309]">{currencySymbol}{(Number(item.DueSales) || 0).toLocaleString('en-IN')}</span>
                            </div>
                          </div>
                          {item.Description && (
                            <p className="text-xs text-[#525252]">{item.Description}</p>
                          )}
                          <div className="flex items-center justify-between pt-1">
                            <span className="text-[11px] text-[#B91C1C] font-mono tabular-nums">
                              ঐ দিনের খরচ: {currencySymbol}{dayExpense.toLocaleString('en-IN')}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleStartEditDailySale(item)}
                                className="min-h-[44px] px-3 py-1.5 rounded-md border border-neutral-200/80 text-xs font-medium text-[#111111] bg-white cursor-pointer"
                              >
                                এডিট
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDailySaleRecord(item)}
                                className="min-h-[44px] px-3 py-1.5 rounded-md border border-red-200/80 text-xs font-medium text-[#B91C1C] bg-red-50 cursor-pointer"
                              >
                                ডিলিট
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

        {/* =========================================================================
            ৫. মোডাল ফুটার
            ========================================================================= */}
        <div className="bg-[#FAFAFA] px-5 sm:px-6 py-3 border-t border-neutral-200/80 flex items-center justify-between text-xs text-[#525252] shrink-0">
          <p className="flex items-center space-x-1.5">
            <Info className="w-3.5 h-3.5 text-[#737373] shrink-0" />
            <span>খরচের খাতার এন্ট্রি স্বয়ংক্রিয়ভাবে অ্যানালিটিক্স ড্যাশবোর্ডে নিট প্রফিট ও ক্যাশ ক্লোজিংয়ের সাথে সমন্বিত হয়।</span>
          </p>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] text-[#111111] rounded-md font-medium cursor-pointer min-h-[44px] sm:min-h-[36px]"
          >
            বন্ধ করুন
          </button>
        </div>

      </div>

      {/* =========================================================================
          ৬. ৮০মিমি থার্মাল ভাউচার স্লিপ প্রিভিউ মডাল (#printable-expense-voucher)
          ========================================================================= */}
      {viewingVoucher && (
        <div className="fixed inset-0 bg-neutral-900/40 flex items-center justify-center p-3 z-[110]">
          <div className="bg-white rounded-lg max-w-sm w-full overflow-hidden border border-neutral-200/80 flex flex-col max-h-[90vh]">
            
            <div className="bg-[#FAFAFA] text-[#111111] px-4 py-3 flex items-center justify-between border-b border-neutral-200/80">
              <div className="flex items-center space-x-2">
                <Receipt className="w-4 h-4 text-[#0F172A]" />
                <span className="font-semibold text-sm">ব্যয় ভাউচার রসিদ প্রিভিউ</span>
              </div>
              <button
                onClick={() => setViewingVoucher(null)}
                className="min-w-[44px] sm:min-w-[36px] min-h-[44px] sm:min-h-[36px] rounded-md hover:bg-[#F5F5F5] text-[#737373] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* স্লিপ বডি */}
            <div className="p-4 overflow-y-auto bg-[#FAFAFA]">
              <div
                id="printable-expense-voucher"
                className="bg-white p-4 rounded-md border border-dashed border-neutral-300 font-mono tabular-nums text-[#111111] text-xs"
              >
                {/* স্টোর হেডার */}
                <div className="text-center pb-3 border-b border-dashed border-neutral-300">
                  <h3 className="font-semibold text-sm uppercase text-[#111111]">{storeName}</h3>
                  {storeAddress && <p className="text-[10px] text-[#525252] mt-0.5">{storeAddress}</p>}
                  {storePhone && <p className="text-[10px] text-[#525252]">ফোন: {storePhone}</p>}
                  <div className="inline-block mt-1.5 px-2 py-0.5 rounded-md bg-[#F5F5F5] font-semibold text-[10px] uppercase tracking-wider text-[#111111]">
                    ব্যয় ভাউচার (EXPENSE VOUCHER)
                  </div>
                </div>

                {/* ভাউচার মেটা */}
                <div className="py-2.5 border-b border-dashed border-neutral-300 space-y-1 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-[#737373]">ভাউচার নং:</span>
                    <span className="font-semibold text-[#111111]">{viewingVoucher.ExpenseID || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#737373]">তারিখ:</span>
                    <span>{viewingVoucher.Date || viewingVoucher.date || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#737373]">ব্যয়ের খাত:</span>
                    <span className="font-semibold">
                      {EXPENSE_CATEGORIES.find(c => c.id === viewingVoucher.Category)?.name.split(' ')[0] || viewingVoucher.Category || 'Other'}
                    </span>
                  </div>
                  {viewingVoucher.Payee && (
                    <div className="flex justify-between">
                      <span className="text-[#737373]">প্রাপক / সুবিধাভোগী:</span>
                      <span className="font-semibold text-[#111111]">{viewingVoucher.Payee}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#737373]">পেমেন্ট মাধ্যম:</span>
                    <span className="font-semibold">{viewingVoucher.PaymentMethod || 'Cash'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#737373]">এন্ট্রি করেছেন:</span>
                    <span>{viewingVoucher.CreatedBy || 'Admin'}</span>
                  </div>
                </div>

                {/* বিবরণ */}
                {viewingVoucher.Description && (
                  <div className="py-2.5 border-b border-dashed border-neutral-300 text-[11px]">
                    <span className="text-[#737373] block mb-0.5">খরচের বিবরণ:</span>
                    <p className="text-[#111111] font-sans leading-relaxed">{viewingVoucher.Description}</p>
                  </div>
                )}

                {/* মোট টাকার পরিমাণ */}
                <div className="py-3 border-b border-dashed border-neutral-300 text-center">
                  <span className="text-xs text-[#737373] block">মোট পরিশোধিত টাকা</span>
                  <p className="text-xl font-semibold text-[#111111] mt-0.5">
                    {currencySymbol}{(Number(viewingVoucher.Amount) || 0).toLocaleString('en-IN')}
                  </p>
                </div>

                {/* সিগনেচার ব্লক */}
                <div className="pt-6 grid grid-cols-2 gap-4 text-center text-[10px] text-[#525252]">
                  <div>
                    <div className="border-t border-neutral-400 pt-1">হিসাবরক্ষক / কর্তৃপক্ষ</div>
                  </div>
                  <div>
                    <div className="border-t border-neutral-400 pt-1">প্রাপকের স্বাক্ষর</div>
                  </div>
                </div>

              </div>
            </div>

            {/* প্রিন্ট ও বন্ধ অ্যাকশন */}
            <div className="p-3 bg-white border-t border-neutral-200/80 flex justify-end space-x-2">
              <button
                onClick={() => setViewingVoucher(null)}
                className="px-3 py-1.5 text-xs font-medium text-[#525252] bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] rounded-md cursor-pointer min-h-[44px] sm:min-h-[36px]"
              >
                বন্ধ করুন
              </button>
              <button
                onClick={handlePrintThermal}
                className="px-4 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-medium flex items-center space-x-1.5 cursor-pointer min-h-[44px] sm:min-h-[36px]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>প্রিন্ট স্লিপ</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* =========================================================================
          ৭. রসিদের ছবি প্রিভিউ মডাল
          ========================================================================= */}
      {previewImage && (
        <div className="fixed inset-0 bg-neutral-900/40 flex items-center justify-center p-4 z-[120]">
          <div className="bg-white rounded-lg max-w-lg w-full overflow-hidden border border-neutral-200/80">
            <div className="bg-[#FAFAFA] border-b border-neutral-200/80 text-[#111111] px-4 py-3 flex items-center justify-between">
              <span className="font-semibold text-xs sm:text-sm">সংযুক্ত রসিদ / মেমোর কপি</span>
              <button
                onClick={() => setPreviewImage(null)}
                className="min-w-[44px] sm:min-w-[36px] min-h-[44px] sm:min-h-[36px] rounded-md hover:bg-[#F5F5F5] text-[#737373] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[75vh] overflow-y-auto flex items-center justify-center bg-[#FAFAFA]">
              <img
                src={previewImage}
                alt="Receipt Voucher"
                className="max-w-full max-h-[70vh] rounded-md object-contain"
              />
            </div>
            <div className="p-3 bg-white border-t border-neutral-200/80 flex justify-end">
              <button
                onClick={() => setPreviewImage(null)}
                className="px-4 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md cursor-pointer min-h-[44px] sm:min-h-[36px]"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          ৮. WhatsApp ও SMS দৈনিক ব্যয়ের সারাংশ কপি মডাল
          ========================================================================= */}
      {showWhatsAppModal && (
        <div className="fixed inset-0 bg-neutral-900/40 flex items-center justify-center p-3 z-[120]">
          <div className="bg-white rounded-lg max-w-md w-full overflow-hidden border border-neutral-200/80 flex flex-col max-h-[85vh]">
            <div className="bg-[#FAFAFA] text-[#111111] px-4 py-3 flex items-center justify-between border-b border-neutral-200/80">
              <div className="flex items-center space-x-2">
                <Share2 className="w-4 h-4 text-[#15803D]" />
                <span className="font-semibold text-sm">দৈনিক ব্যয়ের হোয়াটসঅ্যাপ সারাংশ</span>
              </div>
              <button
                onClick={() => {
                  setShowWhatsAppModal(false);
                  setCopiedWhatsApp(false);
                }}
                className="min-w-[44px] sm:min-w-[36px] min-h-[44px] sm:min-h-[36px] rounded-md hover:bg-[#F5F5F5] text-[#737373] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 bg-[#FAFAFA] overflow-y-auto">
              <p className="text-xs text-[#525252]">
                নিচের টেক্সটটি কপি করে দোকান মালিকের হোয়াটসঅ্যাপ বা মেসেজে সরাসরি পাঠানো যাবে:
              </p>

              {/* টেক্সট এরিয়া */}
              <div className="p-3 bg-white border border-neutral-200/80 rounded-md font-mono tabular-nums text-xs text-[#111111] whitespace-pre-wrap leading-relaxed select-all">
                {buildWhatsAppDailySummaryText()}
              </div>
            </div>

            <div className="p-3 bg-white border-t border-neutral-200/80 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setShowWhatsAppModal(false);
                  setCopiedWhatsApp(false);
                }}
                className="px-3 py-1.5 text-xs font-medium text-[#525252] bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] rounded-md cursor-pointer min-h-[44px] sm:min-h-[36px]"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(buildWhatsAppDailySummaryText());
                  setCopiedWhatsApp(true);
                  setTimeout(() => setCopiedWhatsApp(false), 2000);
                }}
                className="px-4 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-medium flex items-center space-x-1.5 cursor-pointer min-h-[44px] sm:min-h-[36px]"
              >
                {copiedWhatsApp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedWhatsApp ? 'কপি হয়েছে!' : 'টেক্সট কপি করুন'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          ৯. নতুন ব্যয়ের খাত (Custom Expense Category) তৈরির পপআপ মডাল
          ========================================================================= */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 bg-neutral-900/40 flex items-center justify-center p-3 z-[130]">
          <div className="bg-white rounded-lg max-w-sm w-full overflow-hidden border border-neutral-200/80">
            <div className="bg-[#FAFAFA] text-[#111111] px-4 py-3 flex items-center justify-between border-b border-neutral-200/80">
              <div className="flex items-center space-x-2">
                <PlusCircle className="w-4 h-4 text-[#0F172A]" />
                <span className="font-semibold text-sm">নতুন ব্যয়ের খাত (Category) তৈরি</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddCategoryModal(false);
                  setNewCategoryName('');
                }}
                className="min-w-[44px] sm:min-w-[36px] min-h-[44px] sm:min-h-[36px] rounded-md hover:bg-[#F5F5F5] text-[#737373] hover:text-[#111111] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomCategory} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#111111] mb-1">
                  খাত বা ব্যয়ের নাম লিখুন *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="যেমন: দোকান ডেকোরেশন, ট্রেড লাইসেন্স..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-md border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white focus:outline-none focus:border-[#0F172A] font-medium text-[#111111] min-h-[44px] sm:min-h-[36px]"
                />
                <p className="text-[11px] text-[#525252] mt-1">
                  এটি খরচের ফর্ম ও ফিল্টারের ড্রপডাউনে স্থায়ীভাবে যুক্ত হবে।
                </p>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2 border-t border-neutral-200/80">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCategoryModal(false);
                    setNewCategoryName('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-[#525252] bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] rounded-md cursor-pointer min-h-[44px] sm:min-h-[36px]"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={!newCategoryName.trim()}
                  className="px-4 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white font-medium text-xs rounded-md transition-colors cursor-pointer disabled:opacity-50 min-h-[44px] sm:min-h-[36px]"
                >
                  খাত যুক্ত করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
