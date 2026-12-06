import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  LayoutDashboard,
  ShoppingCart,
  Package,
  PlusCircle,
  Truck,
  Receipt,
  BookOpen,
  BarChart3,
  Landmark,
  Scissors,
  Settings,
  RefreshCw,
  Sun,
  Moon,
  X,
  ArrowRight,
  FileText,
  Building2,
} from 'lucide-react';
import { isAdminUser, isStaffUser, canAccessView, canManageProducts } from '../utils/permissionUtils';

/**
 * CommandPaletteModal - Cmd+K / Ctrl+K গ্লোবাল কুইক-জাম্প ও সার্চ প্যালেট (UX-5)
 * - ভিউ নেভিগেশন, দ্রুত অ্যাকশন, প্রোডাক্ট এবং ইনভয়েস একই জায়গায় সার্চ ও কীবোর্ড নেভিগেশন
 */
export default function CommandPaletteModal({
  isOpen,
  onClose,
  onNavigate,
  onOpenModal,
  onSync,
  onToggleTheme,
  isDark = false,
  isAdmin = false,
  activeUser = null,
  isPinAuthorized = false,
  products = [],
  salesHistory = [],
  currencySymbol = '৳',
  onAddToCart,
  onSelectInvoice,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const commands = useMemo(() => {
    const q = query.trim().toLowerCase();
    const isStaff = activeUser ? isStaffUser(activeUser) : isAdmin;
    const isTrueAdmin = activeUser ? isAdminUser(activeUser) : isAdmin;
    const canSeeInvoices = isTrueAdmin || canAccessView(activeUser, 'orders', isPinAuthorized) || canAccessView(activeUser, 'pos', isPinAuthorized);

    const staffCommands = isStaff
      ? [
          { perm: 'overview', id: 'nav-overview', group: 'মডিউল ও ভিউ', label: 'ড্যাশবোর্ড ওভারভিউ (Overview)', keywords: 'dashboard home overview', icon: LayoutDashboard, run: () => onNavigate?.('overview') },
          { perm: 'pos', id: 'nav-pos', group: 'মডিউল ও ভিউ', label: 'POS সেলস টার্মিনাল', keywords: 'pos sell sale billing', icon: ShoppingCart, run: () => onNavigate?.('pos') },
          { perm: 'inventory', id: 'nav-inventory', group: 'মডিউল ও ভিউ', label: 'ইনভেন্টরি ও স্টক তালিকা', keywords: 'inventory stock products', icon: Package, run: () => onNavigate?.('inventory') },
          { customCheck: () => canManageProducts(activeUser, isPinAuthorized), id: 'nav-add-product', group: 'কুইক অ্যাকশন', label: 'নতুন পণ্য যোগ করুন', keywords: 'add product new', icon: PlusCircle, run: () => onOpenModal?.('addProduct') },
          { perm: 'orders', id: 'nav-orders', group: 'মডিউল ও ভিউ', label: 'অর্ডার ম্যানেজমেন্ট (Orders)', keywords: 'orders courier steadfast', icon: Truck, run: () => onNavigate?.('orders') },
          { perm: 'expenses', id: 'nav-expenses', group: 'মডিউল ও ভিউ', label: 'খরচ ও ক্যাশ বুক (Expenses)', keywords: 'expense khata cash', icon: Receipt, run: () => onOpenModal?.('expenses') },
          { perm: 'wholesale', id: 'nav-wholesale', group: 'মডিউল ও ভিউ', label: 'পাইকারি বিক্রয় ও ডিলার হাব (Wholesale)', keywords: 'wholesale dealer party challan b2b paikari', icon: Building2, run: () => onNavigate?.('wholesale') },
          { perm: 'customer_ledger', id: 'nav-ledger', group: 'মডিউল ও ভিউ', label: 'গ্রাহক বকেয়া খাতা (Ledger)', keywords: 'due baki ledger customer', icon: BookOpen, run: () => onOpenModal?.('ledger') },
          { perm: 'bank', id: 'nav-bank', group: 'মডিউল ও ভিউ', label: 'ব্যাংক ও MFS ম্যানেজমেন্ট', keywords: 'bank bkash nagad account', icon: Landmark, run: () => onOpenModal?.('bank') },
          { perm: 'tailoring', id: 'nav-tailor', group: 'মডিউল ও ভিউ', label: 'টেইলারিং ও মাপ', keywords: 'tailor stitching cut', icon: Scissors, run: () => onOpenModal?.('tailoring') },
          { perm: 'analytics', id: 'nav-analytics', group: 'মডিউল ও ভিউ', label: 'বিক্রয় ও লাভ-ক্ষতি রিপোর্ট (P&L)', keywords: 'analytics report profit pnl', icon: BarChart3, run: () => onNavigate?.('analytics') },
          { perm: 'settings', id: 'nav-settings', group: 'মডিউল ও ভিউ', label: 'সিস্টেম সেটিংস ও গুগল শিট', keywords: 'settings config sheet store', icon: Settings, run: () => onNavigate?.('settings') },
        ].filter((c) => {
          if (!activeUser) return isTrueAdmin;
          if (typeof c.customCheck === 'function') return c.customCheck();
          return canAccessView(activeUser, c.perm, isPinAuthorized);
        })
      : [
          { id: 'nav-pos-cust', group: 'মডিউল ও ভিউ', label: 'পণ্য ক্যাটালগ দেখুন', keywords: 'catalog shop products', icon: ShoppingCart, run: () => onNavigate?.('pos') },
        ];

    const baseActions = [
      ...staffCommands,
      { id: 'act-sync', group: 'কুইক অ্যাকশন', label: 'গুগল শিট ডাটা সিঙ্ক করুন (Sync Now)', keywords: 'sync refresh cloud', icon: RefreshCw, run: () => onSync?.() },
      {
        id: 'act-theme',
        group: 'কুইক অ্যাকশন',
        label: isDark ? 'লাইট থিম চালু করুন (Light Mode)' : 'ডার্ক থিম চালু করুন (Dark Mode)',
        keywords: 'theme dark light mode',
        icon: isDark ? Sun : Moon,
        run: () => onToggleTheme?.(),
      },
    ];

    const filteredActions = q
      ? baseActions.filter(
          (a) => a.label.toLowerCase().includes(q) || a.keywords.toLowerCase().includes(q)
        )
      : baseActions;

    const matchedProducts =
      q.length >= 1
        ? (Array.isArray(products) ? products : [])
            .filter(
              (p) =>
                String(p.ProductName || '').toLowerCase().includes(q) ||
                String(p.Barcode || '').toLowerCase().includes(q) ||
                String(p.ProductID || '').toLowerCase().includes(q)
            )
            .slice(0, 6)
            .map((prod) => ({
              id: `prod-${prod.ProductID}`,
              group: 'পণ্যসমূহ',
              label: prod.ProductName,
              sub: `${prod.ProductID}${prod.Barcode ? ` • #${prod.Barcode}` : ''} • স্টক: ${prod.StockQuantity ?? 0}`,
              right: `${currencySymbol}${Number(prod.SellingPrice || 0).toLocaleString('en-IN')}`,
              icon: Package,
              run: () => {
                onNavigate?.('pos');
                onAddToCart?.(prod);
              },
            }))
        : [];

    const matchedInvoices =
      canSeeInvoices && q.length >= 1
        ? (Array.isArray(salesHistory) ? salesHistory : [])
            .filter(
              (s) =>
                String(s.InvoiceNo || s.SaleID || '').toLowerCase().includes(q) ||
                String(s.CustomerName || '').toLowerCase().includes(q) ||
                String(s.CustomerPhone || '').toLowerCase().includes(q)
            )
            .slice(0, 5)
            .map((sale) => ({
              id: `inv-${sale.InvoiceNo || sale.SaleID}`,
              group: 'ইনভয়েস / বিক্রয়',
              label: `${sale.InvoiceNo || sale.SaleID} — ${sale.CustomerName || 'Walk-in'}`,
              sub: sale.CustomerPhone || 'ক্যাশ কাউন্টার',
              right: `${currencySymbol}${Number(sale.TotalAmount || 0).toLocaleString('en-IN')}`,
              icon: FileText,
              run: () => onSelectInvoice?.(sale.InvoiceNo || sale.SaleID),
            }))
        : [];

    return [...filteredActions, ...matchedProducts, ...matchedInvoices];
  }, [query, isAdmin, activeUser, isPinAuthorized, isDark, products, salesHistory, currencySymbol, onNavigate, onOpenModal, onSync, onToggleTheme, onAddToCart, onSelectInvoice]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (commands.length > 0 ? (prev + 1) % commands.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (commands.length > 0 ? (prev - 1 + commands.length) % commands.length : 0));
    } else if (e.key === 'Enter' && commands[activeIndex]) {
      e.preventDefault();
      commands[activeIndex].run();
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-neutral-900/50 backdrop-blur-[2px] flex items-start justify-center pt-14 sm:pt-24 px-3 sm:px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
    >
      <div className="w-full max-w-xl bg-white border border-zinc-300/90 rounded-lg overflow-hidden flex flex-col max-h-[75dvh]">
        {/* সার্চ ইনপুট হেডার */}
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-neutral-200/80 bg-[#FAFAFA]">
          <Search className="w-4 h-4 text-[#737373] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            aria-label="মডিউল, পণ্য, বারকোড বা ইনভয়েস খুঁজুন"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="মডিউল, পণ্য, বারকোড বা ইনভয়েস খুঁজুন..."
            className="flex-1 bg-transparent text-sm text-[#111111] placeholder-[#737373] focus:outline-none min-h-[44px] sm:min-h-[36px]"
          />
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-[#737373] bg-white border border-neutral-200 rounded">
            ESC
          </kbd>
          <button
            type="button"
            onClick={onClose}
            aria-label="কমান্ড প্যালেট বন্ধ করুন"
            className="min-w-[44px] sm:min-w-[36px] min-h-[44px] sm:min-h-[36px] flex items-center justify-center rounded-md text-[#737373] hover:text-[#111111] hover:bg-neutral-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ফলাফল তালিকা */}
        <div className="overflow-y-auto p-1.5 divide-y divide-neutral-100">
          {commands.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#737373]">
              &quot;{query}&quot; এর সাথে কোনো কমান্ড, পণ্য বা ইনভয়েস মেলেনি।
            </div>
          ) : (
            commands.map((cmd, idx) => {
              const IconComp = cmd.icon || ArrowRight;
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    cmd.run();
                    onClose();
                  }}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-md flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#0F172A] text-white' : 'text-[#111111] hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <IconComp className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-[#525252]'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{cmd.label}</div>
                      {cmd.sub && (
                        <div className={`text-[10.5px] font-mono truncate ${isSelected ? 'text-neutral-300' : 'text-[#737373]'}`}>
                          {cmd.sub}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {cmd.right && (
                      <span className={`text-xs font-mono tabular-nums font-semibold ${isSelected ? 'text-emerald-300' : 'text-[#15803D]'}`}>
                        {cmd.right}
                      </span>
                    )}
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border ${isSelected ? 'border-white/20 text-neutral-200' : 'border-neutral-200 text-[#737373] bg-[#FAFAFA]'}`}>
                      {cmd.group}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
