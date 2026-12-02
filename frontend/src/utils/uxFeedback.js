import { useEffect } from 'react';

const listeners = new Set();

function emit(event) {
  listeners.forEach((fn) => {
    try {
      fn(event);
    } catch (e) {
      console.error('uxFeedback listener error:', e);
    }
  });
}

export function subscribeUxEvents(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * নন-ব্লকিং টোস্ট নোটিফিকেশন (স্ট্যাকড কিউ + ঐচ্ছিক Undo বাটন)
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} type
 * @param {{ duration?: number, actionLabel?: string, onAction?: Function }} options
 */
export function notifyToast(message, type = 'success', options = {}) {
  if (!message) return;
  emit({
    kind: 'TOAST',
    id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message: String(message),
    type,
    duration: typeof options.duration === 'number' ? options.duration : options.onAction ? 5000 : 4000,
    actionLabel: options.actionLabel || '',
    onAction: typeof options.onAction === 'function' ? options.onAction : null,
  });
}

/**
 * প্রমিজ-ভিত্তিক কনফার্মেশন ডায়ালগ (নেটিভ window.confirm()-এর পরিবর্তে)
 * @returns {Promise<boolean>}
 */
export function askConfirm(options = {}) {
  const opts = typeof options === 'string' ? { message: options } : options;
  return new Promise((resolve) => {
    emit({
      kind: 'CONFIRM',
      title: opts.title || 'নিশ্চিত করুন',
      message: opts.message || 'আপনি কি নিশ্চিতভাবে এই কাজটি করতে চান?',
      confirmLabel: opts.confirmLabel || 'নিশ্চিত করুন',
      cancelLabel: opts.cancelLabel || 'বাতিল',
      isDestructive: Boolean(opts.isDestructive),
      resolve,
    });
  });
}

/**
 * প্রমিজ-ভিত্তিক ইনপুট প্রম্পট ডায়ালগ (নেটিভ window.prompt()-এর পরিবর্তে)
 * @returns {Promise<string|null>}
 */
export function askPrompt(options = {}) {
  const opts = typeof options === 'string' ? { message: options } : options;
  return new Promise((resolve) => {
    emit({
      kind: 'PROMPT',
      title: opts.title || 'তথ্য প্রদান করুন',
      message: opts.message || '',
      label: opts.label || 'বিবরণ',
      placeholder: opts.placeholder || '',
      defaultValue: opts.defaultValue !== undefined ? String(opts.defaultValue) : '',
      inputType: opts.inputType || 'text',
      confirmLabel: opts.confirmLabel || 'নিশ্চিত করুন',
      cancelLabel: opts.cancelLabel || 'বাতিল',
      required: opts.required !== false,
      resolve,
    });
  });
}

/**
 * কারিগরি ত্রুটি (Network / JSON / HTTP / Storage) কে সহজ মানুষ-বোধ্য বাংলা বার্তায় রূপান্তর করে (Nielsen Heuristic #9)
 */
export function getFriendlyErrorMessage(err, fallback = 'কাজটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।') {
  const raw = typeof err === 'string' ? err : err?.message || '';
  const msg = String(raw || '').trim();
  if (!msg) return fallback;

  // যদি ইতিমধ্যে বাংলায় ডোমেইন-ভিত্তিক বার্তা থাকে
  if (/[\u0980-\u09FF]/.test(msg) && !/error|exception|undefined|null/i.test(msg)) {
    return msg;
  }

  const lower = msg.toLowerCase();
  if (lower.includes('failed to fetch') || lower.includes('network') || lower.includes('offline') || lower.includes('err_internet')) {
    return 'ইন্টারনেট বা সার্ভারের সাথে সংযোগ পাওয়া যায়নি। নেটওয়ার্ক যাচাই করে আবার চেষ্টা করুন।';
  }
  if (lower.includes('timeout') || lower.includes('abort')) {
    return 'সার্ভার থেকে সাড়া পেতে বেশি সময় লেগেছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
  if (lower.includes('json') || lower.includes('unexpected token')) {
    return 'সার্ভারের তথ্যে অসঙ্গতি পাওয়া গেছে। গুগল শিট API URL বা স্ক্রিপ্ট সেটআপ যাচাই করুন।';
  }
  if (lower.includes('quota') || lower.includes('storage')) {
    return 'ডিভাইসের লোকাল স্টোরেজ পূর্ণ হয়ে গেছে। অনুগ্রহ করে পুরনো ডাটা ব্যাকআপ নিয়ে জায়গা খালি করুন।';
  }
  if (lower.includes('401') || lower.includes('403') || lower.includes('permission') || lower.includes('unauthorized')) {
    return 'এই কাজের জন্য আপনার অনুমতি বা অনুমোদন বৈধ নয়। অনুগ্রহ করে অ্যাডমিন পিন বা পারমিশন যাচাই করুন।';
  }
  if (lower.includes('404') || lower.includes('not found')) {
    return 'অনুরোধকৃত তথ্য বা লিংকটি খুঁজে পাওয়া যায়নি।';
  }
  return fallback;
}

/**
 * অসংরক্ষিত ফর্মের ডেটা হারানো রোধে ব্রাউজার রিফ্রেশ/ক্লোজ গার্ড হুক
 */
export function useUnsavedChangesGuard(isDirty = false) {
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
}
