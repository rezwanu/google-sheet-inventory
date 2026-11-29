import { lazy } from 'react';

const RELOAD_STORAGE_KEY = 'pos_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15000;

export function isChunkLoadError(error) {
  const msg = String(error?.message || error || '').toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('chunkloaderror') ||
    msg.includes('loading chunk')
  );
}

/**
 * React.lazy() র‍্যাপার যা ডিপ্লয়মেন্টের কারণে পুরোনো চাঙ্ক না পেলে
 * স্বয়ংক্রিয়ভাবে ক্যাশ পরিষ্কার করে ১ বার সেফ রিলোড করে (পুরোনো localStorage ডাটা অক্ষুণ্ণ রেখে)
 */
export default function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        try {
          const lastReload = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || 0);
          const now = Date.now();
          if (!lastReload || now - lastReload > RELOAD_COOLDOWN_MS) {
            sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            }
            window.location.reload();
            return new Promise(() => {});
          }
        } catch {}
      }
      throw error;
    }
  });
}
