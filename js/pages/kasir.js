/* MaterialKu — Kasir (POS) + kalkulator bon. Semua hitungan di perangkat; simpan via outbox (tanpa menunggu server). */
'use strict';
const Kasir = {
  st: null, kat: '', q: '', batas: 120, el: null, _off: [],
  kunci: () => 'keranjang_' + App.tokoId(),
  baru: () => ({ items: [], id_pel: '', nama_pel: 'Umum', tipe: 'ECER', ongkir: 0, pilih: -1, mode: 'qty', buf: '', segar: true, dari_penawaran: '', catatan: '', kirim: null }),
  muat() { if (!Kasir.st) Kasir.st = LS.get(Kasir.kunci()) || Kasir.baru(); return Kasir.st; },
  simpanLokal: debounce(() => LS.set(Kasir.kunci(), Kasir.st), 150),
  MAKS_QTY: 1000000, MAKS_HARGA: 1000000000,   // sama dengan BATAS di server
  /** Diskon baris yang berlaku: paling besar qty × harga. Nilai ketikan kasir tetap disimpan (tidak hilang saat qty diketik ulang),
      tetapi total, tampilan, dan nota selalu memakai nilai ini sehingga tidak pernah minus. */
  dis: i => Math.min(Math.max(0, Math.round(num(i.diskon))), Math.max(0, Math.round(num(i.qty) * num(i.harga)))),
  hitung() {
    const s = Kasir.st;
    const sub = s.items.reduce((t, i) => t + Math.round(num(i.qty) * num(i.harga)) - Kasir.dis(i), 0);
    const disk = s.items.reduce((t, i) => t + Kasir.dis(i), 0);
    return { subtotal: sub, diskonItem: disk, ongkir: num(s.ongkir), total: sub + num(s.ongkir), jml: s.items.filter(i => num(i.qty) > 0).length };
  },

  render(el) {
    Kasir.el = el; Kasir.muat();
    el.innerHTML = '<div class="pos"><div class="pos-left">' +
      '<div class="toolbar"><div class="search grow">' + ic('search') + '<input class="inp" data-q placeholder="Cari nama, kode, atau scan barcode  (F2)" autocomplete="off" enterkeyhint="search"></div>' +
      '<button class="btn icon" data-scan title="Scan barcode dengan kamera">' + ic('scan') + '</button>' +
      '<button class="btn" data-bon title="Bon ditahan">' + ic('pause') + '<span class="hide-mobile">Bon ditahan</span><span class="badge dark" data-nbon>0</span></button></div>' +
      '<div class="cats" data-cats></div>' +
      '<div class="row between"><div class="sec-title">Barang <span class="muted small" data-jml></span></div><span class="tiny muted hide-mobile">Ketik angka di keyboard untuk mengisi qty · Enter = bayar</span></div>' +
      '<div class="prods" data-prods></div></div>' +
      '<aside class="order" data-order aria-label="Nota penjualan">' +
      '<div class="order-head"><div class="grow"><div class="no">Nota <span data-no class="num"></span></div><div class="tiny muted" data-info></div></div>' +
      '<button class="btn sm ghost icon" data-bersih title="Kosongkan nota">' + ic('trash') + '</button><button class="btn sm ghost icon only-mobile" data-tutupm>' + ic('down') + '</button></div>' +
      '<button class="cust" data-cust></button>' +
      '<div class="lines" data-lines></div><div class="sum" data-sum></div>' +
      '<div class="pad" data-kp="' + (['on', 'off'].indexOf(LS.get('kasir_keypad')) > -1 ? LS.get('kasir_keypad') : 'auto') + '"><div class="modes">' + [['qty', 'Qty'], ['harga', 'Harga'], ['diskon', 'Diskon'], ['ongkir', 'Ongkir']].map(([k, l]) => '<button data-mode="' + k + '">' + l + '</button>').join('') +
      '<button class="kpt" data-kpt title="Tampilkan / sembunyikan tombol angka" aria-label="Tampilkan atau sembunyikan tombol angka">' + ic('grid') + '</button></div>' +
      '<div class="buf" data-buf></div><div class="keys">' + ['1', '2', '3', '⌫', '4', '5', '6', 'C', '7', '8', '9', '+', '0', '00', '.', '−'].map(k => '<button data-k="' + k + '">' + k + '</button>').join('') + '</div></div>' +
      '<div class="order-aksi"><button class="btn primary lg block btn-bayar" data-bayar></button>' +
      '<div class="order-foot"><button class="btn" data-tahan>' + ic('pause') + 'Tahan bon</button><button class="btn" data-pw>' + ic('file') + 'Penawaran</button></div></div>' +
      '</aside></div>' +
      '<div class="pos-mobile-bar" data-mbar><div class="grow"><div class="tiny" style="opacity:.7" data-mjml></div><div class="bold num" data-mtot></div></div><button class="btn lime" data-mbuka>Lihat nota</button></div>';

    const q = $('[data-q]', el);
    q.value = Kasir.q;
    q.oninput = debounce(() => { Kasir.q = q.value; Kasir.batas = 120; Kasir.gambarProduk(); Kasir.keAtas(); }, 90);
    q.onkeydown = e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = q.value.trim().toLowerCase(); if (!v) return Kasir.bayar();
        const pas = DB.barang.find(b => String(b.barcode).toLowerCase() === v || String(b.kode).toLowerCase() === v);
        const hasil = pas ? [pas] : DB.cari(v, Kasir.kat);
        if (hasil.length === 1) { Kasir.tambah(hasil[0]); q.value = ''; Kasir.q = ''; Kasir.gambarProduk(); }
        else if (!hasil.length) UI.toast('Barang "' + q.value + '" tidak ditemukan', 'warn');
      } else if (e.key === 'Escape') { q.value = ''; Kasir.q = ''; Kasir.gambarProduk(); q.blur(); }
    };
    $('[data-scan]', el).onclick = () => Kasir.scanKamera();
    $('[data-bon]', el).onclick = () => Kasir.daftarBon();
    $('[data-cust]', el).onclick = () => Kasir.pilihPelanggan();
    $('[data-bersih]', el).onclick = async () => { if (!Kasir.st.items.length || await UI.konfirmasi('Kosongkan nota ini?', { ok: 'Kosongkan', bahaya: true })) Kasir.reset(); };
    $('[data-tutupm]', el).onclick = () => $('[data-order]', el).classList.remove('open');
    $('[data-mbuka]', el).onclick = () => $('[data-order]', el).classList.add('open');
    $$('[data-mode]', el).forEach(b => b.onclick = () => Kasir.setMode(b.dataset.mode));
    $$('[data-k]', el).forEach(b => b.onclick = () => Kasir.tekan(b.dataset.k === '−' ? '-' : b.dataset.k));
    $('[data-bayar]', el).onclick = () => Kasir.bayar();
    // Tombol angka: di layar pendek (laptop) otomatis disembunyikan; pilihan pengguna disimpan per perangkat
    const pad = $('.pad', el);
    $('[data-kpt]', el).onclick = () => { pad.dataset.kp = getComputedStyle($('.keys', pad)).display === 'none' ? 'on' : 'off'; LS.set('kasir_keypad', pad.dataset.kp); };
    $('[data-tahan]', el).onclick = () => Kasir.tahan();
    $('[data-pw]', el).onclick = () => Kasir.simpanPenawaran();

    Kasir._key = e => Kasir.keyboard(e);
    document.addEventListener('keydown', Kasir._key);
    Kasir._off = [Bus.on('db', () => { Kasir.gambarKategori(); Kasir.gambarProduk(); }), Bus.on('stok', () => Kasir.gambarProduk()), Bus.on('pool', () => Kasir.gambarKepala())];
    Kasir.gambarKategori(); Kasir.gambarProduk(); Kasir.gambarNota();
    if (!DB.siap) $('[data-prods]', el).innerHTML = UI.skel(6, 180);
    Outbox.isiPool().catch(() => { });
    if (!('ontouchstart' in window)) setTimeout(() => q.focus(), 60);
  },
  /** Gulir daftar item agar baris aktif terlihat, tanpa menggeser seluruh halaman */
  lihatBaris(ln) {
    const box = ln.closest('.lines'); if (!box || box.scrollHeight <= box.clientHeight) return;
    const a = ln.offsetTop - box.offsetTop, b = a + ln.offsetHeight;
    if (a < box.scrollTop) box.scrollTop = a; else if (b > box.scrollTop + box.clientHeight) box.scrollTop = b - box.clientHeight;
  },
  /** Daftar barang kembali ke atas (ganti kategori / pencarian) */
  keAtas() { const p = Kasir.el && $('[data-prods]', Kasir.el); if (p) p.scrollTop = 0; },
  keluar() { document.removeEventListener('keydown', Kasir._key); Kasir._off.forEach(f => f()); Kasir._off = []; Kasir.el = null; },

  /* ---------- Katalog ---------- */
  gambarKategori() {
    const el = Kasir.el && $('[data-cats]', Kasir.el); if (!el) return;
    const kat = DB.kategori();
    el.innerHTML = '<button class="cat' + (!Kasir.kat ? ' on' : '') + '" data-c=""><span class="l">Semua</span><span class="n">' + DB.barang.length + '</span></button>' +
      kat.map(k => '<button class="cat' + (Kasir.kat === k.nama ? ' on' : '') + '" data-c="' + esc(k.nama) + '"><span class="l">' + esc(k.nama) + '</span><span class="n">' + k.n + '</span></button>').join('');
    $$('[data-c]', el).forEach(b => b.onclick = () => { Kasir.kat = b.dataset.c; Kasir.batas = 120; Kasir.gambarKategori(); Kasir.gambarProduk(); Kasir.keAtas(); });
  },
  gambarProduk() {
    const el = Kasir.el && $('[data-prods]', Kasir.el); if (!el) return;
    const s = Kasir.st, list = DB.cari(Kasir.q, Kasir.kat), di = {};
    s.items.forEach(i => di[i.id_barang] = (di[i.id_barang] || 0) + num(i.qty) * (num(i.isi) || 1));
    $('[data-jml]', Kasir.el).textContent = list.length + ' item';
    if (!DB.barang.length) { el.innerHTML = DB.siap ? UI.kosong('Belum ada barang. Tambahkan di menu Barang & Stok.', 'box', '<button class="btn primary" onclick="App.pergi(\'barang\',{baru:1})">' + ic('plus') + 'Tambah barang</button>') : UI.skel(6, 180); return; }
    if (!list.length) { el.innerHTML = UI.kosong('Tidak ada barang yang cocok', 'search'); return; }
    const tipe = s.tipe;
    el.innerHTML = list.slice(0, Kasir.batas).map(b => {
      const st = num(DB.stok[b.id]), low = st <= 0 || (b.stok_min > 0 && st <= b.stok_min);
      return '<button class="prod' + (st <= 0 ? ' habis' : '') + '" data-id="' + esc(b.id) + '">' +
        '<div class="img" style="background:' + warnaDari(b.kategori) + '">' + gambarBarang(b) + '</div>' +
        '<div class="nm clamp2">' + esc(b.nama) + '</div>' +
        '<div class="mt">' + esc(b.kode) + ' · stok <span class="' + (low ? 'stok-low' : '') + '">' + F.angka(st) + '</span> ' + esc(b.satuan) + '</div>' +
        '<div class="pr"><span>' + F.rp(DB.harga(b, tipe)) + '</span><span class="tiny muted">/' + esc(b.satuan) + '</span></div>' +
        (di[b.id] ? '<span class="qbadge">' + F.angka(di[b.id]) + '</span>' : '') + '</button>';
    }).join('') + (list.length > Kasir.batas ? '<button class="btn block" data-lagi style="grid-column:1/-1">Tampilkan ' + Math.min(120, list.length - Kasir.batas) + ' lagi dari ' + (list.length - Kasir.batas) + '</button>' : '');
    $$('.prod', el).forEach(p => p.onclick = () => Kasir.tambah(DB.peta[p.dataset.id]));
    const lg = $('[data-lagi]', el); if (lg) lg.onclick = () => { Kasir.batas += 120; Kasir.gambarProduk(); };
  },

  /* ---------- Nota ---------- */
  tambah(b) {
    if (!b) return;
    const s = Kasir.st;
    if (!App.bolehTulis()) UI.toast('Langganan habis: nota tidak bisa disimpan sampai tagihan dibayar', 'warn');
    let i = s.items.findIndex(x => x.id_barang === b.id && num(x.isi) === 1);
    if (i > -1) s.items[i].qty = bulat(num(s.items[i].qty) + 1, 3);
    else { s.items.push({ id_barang: b.id, nama: b.nama, kode: b.kode, satuan: b.satuan, isi: 1, qty: 1, harga: DB.harga(b, s.tipe), manual: false, diskon: 0 }); i = s.items.length - 1; }
    const pakai = s.items.filter(x => x.id_barang === b.id).reduce((t, x) => t + num(x.qty) * num(x.isi), 0);
    if (num(DB.stok[b.id]) - pakai < 0) {
      if (DB.pengaturan().izinkan_stok_minus === '0') { s.items[i].qty = bulat(num(s.items[i].qty) - 1, 3); if (s.items[i].qty <= 0) s.items.splice(i, 1); UI.toast('Stok ' + b.nama + ' tidak cukup', 'bad'); Kasir.gambarNota(); return; }
      UI.toast('Stok ' + b.nama + ' kurang (sisa ' + F.angka(DB.stok[b.id]) + ' ' + b.satuan + ')', 'warn', 1800);
    }
    s.pilih = i; s.mode = 'qty'; s.segar = true;
    Kasir.gambarNota(); Kasir.gambarProduk();
    const ln = Kasir.el && $('.line.on', Kasir.el); if (ln) Kasir.lihatBaris(ln);
  },
  bersihkanNol() {
    const s = Kasir.st, sel = s.items[s.pilih];
    s.items = s.items.filter(i => num(i.qty) > 0);
    s.pilih = sel ? s.items.indexOf(sel) : -1;
  },
  pilih(i) { const s = Kasir.st; if (s.pilih !== i) { s.pilih = i; Kasir.bersihkanNol(); } if (s.mode === 'ongkir') s.mode = 'qty'; s.segar = true; Kasir.gambarNota(); },
  setMode(m) { const s = Kasir.st; if (m !== 'ongkir' && s.pilih < 0 && s.items.length) s.pilih = s.items.length - 1; s.mode = m; s.segar = true; Kasir.gambarNota(); },
  nilaiMode() { const s = Kasir.st, it = s.items[s.pilih]; return s.mode === 'ongkir' ? s.ongkir : it ? it[s.mode] : 0; },
  tekan(k) {
    const s = Kasir.st, it = s.items[s.pilih];
    if (k === '+' || k === '-') { if (!it) return; it.qty = Math.min(Kasir.MAKS_QTY, Math.max(0, bulat(num(it.qty) + (k === '+' ? 1 : -1), 3))); s.segar = true; Kasir.gambarNota(true); Kasir.gambarProduk(); return; }
    if (s.mode !== 'ongkir' && !it) { UI.toast('Pilih barang di nota dulu', 'warn', 1500); return; }
    let b = s.segar ? '' : String(s.buf || '');
    if (k === 'C') b = ''; else if (k === '⌫') b = s.segar ? String(Kasir.nilaiMode() || '').slice(0, -1) : b.slice(0, -1);
    else if (k === '.') { if (b.includes('.')) return; b = (b || '0') + '.'; }
    else { if (b.length > 12) return; b += k; b = b.replace(/^0+(?=\d)/, ''); }
    s.buf = b; s.segar = false;
    const v = num(b);
    if (s.mode === 'ongkir') s.ongkir = Math.round(Math.min(v, Kasir.MAKS_HARGA));
    else if (s.mode === 'qty') { if (v > Kasir.MAKS_QTY) UI.toast('Jumlah paling banyak ' + F.angka(Kasir.MAKS_QTY) + ' per baris', 'warn', 1800); it.qty = bulat(Math.min(v, Kasir.MAKS_QTY), 3); }
    else if (s.mode === 'harga') { if (v > Kasir.MAKS_HARGA) UI.toast('Harga paling besar ' + F.rp(Kasir.MAKS_HARGA), 'warn', 1800); it.harga = Math.round(Math.min(v, Kasir.MAKS_HARGA)); it.manual = true; }
    else if (s.mode === 'diskon') it.diskon = Math.min(Math.round(v), Math.round(num(it.qty) * num(it.harga)));
    Kasir.gambarNota(true);
    if (s.mode === 'qty') Kasir.gambarProduk();
  },
  keyboard(e) {
    if (UI.atas()) return;
    const t = e.target, diInput = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    if (e.key === 'F2') { e.preventDefault(); $('[data-q]', Kasir.el).focus(); return; }
    if (e.key === 'F4') { e.preventDefault(); Kasir.pilihPelanggan(); return; }
    if (e.key === 'F8') { e.preventDefault(); Kasir.tahan(); return; }
    if (e.key === 'F9') { e.preventDefault(); Kasir.bayar(); return; }
    if (diInput || e.ctrlKey || e.metaKey || e.altKey) return;
    const s = Kasir.st;
    if (/^[0-9.]$/.test(e.key)) { e.preventDefault(); Kasir.tekan(e.key); }
    else if (e.key === 'Backspace') { e.preventDefault(); Kasir.tekan('⌫'); }
    else if (e.key === '+' || e.key === '-') { e.preventDefault(); Kasir.tekan(e.key); }
    else if (e.key === 'Enter') { e.preventDefault(); Kasir.bayar(); }
    else if (e.key === 'Delete' && s.pilih > -1) { e.preventDefault(); s.items.splice(s.pilih, 1); s.pilih = Math.min(s.pilih, s.items.length - 1); Kasir.gambarNota(); Kasir.gambarProduk(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!s.items.length) return; Kasir.pilih(Math.max(0, Math.min(s.items.length - 1, s.pilih + (e.key === 'ArrowDown' ? 1 : -1)))); }
    else if (e.key.toLowerCase() === 'q') Kasir.setMode('qty'); else if (e.key.toLowerCase() === 'h') Kasir.setMode('harga'); else if (e.key.toLowerCase() === 'd') Kasir.setMode('diskon'); else if (e.key.toLowerCase() === 'o') Kasir.setMode('ongkir');
  },
  gambarKepala() {
    if (!Kasir.el) return;
    const no = Outbox.intip();
    $('[data-no]', Kasir.el).textContent = no || 'baru';
    $('[data-info]', Kasir.el).textContent = F.tgl(hariIni()) + (Kasir.st.dari_penawaran ? ' · dari ' + Kasir.st.dari_penawaran : '') + (!no ? ' · nomor menyusul' : '');
  },
  gambarNota(cepat) {
    const el = Kasir.el; if (!el) return;
    const s = Kasir.st, h = Kasir.hitung();
    Kasir.gambarKepala();
    const pel = s.id_pel ? DB.petaP[s.id_pel] : null;
    $('[data-cust]', el).innerHTML = '<div class="thumb" style="background:' + warnaDari(s.nama_pel) + '">' + esc(F.inisial(s.nama_pel)) + '</div><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(s.nama_pel) + '</div><div class="meta">Harga ' + ({ ECER: 'ecer', TUKANG: 'tukang', PROYEK: 'proyek' }[s.tipe]) + (pel && pel.saldo > 0 ? ' · piutang ' + F.rp(pel.saldo) : ' · ketuk untuk ganti (F4)') + '</div></div>' + ic('right');
    $('[data-lines]', el).innerHTML = s.items.length ? s.items.map((i, k) => {
      const b = DB.peta[i.id_barang], sats = b ? DB.satuanDari(b) : [{ satuan: i.satuan, isi: i.isi }];
      const sub = Math.round(num(i.qty) * num(i.harga)) - Kasir.dis(i);
      return '<div class="line' + (k === s.pilih ? ' on' : '') + '" data-i="' + k + '" style="' + (num(i.qty) <= 0 ? 'opacity:.45' : '') + '"><div class="thumb" style="background:' + warnaDari(b ? b.kategori : '') + '">' + gambarBarang(b) + '</div>' +
        '<div style="min-width:0"><div class="nm ellipsis">' + esc(i.nama) + '</div><div class="meta"><b class="num" style="color:var(--ink)">' + F.angka(i.qty) + '</b>' +
        (sats.length > 1 ? '<select data-sat="' + k + '" aria-label="Satuan">' + sats.map(x => '<option value="' + esc(x.satuan) + '" ' + (x.satuan === i.satuan ? 'selected' : '') + '>' + esc(x.satuan) + '</option>').join('') + '</select>' : esc(i.satuan)) +
        '× <span class="num">' + F.angka(i.harga) + '</span>' + (i.manual ? ' <span class="badge warn" style="padding:0 5px">manual</span>' : '') + (Kasir.dis(i) ? ' <span style="color:var(--danger)">−' + F.angka(Kasir.dis(i)) + '</span>' : '') + '</div></div>' +
        '<div><div class="sub">' + F.rp(sub) + '</div><button class="x" data-del="' + k + '" aria-label="Hapus">' + ic('x') + '</button></div></div>';
    }).join('') : '<div class="empty" style="padding:24px 10px">' + ic('cart') + '<div>Pilih barang di sebelah kiri,<br>atau scan barcode.</div></div>';
    $('[data-sum]', el).innerHTML = '<div class="r"><span class="muted">Subtotal (' + h.jml + ' item)</span><span>' + F.rp(h.subtotal + h.diskonItem) + '</span></div>' +
      (h.diskonItem ? '<div class="r"><span class="muted">Diskon barang</span><span style="color:var(--danger)">−' + F.rp(h.diskonItem) + '</span></div>' : '') +
      (h.ongkir ? '<div class="r"><span class="muted">Ongkos kirim</span><span>' + F.rp(h.ongkir) + '</span></div>' : '') +
      '<div class="r tot"><span>Total</span><span>' + F.rp(h.total) + '</span></div>';
    $$('[data-mode]', el).forEach(b => b.classList.toggle('on', b.dataset.mode === s.mode));
    const label = { qty: 'Qty', harga: 'Harga satuan', diskon: 'Diskon baris (Rp)', ongkir: 'Ongkos kirim' }[s.mode];
    const it = s.items[s.pilih];
    $('[data-buf]', el).innerHTML = '<span>' + label + (s.mode !== 'ongkir' && it ? ' · ' + esc(it.nama.slice(0, 22)) : '') + '</span><b>' + (s.segar ? F.angka(Kasir.nilaiMode()) : (s.buf || '0')) + '</b>';
    $('[data-bayar]', el).innerHTML = ic('card') + 'Bayar · ' + F.rp(h.total);
    $('[data-mjml]', el).textContent = h.jml + ' item di nota';
    $('[data-mtot]', el).textContent = F.rp(h.total);
    $('[data-mbar]', el).style.display = h.jml ? '' : 'none';
    $('[data-nbon]', el).textContent = (LS.get('bon_' + App.tokoId(), [])).length;
    $$('.line', el).forEach(ln => ln.onclick = e => { if (e.target.closest('select,button')) return; Kasir.pilih(+ln.dataset.i); });
    $$('[data-del]', el).forEach(b => b.onclick = () => { const k = +b.dataset.del; s.items.splice(k, 1); if (s.pilih >= k) s.pilih--; if (s.pilih < 0 && s.items.length) s.pilih = 0; Kasir.gambarNota(); Kasir.gambarProduk(); });
    $$('[data-sat]', el).forEach(sel => sel.onchange = () => {
      const i = s.items[+sel.dataset.sat], b = DB.peta[i.id_barang], x = DB.satuanDari(b).find(z => z.satuan === sel.value);
      i.satuan = x.satuan; i.isi = num(x.isi) || 1; i.harga = DB.harga(b, s.tipe, x); i.manual = false; s.pilih = +sel.dataset.sat; s.segar = true;
      Kasir.gambarNota(); Kasir.gambarProduk();
    });
    if (!cepat) { const ln = $('.line.on', el); if (ln) Kasir.lihatBaris(ln); }
    Kasir.simpanLokal();
  },
  setTipe(tipe) {
    const s = Kasir.st; s.tipe = tipe;
    s.items.forEach(i => { if (i.manual) return; const b = DB.peta[i.id_barang]; if (!b) return; const x = DB.satuanDari(b).find(z => z.satuan === i.satuan); i.harga = DB.harga(b, tipe, x); });
  },
  reset() { Kasir.st = Kasir.baru(); LS.set(Kasir.kunci(), Kasir.st); Kasir.gambarNota(); Kasir.gambarProduk(); if (Kasir.el) $('[data-order]', Kasir.el).classList.remove('open'); },

  /* ---------- Pelanggan ---------- */
  pilihPelanggan() {
    const s = Kasir.st;
    const m = UI.modal({
      judul: 'Pelanggan & harga',
      isi: '<div class="field"><label>Tingkat harga</label><div class="seg" data-tipe>' + [['ECER', 'Ecer'], ['TUKANG', 'Tukang'], ['PROYEK', 'Proyek']].map(([k, l]) => '<button data-t="' + k + '" class="' + (s.tipe === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>' +
        '<div class="search mt">' + ic('search') + '<input class="inp" data-cq placeholder="Cari nama atau nomor HP"></div><div class="list mt-s" data-cl style="max-height:46vh;overflow:auto"></div>',
      kaki: '<button class="btn" data-baru>' + ic('plus') + 'Pelanggan baru</button>'
    });
    const gambar = () => {
      const q = $('[data-cq]', m.el).value.toLowerCase().trim();
      const list = DB.pelanggan.filter(p => !q || p._q.includes(q)).slice(0, 80);
      $('[data-cl]', m.el).innerHTML = '<div class="li click" data-p=""><div class="thumb" style="background:var(--line-2)">' + ic('user') + '</div><div class="grow"><div class="ttl">Umum</div><div class="meta">Pembeli tanpa nama (tidak bisa hutang)</div></div></div>' +
        list.map(p => '<div class="li click" data-p="' + esc(p.id) + '"><div class="thumb" style="background:' + warnaDari(p.nama) + '">' + esc(F.inisial(p.nama)) + '</div><div class="grow"><div class="ttl">' + esc(p.nama) + ' ' + UI.badgeTipe(p.tipe) + '</div><div class="meta">' + esc(F.hp(p.no_hp) || '-') + (p.alamat ? ' · ' + esc(p.alamat) : '') + '</div></div>' + (p.saldo > 0 ? '<span class="badge warn">' + F.rp(p.saldo) + '</span>' : '') + '</div>').join('');
      $$('[data-p]', m.el).forEach(li => li.onclick = () => {
        const p = DB.petaP[li.dataset.p];
        s.id_pel = p ? p.id : ''; s.nama_pel = p ? p.nama : 'Umum';
        Kasir.setTipe(p ? ({ TUKANG: 'TUKANG', PROYEK: 'PROYEK' }[p.tipe] || 'ECER') : 'ECER');
        m.tutup(); Kasir.gambarNota(); Kasir.gambarProduk();
      });
    };
    $('[data-cq]', m.el).oninput = debounce(gambar, 80);
    $$('[data-t]', m.el).forEach(b => b.onclick = () => { Kasir.setTipe(b.dataset.t); $$('[data-t]', m.el).forEach(x => x.classList.toggle('on', x === b)); Kasir.gambarNota(); Kasir.gambarProduk(); });
    $('[data-baru]', m.el).onclick = () => Kontak.form('pelanggan', null, p => { s.id_pel = p.id; s.nama_pel = p.nama; Kasir.setTipe({ TUKANG: 'TUKANG', PROYEK: 'PROYEK' }[p.tipe] || 'ECER'); m.tutup(); Kasir.gambarNota(); Kasir.gambarProduk(); });
    gambar();
  },

  /* ---------- Pembayaran ---------- */
  bayar() {
    const s = Kasir.st;
    Kasir.bersihkanNol();
    if (!s.items.length) return UI.toast('Nota masih kosong', 'warn');
    const lewat = s.items.find(i => num(i.qty) > Kasir.MAKS_QTY || num(i.harga) > Kasir.MAKS_HARGA);
    if (lewat) return UI.toast('Jumlah atau harga ' + lewat.nama + ' terlalu besar. Periksa lagi.', 'warn');
    if (!App.bolehTulis()) return App.tandaiHabis('Masa aktif toko habis. Hubungi admin untuk membuka fitur simpan.');
    const set = DB.pengaturan(), pel = s.id_pel ? DB.petaP[s.id_pel] : null;
    const st = { metode: 'TUNAI', pilih: 'TUNAI', diskon: 0, ongkir: num(s.ongkir), diterima: '', dp: '', jt: tambahHari(hariIni(), num(set.tempo_hari) || 30), kirim: !!s.kirim, catatan: s.catatan || '' };
    const kirim = Object.assign({ penerima: pel ? pel.nama : '', no_hp: pel ? F.hp(pel.no_hp) : '', alamat: pel ? pel.alamat || '' : '', tanggal: hariIni(), sopir: '', armada: '', catatan: '' }, s.kirim || {});
    const m = UI.modal({
      judul: 'Bayar · ' + esc(Outbox.intip() || 'nota baru'), ukuran: 'lg',
      isi: '<div class="grid g2 g-1m bayar" style="align-items:start"><div class="stack">' +
        '<div class="paytop"><div><div class="small muted">Total tagihan</div><div class="tiny muted" data-rinci></div></div><div class="t num" data-total></div></div>' +
        '<div class="field"><label>Pilih metode bayar</label><div class="methods">' + [['TUNAI', 'Tunai'], ['TRANSFER', 'Transfer'], ['QRIS', 'QRIS'], ['HUTANG', 'Hutang'], ['DP', 'Sebagian (DP)']].map(([k, l]) => '<button data-met="' + k + '">' + l + '</button>').join('') + '</div></div>' +
        '<div class="opsi" data-detail></div></div>' +
        '<div class="stack"><div class="card flat pad-s" style="background:var(--soft)"><div class="row between"><div><div class="bold small">Pelanggan</div><div class="small">' + esc(s.nama_pel) + (pel ? ' ' + UI.badgeTipe(pel.tipe) : '') + (pel && pel.saldo > 0 ? '<div class="tiny muted">Hutang ' + F.rp(pel.saldo) + (pel.limit_hutang > 0 ? ' · sisa limit ' + F.rp(Math.max(0, pel.limit_hutang - pel.saldo)) : '') + '</div>' : '') + '</div></div><button class="btn sm" data-gpel>Ganti</button></div></div>' +
        '<div class="fgrid"><div class="field"><label>Diskon nota (Rp)</label><input class="inp num" data-disk inputmode="numeric" value=""></div><div class="field"><label>Ongkos kirim (Rp)</label><input class="inp num" data-ongkir inputmode="numeric" value="' + (st.ongkir || '') + '"></div></div>' +
        '<label class="check"><input type="checkbox" data-kirimc ' + (st.kirim ? 'checked' : '') + '> ' + ic('truck') + ' Barang diantar (buat surat jalan)</label><div data-kirimf class="stack ' + (st.kirim ? '' : 'hide') + '"></div>' +
        '<div class="field"><label>Catatan nota</label><input class="inp" data-cat maxlength="300" value="' + esc(st.catatan) + '" placeholder="Opsional"></div></div></div>',
      kaki: '<button class="btn hide-mobile" data-batal>Batal</button><span class="small" data-err style="color:var(--danger);flex:1"></span><button class="btn" data-simpan>Simpan</button><button class="btn dark lg" data-cetak>' + ic('print') + 'Simpan & cetak</button>'
    });
    const tot = () => { const h = Kasir.hitung(); return Math.max(0, h.subtotal - Math.min(num(st.diskon), h.subtotal) + num(st.ongkir)); };
    const hit = () => {
      const T = tot();
      let dibayar = 0, diterima = 0;
      if (st.metode === 'TUNAI') { diterima = st.diterima === '' ? T : num(st.diterima); dibayar = Math.min(diterima, T); }
      else if (st.metode === 'HUTANG') { dibayar = Math.min(num(st.dp), T); diterima = dibayar; }
      else { dibayar = T; diterima = T; }
      return { T, dibayar, diterima, sisa: T - dibayar, kembali: st.metode === 'TUNAI' ? Math.max(0, diterima - T) : 0 };
    };
    const gambarDetail = () => {
      const d = $('[data-detail]', m.el), T = tot();
      $$('[data-met]', m.el).forEach(b => b.classList.toggle('on', b.dataset.met === st.pilih));
      if (st.metode === 'TUNAI') {
        const saran = [T, Math.ceil(T / 5000) * 5000, Math.ceil(T / 10000) * 10000, Math.ceil(T / 50000) * 50000, Math.ceil(T / 100000) * 100000].filter((v, i, a) => v >= T && a.indexOf(v) === i).slice(0, 4);
        d.innerHTML = '<div class="field"><label>Uang diterima</label><input class="inp num" data-terima inputmode="numeric" style="height:52px;font-size:20px;font-weight:600;text-align:left" placeholder="' + F.angka(T) + '" value="' + esc(st.diterima) + '"></div>' +
          '<div class="quick mt-s">' + saran.map((v, i) => '<button data-cepat="' + v + '">' + (i === 0 ? 'Uang pas' : F.rp(v)) + '</button>').join('') + '</div><div class="kembali mt" data-kembali></div>';
        const inp = $('[data-terima]', d);
        const tandaiCepat = () => $$('[data-cepat]', d).forEach(b => b.classList.toggle('on', st.diterima !== '' && b.dataset.cepat === String(num(st.diterima))));
        inp.oninput = () => { st.diterima = inp.value.replace(/\D/g, ''); tandaiCepat(); gambarKembali(); };
        $$('[data-cepat]', d).forEach(b => b.onclick = () => { st.diterima = b.dataset.cepat; inp.value = b.dataset.cepat; tandaiCepat(); gambarKembali(); });
        tandaiCepat();
        if (!('ontouchstart' in window)) setTimeout(() => inp.focus(), 30);
      } else if (st.metode === 'HUTANG') {
        const dpOn = st.pilih === 'DP';
        d.innerHTML = '<div class="fgrid">' + (dpOn ? '<div class="field"><label>Dibayar sekarang (Rp)</label><input class="inp num" data-dp inputmode="numeric" value="' + esc(st.dp) + '" placeholder="0"></div>' : '') +
          '<div class="field' + (dpOn ? '' : ' full') + '"><label>Jatuh tempo</label><input class="inp" type="date" data-jt value="' + st.jt + '"><small class="tiny muted">Bawaan +' + (num(set.tempo_hari) || 30) + ' hari</small></div></div><div class="kembali minus mt" data-kembali></div><div data-limit></div>';
        const dpi = $('[data-dp]', d); if (dpi) { dpi.oninput = e => { st.dp = e.target.value.replace(/\D/g, ''); gambarKembali(); }; if (!('ontouchstart' in window)) setTimeout(() => dpi.focus(), 30); }
        $('[data-jt]', d).onchange = e => st.jt = e.target.value;
      } else d.innerHTML = '<div class="banner info small">' + ic('info') + '<div>Pastikan dana ' + (st.metode === 'QRIS' ? 'QRIS' : 'transfer') + ' sebesar <b>' + F.rp(T) + '</b> sudah masuk sebelum menyimpan.</div></div>';
      gambarKembali();
    };
    const gambarKembali = () => {
      const h = hit(), k = $('[data-kembali]', m.el);
      $('[data-total]', m.el).textContent = F.rp(h.T);
      const hh = Kasir.hitung();
      $('[data-rinci]', m.el).textContent = hh.jml + ' item' + (num(st.diskon) ? ' · diskon ' + F.rp(st.diskon) : '') + (num(st.ongkir) ? ' · ongkir ' + F.rp(st.ongkir) : '');
      if (k) {
        if (h.sisa > 0) { k.className = 'kembali minus mt'; k.innerHTML = '<span>Sisa jadi piutang</span><span class="num">' + F.rp(h.sisa) + '</span>'; }
        else { k.className = 'kembali mt'; k.innerHTML = '<span>Kembalian</span><span class="num" style="font-size:20px">' + F.rp(h.kembali) + '</span>'; }
      }
      const err = h.sisa > 0 && !s.id_pel ? 'Sisa pembayaran hanya bisa dicatat sebagai hutang bila pelanggan dipilih.' : '';
      const lim = pel && pel.limit_hutang > 0 && h.sisa > 0 && pel.saldo + h.sisa > pel.limit_hutang ? 'Peringatan: melebihi limit hutang pelanggan (' + F.rp(pel.limit_hutang) + ').' : '';
      $('[data-err]', m.el).textContent = err || (lim && !$('[data-limit]', m.el) ? lim : '');
      $('[data-err]', m.el).style.color = err ? 'var(--danger)' : 'var(--warning)';
      const bl = $('[data-limit]', m.el);
      if (bl) bl.innerHTML = lim ? '<div class="banner small mt">' + ic('alert') + '<div>Sisa hutang melebihi limit pelanggan (limit ' + F.rp(pel.limit_hutang) + ' · saldo saat ini ' + F.rp(pel.saldo) + ').</div></div>' : '';
      $('[data-simpan]', m.el).disabled = $('[data-cetak]', m.el).disabled = !!err;
    };
    const gambarKirim = () => {
      $('[data-kirimf]', m.el).innerHTML = '<div class="fgrid"><div class="field"><label>Penerima</label><input class="inp" data-kv="penerima" value="' + esc(kirim.penerima) + '"></div><div class="field"><label>No. HP</label><input class="inp" data-kv="no_hp" inputmode="tel" value="' + esc(kirim.no_hp) + '"></div>' +
        '<div class="field full"><label>Alamat antar</label><textarea class="inp" rows="2" data-kv="alamat">' + esc(kirim.alamat) + '</textarea></div><div class="field"><label>Tanggal antar</label><input class="inp" type="date" data-kv="tanggal" value="' + esc(kirim.tanggal) + '"></div>' +
        '<div class="field"><label>Sopir / armada</label><div class="row gap-s"><input class="inp" data-kv="sopir" placeholder="Sopir" value="' + esc(kirim.sopir) + '"><input class="inp" data-kv="armada" placeholder="Armada" value="' + esc(kirim.armada) + '"></div></div></div>';
      $$('[data-kv]', m.el).forEach(i => i.oninput = () => kirim[i.dataset.kv] = i.value);
    };
    $('[data-disk]', m.el).oninput = e => {
      const maks = Math.max(0, Kasir.hitung().subtotal), v = num(e.target.value.replace(/\D/g, ''));
      st.diskon = Math.min(v, maks);
      if (v > maks) { e.target.value = String(maks); UI.toast('Diskon nota paling besar ' + F.rp(maks), 'warn', 1800); }
      gambarDetail();
    };
    $('[data-ongkir]', m.el).oninput = e => { st.ongkir = num(e.target.value.replace(/\D/g, '')); s.ongkir = st.ongkir; gambarDetail(); };
    $$('[data-met]', m.el).forEach(b => b.onclick = () => {
      st.pilih = b.dataset.met; st.metode = st.pilih === 'DP' ? 'HUTANG' : st.pilih;
      if (st.pilih === 'HUTANG') st.dp = '';
      gambarDetail();
    });
    $('[data-batal]', m.el).onclick = () => m.tutup();
    $('[data-kirimc]', m.el).onchange = e => { st.kirim = e.target.checked; $('[data-kirimf]', m.el).classList.toggle('hide', !st.kirim); if (st.kirim) gambarKirim(); };
    $('[data-cat]', m.el).oninput = e => st.catatan = e.target.value;
    $('[data-gpel]', m.el).onclick = () => { m.tutup(); Kasir.pilihPelanggan(); };
    if (st.kirim) gambarKirim();
    gambarDetail();
    const simpan = async cetak => {
      const h = hit();
      if (st.kirim && !String(kirim.alamat).trim()) return UI.toast('Isi alamat pengiriman', 'bad');
      const btn = $(cetak ? '[data-cetak]' : '[data-simpan]', m.el);
      await UI.sibuk(btn, async () => {
        const id = await Outbox.ambilNomor();
        const metode = st.metode === 'TUNAI' && h.sisa > 0 && h.dibayar === 0 ? 'HUTANG' : st.metode;
        const nota = {
          id, tanggal: hariIni(), waktu: sekarangStr(), id_pelanggan: s.id_pel, nama_pelanggan: s.nama_pel, tipe_harga: s.tipe,
          items: s.items.map(i => ({ id_barang: i.id_barang, nama: i.nama, satuan: i.satuan, isi: num(i.isi) || 1, qty: num(i.qty), harga: num(i.harga), diskon: Kasir.dis(i) })),
          diskon: num(st.diskon), ongkir: num(st.ongkir), dibayar: h.dibayar, diterima: h.diterima, metode, jatuh_tempo: h.sisa > 0 ? st.jt : '', catatan: st.catatan,
          kirim: st.kirim ? Object.assign({}, kirim) : null, dari_penawaran: s.dari_penawaran || '', perangkat: Kasir.perangkat(), total_tampil: h.T
        };
        Outbox.tambah(nota);
        if (s.id_pel && h.sisa > 0 && DB.petaP[s.id_pel]) DB.petaP[s.id_pel].saldo += h.sisa;
        const salin = JSON.parse(JSON.stringify(nota));
        m.tutup();
        Kasir.reset();
        const data = await Struk.dataNota(Object.assign(salin, { subtotal: Kasir.subtotalDari(salin.items), total: h.T, sisa: h.sisa, dibayar: h.dibayar, diterima: h.diterima, metode: salin.metode }));
        Struk.pratinjau({ jenis: 'STRUK', data, wa: pel && pel.no_hp, setelahSimpan: 'Nota ' + id + ' tersimpan · ' + (h.sisa > 0 ? 'sisa ' + F.rp(h.sisa) : h.kembali ? 'kembalian ' + F.rp(h.kembali) : 'lunas'), cetakLangsung: cetak });
      });
    };
    $('[data-simpan]', m.el).onclick = () => simpan(false);
    $('[data-cetak]', m.el).onclick = () => simpan(true);
    m.el.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.target.matches('textarea') && !$('[data-cetak]', m.el).disabled) { e.preventDefault(); simpan(true); } });
  },
  subtotalDari: items => items.reduce((t, i) => t + Math.round(num(i.qty) * num(i.harga)) - Kasir.dis(i), 0),
  perangkat() { let d = LS.get('perangkat'); if (!d) { d = 'D' + Math.random().toString(36).slice(2, 8).toUpperCase(); LS.set('perangkat', d); } return d; },

  /* ---------- Bon ditahan ---------- */
  tahan() {
    const s = Kasir.st; Kasir.bersihkanNol();
    if (!s.items.length) return UI.toast('Nota masih kosong', 'warn');
    const a = LS.get('bon_' + App.tokoId(), []);
    a.unshift({ t: Date.now(), st: JSON.parse(JSON.stringify(s)), total: Kasir.hitung().total });
    LS.set('bon_' + App.tokoId(), a.slice(0, 30));
    Kasir.reset();
    UI.toast('Bon ditahan. Buka lagi lewat tombol "Bon ditahan".', 'ok');
  },
  daftarBon() {
    const a = LS.get('bon_' + App.tokoId(), []);
    const m = UI.modal({
      judul: 'Bon ditahan', laci: true,
      isi: a.length ? '<div class="list">' + a.map((b, i) => '<div class="li"><div class="grow"><div class="ttl">' + esc(b.st.nama_pel) + ' · ' + F.rp(b.total) + '</div><div class="meta">' + b.st.items.length + ' barang · ' + new Date(b.t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) + '</div></div><button class="btn sm primary" data-buka="' + i + '">Buka</button><button class="btn sm ghost" data-hps="' + i + '">' + ic('trash') + '</button></div>').join('') + '</div>' : UI.kosong('Tidak ada bon yang ditahan', 'pause')
    });
    $$('[data-buka]', m.el).forEach(b => b.onclick = async () => {
      const i = +b.dataset.buka;
      if (Kasir.st.items.length) { if (!(await UI.konfirmasi('Nota yang sedang dibuka akan ikut ditahan. Lanjutkan?'))) return; }
      const arr = LS.get('bon_' + App.tokoId(), []), bon = arr.splice(i, 1)[0];
      if (Kasir.st.items.length) arr.unshift({ t: Date.now(), st: JSON.parse(JSON.stringify(Kasir.st)), total: Kasir.hitung().total });
      LS.set('bon_' + App.tokoId(), arr);
      Kasir.st = bon.st; Kasir.st.segar = true;
      m.tutup(); Kasir.gambarNota(); Kasir.gambarProduk();
    });
    $$('[data-hps]', m.el).forEach(b => b.onclick = async () => { if (!(await UI.konfirmasi('Hapus bon ini?', { bahaya: true, ok: 'Hapus' }))) return; const arr = LS.get('bon_' + App.tokoId(), []); arr.splice(+b.dataset.hps, 1); LS.set('bon_' + App.tokoId(), arr); m.tutup(); Kasir.daftarBon(); Kasir.gambarNota(); });
  },

  /* ---------- Penawaran ---------- */
  async simpanPenawaran() {
    const s = Kasir.st; Kasir.bersihkanNol();
    if (!s.items.length) return UI.toast('Nota masih kosong', 'warn');
    const hari = await UI.tanya('Simpan sebagai penawaran', { label: 'Berlaku berapa hari?', nilai: '7', tipe: 'number', ok: 'Simpan & cetak' });
    if (hari === null) return;
    const h = Kasir.hitung();
    try {
      const pw = await API.call('penawaran.simpan', { penawaran: { id_pelanggan: s.id_pel, nama_pelanggan: s.nama_pel, tipe_harga: s.tipe, items: s.items.map(i => ({ id_barang: i.id_barang, nama: i.nama, satuan: i.satuan, isi: i.isi, qty: i.qty, harga: i.harga, diskon: Kasir.dis(i) })), diskon: 0, ongkir: s.ongkir, subtotal: h.subtotal, total: h.total, berlaku_hari: num(hari) || 7 } });
      API.lupakan('penawaran.');
      Kasir.reset();
      Struk.pratinjau({ jenis: 'PENAWARAN', data: Struk.dataPenawaran(pw), setelahSimpan: 'Penawaran ' + pw.id + ' tersimpan' });
    } catch (e) { UI.toast(e.message, 'bad'); }
  },
  muatPenawaran(pw) {
    const isi = pw.isi || {};
    Kasir.st = Object.assign(Kasir.baru(), {
      id_pel: pw.id_pelanggan || '', nama_pel: pw.nama_pelanggan || 'Umum', tipe: pw.tipe_harga || 'ECER', ongkir: num(isi.ongkir), dari_penawaran: pw.id,
      items: (isi.items || []).map(i => Object.assign({ manual: true }, i)), pilih: 0
    });
    LS.set(Kasir.kunci(), Kasir.st);
    App.pergi('kasir');
  },

  /* ---------- Scan kamera (BarcodeDetector) ---------- */
  async scanKamera() {
    if (!('BarcodeDetector' in window)) return UI.toast('Scan kamera belum didukung browser ini. Pakai scanner USB/Bluetooth atau ketik kode barang.', 'warn', 4500);
    let stream, jalan = true;
    const m = UI.modal({ judul: 'Scan barcode', ukuran: 'sm', isi: '<video playsinline muted style="width:100%;border-radius:16px;background:#000;aspect-ratio:4/3;object-fit:cover"></video><p class="small muted center">Arahkan kamera ke barcode barang</p>', onTutup: () => { jalan = false; stream && stream.getTracks().forEach(t => t.stop()); } });
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const v = $('video', m.el); v.srcObject = stream; await v.play();
      const det = new BarcodeDetector();
      while (jalan) {
        const kode = (await det.detect(v).catch(() => []))[0];
        if (kode) {
          const val = String(kode.rawValue).toLowerCase(), b = DB.barang.find(x => String(x.barcode).toLowerCase() === val || String(x.kode).toLowerCase() === val);
          if (b) { Kasir.tambah(b); UI.toast(b.nama + ' ditambahkan', 'ok', 1200); if (navigator.vibrate) navigator.vibrate(60); await sleep(1200); }
          else { UI.toast('Barcode ' + kode.rawValue + ' belum terdaftar', 'warn'); await sleep(1500); }
        }
        await sleep(180);
      }
    } catch (e) { UI.toast('Kamera tidak bisa dibuka: ' + e.message, 'bad'); m.tutup(); }
  }
};
Hal.kasir = { render: el => Kasir.render(el), keluar: () => Kasir.keluar() };
window.Kasir = Kasir;
