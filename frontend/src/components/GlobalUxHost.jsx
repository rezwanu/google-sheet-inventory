import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X, RotateCcw } from 'lucide-react';
import { subscribeUxEvents } from '../utils/uxFeedback';
import ConfirmDialog from './ui/ConfirmDialog';
import PromptDialog from './ui/PromptDialog';

/**
 * GlobalUxHost - স্ট্যাকড টোস্ট কিউ (max 3, Undo ও aria-live সহ) + গ্লোবাল Confirm & Prompt ডায়ালগ হোস্ট
 */
export default function GlobalUxHost({ externalToast = null, onClearExternalToast }) {
  const [toasts, setToasts] = useState([]);
  const [confirmRequest, setConfirmRequest] = useState(null);
  const [promptRequest, setPromptRequest] = useState(null);
  const timersRef = useRef(new Map());

  const removeToast = (id) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const enqueueToast = (item) => {
    const id = item.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const duration = item.duration || 4000;
    setToasts((prev) => {
      const next = [...prev, { ...item, id, duration }];
      if (next.length > 3) {
        const dropped = next.shift();
        if (dropped && timersRef.current.has(dropped.id)) {
          clearTimeout(timersRef.current.get(dropped.id));
          timersRef.current.delete(dropped.id);
        }
      }
      return next;
    });
    const timer = setTimeout(() => removeToast(id), duration);
    timersRef.current.set(id, timer);
  };

  useEffect(() => {
    const unsub = subscribeUxEvents((event) => {
      if (event.kind === 'TOAST') {
        enqueueToast(event);
      } else if (event.kind === 'CONFIRM') {
        setConfirmRequest(event);
      } else if (event.kind === 'PROMPT') {
        setPromptRequest(event);
      }
    });
    return () => {
      unsub();
      timersRef.current.forEach((timer) => clearTimeout(timer));
      timersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!externalToast || !externalToast.message) return;
    enqueueToast({
      id: externalToast.id || `ext-${Date.now()}`,
      message: externalToast.message,
      type: externalToast.type || 'success',
      duration: externalToast.duration || (externalToast.onAction ? 5000 : 3800),
      actionLabel: externalToast.actionLabel || '',
      onAction: externalToast.onAction || null,
    });
    if (onClearExternalToast) onClearExternalToast();
  }, [externalToast]);

  const pauseToastTimer = (id) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
  };

  const resumeToastTimer = (toast) => {
    if (timersRef.current.has(toast.id)) return;
    const timer = setTimeout(() => removeToast(toast.id), Math.min(2500, toast.duration || 3000));
    timersRef.current.set(toast.id, timer);
  };

  return (
    <>
      {/* Stacked Toast Queue with aria-live */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-4 right-4 z-[140] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none no-print"
      >
        {toasts.map((t) => {
          const isErr = t.type === 'error';
          const isWarn = t.type === 'warning';
          const isInfo = t.type === 'info';
          const Icon = isErr ? AlertCircle : isWarn ? AlertTriangle : isInfo ? Info : CheckCircle2;

          return (
            <div
              key={t.id}
              role="status"
              onMouseEnter={() => pauseToastTimer(t.id)}
              onMouseLeave={() => resumeToastTimer(t)}
              className={`pointer-events-auto px-3.5 py-2.5 rounded-md border text-xs font-medium flex items-center justify-between gap-2.5 text-white ${
                isErr
                  ? 'bg-[#B91C1C] border-red-900/40'
                  : isWarn
                  ? 'bg-[#B45309] border-amber-900/40'
                  : isInfo
                  ? 'bg-[#1E293B] border-slate-700'
                  : 'bg-[#0F172A] border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-snug break-words">{t.message}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {t.actionLabel && t.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      const fn = t.onAction;
                      removeToast(t.id);
                      fn();
                    }}
                    className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.actionLabel}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeToast(t.id)}
                  aria-label="নোটিফিকেশন বন্ধ করুন"
                  title="বন্ধ করুন"
                  className="p-1 rounded hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Global Promise-based ConfirmDialog */}
      <ConfirmDialog
        isOpen={Boolean(confirmRequest)}
        title={confirmRequest?.title}
        message={confirmRequest?.message}
        confirmLabel={confirmRequest?.confirmLabel}
        cancelLabel={confirmRequest?.cancelLabel}
        isDestructive={Boolean(confirmRequest?.isDestructive)}
        onClose={() => {
          const req = confirmRequest;
          setConfirmRequest(null);
          if (req?.resolve) req.resolve(false);
        }}
        onConfirm={() => {
          const req = confirmRequest;
          setConfirmRequest(null);
          if (req?.resolve) req.resolve(true);
        }}
      />

      {/* Global Promise-based PromptDialog */}
      <PromptDialog
        isOpen={Boolean(promptRequest)}
        title={promptRequest?.title}
        message={promptRequest?.message}
        label={promptRequest?.label}
        placeholder={promptRequest?.placeholder}
        defaultValue={promptRequest?.defaultValue}
        inputType={promptRequest?.inputType}
        confirmLabel={promptRequest?.confirmLabel}
        cancelLabel={promptRequest?.cancelLabel}
        required={promptRequest?.required}
        onClose={() => {
          const req = promptRequest;
          setPromptRequest(null);
          if (req?.resolve) req.resolve(null);
        }}
        onSubmit={(val) => {
          const req = promptRequest;
          setPromptRequest(null);
          if (req?.resolve) req.resolve(val);
        }}
      />
    </>
  );
}
