import React from 'react';
import { AlertCircle } from 'lucide-react';

/**
 * ইনলাইন ফিল্ড ভ্যালিডেশন এরর কম্পোনেন্ট (UX Phase 4 & Nielsen Heuristic #9)
 */
export default function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1 text-[11px] font-medium text-[#B91C1C] flex items-center gap-1 leading-snug"
    >
      <AlertCircle className="w-3 h-3 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
