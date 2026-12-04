import React, { useState, useMemo, useEffect } from 'react';
import { notifyToast, askConfirm, getFriendlyErrorMessage } from '../utils/uxFeedback';
import {
  X,
  RotateCcw,
  Search,
  Receipt,
  Ticket,
  CheckCircle,
  AlertTriangle,
  Printer,
  Phone,
  Banknote,
  Coins,
  Check
} from 'lucide-react';
import { extractAndNormalizeItems } from '../services/storage';

export default function SalesReturnModal({
  isOpen,
  onClose,
  embedded = false,
  salesHistory = [],
  customers = [],
  products = [],
  salesReturns = [],
  currencySymbol = '৳',
  activeUser = null,
  storeSettings = {},
  initialInvoice = null,
  onSaveSalesReturn,
  onRedeemStoreCredit
}) {
  const [activeTab, setActiveTab] = useState('new'); // 'new' | 'history'

  // ইনভয়েস সার্চ স্টেট
  const [invoiceQuery, setInvoiceQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // রিটার্ন আইটেমসমূহ স্টেট: { [uniqueKey]: { quantity: number, condition: 'Resellable' | 'Damaged', reason: string, returnPrice: number } }
  const [returnItemsState, setReturnItemsState] = useState({});

  // রিফান্ড মেথড ও ভাউচার অপশন
  const [refundMethod, setRefundMethod] = useState('StoreCredit'); // 'Cash' | 'StoreCredit' | 'DeductDue' | 'Exchange'
  const [validityDays, setValidityDays] = useState(60);
  const [generalReason, setGeneralReason] = useState('Customer Return');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // প্রিন্ট প্রিভিউ স্টেট
  const [printableRecord, setPrintableRecord] = useState(null);
  const [printDocType, setPrintDocType] = useState('memo'); // 'memo' | 'voucher'

  // হিস্ট্রি ফিল্টার
  const [historySearch, setHistorySearch] = useState('');
  const [historyMethodFilter, setHistoryMethodFilter] = useState('ALL');

  // ইনভয়েস সার্চ রেজাল্ট ফিল্টার
  const filteredInvoices = useMemo(() => {
    if (!invoiceQuery.trim()) return [];
    const q = invoiceQuery.trim().toLowerCase();
    return salesHistory
      .filter((s) => {
        const invNo = String(s.InvoiceNo || s.invoiceNo || s.saleId || s.SaleID || '').toLowerCase();
        const custName = String(s.CustomerName || s.customerName || '').toLowerCase();
        const custPhone = String(s.CustomerPhone || s.customerPhone || '').toLowerCase();
        return invNo.includes(q) || custName.includes(q) || custPhone.includes(q);
      })
      .slice(0, 10);
  }, [salesHistory, invoiceQuery]);

  // নির্বাচিত ইনভয়েসের আইটেম তালিকা
  const invoiceItems = useMemo(() => {
    if (!selectedInvoice) return [];
    return extractAndNormalizeItems(selectedInvoice);
  }, [selectedInvoice]);

  // ইনভয়েস নির্বাচন হ্যান্ডলার
  const handleSelectInvoice = (inv) => {
    setSelectedInvoice(inv);
    const initialItemsState = {};
    const items = extractAndNormalizeItems(inv);
    items.forEach((item, idx) => {
      const key = `${item.productId || idx}_${item.variantId || 'main'}`;
      initialItemsState[key] = {
        quantity: 0,
        maxQuantity: Number(item.quantity) || 1,
        condition: 'Resellable',
        reason: 'Size mismatch / Customer preference',
        item: item,
        returnPrice: Number(item.sellingPrice) || 0
      };
    });
    setReturnItemsState(initialItemsState);
  };

  // GAP 5: প্রিলোড ইনভয়েস অটো-সিলেক্ট
  useEffect(() => {
    if (initialInvoice && (isOpen || embedded)) {
      handleSelectInvoice(initialInvoice);
      setActiveTab('new');
    }
  }, [initialInvoice, isOpen, embedded]);

  // আইটেম রিটার্ন কোয়ান্টিটি চেঞ্জ
  const handleQtyChange = (key, val) => {
    setReturnItemsState((prev) => {
      const current = prev[key];
      if (!current) return prev;
      const num = Math.max(0, Math.min(Number(val) || 0, current.maxQuantity));
      return {
        ...prev,
        [key]: { ...current, quantity: num }
      };
    });
  };

  // কন্ডিশন চেঞ্জ
  const handleConditionChange = (key, condition) => {
    setReturnItemsState((prev) => ({
      ...prev,
      [key]: { ...prev[key], condition }
    }));
  };

  // রিজন চেঞ্জ
  const handleItemReasonChange = (key, reason) => {
    setReturnItemsState((prev) => ({
      ...prev,
      [key]: { ...prev[key], reason }
    }));
  };

  // রিটার্ন টোটাল হিসাব
  const returnSummary = useMemo(() => {
    const selectedEntries = Object.values(returnItemsState).filter((s) => s.quantity > 0);
    const totalItems = selectedEntries.reduce((sum, s) => sum + s.quantity, 0);
    const totalAmount = selectedEntries.reduce(
      (sum, s) => sum + s.quantity * (Number(s.returnPrice) || 0),
      0
    );
    const hasResellable = selectedEntries.some((s) => s.condition === 'Resellable');
    const hasDamaged = selectedEntries.some((s) => s.condition === 'Damaged');
    return {
      selectedEntries,
      totalItems,
      totalAmount,
      hasResellable,
      hasDamaged
    };
  }, [returnItemsState]);

  // কাস্টমারের বকেয়া তথ্য (যদি সিলেক্টেড ইনভয়েসে গ্রাহক থাকে)
  const customerObj = useMemo(() => {
    if (!selectedInvoice) return null;
    const cid = selectedInvoice.CustomerID || selectedInvoice.customerId;
    const phone = selectedInvoice.CustomerPhone || selectedInvoice.customerPhone;
    const name = selectedInvoice.CustomerName || selectedInvoice.customerName;
    return customers.find(
      (c) =>
        (cid && c.CustomerID && String(c.CustomerID).trim() === String(cid).trim()) ||
        (phone && c.Phone && String(c.Phone).trim() === String(phone).trim()) ||
        (name && String(c.CustomerName || c.FullName || c.Name || '').trim().toLowerCase() === String(name).trim().toLowerCase())
    );
  }, [selectedInvoice, customers]);

  const customerCurrentDue = Number(customerObj?.CurrentDue || 0);

  // রিটার্ন সাবমিট হ্যান্ডলার
  const handleSubmitReturn = async (shouldPrint = true) => {
    if (returnSummary.totalItems === 0) {
      notifyToast('অনুগ্রহ করে অন্তত ১টি পণ্যের রিটার্ন পরিমাণ নির্ধারণ করুন।', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const itemsToReturn = returnSummary.selectedEntries.map((s) => ({
        productId: s.item.productId,
        productName: s.item.productName,
        variantId: s.item.variantId || null,
        variantName: s.item.variantName || '',
        quantity: s.quantity,
        sellingPrice: s.returnPrice,
        returnPrice: s.returnPrice,
        condition: s.condition,
        reason: s.reason
      }));

      const invoiceNo = selectedInvoice.InvoiceNo || selectedInvoice.invoiceNo || selectedInvoice.saleId || '';
      const custId = customerObj?.CustomerID || selectedInvoice.CustomerID || 'GUEST';
      const custName = selectedInvoice.CustomerName || selectedInvoice.customerName || 'Walk-in Customer';
      const custPhone = selectedInvoice.CustomerPhone || selectedInvoice.customerPhone || '';

      const returnPayload = {
        invoiceNo,
        customerId: custId,
        customerName: custName,
        customerPhone: custPhone,
        items: itemsToReturn,
        totalRefundAmount: returnSummary.totalAmount,
        refundMethod: refundMethod,
        reason: generalReason,
        processedBy: activeUser?.FullName || activeUser?.UserName || 'Cashier',
        notes: notes.trim(),
        creditValidityDays: validityDays,
        generateCreditNote: refundMethod === 'StoreCredit' || refundMethod === 'Exchange'
      };

      const result = await onSaveSalesReturn(returnPayload);

      if (result && result.record) {
        if (shouldPrint) {
          setPrintableRecord(result.record);
          setPrintDocType(refundMethod === 'StoreCredit' ? 'voucher' : 'memo');
        } else {
          notifyToast('পণ্য বিক্রয় রিটার্ন সফলভাবে সম্পন্ন হয়েছে!', 'success');
          handleResetForm();
        }
      }
    } catch (err) {
      notifyToast(getFriendlyErrorMessage(err, 'রিটার্ন প্রক্রিয়া সম্পন্ন করা যায়নি।'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSelectedInvoice(null);
    setInvoiceQuery('');
    setReturnItemsState({});
    setGeneralReason('Customer Return');
    setNotes('');
    setPrintableRecord(null);
  };

  // হিস্ট্রি ফিল্টারড তালিকা
  const filteredReturnsHistory = useMemo(() => {
    return salesReturns.filter((ret) => {
      const q = historySearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        String(ret.ReturnID || '').toLowerCase().includes(q) ||
        String(ret.InvoiceNo || '').toLowerCase().includes(q) ||
        String(ret.CreditNoteCode || '').toLowerCase().includes(q) ||
        String(ret.CustomerName || '').toLowerCase().includes(q);

      const matchMethod =
        historyMethodFilter === 'ALL' || String(ret.RefundMethod || '').toUpperCase() === historyMethodFilter;

      return matchSearch && matchMethod;
    });
  }, [salesReturns, historySearch, historyMethodFilter]);

  // স্টোর ক্রেডিট রিডিম হ্যান্ডলার (হিস্ট্রি ট্যাব থেকে ম্যানুয়াল বা টেস্ট)
  const handleQuickRedeem = async (code) => {
    const confirmed = await askConfirm({
      title: 'ভাউচার রিডিম নিশ্চিতকরণ',
      message: `আপনি কি নিশ্চিত যে ভাউচার '${code}' রিডিম / ব্যবহার করতে চান?`,
      confirmLabel: 'রিডিম করুন',
    });
    if (!confirmed) return;
    try {
      await onRedeemStoreCredit(code);
      notifyToast(`ভাউচার '${code}' সফলভাবে রিডিম করা হয়েছে!`, 'success');
    } catch (e) {
      notifyToast(getFriendlyErrorMessage(e, 'ভাউচার রিডিম করা যায়নি।'), 'error');
    }
  };

  if (!isOpen && !embedded) return null;

  return (
    <div className={embedded ? "w-full flex-1 flex flex-col min-h-0 bg-transparent" : "fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-neutral-900/40 overflow-y-auto"}>
      <div className={embedded ? "relative w-full bg-white rounded-lg border border-neutral-200/80 overflow-hidden flex flex-col flex-1 min-h-[calc(100dvh-6.5rem)]" : "relative w-full max-w-5xl bg-white rounded-lg border border-neutral-200/80 overflow-hidden my-auto flex flex-col max-h-[92vh]"}>
        
        {/* মডাল হেডার */}
        <div className="px-6 py-4 bg-[#FAFAFA] border-b border-neutral-200/80 text-[#111111] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-md bg-[#F5F5F5] border border-neutral-200/80 flex items-center justify-center text-[#0F172A] shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[#111111]">পণ্য বিক্রয় রিটার্ন ও স্টোর ক্রেডিট নোট</h2>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#F5F5F5] text-[#525252] border border-neutral-200/80">
                  Phase 7 Live
                </span>
              </div>
              <p className="text-xs text-[#525252]">
                বিক্রিত পণ্য ফেরত নেওয়া, স্টকে পুনঃসংযোজন ও স্টোর ক্রেডিট ভাউচার তৈরি
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 flex-wrap gap-y-2">
            {/* ট্যাব নেভিগেশন */}
            <div className="bg-[#F5F5F5] p-1 rounded-md flex items-center border border-neutral-200/80 gap-1">
              <button
                type="button"
                onClick={() => { setActiveTab('new'); setPrintableRecord(null); }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                  activeTab === 'new'
                    ? 'bg-white text-[#111111] border border-neutral-200/80 font-semibold'
                    : 'text-[#525252] hover:text-[#111111] border border-transparent'
                }`}
              >
                নতুন রিটার্ন / বিনিময়
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('history'); setPrintableRecord(null); }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center space-x-1.5 min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-white text-[#111111] border border-neutral-200/80 font-semibold'
                    : 'text-[#525252] hover:text-[#111111] border border-transparent'
                }`}
              >
                <span>রিটার্ন ও ভাউচার তালিকা</span>
                {salesReturns.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] bg-[#F5F5F5] border border-neutral-200/80 text-[#111111] font-mono tabular-nums font-medium">
                    {salesReturns.length}
                  </span>
                )}
              </button>
            </div>

            <button
              onClick={onClose}
              className={`rounded-md transition-colors cursor-pointer flex items-center space-x-1 min-h-[44px] sm:min-h-[36px] border border-neutral-200/80 ${
                embedded
                  ? 'px-3 py-1.5 bg-white hover:bg-[#F5F5F5] text-[#111111] font-medium text-xs'
                  : 'min-w-[44px] sm:min-w-[36px] bg-white text-[#737373] hover:text-[#111111] hover:bg-[#F5F5F5] justify-center'
              }`}
              title={embedded ? "সেলস ক্যাটালগে ফিরে যান" : "বন্ধ করুন"}
            >
              {embedded ? (
                <>
                  <span className="text-sm font-semibold">←</span>
                  <span className="hidden sm:inline">ক্যাটালগে ফিরুন</span>
                </>
              ) : (
                <X className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* প্রিন্ট ভিউয়ার (যদি থাকে) */}
        {printableRecord ? (
          <div className="flex-1 overflow-y-auto p-6 bg-[#FAFAFA] flex flex-col items-center">
            <div className="w-full max-w-lg bg-white rounded-lg border border-neutral-200/80 p-6 print:border-none">
              
              {/* প্রিন্ট কন্ট্রোল বার */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200/80 mb-4 print:hidden">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-medium text-[#525252]">ডকুমেন্ট টাইপ:</span>
                  <div className="flex bg-[#F5F5F5] p-1 rounded-md border border-neutral-200/80 gap-1">
                    <button
                      type="button"
                      onClick={() => setPrintDocType('memo')}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                        printDocType === 'memo' ? 'bg-[#0F172A] text-white' : 'text-[#525252] hover:text-[#111111]'
                      }`}
                    >
                      রিটার্ন মেমো
                    </button>
                    {printableRecord.CreditNoteCode && (
                      <button
                        type="button"
                        onClick={() => setPrintDocType('voucher')}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors flex items-center space-x-1 min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                          printDocType === 'voucher' ? 'bg-[#0F172A] text-white' : 'text-[#525252] hover:text-[#111111]'
                        }`}
                      >
                        <Ticket className="w-3 h-3" />
                        <span>ক্রেডিট ভাউচার</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md flex items-center space-x-1.5 min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>প্রিন্ট করুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-3 py-1.5 bg-white border border-neutral-200/80 hover:bg-[#F5F5F5] text-[#111111] text-xs font-medium rounded-md min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  >
                    নতুন রিটার্ন
                  </button>
                </div>
              </div>

              {/* মেমো ডকুমেন্ট */}
              {printDocType === 'memo' ? (
                <div className="space-y-4 text-[#111111]">
                  <div className="text-center pb-3 border-b border-neutral-200/80">
                    <h3 className="text-lg font-semibold tracking-tight text-[#111111]">
                      {storeSettings?.StoreName || 'Enterprise POS'}
                    </h3>
                    {storeSettings?.Address && <p className="text-xs text-[#525252]">{storeSettings.Address}</p>}
                    {storeSettings?.Phone && <p className="text-xs text-[#525252] font-mono tabular-nums">ফোন: {storeSettings.Phone}</p>}
                    <div className="inline-block mt-2 px-3 py-1 bg-red-50 text-[#B91C1C] border border-red-200/80 rounded-md text-xs font-semibold">
                      পণ্য বিক্রয় রিটার্ন ও রিফান্ড মেমো
                    </div>
                  </div>

                  <div className="grid grid-cols-2 text-xs gap-2 py-1 border-b border-neutral-200/80">
                    <div>
                      <span className="text-[#737373] block font-medium">রিটার্ন আইডি:</span>
                      <span className="font-semibold font-mono tabular-nums">{printableRecord.ReturnID}</span>
                    </div>
                    <div>
                      <span className="text-[#737373] block font-medium">মূল ইনভয়েস নম্বর:</span>
                      <span className="font-semibold font-mono tabular-nums text-[#111111]">{printableRecord.InvoiceNo}</span>
                    </div>
                    <div>
                      <span className="text-[#737373] block font-medium">গ্রাহক:</span>
                      <span className="font-semibold">{printableRecord.CustomerName}</span>
                    </div>
                    <div>
                      <span className="text-[#737373] block font-medium">তারিখ ও সময়:</span>
                      <span className="font-mono tabular-nums font-medium text-[#525252]">{new Date(printableRecord.ReturnDate).toLocaleString('bn-BD')}</span>
                    </div>
                  </div>

                  {/* আইটেম তালিকা */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="sticky top-0 z-10">
                        <tr className="border-b border-neutral-200/80 text-[#525252]">
                          <th className="py-1.5">পণ্য</th>
                          <th className="py-1.5 text-center">পরিমাণ</th>
                          <th className="py-1.5 text-right">দর</th>
                          <th className="py-1.5 text-right">মোট টাকা</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200/80">
                        {(printableRecord.Items || []).map((itm, i) => (
                          <tr key={i} className="py-1.5">
                            <td className="py-1.5">
                              <span className="font-semibold text-[#111111]">{itm.productName}</span>
                              {itm.variantName && <span className="block text-[10px] text-[#525252]">{itm.variantName}</span>}
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-md border font-medium inline-block mt-0.5 ${
                                itm.condition === 'Resellable' ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80' : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                              }`}>
                                {itm.condition === 'Resellable' ? 'পুনর্বিক্রয়যোগ্য (Restocked)' : 'ত্রুটিযুক্ত/নষ্ট (Damaged)'}
                              </span>
                            </td>
                            <td className="py-1.5 text-center font-mono tabular-nums font-semibold">{itm.quantity}</td>
                            <td className="py-1.5 text-right font-mono tabular-nums">{currencySymbol}{Number(itm.returnPrice || itm.sellingPrice || 0).toFixed(2)}</td>
                            <td className="py-1.5 text-right font-mono tabular-nums font-semibold">
                              {currencySymbol}{(Number(itm.quantity) * Number(itm.returnPrice || itm.sellingPrice || 0)).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* টোটাল রিফান্ড ও মেথড */}
                  <div className="pt-3 border-t-2 border-[#0F172A] space-y-1.5 text-xs">
                    <div className="flex justify-between font-semibold text-sm text-[#111111]">
                      <span>মোট রিফান্ড / সমন্বয় টাকা:</span>
                      <span className="font-mono tabular-nums text-[#B91C1C]">{currencySymbol}{Number(printableRecord.TotalRefundAmount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-[#525252]">
                      <span>রিফান্ড মাধ্যম:</span>
                      <span className="font-semibold text-[#111111]">
                        {printableRecord.RefundMethod === 'StoreCredit' && 'স্টোর ক্রেডিট নোট (ভাউচার)'}
                        {printableRecord.RefundMethod === 'Cash' && 'নগদ ক্যাশ প্রদান (Cash)'}
                        {printableRecord.RefundMethod === 'DeductDue' && 'বকেয়া খাতা থেকে কর্তন (Due Deduct)'}
                        {printableRecord.RefundMethod === 'Exchange' && 'অন্য পণ্যের সাথে বিনিময়'}
                      </span>
                    </div>
                    {printableRecord.CreditNoteCode && (
                      <div className="p-2.5 bg-amber-50 rounded-md border border-amber-200/80 mt-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#B45309]">ইস্যুকৃত ভাউচার কোড:</span>
                          <span className="font-mono tabular-nums font-semibold text-sm text-[#B45309]">{printableRecord.CreditNoteCode}</span>
                        </div>
                        <span className="text-[10px] text-[#B45309] font-mono tabular-nums block mt-0.5">
                          মেয়াদ: {printableRecord.CreditNoteExpiry || '৬০ দিন'} (পরবর্তী কেনাকাটায় প্রযোজ্য)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-center pt-4 border-t border-dashed border-neutral-200/80 text-[10px] text-[#737373]">
                    প্রসেস করেছেন: {printableRecord.ProcessedBy || 'Cashier'} • {storeSettings?.StoreName || 'Enterprise POS'}
                  </div>
                </div>
              ) : (
                /* স্টোর ক্রেডিট ভাউচার কার্ড */
                <div className="p-6 bg-[#0F172A] text-white rounded-lg border border-slate-800 relative overflow-hidden">
                  
                  <div className="flex items-center justify-between border-b border-slate-700 pb-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <Ticket className="w-5 h-5 text-amber-400" />
                      <span className="text-xs font-semibold text-slate-200 uppercase tracking-widest">STORE CREDIT VOUCHER</span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-400/30">
                      {printableRecord.CreditNoteStatus || 'ACTIVE'}
                    </span>
                  </div>

                  <div className="text-center py-2">
                    <span className="text-[11px] text-slate-300 font-medium">ভাউচারের মোট মূল্যমান:</span>
                    <div className="text-3xl font-semibold text-amber-300 font-mono tabular-nums tracking-tight my-1">
                      {currencySymbol}{Number(printableRecord.TotalRefundAmount).toFixed(2)}
                    </div>
                    <p className="text-xs text-slate-300">
                      গ্রাহক: <strong className="text-white">{printableRecord.CustomerName}</strong> (<span className="font-mono tabular-nums">{printableRecord.CustomerPhone || 'N/A'}</span>)
                    </p>
                  </div>

                  <div className="mt-4 p-3 bg-slate-800/80 rounded-md border border-slate-700 text-center">
                    <span className="text-[10px] uppercase font-medium text-slate-300 block mb-1">ভাউচার কোড (চেকআউটে দেখান):</span>
                    <span className="font-mono tabular-nums text-xl font-semibold tracking-widest text-white selection:bg-amber-400 selection:text-slate-900">
                      {printableRecord.CreditNoteCode}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between text-[10px] text-slate-300 pt-3 border-t border-slate-700 font-mono tabular-nums">
                    <span>ইস্যুর তারিখ: {new Date(printableRecord.ReturnDate).toLocaleDateString('bn-BD')}</span>
                    <span>মেয়াদ শেষ: {printableRecord.CreditNoteExpiry || '৬০ দিন'}</span>
                  </div>
                </div>
              )}

            </div>
          </div>
        ) : activeTab === 'new' ? (
          /* ট্যাব ১: নতুন রিটার্ন ও বিনিময় ফর্ম */
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6 bg-[#FAFAFA]">
            
            {/* ধাপ ১: মূল ইনভয়েস সার্চ */}
            <div className="p-4 sm:p-5 bg-white rounded-lg border border-neutral-200/80">
              <label className="text-xs font-semibold text-[#111111] block mb-1.5">
                ধাপ ১: বিক্রয় মেমো / ইনভয়েস নম্বর বা গ্রাহকের ফোন দিয়ে সার্চ করুন:
              </label>
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                <input
                  type="text"
                  placeholder="যেমন: INV-2610-1234 অথবা গ্রাহকের ফোন নম্বর বা নাম..."
                  value={invoiceQuery}
                  onChange={(e) => setInvoiceQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-[#F5F5F5] focus:bg-white border border-neutral-200/80 rounded-md text-sm focus:outline-none focus:border-[#0F172A] font-medium text-[#111111] min-h-[44px] sm:min-h-[36px]"
                />
              </div>

              {/* অটো-সাজেশন রেজাল্ট */}
              {!selectedInvoice && invoiceQuery.trim() && (
                <div className="mt-2 bg-white rounded-lg border border-neutral-200/80 divide-y divide-neutral-200/80 max-h-56 overflow-y-auto">
                  {filteredInvoices.length === 0 ? (
                    <div className="p-3 text-center text-xs text-[#737373]">
                      কোনো ইনভয়েস খুঁজে পাওয়া যায়নি। নম্বরটি সঠিকভাবে টাইপ করুন।
                    </div>
                  ) : (
                    filteredInvoices.map((inv, idx) => {
                      const invId = inv.InvoiceNo || inv.invoiceNo || inv.saleId || `INV-${idx}`;
                      const total = Number(inv.GrandTotal || inv.grandTotal || inv.totalAmount || 0);
                      const date = inv.Timestamp || inv.Date || inv.date || '';
                      return (
                        <button
                          key={invId}
                          type="button"
                          onClick={() => handleSelectInvoice(inv)}
                          className="w-full p-2.5 text-left hover:bg-[#F5F5F5] flex items-center justify-between transition-colors group cursor-pointer min-h-[44px] sm:min-h-[36px]"
                        >
                          <div className="flex items-center space-x-2.5">
                            <Receipt className="w-4 h-4 text-[#0F172A]" />
                            <div>
                              <span className="text-xs font-semibold text-[#111111] font-mono tabular-nums block">{invId}</span>
                              <span className="text-[11px] text-[#525252] font-mono tabular-nums">
                                {inv.CustomerName || 'Walk-in'} • {inv.CustomerPhone || 'N/A'} • {date ? new Date(date).toLocaleDateString() : ''}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-xs font-semibold text-[#111111] font-mono tabular-nums">
                              {currencySymbol}{total.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-[#0F172A] block font-semibold">সিলেক্ট করুন</span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {/* নির্বাচিত ইনভয়েস সামারি বার */}
              {selectedInvoice && (
                <div className="mt-3 p-3.5 bg-[#F5F5F5] rounded-md border border-neutral-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-[#15803D] shrink-0" />
                    <div>
                      <span className="text-xs font-semibold text-[#111111] font-mono tabular-nums">
                        ইনভয়েস: {selectedInvoice.InvoiceNo || selectedInvoice.invoiceNo || selectedInvoice.saleId}
                      </span>
                      <span className="text-[11px] text-[#525252] block font-mono tabular-nums">
                        গ্রাহক: {selectedInvoice.CustomerName || 'Walk-in'} ({selectedInvoice.CustomerPhone || 'N/A'}) • বিক্রয় মোট: {currencySymbol}{Number(selectedInvoice.GrandTotal || selectedInvoice.grandTotal || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setSelectedInvoice(null); setReturnItemsState({}); }}
                    className="text-xs font-medium text-[#B91C1C] hover:bg-red-50 px-3 py-1.5 bg-white rounded-md border border-red-200/80 min-h-[44px] sm:min-h-[36px] cursor-pointer"
                  >
                    অন্য ইনভয়েস বাছুন
                  </button>
                </div>
              )}
            </div>

            {/* ধাপ ২: আইটেম নির্বাচন ও রিটার্ন কোয়ান্টিটি */}
            {selectedInvoice && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525252]">
                    ধাপ ২: যে পণ্যগুলো রিটার্ন নেওয়া হবে তার পরিমাণ ও অবস্থা চিহ্নিত করুন:
                  </h3>
                  <span className="text-xs font-medium text-[#111111] bg-white px-2.5 py-0.5 rounded-md border border-neutral-200/80 font-mono tabular-nums">
                    মোট পণ্য: {invoiceItems.length} প্রকার
                  </span>
                </div>

                <div className="space-y-2.5">
                  {invoiceItems.map((item, idx) => {
                    const key = `${item.productId || idx}_${item.variantId || 'main'}`;
                    const state = returnItemsState[key] || {
                      quantity: 0,
                      maxQuantity: Number(item.quantity) || 1,
                      condition: 'Resellable',
                      reason: 'Customer preference',
                      returnPrice: Number(item.sellingPrice) || 0
                    };
                    const isSelected = state.quantity > 0;

                    return (
                      <div
                        key={key}
                        className={`p-3.5 rounded-lg border transition-colors ${
                          isSelected
                            ? 'bg-white border-[#0F172A]'
                            : 'bg-white border-neutral-200/80'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          {/* পণ্যের বিবরণ */}
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-semibold text-[#111111] truncate">
                              {item.productName}
                              {item.variantName && (
                                <span className="ml-1.5 px-1.5 py-0.5 bg-[#F5F5F5] text-[#111111] text-[10px] font-medium rounded-md border border-neutral-200/80">
                                  {item.variantName}
                                </span>
                              )}
                            </h4>
                            <div className="flex items-center space-x-3 text-[11px] text-[#525252] mt-1">
                              <span>মূল বিক্রয় দর: <strong className="text-[#111111] font-mono tabular-nums">{currencySymbol}{Number(item.sellingPrice).toFixed(2)}</strong></span>
                              <span>বিক্রয় পরিমাণ: <strong className="text-[#111111] font-mono tabular-nums">{item.quantity} {item.unit || 'Pcs'}</strong></span>
                            </div>
                          </div>

                          {/* পরিমাণ কন্ট্রোল */}
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-medium text-[#525252]">ফেরতের পরিমাণ:</span>
                            <div className="flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => handleQtyChange(key, state.quantity - 1)}
                                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-md bg-[#F5F5F5] hover:bg-neutral-200/70 border border-neutral-200/80 font-semibold font-mono tabular-nums text-[#111111] flex items-center justify-center text-sm cursor-pointer"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min="0"
                                max={state.maxQuantity}
                                value={state.quantity}
                                onChange={(e) => handleQtyChange(key, e.target.value)}
                                className="w-12 py-1 text-center font-semibold font-mono tabular-nums text-xs border border-neutral-200/80 rounded-md bg-white text-[#111111] min-h-[44px] sm:min-h-[36px]"
                              />
                              <button
                                type="button"
                                onClick={() => handleQtyChange(key, state.quantity + 1)}
                                disabled={state.quantity >= state.maxQuantity}
                                className="min-w-[44px] min-h-[44px] sm:min-w-[36px] sm:min-h-[36px] rounded-md bg-[#0F172A] hover:bg-slate-800 font-semibold font-mono tabular-nums text-white flex items-center justify-center text-sm disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                            <span className="text-[10px] text-[#737373] font-mono tabular-nums">/ সর্বোচ্চ {state.maxQuantity}</span>
                          </div>
                        </div>

                        {/* যদি আইটেমটি রিটার্নের জন্য সিলেক্ট করা হয় */}
                        {isSelected && (
                          <div className="mt-3 pt-3 border-t border-neutral-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            {/* পণ্যের কন্ডিশন / অবস্থা */}
                            <div>
                              <label className="text-[10px] font-semibold text-[#737373] uppercase block mb-1">
                                পণ্যের অবস্থা (ইনভেন্টরি প্রভাব):
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleConditionChange(key, 'Resellable')}
                                  className={`py-1.5 px-2 rounded-md border text-[11px] font-medium flex items-center justify-center space-x-1 transition-colors min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                                    state.condition === 'Resellable'
                                      ? 'bg-[#15803D] text-white border-[#15803D]'
                                      : 'bg-white text-[#525252] border-neutral-200/80 hover:bg-[#F5F5F5]'
                                  }`}
                                >
                                  <Check className="w-3 h-3" />
                                  <span>ভালো / রিস্টক হবে</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleConditionChange(key, 'Damaged')}
                                  className={`py-1.5 px-2 rounded-md border text-[11px] font-medium flex items-center justify-center space-x-1 transition-colors min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                                    state.condition === 'Damaged'
                                      ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                                      : 'bg-white text-[#525252] border-neutral-200/80 hover:bg-[#F5F5F5]'
                                  }`}
                                >
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>ত্রুটিযুক্ত / নষ্ট</span>
                                </button>
                              </div>
                            </div>

                            {/* আইটেমের কারণ */}
                            <div>
                              <label className="text-[10px] font-semibold text-[#737373] uppercase block mb-1">
                                রিটার্নের কারণ:
                              </label>
                              <select
                                value={state.reason}
                                onChange={(e) => handleItemReasonChange(key, e.target.value)}
                                className="w-full py-1.5 px-2 bg-white border border-neutral-200/80 rounded-md text-xs font-medium text-[#111111] focus:outline-none focus:border-[#0F172A] min-h-[44px] sm:min-h-[36px]"
                              >
                                <option value="Size mismatch / ফিটিং সমস্যা">সাইজ / ফিটিং সমস্যা</option>
                                <option value="Color or style preference / পছন্দ পরিবর্তন">রং বা ডিজাইন অপছন্দ</option>
                                <option value="Defective fabric / কাপড়ে ত্রুটি">কাপড়ে ত্রুটি বা দাগ</option>
                                <option value="Customer mind changed / গ্রাহকের সিদ্ধান্ত বদল">গ্রাহকের সিদ্ধান্ত বদল</option>
                                <option value="Wrong product delivered / ভুল পণ্য ডেলিভারি">ভুল পণ্য নেওয়া হয়েছিল</option>
                                <option value="Other / অন্যান্য">অন্যান্য কারণ</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* ধাপ ৩: রিফান্ড বা সেটেলমেন্ট মেথড */}
                {returnSummary.totalItems > 0 && (
                  <div className="p-4 sm:p-5 bg-[#0F172A] text-white rounded-lg border border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-700 gap-2">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-300 block">
                          ধাপ ৩: রিফান্ড বা ক্রেডিট সেটেলমেন্ট
                        </span>
                        <h3 className="text-base font-semibold tracking-tight text-white">
                          মোট ফেরত পণ্য: <span className="text-amber-300 font-mono tabular-nums">{returnSummary.totalItems} পিস</span>
                        </h3>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-300 block">মোট রিফান্ড পরিমাণ:</span>
                        <span className="text-2xl font-semibold text-amber-300 font-mono tabular-nums">
                          {currencySymbol}{returnSummary.totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* রিফান্ড মেথড অপশনস */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      
                      {/* অপশন ১: স্টোর ক্রেডিট নোট (রিকমেন্ডেড) */}
                      <button
                        type="button"
                        onClick={() => setRefundMethod('StoreCredit')}
                        className={`p-3 rounded-md border text-left transition-colors relative min-h-[44px] cursor-pointer ${
                          refundMethod === 'StoreCredit'
                            ? 'bg-white text-[#111111] border-white'
                            : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          <Ticket className={`w-4 h-4 ${refundMethod === 'StoreCredit' ? 'text-[#B45309]' : 'text-amber-300'}`} />
                          <span className="text-xs font-semibold">স্টোর ক্রেডিট ভাউচার</span>
                        </div>
                        <p className={`text-[10px] ${refundMethod === 'StoreCredit' ? 'text-[#525252]' : 'text-slate-300'}`}>
                          গ্রাহকের জন্য একটি এসসিএন কোড তৈরি হবে, যা পরবর্তী কেনাকাটায় ব্যবহার করা যাবে।
                        </p>
                      </button>

                      {/* অপশন ২: নগদ টাকা ফেরত (Cash Refund) */}
                      <button
                        type="button"
                        onClick={() => setRefundMethod('Cash')}
                        className={`p-3 rounded-md border text-left transition-colors min-h-[44px] cursor-pointer ${
                          refundMethod === 'Cash'
                            ? 'bg-[#B91C1C] border-red-400 text-white'
                            : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          <Banknote className={`w-4 h-4 ${refundMethod === 'Cash' ? 'text-white' : 'text-red-300'}`} />
                          <span className="text-xs font-semibold">নগদ ক্যাশ ফেরত</span>
                        </div>
                        <p className={`text-[10px] ${refundMethod === 'Cash' ? 'text-red-100' : 'text-slate-300'}`}>
                          দোকানের ক্যাশ কাউন্টার ড্রয়ার থেকে গ্রাহককে নগদ টাকা প্রদান করা হবে।
                        </p>
                      </button>

                      {/* অপশন ৩: বাকির খাতা থেকে সমন্বয় (Deduct Due) */}
                      <button
                        type="button"
                        onClick={() => setRefundMethod('DeductDue')}
                        className={`p-3 rounded-md border text-left transition-colors min-h-[44px] cursor-pointer ${
                          refundMethod === 'DeductDue'
                            ? 'bg-[#15803D] border-emerald-400 text-white'
                            : 'bg-slate-800/70 border-slate-700 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center space-x-2 mb-1">
                          <Coins className={`w-4 h-4 ${refundMethod === 'DeductDue' ? 'text-white' : 'text-emerald-300'}`} />
                          <span className="text-xs font-semibold">বকেয়া লেজার সমন্বয়</span>
                        </div>
                        <p className={`text-[10px] font-mono tabular-nums ${refundMethod === 'DeductDue' ? 'text-emerald-100' : 'text-slate-300'}`}>
                          গ্রাহকের বর্তমান বকেয়া (৳{customerCurrentDue.toLocaleString('en-IN')}) থেকে কর্তন হবে।
                        </p>
                      </button>
                    </div>

                    {/* স্টোর ক্রেডিট মেয়াদ সিলেক্টর */}
                    {refundMethod === 'StoreCredit' && (
                      <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-800/70 p-2.5 rounded-md border border-slate-700">
                        <span className="text-slate-300">ভাউচারের মেয়াদকাল:</span>
                        <div className="flex space-x-2">
                          {[30, 60, 90, 180].map((days) => (
                            <button
                              key={days}
                              type="button"
                              onClick={() => setValidityDays(days)}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium font-mono tabular-nums transition-colors min-h-[44px] sm:min-h-[36px] cursor-pointer ${
                                validityDays === days
                                  ? 'bg-white text-[#111111]'
                                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                              }`}
                            >
                              {days} দিন
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* অতিরিক্ত নোট */}
                    <div>
                      <input
                        type="text"
                        placeholder="রিটার্ন সম্পর্কে অতিরিক্ত কোনো মন্তব্য / নোট (ঐচ্ছিক)..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-800/70 border border-slate-700 rounded-md text-xs text-white placeholder-slate-400 focus:outline-none focus:border-white min-h-[44px] sm:min-h-[36px]"
                      />
                    </div>

                    {/* অ্যাকশন বাটনস */}
                    <div className="flex flex-col sm:flex-row items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleSubmitReturn(true)}
                        disabled={isSubmitting}
                        className="w-full sm:w-auto px-5 py-2.5 bg-[#15803D] hover:bg-emerald-800 text-white font-medium rounded-md transition-colors flex items-center justify-center space-x-2 text-xs disabled:opacity-50 min-h-[44px] sm:min-h-[36px] cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>প্রসেস ও স্লিপ প্রিন্ট করুন</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSubmitReturn(false)}
                        disabled={isSubmitting}
                        className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-neutral-100 text-[#111111] font-medium rounded-md transition-colors flex items-center justify-center space-x-2 text-xs disabled:opacity-50 min-h-[44px] sm:min-h-[36px] cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>শুধুমাত্র রিটার্ন সম্পন্ন করুন</span>
                      </button>
                    </div>

                  </div>
                )}

              </div>
            )}

          </div>
        ) : (
          /* ট্যাব ২: রিটার্ন ও ভাউচার হিস্ট্রি */
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 bg-[#FAFAFA]">
            
            {/* সার্চ ও ফিল্টার বার */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-lg border border-neutral-200/80">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                <input
                  type="text"
                  placeholder="রিটার্ন আইডি, ইনভয়েস বা ভাউচার কোড খুঁজুন..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-[#F5F5F5] focus:bg-white border border-neutral-200/80 rounded-md text-xs text-[#111111] focus:outline-none focus:border-[#0F172A] min-h-[44px] sm:min-h-[36px]"
                />
              </div>

              <div className="flex items-center space-x-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                {['ALL', 'STORECREDIT', 'CASH', 'DEDUCTDUE'].map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setHistoryMethodFilter(filter)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors shrink-0 min-h-[44px] sm:min-h-[36px] cursor-pointer border ${
                      historyMethodFilter === filter
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-white text-[#525252] border-neutral-200/80 hover:bg-[#F5F5F5]'
                    }`}
                  >
                    {filter === 'ALL' && 'সকল মেথড'}
                    {filter === 'STORECREDIT' && 'স্টোর ক্রেডিট'}
                    {filter === 'CASH' && 'ক্যাশ রিফান্ড'}
                    {filter === 'DEDUCTDUE' && 'বকেয়া সমন্বয়'}
                  </button>
                ))}
              </div>
            </div>

            {/* তালিকা */}
            {filteredReturnsHistory.length === 0 ? (
              <div className="py-12 text-center text-[#737373] space-y-2 bg-white rounded-lg border border-dashed border-neutral-200/80">
                <RotateCcw className="w-10 h-10 mx-auto stroke-1 text-neutral-300" />
                <p className="text-sm font-semibold text-[#111111]">কোনো রিটার্ন রেকর্ড পাওয়া যায়নি</p>
                <p className="text-xs text-[#525252]">নতুন কোনো বিক্রয় রিটার্ন নেওয়া হলে তা এখানে স্বয়ংক্রিয়ভাবে প্রদর্শিত হবে।</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredReturnsHistory.map((ret, idx) => {
                  const items = Array.isArray(ret.Items) ? ret.Items : (typeof ret.Items === 'string' ? JSON.parse(ret.Items || '[]') : []);
                  const isCreditActive = ret.RefundMethod === 'StoreCredit' && ret.CreditNoteStatus === 'Active';

                  return (
                    <div
                      key={ret.ReturnID || idx}
                      className="p-4 bg-white rounded-lg border border-neutral-200/80 hover:border-neutral-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                          <span className="font-mono tabular-nums font-semibold text-xs text-[#111111] bg-[#F5F5F5] px-2 py-0.5 rounded-md border border-neutral-200/80">
                            {ret.ReturnID}
                          </span>
                          <span className="text-xs font-semibold text-[#525252] font-mono tabular-nums">
                            ইনভয়েস: {ret.InvoiceNo}
                          </span>
                          <span className="text-[10px] text-[#737373] font-mono tabular-nums">
                            • {new Date(ret.ReturnDate || ret.Timestamp).toLocaleDateString('bn-BD')}
                          </span>
                        </div>

                        <div className="text-xs text-[#525252]">
                          গ্রাহক: <strong className="text-[#111111]">{ret.CustomerName}</strong> (<span className="font-mono tabular-nums">{ret.CustomerPhone || 'N/A'}</span>)
                          • আইটেম: <strong className="text-[#111111] font-mono tabular-nums">{ret.TotalItems || items.length} প্রকার</strong>
                        </div>

                        {/* ক্রেডিট নোট কোড ব্যাজ */}
                        {ret.CreditNoteCode && (
                          <div className="flex items-center space-x-2 pt-1">
                            <span className="text-[10px] font-medium text-[#737373]">ভাউচার কোড:</span>
                            <span className="font-mono tabular-nums text-xs font-semibold text-[#B45309] bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80">
                              {ret.CreditNoteCode}
                            </span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-md font-medium border ${
                              ret.CreditNoteStatus === 'Active'
                                ? 'bg-emerald-50 text-[#15803D] border-emerald-200/80'
                                : ret.CreditNoteStatus === 'Redeemed'
                                ? 'bg-[#F5F5F5] text-[#525252] border-neutral-200/80'
                                : 'bg-red-50 text-[#B91C1C] border-red-200/80'
                            }`}>
                              {ret.CreditNoteStatus === 'Active' ? 'সক্রিয় (Active)' : ret.CreditNoteStatus === 'Redeemed' ? 'ব্যবহৃত (Redeemed)' : ret.CreditNoteStatus}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 border-t sm:border-t-0 border-neutral-200/80 pt-2 sm:pt-0">
                        <div className="text-right">
                          <span className="text-xs text-[#737373] block font-medium">রিফান্ড পরিমাণ:</span>
                          <span className="text-base font-semibold font-mono tabular-nums text-[#B91C1C]">
                            {currencySymbol}{Number(ret.TotalRefundAmount).toFixed(2)}
                          </span>
                        </div>

                        <div className="flex items-center space-x-1.5">
                          {isCreditActive && (
                            <button
                              type="button"
                              onClick={() => handleQuickRedeem(ret.CreditNoteCode)}
                              className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-[#B45309] border border-amber-200/80 font-medium text-[11px] rounded-md transition-colors min-h-[44px] sm:min-h-[36px] cursor-pointer"
                            >
                              রিডিম করুন
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setPrintableRecord(ret);
                              setPrintDocType('memo');
                            }}
                            className="p-2 bg-[#F5F5F5] hover:bg-neutral-200/70 text-[#111111] rounded-md border border-neutral-200/80 transition-colors min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center cursor-pointer"
                            title="স্লিপ রি-প্রিন্ট"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}

