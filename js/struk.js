/* MaterialKu — Struk & printer thermal (pola gas-struk-resi-printer)
   Satu hasil render dipakai untuk pratinjau HTML, ESC/POS (Bluetooth/RawBT), dialog cetak, PNG, dan teks WhatsApp. */
'use strict';

const Struk = {
  /* Template bawaan (cermin TEMPLATE_STRUK di server; dipakai saat offline / mode demo) */
  BAWAAN: {
    STRUK: '// Struk penjualan — ubah sesuka hati, lalu Simpan\n[LOGO]\n[C][B]{{TOKO_NAMA}}\n[C]{{TOKO_ALAMAT}}\n{{?TOKO_WA}}[C]WA {{TOKO_WA}}{{/TOKO_WA}}\n[=]\n[LR]No. Nota||{{NOTA}}\n[LR]Tanggal||{{TANGGAL|tgl}} {{JAM}}\n[LR]Pelanggan||{{PELANGGAN}}\n[-]\n{{#ITEM}}\n[L]{{NAMA}}\n[LR] {{QTY|angka}} {{SATUAN}} x {{HARGA|angka}}||{{SUB|angka}}\n{{?DISKON}}[LR] Diskon||-{{DISKON|angka}}{{/DISKON}}\n{{/ITEM}}\n[-]\n[LR]Subtotal||{{SUBTOTAL|rp}}\n{{?DISKON_NOTA}}[LR]Diskon||-{{DISKON_NOTA|rp}}{{/DISKON_NOTA}}\n{{?ONGKIR}}[LR]Ongkos kirim||{{ONGKIR|rp}}{{/ONGKIR}}\n[B][LR]TOTAL||{{TOTAL|rp}}\n[LR]Bayar ({{METODE|kecil}})||{{BAYAR|rp}}\n{{?KEMBALI}}[LR]Kembali||{{KEMBALI|rp}}{{/KEMBALI}}\n{{?SISA}}[B][LR]Sisa hutang||{{SISA|rp}}{{/SISA}}\n{{?JATUH_TEMPO}}[LR]Jatuh tempo||{{JATUH_TEMPO|tgl}}{{/JATUH_TEMPO}}\n[C][BOX]{{STATUS}}\n{{?CATATAN}}[L]Catatan: {{CATATAN}}{{/CATATAN}}\n[-]\n[C]{{FOOTER}}\n{{?URL_VERIFIKASI}}[QR]{{/URL_VERIFIKASI}}\n{{?URL_VERIFIKASI}}[C]Scan untuk cek keaslian nota{{/URL_VERIFIKASI}}\n[FEED]\n[CUT]',
    PELUNASAN: '[C][B]{{TOKO_NAMA}}\n[C]{{TOKO_ALAMAT}}\n[=]\n[C][B]BUKTI PEMBAYARAN\n[LR]No||{{NOMOR}}\n[LR]Tanggal||{{TANGGAL|tgl}} {{JAM}}\n[LR]Dari||{{PIHAK}}\n[-]\n{{#ITEM}}\n[LR]{{REF}}||{{JUMLAH|angka}}\n{{/ITEM}}\n[-]\n[B][LR]DIBAYAR||{{TOTAL|rp}}\n[LR]Metode||{{METODE|kecil}}\n[B][LR]Sisa hutang||{{SISA|rp}}\n[C]({{TOTAL|terbilang:rupiah}})\n[-]\n[C]Terima kasih\n[FEED]\n[CUT]',
    SURAT_JALAN: '[C][B]{{TOKO_NAMA}}\n[C]{{TOKO_ALAMAT}}\n[=]\n[C][2]SURAT JALAN\n[LR]No||{{NOMOR}}\n[LR]Nota||{{NOTA}}\n[LR]Tanggal||{{TANGGAL|tgl}}\n[L]Kepada : {{PENERIMA}}\n{{?NO_HP}}[L]HP     : {{NO_HP}}{{/NO_HP}}\n[L]Alamat : {{ALAMAT}}\n{{?SOPIR}}[L]Sopir  : {{SOPIR}} {{ARMADA}}{{/SOPIR}}\n[-]\n{{#ITEM}}\n[LR]{{NAMA}}||{{QTY|angka}} {{SATUAN}}\n{{/ITEM}}\n[-]\n[LR]Penerima||Pengirim\n[FEED]\n[FEED]\n[LR](..........)||(..........)\n[FEED]\n[CUT]',
    PENAWARAN: '[C][B]{{TOKO_NAMA}}\n[C]{{TOKO_ALAMAT}}\n[=]\n[C][B]PENAWARAN HARGA\n[LR]No||{{NOMOR}}\n[LR]Tanggal||{{TANGGAL|tgl}}\n[LR]Untuk||{{PELANGGAN}}\n[LR]Berlaku s/d||{{BERLAKU|tgl}}\n[-]\n{{#ITEM}}\n[L]{{NAMA}}\n[LR] {{QTY|angka}} {{SATUAN}} x {{HARGA|angka}}||{{SUB|angka}}\n{{/ITEM}}\n[-]\n{{?ONGKIR}}[LR]Ongkos kirim||{{ONGKIR|rp}}{{/ONGKIR}}\n{{?DISKON_NOTA}}[LR]Diskon||-{{DISKON_NOTA|rp}}{{/DISKON_NOTA}}\n[B][LR]TOTAL||{{TOTAL|rp}}\n[-]\n[C]Harga dapat berubah sewaktu-waktu\n[FEED]\n[CUT]'
  },
  NAMA: { STRUK: 'Struk penjualan', PELUNASAN: 'Bukti pembayaran hutang', SURAT_JALAN: 'Surat jalan', PENAWARAN: 'Penawaran harga' },
  cfg: { templates: {}, printer: { lebar: 58, metode: 'dialog', rangkap: 1, potong: true, ultra: false }, toko: {}, set: {}, kunciQr: '' },

  pasang(boot) {
    const s = boot.struk || {};
    Struk.cfg.templates = s.templates || {};
    Struk.cfg.printer = Object.assign({ lebar: 58, metode: 'dialog', rangkap: 1, potong: true, ultra: false }, s.printer || {}, LS.get('printer_lokal') || {});
    Struk.cfg.toko = boot.toko || {};
    Struk.cfg.set = boot.pengaturan || {};
    Struk.cfg.kunciQr = boot.kunciQr || '';
  },
  tpl: j => Struk.cfg.templates[j] || Struk.BAWAAN[j] || '',
  kolom: lebar => num(lebar) >= 80 ? 48 : 32,

  /* ===================== MESIN TEMPLATE ===================== */
  benar: v => !(v === undefined || v === null || v === '' || v === 0 || v === '0' || v === false || (Array.isArray(v) && !v.length)),
  filter(v, f) {
    let x = v === undefined || v === null ? '' : v;
    (f || '').split('|').filter(Boolean).forEach(fl => {
      if (fl === 'rp') x = F.rp(x);
      else if (fl === 'angka') x = F.angka(x);
      else if (fl === 'kapital') x = String(x).toUpperCase();
      else if (fl === 'kecil') x = String(x).toLowerCase();
      else if (fl === 'tgl') x = F.tgl(x);
      else if (fl === 'kosong0') x = num(x) ? x : '';
      else if (fl.indexOf('terbilang') === 0) x = terbilang(x) + (fl.endsWith(':rupiah') ? ' rupiah' : '');
    });
    return String(x);
  },
  isi(tpl, d) {
    const S = '\u0001';
    tpl = String(tpl).replace(/\r/g, '');
    tpl = tpl.replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, (m, k, blok) => (Array.isArray(d[k]) ? d[k] : []).map(it => Struk.isi(blok, Object.assign({}, d, it))).join(''));
    let prev;
    do { prev = tpl; tpl = tpl.replace(/\{\{\?(\w+)\}\}((?:(?!\{\{\?)[\s\S])*?)\{\{\/\1\}\}/g, (m, k, b) => Struk.benar(d[k]) ? b : S); } while (tpl !== prev);
    return tpl.replace(/\{\{(\w+)((?:\|[\w:]+)*)\}\}/g, (m, k, f) => Struk.filter(d[k], f));
  },
  bungkus(t, w) {
    t = String(t); if (!t.length) return [''];
    const out = []; let cur = '';
    t.split(/(\s+)/).forEach(tok => {
      if (!tok) return;
      if ((cur + tok).length <= w) { cur += tok; return; }
      if (cur.trim()) out.push(cur.replace(/\s+$/, ''));
      cur = tok.trimStart();
      while (cur.length > w) { out.push(cur.slice(0, w)); cur = cur.slice(w); }
    });
    if (cur.length || !out.length) out.push(cur);
    return out;
  },
  bagiLR(a, b, w) {
    a = String(a); b = String(b).trim();
    if (a.length + b.length + 1 <= w) return [a + ' '.repeat(w - a.length - b.length) + b];
    const baris = Struk.bungkus(a, w), akhir = baris.pop();
    if (akhir.length + b.length + 1 <= w) baris.push(akhir + ' '.repeat(w - akhir.length - b.length) + b);
    else { baris.push(akhir); Struk.bungkus(b, w).forEach(x => baris.push(' '.repeat(Math.max(0, w - x.length)) + x)); }
    return baris;
  },
  render(tpl, d, lebar) {
    const W = Struk.kolom(lebar), out = [];
    Struk.isi(tpl, d).split('\n').forEach(raw => {
      if (/^\s*\/\//.test(raw)) return;
      if (raw.indexOf('\u0001') > -1) { raw = raw.replace(/\u0001/g, ''); if (!raw.trim()) return; }
      let t = raw, m;
      const o = { rata: 'L', tebal: false, ukuran: 1 };
      while ((m = t.match(/^\[(LR|BOX|QR|BAR|LOGO|FEED|CUT|C|L|R|B|2|H|-|=)\]/))) {
        t = t.slice(m[0].length);
        const k = m[1];
        if (k === 'C' || k === 'L' || k === 'R') o.rata = k; else if (k === 'B') o.tebal = true; else if (k === '2') o.ukuran = 2; else if (k === 'H') o.ukuran = 'h'; else o[k] = true;
      }
      if (o.FEED) return out.push({ jenis: 'feed' });
      if (o.CUT) return out.push({ jenis: 'cut' });
      if (o.LOGO) { if (d.LOGO) out.push({ jenis: 'logo', src: d.LOGO }); return; }
      if (o.QR) { const v = t.trim() || d.URL_VERIFIKASI; if (v) out.push({ jenis: 'qr', isi: v }); return; }
      if (o.BAR) { const v = t.trim() || d.NOTA || d.NOMOR; if (v) out.push({ jenis: 'bar', isi: v }); return; }
      const w = o.ukuran === 2 ? Math.floor(W / 2) : W;
      const dasar = { jenis: 'teks', rata: o.rata, tebal: o.tebal, ukuran: o.ukuran };
      if (o['-'] || o['=']) return out.push(Object.assign({}, dasar, { teks: (o['='] ? '=' : '-').repeat(w), rata: 'L' }));
      if (o.LR) { const i = t.indexOf('||'); Struk.bagiLR(i < 0 ? t : t.slice(0, i), i < 0 ? '' : t.slice(i + 2), w).forEach(s => out.push(Object.assign({}, dasar, { teks: s, rata: 'L' }))); return; }
      if (o.BOX) return out.push(Object.assign({}, dasar, { teks: ' ' + t.trim() + ' ', box: true, tebal: true }));
      Struk.bungkus(t, w).forEach(s => out.push(Object.assign({}, dasar, { teks: s })));
    });
    return out;
  },

  /* ===================== OUTPUT HTML / GAMBAR ===================== */
  html(lines, lebar, cetak) {
    const W = Struk.kolom(lebar);
    const gaya = cetak ? 'width:100%;font-size:' + ((num(lebar) - 10) / (W * 0.6)).toFixed(3) + 'mm;box-shadow:none;padding:0' : 'width:calc(' + W + 'ch + 22px)';
    return '<div class="paper" style="' + gaya + '">' + lines.map(l => {
      if (l.jenis === 'feed') return '<div class="ln"> </div>';
      if (l.jenis === 'cut') return cetak ? '<div style="height:4mm"></div>' : '<div class="cut">✂ potong</div>';
      if (l.jenis === 'logo') return '<div style="text-align:center"><img src="' + esc(l.src) + '" alt="" style="max-width:60%;max-height:90px;margin:0 auto 4px;filter:grayscale(1) contrast(1.4)"></div>';
      if (l.jenis === 'qr') return '<div style="display:flex;justify-content:center" data-qr="' + esc(l.isi) + '"></div>';
      if (l.jenis === 'bar') return '<div style="display:flex;justify-content:center" data-bar="' + esc(l.isi) + '"></div>';
      const cls = 'ln' + (l.tebal ? ' b' : '') + (l.ukuran === 2 ? ' s2' : '') + (l.ukuran === 'h' ? ' sh' : '');
      const t = l.box ? '<span class="box">' + esc(l.teks) + '</span>' : esc(l.teks);
      return '<div class="' + cls + '" style="text-align:' + { L: 'left', C: 'center', R: 'right' }[l.rata] + '">' + (t || ' ') + '</div>';
    }).join('') + '</div>';
  },
  async isiGambar(root) {
    const qr = $$('[data-qr]', root), bar = $$('[data-bar]', root);
    if (qr.length) {
      try { await muatSkrip(PUSTAKA.qr); qr.forEach(el => { el.innerHTML = '<img alt="QR" style="width:120px;height:120px" src="' + Struk.qrDataUrl(el.dataset.qr) + '">'; }); }
      catch (e) { qr.forEach(el => el.textContent = '[QR]'); }
    }
    bar.forEach(el => { el.innerHTML = '<img alt="barcode" style="height:46px;max-width:100%" src="' + Struk.barDataUrl(el.dataset.bar) + '">'; });
  },
  qrDataUrl(isi, sel = 4) { const q = window.qrcode(0, 'M'); q.addData(isi); q.make(); return q.createDataURL(sel, 2); },
  qrMatriks(isi) { const q = window.qrcode(0, 'M'); q.addData(isi); q.make(); const n = q.getModuleCount(); return { n, gelap: (r, c) => q.isDark(r, c) }; },
  /* Code128 set B (untuk pratinjau & PNG; printer memakai perintah barcode bawaan) */
  C128: '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' '),
  barPola(isi) {
    const kode = [104]; let sum = 104;
    String(isi).split('').forEach((ch, i) => { const v = Math.max(0, Math.min(94, ch.charCodeAt(0) - 32)); kode.push(v); sum += v * (i + 1); });
    kode.push(sum % 103, 106);
    return kode.map(k => Struk.C128[k]).join('');
  },
  barDataUrl(isi) {
    const pola = Struk.barPola(isi), mod = pola.split('').reduce((s, x) => s + +x, 0), sk = 2, q = 10;
    const c = document.createElement('canvas'); c.width = (mod + q * 2) * sk; c.height = 60;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
    let x = q * sk;
    pola.split('').forEach((w, i) => { if (i % 2 === 0) g.fillRect(x, 0, +w * sk, c.height); x += +w * sk; });
    return c.toDataURL();
  },
  teks(lines) {
    return lines.filter(l => l.jenis === 'teks').map(l => {
      const W = 32; let t = l.teks;
      if (l.rata === 'C' && t.trim()) t = ' '.repeat(Math.max(0, Math.floor((W - t.trim().length) / 2))) + t.trim();
      return t.replace(/\s+$/, '');
    }).join('\n');
  },
  async png(lines, lebar) {
    const W = Struk.kolom(lebar), cw = 12, lh = 22, pad = 18, fs = 20;
    let tinggi = pad * 2;
    lines.forEach(l => tinggi += l.jenis === 'qr' ? 190 : l.jenis === 'bar' ? 80 : l.jenis === 'logo' ? 110 : l.ukuran === 2 ? lh * 2 : l.jenis === 'cut' ? 10 : lh);
    const c = document.createElement('canvas'); c.width = W * cw + pad * 2; c.height = tinggi;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.textBaseline = 'top';
    let y = pad;
    for (const l of lines) {
      if (l.jenis === 'feed') { y += lh; continue; }
      if (l.jenis === 'cut') { y += 10; continue; }
      if (l.jenis === 'qr') {
        try { await muatSkrip(PUSTAKA.qr); const m = Struk.qrMatriks(l.isi), s = Math.floor(170 / m.n), x0 = (c.width - s * m.n) / 2; g.fillStyle = '#000'; for (let r = 0; r < m.n; r++) for (let k = 0; k < m.n; k++) if (m.gelap(r, k)) g.fillRect(x0 + k * s, y + r * s, s, s); } catch (e) { }
        y += 190; continue;
      }
      if (l.jenis === 'bar') { const img = await Struk._img(Struk.barDataUrl(l.isi)); const w = Math.min(c.width - pad * 2, img.width); g.drawImage(img, (c.width - w) / 2, y, w, 60); y += 80; continue; }
      if (l.jenis === 'logo') { try { const img = await Struk._img(l.src); const h = 90, w = img.width * h / img.height; g.drawImage(img, (c.width - w) / 2, y, w, h); } catch (e) { } y += 110; continue; }
      const big = l.ukuran === 2, f = big ? fs * 2 : fs, cww = big ? cw * 2 : cw;
      g.font = (l.tebal ? 'bold ' : '') + f + 'px "Courier New", monospace';
      const teks = l.teks, wTeks = teks.length * cww;
      const x = l.rata === 'C' ? (c.width - wTeks) / 2 : l.rata === 'R' ? c.width - pad - wTeks : pad;
      if (l.box) { g.fillStyle = '#000'; g.fillRect(x - 2, y - 1, wTeks + 4, f + 3); g.fillStyle = '#fff'; } else g.fillStyle = '#000';
      for (let i = 0; i < teks.length; i++) g.fillText(teks[i], x + i * cww, y);
      y += big ? lh * 2 : lh;
    }
    return new Promise(r => c.toBlob(r, 'image/png'));
  },
  _img: src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }),

  /* ===================== ESC/POS ===================== */
  ascii(t) {
    const s = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[•·]/g, '*').replace(/[–—]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
    const out = [];
    for (const ch of s) { const c = ch.charCodeAt(0); out.push(c >= 32 && c < 127 ? c : 63); }
    return out;
  },
  async escpos(lines, o = {}) {
    const b = [], P = (...x) => { for (const v of x) { if (Array.isArray(v)) for (const y of v) b.push(y); else b.push(v); } };
    P(0x1B, 0x40);
    if (o.ultra) P(0x1B, 0x33, 20);
    for (const l of lines) {
      if (l.jenis === 'feed') { P(0x0A); continue; }
      if (l.jenis === 'cut') { P(0x1B, 0x64, 3); if (o.potong) P(0x1D, 0x56, 0x42, 0x00); continue; }
      if (l.jenis === 'qr') {
        const d = Struk.ascii(l.isi), n = d.length + 3;
        P(0x1B, 0x61, 1, 0x1D, 0x28, 0x6B, 4, 0, 0x31, 0x41, 0x32, 0x00, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x43, 6, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x45, 0x31,
          0x1D, 0x28, 0x6B, n & 0xFF, n >> 8, 0x31, 0x50, 0x30, d, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x51, 0x30, 0x0A);
        continue;
      }
      if (l.jenis === 'bar') { const d = Struk.ascii(l.isi); P(0x1B, 0x61, 1, 0x1D, 0x68, 60, 0x1D, 0x77, 2, 0x1D, 0x48, 2, 0x1D, 0x6B, 73, d.length + 2, 0x7B, 0x42, d, 0x0A); continue; }
      if (l.jenis === 'logo') { try { P(0x1B, 0x61, 1, await Struk.raster(l.src, Struk.kolom(o.lebar) >= 48 ? 576 : 384)); } catch (e) { } continue; }
      P(0x1B, 0x61, { L: 0, C: 1, R: 2 }[l.rata] || 0, 0x1B, 0x45, l.tebal ? 1 : 0, 0x1D, 0x21, l.ukuran === 2 ? 0x11 : l.ukuran === 'h' ? 0x01 : 0x00);
      if (l.box) P(0x1D, 0x42, 1);
      P(Struk.ascii(l.teks), 0x0A);
      if (l.box) P(0x1D, 0x42, 0);
    }
    P(0x1B, 0x45, 0, 0x1D, 0x21, 0, 0x1B, 0x61, 0);
    return new Uint8Array(b);
  },
  async raster(src, maksTitik) {
    const img = await Struk._img(src), w = Math.min(Math.round(maksTitik * .6), img.width) & ~7, h = Math.round(img.height * w / img.width);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data, bw = w / 8, out = [0x1D, 0x76, 0x30, 0, bw & 0xFF, bw >> 8, h & 0xFF, h >> 8];
    for (let y = 0; y < h; y++) for (let xb = 0; xb < bw; xb++) {
      let v = 0;
      for (let k = 0; k < 8; k++) { const i = (y * w + xb * 8 + k) * 4, l = .3 * px[i] + .59 * px[i + 1] + .11 * px[i + 2]; if (l < 150 && px[i + 3] > 80) v |= 0x80 >> k; }
      out.push(v);
    }
    out.push(0x0A);
    return out;
  },

  /* ===================== PRINTER ===================== */
  SERVIS: ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb'],
  _bt: null,
  async bluetooth(bytes, pilihBaru) {
    if (!navigator.bluetooth) throw new Error('Browser ini belum mendukung Bluetooth langsung. Gunakan Chrome di Android/PC, atau pilih RawBT / dialog cetak.');
    let c = Struk._bt;
    if (pilihBaru || !c || !c.dev.gatt.connected) {
      const dev = (!pilihBaru && c && c.dev) || await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: Struk.SERVIS });
      const srv = await dev.gatt.connect();
      let ch = null;
      for (const s of await srv.getPrimaryServices()) {
        for (const k of await s.getCharacteristics()) { if (k.properties.writeWithoutResponse || k.properties.write) { ch = k; break; } }
        if (ch) break;
      }
      if (!ch) throw new Error('Printer tidak menyediakan jalur cetak. Coba RawBT.');
      c = Struk._bt = { dev, ch };
      LS.set('printer_bt_nama', dev.name || 'Printer');
    }
    for (let i = 0; i < bytes.length; i += 180) {
      const part = bytes.slice(i, i + 180);
      if (c.ch.properties.writeWithoutResponse) await c.ch.writeValueWithoutResponse(part); else await c.ch.writeValue(part);
      await sleep(12);
    }
  },
  rawbt(bytes) {
    let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    location.href = 'intent:base64,' + btoa(s) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;';
  },
  async dialog(lines, lebar, rangkap = 1) {
    const ifr = document.createElement('iframe');
    ifr.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(ifr);
    const satu = Struk.html(lines, lebar, true);
    const doc = ifr.contentDocument;
    doc.open();
    doc.write('<!doctype html><html><head><meta charset="utf-8"><style>@page{size:' + lebar + 'mm auto;margin:0}html,body{margin:0;padding:0;background:#fff}body{padding:2mm 3mm}.paper{color:#000;font-family:"Courier New",monospace;line-height:1.3}.ln{white-space:pre;min-height:1.3em}.b{font-weight:700}.s2{font-size:2em;line-height:1.15;font-weight:700}.sh{transform:scaleY(1.8);transform-origin:top;margin-bottom:.4em;font-weight:700}.box{background:#000;color:#fff;padding:0 4px;font-weight:700;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}img{display:block;margin:0 auto}</style></head><body>' +
      Array.from({ length: Math.max(1, rangkap) }, () => '<div class="pg">' + satu + '</div>').join('') + '</body></html>');
    doc.close();
    await Struk.isiGambar(doc.body);
    await sleep(250);
    ifr.contentWindow.focus();
    ifr.contentWindow.print();
    setTimeout(() => ifr.remove(), 2000);
  },
  async cetak(lines, opsi = {}) {
    const p = Object.assign({}, Struk.cfg.printer, opsi), metode = opsi.metode || p.metode || 'dialog', rangkap = Math.max(1, Math.min(3, num(p.rangkap) || 1));
    try {
      if (metode === 'bluetooth' || metode === 'rawbt') {
        const satu = await Struk.escpos(lines, { ultra: p.ultra, potong: p.potong, lebar: p.lebar });
        const semua = new Uint8Array(satu.length * rangkap); for (let i = 0; i < rangkap; i++) semua.set(satu, i * satu.length);
        if (metode === 'bluetooth') await Struk.bluetooth(semua, opsi.pilihBaru); else Struk.rawbt(semua);
      } else await Struk.dialog(lines, p.lebar, rangkap);
      return true;
    } catch (e) {
      if (metode !== 'dialog' && e.name !== 'NotFoundError') { UI.toast(e.message + ' — beralih ke dialog cetak', 'warn', 4500); await Struk.dialog(lines, p.lebar, rangkap); return true; }
      if (e.name === 'NotFoundError') { UI.toast('Pemilihan printer dibatalkan', 'warn'); return false; }
      throw e;
    }
  },

  /* ===================== KAMUS DATA ===================== */
  dataToko() {
    const s = Struk.cfg.set || {}, t = Struk.cfg.toko || {};
    return { TOKO_NAMA: s.nama_toko || t.nama || '', TOKO_ALAMAT: s.alamat || t.alamat || '', TOKO_WA: s.no_hp || t.no_hp || '', FOOTER: s.footer_nota || 'Terima kasih', LOGO: s.logo || '' };
  },
  async urlNota(id) {
    const kode = (Struk.cfg.toko || {}).kode, k = Struk.cfg.kunciQr;
    if (!kode || !k || !window.crypto || !crypto.subtle) return '';
    try { return App.appUrl() + 'verifikasi.html#nota=' + encodeURIComponent(kode + '.' + id + '.' + await tandaQr(k, kode + '|' + id)); } catch (e) { return ''; }
  },
  async dataNota(n) {
    const total = num(n.total), sisa = num(n.sisa), dibayar = num(n.dibayar), diterima = num(n.diterima) || dibayar;
    const status = n.status === 'BATAL' ? 'DIBATALKAN' : sisa > 0 ? (dibayar > 0 ? 'BAYAR SEBAGIAN' : 'BELUM LUNAS') : 'LUNAS';
    const w = String(n.waktu || '');
    return Object.assign(Struk.dataToko(), {
      NOTA: n.id, TANGGAL: String(n.tanggal || '').slice(0, 10), JAM: F.jam(w.slice(10)) || '', PELANGGAN: n.nama_pelanggan || 'Umum', KASIR: n.user || '',
      ITEM: (n.items || []).map(i => ({ NAMA: i.nama, QTY: num(i.qty), SATUAN: i.satuan || '', HARGA: num(i.harga), DISKON: num(i.diskon), SUB: num(i.subtotal) || Math.round(num(i.qty) * num(i.harga) - num(i.diskon)) })),
      JUMLAH_ITEM: (n.items || []).length, SUBTOTAL: num(n.subtotal), DISKON_NOTA: num(n.diskon), ONGKIR: num(n.ongkir), TOTAL: total,
      METODE: n.metode === 'HUTANG' ? (dibayar > 0 ? 'DP' : 'Tempo') : (n.metode || 'Tunai'), BAYAR: n.metode === 'TUNAI' ? diterima : dibayar,
      KEMBALI: n.metode === 'TUNAI' ? Math.max(0, diterima - total) : 0, SISA: sisa, JATUH_TEMPO: sisa > 0 ? n.jatuh_tempo || '' : '',
      STATUS: status, CATATAN: n.catatan || '', URL_VERIFIKASI: n.status === 'BATAL' ? '' : await Struk.urlNota(n.id)
    });
  },
  dataPelunasan(b, pihak, sisa) {
    const w = String(b.dibuat || b.tanggal || sekarangStr());
    return Object.assign(Struk.dataToko(), {
      NOMOR: b.id, TANGGAL: String(b.tanggal || w).slice(0, 10), JAM: F.jam(w.slice(10)), PIHAK: pihak || b.nama_pihak || '',
      ITEM: (b.alokasi || []).map(a => ({ REF: a.ref, JUMLAH: num(a.jumlah) })), TOTAL: num(b.jumlah), METODE: b.metode || 'TUNAI', SISA: num(sisa)
    });
  },
  dataSuratJalan(sj, items) {
    return Object.assign(Struk.dataToko(), {
      NOMOR: sj.id, NOTA: sj.id_nota || '', TANGGAL: sj.tanggal, PENERIMA: sj.penerima || '-', NO_HP: sj.no_hp || '', ALAMAT: sj.alamat || '', SOPIR: sj.sopir || '', ARMADA: sj.armada || '',
      ITEM: (items || []).map(i => ({ NAMA: i.nama, QTY: num(i.qty), SATUAN: i.satuan }))
    });
  },
  dataPenawaran(pw) {
    const isi = pw.isi || {};
    return Object.assign(Struk.dataToko(), {
      NOMOR: pw.id, TANGGAL: pw.tanggal, PELANGGAN: pw.nama_pelanggan || 'Umum', BERLAKU: pw.berlaku_sampai,
      ITEM: (isi.items || []).map(i => ({ NAMA: i.nama, QTY: num(i.qty), SATUAN: i.satuan, HARGA: num(i.harga), SUB: Math.round(num(i.qty) * num(i.harga) - num(i.diskon)) })),
      ONGKIR: num(isi.ongkir), DISKON_NOTA: num(isi.diskon), TOTAL: num(pw.total)
    });
  },
  contoh(jenis) {
    const t = Struk.dataToko();
    const item = [{ NAMA: 'Semen Tiga Roda 50kg', QTY: 10, SATUAN: 'sak', HARGA: 68000, SUB: 680000 }, { NAMA: 'Besi beton 10mm SNI', QTY: 20, SATUAN: 'batang', HARGA: 72500, DISKON: 10000, SUB: 1440000 }, { NAMA: 'Pasir Lumajang', QTY: 1.5, SATUAN: 'm3', HARGA: 350000, SUB: 525000 }];
    const d = { STRUK: { NOTA: 'NJ-000123', TANGGAL: hariIni(), JAM: '10.25', PELANGGAN: 'Pak Budi (Tukang)', ITEM: item, SUBTOTAL: 2645000, DISKON_NOTA: 5000, ONGKIR: 50000, TOTAL: 2690000, METODE: 'Tunai', BAYAR: 2700000, KEMBALI: 10000, STATUS: 'LUNAS', URL_VERIFIKASI: App.appUrl() + 'verifikasi.html#nota=CONTOH' },
      PELUNASAN: { NOMOR: 'BP261223ABCD', TANGGAL: hariIni(), JAM: '14.10', PIHAK: 'Pak Budi', ITEM: [{ REF: 'NJ-000101', JUMLAH: 500000 }, { REF: 'NJ-000110', JUMLAH: 250000 }], TOTAL: 750000, METODE: 'TUNAI', SISA: 1200000 },
      SURAT_JALAN: { NOMOR: 'SJ-000045', NOTA: 'NJ-000123', TANGGAL: hariIni(), PENERIMA: 'Bu Sari', NO_HP: '081234567890', ALAMAT: 'Jl. Melati No. 7, RT 03/RW 02', SOPIR: 'Joko', ARMADA: 'L300 B 1234 XY', ITEM: item },
      PENAWARAN: { NOMOR: 'PW-00012', TANGGAL: hariIni(), PELANGGAN: 'CV Bangun Jaya', BERLAKU: tambahHari(hariIni(), 7), ITEM: item, ONGKIR: 150000, TOTAL: 2795000 } }[jenis] || {};
    return Object.assign(t, d);
  },

  /* ===================== JENDELA PRATINJAU & CETAK ===================== */
  pratinjau(o) {
    let lebar = num(Struk.cfg.printer.lebar) || 58, lines = [];
    const metode = Struk.cfg.printer.metode || 'dialog';
    const labelM = { dialog: 'Cetak', bluetooth: 'Cetak Bluetooth', rawbt: 'Cetak RawBT' };
    // Susunan Stitch W-06: struk di kiri, aksi + status printer di kanan
    const stt = { LUNAS: 'Lunas', 'BELUM LUNAS': 'Tempo', 'BAYAR SEBAGIAN': 'Sebagian' }[o.data && o.data.STATUS];
    const badge = o.setelahSimpan ? ' <span class="badge ' + (!stt || stt === 'Lunas' ? 'ok' : 'orange') + '">Tersimpan' + (stt ? ' · ' + stt : '') + '</span>' : '';
    const m = UI.modal({
      judul: esc(o.judul || Struk.NAMA[o.jenis] || 'Cetak') + (o.data && (o.data.NOTA || o.data.NOMOR) ? ' · ' + esc(o.data.NOTA || o.data.NOMOR) : '') + badge, ukuran: 'lg',
      isi: '<div class="struk-dua"><div class="stack"><div class="row between wrap"><span class="small muted">Pratinjau struk</span><div class="seg sm" data-w><button data-l="58">58 mm</button><button data-l="80">80 mm</button></div></div><div class="paper-wrap" data-p></div></div>' +
        '<div class="stack aksi-struk">' + (o.setelahSimpan ? '<div class="banner small" style="background:var(--success-soft);color:var(--b-ok)">' + ic('check') + '<div><b>' + esc(o.setelahSimpan) + '</b></div></div>' : '') +
        '<div class="small bold">Aksi struk</div>' +
        '<button class="btn dark lg block" data-cetak autofocus>' + ic('print') + '<span data-lm>' + labelM[metode] + '</span></button>' +
        '<button class="btn block" data-wa>' + ic('wa') + 'Kirim WA</button>' +
        '<button class="btn block" data-png>' + ic('image') + 'Unduh PNG</button>' +
        '<div class="printer-box"><div class="row between"><span class="small muted">Printer</span><span class="small bold" data-pst></span></div>' +
        '<select class="inp sm mt-s" data-m><option value="dialog">Dialog cetak (USB/LAN)</option><option value="bluetooth">Bluetooth langsung</option><option value="rawbt">Aplikasi RawBT (Android)</option></select>' +
        '<button class="btn ghost sm mt-s hide" data-ganti>' + ic('refresh') + 'Ganti printer</button></div>' +
        '<span class="grow"></span><button class="btn ' + (o.setelahSimpan ? 'primary' : '') + ' block" data-tutup>' + (o.setelahSimpan ? 'Nota baru →' : 'Tutup') + '</button></div></div>',
      onTutup: o.onTutup
    });
    const sel = $('[data-m]', m.el); sel.value = metode;
    const statusPrinter = () => {
      const v = sel.value, nama = LS.get('printer_bt_nama'), on = Struk._bt && Struk._bt.dev.gatt.connected;
      $('[data-pst]', m.el).innerHTML = v === 'bluetooth' ? (nama ? esc(nama) + ' <span class="badge ' + (on ? 'ok' : '') + '">' + (on ? 'Terhubung' : 'Belum tersambung') + '</span>' : '<span class="muted">Belum dipilih</span>') : v === 'rawbt' ? 'Lewat aplikasi RawBT' : 'Printer komputer';
      $('[data-ganti]', m.el).classList.toggle('hide', v !== 'bluetooth');
    };
    statusPrinter();
    $('[data-ganti]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => { try { await Struk.bluetooth(new Uint8Array([27, 64]), true); UI.toast('Printer tersambung', 'ok'); } catch (er) { if (er.name !== 'NotFoundError') UI.toast(er.message, 'bad'); } statusPrinter(); });
    const gambar = () => {
      lines = Struk.render(Struk.tpl(o.jenis), o.data, lebar);
      $('[data-p]', m.el).innerHTML = Struk.html(lines, lebar);
      Struk.isiGambar($('[data-p]', m.el));
      $$('[data-l]', m.el).forEach(b => b.classList.toggle('on', +b.dataset.l === lebar));
    };
    $$('[data-l]', m.el).forEach(b => b.onclick = () => { lebar = +b.dataset.l; gambar(); });
    sel.onchange = () => { $('[data-lm]', m.el).textContent = labelM[sel.value]; LS.set('printer_lokal', Object.assign(LS.get('printer_lokal') || {}, { metode: sel.value })); Struk.cfg.printer.metode = sel.value; statusPrinter(); };
    $('[data-cetak]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => { await Struk.cetak(lines, { metode: sel.value, lebar }); statusPrinter(); });
    $('[data-tutup]', m.el).onclick = () => m.tutup();
    $('[data-png]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const blob = await Struk.png(lines, lebar), nama = (o.data.NOTA || o.data.NOMOR || 'struk') + '.png';
      const file = new File([blob], nama, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nama }); return; } catch (er) { if (er.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    $('[data-wa]', m.el).onclick = () => {
      const teks = '```\n' + Struk.teks(Struk.render(Struk.tpl(o.jenis), o.data, 58)) + '\n```' + (o.data.URL_VERIFIKASI ? '\nCek keaslian: ' + o.data.URL_VERIFIKASI : '');
      window.open('https://wa.me/' + (o.wa ? hp62(o.wa) : '') + '?text=' + encodeURIComponent(teks), '_blank');
    };
    gambar();
    if (o.cetakLangsung) setTimeout(() => $('[data-cetak]', m.el).click(), 120);
    return m;
  }
};
window.Struk = Struk;
