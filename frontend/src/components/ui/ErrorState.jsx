import React from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';

/**
 * ErrorState - ডেডিকেটেড API / নেটওয়ার্ক এরর স্টেট ও ১-ক্লিক রিট্রাই বাটন
 */
export default function ErrorState({
  title = 'সার্ভার থেকে তথ্য লোড করা যায়নি',
  description = 'ইন্টারনেট সংযোগ অথবা Google Apps Script URL যাচাই করে পুনরায় চেষ্টা করুন।',
  retryLabel = 'পুনরায় চেষ্টা করুন',
  onRetry = null,
  compact = false,
}) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center text-center bg-white border border-red-200/80 rounded-lg ${
        compact ? 'py-6 px-4' : 'py-12 px-6'
      }`}
    >
      <div className="w-10 h-10 rounded-md bg-red-50 border border-red-200/80 flex items-center justify-center text-[#B91C1C] mb-3">
        <WifiOff className="w-5 h-5 stroke-[1.75]" />
      </div>
      <h3 className="text-sm font-semibold font-heading tracking-tight text-[#111111]">
        {title}
      </h3>
      {description && (
        <p className="text-xs text-[#525252] mt-1 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {typeof onRetry === 'function' && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-[44px] md:min-h-[36px] px-4 py-2 bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-medium rounded-md inline-flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
