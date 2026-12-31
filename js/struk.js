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
      if (o['-'] || o['=']) return out.push(Object.assign({}, dasar, { teks: (o['='] ? '=' : '-').repeat(w), rata: 'L', garis: o['='] ? '=' : '-' }));
      if (o.LR) {
        const i = t.indexOf('||'), ki = i < 0 ? t : t.slice(0, i), ka = i < 0 ? '' : t.slice(i + 2);
        Struk.bagiLR(ki, ka, w).forEach((s, j) => out.push(Object.assign({}, dasar, { teks: s, rata: 'L' }, j ? { lanjut: 1 } : { lr: [ki, ka] })));
        return;
      }
      if (o.BOX) return out.push(Object.assign({}, dasar, { teks: ' ' + t.trim() + ' ', box: true, tebal: true }));
      Struk.bungkus(t, w).forEach((s, j) => out.push(Object.assign({}, dasar, { teks: s }, j ? { lanjut: 1 } : { asli: t })));
    });
    return out;
  },

  /* ===================== TAMPILAN RAPI (pratinjau, dialog cetak, PNG, thermal gambar) ===================== */
  /** Baris hasil render → blok terstruktur (baris lanjutan bungkus dibuang; teks asli dibungkus ulang per lebar piksel) */
  blok(lines) {
    const out = [];
    let judul = false;   // baris tebal-tengah pertama sebelum garis pertama (nama toko) tampil sebagai judul besar
    lines.forEach(l => {
      if (l.lanjut) return;
      if (l.jenis !== 'teks') return out.push(l);
      if (l.garis) { judul = true; return out.push({ jenis: 'garis', g: l.garis }); }
      if (!judul && !l.box && !l.lr && l.tebal && l.rata === 'C' && l.ukuran === 1 && String(l.asli || l.teks).trim()) { judul = true; return out.push({ jenis: 'teks', teks: String(l.asli !== undefined ? l.asli : l.teks).trim(), rata: 'C', tebal: true, ukuran: 'j' }); }
      if (l.box) return out.push({ jenis: 'box', teks: l.teks.trim(), rata: l.rata });
      if (l.lr) return out.push({ jenis: 'lr', kiri: String(l.lr[0]).trim(), kanan: String(l.lr[1]).trim(), tebal: l.tebal, ukuran: l.ukuran, indent: /^\s/.test(l.lr[0]) });
      const a = String(l.asli !== undefined ? l.asli : l.teks);
      out.push({ jenis: 'teks', teks: a.trim(), rata: l.rata, tebal: l.tebal, ukuran: l.ukuran, indent: l.rata === 'L' && /^\s/.test(a) });
    });
    return out;
  },
  FONT: 'Inter, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  CSS: '.sr{background:#fff;color:#111;font-family:Inter,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-size:15px;line-height:1.38;font-variant-numeric:tabular-nums;width:300px;padding:16px 16px 20px;box-shadow:0 6px 20px rgba(0,0,0,.12);border-radius:3px;flex:none}' +
    '.sr.w80{width:438px}.sr .t{white-space:pre-wrap;overflow-wrap:anywhere;min-height:1.38em}.sr .c{text-align:center}.sr .r{text-align:right}.sr .b{font-weight:700}' +
    '.sr .s2{font-size:1.6em;font-weight:800;line-height:1.2;letter-spacing:-.01em}.sr .jd{font-size:1.35em;font-weight:800;line-height:1.25;letter-spacing:-.01em;margin-bottom:2px}.sr .sh{font-size:1.3em;font-weight:700;line-height:1.25}' +
    '.sr .lr{display:flex;justify-content:space-between;align-items:baseline;gap:12px}.sr .lr>span:first-child{min-width:0;overflow-wrap:anywhere;white-space:pre-wrap}.sr .lr>span:last-child{flex:none;white-space:nowrap;text-align:right}.sr .lr.b{font-size:1.08em;margin:3px 0}' +
    '.sr .in{padding-left:14px;color:#555;font-size:.92em}.sr .g1{border-top:2px dashed #111;margin:8px 0}.sr .g2{border-top:5px double #111;margin:8px 0}' +
    '.sr .bx{margin:6px 0}.sr .bx span{display:inline-block;background:#111;color:#fff;padding:3px 14px;border-radius:999px;font-weight:700;letter-spacing:.06em;font-size:.95em}' +
    '.sr .fd{height:.7em}.sr .ct{border-top:1px dashed #bbb;margin-top:12px;padding-top:3px;font-size:9px;color:#aaa;text-align:center}.sr .im{display:flex;justify-content:center;margin:6px 0}.sr .im.c{justify-content:center}.sr img{display:block;max-width:100%}' +
    '.sr.cetak{box-shadow:none;border-radius:0;padding:0;margin:0 auto;color:#000;font-weight:500}.sr.cetak .in{color:#000}.sr.cetak .b,.sr.cetak .lr.b{font-weight:700}',
  gayaCss() { if (!document.getElementById('struk-css')) { const st = document.createElement('style'); st.id = 'struk-css'; st.textContent = Struk.CSS; document.head.appendChild(st); } },
  /** HTML rapi. cetak = untuk dialog cetak (lebar kertas dalam mm) */
  html(lines, lebar, cetak) {
    Struk.gayaCss();
    const R = { L: '', C: ' c', R: ' r' }, gaya = cetak ? ' style="width:' + (num(lebar) - 10) + 'mm;font-size:2.65mm"' : '';
    return '<div class="sr' + (num(lebar) >= 80 ? ' w80' : '') + (cetak ? ' cetak' : '') + '"' + gaya + '>' + Struk.blok(lines).map(b => {
      if (b.jenis === 'feed') return '<div class="fd"></div>';
      if (b.jenis === 'cut') return cetak ? '' : '<div class="ct">✂ potong</div>';
      if (b.jenis === 'logo') return '<div class="im"><img src="' + esc(b.src) + '" alt="" style="max-width:60%;max-height:90px;filter:grayscale(1)"></div>';
      if (b.jenis === 'qr') return '<div class="im" data-qr="' + esc(b.isi) + '"></div>';
      if (b.jenis === 'bar') return '<div class="im" data-bar="' + esc(b.isi) + '"></div>';
      if (b.jenis === 'garis') return '<div class="' + (b.g === '=' ? 'g2' : 'g1') + '"></div>';
      if (b.jenis === 'box') return '<div class="bx' + R[b.rata] + '"><span>' + esc(b.teks) + '</span></div>';
      const k = (b.tebal ? ' b' : '') + (b.ukuran === 2 ? ' s2' : b.ukuran === 'h' ? ' sh' : b.ukuran === 'j' ? ' jd' : '') + (b.indent ? ' in' : '');
      if (b.jenis === 'lr') return '<div class="lr' + k + '"><span>' + esc(b.kiri) + '</span><span>' + esc(b.kanan) + '</span></div>';
      return '<div class="t' + k + R[b.rata] + '">' + (esc(b.teks) || '&nbsp;') + '</div>';
    }).join('') + '</div>';
  },
  /** Tampilan huruf printer (mode thermal "Teks cepat"): kolom tetap 32/48 karakter */
  htmlTeks(lines, lebar) {
    const W = Struk.kolom(lebar), cetak = false;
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
  /** Teks WhatsApp yang enak dibaca di HP (bukan kolom mesin ketik) */
  teksWa(lines) {
    const out = [], b = s => s ? '*' + s + '*' : '', bl = Struk.blok(lines);
    const dekatQr = i => [bl[i - 1], bl[i + 1]].some(y => y && y.jenis === 'qr');   // "Scan QR…" tidak berarti di chat (tautan cek keaslian ditambahkan terpisah)
    bl.forEach((x, i) => {
      if (x.jenis === 'teks' && dekatQr(i) && /scan|pindai/i.test(x.teks)) return;
      if (x.jenis === 'garis') { if (out.length && out[out.length - 1] !== '') out.push(''); return; }
      if (x.jenis === 'box') return out.push(b(x.teks));
      if (x.jenis === 'lr') { const t = x.indent ? '   ' + x.kiri + (x.kanan ? ' = ' + x.kanan : '') : x.kiri + (x.kanan ? ': ' + x.kanan : ''); return out.push(x.tebal || x.ukuran === 2 ? b(t.trim()) : t); }
      if (x.jenis === 'teks' && x.teks) out.push(x.tebal || x.ukuran !== 1 ? b(x.teks) : (x.indent ? '   ' : '') + x.teks);
    });
    while (out.length && out[out.length - 1] === '') out.pop();
    return out.join('\n');
  },
  /**
   * Gambar struk rapi ke kanvas. raster = untuk printer thermal (lebar titik printer 384/576, hitam-putih);
   * tanpa raster = PNG tajam 2x dengan tepi putih.
   */
  async kanvas(lines, lebar, o = {}) {
    const raster = !!o.raster, titik = num(lebar) >= 80 ? 576 : 384, CW = titik - 8, px = raster ? 4 : 30, py = raster ? 4 : 28, s = raster ? 1 : 2;
    const FS = 21, lhF = o.ultra ? 1.22 : 1.38, tinta = '#000', redup = raster ? '#000' : '#555', biasa = raster ? 500 : 400;
    try { await Promise.race([Promise.all([400, 500, 700, 800].map(w => document.fonts.load(w + ' ' + FS + 'px Inter'))), sleep(1500)]); } catch (e) { }
    const u = document.createElement('canvas').getContext('2d'), F = (w, sz) => w + ' ' + sz + 'px ' + Struk.FONT;
    const lebarT = (t, f) => { u.font = f; return u.measureText(t).width; };
    const bungkusPx = (t, f, maks) => {
      u.font = f; t = String(t); if (!t) return [''];
      const out = []; let cur = '';
      t.split(/(\s+)/).forEach(tok => {
        if (!tok) return;
        if (u.measureText(cur + tok).width <= maks) { cur += tok; return; }
        if (cur.trim()) out.push(cur.trimEnd());
        cur = tok.trimStart();
        while (cur && u.measureText(cur).width > maks) { let n = cur.length; while (n > 1 && u.measureText(cur.slice(0, n)).width > maks) n--; out.push(cur.slice(0, n)); cur = cur.slice(n); }
      });
      if (cur || !out.length) out.push(cur);
      return out;
    };
    const ops = []; let y = py;
    // Garis dasar huruf meniru CSS: sisa tinggi baris dibagi rata atas-bawah (metrik Inter: naik .969em, turun .242em)
    const tulis = (t, x, f, warna, rata, sz, lh) => ops.push({ k: 't', t, x, by: y + (lh - sz * 1.211) / 2 + sz * .969, f, warna, rata });
    for (const b of Struk.blok(lines)) {
      if (b.jenis === 'feed') { if (!o.ultra) y += FS * .7; continue; }
      if (b.jenis === 'cut') { y += raster ? 0 : 6; continue; }
      if (b.jenis === 'garis') {
        y += 8; ops.push({ k: 'g', y, ganda: b.g === '=' }); y += (b.g === '=' ? 6 : 2) + 8; continue;
      }
      if (b.jenis === 'logo') {
        if (o.ultra) continue;
        try { const img = await Struk._img(b.src); let h = Math.min(90, img.height), w = img.width * h / img.height; if (w > CW * .6) { w = CW * .6; h = img.height * w / img.width; } ops.push({ k: 'i', img, x: px + (CW - w) / 2, y, w, h, dither: raster }); y += h + 8; } catch (e) { }
        continue;
      }
      if (b.jenis === 'qr') {
        try { await muatSkrip(PUSTAKA.qr); const m = Struk.qrMatriks(b.isi), sel = Math.max(3, Math.floor(180 / m.n)), uk = sel * m.n; y += 4; ops.push({ k: 'q', m, sel, x: Math.round(px + (CW - uk) / 2), y: Math.round(y) }); y += uk + 8; } catch (e) { }
        continue;
      }
      if (b.jenis === 'bar') {
        try { const img = await Struk._img(Struk.barDataUrl(b.isi)), w = Math.min(CW, img.width); ops.push({ k: 'i', img, x: px + (CW - w) / 2, y: y + 4, w, h: 60 }); y += 72; } catch (e) { }
        continue;
      }
      if (b.jenis === 'box') {
        const sz = FS * .95, f = F(700, sz), tw = lebarT(b.teks, f), h = Math.round(sz * 1.55), w = tw + 30;
        const x = b.rata === 'L' ? px : b.rata === 'R' ? px + CW - w : px + (CW - w) / 2;
        y += 5; ops.push({ k: 'b', x, y, w, h, t: b.teks, f }); y += h + 5; continue;
      }
      const sz = b.ukuran === 2 ? FS * 1.6 : b.ukuran === 'j' ? FS * 1.35 : b.ukuran === 'h' ? FS * 1.3 : b.indent ? FS * .92 : b.jenis === 'lr' && b.tebal ? FS * 1.08 : FS;
      const f = F(b.ukuran === 2 || b.ukuran === 'j' ? 800 : (b.tebal || b.ukuran === 'h') ? 700 : biasa, sz), lh = sz * (b.ukuran === 2 ? 1.22 : b.ukuran === 'j' ? 1.25 : lhF), ind = b.indent ? 14 : 0, warna = b.indent ? redup : tinta;
      if (b.ukuran === 'j' || (b.jenis === 'lr' && b.tebal)) y += 3;
      if (b.jenis === 'lr') {
        const wk = lebarT(b.kanan, f), ruang = CW - ind;
        const tbl = b.tebal ? 3 : 0;
        if (lebarT(b.kiri, f) + 12 + wk <= ruang) { tulis(b.kiri, px + ind, f, warna, 'L', sz, lh); tulis(b.kanan, px + CW, f, warna, 'R', sz, lh); y += lh + tbl; continue; }
        const sisa = ruang - wk - 12, muat = sisa >= CW * .4, baris = bungkusPx(b.kiri, f, muat ? sisa : ruang);
        baris.forEach((t, i) => { tulis(t, px + ind, f, warna, 'L', sz, lh); if (muat && i === baris.length - 1) tulis(b.kanan, px + CW, f, warna, 'R', sz, lh); y += lh; });
        if (!muat) { tulis(b.kanan, px + CW, f, warna, 'R', sz, lh); y += lh; }
        y += tbl;
        continue;
      }
      bungkusPx(b.teks, f, CW - ind).forEach(t => {
        tulis(t, b.rata === 'C' ? px + CW / 2 : b.rata === 'R' ? px + CW : px + ind, f, warna, b.rata, sz, lh);
        y += lh;
      });
    }
    y += py;
    const c = document.createElement('canvas'), lebarK = raster ? titik : CW + px * 2;
    c.width = Math.round(lebarK * s); c.height = Math.ceil(y * s);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(s, s); g.textBaseline = 'alphabetic';
    for (const op of ops) {
      if (op.k === 't') {
        g.font = op.f; g.fillStyle = op.warna; g.textAlign = op.rata === 'C' ? 'center' : op.rata === 'R' ? 'right' : 'left';
        g.fillText(op.t, op.x, op.by);
      } else if (op.k === 'g') {
        g.strokeStyle = tinta; g.lineWidth = 2; g.setLineDash(op.ganda ? [] : [7, 5]);
        [0].concat(op.ganda ? [5] : []).forEach(d => { g.beginPath(); g.moveTo(px, op.y + d + 1); g.lineTo(px + CW, op.y + d + 1); g.stroke(); });
        g.setLineDash([]);
      } else if (op.k === 'b') {
        g.fillStyle = tinta; g.beginPath(); (g.roundRect ? g.roundRect(op.x, op.y, op.w, op.h, op.h / 2) : g.rect(op.x, op.y, op.w, op.h)); g.fill();
        g.fillStyle = '#fff'; g.font = op.f; g.textAlign = 'center'; const sz = parseFloat(op.f.split(' ')[1]); g.fillText(op.t, op.x + op.w / 2, op.y + op.h / 2 + sz * .36);
      } else if (op.k === 'q') {
        g.fillStyle = tinta; for (let r = 0; r < op.m.n; r++) for (let k = 0; k < op.m.n; k++) if (op.m.gelap(r, k)) g.fillRect(op.x + k * op.sel, op.y + r * op.sel, op.sel, op.sel);
      } else if (op.k === 'i') {
        g.drawImage(op.dither ? Struk._dither(op.img, op.w, op.h) : op.img, op.x, op.y, op.w, op.h);
      }
    }
    if (raster) {
      const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) { const v = (.3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2]) < 160 && p[i + 3] > 80 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
      g.putImageData(d, 0, 0);
    }
    return c;
  },
  /** Logo berwarna → hitam-putih bertitik (Atkinson) agar tidak jadi gumpalan hitam di kertas thermal */
  _dither(img, w, h) {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = p[i * 4 + 3] < 80 ? 255 : .3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, v = L[i] < 128 ? 0 : 255, e = (L[i] - v) / 8; L[i] = v;
      [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]].forEach(([dx, dy]) => { const xx = x + dx, yy = y + dy; if (xx >= 0 && xx < w && yy < h) L[yy * w + xx] += e; });
    }
    for (let i = 0; i < w * h; i++) { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = L[i]; p[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0);
    return c;
  },
  teks(lines) {
    return lines.filter(l => l.jenis === 'teks').map(l => {
      const W = 32; let t = l.teks;
      if (l.rata === 'C' && t.trim()) t = ' '.repeat(Math.max(0, Math.floor((W - t.trim().length) / 2))) + t.trim();
      return t.replace(/\s+$/, '');
    }).join('\n');
  },
  async png(lines, lebar) {
    const k = await Struk.kanvas(lines, lebar);
    return new Promise(r => k.toBlob(r, 'image/png'));
  },
  /** PNG lama bergaya huruf printer (tidak dipakai lagi; disimpan untuk rujukan) */
  async pngTeks(lines, lebar) {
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
  /** Struk rapi sebagai gambar raster (GS v 0): hasil kertas sama dengan pratinjau & PNG */
  async escposGambar(lines, o = {}) {
    const c = await Struk.kanvas(lines, o.lebar, { raster: true, ultra: o.ultra }), w = c.width, h = c.height, bw = w >> 3;
    const px = c.getContext('2d').getImageData(0, 0, w, h).data, b = [0x1B, 0x40, 0x1B, 0x61, 0];
    for (let y0 = 0; y0 < h; y0 += 128) {
      const hb = Math.min(128, h - y0);
      b.push(0x1D, 0x76, 0x30, 0, bw & 0xFF, bw >> 8, hb & 0xFF, hb >> 8);
      for (let y = y0; y < y0 + hb; y++) for (let xb = 0; xb < bw; xb++) {
        let v = 0; const i0 = (y * w + xb * 8) * 4;
        for (let k = 0; k < 8; k++) if (px[i0 + k * 4] < 128) v |= 0x80 >> k;
        b.push(v);
      }
    }
    b.push(0x1B, 0x64, 3);
    if (o.potong && lines.some(l => l.jenis === 'cut')) b.push(0x1D, 0x56, 0x42, 0x00);
    return new Uint8Array(b);
  },
  async escpos(lines, o = {}) {
    if (o.gaya !== 'teks') return Struk.escposGambar(lines, o);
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
    doc.write('<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"><style>@page{size:' + lebar + 'mm auto;margin:0}html,body{margin:0;padding:0;background:#fff}body{padding:2mm 0 3mm}' + Struk.CSS +
      '.sr .bx span,.sr .g1,.sr .g2{-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg{page-break-after:always}.pg:last-child{page-break-after:auto}</style></head><body>' +
      Array.from({ length: Math.max(1, rangkap) }, () => '<div class="pg">' + satu + '</div>').join('') + '</body></html>');
    doc.close();
    await Struk.isiGambar(doc.body);
    try { await Promise.race([doc.fonts.ready, sleep(1500)]); } catch (e) { }
    await sleep(250);
    ifr.contentWindow.focus();
    ifr.contentWindow.print();
    setTimeout(() => ifr.remove(), 2000);
  },
  async cetak(lines, opsi = {}) {
    const p = Object.assign({}, Struk.cfg.printer, opsi), metode = opsi.metode || p.metode || 'dialog', rangkap = Math.max(1, Math.min(3, num(p.rangkap) || 1));
    try {
      if (metode === 'bluetooth' || metode === 'rawbt') {
        const satu = await Struk.escpos(lines, { ultra: p.ultra, potong: p.potong, lebar: p.lebar, gaya: p.gaya || 'rapi' });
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
      isi: '<div class="struk-dua"><div class="stack"><div class="row between wrap"><span class="small muted">Pratinjau struk</span><div class="seg sm" data-w><button data-l="58">58 mm</button><button data-l="80">80 mm</button></div></div><div class="paper-wrap" tabindex="0" data-p></div></div>' +
        '<div class="stack aksi-struk">' + (o.setelahSimpan ? '<div class="banner small" style="background:var(--success-soft);color:var(--b-ok)">' + ic('check') + '<div><b>' + esc(o.setelahSimpan) + '</b></div></div>' : '') +
        '<div class="small bold">Aksi struk</div>' +
        '<button class="btn dark lg block" data-cetak autofocus>' + ic('print') + '<span data-lm>' + labelM[metode] + '</span></button>' +
        '<button class="btn block" data-wa>' + ic('wa') + 'Kirim WA</button>' +
        '<button class="btn block" data-png>' + ic('image') + 'Unduh PNG</button>' +
        '<div class="printer-box"><div class="row between"><span class="small muted">Printer</span><span class="small bold" data-pst></span></div>' +
        '<select class="inp sm mt-s" data-m aria-label="Cara cetak"><option value="dialog">Dialog cetak (USB/LAN)</option><option value="bluetooth">Bluetooth langsung</option><option value="rawbt">Aplikasi RawBT (Android)</option></select>' +
        '<select class="inp sm mt-s hide" data-g title="Hasil cetak di printer thermal"><option value="rapi">Hasil rapi (seperti pratinjau)</option><option value="teks">Teks cepat (printer lama/lambat)</option></select>' +
        '<button class="btn ghost sm mt-s hide" data-ganti>' + ic('refresh') + 'Ganti printer</button></div>' +
        '<span class="grow"></span><button class="btn ' + (o.setelahSimpan ? 'primary' : '') + ' block" data-tutup>' + (o.setelahSimpan ? 'Nota baru →' : 'Tutup') + '</button></div></div>',
      onTutup: o.onTutup
    });
    const sel = $('[data-m]', m.el); sel.value = metode;
    const statusPrinter = () => {
      const v = sel.value, nama = LS.get('printer_bt_nama'), on = Struk._bt && Struk._bt.dev.gatt.connected;
      $('[data-pst]', m.el).innerHTML = v === 'bluetooth' ? (nama ? esc(nama) + ' <span class="badge ' + (on ? 'ok' : '') + '">' + (on ? 'Terhubung' : 'Belum tersambung') + '</span>' : '<span class="muted">Belum dipilih</span>') : v === 'rawbt' ? 'Lewat aplikasi RawBT' : 'Printer komputer';
      $('[data-ganti]', m.el).classList.toggle('hide', v !== 'bluetooth');
      $('[data-g]', m.el).classList.toggle('hide', v === 'dialog');
    };
    const gs = $('[data-g]', m.el); gs.value = Struk.cfg.printer.gaya === 'teks' ? 'teks' : 'rapi';
    gs.onchange = () => { LS.set('printer_lokal', Object.assign(LS.get('printer_lokal') || {}, { gaya: gs.value })); Struk.cfg.printer.gaya = gs.value; gambar(); };
    statusPrinter();
    $('[data-ganti]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => { try { await Struk.bluetooth(new Uint8Array([27, 64]), true); UI.toast('Printer tersambung', 'ok'); } catch (er) { if (er.name !== 'NotFoundError') UI.toast(er.message, 'bad'); } statusPrinter(); });
    const gambar = () => {
      lines = Struk.render(Struk.tpl(o.jenis), o.data, lebar);
      $('[data-p]', m.el).innerHTML = sel.value !== 'dialog' && gs.value === 'teks' ? Struk.htmlTeks(lines, lebar) : Struk.html(lines, lebar);
      Struk.isiGambar($('[data-p]', m.el));
      $$('[data-l]', m.el).forEach(b => b.classList.toggle('on', +b.dataset.l === lebar));
    };
    $$('[data-l]', m.el).forEach(b => b.onclick = () => { lebar = +b.dataset.l; gambar(); });
    sel.onchange = () => { $('[data-lm]', m.el).textContent = labelM[sel.value]; LS.set('printer_lokal', Object.assign(LS.get('printer_lokal') || {}, { metode: sel.value })); Struk.cfg.printer.metode = sel.value; statusPrinter(); gambar(); };
    $('[data-cetak]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => { await Struk.cetak(lines, { metode: sel.value, lebar }); statusPrinter(); });
    $('[data-tutup]', m.el).onclick = () => m.tutup();
    $('[data-png]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const blob = await Struk.png(lines, lebar), nama = (o.data.NOTA || o.data.NOMOR || 'struk') + '.png';
      const file = new File([blob], nama, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: nama }); return; } catch (er) { if (er.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    });
    $('[data-wa]', m.el).onclick = () => Struk.kirimWa(o, lines);
    gambar();
    if (o.cetakLangsung) setTimeout(() => $('[data-cetak]', m.el).click(), 120);
    return m;
  },

  /** Kirim struk ke WA: isi/cek nomor pelanggan dulu → chat pelanggan langsung terbuka berisi struk, tinggal tekan kirim */
  kirimWa(o, lines) {
    const teks = Struk.teksWa(lines && lines.length ? lines : Struk.render(Struk.tpl(o.jenis), o.data, 58)) + (o.data.URL_VERIFIKASI ? '\n\nCek keaslian nota: ' + o.data.URL_VERIFIKASI : '');
    const nama = o.data.PELANGGAN || o.data.PIHAK || o.data.PENERIMA || '';
    const m = UI.modal({
      judul: 'Kirim struk lewat WhatsApp', ukuran: 'sm',
      isi: '<form class="stack" data-f novalidate><div class="field"><label>No. WhatsApp ' + (nama && !/^umum$/i.test(nama) ? esc(nama) : 'pelanggan') + '</label>' +
        '<input class="inp" name="hp" type="tel" inputmode="tel" autocomplete="tel" placeholder="08xx-xxxx-xxxx" value="' + esc(o.wa ? F.hp(o.wa) : '') + '" style="height:48px;font-size:18px;letter-spacing:.02em">' +
        '<div class="hint" data-h>Chat pelanggan langsung terbuka dengan isi struk. Anda tinggal menekan kirim.</div></div>' +
        '<details class="small"><summary class="muted" style="cursor:pointer">Lihat isi pesan</summary><pre class="small" style="white-space:pre-wrap;background:var(--soft);border-radius:12px;padding:10px 12px;margin:8px 0 0;font-family:inherit;max-height:200px;overflow:auto">' + esc(teks) + '</pre></details></form>',
      kaki: '<button type="button" class="btn ghost" data-pilih>Pilih kontak di WA</button><button type="button" class="btn primary" data-ok>' + ic('wa') + 'Buka chat</button>'
    });
    const f = $('[data-f]', m.el), hp = f.hp, h = $('[data-h]', m.el);
    const buka = no => { window.open('https://wa.me/' + no + '?text=' + encodeURIComponent(teks), '_blank'); m.tutup(); };
    const kirim = () => {
      const no = hp62(hp.value);
      if (!/^628\d{7,12}$/.test(no)) { h.textContent = 'Nomor WA belum benar. Contoh: 0812 3456 7890'; h.style.color = 'var(--danger)'; hp.focus(); return; }
      buka(no);
    };
    hp.oninput = () => { h.style.color = ''; h.textContent = 'Chat pelanggan langsung terbuka dengan isi struk. Anda tinggal menekan kirim.'; };
    f.onsubmit = e => { e.preventDefault(); kirim(); };
    $('[data-ok]', m.el).onclick = kirim;
    $('[data-pilih]', m.el).onclick = () => buka('');
    setTimeout(() => { hp.focus(); try { hp.setSelectionRange(hp.value.length, hp.value.length); } catch (e) { } }, 80);
  }
};
window.Struk = Struk;
