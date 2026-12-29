/* MaterialKu — service worker.
   Shell aplikasi: cache-first (instan, bisa dibuka tanpa sinyal). API Apps Script: selalu lewat jaringan (tidak pernah di-cache).
   Pustaka CDN & font: stale-while-revalidate. Naikkan VERSI setiap rilis agar perangkat memuat berkas baru. */
const VERSI = 'mk-1.2.5';
const SHELL = [
  './', 'index.html', 'verifikasi.html', 'manifest.webmanifest', 'css/app.css?v=1.2.5',
  'js/config.js?v=1.2.5', 'js/core.js?v=1.2.5', 'js/api.js?v=1.2.5', 'js/struk.js?v=1.2.5', 'js/demo-foto.js?v=1.2.5', 'js/demo.js?v=1.2.5', 'js/app.js?v=1.2.5', 'js/export.js?v=1.2.5',
  'js/pages/dashboard.js?v=1.2.5', 'js/pages/kasir.js?v=1.2.5', 'js/pages/penjualan.js?v=1.2.5', 'js/pages/barang.js?v=1.2.5', 'js/pages/pembelian.js?v=1.2.5',
  'js/pages/hutang.js?v=1.2.5', 'js/pages/kontak.js?v=1.2.5', 'js/pages/keuangan.js?v=1.2.5', 'js/pages/laporan.js?v=1.2.5', 'js/pages/langganan.js?v=1.2.5',
  'js/pages/pengaturan.js?v=1.2.5', 'js/pages/sa.js?v=1.2.5',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x.startsWith('mk-')).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // API & berkas Google: jangan pernah dicache
  if (/(^|\.)google(usercontent)?\.com$/.test(url.hostname) && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;

  if (url.origin === location.origin) {
    // config.js: jaringan dulu (agar GAS_URL baru langsung terpakai), cadangan cache
    if (url.pathname.endsWith('/js/config.js')) {
      e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VERSI).then(x => x.put(req, c)); return r; }).catch(() => caches.match(req, { ignoreSearch: true })));
      return;
    }
    // Halaman kebijakan privasi: selalu dari jaringan (bukan shell aplikasi)
    if (url.pathname.endsWith('/privasi.html')) return;
    // Navigasi halaman: shell dari cache
    if (req.mode === 'navigate') {
      e.respondWith(caches.match(url.pathname.endsWith('verifikasi.html') ? 'verifikasi.html' : 'index.html').then(r => r || fetch(req)).catch(() => fetch(req)));
      return;
    }
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(VERSI).then(x => x.put(req, c)); }
      return res;
    })));
    return;
  }

  // CDN (jsdelivr, font): stale-while-revalidate
  if (/cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
    e.respondWith(caches.open(VERSI + '-cdn').then(async c => {
      const lama = await c.match(req);
      const baru = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => lama);
      return lama || baru;
    }));
  }
});
