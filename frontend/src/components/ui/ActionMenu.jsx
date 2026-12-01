import React, { useState, useRef, useEffect } from 'react';
import { MoreVertical } from 'lucide-react';

/**
 * ActionMenu - টেবিল রো ও কার্ডের সেকেন্ডারি অ্যাকশনের জন্য Three-dot (...) ওভারফ্লো মেনু
 */
export default function ActionMenu({
  items = [],
  label = 'আরও অপশন',
  align = 'right',
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  const visibleItems = (Array.isArray(items) ? items : []).filter((it) => it && !it.hidden);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (visibleItems.length === 0) return null;

  return (
    <div
      ref={menuRef}
      className="relative inline-block text-left"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={label}
        title={label}
        aria-expanded={open}
        aria-haspopup="menu"
        className="min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-md border border-neutral-200/80 bg-white text-[#525252] hover:text-[#111111] hover:bg-[#F5F5F5] transition-colors cursor-pointer"
      >
        <MoreVertical className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-1 w-44 bg-white border border-neutral-200/80 rounded-md py-1 z-50`}
        >
          {visibleItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id || idx}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setOpen(false);
                  if (typeof item.onClick === 'function') item.onClick();
                }}
                className={`w-full px-3 py-2 text-left text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  item.destructive
                    ? 'text-[#B91C1C] hover:bg-red-50'
                    : 'text-[#111111] hover:bg-[#F5F5F5]'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
