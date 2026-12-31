/* MaterialKu — service worker.
   Shell aplikasi: cache-first (instan, bisa dibuka tanpa sinyal). Server (Supabase / Apps Script): selalu lewat jaringan.
   Foto barang & faktur di Supabase Storage: cache-first (nama berkas selalu baru tiap unggah), paling banyak 600 foto.
   Pustaka CDN (jsDelivr, SheetJS) & font: stale-while-revalidate. Naikkan VERSI setiap rilis agar perangkat memuat berkas baru. */
const VERSI = 'mk-2.3.1', FOTO = 'mk-foto', MAKS_FOTO = 600;
const SHELL = [
  './', 'index.html', 'verifikasi.html', 'manifest.webmanifest', 'css/app.css?v=2.3.1',
  'js/config.js?v=2.3.1', 'js/core.js?v=2.3.1', 'js/api.js?v=2.3.1', 'js/struk.js?v=2.3.1', 'js/demo-foto.js?v=2.3.1', 'js/demo.js?v=2.3.1', 'js/app.js?v=2.3.1', 'js/export.js?v=2.3.1',
  'js/pages/dashboard.js?v=2.3.1', 'js/pages/kasir.js?v=2.3.1', 'js/pages/penjualan.js?v=2.3.1', 'js/pages/barang.js?v=2.3.1', 'js/pages/pembelian.js?v=2.3.1',
  'js/pages/hutang.js?v=2.3.1', 'js/pages/kontak.js?v=2.3.1', 'js/pages/keuangan.js?v=2.3.1', 'js/pages/laporan.js?v=2.3.1', 'js/pages/langganan.js?v=2.3.1',
  'js/pages/pengaturan.js?v=2.3.1', 'js/pages/sa.js?v=2.3.1', 'js/pages/tutorial.js?v=2.3.1',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSI && x !== FOTO && x.startsWith('mk-')).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // API & berkas Google: jangan pernah dicache
  if (/(^|\.)google(usercontent)?\.com$/.test(url.hostname) && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  // Foto publik di Supabase Storage: simpan di perangkat
  if (url.pathname.includes('/storage/v1/object/public/materialku-')) { e.respondWith(ambilFoto(req)); return; }
  // Server Supabase lainnya (fungsi, tautan berkas sementara): selalu lewat jaringan
  if (/\/(functions|storage|rest|auth)\/v1\//.test(url.pathname) && url.origin !== location.origin) return;

  if (url.origin === location.origin) {
    // config.js: jaringan dulu (agar alamat server baru langsung terpakai), cadangan cache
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
  if (/cdn\.jsdelivr\.net|cdn\.sheetjs\.com|fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) {
    e.respondWith(caches.open(VERSI + '-cdn').then(async c => {
      const lama = await c.match(req);
      const baru = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => lama);
      return lama || baru;
    }));
  }
});

/* Foto: ambil dari simpanan perangkat; bila belum ada, unduh (mode CORS agar tidak memakan kuota penyimpanan) lalu simpan */
async function ambilFoto(req) {
  const c = await caches.open(FOTO), ada = await c.match(req.url);
  if (ada) return ada;
  let res;
  try { res = await fetch(req.url, { mode: 'cors', credentials: 'omit' }); } catch (e) { return fetch(req); }
  if (res.ok) { c.put(req.url, res.clone()).then(() => rapikanFoto(c)).catch(() => { }); }
  return res;
}
let merapikan = false;
async function rapikanFoto(c) {
  if (merapikan) return; merapikan = true;
  try { const k = await c.keys(); for (let i = 0; i < k.length - MAKS_FOTO; i++) await c.delete(k[i]); } finally { merapikan = false; }
}
