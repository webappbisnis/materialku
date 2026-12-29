/* MaterialKu — Laporan: penjualan, laba rugi, barang, persediaan, pembelian, tutup kasir (Excel & PDF) */
'use strict';
Hal.laporan = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div class="toolbar" data-bar><div data-rng></div><span class="grow"></span><button class="btn sm" data-xl>' + ic('download') + 'Excel</button><button class="btn sm" data-pdf>' + ic('file') + 'PDF</button></div><div data-isi></div></div>';
    const tab = q.tab || 'penjualan';
    Tab.bar($('[data-tabs]', el), [['penjualan', 'Penjualan'], ['labarugi', 'Laba rugi'], ['barang', 'Barang terlaris'], ['persediaan', 'Persediaan'], ['pembelian', 'Pembelian'], ['kasir', 'Tutup kasir']], tab, t => Lap.buka(el, t));
    UI.rentang($('[data-rng]', el), { dari: Lap.r.dari, sampai: Lap.r.sampai, preset: Lap.r.p, onUbah: (d, s) => { Lap.r = { dari: d, sampai: s, p: '' }; Lap.buka(el, Lap.tab); } });
    $('[data-xl]', el).onclick = e => Lap.data && UI.sibuk(e.currentTarget, () => Lap.ekspor('xl'));
    $('[data-pdf]', el).onclick = e => Lap.data && UI.sibuk(e.currentTarget, () => Lap.ekspor('pdf'));
    Lap.buka(el, tab);
  },
  tema() { const v = $('#view'); if (v && Lap.data) Lap.gambar(v); }
};

const Lap = {
  r: { dari: awalBulan(), sampai: hariIni(), p: 'bulan' }, tab: 'penjualan', data: null,
  sub: () => F.tgl(Lap.r.dari) + ' – ' + F.tgl(Lap.r.sampai),
  buka(el, tab) {
    Lap.tab = tab; Lap.data = null;
    $('[data-rng]', el).style.visibility = tab === 'persediaan' ? 'hidden' : '';
    const isi = $('[data-isi]', el);
    isi.innerHTML = '<div class="grid g4">' + UI.skel(1, 96).repeat(4) + '</div>' + UI.skel(6);
    const data = tab === 'persediaan' ? {} : { dari: Lap.r.dari, sampai: Lap.r.sampai };
    API.swr('lap.' + tab, data, d => { if (Lap.tab !== tab || !el.isConnected) return; Lap.data = d; Lap.gambar(el); }).catch(e => { isi.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  kpi: (l, v, cls = '', d = '') => '<div class="kpi ' + cls + '"><div class="lbl">' + l + '</div><div class="val">' + v + '</div>' + (d ? '<div class="delta">' + d + '</div>' : '') + '</div>',
  gambar(el) {
    const d = Lap.data, isi = $('[data-isi]', el), K = Lap.kpi;
    if (Lap.tab === 'penjualan') {
      const s = d.ringkas, rows = unpack(d.rows);
      isi.innerHTML = '<div class="stack"><div class="grid g4">' + K('Omzet', F.rp(s.omzet), 'dark', s.nota + ' nota' + (s.batal ? ' · ' + s.batal + ' batal' : '')) + K('Laba kotor', F.rp(s.laba), 'lime', s.omzet ? 'Margin ' + bulat(s.laba / s.omzet * 100, 1) + '%' : '') + K('Rata-rata per nota', F.rp(s.nota ? s.omzet / s.nota : 0)) + K('Belum dibayar', F.rp(s.sisa), '', 'Diskon ' + F.rp(s.diskon) + ' · ongkir ' + F.rp(s.ongkir)) + '</div>' +
        '<div class="grid g3 g-1m"><div class="card span2"><div class="card-title">' + ic('chart') + 'Omzet & laba harian</div><div data-g style="min-height:230px"></div></div><div class="card"><div class="card-title">' + ic('card') + 'Per cara bayar</div><div data-d></div></div></div>' +
        '<div class="card"><div class="card-title">' + ic('receipt') + 'Daftar nota</div><div data-t></div></div></div>';
      requestAnimationFrame(() => Grafik.batang($('[data-g]', isi), { label: d.perHari.map(x => F.tglS(x.tanggal)), seri: [{ nama: 'Omzet', data: d.perHari.map(x => x.omzet), warna: 'var(--primary)' }], garis: { nama: 'Laba', data: d.perHari.map(x => x.laba), warna: '#1F9D6B' } }));
      const W = { TUNAI: document.documentElement.dataset.theme === 'dark' ? '#D4D4D8' : '#2A2A2F', TRANSFER: '#8B5CF6', QRIS: '#4F9CF9', HUTANG: '#E6A23C' };
      Grafik.donat($('[data-d]', isi), Object.keys(d.perMetode).map(k => ({ l: k.charAt(0) + k.slice(1).toLowerCase(), v: d.perMetode[k], w: W[k] || '#999' })));
      Tabel.render($('[data-t]', isi), { kunci: 'lapj', baris: rows, klik: r => Penjualan.detail(r.id), kolom: [{ k: 'id', label: 'No.' }, { k: 'tanggal', label: 'Tanggal', f: r => F.tgl(r.tanggal) }, { k: 'nama_pelanggan', label: 'Pelanggan' }, { k: 'total', label: 'Total', r: 1, f: r => F.rp(r.total) }, { k: 'laba', label: 'Laba', r: 1, f: r => F.rp(r.laba) }, { k: 'metode', label: 'Bayar', f: r => esc(String(r.metode).toLowerCase()) }, { k: 'status', label: 'Status', f: r => r.status === 'BATAL' ? UI.badgeStatus('BATAL') : UI.badgeStatus(r.status_bayar) }] });
    } else if (Lap.tab === 'labarugi') {
      const baris = (l, v, o = {}) => '<div class="r' + (o.tot ? ' tot' : '') + '"' + (o.ind ? ' style="padding-left:16px"' : '') + '><span class="' + (o.tot ? '' : 'muted') + '">' + l + '</span><span class="' + (o.cls || '') + '">' + v + '</span></div>';
      isi.innerHTML = '<div class="stack"><div class="grid g4">' + K('Omzet', F.rp(d.omzet), 'dark', d.nota + ' nota') + K('Laba kotor', F.rp(d.laba_kotor), '', 'Margin ' + d.margin + '%') + K('Pengeluaran', F.rp(d.pengeluaran)) + K('Laba bersih', F.rp(d.laba_bersih), d.laba_bersih >= 0 ? 'lime' : '', d.omzet ? 'Margin bersih ' + bulat(d.laba_bersih / d.omzet * 100, 1) + '%' : '') + '</div>' +
        '<div class="grid g2 g-1m" style="align-items:start"><div class="card"><div class="card-title">' + ic('file') + 'Laporan laba rugi · ' + Lap.sub() + '</div><div class="sum">' +
        baris('Penjualan kotor (sebelum diskon)', F.rp(d.omzet - d.ongkir + d.diskon)) + baris('Diskon', '−' + F.rp(d.diskon), { ind: 1 }) + baris('Ongkos kirim diterima', F.rp(d.ongkir), { ind: 1 }) + baris('Omzet bersih', F.rp(d.omzet), { tot: 1 }) +
        baris('Harga pokok penjualan (HPP)', '−' + F.rp(d.hpp)) + baris('Laba kotor', F.rp(d.laba_kotor), { tot: 1, cls: 'up' }) +
        d.pengeluaranKategori.map(k => baris(esc(k.kategori), '−' + F.rp(k.jumlah), { ind: 1 })).join('') + baris('Total pengeluaran', '−' + F.rp(d.pengeluaran)) +
        baris('LABA BERSIH', F.rp(d.laba_bersih), { tot: 1, cls: d.laba_bersih >= 0 ? 'up' : 'down' }) + '</div></div>' +
        '<div class="card"><div class="card-title">' + ic('cash') + 'Arus kas toko</div><div class="sum">' + baris('Kas masuk (tunai)', F.rp(d.kas.masuk), { cls: 'up' }) + baris('Kas keluar (tunai)', '−' + F.rp(d.kas.keluar), { cls: 'down' }) + baris('Selisih kas', F.rp(d.kas.masuk - d.kas.keluar), { tot: 1 }) +
        baris('Piutang baru (bon)', F.rp(d.kas.piutang_baru)) + baris('Piutang diterima', F.rp(d.kas.terima_piutang)) + baris('Pembelian barang', F.rp(d.kas.pembelian)) + baris('Bayar hutang supplier', F.rp(d.kas.bayar_hutang)) + '</div>' +
        '<div class="small muted mt">Laba dihitung dari HPP rata-rata saat barang terjual, jadi pembelian stok tidak mengurangi laba sampai barangnya laku.</div></div></div>' +
        '<div class="card"><div class="card-title">' + ic('chart') + 'Laba kotor vs pengeluaran per hari</div><div data-g style="min-height:230px"></div></div></div>';
      requestAnimationFrame(() => Grafik.batang($('[data-g]', isi), { label: d.harian.map(x => F.tglS(x.tanggal)), seri: [{ nama: 'Laba kotor', data: d.harian.map(x => x.laba), warna: '#1F9D6B' }, { nama: 'Pengeluaran', data: d.harian.map(x => x.pengeluaran), warna: '#E5484D' }], garis: { nama: 'Laba bersih', data: d.harian.map(x => x.bersih), warna: 'var(--primary)' } }));
    } else if (Lap.tab === 'barang') {
      const t = d.terlaris, tot = t.reduce((s, x) => s + x.omzet, 0);
      isi.innerHTML = '<div class="stack"><div class="grid g4">' + K('Jenis barang terjual', t.length, 'dark') + K('Omzet barang', F.rp(tot)) + K('Laba barang', F.rp(t.reduce((s, x) => s + x.laba, 0)), 'lime') + K('Barang tidak laku', d.lambat.length, '', 'Nilai ' + F.rp(d.lambat.reduce((s, x) => s + x.nilai, 0))) + '</div>' +
        '<div class="card"><div class="card-title">' + ic('trendup') + 'Barang terlaris</div><div data-t1></div></div><div class="card"><div class="card-title">' + ic('trenddown') + 'Tidak laku pada periode ini (stok mengendap)</div><div data-t2></div></div></div>';
      Tabel.render($('[data-t1]', isi), { kunci: 'lapb1', baris: t, kosong: 'Belum ada penjualan', kolom: [{ k: 'nama', label: 'Barang', f: x => '<b>' + esc(x.nama) + '</b><div class="tiny muted">' + esc(x.kode) + '</div>' }, { k: 'qty', label: 'Terjual', r: 1, f: x => F.angka(x.qty) }, { k: 'nota', label: 'Nota', r: 1 }, { k: 'omzet', label: 'Omzet', r: 1, f: x => F.rp(x.omzet) }, { k: 'laba', label: 'Laba', r: 1, f: x => F.rp(x.laba) }, { k: 'margin', label: 'Margin', r: 1, f: x => x.margin + '%' }, { k: 'p', label: 'Porsi', cls: 'hide-mobile', v: x => x.omzet, f: x => '<div class="bar" style="width:100px"><i style="width:' + (tot ? x.omzet / tot * 100 : 0) + '%"></i></div>' }] });
      Tabel.render($('[data-t2]', isi), { kunci: 'lapb2', baris: d.lambat, kosong: 'Semua barang laku 👍', ikonKosong: 'check', kolom: [{ k: 'nama', label: 'Barang' }, { k: 'kategori', label: 'Kategori' }, { k: 'stok', label: 'Stok', r: 1, f: x => F.angka(x.stok) + ' ' + esc(x.satuan) }, { k: 'nilai', label: 'Nilai (HPP)', r: 1, f: x => F.rp(x.nilai) }] });
    } else if (Lap.tab === 'persediaan') {
      const s = d.ringkas;
      isi.innerHTML = '<div class="stack"><div class="grid g4">' + K('Barang aktif', F.angka(s.barang), 'dark') + K('Nilai stok (HPP)', F.rp(s.nilai), 'lime') + K('Potensi omzet (ecer)', F.rp(s.potensi), '', 'Potensi laba ' + F.rp(s.potensi - s.nilai)) + K('Habis / menipis', s.habis + ' / ' + s.menipis, '', '<span class="down">perlu belanja</span>') + '</div>' +
        '<div class="toolbar"><div class="seg" data-st><button data-v="" class="on">Semua</button><button data-v="HABIS">Habis</button><button data-v="MENIPIS">Menipis</button><button data-v="AMAN">Aman</button></div></div><div class="card"><div data-t></div></div></div>';
      let st = '';
      const tbl = () => Tabel.render($('[data-t]', isi), { kunci: 'lapp', baris: d.rows.filter(x => !st || x.status === st), kolom: [{ k: 'nama', label: 'Barang', f: x => '<b>' + esc(x.nama) + '</b><div class="tiny muted">' + esc(x.kode) + ' · ' + esc(x.kategori || '') + '</div>' }, { k: 'stok', label: 'Stok', r: 1, f: x => F.angka(x.stok) + ' ' + esc(x.satuan) }, { k: 'stok_min', label: 'Min', r: 1, cls: 'hide-mobile' }, { k: 'hpp', label: 'HPP', r: 1, cls: 'hide-mobile', f: x => F.rp(x.hpp) }, { k: 'nilai', label: 'Nilai', r: 1, f: x => F.rp(x.nilai) }, { k: 'status', label: 'Status', f: x => '<span class="badge ' + ({ HABIS: 'bad', MENIPIS: 'warn', AMAN: 'ok' }[x.status]) + '">' + x.status.toLowerCase() + '</span>' }] });
      $$('[data-v]', isi).forEach(b => b.onclick = () => { st = b.dataset.v; $$('[data-v]', isi).forEach(x => x.classList.toggle('on', x === b)); tbl(); });
      tbl();
    } else if (Lap.tab === 'pembelian') {
      const s = d.ringkas, rows = unpack(d.rows);
      isi.innerHTML = '<div class="stack"><div class="grid g4">' + K('Faktur', s.faktur, 'dark') + K('Total belanja', F.rp(s.total)) + K('Sudah dibayar', F.rp(s.dibayar), 'lime') + K('Hutang', F.rp(s.sisa), 'violet') + '</div>' +
        '<div class="grid g3 g-1m"><div class="card"><div class="card-title">' + ic('users') + 'Per supplier</div><div class="list">' + (d.perSupplier.length ? d.perSupplier.slice(0, 10).map(x => '<div class="li"><div class="grow"><div class="ttl">' + esc(x.supplier) + '</div><div class="bar mt-s"><i style="width:' + (x.total / (s.total || 1) * 100) + '%"></i></div></div><b class="small">' + F.rpS(x.total) + '</b></div>').join('') : UI.kosong('Belum ada', 'truck')) + '</div></div>' +
        '<div class="card span2"><div data-t></div></div></div></div>';
      Tabel.render($('[data-t]', isi), { kunci: 'lapbl', baris: rows, kosong: 'Belum ada pembelian', klik: r => Beli.detail(r.id), kolom: [{ k: 'id', label: 'No.' }, { k: 'tanggal', label: 'Tanggal', f: r => F.tgl(r.tanggal) }, { k: 'nama_supplier', label: 'Supplier' }, { k: 'total', label: 'Total', r: 1, f: r => F.rp(r.total) }, { k: 'status_bayar', label: 'Status', f: r => r.status === 'BATAL' ? UI.badgeStatus('BATAL') : UI.badgeStatus(r.status_bayar) }] });
    } else if (Lap.tab === 'kasir') {
      const sel = d.reduce((s, x) => s + num(x.selisih), 0);
      isi.innerHTML = '<div class="stack"><div class="grid g3">' + K('Tutup kasir', d.length + '×', 'dark') + K('Total selisih', F.rp(sel), sel < 0 ? '' : 'lime', sel < 0 ? '<span class="down">kurang</span>' : '') + K('Hari dengan selisih', d.filter(x => num(x.selisih) !== 0).length) + '</div><div class="card"><div data-t></div></div></div>';
      Tabel.render($('[data-t]', isi), { kunci: 'lapk', baris: d, kosong: 'Belum ada tutup kasir', kolom: [{ k: 'tanggal', label: 'Tanggal', f: x => F.tgl(x.tanggal) }, { k: 'user', label: 'Oleh' }, { k: 'saldo_awal', label: 'Modal awal', r: 1, f: x => F.rp(x.saldo_awal) }, { k: 'tunai_masuk', label: 'Tunai masuk', r: 1, f: x => F.rp(num(x.tunai_masuk) + num(x.piutang_masuk)) }, { k: 'keluar_tunai', label: 'Keluar', r: 1, f: x => F.rp(x.keluar_tunai) }, { k: 'saldo_sistem', label: 'Sistem', r: 1, f: x => F.rp(x.saldo_sistem) }, { k: 'uang_fisik', label: 'Fisik', r: 1, f: x => F.rp(x.uang_fisik) }, { k: 'selisih', label: 'Selisih', r: 1, f: x => '<b class="' + (num(x.selisih) < 0 ? 'down' : num(x.selisih) > 0 ? 'up' : 'muted') + '">' + F.rp(x.selisih) + '</b>' }] });
    }
  },
  async ekspor(jenis) {
    const d = Lap.data, t = Lap.tab, nama = { penjualan: 'Laporan penjualan', labarugi: 'Laporan laba rugi', barang: 'Laporan barang terlaris', persediaan: 'Laporan persediaan', pembelian: 'Laporan pembelian', kasir: 'Laporan tutup kasir' }[t];
    const sub = t === 'persediaan' ? 'per ' + F.tgl(hariIni()) : Lap.sub(), file = nama + ' ' + (t === 'persediaan' ? hariIni() : Lap.r.dari + ' sd ' + Lap.r.sampai);
    let kol = [], baris = [], ringkas = [], sheets = [];
    if (t === 'penjualan') {
      const rows = unpack(d.rows), s = d.ringkas;
      kol = [{ k: 'id', label: 'No' }, { k: 'tanggal', label: 'Tanggal' }, { k: 'nama_pelanggan', label: 'Pelanggan', w: 22 }, { k: 'total', label: 'Total', r: 1 }, { k: 'laba', label: 'Laba', r: 1 }, { k: 'dibayar', label: 'Dibayar', r: 1 }, { k: 'sisa', label: 'Sisa', r: 1 }, { k: 'metode', label: 'Metode' }, { k: 'status_bayar', label: 'Status' }];
      baris = rows.filter(r => r.status !== 'BATAL');
      ringkas = [['Jumlah nota', s.nota], ['Omzet', F.rp(s.omzet)], ['Laba kotor', F.rp(s.laba)], ['Diskon', F.rp(s.diskon)], ['Belum dibayar', F.rp(s.sisa)], ['Nota batal', s.batal]];
      sheets = [{ nama: 'Nota', kolom: kol.map(c => Object.assign({}, c, c.r ? { x: r => num(r[c.k]) } : {})), baris, total: { total: s.omzet, laba: s.laba, sisa: s.sisa } }, { nama: 'Harian', kolom: [{ k: 'tanggal', label: 'Tanggal' }, { k: 'nota', label: 'Nota' }, { k: 'omzet', label: 'Omzet' }, { k: 'laba', label: 'Laba' }], baris: d.perHari }];
    } else if (t === 'labarugi') {
      kol = [{ k: 'tanggal', label: 'Tanggal' }, { k: 'omzet', label: 'Omzet', r: 1 }, { k: 'hpp', label: 'HPP', r: 1 }, { k: 'laba', label: 'Laba kotor', r: 1 }, { k: 'pengeluaran', label: 'Pengeluaran', r: 1 }, { k: 'bersih', label: 'Laba bersih', r: 1 }];
      baris = d.harian;
      ringkas = [['Omzet', F.rp(d.omzet)], ['HPP', F.rp(d.hpp)], ['Laba kotor', F.rp(d.laba_kotor)], ['Pengeluaran', F.rp(d.pengeluaran)], ['Laba bersih', F.rp(d.laba_bersih)], ['Margin kotor', d.margin + '%']].concat(d.pengeluaranKategori.map(k => ['  ' + k.kategori, F.rp(k.jumlah)]));
      sheets = [{ nama: 'Ringkasan', kolom: [{ k: 0, label: 'Pos' }, { k: 1, label: 'Nilai', w: 20 }], baris: [['Omzet', d.omzet], ['Diskon', d.diskon], ['Ongkir', d.ongkir], ['HPP', d.hpp], ['Laba kotor', d.laba_kotor]].concat(d.pengeluaranKategori.map(k => ['Pengeluaran: ' + k.kategori, k.jumlah])).concat([['Total pengeluaran', d.pengeluaran], ['Laba bersih', d.laba_bersih]]) }, { nama: 'Harian', kolom: kol, baris }];
    } else if (t === 'barang') {
      kol = [{ k: 'kode', label: 'Kode' }, { k: 'nama', label: 'Barang', w: 30 }, { k: 'qty', label: 'Terjual', r: 1 }, { k: 'nota', label: 'Nota', r: 1 }, { k: 'omzet', label: 'Omzet', r: 1 }, { k: 'laba', label: 'Laba', r: 1 }, { k: 'margin', label: 'Margin %', r: 1 }];
      baris = d.terlaris;
      sheets = [{ nama: 'Terlaris', kolom: kol, baris }, { nama: 'Tidak laku', kolom: [{ k: 'kode', label: 'Kode' }, { k: 'nama', label: 'Barang', w: 30 }, { k: 'kategori', label: 'Kategori' }, { k: 'stok', label: 'Stok' }, { k: 'satuan', label: 'Satuan' }, { k: 'nilai', label: 'Nilai HPP' }], baris: d.lambat }];
    } else if (t === 'persediaan') {
      kol = [{ k: 'kode', label: 'Kode' }, { k: 'nama', label: 'Barang', w: 30 }, { k: 'kategori', label: 'Kategori' }, { k: 'stok', label: 'Stok', r: 1 }, { k: 'satuan', label: 'Satuan' }, { k: 'hpp', label: 'HPP', r: 1 }, { k: 'nilai', label: 'Nilai', r: 1 }, { k: 'status', label: 'Status' }];
      baris = d.rows;
      ringkas = [['Barang aktif', d.ringkas.barang], ['Nilai stok (HPP)', F.rp(d.ringkas.nilai)], ['Potensi omzet', F.rp(d.ringkas.potensi)], ['Habis', d.ringkas.habis], ['Menipis', d.ringkas.menipis]];
      sheets = [{ nama: 'Persediaan', kolom: kol, baris, total: { nilai: d.ringkas.nilai } }];
    } else if (t === 'pembelian') {
      kol = [{ k: 'id', label: 'No' }, { k: 'tanggal', label: 'Tanggal' }, { k: 'nama_supplier', label: 'Supplier', w: 24 }, { k: 'no_faktur', label: 'Faktur' }, { k: 'total', label: 'Total', r: 1 }, { k: 'dibayar', label: 'Dibayar', r: 1 }, { k: 'sisa', label: 'Sisa', r: 1 }, { k: 'status_bayar', label: 'Status' }];
      baris = unpack(d.rows).filter(r => r.status !== 'BATAL');
      ringkas = [['Faktur', d.ringkas.faktur], ['Total belanja', F.rp(d.ringkas.total)], ['Dibayar', F.rp(d.ringkas.dibayar)], ['Hutang', F.rp(d.ringkas.sisa)]];
      sheets = [{ nama: 'Pembelian', kolom: kol.map(c => Object.assign({}, c, c.r ? { x: r => num(r[c.k]) } : {})), baris }, { nama: 'Per supplier', kolom: [{ k: 'supplier', label: 'Supplier', w: 26 }, { k: 'total', label: 'Total' }], baris: d.perSupplier }];
    } else {
      kol = [{ k: 'tanggal', label: 'Tanggal' }, { k: 'user', label: 'Oleh' }, { k: 'saldo_awal', label: 'Modal', r: 1 }, { k: 'tunai_masuk', label: 'Tunai', r: 1 }, { k: 'piutang_masuk', label: 'Piutang', r: 1 }, { k: 'keluar_tunai', label: 'Keluar', r: 1 }, { k: 'saldo_sistem', label: 'Sistem', r: 1 }, { k: 'uang_fisik', label: 'Fisik', r: 1 }, { k: 'selisih', label: 'Selisih', r: 1 }];
      baris = d;
      sheets = [{ nama: 'Tutup kasir', kolom: kol, baris }];
    }
    if (jenis === 'xl') return Ekspor.excel(file, sheets);
    const fmt = (c, r) => c.r && c.k !== 'margin' && c.k !== 'qty' && c.k !== 'nota' && c.k !== 'stok' ? F.rp(r[c.k]) : c.k === 'tanggal' ? F.tgl(r[c.k]) : String(r[c.k] ?? '');
    return Ekspor.pdf({ nama: file, judul: nama, sub, ringkas, kolom: kol, baris: baris.map(r => kol.map(c => fmt(c, r))), orient: kol.length > 7 ? 'l' : 'p' });
  }
};
window.Lap = Lap;
