/* MaterialKu — Beranda pemilik toko (susunan mengikuti Stitch W-02) */
'use strict';
Hal.dashboard = {
  render(el) {
    const kartu = (ikon, judul, isi, lain) => '<div class="card"><div class="card-title">' + ic(ikon) + judul + (lain || '') + '</div>' + isi + '</div>';
    el.innerHTML = '<div class="stack" style="gap:14px">' +
      '<div class="grid g6" data-kpi>' + UI.skel(1, 104).repeat(6) + '</div>' +
      '<div class="grid g3 g-1m"><div class="card span2"><div class="card-title">' + ic('chart') + 'Omzet & laba 30 hari<span class="more muted" data-t30></span></div><div data-tren style="min-height:240px"></div></div>' +
      kartu('card', 'Metode bayar (30 hari)', '<div data-metode></div><div class="mt" data-nilai></div>') + '</div>' +
      '<div class="grid g3 g-1m"><div class="card span2"><div class="card-title">' + ic('trendup') + '10 barang terlaris<span class="muted small" style="font-weight:400">30 hari</span><a class="more" data-go="laporan" href="javascript:void 0">Laporan</a></div><div data-laris></div></div>' +
      kartu('box', 'Stok menipis', '<div data-menipis></div>', '<span class="pill-n hide" data-nmenipis></span><a class="more" data-go="barang" href="javascript:void 0">Lihat semua</a>') + '</div>' +
      '<div class="grid g3 g-1m">' + kartu('wallet', 'Piutang jatuh tempo', '<div data-tempo></div>', '<a class="more" data-go="hutang" href="javascript:void 0">Buka</a>') +
      kartu('truck', 'Hutang supplier ≤ 7 hari', '<div data-hsup></div>', '<a class="more" href="#/hutang?tab=hutang">Buka</a>') +
      kartu('send', 'Pengiriman berjalan', '<div data-kirim></div>', '<a class="more" href="#/penjualan?tab=kirim">Kelola</a>') + '</div></div>';
    $$('[data-go]', el).forEach(b => b.onclick = () => App.pergi(b.dataset.go));
    const antre = Outbox.daftar();
    API.swr('dash.ringkas', {}, d => { if (el.isConnected) this.gambar(el, d, antre); App.gambarBell(d); })
      .catch(e => { $('[data-kpi]', el).innerHTML = '<div class="card span2">' + UI.kosong(e.message, 'wifioff') + '</div>'; });
    this._off = Bus.on('nota-terkirim', debounce(() => API.call('dash.ringkas').then(d => { if (el.isConnected) this.gambar(el, d, Outbox.daftar()); }).catch(() => { }), 1500));
  },
  keluar() { this._off && this._off(); },
  tema() { const v = $('#view'); if (v && this._d) this.gambar(v, this._d, []); },
  gambar(el, d, antre) {
    this._d = d;
    const h = d.hari || {}, k = d.kemarin || {}, t30 = d.total30 || {};
    const hariAntre = (antre || []).filter(o => o.nota.tanggal === hariIni());
    const omzet = num(h.omzet) + hariAntre.reduce((s, o) => s + num(o.nota.total_tampil), 0), laba = num(h.laba), beban = num(h.pengeluaran);
    const delta = (a, b) => { if (!b) return '<span class="muted">kemarin belum ada</span>'; const p = Math.round((a - b) / Math.abs(b) * 100); return '<span class="' + (p >= 0 ? 'up' : 'down') + '">' + ic(p >= 0 ? 'trendup' : 'trenddown', 'sm') + ' ' + Math.abs(p) + '%</span> <span class="muted">vs kemarin</span>'; };
    const bon = (LS.get('bon_' + App.tokoId(), []) || []).length, tempo = (d.piutangTempo || []).length;
    const kpi = (ikon, lbl, val, cap) => '<div class="kpi stat"><div class="lbl"><span class="ki">' + ic(ikon) + '</span>' + lbl + '</div><div class="val">' + val + '</div><div class="delta">' + cap + '</div></div>';
    $('[data-kpi]', el).innerHTML =
      kpi('cash', 'Omzet hari ini', F.rp(omzet), delta(omzet, num(k.omzet))) +
      kpi('trendup', 'Laba kotor', F.rp(laba), '<span class="muted">Margin ' + F.angka(omzet ? bulat(laba / omzet * 100, 1) : 0) + '%</span>') +
      kpi('wallet', 'Laba bersih', '<span class="' + (laba - beban < 0 ? 'down' : '') + '">' + F.rp(laba - beban) + '</span>', '<span class="muted">Beban ' + F.rp(beban) + '</span>') +
      kpi('receipt', 'Jumlah nota', F.angka(num(h.nota) + hariAntre.length), bon ? '<a href="#/kasir">' + bon + ' bon tertahan</a>' : '<span class="muted">Kemarin ' + F.angka(k.nota) + ' nota' + (num(h.batal) ? ' · ' + h.batal + ' batal' : '') + '</span>') +
      kpi('users', 'Piutang baru', F.rp(h.piutang_baru), tempo ? '<span class="down">' + tempo + ' nota jatuh tempo</span>' : '<span class="muted">Beredar ' + F.rpS(d.totalPiutang) + '</span>') +
      kpi('cash', 'Tunai masuk', F.rp(h.tunai), '<span class="muted">Masuk laci kasir</span>');
    $('[data-t30]', el).textContent = 'Omzet ' + F.rpS(t30.omzet) + ' · laba ' + F.rpS(t30.laba);
    const tren = d.tren || [];
    requestAnimationFrame(() => {
      const box = $('[data-tren]', el); if (!box) return;
      Grafik.batang(box, { label: tren.map(x => F.tglS(x.t)), seri: [{ nama: 'Omzet', data: tren.map(x => x.o), warna: 'var(--primary)' }], garis: { nama: 'Laba', data: tren.map(x => x.l), warna: '#15803D' }, tinggi: 230 });
    });
    const mt = d.metode || {};
    Grafik.donat($('[data-metode]', el), [{ l: 'Tunai', v: mt.tunai, w: document.documentElement.dataset.theme === 'dark' ? '#D4D4D8' : '#2A2A2F' }, { l: 'Transfer / QRIS', v: mt.nontunai, w: '#7C3AED' }, { l: 'Hutang (piutang baru)', v: mt.piutang, w: '#F59E0B' }], { judul: '30 hari' });
    $('[data-nilai]', el).innerHTML = '<div class="row between small"><span class="muted">Nilai stok (HPP)</span><b>' + F.rp(d.nilaiStok) + '</b></div><div class="row between small mt-s"><span class="muted">Jumlah barang aktif</span><b>' + F.angka(d.jumlahBarang) + '</b></div><div class="row between small mt-s"><span class="muted">Hutang ke supplier</span><b>' + F.rp(d.totalHutang) + '</b></div>';

    // 10 barang terlaris: batang mendatar
    const tl = (d.terlaris || []).slice(0, 10), mx = Math.max(1, ...tl.map(x => num(x.omzet)));
    $('[data-laris]', el).innerHTML = tl.length ? '<div class="hbars">' + tl.map((x, i) => '<div class="hbar"><div class="row between small"><span class="ellipsis"><b class="muted num">' + (i + 1) + '.</b> ' + esc(x.nama) + '</span><b class="num">' + F.rpS(x.omzet) + '</b></div>' +
      '<div class="bar"><i style="width:' + Math.max(3, num(x.omzet) / mx * 100) + '%;background:' + (i < 3 ? 'var(--primary)' : '#C4B5FD') + '"></i></div><div class="tiny muted">' + F.angka(x.qty) + ' terjual · laba ' + F.rpS(x.laba) + ' · margin ' + x.margin + '%</div></div>').join('') + '</div>' : UI.kosong('Belum ada penjualan 30 hari terakhir', 'chart');

    // Stok menipis + tombol Beli (membuka Pembelian dengan barang terisi)
    const sm = d.stokMenipis || [], nm = $('[data-nmenipis]', el);
    nm.textContent = d.jumlahMenipis || 0; nm.classList.toggle('hide', !d.jumlahMenipis);
    $('[data-menipis]', el).innerHTML = sm.length ? '<div class="list">' + sm.slice(0, 6).map(x => '<div class="li"><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(x.nama) + '</div><div class="meta">Stok <b class="stok-low num">' + F.angka(x.stok) + '</b> · min ' + F.angka(x.stok_min) + ' ' + esc(x.satuan) + '</div></div>' +
      (x.stok <= 0 ? '<span class="badge bad">Habis</span>' : '<span class="badge warn">Menipis</span>') + '<button class="btn sm" data-beli="' + esc(x.id) + '">Beli</button></div>').join('') + '</div>' +
      (d.jumlahMenipis > 6 ? '<div class="small muted mt-s">+' + (d.jumlahMenipis - 6) + ' barang lain</div>' : '') : UI.kosong('Semua stok aman', 'check');
    $$('[data-beli]', el).forEach(b => b.onclick = () => App.pergi('pembelian', { barang: b.dataset.beli }));

    // Piutang jatuh tempo
    const tp = d.piutangTempo || [];
    $('[data-tempo]', el).innerHTML = tp.length ? '<div class="list">' + tp.slice(0, 5).map(x => '<div class="li click" data-p="' + esc(x.id_pihak) + '"><div class="thumb" style="background:' + warnaDari(x.nama) + '">' + esc(F.inisial(x.nama)) + '</div><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(x.nama) + '</div><div class="meta">' + esc(x.id) + ' · ' + F.rp(x.sisa) + '</div></div>' +
      (x.terlambat > 0 ? '<span class="badge bad">Terlambat ' + x.terlambat + ' hari</span>' : '<span class="badge warn">Hari ini</span>') + '</div>').join('') + '</div>' : UI.kosong('Tidak ada piutang jatuh tempo', 'check');
    $$('[data-p]', el).forEach(li => li.onclick = () => App.pergi('hutang', { id: li.dataset.p }));

    // Hutang ke supplier yang jatuh tempo dalam 7 hari
    const th = d.hutangTempo || [], hr = hariIni();
    $('[data-hsup]', el).innerHTML = th.length ? '<div class="list">' + th.slice(0, 5).map(x => {
      const s = Math.round((Date.parse(x.jatuh_tempo) - Date.parse(hr)) / 864e5);
      return '<div class="li"><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(x.nama) + '</div><div class="meta">' + esc(x.no_faktur || x.id) + ' · ' + F.rp(x.sisa) + '</div></div>' +
        (s < 0 ? '<span class="badge bad">Lewat ' + -s + ' hari</span>' : '<span class="badge ' + (s <= 2 ? 'warn' : 'info') + '">' + (s === 0 ? 'Hari ini' : s + ' hari lagi') + '</span>') + '</div>';
    }).join('') + '</div>' : UI.kosong('Tidak ada hutang yang jatuh tempo minggu ini', 'check');

    // Pengiriman yang belum selesai
    const kr = d.kirim || [];
    $('[data-kirim]', el).innerHTML = kr.length ? '<div class="list">' + kr.slice(0, 5).map(x => '<div class="li"><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(x.id) + ' · ' + esc(x.penerima || '-') + '</div><div class="meta ellipsis">' + esc(x.alamat || '-') + ' · ' + F.tgl(x.tanggal) + '</div></div>' + UI.badgeStatus(x.status) + '</div>').join('') + '</div>' : UI.kosong('Tidak ada pengiriman berjalan', 'truck');
  }
};
