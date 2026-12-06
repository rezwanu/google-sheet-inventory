import React, { useState, useMemo } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  KeyRound,
  TrendingUp,
  BadgePercent,
  User,
  LogOut,
  AlertCircle
} from 'lucide-react';
import { getLocalDateYYYYMMDD } from '../services/storage';
import { FieldError } from './ui';
import { notifyToast, getFriendlyErrorMessage } from '../utils/uxFeedback';

/**
 * StaffSelfServiceModal - সাধারণ স্টাফদের নিজস্ব হাজিরা, ক্লক-আউট, বিক্রি/কমিশন সামারি ও PIN পরিবর্তন প্যানেল
 * - অ্যাডমিন UsersModal-এ প্রবেশাধিকার ছাড়াই কর্মীরা নিজেদের আজকের শিফট দেখতে ও ক্লক-আউট করতে পারবেন
 */
export default function StaffSelfServiceModal({
  isOpen,
  onClose,
  activeUser,
  attendance = [],
  salesHistory = [],
  currencySymbol = '৳',
  onClockIn,
  onClockOut,
  onUpdatePin,
}) {
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [isUpdatingPin, setIsUpdatingPin] = useState(false);

  const todayStr = getLocalDateYYYYMMDD();
  const monthPrefix = todayStr.slice(0, 7);

  const todayShift = useMemo(() => {
    if (!activeUser?.UserID || !Array.isArray(attendance)) return null;
    const uId = String(activeUser.UserID).trim();
    return attendance.find(
      (r) => String(r.UserID || r.userId || '').trim() === uId && String(r.Date || r.date || '').trim() === todayStr
    ) || null;
  }, [activeUser, attendance, todayStr]);

  const monthStats = useMemo(() => {
    if (!activeUser) return { orderCount: 0, totalSales: 0, commissionEarned: 0, presentDays: 0 };
    const uId = String(activeUser.UserID || '').trim().toLowerCase();
    const uName = String(activeUser.FullName || '').trim().toLowerCase();
    const uEmail = String(activeUser.Email || '').trim().toLowerCase();
    const uPhone = String(activeUser.Phone || '').trim().toLowerCase();

    const mySales = (Array.isArray(salesHistory) ? salesHistory : []).filter((s) => {
      const ts = String(s.Timestamp || s.timestamp || s.Date || s.date || '');
      if (ts && !ts.startsWith(monthPrefix)) return false;
      const sUserId = String(s.UserID || s.userId || '').trim().toLowerCase();
      const sCreatedBy = String(s.CreatedBy || s.createdBy || '').trim().toLowerCase();
      const sCashier = String(s.CashierEmail || s.cashierEmail || '').trim().toLowerCase();
      const validCashier = sCashier && sCashier !== 'pos cashier' ? sCashier : '';
      return (
        (uId && (sUserId === uId || validCashier === uId)) ||
        (uName && sCreatedBy === uName) ||
        (uEmail && validCashier === uEmail) ||
        (uPhone && validCashier === uPhone)
      );
    });

    const totalSales = mySales.reduce((sum, s) => sum + (Number(s.grandTotal ?? s.GrandTotal ?? s.Total ?? s.total) || 0), 0);
    const commRate = Number(activeUser.CommissionRate) || 0;
    const commissionEarned = commRate > 0 ? Math.round((totalSales * commRate) / 100) : 0;

    const validStatuses = new Set(['present', 'onduty', 'completed', 'autoclosed']);
    const presentDays = (Array.isArray(attendance) ? attendance : []).filter((a) => {
      const matchesUser = String(a.UserID || a.userId || '').trim() === String(activeUser.UserID || '').trim();
      const matchesMonth = String(a.Date || a.date || '').startsWith(monthPrefix);
      const stLower = String(a.Status || a.status || '').trim().toLowerCase();
      return matchesUser && matchesMonth && (validStatuses.has(stLower) || Boolean(a.ClockIn || a.clockIn));
    }).length;

    return { orderCount: mySales.length, totalSales, commissionEarned, presentDays };
  }, [activeUser, salesHistory, attendance, monthPrefix]);

  if (!isOpen || !activeUser) return null;

  const isOnDuty = Boolean(todayShift && todayShift.ClockIn && !todayShift.ClockOut && todayShift.Status !== 'AutoClosed');
  const isCompleted = Boolean(todayShift && (todayShift.ClockOut || todayShift.Status === 'Completed' || todayShift.Status === 'AutoClosed'));

  const formatTime = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return String(iso);
    }
  };

  const handlePinSubmit = async (e) => {
    e.preventDefault();
    setPinError('');
    const currentActual = String(activeUser.PIN || '').trim();
    if (currentActual && String(oldPin || '').trim() !== currentActual) {
      setPinError('বর্তমান পিন সঠিক নয়।');
      return;
    }
    const cleanNew = String(newPin || '').trim();
    if (cleanNew.length < 4) {
      setPinError('নতুন পিন কমপক্ষে ৪ ডিজিটের হতে হবে।');
      return;
    }
    if (cleanNew !== String(confirmPin || '').trim()) {
      setPinError('নতুন পিন ও কনফার্ম পিন মেলেনি।');
      return;
    }
    setIsUpdatingPin(true);
    try {
      await onUpdatePin?.(activeUser, cleanNew);
      notifyToast('আপনার লগইন পিন সফলভাবে পরিবর্তন হয়েছে!', 'success');
      setOldPin('');
      setNewPin('');
      setConfirmPin('');
    } catch (err) {
      setPinError(getFriendlyErrorMessage(err, 'পিন পরিবর্তন করা যায়নি।'));
    } finally {
      setIsUpdatingPin(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-neutral-950/60 flex items-center justify-center p-3 sm:p-4 z-[95]">
      <div className="bg-white rounded-lg border border-neutral-200/80 max-w-lg w-full overflow-hidden flex flex-col max-h-[92vh]">
        {/* হেডার */}
        <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white truncate">{activeUser.FullName}</h2>
              <p className="text-[11px] font-mono text-slate-300 truncate">
                {activeUser.Role} • {activeUser.Phone || activeUser.Email || `#${activeUser.UserID?.slice(-6)}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="min-h-[44px] sm:min-h-[36px] min-w-[44px] sm:min-w-[36px] rounded-md hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* ১. আজকের হাজিরা স্ট্যাটাস ও ক্লক-ইন/আউট */}
          <div className="p-4 rounded-lg border border-neutral-200/80 bg-[#FAFAFA] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#0F172A]" />
                <span>আজকের হাজিরা ({todayStr})</span>
              </span>
              <span
                className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold border ${
                  isOnDuty
                    ? 'bg-emerald-50 text-[#15803D] border-emerald-200'
                    : isCompleted
                      ? 'bg-neutral-100 text-[#111111] border-neutral-300'
                      : 'bg-amber-50 text-[#B45309] border-amber-200'
                }`}
              >
                {isOnDuty ? 'ডিউটি চলমান (On Duty)' : isCompleted ? 'শিফট সমাপ্ত' : 'হাজিরা নেই'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 bg-white border border-neutral-200/80 rounded-md">
                <span className="text-[11px] text-[#737373] block">প্রবেশ (Clock-In)</span>
                <span className="font-mono tabular-nums font-semibold text-[#111111]">
                  {formatTime(todayShift?.ClockIn)}
                </span>
              </div>
              <div className="p-2.5 bg-white border border-neutral-200/80 rounded-md">
                <span className="text-[11px] text-[#737373] block">প্রস্থান (Clock-Out)</span>
                <span className="font-mono tabular-nums font-semibold text-[#111111]">
                  {formatTime(todayShift?.ClockOut)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {!todayShift?.ClockIn && (
                <button
                  type="button"
                  onClick={() => onClockIn?.(activeUser)}
                  className="flex-1 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>আজকের শিফট শুরু (Clock-In)</span>
                </button>
              )}
              {isOnDuty && (
                <button
                  type="button"
                  onClick={() => onClockOut?.(activeUser)}
                  className="flex-1 min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>লগআউট ছাড়াই শিফট শেষ (Clock-Out)</span>
                </button>
              )}
            </div>
          </div>

          {/* ২. চলতি মাসের পারফরম্যান্স ও হাজিরা সামারি */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-lg border border-neutral-200/80 bg-white">
              <span className="text-[11px] text-[#737373] flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>মাসের বিক্রি</span>
              </span>
              <p className="font-mono tabular-nums font-bold text-sm text-[#111111] mt-1">
                {currencySymbol}{monthStats.totalSales.toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-[#737373] font-mono">{monthStats.orderCount} টি অর্ডার</span>
            </div>
            <div className="p-3 rounded-lg border border-neutral-200/80 bg-white">
              <span className="text-[11px] text-[#737373] flex items-center gap-1">
                <BadgePercent className="w-3 h-3" />
                <span>অর্জিত কমিশন</span>
              </span>
              <p className="font-mono tabular-nums font-bold text-sm text-[#15803D] mt-1">
                {currencySymbol}{monthStats.commissionEarned.toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-[#737373] font-mono">হার: {activeUser.CommissionRate || 0}%</span>
            </div>
            <div className="p-3 rounded-lg border border-neutral-200/80 bg-white">
              <span className="text-[11px] text-[#737373] flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>মাসের উপস্থিতি</span>
              </span>
              <p className="font-mono tabular-nums font-bold text-sm text-[#111111] mt-1">
                {monthStats.presentDays} দিন
              </p>
              <span className="text-[10px] text-[#737373]">চলতি মাস</span>
            </div>
          </div>

          {/* ৩. নিজস্ব PIN পরিবর্তন ফর্ম */}
          <form onSubmit={handlePinSubmit} className="p-4 rounded-lg border border-neutral-200/80 bg-white space-y-3">
            <h3 className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#0F172A]" />
              <span>নিজের লগইন PIN পরিবর্তন করুন</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-[#525252] block mb-1">বর্তমান PIN</label>
                <input
                  type="password"
                  value={oldPin}
                  onChange={(e) => { setOldPin(e.target.value); setPinError(''); }}
                  placeholder="••••"
                  aria-invalid={Boolean(pinError)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1 text-xs font-mono border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#525252] block mb-1">নতুন PIN (৪+)</label>
                <input
                  type="password"
                  value={newPin}
                  onChange={(e) => { setNewPin(e.target.value); setPinError(''); }}
                  placeholder="নতুন পিন"
                  aria-invalid={Boolean(pinError)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1 text-xs font-mono border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A]"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-[#525252] block mb-1">পুনরায় দিন</label>
                <input
                  type="password"
                  value={confirmPin}
                  onChange={(e) => { setConfirmPin(e.target.value); setPinError(''); }}
                  placeholder="নিশ্চিত করুন"
                  aria-invalid={Boolean(pinError)}
                  className="w-full min-h-[44px] sm:min-h-[36px] px-2.5 py-1 text-xs font-mono border border-neutral-200/80 rounded-md focus:outline-none focus:border-[#0F172A]"
                />
              </div>
            </div>
            {pinError && <FieldError message={pinError} />}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#737373] flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>পিন পরিবর্তন করলে তাৎক্ষণিক গুগল শিটে সেভ হবে।</span>
              </span>
              <button
                type="submit"
                disabled={isUpdatingPin}
                className="min-h-[44px] sm:min-h-[36px] px-3.5 py-1.5 rounded-md bg-[#0F172A] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
              >
                {isUpdatingPin ? 'সেভ হচ্ছে...' : 'PIN আপডেট করুন'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
