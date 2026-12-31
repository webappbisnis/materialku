/* MaterialKu — Beranda pemilik toko (susunan mengikuti Stitch W-02) */
'use strict';
Hal.dashboard = {
  /* Rentang waktu: preset dihitung ulang setiap dibuka (hari berganti), pilihan terakhir diingat per toko */
  RG: [['hari', 'Hari ini', 1], ['7', '7 hari', 7], ['30', '1 bulan', 30], ['90', '3 bulan', 90]],
  pilihan() { const s = LS.get('dash_rg_' + App.tokoId()); return s && (s.p === 'custom' ? s.dari && s.sampai : this.RG.some(x => x[0] === s.p)) ? s : { p: 'hari' }; },
  param() {
    const s = this.pilihan(), h = hariIni();
    if (s.p === 'custom') return { dari: s.dari, sampai: s.sampai > h ? h : s.sampai };
    const n = this.RG.find(x => x[0] === s.p)[2];
    return { dari: tambahHari(h, -(n - 1)), sampai: h };
  },
  render(el) {
    const kartu = (ikon, judul, isi, lain) => '<div class="card"><div class="card-title">' + ic(ikon) + judul + (lain || '') + '</div>' + isi + '</div>';
    el.innerHTML = '<div class="stack" style="gap:14px"><div data-pasangb></div>' +
      '<div class="toolbar dash-bar" data-bar><div class="rg-t"><b data-rgj></b><span class="small muted" data-rgt></span></div><div class="seg" data-rg role="group" aria-label="Rentang waktu">' +
      this.RG.map(x => '<button type="button" data-rgp="' + x[0] + '">' + x[1] + '</button>').join('') + '<button type="button" data-rgp="custom">' + ic('calendar') + '<span class="pj">Pilih tanggal</span><span class="pk">Tanggal</span></button></div>' +
      '<div class="dash-cus hide" data-cus><input type="date" class="inp sm" data-d aria-label="Dari tanggal"><span class="muted">–</span><input type="date" class="inp sm" data-s aria-label="Sampai tanggal"><button type="button" class="btn sm primary" data-ok>Terapkan</button></div></div>' +
      '<div class="grid g6" data-kpi>' + UI.skel(1, 104).repeat(6) + '</div>' +
      '<div class="grid g3 g-1m"><div class="card span2"><div class="card-title">' + ic('chart') + '<span data-gj>Omzet & laba</span><span class="more muted" data-t30></span></div><div data-tren style="min-height:240px"></div></div>' +
      kartu('card', 'Metode bayar', '<div data-metode></div><div class="mt" data-nilai></div>', '<span class="muted small" style="font-weight:400" data-rgk></span>') + '</div>' +
      '<div class="grid g3 g-1m"><div class="card span2"><div class="card-title">' + ic('trendup') + '10 barang terlaris<span class="muted small" style="font-weight:400" data-rgk></span><a class="more" data-go="laporan" href="javascript:void 0">Laporan</a></div><div data-laris></div></div>' +
      kartu('box', 'Stok menipis', '<div data-menipis></div>', '<span class="pill-n hide" data-nmenipis></span><a class="more" data-go="barang" href="javascript:void 0">Lihat semua</a>') + '</div>' +
      '<div class="grid g3 g-1m">' + kartu('wallet', 'Piutang jatuh tempo', '<div data-tempo></div>', '<a class="more" data-go="hutang" href="javascript:void 0">Buka</a>') +
      kartu('truck', 'Hutang supplier ≤ 7 hari', '<div data-hsup></div>', '<a class="more" href="#/hutang?tab=hutang">Buka</a>') +
      kartu('send', 'Pengiriman berjalan', '<div data-kirim></div>', '<a class="more" href="#/penjualan?tab=kirim">Kelola</a>') + '</div></div>';
    $$('[data-go]', el).forEach(b => b.onclick = () => App.pergi(b.dataset.go));
    const cus = $('[data-cus]', el), iD = $('[data-d]', el), iS = $('[data-s]', el);
    $$('[data-rgp]', el).forEach(b => b.onclick = () => {
      if (b.dataset.rgp === 'custom') {
        const r = this.param(); iD.value = r.dari; iS.value = r.sampai; iD.max = iS.max = hariIni();
        cus.classList.remove('hide'); this.tandai(el, 'custom'); iD.focus(); return;
      }
      cus.classList.add('hide'); this.simpanPilihan({ p: b.dataset.rgp }); this.muat(el);
    });
    $('[data-ok]', el).onclick = () => {
      const d = iD.value, s = iS.value, h = hariIni();
      if (!d || !s) return UI.toast('Isi tanggal awal dan akhir', 'warn');
      if (d > s) return UI.toast('Tanggal awal harus sebelum tanggal akhir', 'warn');
      if (s > h) return UI.toast('Tanggal akhir paling lambat hari ini', 'warn');
      if (Math.round((new Date(s + 'T00:00:00') - new Date(d + 'T00:00:00')) / 864e5) > 400) return UI.toast('Rentang maksimal 400 hari', 'warn');
      cus.classList.add('hide'); this.simpanPilihan({ p: 'custom', dari: d, sampai: s }); this.muat(el);
    };
    [iD, iS].forEach(i => i.onkeydown = e => { if (e.key === 'Enter') $('[data-ok]', el).click(); });
    this.muat(el);
    const pb = $('[data-pasangb]', el); Pasang.banner(pb);
    this._offP && this._offP(); this._offP = Bus.on('pasang', () => { if (pb.isConnected) Pasang.banner(pb); });
    this._rz && window.removeEventListener('resize', this._rz);
    this._rz = debounce(() => { if (el.isConnected) this.pasKpi(el); }, 150);
    window.addEventListener('resize', this._rz);
    this._off = Bus.on('nota-terkirim', debounce(() => { const r = this.param(); API.call('dash.ringkas', r).then(d => { if (el.isConnected && this._kunci === JSON.stringify(r)) this.gambar(el, d, Outbox.daftar()); }).catch(() => { }); }, 1500));
  },
  simpanPilihan(s) { LS.set('dash_rg_' + App.tokoId(), s); },
  tandai(el, p) { $$('[data-rgp]', el).forEach(b => { b.classList.toggle('on', b.dataset.rgp === p); b.setAttribute('aria-pressed', b.dataset.rgp === p); }); },
  /** Judul & keterangan rentang aktif */
  label(r) {
    const s = this.pilihan(), h = hariIni(), pr = this.RG.find(x => x[0] === s.p);
    const hari = t => ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date(t + 'T00:00:00').getDay()];
    const satu = r.dari === r.sampai, tahunSama = r.dari.slice(0, 4) === r.sampai.slice(0, 4);
    const tgl = satu ? hari(r.dari) + ', ' + F.tgl(r.dari) : (tahunSama ? F.tglS(r.dari) : F.tgl(r.dari)) + ' – ' + F.tgl(r.sampai);
    const judul = s.p === 'custom' ? (satu ? (r.dari === h ? 'Hari ini' : F.tgl(r.dari)) : 'Pilihan tanggal') : pr[1] + (pr[2] > 1 ? ' terakhir' : '');
    const pendek = s.p === 'custom' ? (satu ? F.tglS(r.dari) : F.tglS(r.dari) + ' – ' + F.tglS(r.sampai)) : pr[1];
    return { judul, tgl, pendek };
  },
  muat(el) {
    const s = this.pilihan(), r = this.param(), L = this.label(r), kunci = JSON.stringify(r);
    this._kunci = kunci; this.tandai(el, s.p);
    $('[data-rgj]', el).textContent = L.judul; $('[data-rgt]', el).textContent = L.tgl;
    // Rentang berganti: tampilkan kerangka bila belum ada cache, angka lama tidak dibiarkan terlihat seperti angka baru
    if (this._d && this._dKunci !== kunci) { $('[data-kpi]', el).innerHTML = UI.skel(1, 104).repeat(6); $('[data-tren]', el).innerHTML = UI.skel(1, 230); $('[data-laris]', el).innerHTML = UI.skel(4); }
    const antre = Outbox.daftar();
    API.swr('dash.ringkas', r, d => { App.gambarBell(d); if (el.isConnected && this._kunci === kunci) { this._dKunci = kunci; this.gambar(el, d, antre); } })
      .catch(e => { if (this._kunci === kunci) $('[data-kpi]', el).innerHTML = '<div class="card span2">' + UI.kosong(e.message, 'wifioff') + '</div>'; });
  },
  keluar() { this._off && this._off(); this._offP && this._offP(); this._offP = null; this._rz && window.removeEventListener('resize', this._rz); },
  /** Total rentang panjang bisa sampai miliaran: huruf angka dikecilkan sampai muat di kartunya (tidak terpotong "…") */
  pasKpi(el) {
    $$('[data-kpi] .val', el).forEach(v => {
      v.style.fontSize = '';
      let f = parseFloat(getComputedStyle(v).fontSize) || 20;
      while (v.scrollWidth > v.clientWidth + 1 && f > 13) { f -= 1; v.style.fontSize = f + 'px'; }
    });
  },
  tema() { const v = $('#view'); if (v && this._d) this.gambar(v, this._d, []); },
  /** Batang per jam (1 hari), per hari (≤ 62 hari), per minggu (≤ 186 hari), atau per bulan */
  kelompok(d, R) {
    const HR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], hr = t => HR[new Date(t + 'T00:00:00').getDay()];
    if (R.hari === 1 && d.jam) {
      const ada = d.jam.map((x, j) => x.n ? j : -1).filter(j => j >= 0);
      const a = Math.min(8, ...ada), b = Math.max(17, ...ada), out = [];
      for (let j = a; j <= b; j++) { const x = d.jam[j] || {}; out.push({ lbl: pad2(j), tip: 'Jam ' + pad2(j) + '.00 – ' + pad2(j) + '.59', o: num(x.o), l: num(x.l), n: num(x.n) }); }
      return { judul: 'Omzet & laba per jam', item: out };
    }
    const tr = d.tren || [];
    if (tr.length <= 62) return { judul: 'Omzet & laba harian', item: tr.map(x => ({ lbl: F.tglS(x.t), tip: hr(x.t) + ', ' + F.tgl(x.t), o: num(x.o), l: num(x.l), n: num(x.n) })) };
    const grup = [];
    if (tr.length <= 186) {
      for (let i = tr.length; i > 0; i -= 7) grup.unshift(tr.slice(Math.max(0, i - 7), i));
      return { judul: 'Omzet & laba per minggu', item: grup.map(g => ({ lbl: F.tglS(g[0].t), tip: F.tglS(g[0].t) + ' – ' + F.tgl(g[g.length - 1].t) + (g.length < 7 ? ' (' + g.length + ' hari)' : ''), o: g.reduce((s, x) => s + num(x.o), 0), l: g.reduce((s, x) => s + num(x.l), 0), n: g.reduce((s, x) => s + num(x.n), 0) })) };
    }
    const peta = {};
    tr.forEach(x => { const k = x.t.slice(0, 7); (peta[k] = peta[k] || []).push(x); });
    const NB = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    return { judul: 'Omzet & laba per bulan', item: Object.keys(peta).sort().map(k => { const g = peta[k], m = +k.slice(5, 7); return { lbl: BLN[m - 1] + ' ' + k.slice(2, 4), tip: NB[m - 1] + ' ' + k.slice(0, 4) + (g.length < new Date(+k.slice(0, 4), m, 0).getDate() ? ' (' + F.tglS(g[0].t) + ' – ' + F.tglS(g[g.length - 1].t) + ')' : ''), o: g.reduce((s, x) => s + num(x.o), 0), l: g.reduce((s, x) => s + num(x.l), 0), n: g.reduce((s, x) => s + num(x.n), 0) }; }) };
  },
  gambar(el, d, antre) {
    this._d = d;
    const h = hariIni(), lama = !d.rentang;
    // Backend lama (sebelum 1.2.5) belum mengenal rentang: tampilan lama, pilihan waktu disembunyikan
    $('[data-bar]', el).classList.toggle('hide', lama);
    const R = lama ? { dari: h, sampai: h, hari: 1 } : d.rentang, satu = R.hari === 1, kiniSaja = satu && R.sampai === h;
    const s = (lama ? d.hari : d.ringkas) || {}, b = (lama ? d.kemarin : d.banding) || {};
    const L = lama ? { pendek: '30 hari' } : this.label(R);
    const antreRg = (antre || []).filter(o => o.nota.tanggal >= R.dari && o.nota.tanggal <= R.sampai);
    const omzet = num(s.omzet) + antreRg.reduce((x, o) => x + num(o.nota.total_tampil), 0), laba = num(s.laba), beban = num(s.pengeluaran), nota = num(s.nota) + antreRg.length;
    const pembanding = satu ? (R.sampai === h ? 'kemarin' : 'hari sebelumnya') : R.hari + ' hari sebelumnya';
    const delta = (a, x) => { if (!x) return '<span class="muted">' + (satu ? pembanding.charAt(0).toUpperCase() + pembanding.slice(1) : 'Periode sebelumnya') + ' belum ada</span>'; const p = Math.round((a - x) / Math.abs(x) * 100); return '<span class="' + (p >= 0 ? 'up' : 'down') + '">' + ic(p >= 0 ? 'trendup' : 'trenddown', 'sm') + ' ' + Math.abs(p) + '%</span> <span class="muted">vs ' + pembanding + '</span>'; };
    const bon = R.sampai === h ? (LS.get('bon_' + App.tokoId(), []) || []).length : 0, tempo = (d.piutangTempo || []).length;
    const kpi = (ikon, lbl, val, cap) => '<div class="kpi stat"><div class="lbl"><span class="ki">' + ic(ikon) + '</span>' + lbl + '</div><div class="val">' + val + '</div><div class="delta">' + cap + '</div></div>';
    const capNota = bon ? '<a href="#/kasir">' + bon + ' bon tertahan</a>' : '<span class="muted">' + (satu ? (R.sampai === h ? 'Kemarin ' : 'Sebelumnya ') + F.angka(b.nota) + ' nota' : 'Rata-rata ' + F.rpS(nota ? omzet / nota : 0) + ' per nota') + (num(s.batal) ? ' · ' + s.batal + ' batal' : '') + '</span>';
    $('[data-kpi]', el).innerHTML =
      kpi('cash', kiniSaja ? 'Omzet hari ini' : 'Omzet', F.rp(omzet), delta(omzet, num(b.omzet))) +
      kpi('trendup', 'Laba kotor', F.rp(laba), '<span class="muted">Margin ' + F.angka(omzet ? bulat(laba / omzet * 100, 1) : 0) + '%</span>') +
      kpi('wallet', 'Laba bersih', '<span class="' + (laba - beban < 0 ? 'down' : '') + '">' + F.rp(laba - beban) + '</span>', '<span class="muted">Beban ' + F.rp(beban) + '</span>') +
      kpi('receipt', 'Jumlah nota', F.angka(nota), capNota) +
      kpi('users', 'Piutang baru', F.rp(s.piutang_baru), tempo ? '<span class="down">' + tempo + ' nota jatuh tempo</span>' : '<span class="muted">Beredar ' + F.rpS(d.totalPiutang) + '</span>') +
      kpi('cash', 'Tunai masuk', F.rp(s.tunai), '<span class="muted">' + (kiniSaja ? 'Masuk laci kasir' : 'Transfer/QRIS ' + F.rpS(s.nontunai)) + '</span>');
    this.pasKpi(el);
    $$('[data-rgk]', el).forEach(x => x.textContent = L.pendek);

    // Grafik: mengikuti rentang (backend lama: 30 hari)
    const G = lama ? { judul: 'Omzet & laba 30 hari', item: (d.tren || []).map(x => ({ lbl: F.tglS(x.t), tip: F.tgl(x.t), o: num(x.o), l: num(x.l), n: num(x.n) })) } : this.kelompok(d, R);
    const tO = G.item.reduce((x, i) => x + i.o, 0), tL = G.item.reduce((x, i) => x + i.l, 0);
    $('[data-gj]', el).textContent = G.judul;
    $('[data-t30]', el).textContent = 'Omzet ' + F.rpS(tO) + ' · laba ' + F.rpS(tL);
    requestAnimationFrame(() => {
      const box = $('[data-tren]', el); if (!box) return;
      if (!G.item.some(i => i.o || i.l)) { box.innerHTML = UI.kosong('Belum ada penjualan pada periode ini', 'chart'); return; }
      Grafik.batang(box, { label: G.item.map(i => i.lbl), tip: G.item.map(i => i.tip), info: i => F.angka(G.item[i].n) + ' nota', seri: [{ nama: 'Omzet', data: G.item.map(i => i.o), warna: 'var(--primary)' }], garis: { nama: 'Laba', data: G.item.map(i => i.l), warna: '#15803D' }, tinggi: 230 });
    });
    const mt = d.metode || {};
    Grafik.donat($('[data-metode]', el), [{ l: 'Tunai', v: mt.tunai, w: document.documentElement.dataset.theme === 'dark' ? '#D4D4D8' : '#2A2A2F' }, { l: 'Transfer / QRIS', v: mt.nontunai, w: '#7C3AED' }, { l: 'Hutang (piutang baru)', v: mt.piutang, w: '#F59E0B' }], { judul: lama ? '30 hari' : satu ? (kiniSaja ? 'Hari ini' : F.tglS(R.dari)) : R.hari + ' hari' });
    $('[data-nilai]', el).innerHTML = '<div class="row between small"><span class="muted">Nilai stok (HPP)</span><b>' + F.rp(d.nilaiStok) + '</b></div><div class="row between small mt-s"><span class="muted">Jumlah barang aktif</span><b>' + F.angka(d.jumlahBarang) + '</b></div><div class="row between small mt-s"><span class="muted">Hutang ke supplier</span><b>' + F.rp(d.totalHutang) + '</b></div>';

    // 10 barang terlaris: batang mendatar
    const tl = (d.terlaris || []).slice(0, 10), mx = Math.max(1, ...tl.map(x => num(x.omzet)));
    $('[data-laris]', el).innerHTML = tl.length ? '<div class="hbars">' + tl.map((x, i) => '<div class="hbar"><div class="row between small"><span class="ellipsis"><b class="muted num">' + (i + 1) + '.</b> ' + esc(x.nama) + '</span><b class="num">' + F.rpS(x.omzet) + '</b></div>' +
      '<div class="bar"><i style="width:' + Math.max(3, num(x.omzet) / mx * 100) + '%;background:' + (i < 3 ? 'var(--primary)' : '#C4B5FD') + '"></i></div><div class="tiny muted">' + F.angka(x.qty) + ' terjual · laba ' + F.rpS(x.laba) + ' · margin ' + x.margin + '%</div></div>').join('') + '</div>' : UI.kosong(lama ? 'Belum ada penjualan 30 hari terakhir' : 'Belum ada penjualan pada periode ini', 'chart');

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
    $$('[data-tempo] [data-p]', el).forEach(li => li.onclick = () => App.pergi('hutang', { id: li.dataset.p }));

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
