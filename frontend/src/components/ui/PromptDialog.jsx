import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X } from 'lucide-react';

/**
 * PromptDialog - নেটিভ window.prompt()-এর আধুনিক ও নিরাপদ বিকল্প
 */
export default function PromptDialog({
  isOpen = false,
  onClose,
  onSubmit,
  title = 'তথ্য প্রদান করুন',
  message = '',
  label = 'বিবরণ',
  placeholder = '',
  defaultValue = '',
  inputType = 'text',
  confirmLabel = 'নিশ্চিত করুন',
  cancelLabel = 'বাতিল',
  required = true,
}) {
  const [value, setValue] = useState(defaultValue || '');
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setValue(defaultValue !== undefined ? String(defaultValue) : '');
    setError('');
    const t = setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select?.();
    }, 40);
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        if (onClose) onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen, defaultValue, onClose]);

  if (!isOpen) return null;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    const trimmed = String(value || '').trim();
    if (required && !trimmed) {
      setError('অনুগ্রহ করে প্রয়োজনীয় তথ্য লিখুন।');
      inputRef.current?.focus();
      return;
    }
    if (onSubmit) onSubmit(value);
  };

  return (
    <div
      className="fixed inset-0 z-[135] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-neutral-950/40 backdrop-blur-[2px]"
        onClick={() => onClose && onClose()}
        aria-hidden="true"
      />
      <form
        onSubmit={handleFormSubmit}
        className="relative z-10 w-full max-w-md bg-white border border-neutral-200/80 rounded-lg overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-neutral-200/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-neutral-100 border border-neutral-200/80 text-[#0F172A] flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold font-heading tracking-tight text-[#111111]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ডায়ালগ বন্ধ করুন"
            title="বন্ধ করুন (Esc)"
            className="min-w-[44px] min-h-[44px] md:min-w-[36px] md:min-h-[36px] flex items-center justify-center rounded-md text-[#525252] hover:text-[#111111] hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {message && (
            <p className="text-xs text-[#525252] leading-relaxed whitespace-pre-line">
              {message}
            </p>
          )}
          <div>
            <label
              htmlFor="ux-prompt-dialog-input"
              className="block text-xs font-medium text-[#111111] mb-1.5"
            >
              {label}
              {required && <span className="text-[#B91C1C] ml-0.5">*</span>}
            </label>
            <input
              id="ux-prompt-dialog-input"
              ref={inputRef}
              type={inputType}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError('');
              }}
              placeholder={placeholder}
              className={`w-full min-h-[44px] px-3 py-2 text-xs bg-white border rounded-md text-[#111111] focus:outline-none ${
                error
                  ? 'border-[#B91C1C] focus:border-[#B91C1C]'
                  : 'border-neutral-200/80 focus:border-[#0F172A]'
              }`}
            />
            {error && (
              <p className="mt-1 text-[11px] font-medium text-[#B91C1C]" role="alert">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#FAFAFA] border-t border-neutral-200/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] md:min-h-[36px] px-4 py-1.5 text-xs font-medium text-[#111111] bg-white border border-neutral-200/80 hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            className="min-h-[44px] md:min-h-[36px] px-4 py-1.5 text-xs font-medium text-white bg-[#0F172A] hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
