import React, { useState, useMemo, useEffect } from 'react';
import { formatFabricQuantity } from '../utils/fabricUtils';
import { notifyToast, askConfirm, useUnsavedChangesGuard } from '../utils/uxFeedback';
import { FieldError } from './ui';
import {
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle,
  Printer,
  ArrowLeft,
  Search,
  UserCheck,
  UserPlus,
  Receipt,
  AlertTriangle,
  Sparkles,
  X,
  LogIn,
  Layers,
  Ticket,
  AlertCircle
} from 'lucide-react';

import StoreLogo from './StoreLogo';

export default function CheckoutPage({
  cartItems,
  currencySymbol = '৳',
  taxRatePercent = 0,
  discountAmount = 0,
  customers = [],
  salesReturns = [],
  settings = {},
  onNavigateToCart,
  onNavigateToCatalog,
  onCompleteSale,
  onSaveAbandonedCart,
  isProcessing,
  activeUser,
  onOpenAuthModal,
  posPriceMode = 'retail',
  onSwitchPriceMode,
}) {
  const isStaffCheckout = Boolean(activeUser && activeUser.Role !== 'Customer');
  const isAdmin = Boolean(activeUser && (activeUser.Role === 'Admin' || activeUser.Role === 'Cashier' || activeUser.Role === 'Manager' || activeUser.Role === 'Salesman'));
  const isCustomer = !isAdmin;
  const isGuest = !activeUser;

  // কার্ট ট্র্যাকিং আইডি (অসম্পূর্ণ ড্রপ-অফ কার্ট স্বয়ংক্রিয় শনাক্তকরণের জন্য)
  const [cartTrackingId] = useState(() => 'CART-' + Date.now().toString().slice(-6));

  // স্টোর ক্রেডিট ভাউচার স্টেট (Phase 7)
  const [storeCreditCodeInput, setStoreCreditCodeInput] = useState('');
  const [appliedStoreCredit, setAppliedStoreCredit] = useState(null); // { code, amount }
  const [storeCreditError, setStoreCreditError] = useState('');

  // লয়ালটি ও ক্যাশব্যাক কনফিগারেশন
  const loyaltyEnabled = settings?.LoyaltyEnabled !== false;
  const loyaltyPointsRate = Number(settings?.LoyaltyPointsRate) || 100;
  const loyaltyRedeemRate = Number(settings?.LoyaltyRedeemRate) || 1.0;
  const minRedeemPoints = Number(settings?.MinRedeemPoints) || 10;

  const [isRedeemingLoyalty, setIsRedeemingLoyalty] = useState(false);
  const [loyaltyPointsToRedeem, setLoyaltyPointsToRedeem] = useState('');

  // কাস্টমার সার্চ ও ড্রপডাউন স্টেট
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');

  // কাস্টমার ফর্ম স্টেট
  const [customerName, setCustomerName] = useState(isCustomer ? (activeUser?.FullName || '') : '');
  const [customerPhone, setCustomerPhone] = useState(isCustomer ? (activeUser?.Phone || '') : '');
  const [customerEmail, setCustomerEmail] = useState(isCustomer ? (activeUser?.Email || '') : '');
  const [customerAddress, setCustomerAddress] = useState(isCustomer ? (activeUser?.Address || '') : '');
  const [customerType, setCustomerType] = useState('Regular');
  const [orderNotes, setOrderNotes] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // লগইন করা কাস্টমারের তথ্য অটোমেটিকভাবে লোড করা
  React.useEffect(() => {
    if (activeUser && activeUser.Role === 'Customer') {
      if (activeUser.FullName) setCustomerName(activeUser.FullName);
      if (activeUser.Phone) setCustomerPhone(activeUser.Phone);
      if (activeUser.Email) setCustomerEmail(activeUser.Email);
      if (activeUser.Address) setCustomerAddress(activeUser.Address);
      setSelectedCustomerId(activeUser.UserID || '');
    }
  }, [activeUser]);

  // পেমেন্ট সংক্রান্ত স্টেট
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [receivedCash, setReceivedCash] = useState('');
  const [transactionRef, setTransactionRef] = useState('');

  // স্প্লিট পেমেন্ট স্টেট (Split Payments)
  const [splitPayments, setSplitPayments] = useState({
    cash: '',
    bkash: '',
    nagad: '',
    card: '',
    due: ''
  });
  const [splitTrxRefs, setSplitTrxRefs] = useState({
    bkash: '',
    nagad: '',
    card: ''
  });

  // নির্বাচিত কাস্টমার অবজেক্ট এবং বকেয়া ও ক্রেডিট লিমিট
  const selectedCustomerObj = useMemo(() => {
    const list = Array.isArray(customers) ? customers : [];
    if (list.length === 0) return null;
    return list.find(c => 
      c && (
        (selectedCustomerId && c.CustomerID === selectedCustomerId) ||
        (customerPhone && String(c.Phone).trim() === customerPhone.trim()) ||
        (customerName && c.CustomerName?.trim().toLowerCase() === customerName.trim().toLowerCase())
      )
    );
  }, [customers, selectedCustomerId, customerPhone, customerName]);

  const customerCurrentDue = Number(selectedCustomerObj?.CurrentDue || 0);
  const customerCreditLimit = Number(selectedCustomerObj?.CreditLimit || 0);

  useUnsavedChangesGuard(
    Boolean(cartItems.length > 0 && (customerName.trim() || customerPhone.trim() || orderNotes.trim() || receivedCash))
  );
  const availableLoyaltyPoints = Number(selectedCustomerObj?.LoyaltyPoints || 0);

  // মোট আইটেম সংখ্যা এবং ইউনিট হিসাব
  const totalItemsCount = cartItems.length;
  const totalUnits = cartItems.reduce((acc, item) => acc + (Number(item.quantity) || 0), 0);

  // সাব-টোটাল হিসাব
  const subTotal = cartItems.reduce(
    (acc, item) => acc + (Number(item.sellingPrice) || 0) * (Number(item.quantity) || 0),
    0
  );

  // কুপন ডিসকাউন্ট হিসাব
  const couponDiscount = Math.max(0, Math.min(Number(discountAmount) || 0, subTotal));
  const amountAfterCoupon = Math.max(0, subTotal - couponDiscount);

  // লয়ালটি পয়েন্ট ডিসকাউন্ট হিসাব
  const maxRedeemablePoints = Math.min(
    availableLoyaltyPoints,
    Math.ceil(amountAfterCoupon / loyaltyRedeemRate)
  );

  const pointsActuallyRedeemed = isRedeemingLoyalty
    ? Math.max(0, Math.min(Number(loyaltyPointsToRedeem) || 0, maxRedeemablePoints))
    : 0;

  const loyaltyDiscount = pointsActuallyRedeemed * loyaltyRedeemRate;
  const initialDiscount = couponDiscount + loyaltyDiscount;

  // স্টোর ক্রেডিট ভাউচার ডিসকাউন্ট (Phase 7)
  const storeCreditDiscount = appliedStoreCredit
    ? Math.min(appliedStoreCredit.amount, Math.max(0, subTotal - initialDiscount))
    : 0;

  const totalDiscount = initialDiscount + storeCreditDiscount;

  // ফ্লোর প্রাইস ও মার্জিন সুরক্ষা হিসাব (পাইকারি মোডে কার্যকর পাইকারি ফ্লোর সহ)
  const isWholesaleFlow = posPriceMode === 'wholesale' || selectedCustomerObj?.CustomerType === 'Wholesale';
  const minCartFloorTotal = cartItems.reduce((acc, it) => {
    const rawFloor = Number(it.minSellingPrice !== undefined ? it.minSellingPrice : (it.costPrice || 0));
    const wsPrice = Number(it.wholesalePrice || 0);
    const effectiveItemFloor = isWholesaleFlow && wsPrice > 0
      ? Math.max(Number(it.costPrice || 0), Math.min(rawFloor, wsPrice))
      : rawFloor;
    return acc + (effectiveItemFloor * (Number(it.quantity) || 0));
  }, 0);
  const maxAllowableDiscount = Math.max(0, subTotal - minCartFloorTotal);
  const isDiscountBreachingFloor = totalDiscount > maxAllowableDiscount && maxAllowableDiscount >= 0;

  const taxableAmount = Math.max(0, subTotal - totalDiscount);
  const taxAmount = parseFloat(((taxableAmount * (Number(taxRatePercent) || 0)) / 100).toFixed(2));
  const grandTotal = parseFloat((taxableAmount + taxAmount).toFixed(2));

  // স্টোর ক্রেডিট ভাউচার প্রয়োগ হ্যান্ডলার
  const handleApplyStoreCredit = (e) => {
    if (e) e.preventDefault();
    setStoreCreditError('');
    const code = storeCreditCodeInput.trim().toUpperCase();
    if (!code) return;

    const record = (salesReturns || []).find((r) => String(r.CreditNoteCode || '').trim().toUpperCase() === code);
    if (!record) {
      setStoreCreditError('ভাউচার কোড পাওয়া যায়নি বা সঠিক নয়।');
      return;
    }

    if (record.CreditNoteStatus === 'Redeemed') {
      setStoreCreditError('এই ভাউচারটি ইতিমধ্যে ব্যবহৃত হয়েছে।');
      return;
    }

    if (record.CreditNoteExpiry && new Date() > new Date(record.CreditNoteExpiry)) {
      setStoreCreditError('এই ভাউচারের মেয়াদ উত্তীর্ণ হয়ে গেছে।');
      return;
    }

    const amt = Number(record.TotalRefundAmount) || 0;
    if (amt <= 0) {
      setStoreCreditError('ভাউচারের ব্যালেন্স শূন্য।');
      return;
    }

    setAppliedStoreCredit({ code, amount: amt });
    setStoreCreditCodeInput('');
  };

  const handleRemoveStoreCredit = () => {
    setAppliedStoreCredit(null);
    setStoreCreditError('');
  };

  // এই অর্ডারে অর্জিত নতুন পয়েন্ট (পাইকারি অর্ডারে ডিফল্ট 0)
  const newlyEarnedPoints = loyaltyEnabled && !isWholesaleFlow ? Math.floor(grandTotal / loyaltyPointsRate) : 0;

  // ক্যাশ পরিবর্তনের (Change / Return) হিসাব
  const cashGiven = Number(receivedCash) || 0;
  const changeDue = Math.max(0, parseFloat((cashGiven - grandTotal).toFixed(2)));
  const shortAmount = Math.max(0, parseFloat((grandTotal - cashGiven).toFixed(2)));

  // স্প্লিট পেমেন্ট হিসাব
  const splitTotalPaid = (Number(splitPayments.cash) || 0) + (Number(splitPayments.bkash) || 0) + (Number(splitPayments.nagad) || 0) + (Number(splitPayments.card) || 0);
  const splitDue = Number(splitPayments.due) || 0;
  const splitSum = splitTotalPaid + splitDue;
  const splitRemaining = Math.max(0, parseFloat((grandTotal - splitSum).toFixed(2)));

  // ড্রপ-অফ কার্ট স্বয়ংক্রিয় ট্র্যাকিং (মোবাইল নম্বর দেওয়ার সাথে সাথে ডেবউন্সড সেভ)
  React.useEffect(() => {
    const rawPhone = String(customerPhone || '').replace(/[^0-9]/g, '');
    if (rawPhone.length >= 11 && cartItems.length > 0 && onSaveAbandonedCart) {
      const timer = setTimeout(() => {
        onSaveAbandonedCart({
          cartId: cartTrackingId,
          customerPhone: rawPhone,
          customerName: customerName.trim() || 'Online Visitor',
          customerEmail: customerEmail.trim(),
          customerAddress: customerAddress.trim(),
          items: cartItems,
          totalAmount: grandTotal,
          status: 'Pending'
        });
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [customerPhone, customerName, customerEmail, customerAddress, cartItems, grandTotal, onSaveAbandonedCart, cartTrackingId]);

  // ফিল্টারকৃত কাস্টমার তালিকা (ডাটাবেস সার্চ)
  const filteredCustomers = useMemo(() => {
    const list = Array.isArray(customers) ? customers : [];
    if (!customerSearchQuery.trim()) return list.slice(0, 6);
    const q = customerSearchQuery.trim().toLowerCase();
    return list.filter(
      (c) =>
        c && (
          (c.CustomerName && String(c.CustomerName).toLowerCase().includes(q)) ||
          (c.Phone && String(c.Phone).includes(q)) ||
          (c.Email && String(c.Email).toLowerCase().includes(q))
        )
    ).slice(0, 10);
  }, [customers, customerSearchQuery]);

  // বিদ্যমান গ্রাহক নির্বাচন করা
  const handleSelectCustomer = (cust) => {
    setSelectedCustomerId(cust.CustomerID || '');
    setCustomerName(cust.CustomerName || '');
    setCustomerPhone(cust.Phone || '');
    setCustomerEmail(cust.Email || '');
    setCustomerAddress(cust.Address || '');
    setCustomerType(cust.CustomerType || 'Regular');
    setShowCustomerDropdown(false);
    setCustomerSearchQuery('');
  };

  // দ্রুত সাধারণ ওয়াক-ইন কাস্টমার সেট করা
  const handleSetWalkIn = () => {
    setSelectedCustomerId('');
    setCustomerName('Walk-in Customer');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerAddress('');
    setCustomerType('Regular');
    setShowCustomerDropdown(false);
  };

  // ফর্ম ক্লিয়ার / নতুন কাস্টমার
  const handleClearCustomerForm = () => {
    setSelectedCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerAddress('');
    setCustomerType('Regular');
    setShowCustomerDropdown(false);
  };

  // বিক্রয় সম্পন্ন করার চূড়ান্ত হ্যান্ডলার
  const handleFinalSubmit = async (shouldPrint = false) => {
    if (cartItems.length === 0 || isProcessing) return;

    const finalCustomerName = customerName.trim() || 'Walk-in Customer';

    let finalPaidAmount = grandTotal;
    let finalDueAmount = 0;

    if (paymentMethod === 'Due') {
      finalPaidAmount = 0;
      finalDueAmount = grandTotal;
    } else if (paymentMethod === 'Split') {
      finalPaidAmount = splitTotalPaid;
      finalDueAmount = splitDue;
      if (Math.abs(splitSum - grandTotal) > 0.05) {
        notifyToast(
          `স্প্লিট পেমেন্টের হিসাব মেলেনি (পরিশোধ ৳${splitTotalPaid} + বাকি ৳${splitDue} = ৳${splitSum}, মোট বিল ৳${grandTotal})`,
          'error'
        );
        return;
      }
    }

    // বাকী থাকলে কাস্টমার নাম ও মোবাইল নম্বর যাচাই
    const nextErrors = {};
    if (finalDueAmount > 0 && (!customerName.trim() || customerName.trim().toLowerCase() === 'walk-in customer')) {
      nextErrors.customerName = 'বাকী বিক্রয়ের জন্য গ্রাহকের সঠিক নাম লিখুন।';
    }
    if (finalDueAmount > 0 && !customerPhone.trim()) {
      nextErrors.customerPhone = 'বাকী বিক্রয়ের জন্য গ্রাহকের মোবাইল নম্বর দিন।';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      notifyToast('বাকী বা আংশিক বাকীতে বিক্রয় সম্পন্ন করতে গ্রাহকের নাম এবং মোবাইল নম্বর প্রদান করুন।', 'warning');
      return;
    }
    setFieldErrors({});

    // ক্রেডিট লিমিট গার্ড (Credit Limit Guard)
    if (finalDueAmount > 0 && customerCreditLimit > 0 && (customerCurrentDue + finalDueAmount > customerCreditLimit)) {
      const proceed = await askConfirm({
        title: 'ক্রেডিট লিমিট অতিক্রম সতর্কতা',
        message: `এই গ্রাহকের বর্তমান বাকি ৳${customerCurrentDue} + নতুন বাকি ৳${finalDueAmount} = মোট ৳${customerCurrentDue + finalDueAmount}, যা নির্ধারিত ক্রেডিট লিমিট (৳${customerCreditLimit}) ছাড়িয়ে গেছে!\n\nআপনি কি তবুও এই বিক্রয়টি অনুমোদন করতে চান?`,
        confirmLabel: 'বিক্রয় অনুমোদন করুন',
      });
      if (!proceed) return;
    }

    const cleanOrderNotes = orderNotes.trim();
    const isOrderWholesale = posPriceMode === 'wholesale' || customerType === 'Wholesale';
    const taggedOrderNotes = isOrderWholesale && !cleanOrderNotes.includes('[Wholesale]')
      ? (cleanOrderNotes ? `[Wholesale] ${cleanOrderNotes}` : '[Wholesale]')
      : cleanOrderNotes;

    onCompleteSale({
      items: cartItems,
      customerName: finalCustomerName,
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim(),
      customerAddress: customerAddress.trim(),
      customerType: customerType,
      customerId: selectedCustomerId || selectedCustomerObj?.CustomerID || '',
      orderNotes: taggedOrderNotes,
      discountAmount: totalDiscount,
      couponDiscount: couponDiscount,
      loyaltyDiscount: loyaltyDiscount,
      creditNoteCode: appliedStoreCredit?.code || '',
      creditNoteDiscount: storeCreditDiscount,
      loyaltyEarned: newlyEarnedPoints,
      loyaltyRedeemed: pointsActuallyRedeemed,
      cartId: cartTrackingId,
      taxPercent: Number(taxRatePercent) || 0,
      taxAmount: taxAmount,
      subTotal: subTotal,
      grandTotal: grandTotal,
      paymentMethod: paymentMethod,
      receivedCash: paymentMethod === 'Cash' ? cashGiven : (paymentMethod === 'Split' ? (Number(splitPayments.cash) || 0) : grandTotal),
      changeDue: paymentMethod === 'Cash' ? changeDue : 0,
      transactionRef: transactionRef.trim(),
      paidAmount: finalPaidAmount,
      dueAmount: finalDueAmount,
      splitDetails: paymentMethod === 'Split' ? {
        cash: Number(splitPayments.cash) || 0,
        bkash: Number(splitPayments.bkash) || 0,
        nagad: Number(splitPayments.nagad) || 0,
        card: Number(splitPayments.card) || 0,
        due: Number(splitPayments.due) || 0,
        trxRefs: splitTrxRefs
      } : null,
      creditLimit: customerCreditLimit,
      shouldPrint: shouldPrint,
    });
  };

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-7 flex flex-col animate-in fade-in duration-200 bg-[#FAFAFA]">
      
      {/* ১. প্রফেশনাল স্টেপার ও ব্রেডক্রাম্বস */}
      <div className="mb-6 bg-white border border-neutral-200/80 rounded-lg p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold text-[#111111] tracking-tight">
                চেকআউট ও পেমেন্ট (Checkout & Payment)
              </h1>
            </div>
            <p className="text-xs text-[#525252] mt-1 pl-11">
              গ্রাহকের বিবরণ নিশ্চিত করুন, পেমেন্ট মাধ্যম নির্বাচন করুন এবং বিক্রয় রশিদ তৈরি করুন।
            </p>
          </div>

          {/* স্টেপ ট্র্যাকার */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium self-start md:self-auto">
            <button
              onClick={onNavigateToCatalog}
              className="min-h-[44px] sm:min-h-[36px] flex items-center space-x-2 px-3 py-1.5 rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 text-[#525252] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-neutral-200 text-[#111111] flex items-center justify-center text-[11px] font-semibold font-mono tabular-nums">১</span>
              <span>পণ্য ক্যাটালগ</span>
            </button>

            <span className="text-neutral-300 font-medium hidden sm:inline">──</span>

            <button
              onClick={onNavigateToCart}
              className="min-h-[44px] sm:min-h-[36px] flex items-center space-x-2 px-3 py-1.5 rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 text-[#525252] hover:text-[#111111] transition-colors cursor-pointer"
            >
              <span className="w-5 h-5 rounded-full bg-neutral-200 text-[#111111] flex items-center justify-center text-[11px] font-semibold font-mono tabular-nums">২</span>
              <span>শপিং কার্ট</span>
            </button>

            <span className="text-neutral-300 font-medium hidden sm:inline">──</span>

            <div className="min-h-[44px] sm:min-h-[36px] flex items-center space-x-2 px-3.5 py-1.5 rounded-md border border-[#0F172A] bg-[#0F172A] text-white">
              <span className="w-5 h-5 rounded-full bg-white text-[#0F172A] flex items-center justify-center text-[11px] font-semibold font-mono tabular-nums">৩</span>
              <span>চেকআউট ও পেমেন্ট</span>
            </div>
          </div>
        </div>
      </div>

      {/* অতিথি গ্রাহকদের জন্য লগইন / সাইন-আপ ব্যানার */}
      {isGuest && onOpenAuthModal && (
        <div className="mb-6 bg-white border border-neutral-200/80 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-200">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold tracking-tight text-[#111111]">
                আপনার কি পূর্ববর্তী অ্যাকাউন্ট রয়েছে?
              </h3>
              <p className="text-xs text-[#525252] mt-0.5">
                লগইন করলে আপনার পূর্ববর্তী ঠিকানা ও অর্ডার হিস্ট্রি যুক্ত থাকবে, অথবা আপনি অতিথি হিসেবেও ফর্ম পূরণ করে অর্ডার করতে পারেন।
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className="shrink-0 min-h-[44px] sm:min-h-[36px] px-5 py-2 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-medium transition-colors flex items-center space-x-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>লগইন / সাইন-আপ করুন</span>
          </button>
        </div>
      )}

      {/* ২. চেকআউট মডার্ন গ্রিড লেআউট */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-7 items-start">
        
        {/* বাম কলাম: কাস্টমার ডাটাবেস ও পেমেন্ট অপশন (৮ কলাম) */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          
          {/* ২.১ কাস্টমার প্রোফাইল কার্ড */}
          <div className="bg-white border border-neutral-200/80 rounded-lg p-5 sm:p-6 space-y-5">
            
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-neutral-200/80">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[#111111]">
                    {isAdmin ? 'গ্রাহকের বিবরণ (Customer Information)' : 'ডেলিভারি ও যোগাযোগের তথ্য'}
                  </h2>
                  <p className="text-xs text-[#525252]">
                    {isAdmin
                      ? 'ডাটাবেস থেকে পুরাতন গ্রাহক নির্বাচন করুন অথবা নতুন গ্রাহক নিবন্ধন করুন'
                      : 'অর্ডার নিশ্চিত করার জন্য আপনার সঠিক নাম, ফোন নম্বর ও পূর্ণাঙ্গ ঠিকানা প্রদান করুন'}
                  </p>
                </div>
              </div>

              {/* কুইক অ্যাকশন বাটনসমূহ (শুধু ক্যাশিয়ার/এডমিন মোডে) */}
              {isAdmin && (
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={handleSetWalkIn}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md border border-neutral-200/80 bg-white hover:bg-[#F5F5F5] text-[#111111] text-xs font-medium transition-colors cursor-pointer"
                  >
                    ওয়াক-ইন গ্রাহক
                  </button>
                  <button
                    type="button"
                    onClick={handleClearCustomerForm}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md border border-neutral-200/80 bg-[#F5F5F5] hover:bg-neutral-200/70 text-[#0F172A] text-xs font-medium transition-colors flex items-center space-x-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>নতুন ফর্ম</span>
                  </button>
                </div>
              )}
            </div>

            {/* গ্রাহক অনুসন্ধান ইনপুট (Live Database Search - শুধু ক্যাশিয়ার মোডে) */}
            {isAdmin && (
              <div className="relative">
                <label className="block text-xs font-medium text-[#525252] mb-1.5">
                  গ্রাহক খুঁজুন (ফোন নম্বর বা নাম দিয়ে ডাটাবেস সার্চ):
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#737373]" />
                <input
                  type="text"
                  placeholder="গ্রাহকের নাম বা মোবাইল নম্বর টাইপ করুন..."
                  value={customerSearchQuery}
                  onFocus={() => setShowCustomerDropdown(true)}
                  onChange={(e) => {
                    setCustomerSearchQuery(e.target.value);
                    setShowCustomerDropdown(true);
                  }}
                  className="w-full min-h-[44px] sm:min-h-[36px] pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-medium text-[#111111] transition-colors"
                />
              </div>

              {/* লাইভ ড্রপডাউন পপওভার */}
              {showCustomerDropdown && (
                <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-neutral-200/80 rounded-lg max-h-64 overflow-y-auto divide-y divide-neutral-200/80 animate-in fade-in duration-150">
                  <div className="p-2.5 bg-[#F5F5F5] text-[11px] font-medium text-[#525252] flex justify-between items-center px-4">
                    <span>ডাটাবেসে সংরক্ষিত গ্রাহক তালিকা (<span className="font-mono tabular-nums">{filteredCustomers.length}</span>)</span>
                    <button
                      type="button"
                      onClick={() => setShowCustomerDropdown(false)}
                      className="text-[#525252] hover:text-[#111111] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <span>বন্ধ করুন</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {filteredCustomers.length === 0 ? (
                    <div className="p-5 text-center text-xs text-[#737373]">
                      কোনো গ্রাহক পাওয়া যায়নি। নিচে সরাসরি নতুন গ্রাহকের তথ্য পূরণ করুন।
                    </div>
                  ) : (
                    filteredCustomers.map((c) => (
                      <div
                        key={c.CustomerID || c.Phone}
                        onClick={() => handleSelectCustomer(c)}
                        className="p-3.5 hover:bg-[#F5F5F5] cursor-pointer transition-colors flex items-center justify-between"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-md bg-[#0F172A] text-white flex items-center justify-center font-semibold text-xs">
                            {c.CustomerName ? c.CustomerName.charAt(0) : 'U'}
                          </div>
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-semibold text-[#111111]">{c.CustomerName}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F5F5F5] text-[#525252] font-medium border border-neutral-200/80">
                                {c.CustomerType || 'Regular'}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#525252] font-mono tabular-nums">{c.Phone || 'মোবাইল নেই'}</span>
                          </div>
                        </div>

                        <div className="text-right text-[11px]">
                          <span className="text-[#111111] font-semibold font-mono tabular-nums block">{currencySymbol}{Number(c.TotalSpent || 0).toFixed(2)}</span>
                          <span className="text-[#737373] font-medium font-mono tabular-nums">{c.TotalOrders || 0} টি অর্ডার</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* গ্রাহক বাকির তথ্য ও ক্রেডিট লিমিট কার্ড (Customer Due & Credit Limit Pill) */}
          {isStaffCheckout && (customerType === 'Wholesale' || selectedCustomerObj?.CustomerType === 'Wholesale') && posPriceMode !== 'wholesale' && onSwitchPriceMode && (
            <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <p className="text-xs font-semibold text-[#111111]">
                  এই পার্টি পাইকারি তালিকার (Wholesale) — কার্টে এখনো খুচরা দর চলছে
                </p>
                <p className="text-[11px] text-[#525252]">
                  ১-ক্লিকে কার্টের সব পণ্যে নির্ধারিত পাইকারি দর প্রযোজ্য করতে পারেন।
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSwitchPriceMode('wholesale')}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md bg-[#15803D] hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                ১-ক্লিকে পাইকারি দর দিন
              </button>
            </div>
          )}

          {selectedCustomerObj && (Number(selectedCustomerObj.CurrentDue) > 0 || Number(selectedCustomerObj.CreditLimit) > 0) && (
            <div className={`p-3.5 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 animate-in fade-in duration-200 border ${
              Number(selectedCustomerObj.CreditLimit) > 0 && Number(selectedCustomerObj.CurrentDue) > Number(selectedCustomerObj.CreditLimit)
                ? 'bg-red-50 border-red-200/80 text-[#B91C1C]'
                : 'bg-amber-50 border-amber-200/80 text-[#111111]'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 bg-white border ${
                  Number(selectedCustomerObj.CreditLimit) > 0 && Number(selectedCustomerObj.CurrentDue) > Number(selectedCustomerObj.CreditLimit)
                    ? 'border-red-200/80 text-[#B91C1C]'
                    : 'border-amber-200/80 text-[#B45309]'
                }`}>
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-[#525252] block">গ্রাহকের পূর্বের বকেয়া হিসাব:</span>
                  <span className="text-sm font-semibold text-[#B91C1C] font-mono tabular-nums">
                    {currencySymbol}{Number(selectedCustomerObj.CurrentDue || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-3 text-xs">
                {Number(selectedCustomerObj.CreditLimit) > 0 ? (
                  <div className="text-right">
                    <span className="text-[10px] text-[#737373] block font-medium uppercase">নির্ধারিত ক্রেডিট লিমিট</span>
                    <span className="font-semibold text-[#111111] font-mono tabular-nums">
                      {currencySymbol}{Number(selectedCustomerObj.CreditLimit).toLocaleString()}
                    </span>
                    <span className={`block text-[10px] font-medium font-mono tabular-nums ${
                      Number(selectedCustomerObj.CurrentDue) >= Number(selectedCustomerObj.CreditLimit)
                        ? 'text-[#B91C1C]'
                        : 'text-[#15803D]'
                    }`}>
                      {Number(selectedCustomerObj.CurrentDue) >= Number(selectedCustomerObj.CreditLimit)
                        ? `সীমা অতিক্রান্ত (-${currencySymbol}${(Number(selectedCustomerObj.CurrentDue) - Number(selectedCustomerObj.CreditLimit)).toLocaleString()})`
                        : `অবশিষ্ট: ${currencySymbol}${(Number(selectedCustomerObj.CreditLimit) - Number(selectedCustomerObj.CurrentDue)).toLocaleString()}`}
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] text-[#737373] italic">ক্রেডিট লিমিট সেট করা নেই</span>
                )}
              </div>
            </div>
          )}

          {/* গ্রাহক তথ্য ফরম ফিল্ডস */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* গ্রাহকের নাম */}
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-[#525252]" />
                  <span>গ্রাহকের নাম *</span>
                </label>
                <input
                  type="text"
                  required
                  aria-invalid={Boolean(fieldErrors.customerName)}
                  aria-describedby={fieldErrors.customerName ? 'checkout-name-err' : undefined}
                  placeholder="গ্রাহকের পুরো নাম লিখুন"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    if (fieldErrors.customerName) setFieldErrors((p) => ({ ...p, customerName: '' }));
                  }}
                  className={`w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-[#FAFAFA] border rounded-md focus:bg-white focus:outline-none focus:ring-1 font-medium text-[#111111] transition-colors ${
                    fieldErrors.customerName ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]' : 'border-neutral-200/80 focus:border-[#0F172A] focus:ring-[#0F172A]'
                  }`}
                />
                <FieldError id="checkout-name-err" message={fieldErrors.customerName} />
              </div>

              {/* মোবাইল নম্বর */}
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#525252]" />
                  <span>মোবাইল নম্বর *</span>
                </label>
                <input
                  type="tel"
                  aria-invalid={Boolean(fieldErrors.customerPhone)}
                  aria-describedby={fieldErrors.customerPhone ? 'checkout-phone-err' : undefined}
                  placeholder="যেমন: 01711-XXXXXX"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (fieldErrors.customerPhone) setFieldErrors((p) => ({ ...p, customerPhone: '' }));
                  }}
                  className={`w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-[#FAFAFA] border rounded-md focus:bg-white focus:outline-none focus:ring-1 font-mono tabular-nums font-medium text-[#111111] transition-colors ${
                    fieldErrors.customerPhone ? 'border-[#B91C1C] focus:border-[#B91C1C] focus:ring-[#B91C1C]' : 'border-neutral-200/80 focus:border-[#0F172A] focus:ring-[#0F172A]'
                  }`}
                />
                <FieldError id="checkout-phone-err" message={fieldErrors.customerPhone} />
              </div>

              {/* ইমেইল ঠিকানা */}
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#525252]" />
                  <span>ইমেইল ঠিকানা (ঐচ্ছিক)</span>
                </label>
                <input
                  type="email"
                  placeholder="customer@example.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-medium text-[#111111] transition-colors"
                />
              </div>

              {/* কাস্টমার ধরন (Type) - শুধু এডমিন / ক্যাশিয়ার */}
              {isAdmin && (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5 flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-[#525252]" />
                    <span>গ্রাহকের ক্যাটাগরি</span>
                  </label>
                  <select
                    value={customerType}
                    onChange={(e) => setCustomerType(e.target.value)}
                    className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-medium text-[#111111] transition-colors"
                  >
                    <option value="Regular">নিয়মিত খুচরা গ্রাহক (Regular)</option>
                    <option value="Wholesale">পাইকারি গ্রাহক (Wholesale)</option>
                    <option value="VIP">ভিআইপি গ্রাহক (VIP Member)</option>
                    <option value="Corporate">কর্পোরেট ক্লায়েন্ট (Corporate)</option>
                  </select>
                </div>
              )}

              {/* পূর্ণাঙ্গ ঠিকানা */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525252] mb-1.5 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#525252]" />
                  <span>গ্রাহকের ঠিকানা (ডেলিভারি বা যোগাযোগের জন্য)</span>
                </label>
                <input
                  type="text"
                  placeholder="বাড়ি, রোড, এলাকা, থানা, জেলা"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-medium text-[#111111] transition-colors"
                />
              </div>

              {/* অর্ডার স্পেশাল নোট */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525252] mb-1.5 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-[#525252]" />
                  <span>অর্ডার নোট বা বিশেষ মন্তব্য</span>
                </label>
                <input
                  type="text"
                  placeholder="যেমন: দ্রুত ডেলিভারি দিতে হবে / বিশেষ নির্দেশনা..."
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-medium text-[#111111] transition-colors"
                />
              </div>

            </div>

          </div>

          {/* ২.২ পেমেন্ট মেথড ও ক্যাশ ক্যালকুলেটর সেকশন */}
          <div className="bg-white border border-neutral-200/80 rounded-lg p-5 sm:p-6 space-y-5">
            
            <div className="flex items-center justify-between pb-3.5 border-b border-neutral-200/80">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[#111111]">
                    পেমেন্ট মেথড নির্বাচন (Payment Method)
                  </h2>
                  <p className="text-xs text-[#525252]">
                    গ্রাহক যেভাবে মূল্য পরিশোধ করছেন সেটি নির্বাচন করুন
                  </p>
                </div>
              </div>
            </div>

            {/* পেমেন্ট কার্ড গ্রিড */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { id: 'Cash', label: 'নগদ টাকা (Cash)', icon: Banknote },
                { id: 'bKash', label: 'বিকাশ (bKash)', icon: Smartphone },
                { id: 'Nagad', label: 'নগদ (Nagad)', icon: Smartphone },
                { id: 'Rocket', label: 'রকেট (Rocket)', icon: Smartphone },
                { id: 'Card', label: 'কার্ড / POS (Card)', icon: CreditCard },
                { id: 'Due', label: 'বাকী / ক্রেডিট (Due)', icon: AlertTriangle },
                { id: 'Split', label: 'স্প্লিট পেমেন্ট (Split)', icon: Layers },
              ].map((pm) => {
                const Icon = pm.icon;
                const isSelected = paymentMethod === pm.id;

                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    className={`min-h-[44px] p-3.5 rounded-md border text-left transition-colors flex flex-col justify-between space-y-2 cursor-pointer ${
                      isSelected
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-neutral-200/80 bg-[#FAFAFA] hover:bg-[#F5F5F5] text-[#111111]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className={`p-2 rounded-md border ${isSelected ? 'bg-white/10 text-white border-white/20' : 'bg-white text-[#525252] border-neutral-200/80'}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      {isSelected && (
                        <CheckCircle className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <span className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-[#111111]'}`}>
                      {pm.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* নগদ প্রদান ক্যালকুলেটর (Modern Change Calculator - শুধু ক্যাশিয়ার / এডমিন মোডে) */}
            {isAdmin && paymentMethod === 'Cash' && (
              <div className="p-4 sm:p-5 rounded-lg bg-[#FAFAFA] border border-neutral-200/80 space-y-4 animate-in fade-in duration-150">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-semibold text-[#111111]">নগদ প্রদান ক্যালকুলেটর</h4>
                    <p className="text-[11px] text-[#525252]">গ্রাহকের কাছ থেকে নেওয়া টাকার পরিমাণ লিখুন</p>
                  </div>
                  
                  {/* কুইক শর্টকাট বাটনসমূহ */}
                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
                    {[grandTotal, Math.ceil(grandTotal / 500) * 500, Math.ceil(grandTotal / 1000) * 1000].map((amt, idx) => {
                      if (!amt || isNaN(amt)) return null;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setReceivedCash(amt.toString())}
                          className="min-h-[44px] sm:min-h-[36px] px-2.5 py-1 rounded-md bg-white border border-neutral-200/80 hover:border-[#0F172A] text-[11px] font-medium font-mono tabular-nums text-[#111111] transition-colors cursor-pointer"
                        >
                          {currencySymbol}{amt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                  <div>
                    <label className="block text-[11px] font-medium text-[#525252] mb-1">
                      গ্রহণকৃত নগদ টাকা ({currencySymbol}):
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0.00"
                      value={receivedCash}
                      onChange={(e) => setReceivedCash(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-base sm:text-lg font-semibold font-mono tabular-nums bg-white border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] text-[#111111]"
                    />
                  </div>

                  {/* ফেরত দেওয়ার ডিজিটাল ডিসপ্লে */}
                  <div className="p-3.5 rounded-lg bg-white border border-neutral-200/80 flex flex-col justify-center">
                    <span className="text-[11px] font-medium text-[#525252]">গ্রাহককে ফেরত দিতে হবে (Change):</span>
                    <span className={`text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight ${cashGiven >= grandTotal ? 'text-[#15803D]' : 'text-[#737373]'}`}>
                      {currencySymbol}{changeDue.toFixed(2)}
                    </span>
                    {shortAmount > 0 && cashGiven > 0 && (
                      <span className="text-[11px] text-[#B91C1C] font-medium font-mono tabular-nums mt-0.5">
                        (আরও {currencySymbol}{shortAmount.toFixed(2)} টাকা বাকী রয়েছে)
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* গ্রাহক / অতিথি মোডে ক্যাশ অন ডেলিভারি বার্তা */}
            {!isAdmin && paymentMethod === 'Cash' && (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200/80 text-[#15803D] text-xs flex items-center space-x-3 animate-in fade-in duration-150">
                <div className="w-8 h-8 rounded-md bg-white border border-emerald-200/80 text-[#15803D] flex items-center justify-center shrink-0">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <div>
                  <strong className="block text-[#111111] font-semibold">ক্যাশ অন ডেলিভারি (Cash on Delivery):</strong>
                  <span className="text-[#15803D]">পণ্য হাতে পেয়ে দেখে ডেলিভারিম্যানকে নগদ মূল্য পরিশোধ করবেন। কোনো অগ্রিম পেমেন্টের প্রয়োজন নেই।</span>
                </div>
              </div>
            )}

            {/* মোবাইল ব্যাংকিং বা কার্ড ট্রানজেকশন আইডি */}
            {(paymentMethod === 'bKash' || paymentMethod === 'Nagad' || paymentMethod === 'Rocket' || paymentMethod === 'Card') && (
              <div className="p-4 rounded-lg bg-[#FAFAFA] border border-neutral-200/80 space-y-2 animate-in fade-in duration-150">
                <label className="block text-xs font-medium text-[#525252]">
                  ট্রানজেকশন আইডি / পেমেন্ট রেফারেন্স (TrxID / Ref No - ঐচ্ছিক):
                </label>
                <input
                  type="text"
                  placeholder="যেমন: TRXB9828731 বা স্লিপ #120"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-xs sm:text-sm bg-white border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono text-[#111111]"
                />
              </div>
            )}

            {/* স্প্লিট পেমেন্ট (Split Payment Mode) ইন্টারফেস */}
            {paymentMethod === 'Split' && (
              <div className="p-4 sm:p-5 rounded-lg bg-[#FAFAFA] border border-neutral-200/80 space-y-4 animate-in fade-in duration-150">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200/80">
                  <div>
                    <h4 className="text-sm font-semibold tracking-tight text-[#111111] flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-[#0F172A]" />
                      <span>বহুবিধ মাধ্যমে পেমেন্ট ভাগ করুন (Split Payment)</span>
                    </h4>
                    <p className="text-[11px] text-[#525252]">
                      মোট বিল: <strong className="text-[#111111] font-semibold font-mono tabular-nums">{currencySymbol}{grandTotal}</strong>
                    </p>
                  </div>

                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        const paidOthers = (Number(splitPayments.bkash) || 0) + (Number(splitPayments.nagad) || 0) + (Number(splitPayments.card) || 0) + (Number(splitPayments.due) || 0);
                        const rem = Math.max(0, parseFloat((grandTotal - paidOthers).toFixed(2)));
                        setSplitPayments(prev => ({ ...prev, cash: rem > 0 ? rem.toString() : '' }));
                      }}
                      className="min-h-[44px] sm:min-h-[36px] px-2.5 py-1 bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 rounded-md text-[10px] font-medium text-[#111111] transition-colors cursor-pointer"
                    >
                      অবশিষ্ট নগদে দিন
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const rem = Math.max(0, parseFloat((grandTotal - splitTotalPaid).toFixed(2)));
                        setSplitPayments(prev => ({ ...prev, due: rem > 0 ? rem.toString() : '' }));
                      }}
                      className="min-h-[44px] sm:min-h-[36px] px-2.5 py-1 bg-red-50 hover:bg-red-100 border border-red-200/80 rounded-md text-[10px] font-medium text-[#B91C1C] transition-colors cursor-pointer"
                    >
                      অবশিষ্ট বাকীতে লিখুন
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* ১. নগদ (Cash) */}
                  <div className="bg-white p-3 rounded-lg border border-neutral-200/80">
                    <label className="block text-xs font-medium text-[#111111] mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Banknote className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>নগদ পরিশোধ (Cash):</span>
                      </span>
                      <span className="text-[10px] text-[#737373] font-mono">{currencySymbol}</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0.00"
                      value={splitPayments.cash}
                      onChange={(e) => setSplitPayments(prev => ({ ...prev, cash: e.target.value }))}
                      className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 text-sm font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono tabular-nums"
                    />
                  </div>

                  {/* ২. বিকাশ (bKash) */}
                  <div className="bg-white p-3 rounded-lg border border-neutral-200/80">
                    <label className="block text-xs font-medium text-[#111111] mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5 text-[#0F172A]" />
                        <span>বিকাশ (bKash):</span>
                      </span>
                      <span className="text-[10px] text-[#737373] font-mono">{currencySymbol}</span>
                    </label>
                    <div className="space-y-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0.00"
                        value={splitPayments.bkash}
                        onChange={(e) => setSplitPayments(prev => ({ ...prev, bkash: e.target.value }))}
                        className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 text-sm font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono tabular-nums"
                      />
                      {Number(splitPayments.bkash) > 0 && (
                        <input
                          type="text"
                          placeholder="bKash TrxID (যেমন: TRXB9828731)"
                          value={splitTrxRefs.bkash}
                          onChange={(e) => setSplitTrxRefs(prev => ({ ...prev, bkash: e.target.value }))}
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1 text-[11px] bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono focus:bg-white focus:outline-none focus:border-[#0F172A]"
                        />
                      )}
                    </div>
                  </div>

                  {/* ৩. নগদ (Nagad) */}
                  <div className="bg-white p-3 rounded-lg border border-neutral-200/80">
                    <label className="block text-xs font-medium text-[#111111] mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Smartphone className="w-3.5 h-3.5 text-[#B45309]" />
                        <span>নগদ (Nagad MFS):</span>
                      </span>
                      <span className="text-[10px] text-[#737373] font-mono">{currencySymbol}</span>
                    </label>
                    <div className="space-y-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0.00"
                        value={splitPayments.nagad}
                        onChange={(e) => setSplitPayments(prev => ({ ...prev, nagad: e.target.value }))}
                        className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 text-sm font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono tabular-nums"
                      />
                      {Number(splitPayments.nagad) > 0 && (
                        <input
                          type="text"
                          placeholder="Nagad TrxID (ঐচ্ছিক)"
                          value={splitTrxRefs.nagad}
                          onChange={(e) => setSplitTrxRefs(prev => ({ ...prev, nagad: e.target.value }))}
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1 text-[11px] bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono focus:bg-white focus:outline-none focus:border-[#0F172A]"
                        />
                      )}
                    </div>
                  </div>

                  {/* ৪. কার্ড / POS (Card) */}
                  <div className="bg-white p-3 rounded-lg border border-neutral-200/80">
                    <label className="block text-xs font-medium text-[#111111] mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5 text-[#0F172A]" />
                        <span>কার্ড / POS (Card):</span>
                      </span>
                      <span className="text-[10px] text-[#737373] font-mono">{currencySymbol}</span>
                    </label>
                    <div className="space-y-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0.00"
                        value={splitPayments.card}
                        onChange={(e) => setSplitPayments(prev => ({ ...prev, card: e.target.value }))}
                        className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-2 text-sm font-semibold bg-[#FAFAFA] border border-neutral-200/80 rounded-md focus:bg-white focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-mono tabular-nums"
                      />
                      {Number(splitPayments.card) > 0 && (
                        <input
                          type="text"
                          placeholder="কার্ড স্লিপ / Auth Ref (ঐচ্ছিক)"
                          value={splitTrxRefs.card}
                          onChange={(e) => setSplitTrxRefs(prev => ({ ...prev, card: e.target.value }))}
                          className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1 text-[11px] bg-[#FAFAFA] border border-neutral-200/80 rounded-md font-mono focus:bg-white focus:outline-none focus:border-[#0F172A]"
                        />
                      )}
                    </div>
                  </div>

                  {/* ৫. বাকী / ক্রেডিট (Due) */}
                  <div className="sm:col-span-2 bg-red-50 p-3.5 rounded-lg border border-red-200/80">
                    <label className="block text-xs font-medium text-[#B91C1C] mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#B91C1C]" />
                        <span>বাকী / বকেয়া রাখা হবে (Due / Credit):</span>
                      </span>
                      <span className="text-[10px] text-[#B91C1C] font-mono font-semibold">{currencySymbol}</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0.00"
                      value={splitPayments.due}
                      onChange={(e) => setSplitPayments(prev => ({ ...prev, due: e.target.value }))}
                      className="w-full min-h-[44px] sm:min-h-[36px] px-3.5 py-2 text-base font-semibold bg-white border border-red-200/80 rounded-md focus:outline-none focus:border-[#B91C1C] focus:ring-1 focus:ring-[#B91C1C] font-mono tabular-nums text-[#B91C1C]"
                    />
                    {Number(splitPayments.due) > 0 && (
                      <p className="text-[10px] text-[#B91C1C] font-medium mt-1">
                        * এই পরিমাণ টাকা কাস্টমারের বাকির খাতা ও লেজারে স্বয়ংক্রিয়ভাবে বকেয়া হিসেবে যোগ হবে।
                      </p>
                    )}
                  </div>
                </div>

                {/* স্প্লিট ব্যালেন্স স্ট্যাটাস বার */}
                <div className={`p-3 rounded-md border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium ${
                  Math.abs(splitSum - grandTotal) < 0.05
                    ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                    : 'bg-amber-50 text-[#B45309] border-amber-200/80'
                }`}>
                  <div className="flex items-center space-x-3 flex-wrap">
                    <span>পরিশোধ: <strong className="text-[#15803D] font-mono tabular-nums font-semibold">{currencySymbol}{splitTotalPaid}</strong></span>
                    <span>•</span>
                    <span>বাকী: <strong className="text-[#B91C1C] font-mono tabular-nums font-semibold">{currencySymbol}{splitDue}</strong></span>
                    <span>•</span>
                    <span>মোট: <strong className="font-mono tabular-nums">{currencySymbol}{splitSum}</strong></span>
                  </div>

                  <div>
                    {Math.abs(splitSum - grandTotal) < 0.05 ? (
                      <span className="flex items-center gap-1 text-[#15803D] font-medium">
                        <CheckCircle className="w-4 h-4 text-[#15803D]" />
                        <span>মোট বিলের সাথে শতভাগ মিলেছে</span>
                      </span>
                    ) : splitSum < grandTotal ? (
                      <span className="text-[#B91C1C] font-medium font-mono tabular-nums">
                        আরও {currencySymbol}{(grandTotal - splitSum).toFixed(2)} টাকা মেলানো বাকি
                      </span>
                    ) : (
                      <span className="text-[#B45309] font-medium font-mono tabular-nums">
                        বিল থেকে {currencySymbol}{(splitSum - grandTotal).toFixed(2)} টাকা অতিরিক্ত ইনপুট হয়েছে
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* বাকী বিক্রয় অ্যালার্ট */}
            {paymentMethod === 'Due' && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200/80 flex items-start space-x-3 text-[#B91C1C] text-xs animate-in fade-in duration-150">
                <AlertTriangle className="w-5 h-5 text-[#B91C1C] flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold">বাকী / ক্রেডিট বিক্রয় সতর্কতা</h4>
                  <p className="text-[#B91C1C] mt-0.5 font-medium">
                    এই বিক্রয়টি বকেয়া হিসেবে লিপিবদ্ধ হবে। অনুগ্রহ করে নিশ্চিত করুন যে গ্রাহকের নাম ও মোবাইল নম্বর সঠিকভাবে পূরণ করা হয়েছে।
                  </p>
                </div>
              </div>
            )}

            {/* GAP 6: ক্রেডিট লিমিট অতিক্রান্ত লাইভ সতর্কবার্তা */}
            {(() => {
              const currentDueAmt = paymentMethod === 'Due' ? grandTotal : (paymentMethod === 'Split' ? (Number(splitPayments.due) || 0) : 0);
              const isOverLimit = customerCreditLimit > 0 && currentDueAmt > 0 && (customerCurrentDue + currentDueAmt > customerCreditLimit);
              const exceededBy = (customerCurrentDue + currentDueAmt) - customerCreditLimit;
              if (!isOverLimit) return null;
              return (
                <div className="p-4 rounded-lg bg-red-50 border border-red-300 flex items-start space-x-3 text-[#B91C1C] text-xs animate-in fade-in duration-150">
                  <AlertCircle className="w-5 h-5 text-[#B91C1C] flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-sm text-[#B91C1C]">ক্রেডিট লিমিট অতিক্রান্ত! (Credit Limit Exceeded)</h4>
                    <p className="text-[#B91C1C] mt-0.5 font-medium">
                      গ্রাহকের ক্রেডিট লিমিট: <strong className="font-mono tabular-nums">{currencySymbol}{customerCreditLimit.toLocaleString()}</strong> | পূর্বের বকেয়া: <strong className="font-mono tabular-nums">{currencySymbol}{customerCurrentDue.toLocaleString()}</strong> | নতুন বাকি: <strong className="font-mono tabular-nums">{currencySymbol}{currentDueAmt.toLocaleString()}</strong>
                    </p>
                    <p className="text-[#B91C1C] font-semibold mt-1">
                      মোট বকেয়া হবে <span className="font-mono tabular-nums">{currencySymbol}{(customerCurrentDue + currentDueAmt).toLocaleString()}</span> (নির্ধারিত সীমার চেয়ে <span className="font-mono tabular-nums">{currencySymbol}{exceededBy.toLocaleString()}</span> টাকা অতিরিক্ত)।
                    </p>
                  </div>
                </div>
              );
            })()}

          </div>

        </div>

        {/* ডান কলাম: চূড়ান্ত অর্ডার সারসংক্ষেপ ও চেকআউট অ্যাকশন (৪ কলাম) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 sticky top-24">
          
          <div className="bg-white border border-neutral-200/80 rounded-lg p-5 sm:p-6 space-y-5">
            
            <div className="flex items-center justify-between pb-3.5 border-b border-neutral-200/80">
              <div className="flex items-center space-x-2.5">
                <StoreLogo
                  url={settings?.LogoUrl || settings?.logoUrl}
                  alt={settings?.StoreName || 'স্টোর'}
                  className="w-9 h-9 object-contain rounded-md border border-neutral-200/80 p-0.5 bg-white"
                  fallbackIcon={Receipt}
                  fallbackClassName="w-9 h-9 rounded-md bg-[#F5F5F5] border border-neutral-200/80 text-[#0F172A] flex items-center justify-center"
                  iconClassName="w-5 h-5"
                />
                <div>
                  <h3 className="text-sm sm:text-base font-semibold tracking-tight text-[#111111] leading-tight">
                    {settings?.StoreName || 'চূড়ান্ত সারসংক্ষেপ'}
                  </h3>
                  <p className="text-[10px] text-[#737373] font-medium">অর্ডার ভেরিফিকেশন ও সামারি</p>
                </div>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-[#F5F5F5] text-[#111111] border border-neutral-200/80 font-mono tabular-nums">
                {totalUnits} আইটেম
              </span>
            </div>

            {/* কার্ট আইটেমস প্রিভিউ */}
            <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1 divide-y divide-neutral-200/80">
              {cartItems.map((item) => {
                const itemKey = item.cartItemId || (item.variantId ? `${item.productId}__${item.variantId}` : item.productId);
                return (
                  <div key={itemKey} className="pt-2 first:pt-0 flex items-center justify-between text-xs">
                    <div className="min-w-0 flex-1 pr-2">
                      <p className="font-semibold text-[#111111] truncate">
                        {item.productName}
                        {item.variantName && (
                          <span className="ml-1.5 text-[10px] font-medium text-[#525252] bg-[#F5F5F5] px-1.5 py-0.5 rounded-md border border-neutral-200/80">
                            {item.variantName}
                          </span>
                        )}
                        {item.isBundle && (
                          <span className="ml-1 text-[9px] font-medium text-[#525252] bg-[#F5F5F5] px-1 py-0.5 rounded-md border border-neutral-200/80">
                            কম্বো
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-[#525252] font-mono tabular-nums flex items-center gap-1.5 flex-wrap">
                        <span>{formatFabricQuantity(item.quantity, item.unit)} × {currencySymbol}{Number(item.sellingPrice).toFixed(2)}</span>
                        {item.isBargained && (
                          <span className="text-[9px] font-sans font-medium text-[#15803D] bg-emerald-50 border border-emerald-200/80 px-1 py-0.5 rounded-md">
                            দরদামকৃত
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="font-semibold text-[#111111] font-mono tabular-nums">
                      {currencySymbol}{((Number(item.sellingPrice) || 0) * (Number(item.quantity) || 0)).toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* লয়ালটি পয়েন্ট রিওয়ার্ড কার্ড */}
            {loyaltyEnabled && (
              <div className="p-3.5 bg-[#F5F5F5] border border-neutral-200/80 rounded-lg space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-md bg-[#0F172A] text-white flex items-center justify-center font-medium text-xs shrink-0">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#111111]">লয়ালটি পয়েন্ট রিওয়ার্ড</div>
                      <div className="text-[10px] text-[#525252]">
                        উপলব্ধ ব্যালেন্স: <strong className="text-[#111111] font-semibold font-mono tabular-nums">{availableLoyaltyPoints}</strong> পয়েন্ট
                      </div>
                    </div>
                  </div>

                  {availableLoyaltyPoints >= minRedeemPoints ? (
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs font-medium text-[#0F172A]">
                      <input
                        type="checkbox"
                        checked={isRedeemingLoyalty}
                        onChange={(e) => {
                          setIsRedeemingLoyalty(e.target.checked);
                          if (e.target.checked && !loyaltyPointsToRedeem) {
                            setLoyaltyPointsToRedeem(Math.min(availableLoyaltyPoints, maxRedeemablePoints).toString());
                          }
                        }}
                        className="rounded accent-[#0F172A] w-4 h-4 cursor-pointer"
                      />
                      <span>ভাঙিয়ে ছাড় নিন</span>
                    </label>
                  ) : (
                    <span className="text-[10px] text-[#737373] font-medium font-mono tabular-nums">
                      (ন্যূনতম {minRedeemPoints} পয়েন্ট আবশ্যক)
                    </span>
                  )}
                </div>

                {/* পয়েন্ট ইনপুট ফিল্ড (যখন রিডিম সক্রিয় করা হয়) */}
                {isRedeemingLoyalty && availableLoyaltyPoints >= minRedeemPoints && (
                  <div className="pt-2 border-t border-neutral-200/80 flex items-center gap-2">
                    <div className="relative flex-1">
                      <input
                        type="number"
                        min="1"
                        max={maxRedeemablePoints}
                        value={loyaltyPointsToRedeem}
                        onChange={(e) => setLoyaltyPointsToRedeem(e.target.value)}
                        placeholder={`সর্বোচ্চ ${maxRedeemablePoints}`}
                        className="w-full min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs bg-white border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A] font-semibold font-mono tabular-nums text-[#111111]"
                      />
                    </div>
                    <span className="text-xs font-semibold font-mono tabular-nums text-[#15803D] shrink-0">
                      = -{currencySymbol}{(Number(loyaltyPointsToRedeem || 0) * loyaltyRedeemRate).toFixed(2)} ছাড়
                    </span>
                  </div>
                )}

                {/* এই কেনাকাটায় অর্জিত পয়েন্ট ব্যাজ */}
                {newlyEarnedPoints > 0 && (
                  <div className="text-[11px] font-medium text-[#15803D] bg-white border border-emerald-200/80 px-2.5 py-1.5 rounded-md flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-[#15803D]" />
                      <span>এই কেনাকাটায় অর্জন হবে:</span>
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#15803D]">+{newlyEarnedPoints} পয়েন্ট</span>
                  </div>
                )}
              </div>
            )}

            {/* স্টোর ক্রেডিট ভাউচার নোট বক্স (Phase 7) */}
            <div className="p-3 bg-[#F5F5F5] border border-neutral-200/80 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-[#111111]">
                  <Ticket className="w-4 h-4 text-[#B45309]" />
                  <span>স্টোর ক্রেডিট ভাউচার</span>
                </div>
                {appliedStoreCredit && (
                  <span className="text-[10px] bg-emerald-50 text-[#15803D] border border-emerald-200/80 font-medium px-2 py-0.5 rounded-md">
                    প্রযুক্ত
                  </span>
                )}
              </div>

              {appliedStoreCredit ? (
                <div className="flex items-center justify-between bg-white p-2.5 rounded-md border border-emerald-200/80">
                  <div>
                    <span className="font-mono tabular-nums font-semibold text-xs text-[#111111] block">{appliedStoreCredit.code}</span>
                    <span className="text-[10px] text-[#15803D] font-medium font-mono tabular-nums">
                      ভাউচার ব্যালেন্স: {currencySymbol}{appliedStoreCredit.amount.toFixed(2)} (ছাড়: -{currencySymbol}{storeCreditDiscount.toFixed(2)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveStoreCredit}
                    className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] p-1.5 text-[#737373] hover:text-[#B91C1C] transition-colors flex items-center justify-center cursor-pointer"
                    title="ভাউচার বাতিল"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyStoreCredit} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="SCN-XXXXXX কোড দিন"
                    value={storeCreditCodeInput}
                    onChange={(e) => setStoreCreditCodeInput(e.target.value)}
                    className="flex-1 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 text-xs border border-neutral-200/80 rounded-md bg-white font-mono uppercase focus:outline-none focus:border-[#0F172A] focus:ring-1 focus:ring-[#0F172A]"
                  />
                  <button
                    type="submit"
                    disabled={!storeCreditCodeInput.trim()}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-md text-xs font-medium disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    প্রয়োগ
                  </button>
                </form>
              )}

              {storeCreditError && (
                <div className="flex items-center space-x-1 text-[10px] text-[#B91C1C] font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{storeCreditError}</span>
                </div>
              )}
            </div>

            {/* খরচ ও মোট টাকার তালিকা */}
            <div className="space-y-2.5 pt-3 border-t border-neutral-200/80 text-xs sm:text-sm">
              <div className="flex justify-between text-[#525252]">
                <span>উপ-মোট (Subtotal):</span>
                <span className="font-semibold text-[#111111] font-mono tabular-nums">{currencySymbol}{subTotal.toFixed(2)}</span>
              </div>

              {couponDiscount > 0 && (
                <div className="flex justify-between text-[#B91C1C] font-medium">
                  <span>কুপন ডিসকাউন্ট ছাড়:</span>
                  <span className="font-mono tabular-nums">-{currencySymbol}{couponDiscount.toFixed(2)}</span>
                </div>
              )}

              {loyaltyDiscount > 0 && (
                <div className="flex justify-between text-[#15803D] font-medium">
                  <span>লয়ালটি পয়েন্ট ছাড় (<span className="font-mono tabular-nums">{pointsActuallyRedeemed}</span> pt):</span>
                  <span className="font-mono tabular-nums">-{currencySymbol}{loyaltyDiscount.toFixed(2)}</span>
                </div>
              )}

              {storeCreditDiscount > 0 && (
                <div className="flex justify-between text-[#15803D] font-medium">
                  <span>স্টোর ক্রেডিট ভাউচার ছাড়:</span>
                  <span className="font-mono tabular-nums">-{currencySymbol}{storeCreditDiscount.toFixed(2)}</span>
                </div>
              )}

              <div className="flex justify-between text-[#525252]">
                <span>ভ্যাট ও কর (<span className="font-mono tabular-nums">{taxRatePercent}%</span>):</span>
                <span className="font-medium text-[#111111] font-mono tabular-nums">{currencySymbol}{taxAmount.toFixed(2)}</span>
              </div>

              {/* মোট প্রদেয় */}
              <div className="pt-3 border-t border-neutral-200/80 flex justify-between items-baseline">
                <div>
                  <span className="text-sm sm:text-base font-semibold text-[#111111] block">
                    মোট প্রদেয়:
                  </span>
                  <span className="text-[10px] text-[#737373] font-medium uppercase">
                    মাধ্যম: <strong className="text-[#0F172A]">{paymentMethod}</strong>
                  </span>
                </div>
                <span className="text-xl sm:text-2xl font-semibold text-[#15803D] font-mono tabular-nums tracking-tight">
                  {currencySymbol}{grandTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* চেকআউট অ্যাকশন বাটনসমূহ */}
            <div className="space-y-2.5 pt-2">
              
              {isCustomer ? (
                /* গ্রাহক মোডে বাটনসমূহ */
                <>
                  <button
                    type="button"
                    onClick={() => handleFinalSubmit(false)}
                    disabled={isProcessing || cartItems.length === 0}
                    className="w-full min-h-[44px] py-3 px-4 bg-[#0F172A] hover:bg-slate-800 text-white font-semibold rounded-md transition-colors flex items-center justify-center space-x-2 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <CheckCircle className="w-5 h-5" />
                    <span>
                      {isProcessing
                        ? 'অর্ডার প্রসেসিং হচ্ছে...'
                        : <>অর্ডার নিশ্চিত করুন (<span className="font-mono tabular-nums">{currencySymbol}{grandTotal.toFixed(2)}</span>)</>}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFinalSubmit(true)}
                    disabled={isProcessing || cartItems.length === 0}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 text-[#111111] font-medium rounded-md transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>অর্ডার ও মেমো প্রিন্ট করুন</span>
                  </button>
                </>
              ) : (
                /* ক্যাশিয়ার / এডমিন মোডে বাটনসমূহ */
                <>
                  {/* বাটন ১: বিক্রয় ও ইনভয়েস প্রিন্ট করুন */}
                  <button
                    type="button"
                    onClick={() => handleFinalSubmit(true)}
                    disabled={isProcessing || cartItems.length === 0}
                    className="w-full min-h-[44px] py-3 px-4 bg-[#0F172A] hover:bg-slate-800 text-white font-semibold rounded-md transition-colors flex items-center justify-center space-x-2 text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Printer className="w-5 h-5" />
                    <span>{isProcessing ? 'প্রসেসিং হচ্ছে...' : 'বিক্রয় ও ইনভয়েস প্রিন্ট করুন'}</span>
                  </button>

                  {/* বাটন ২: শুধুমাত্র বিক্রয় সম্পন্ন করুন */}
                  <button
                    type="button"
                    onClick={() => handleFinalSubmit(false)}
                    disabled={isProcessing || cartItems.length === 0}
                    className="w-full min-h-[44px] py-2.5 px-4 bg-white hover:bg-[#F5F5F5] border border-neutral-200/80 text-[#111111] font-medium rounded-md transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4 text-[#15803D]" />
                    <span>শুধুমাত্র বিক্রয় (<span className="font-mono tabular-nums">{currencySymbol}{grandTotal.toFixed(2)}</span>)</span>
                  </button>
                </>
              )}

              {/* কার্টে ফিরে যান */}
              <button
                type="button"
                onClick={onNavigateToCart}
                className="w-full min-h-[44px] sm:min-h-[36px] py-2 px-3 text-[#525252] hover:text-[#111111] hover:bg-[#F5F5F5] rounded-md text-xs font-medium transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>কার্ট পেজে ফিরে যান</span>
              </button>

            </div>

            {/* অডিট ইনফো */}
            <div className="pt-3 border-t border-neutral-200/80 text-[11px] text-[#525252] text-center font-medium">
              {isCustomer ? (
                <span>অর্ডারকারী: <strong className="text-[#111111]">{activeUser?.FullName || customerName || 'সম্মানিত অতিথি গ্রাহক'}</strong> • <span className="font-mono tabular-nums">{new Date().toLocaleDateString('bn-BD')}</span></span>
              ) : (
                <span>অপারেটর: <strong className="text-[#111111]">{activeUser?.FullName || 'প্রধান ক্যাশিয়ার'}</strong> • <span className="font-mono tabular-nums">{new Date().toLocaleDateString('bn-BD')}</span></span>
              )}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
