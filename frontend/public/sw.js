/* Enterprise POS & Inventory PWA Service Worker (v2)
 * - শুধুমাত্র বৈধ স্ট্যাটিক অ্যাপ শেল ও ফন্ট/JS/CSS অ্যাসেট ক্যাশ করে
 * - কখনোই undefined রিটার্ন করে না (TypeError: Failed to convert value to 'Response' প্রতিরোধে)
 * - Google Apps Script, বহিরাগত API বা non-GET রিকোয়েস্ট সম্পূর্ণ বাইপাস করে
 */
const CACHE_NAME = 'enterprise-pos-shell-v2';

const CORE_SHELL_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
];

function isValidCacheableResponse(request, response) {
  if (!response || !response.ok || response.status !== 200 || response.type !== 'basic') {
    return false;
  }
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const pathname = new URL(request.url).pathname.toLowerCase();

  // কখনোই .js/.css/.svg/.webmanifest ফাইলের জন্য HTML fallback পেজ ক্যাশ করবেন না
  if (
    /\.(js|mjs|css|svg|png|jpg|jpeg|webp|woff2?|webmanifest)$/.test(pathname) &&
    contentType.includes('text/html')
  ) {
    return false;
  }
  return true;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        CORE_SHELL_URLS.map((url) =>
          fetch(url, { cache: 'no-cache' }).then((res) => {
            if (res && res.ok) return cache.put(url, res);
            return null;
          })
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // শুধুমাত্র same-origin HTTP(S) রিকোয়েস্ট হ্যান্ডেল করুন; Google Apps Script বা বহিরাগত API বাইপাস করুন
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.origin !== self.location.origin ||
    url.hostname.includes('script.google.com') ||
    url.hostname.includes('googleusercontent.com')
  ) {
    return;
  }

  // ১. নেভিগেশন (HTML): Network-first (নতুন ডিপ্লয়মেন্ট সবসময় ফ্রেশ index.html পাবে)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(async () => {
          return (
            (await caches.match('./index.html')) ||
            (await caches.match('./')) ||
            Response.error()
          );
        })
    );
    return;
  }

  // ২. Vite হ্যাশড JS/CSS চাঙ্ক (/assets/*): Network-first with cache fallback
  // (কখনোই undefined রিটার্ন করবে না)
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (isValidCacheableResponse(request, response)) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || Response.error();
        })
    );
    return;
  }

  // ৩. অন্যান্য স্ট্যাটিক অ্যাসেট (icon.svg, manifest.webmanifest ইত্যাদি): Cache-first + background revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        fetch(request)
          .then((res) => {
            if (isValidCacheableResponse(request, res)) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
          })
          .catch(() => {});
        return cached;
      }

      return fetch(request)
        .then((res) => {
          if (isValidCacheableResponse(request, res)) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => Response.error());
    })
  );
});
