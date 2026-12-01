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
