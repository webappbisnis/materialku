/* MaterialKu — utilitas inti: DOM, format, ikon, penyimpanan lokal, modal, toast, tabel, grafik SVG */
'use strict';
window.MK = window.MK || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const debounce = (fn, ms = 200) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const num = v => { if (typeof v === 'number') return isFinite(v) ? v : 0; const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const bulat = (n, d = 0) => { const f = Math.pow(10, d); return Math.round(num(n) * f) / f; };

/* ---------- Format ---------- */
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const F = {
  angka: (n, d = 3) => Number(num(n)).toLocaleString('id-ID', { maximumFractionDigits: d }),
  rp: n => (num(n) < 0 ? '-Rp ' : 'Rp ') + Math.abs(Math.round(num(n))).toLocaleString('id-ID'),
  rpS: n => {
    const v = Math.abs(num(n)), s = num(n) < 0 ? '-' : '';
    if (v >= 1e9) return s + (v / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M';
    if (v >= 1e6) return s + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
    if (v >= 1e3) return s + (v / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 0 }) + ' rb';
    return s + Math.round(v);
  },
  tgl: s => { s = String(s || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '-'; const [y, m, d] = s.split('-'); return +d + ' ' + BLN[+m - 1] + ' ' + y; },
  tglS: s => { s = String(s || '').slice(0, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '-'; const [, m, d] = s.split('-'); return +d + ' ' + BLN[+m - 1]; },
  jam: s => { const m = String(s || '').match(/(\d{2}):(\d{2})/); return m ? m[1] + '.' + m[2] : ''; },
  tglJam: s => s ? F.tgl(s) + (F.jam(String(s).slice(10)) ? ' ' + F.jam(String(s).slice(10)) : '') : '-',
  periode: p => { const m = String(p || '').match(/^(\d{4})-(\d{2})$/); return m ? BULAN[+m[2] - 1] + ' ' + m[1] : (p || '-'); },
  hp: s => String(s || '').replace(/^62/, '0').replace(/^8/, '08'),   // 8xxx = 0 di depan hilang di Sheets
  inisial: s => String(s || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'
};
const pad2 = n => String(n).padStart(2, '0');
const tglLokal = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const hariIni = () => tglLokal(new Date());
const tambahHari = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return tglLokal(d); };
const sekarangStr = () => { const d = new Date(); return tglLokal(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); };
const awalBulan = (s = hariIni()) => s.slice(0, 8) + '01';
const akhirBulan = (s = hariIni()) => { const d = new Date(s.slice(0, 7) + '-01T00:00:00'); d.setMonth(d.getMonth() + 1); d.setDate(0); return tglLokal(d); };
const hp62 = s => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); else if (d.startsWith('8')) d = '62' + d; return d; };
const unpack = p => !p || !p.h ? (Array.isArray(p) ? p : []) : p.r.map(r => { const o = {}; p.h.forEach((k, i) => o[k] = r[i]); return o; });
const warnaDari = s => { const W = ['#E8E2F6', '#DCEEE8', '#F3E8DF', '#E2ECF8', '#EEF3CC', '#F6E1E7', '#E3F1F4']; let h = 0; String(s || '').split('').forEach(c => h = (h * 31 + c.charCodeAt(0)) >>> 0); return W[h % W.length]; };

/* ---------- Ikon (gaya garis 24px) ---------- */
const IKON = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3h2.6l2.4 12.2a1.5 1.5 0 0 0 1.5 1.2h8.9a1.5 1.5 0 0 0 1.5-1.1L21.5 7H6"/>',
  receipt: '<path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  truck: '<path d="M2 6h11v10H2z"/><path d="M13 9h4.5l3.5 3.5V16h-8"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14a6 6 0 0 1 3.5 6"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15v3M11 10v8M15 12v6M19 6v12"/>',
  card: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', right: '<path d="m9 18 6-6-6-6"/>', left: '<path d="m15 18-6-6 6-6"/>', down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  store: '<path d="M3 9 4.5 4h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9"/><path d="M10 21v-5h4v5"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M17.9 17.9A10 10 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5.1-5.9M9.9 5.2A9 9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M2 2l20 20"/>',
  wifioff: '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2.1-1.6"/><path d="M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 11 5"/><path d="M12 20h.01"/>',
  cloud: '<path d="M17.5 19H8a6 6 0 1 1 5.7-7.9A4.5 4.5 0 1 1 17.5 19z"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  wa: '<path d="M21 11.5a8.4 8.4 0 0 1-12.3 7.5L3 21l2-5.5A8.4 8.4 0 1 1 21 11.5z"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
  clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="m9 14 2 2 4-4"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  bt: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  play: '<circle cx="12" cy="12" r="9.5"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  trendup: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>', trenddown: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M15 8l2 2"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M14 8v8M17 8v8"/>',
  brick: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9.3h20M2 14.7h20M8 4v5.3M16 4v5.3M12 9.3v5.4M8 14.7V20M16 14.7V20"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  brush: '<rect x="2" y="2" width="16" height="6" rx="2"/><path d="M10 16v-2a2 2 0 0 1 2-2h8a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="16" width="4" height="6" rx="1"/>',
  tree: '<path d="M12 22v-6"/><path d="M12 2 5 12h4l-3 4h12l-3-4h4z"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2z"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
  pipe: '<path d="M2 9h8a2 2 0 0 1 2 2v11"/><path d="M14 22V11a8 8 0 0 0-8-8H2"/>',
  bolt: '<path d="M12 2v20"/><path d="M8 2h8"/><path d="m9 7 6 2M9 11l6 2M9 15l6 2"/>',
  hammer: '<path d="m15 12-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9"/><path d="M17.6 15 22 10.6 13.4 2 9 6.4z"/>',
  bar: '<path d="M3 17 17 3M7 21 21 7"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>'
};
const ic = (n, cls = '') => '<svg class="ic ' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || IKON.info) + '</svg>';
const ikonKategori = k => {
  k = String(k || '').toLowerCase();
  const peta = [['semen', 'bag'], ['besi', 'bar'], ['baja', 'bar'], ['pasir', 'mountain'], ['batu', 'mountain'], ['bata', 'brick'], ['hebel', 'brick'], ['kayu', 'tree'], ['triplek', 'tree'],
    ['cat', 'brush'], ['keramik', 'grid'], ['granit', 'grid'], ['pipa', 'pipe'], ['sanitasi', 'pipe'], ['listrik', 'zap'], ['kabel', 'zap'], ['paku', 'bolt'], ['baut', 'bolt'], ['atap', 'home'], ['genteng', 'home'], ['alat', 'hammer']];
  const f = peta.find(p => k.includes(p[0]));
  return f ? f[1] : 'box';
};
/** Gambar barang: ikon kategori selalu ada di bawah; foto (bila ada) menutupinya. Foto gagal dimuat → dibuang, ikon tetap tampil. */
const gambarBarang = b => ic(ikonKategori(b && b.kategori)) + (b && b.foto ? '<img class="foto" loading="lazy" decoding="async" src="' + esc(b.foto) + '" alt="">' : '');
document.addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('foto')) t.remove(); }, true);

/* ---------- Penyimpanan lokal ---------- */
const LS = {
  get(k, def = null) { try { const v = localStorage.getItem('mk_' + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem('mk_' + k, JSON.stringify(v)); return true; } catch (e) { LS.bersihkanCache(); try { localStorage.setItem('mk_' + k, JSON.stringify(v)); return true; } catch (e2) { return false; } } },
  del(k) { localStorage.removeItem('mk_' + k); },
  bersihkanCache() { Object.keys(localStorage).filter(k => k.startsWith('mk_swr_')).forEach(k => localStorage.removeItem(k)); }
};

/* ---------- UI: toast, modal, konfirmasi ---------- */
const UI = {
  _stack: [], _skipPop: 0, _n: 0,
  toast(pesan, tipe = '', ms = 2800) {
    let w = $('.toasts');
    if (!w) { w = document.createElement('div'); w.className = 'toasts'; w.setAttribute('role', 'status'); document.body.appendChild(w); }
    const t = document.createElement('div');
    t.className = 'toast ' + tipe;
    t.innerHTML = (tipe === 'ok' ? ic('check') : tipe === 'bad' ? ic('alert') : tipe === 'warn' ? ic('info') : '') + '<span>' + esc(pesan) + '</span>';
    w.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(() => t.remove(), 260); }, ms);
  },
  modal(o) {
    const ov = document.createElement('div');
    ov.className = 'ov' + (o.laci ? ' drawer' : '');
    const jid = 'dlgj' + (++UI._n); // nama jendela untuk pembaca layar = judulnya
    ov.innerHTML = '<div class="dlg ' + (o.ukuran || '') + '" role="dialog" aria-modal="true" aria-labelledby="' + jid + '"><div class="dlg-h"><h2 id="' + jid + '">' + (o.judul || '') + '</h2>' + (o.aksiH || '') +
      '<button class="btn ghost icon" data-x aria-label="Tutup">' + ic('x') + '</button></div><div class="dlg-b"></div>' + (o.kaki !== undefined ? '<div class="dlg-f"></div>' : '') + '</div>';
    const b = $('.dlg-b', ov), f = $('.dlg-f', ov);
    if (typeof o.isi === 'string') b.innerHTML = o.isi; else if (o.isi) b.appendChild(o.isi);
    if (f) { if (typeof o.kaki === 'string') f.innerHTML = o.kaki; else if (o.kaki) f.appendChild(o.kaki); }
    document.body.appendChild(ov);
    const id = Date.now() + Math.random();
    const m = {
      el: ov, body: b, kaki: f, id, tertutup: false,
      tutup(dariPop) {
        if (m.tertutup) return; m.tertutup = true;
        ov.remove();
        UI._stack = UI._stack.filter(x => x !== m);
        if (!dariPop && history.state && history.state.mkModal === id) { UI._skipPop++; history.back(); }
        o.onTutup && o.onTutup();
      }
    };
    UI._stack.push(m);
    try { history.pushState({ mkModal: id }, ''); } catch (e) { }
    ov.addEventListener('mousedown', e => { if (e.target === ov && !o.wajib) m.tutup(); });
    $('[data-x]', ov).onclick = () => m.tutup();
    if (o.wajib) $('[data-x]', ov).remove();
    setTimeout(() => { const a = $('[autofocus]', ov) || (!('ontouchstart' in window) && $('input:not([type=hidden]):not([readonly]),textarea,select', b)); a && a.focus(); }, 40);
    o.saatBuka && o.saatBuka(m);
    return m;
  },
  atas() { return UI._stack[UI._stack.length - 1]; },
  konfirmasi(pesan, o = {}) {
    return new Promise(res => {
      let ok = false;
      const m = UI.modal({
        judul: o.judul || 'Konfirmasi', ukuran: 'sm', isi: '<p style="margin:0 0 6px;line-height:1.6">' + pesan + '</p>',
        kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn ' + (o.bahaya ? 'danger' : 'primary') + '" data-ok autofocus>' + esc(o.ok || 'Ya, lanjutkan') + '</button>',
        onTutup: () => res(ok)
      });
      $('[data-t]', m.el).onclick = () => m.tutup();
      $('[data-ok]', m.el).onclick = () => { ok = true; m.tutup(); };
    });
  },
  tanya(judul, o = {}) {
    return new Promise(res => {
      let nilai = null;
      const m = UI.modal({
        judul, ukuran: 'sm',
        isi: '<div class="field">' + (o.label ? '<label>' + esc(o.label) + '</label>' : '') + (o.area ? '<textarea class="inp" rows="3" data-v placeholder="' + esc(o.placeholder || '') + '">' + esc(o.nilai || '') + '</textarea>' :
          '<input class="inp" data-v type="' + (o.tipe || 'text') + '" value="' + esc(o.nilai || '') + '" placeholder="' + esc(o.placeholder || '') + '">') + (o.hint ? '<div class="hint">' + esc(o.hint) + '</div>' : '') + '</div>',
        kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn ' + (o.bahaya ? 'danger' : 'primary') + '" data-ok>' + esc(o.ok || 'Simpan') + '</button>',
        onTutup: () => res(nilai)
      });
      const inp = $('[data-v]', m.el);
      const kirim = () => { if (o.wajib && !inp.value.trim()) { inp.focus(); return; } nilai = inp.value; m.tutup(); };
      $('[data-t]', m.el).onclick = () => m.tutup();
      $('[data-ok]', m.el).onclick = kirim;
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !o.area) kirim(); });
      setTimeout(() => inp.focus(), 50);
    });
  },
  async sibuk(btn, fn) {
    if (!btn || btn.disabled) return;
    const html = btn.innerHTML, w = btn.offsetWidth;
    btn.disabled = true; btn.style.minWidth = w + 'px'; btn.innerHTML = '<span class="spin"></span>';
    try { return await fn(); }
    catch (e) { UI.toast(e.message || String(e), 'bad', 4200); throw e; }
    finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
  },
  kosong: (teks, ikon = 'box', aksi = '') => '<div class="empty">' + ic(ikon) + '<div>' + esc(teks) + '</div>' + aksi + '</div>',
  skel: (n = 4, h = 52) => Array.from({ length: n }, () => '<div class="skel" style="height:' + h + 'px;margin-bottom:8px"></div>').join(''),
  badgeStatus(s) {
    const peta = {
      LUNAS: 'ok', SELESAI: 'ok', AKTIF: 'ok', TERVERIFIKASI: 'ok', TERKIRIM: 'ok', DIPROSES: 'ok', GRATIS: 'violet', UJI_COBA: 'violet',
      SEBAGIAN: 'warn', TEMPO: 'warn', HUTANG: 'orange', MENUNGGU: 'info', DIJADWALKAN: 'info', DIKIRIM: 'warn', ANTRI: 'info', BELUM_BAYAR: 'warn', TENGGANG: 'warn',
      BATAL: '', TERLAMBAT: 'bad', HABIS: 'bad', DITOLAK: 'bad', GAGAL: 'bad', NONAKTIF: '', KADALUARSA: ''
    };
    const label = { UJI_COBA: 'Uji coba', BELUM_BAYAR: 'Belum bayar' }[s] || (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ') : '-');
    return '<span class="badge ' + (peta[s] || '') + '">' + esc(label) + '</span>';
  },
  /** Badge tipe pelanggan: Umum (harga ecer), Tukang, Proyek */
  badgeTipe(t) {
    t = t || 'UMUM';
    return '<span class="badge ' + ({ TUKANG: 'sky', PROYEK: 'violet' }[t] || '') + '">' + ({ TUKANG: 'Tukang', PROYEK: 'Proyek' }[t] || 'Umum') + '</span>';
  },
  /** Kompres gambar di browser → dataURL JPEG (hemat kuota upload) */
  kompresGambar(file, maks = 1280, q = .82) {
    return new Promise((res, rej) => {
      if (!file) return rej(new Error('Tidak ada berkas'));
      if (file.type === 'application/pdf') { const r = new FileReader(); r.onload = () => res({ data: r.result, mime: file.type }); r.onerror = rej; r.readAsDataURL(file); return; }
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res({ data: c.toDataURL('image/jpeg', q), mime: 'image/jpeg' });
      };
      img.onerror = () => rej(new Error('Gambar tidak bisa dibaca'));
      img.src = url;
    });
  },
  /** kamera = true → buka kamera belakang langsung (HP); tanpa itu Android 14+ langsung ke galeri */
  pilihBerkas(accept = 'image/*', kamera = false) {
    return new Promise(res => {
      const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
      if (kamera) i.setAttribute('capture', 'environment');
      i.onchange = () => res(i.files[0] || null);
      i.click();
    });
  },
  /** Perangkat layar sentuh (HP/tablet): tampilkan pilihan Kamera + Galeri */
  layarSentuh: () => !!(window.matchMedia && matchMedia('(pointer: coarse)').matches),
  /** Tombol ambil foto: di HP dua tombol (Kamera, Galeri), di laptop satu tombol pilih berkas */
  tombolFoto(attr, cls = 'btn sm', label = 'Pilih foto') {
    return UI.layarSentuh() ? '<button type="button" class="' + cls + '" ' + attr + '="kamera">' + ic('camera') + 'Kamera</button><button type="button" class="' + cls + '" ' + attr + '="galeri">' + ic('image') + 'Galeri</button>'
      : '<button type="button" class="' + cls + '" ' + attr + '="galeri">' + ic('image') + label + '</button>';
  },
  salin(teks) { navigator.clipboard?.writeText(teks).then(() => UI.toast('Disalin', 'ok', 1500), () => UI.toast('Gagal menyalin', 'bad')); },
  /** Pemilih rentang tanggal dengan preset cepat */
  rentang(el, o) {
    const st = { dari: o.dari || tambahHari(hariIni(), -29), sampai: o.sampai || hariIni(), p: o.preset || '30' };
    const preset = { hari: () => [hariIni(), hariIni()], '7': () => [tambahHari(hariIni(), -6), hariIni()], '30': () => [tambahHari(hariIni(), -29), hariIni()], bulan: () => [awalBulan(), hariIni()], lalu: () => { const a = awalBulan(tambahHari(awalBulan(), -1)); return [a, akhirBulan(a)]; } };
    const gambar = () => {
      el.innerHTML = '<div class="row wrap gap-s"><div class="seg">' + [['hari', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari'], ['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu']]
        .map(([k, l]) => '<button data-p="' + k + '" class="' + (st.p === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div>' +
        '<div class="row gap-s"><input type="date" class="inp sm" data-d aria-label="Dari tanggal" value="' + st.dari + '" style="width:150px"><span class="muted">–</span><input type="date" class="inp sm" data-s aria-label="Sampai tanggal" value="' + st.sampai + '" style="width:150px"></div></div>';
      $$('[data-p]', el).forEach(b => b.onclick = () => { st.p = b.dataset.p; [st.dari, st.sampai] = preset[st.p](); gambar(); o.onUbah(st.dari, st.sampai); });
      $('[data-d]', el).onchange = e => { st.dari = e.target.value; st.p = ''; gambar(); o.onUbah(st.dari, st.sampai); };
      $('[data-s]', el).onchange = e => { st.sampai = e.target.value; st.p = ''; gambar(); o.onUbah(st.dari, st.sampai); };
    };
    if (preset[st.p]) [st.dari, st.sampai] = preset[st.p]();
    gambar();
    return st;
  }
};
window.addEventListener('popstate', () => {
  if (UI._skipPop) { UI._skipPop--; return; }
  const m = UI.atas(); if (m) m.tutup(true);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = UI.atas(); if (m && !$('.dlg', m.el)?.dataset.wajib) m.tutup(); } });

/* ---------- Tabel dengan urut & halaman (render cepat untuk ribuan baris) ---------- */
const Tabel = {
  render(el, o) {
    const st = el._tbl = Object.assign(el._tbl || {}, { hal: el._tbl && el._tbl.kunci === o.kunci ? el._tbl.hal : 0, kunci: o.kunci }, { o });
    const per = o.per || 100;
    let rows = o.baris || [];
    if (st.urut) {
      const k = st.urut, d = st.arah;
      const kol = o.kolom.find(c => c.k === k);
      rows = rows.slice().sort((a, b) => {
        const x = kol && kol.v ? kol.v(a) : a[k], y = kol && kol.v ? kol.v(b) : b[k];
        return (typeof x === 'number' || kol?.r ? num(x) - num(y) : String(x ?? '').localeCompare(String(y ?? ''))) * d;
      });
    }
    const hal = Math.min(st.hal, Math.max(0, Math.ceil(rows.length / per) - 1)); st.hal = hal;
    const tampil = rows.slice(hal * per, hal * per + per);
    if (!rows.length) { el.innerHTML = UI.kosong(o.kosong || 'Belum ada data', o.ikonKosong || 'file'); return; }
    el.innerHTML = '<div class="tbl-wrap" tabindex="0"><table class="tbl"><thead><tr>' + o.kolom.map(c => '<th class="' + (c.r ? 'r ' : '') + (c.cls || '') + '" data-k="' + c.k + '" style="cursor:pointer' + (c.w ? ';width:' + c.w : '') + '">' + (c.label ? esc(c.label) : '<span class="sr-only">Aksi</span>') + (st.urut === c.k ? (st.arah > 0 ? ' ▲' : ' ▼') : '') + '</th>').join('') + '</tr></thead><tbody>' +
      tampil.map((r, i) => '<tr class="' + (o.klik ? 'click' : '') + '" data-i="' + (hal * per + i) + '">' + o.kolom.map(c => '<td class="' + (c.r ? 'r ' : '') + (c.cls || '') + '">' + (c.f ? c.f(r) : esc(r[c.k])) + '</td>').join('') + '</tr>').join('') +
      '</tbody>' + (o.kaki ? '<tfoot><tr>' + o.kaki + '</tr></tfoot>' : '') + '</table></div>' +
      (rows.length > per ? '<div class="pager"><span>' + (hal * per + 1) + '–' + Math.min(rows.length, hal * per + per) + ' dari ' + rows.length + '</span><span class="row gap-s"><button class="btn sm" data-pv aria-label="Halaman sebelumnya" ' + (hal ? '' : 'disabled') + '>' + ic('left') + '</button><button class="btn sm" data-nx aria-label="Halaman berikutnya" ' + ((hal + 1) * per < rows.length ? '' : 'disabled') + '>' + ic('right') + '</button></span></div>' :
        '<div class="pager"><span>' + rows.length + ' baris</span></div>');
    $$('th', el).forEach(th => th.onclick = () => { const k = th.dataset.k; if (st.urut === k) st.arah = -st.arah; else { st.urut = k; st.arah = 1; } Tabel.render(el, o); });
    const pv = $('[data-pv]', el), nx = $('[data-nx]', el);
    if (pv) pv.onclick = () => { st.hal--; Tabel.render(el, o); };
    if (nx) nx.onclick = () => { st.hal++; Tabel.render(el, o); };
    if (o.klik) $$('tbody tr', el).forEach(tr => tr.onclick = e => { if (e.target.closest('button,a,input,select')) return; o.klik(rows[+tr.dataset.i], e); });
    o.setelah && o.setelah(el, rows);
  }
};

/* ---------- Grafik SVG ringan (tanpa pustaka, render <5 ms) ---------- */
const Grafik = {
  /**
   * Batang + garis. Arahkan kursor, ketuk, atau tekan panah kiri/kanan untuk melihat angka satu kolom.
   * o.tip: judul kotak angka per kolom (bawaan: label sumbu). o.info(i): baris tambahan (mis. "5 nota").
   */
  batang(el, o) {
    const W = el.clientWidth || 600, H = o.tinggi || 220, pl = 46, pb = 26, pt = 10, pr = 8;
    const n = o.label.length; if (!n) { el.innerHTML = UI.kosong('Belum ada data', 'chart'); return; }
    const semua = o.seri.flatMap(s => s.data).concat(o.garis ? o.garis.data : []);
    const maks = Math.max(1, ...semua.map(v => num(v))), min = Math.min(0, ...semua.map(v => num(v)));
    const rentang = maks - min || 1, gw = (W - pl - pr) / n, y = v => pt + (H - pt - pb) * (1 - (num(v) - min) / rentang);
    const bw = Math.max(2, Math.min(28, gw * .62 / o.seri.length));
    let s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" tabindex="0" role="img" aria-label="Grafik. Ketuk batang atau tekan panah kiri dan kanan untuk melihat angka." style="display:block;overflow:visible">';
    for (let i = 0; i <= 4; i++) { const v = min + rentang * i / 4, yy = y(v); s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--line)" stroke-dasharray="' + (i ? '3 4' : '0') + '"/><text x="' + (pl - 6) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="10.5" fill="var(--muted)">' + F.rpS(v) + '</text>'; }
    s += '<rect data-sorot x="0" y="' + pt + '" width="0" height="' + (H - pt - pb) + '" rx="6" fill="var(--primary-soft)" opacity="0"/>';
    const loncat = Math.ceil(n / Math.max(1, Math.floor((W - pl) / 52)));
    o.label.forEach((l, i) => {
      const x0 = pl + gw * i + gw / 2;
      o.seri.forEach((sr, j) => {
        const v = num(sr.data[i]), x = x0 - (bw * o.seri.length) / 2 + bw * j, y1 = y(Math.max(0, v)), y2 = y(Math.min(0, v));
        s += '<rect x="' + x + '" y="' + y1 + '" width="' + (bw - 1) + '" height="' + Math.max(1, y2 - y1) + '" rx="' + Math.min(5, bw / 3) + '" fill="' + sr.warna + '"/>';
      });
      if (i % loncat === 0) s += '<text x="' + x0 + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10.5" fill="var(--muted)">' + esc(l) + '</text>';
    });
    if (o.garis) {
      const pts = o.garis.data.map((v, i) => (pl + gw * i + gw / 2) + ',' + y(v)).join(' ');
      s += '<polyline points="' + pts + '" fill="none" stroke="' + o.garis.warna + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
      o.garis.data.forEach((v, i) => { s += '<circle cx="' + (pl + gw * i + gw / 2) + '" cy="' + y(v) + '" r="' + (n > 40 ? 0 : 2.6) + '" fill="' + o.garis.warna + '"/>'; });
    }
    s += '</svg>';
    const leg = o.seri.map(x => [x.nama, x.warna]).concat(o.garis ? [[o.garis.nama, o.garis.warna]] : []);
    el.innerHTML = '<div class="gwrap">' + s + '<div class="gtip hide" aria-live="polite"></div></div><div class="row wrap small muted" style="gap:14px;margin-top:6px">' + leg.map(([n2, w]) => '<span class="row gap-s"><i style="width:10px;height:10px;border-radius:3px;background:' + w + ';display:inline-block"></i>' + esc(n2) + '</span>').join('') + '</div>';
    Grafik._tunjuk(el, o, { W, pl, pt, gw, n });
  },
  /** Kotak angka untuk satu kolom grafik batang (mouse: arahkan; HP: ketuk, ketuk lagi untuk menutup; keyboard: panah) */
  _tunjuk(el, o, g) {
    const wrap = $('.gwrap', el), svg = $('svg', wrap), tip = $('.gtip', wrap), sorot = $('[data-sorot]', svg);
    let aktif = -1;
    const baris = (w, nama, v) => '<div class="gt-r"><i style="background:' + w + '"></i><span>' + esc(nama) + '</span><b>' + F.rp(v) + '</b></div>';
    const kolom = cx => { const b = svg.getBoundingClientRect(), x = (cx - b.left) * (g.W / (b.width || g.W)); return Math.max(0, Math.min(g.n - 1, Math.floor((x - g.pl) / g.gw))); };
    const tampil = i => {
      aktif = i;
      sorot.setAttribute('x', g.pl + g.gw * i + 1); sorot.setAttribute('width', Math.max(2, g.gw - 2)); sorot.setAttribute('opacity', '1');
      tip.innerHTML = '<div class="gt-j">' + esc((o.tip || o.label)[i]) + '</div>' + o.seri.map(sr => baris(sr.warna, sr.nama, sr.data[i])).join('') +
        (o.garis ? baris(o.garis.warna, o.garis.nama, o.garis.data[i]) : '') + (o.info ? '<div class="gt-x">' + o.info(i) + '</div>' : '');
      tip.classList.remove('hide');
      const skala = (svg.getBoundingClientRect().width || g.W) / g.W, cx = (g.pl + g.gw * i + g.gw / 2) * skala, lebar = wrap.clientWidth, tw = tip.offsetWidth, jarak = g.gw * skala / 2 + 8;
      let kiri = cx + jarak;
      if (kiri + tw > lebar) kiri = cx - jarak - tw;
      if (kiri < 0) kiri = Math.max(0, Math.min(lebar - tw, cx - tw / 2));
      tip.style.left = kiri + 'px'; tip.style.top = g.pt * skala + 'px';
    };
    const tutup = () => { aktif = -1; tip.classList.add('hide'); sorot.setAttribute('opacity', '0'); };
    svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const i = kolom(e.clientX); if (i !== aktif) tampil(i); } });
    svg.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && document.activeElement !== svg) tutup(); });
    svg.addEventListener('click', e => { const i = kolom(e.clientX); if (e.pointerType && e.pointerType !== 'mouse' && i === aktif) tutup(); else tampil(i); });
    svg.addEventListener('keydown', e => {
      if (e.key === 'Escape') return tutup();
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      tampil(aktif < 0 ? (e.key === 'ArrowLeft' ? g.n - 1 : 0) : Math.max(0, Math.min(g.n - 1, aktif + (e.key === 'ArrowRight' ? 1 : -1))));
    });
    svg.addEventListener('blur', tutup);
  },
  donat(el, data, o = {}) {
    const tot = data.reduce((s, d) => s + Math.max(0, num(d.v)), 0);
    if (!tot) { el.innerHTML = UI.kosong('Belum ada data', 'chart'); return; }
    const R = 54, C = 2 * Math.PI * R; let off = 0;
    let s = '<svg width="140" height="140" viewBox="0 0 140 140"><g transform="rotate(-90 70 70)">';
    data.forEach(d => { const p = Math.max(0, num(d.v)) / tot; s += '<circle cx="70" cy="70" r="' + R + '" fill="none" stroke="' + d.w + '" stroke-width="18" stroke-dasharray="' + (p * C) + ' ' + C + '" stroke-dashoffset="' + (-off * C) + '"><title>' + esc(d.l) + ': ' + F.rp(d.v) + '</title></circle>'; off += p; });
    s += '</g><text x="70" y="66" text-anchor="middle" font-size="11" fill="var(--muted)">' + esc(o.judul || 'Total') + '</text><text x="70" y="84" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">' + (o.angka ? F.angka(tot) : F.rpS(tot)) + '</text></svg>';
    el.innerHTML = '<div class="row" style="gap:18px;flex-wrap:wrap;justify-content:center">' + s + '<div class="stack gap-s" style="flex:1 1 200px;min-width:min(200px,100%)">' + data.map(d => '<div class="row small" style="gap:8px"><i style="width:10px;height:10px;border-radius:3px;flex:none;background:' + d.w + '"></i><span class="grow" style="min-width:0">' + esc(d.l) + '</span><b class="num" style="white-space:nowrap">' + (o.angka ? F.angka(d.v) : F.rp(d.v)) + '</b><span class="muted" style="width:42px;text-align:right">' + Math.round(num(d.v) / tot * 100) + '%</span></div>').join('') + '</div></div>';
  }
};

/* ---------- Aksesibilitas: hubungkan <label> di .field dengan kontrolnya (pembaca layar membacakan nama kolom) */
let _lbN = 0;
const labelkan = () => $$('.field > label:not([for])').forEach(l => {
  if (l.querySelector('input,select,textarea')) return;
  const f = l.parentElement.querySelector('input:not([type=hidden]):not([type=checkbox]):not([type=radio]),select,textarea');
  if (!f || f.getAttribute('aria-label')) return;
  if (!f.id) f.id = 'mk-f' + (++_lbN);
  l.htmlFor = f.id;
});
new MutationObserver(labelkan).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- Pemuat skrip malas (pustaka berat hanya saat dibutuhkan) ---------- */
const _skrip = {};
const muatSkrip = url => _skrip[url] || (_skrip[url] = new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = url; s.async = true; s.onload = res;
  if (SIDIK[url]) { s.integrity = SIDIK[url]; s.crossOrigin = 'anonymous'; }   // isi pustaka diubah di CDN → browser menolak
  s.onerror = () => { delete _skrip[url]; rej(new Error('Gagal memuat pustaka. Periksa koneksi internet.')); };
  document.head.appendChild(s);
}));
/* SheetJS dari CDN resminya (versi di npm/jsDelivr berhenti di 0.18.5 yang punya celah saat membaca berkas buatan orang lain). */
const PUSTAKA = {
  xlsx: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  autotable: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js',
  qr: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'
};
/* Sidik integritas (SRI) tiap pustaka. Ganti versi pustaka = hitung ulang sidiknya (sha384 base64). */
const SIDIK = {
  [PUSTAKA.xlsx]: 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT',
  [PUSTAKA.jspdf]: 'sha384-JcnsjUPPylna1s1fvi1u12X5qjY5OL56iySh75FdtrwhO/SWXgMjoVqcKyIIWOLk',
  [PUSTAKA.autotable]: 'sha384-fCAW/rDWORTbQXSiB7mOg0QtQ5c+r0f544y6XoKjuVva0nMBlCpNUjiFeG5iMdS3',
  [PUSTAKA.qr]: 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k'
};

/* ---------- HMAC untuk QR nota (WebCrypto, sama persis dengan tandaQr_ di server) ---------- */
async function tandaQr(kunci, pesan) {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(kunci), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(pesan)));
  let b = ''; sig.forEach(x => b += String.fromCharCode(x));
  return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 10);
}

/* ---------- Terbilang (untuk kwitansi & bukti bayar) ---------- */
function terbilang(n) {
  n = Math.floor(Math.abs(num(n)));
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  const t = x => x < 12 ? s[x] : x < 20 ? t(x - 10) + ' belas' : x < 100 ? t(Math.floor(x / 10)) + ' puluh ' + t(x % 10) : x < 200 ? 'seratus ' + t(x - 100) : x < 1000 ? t(Math.floor(x / 100)) + ' ratus ' + t(x % 100) :
    x < 2000 ? 'seribu ' + t(x - 1000) : x < 1e6 ? t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000) : x < 1e9 ? t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6) : x < 1e12 ? t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9) : t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
  const h = n === 0 ? 'nol' : t(n).replace(/\s+/g, ' ').trim();
  return h.charAt(0).toUpperCase() + h.slice(1);
}

Object.assign(window, { $, $$, esc, sleep, debounce, num, bulat, F, BULAN, hariIni, tambahHari, sekarangStr, awalBulan, akhirBulan, hp62, unpack, warnaDari, ic, ikonKategori, gambarBarang, LS, UI, Tabel, Grafik, muatSkrip, PUSTAKA, tandaQr, terbilang, tglLokal });
