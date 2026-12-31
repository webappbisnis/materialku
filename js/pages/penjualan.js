/* MaterialKu — Riwayat penjualan, penawaran harga, pengiriman */
'use strict';
const Tab = {
  /** Bar tab pil; simpan tab aktif di URL agar tombol kembali bekerja */
  bar(el, daftar, aktif, onPilih) {
    el.innerHTML = '<div class="tabbar">' + daftar.map(([k, l, n]) => '<button class="tab' + (k === aktif ? ' on' : '') + '" data-tab="' + k + '">' + esc(l) + (n ? '<span class="cnt">' + n + '</span>' : '') + '</button>').join('') + '</div>';
    $$('[data-tab]', el).forEach(b => b.onclick = () => { $$('[data-tab]', el).forEach(x => x.classList.toggle('on', x === b)); onPilih(b.dataset.tab); });
  }
};

Hal.penjualan = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'nota';
    Tab.bar($('[data-tabs]', el), [['nota', 'Riwayat nota'], ['penawaran', 'Penawaran harga'], ['kirim', 'Pengiriman']], tab, t => this.buka($('[data-isi]', el), t));
    this.buka($('[data-isi]', el), tab);
    if (q.id) Penjualan.detail(q.id);
  },
  buka(el, t) { ({ nota: Penjualan.riwayat, penawaran: Penjualan.penawaran, kirim: Penjualan.pengiriman })[t].call(Penjualan, el); }
};

const Penjualan = {
  f: { dari: tambahHari(hariIni(), -6), sampai: hariIni(), q: '', status_bayar: '', p: '7' },
  riwayat(el) {
    const f = this.f;
    el.innerHTML = '<div class="stack"><div class="toolbar"><div data-rng></div><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="No. nota / pelanggan" value="' + esc(f.q) + '"></div>' +
      '<select class="inp sm" data-st aria-label="Filter status" style="width:auto"><option value="">Semua status</option><option value="LUNAS">Lunas</option><option value="SEBAGIAN">Bayar sebagian</option><option value="HUTANG">Hutang</option><option value="BATAL">Dibatalkan</option></select>' +
      '<button class="btn sm" data-xl>' + ic('download') + 'Excel</button></div>' +
      '<div data-antre></div><div class="grid g4" data-ring></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    $('[data-st]', el).value = f.status_bayar;
    UI.rentang($('[data-rng]', el), { dari: f.dari, sampai: f.sampai, preset: f.p, onUbah: (d, s) => { f.dari = d; f.sampai = s; f.p = ''; muat(); } });
    $('[data-q]', el).oninput = debounce(e => { f.q = e.target.value; gambar(); }, 150);
    $('[data-st]', el).onchange = e => { f.status_bayar = e.target.value; gambar(); };
    let rows = [];
    const gambar = () => {
      const q = f.q.toLowerCase();
      const list = rows.filter(r => (!q || (r.id + ' ' + r.nama_pelanggan).toLowerCase().includes(q)) && (!f.status_bayar || (f.status_bayar === 'BATAL' ? r.status === 'BATAL' : r.status !== 'BATAL' && r.status_bayar === f.status_bayar)));
      const aktif = list.filter(r => r.status !== 'BATAL');
      const sum = k => aktif.reduce((s, r) => s + num(r[k]), 0);
      $('[data-ring]', el).innerHTML = '<div class="kpi"><div class="lbl">Nota</div><div class="val">' + aktif.length + '</div></div><div class="kpi"><div class="lbl">Omzet</div><div class="val">' + F.rp(sum('total')) + '</div></div>' +
        '<div class="kpi"><div class="lbl">Laba kotor</div><div class="val up">' + F.rp(sum('laba')) + '</div></div><div class="kpi"><div class="lbl">Belum dibayar</div><div class="val down">' + F.rp(sum('sisa')) + '</div></div>';
      Tabel.render($('[data-tbl]', el), {
        kunci: 'nota', baris: list, kosong: 'Belum ada nota pada rentang ini', ikonKosong: 'receipt', klik: r => this.detail(r.id),
        kolom: [
          { k: 'id', label: 'No. nota', f: r => '<b>' + esc(r.id) + '</b>' + (num(r.kirim) ? ' ' + ic('truck', 'sm') : '') },
          { k: 'waktu', label: 'Waktu', f: r => F.tglS(r.tanggal) + ' <span class="muted">' + F.jam(String(r.waktu).slice(10)) + '</span>' },
          { k: 'nama_pelanggan', label: 'Pelanggan', f: r => esc(r.nama_pelanggan || 'Umum') },
          { k: 'jml_item', label: 'Item', r: 1 },
          { k: 'total', label: 'Total', r: 1, f: r => F.rp(r.total) },
          { k: 'laba', label: 'Laba', r: 1, cls: 'hide-mobile', f: r => '<span class="muted">' + F.rp(r.laba) + '</span>' },
          { k: 'metode', label: 'Bayar', f: r => esc(String(r.metode).toLowerCase()) },
          { k: 'status_bayar', label: 'Status', f: r => r.status === 'BATAL' ? UI.badgeStatus('BATAL') : UI.badgeStatus(r.status_bayar) + (num(r.sisa) > 0 ? ' <span class="small muted">' + F.rpS(r.sisa) + '</span>' : '') }
        ]
      });
    };
    const muat = () => {
      $('[data-tbl]', el).innerHTML = UI.skel(6);
      API.swr('penjualan.list', { dari: f.dari, sampai: f.sampai }, d => { rows = unpack(d); if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    };
    $('[data-xl]', el).onclick = e => UI.sibuk(e.currentTarget, () => Ekspor.excel('Penjualan ' + f.dari + ' sd ' + f.sampai, [{ nama: 'Penjualan', baris: rows, kolom: [{ k: 'id', label: 'No nota' }, { k: 'tanggal', label: 'Tanggal' }, { k: 'nama_pelanggan', label: 'Pelanggan', w: 24 }, { k: 'jml_item', label: 'Item' }, { k: 'subtotal', label: 'Subtotal', x: r => num(r.subtotal) }, { k: 'diskon', label: 'Diskon', x: r => num(r.diskon) }, { k: 'ongkir', label: 'Ongkir', x: r => num(r.ongkir) }, { k: 'total', label: 'Total', x: r => num(r.total) }, { k: 'laba', label: 'Laba', x: r => num(r.laba) }, { k: 'dibayar', label: 'Dibayar', x: r => num(r.dibayar) }, { k: 'sisa', label: 'Sisa', x: r => num(r.sisa) }, { k: 'metode', label: 'Metode' }, { k: 'status_bayar', label: 'Status bayar' }, { k: 'status', label: 'Status' }] }]));
    const antre = Outbox.daftar();
    if (antre.length) $('[data-antre]', el).innerHTML = '<div class="banner info">' + ic('refresh') + '<div><b>' + antre.length + ' nota</b> masih dalam antrean kirim dan akan muncul di daftar setelah tersimpan di server.</div><button class="btn sm" onclick="App.panelOutbox()">Lihat</button></div>';
    muat();
  },

  async detail(id) {
    const m = UI.modal({ judul: 'Nota ' + esc(id), laci: true, ukuran: 'lg', isi: UI.skel(6) });
    try {
      const d = await API.call('penjualan.detail', { id });
      const n = d.nota, batal = n.status === 'BATAL';
      m.body.innerHTML = '<div class="row wrap gap-s" style="margin-bottom:12px">' + (batal ? UI.badgeStatus('BATAL') : UI.badgeStatus(n.status_bayar)) + '<span class="badge">' + esc(String(n.metode).toLowerCase()) + '</span>' + (num(n.kirim) ? '<span class="badge info">' + ic('truck', 'sm') + 'diantar</span>' : '') + '</div>' +
        '<div class="grid g2" style="margin-bottom:14px"><div><div class="lbl-s muted">Pelanggan</div><div class="bold">' + esc(n.nama_pelanggan || 'Umum') + '</div>' + (d.pelanggan ? '<div class="small muted">' + esc(F.hp(d.pelanggan.no_hp) || '') + '</div>' : '') + '</div>' +
        '<div><div class="lbl-s muted">Waktu</div><div>' + F.tglJam(n.waktu || n.tanggal) + '</div><div class="small muted">Kasir: ' + esc(n.user || '-') + '</div></div></div>' +
        '<div class="tbl-wrap" tabindex="0"><table class="tbl"><thead><tr><th>Barang</th><th class="r">Qty</th><th class="r">Harga</th><th class="r">Subtotal</th><th class="r hide-mobile">Laba</th></tr></thead><tbody>' +
        d.items.map(i => '<tr><td>' + esc(i.nama) + (num(i.diskon) ? '<div class="tiny" style="color:var(--danger)">diskon ' + F.rp(i.diskon) + '</div>' : '') + '</td><td class="r">' + F.angka(i.qty) + ' ' + esc(i.satuan) + '</td><td class="r">' + F.rp(i.harga) + '</td><td class="r">' + F.rp(i.subtotal) + '</td><td class="r hide-mobile muted">' + F.rp(i.laba) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="sum mt"><div class="r"><span class="muted">Subtotal</span><span>' + F.rp(n.subtotal) + '</span></div>' + (num(n.diskon) ? '<div class="r"><span class="muted">Diskon nota</span><span>−' + F.rp(n.diskon) + '</span></div>' : '') + (num(n.ongkir) ? '<div class="r"><span class="muted">Ongkir</span><span>' + F.rp(n.ongkir) + '</span></div>' : '') +
        '<div class="r tot"><span>Total</span><span>' + F.rp(n.total) + '</span></div><div class="r"><span class="muted">Dibayar</span><span>' + F.rp(n.dibayar) + '</span></div>' + (num(n.kembali) > 0 ? '<div class="r"><span class="muted">Uang diterima · kembali</span><span>' + F.rp(num(n.dibayar) + num(n.kembali)) + ' · ' + F.rp(n.kembali) + '</span></div>' : '') + (num(n.sisa) > 0 ? '<div class="r"><span class="muted">Sisa piutang</span><b style="color:var(--danger)">' + F.rp(n.sisa) + '</b></div><div class="r"><span class="muted">Jatuh tempo</span><span>' + F.tgl(n.jatuh_tempo) + '</span></div>' : '') +
        '<div class="r"><span class="muted">Laba kotor</span><span class="up">' + F.rp(n.laba) + '</span></div></div>' +
        (n.catatan ? '<div class="small mt"><span class="muted">Catatan:</span> ' + esc(n.catatan) + '</div>' : '') +
        (d.pembayaran.length ? '<div class="card-title mt">' + ic('history') + 'Riwayat pembayaran</div><div class="list">' + d.pembayaran.map(b => '<div class="li"><div class="grow"><div class="ttl">' + F.rp(b.jumlah) + ' · ' + esc(String(b.metode).toLowerCase()) + '</div><div class="meta">' + esc(b.id) + ' · ' + F.tgl(b.tanggal) + '</div></div>' + UI.badgeStatus(b.status === 'OK' ? 'LUNAS' : b.status) + '</div>').join('') + '</div>' : '') +
        (d.pengiriman.length ? '<div class="card-title mt">' + ic('truck') + 'Pengiriman</div>' + d.pengiriman.map(k => '<div class="li"><div class="grow"><div class="ttl">' + esc(k.id) + ' · ' + esc(k.penerima || '') + '</div><div class="meta">' + esc(k.alamat) + ' · ' + F.tgl(k.tanggal) + '</div></div>' + UI.badgeStatus(k.status) + '<button class="btn sm" data-sj="' + esc(k.id) + '">' + ic('print') + '</button></div>').join('') : '') +
        (batal ? '<div class="banner danger mt">' + ic('x') + '<div>Nota dibatalkan. ' + esc(n.catatan || '') + '</div></div>' : '');
      m.kaki = null;
      const kaki = document.createElement('div'); kaki.className = 'dlg-f';
      kaki.innerHTML = (!batal ? '<button class="btn ghost danger-text" data-batal style="color:var(--danger)">' + ic('x') + 'Batalkan</button>' : '') + '<span class="grow"></span>' +
        (num(n.sisa) > 0 && !batal ? '<button class="btn" data-bayar>' + ic('wallet') + 'Terima pembayaran</button>' : '') + '<button class="btn primary" data-cetak>' + ic('print') + 'Cetak ulang</button>';
      $('.dlg', m.el).appendChild(kaki);
      $('[data-cetak]', kaki).onclick = async () => Struk.pratinjau({ jenis: 'STRUK', data: await Struk.dataNota(Object.assign({}, n, { items: d.items, diterima: num(n.dibayar) + num(n.kembali) })), wa: d.pelanggan && d.pelanggan.no_hp });
      const by = $('[data-bayar]', kaki); if (by) by.onclick = () => { m.tutup(); App.pergi('hutang', { id: n.id_pelanggan }); };
      $$('[data-sj]', m.body).forEach(b => b.onclick = () => { const k = d.pengiriman.find(x => x.id === b.dataset.sj); Struk.pratinjau({ jenis: 'SURAT_JALAN', data: Struk.dataSuratJalan(k, d.items) }); });
      const bt = $('[data-batal]', kaki);
      if (bt) bt.onclick = async () => {
        const alasan = await UI.tanya('Batalkan nota ' + n.id, { label: 'Alasan pembatalan', area: true, wajib: true, ok: 'Batalkan nota', bahaya: true, hint: 'Stok dikembalikan, piutang & rekap dikoreksi otomatis.' });
        if (alasan === null) return;
        try {
          const r = await API.call('penjualan.batal', { id: n.id, alasan });
          if (r.stok) DB.setStok(r.stok);
          API.lupakan('penjualan.', 'dash.', 'lap.', 'hutang.', 'kasir.'); DB.segarkan();
          UI.toast('Nota dibatalkan', 'ok'); m.tutup();
          if (App._nama === 'penjualan') App.rute();
        } catch (e) { UI.toast(e.message, 'bad', 5000); }
      };
    } catch (e) { m.body.innerHTML = UI.kosong(e.message, 'alert'); }
  },

  penawaran(el) {
    el.innerHTML = '<div class="stack"><div class="toolbar"><div class="seg" data-f><button data-s="" class="on">Semua</button><button data-s="AKTIF">Aktif</button><button data-s="DIPROSES">Diproses</button><button data-s="BATAL">Batal</button></div><span class="grow"></span><button class="btn sm primary" onclick="App.pergi(\'kasir\')">' + ic('plus') + 'Buat dari kasir</button></div><div data-tbl>' + UI.skel(5) + '</div></div>';
    let rows = [], st = '';
    const gambar = () => Tabel.render($('[data-tbl]', el), {
      kunci: 'pw', baris: rows.filter(r => !st || r.status === st), kosong: 'Belum ada penawaran. Buat dari halaman Kasir → tombol Penawaran.', ikonKosong: 'file',
      kolom: [{ k: 'id', label: 'No.', f: r => '<b>' + esc(r.id) + '</b>' }, { k: 'tanggal', label: 'Tanggal', f: r => F.tgl(r.tanggal) }, { k: 'nama_pelanggan', label: 'Untuk' }, { k: 'total', label: 'Total', r: 1, f: r => F.rp(r.total) },
        { k: 'berlaku_sampai', label: 'Berlaku s/d', f: r => F.tgl(r.berlaku_sampai) }, { k: 'status', label: 'Status', f: r => UI.badgeStatus(r.status) },
        { k: 'x', label: '', f: r => '<div class="row gap-s" style="justify-content:flex-end"><button class="btn sm" data-c="' + esc(r.id) + '" title="Cetak">' + ic('print') + '</button>' + (r.status === 'AKTIF' || r.status === 'KADALUARSA' ? '<button class="btn sm primary" data-p="' + esc(r.id) + '">Proses</button><button class="btn sm ghost" data-b="' + esc(r.id) + '" title="Batalkan">' + ic('x') + '</button>' : '') + '</div>' }],
      setelah: box => {
        $$('[data-c]', box).forEach(b => b.onclick = () => Struk.pratinjau({ jenis: 'PENAWARAN', data: Struk.dataPenawaran(rows.find(r => r.id === b.dataset.c)) }));
        $$('[data-p]', box).forEach(b => b.onclick = async () => { if (Kasir.muat().items.length && !(await UI.konfirmasi('Nota di kasir akan diganti isi penawaran ini. Lanjutkan?'))) return; Kasir.st = null; Kasir.muat(); Kasir.muatPenawaran(rows.find(r => r.id === b.dataset.p)); });
        $$('[data-b]', box).forEach(b => b.onclick = async () => { if (!(await UI.konfirmasi('Batalkan penawaran ' + b.dataset.b + '?', { bahaya: true }))) return; try { await API.call('penawaran.status', { id: b.dataset.b, status: 'BATAL' }); API.lupakan('penawaran.'); muat(); } catch (e) { UI.toast(e.message, 'bad'); } });
      }
    });
    $$('[data-s]', el).forEach(b => b.onclick = () => { st = b.dataset.s; $$('[data-s]', el).forEach(x => x.classList.toggle('on', x === b)); gambar(); });
    const muat = () => API.swr('penawaran.list', {}, d => { rows = d; if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    muat();
  },

  pengiriman(el) {
    el.innerHTML = '<div class="stack"><div class="toolbar"><div class="seg" data-f><button data-s="" class="on">Semua</button><button data-s="DIJADWALKAN">Dijadwalkan</button><button data-s="DIKIRIM">Dikirim</button><button data-s="SELESAI">Selesai</button></div><span class="grow"></span><button class="btn sm" data-baru>' + ic('plus') + 'Surat jalan manual</button></div><div data-tbl>' + UI.skel(5) + '</div></div>';
    let rows = [], st = '';
    const gambar = () => Tabel.render($('[data-tbl]', el), {
      kunci: 'kirim', baris: rows.filter(r => !st || r.status === st), kosong: 'Belum ada pengiriman', ikonKosong: 'truck', klik: r => this.formKirim(r, muat),
      kolom: [{ k: 'id', label: 'No. SJ', f: r => '<b>' + esc(r.id) + '</b><div class="tiny muted">' + esc(r.id_nota || '') + '</div>' }, { k: 'tanggal', label: 'Tanggal', f: r => F.tgl(r.tanggal) },
        { k: 'penerima', label: 'Penerima', f: r => esc(r.penerima || '-') + '<div class="tiny muted ellipsis" style="max-width:260px">' + esc(r.alamat) + '</div>' }, { k: 'sopir', label: 'Sopir', f: r => esc((r.sopir || '') + ' ' + (r.armada || '')) },
        { k: 'status', label: 'Status', f: r => UI.badgeStatus(r.status) },
        { k: 'x', label: '', f: r => '<div class="row gap-s" style="justify-content:flex-end">' + (r.status === 'DIJADWALKAN' ? '<button class="btn sm" data-st="' + esc(r.id) + '|DIKIRIM">Kirim</button>' : r.status === 'DIKIRIM' ? '<button class="btn sm success" data-st="' + esc(r.id) + '|SELESAI">Selesai</button>' : '') + '<button class="btn sm" data-sj="' + esc(r.id) + '">' + ic('print') + '</button></div>' }],
      setelah: box => {
        $$('[data-st]', box).forEach(b => b.onclick = async () => { const [id, s] = b.dataset.st.split('|'); try { await API.call('kirim.status', { id, status: s }); API.lupakan('kirim.', 'dash.'); muat(); UI.toast('Status diperbarui', 'ok', 1400); } catch (e) { UI.toast(e.message, 'bad'); } });
        $$('[data-sj]', box).forEach(b => b.onclick = async () => {
          const k = rows.find(r => r.id === b.dataset.sj);
          let items = [];
          if (k.id_nota) { try { items = (await API.call('penjualan.detail', { id: k.id_nota })).items; } catch (e) { } }
          Struk.pratinjau({ jenis: 'SURAT_JALAN', data: Struk.dataSuratJalan(k, items) });
        });
      }
    });
    $$('[data-s]', el).forEach(b => b.onclick = () => { st = b.dataset.s; $$('[data-s]', el).forEach(x => x.classList.toggle('on', x === b)); gambar(); });
    $('[data-baru]', el).onclick = () => this.formKirim(null, muat);
    const muat = () => API.swr('kirim.list', {}, d => { rows = d; if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    muat();
  },
  formKirim(k, selesai) {
    k = k || { tanggal: hariIni(), status: 'DIJADWALKAN' };
    const m = UI.modal({
      judul: k.id ? 'Surat jalan ' + esc(k.id) : 'Surat jalan baru', laci: true,
      isi: '<form class="fgrid" data-f><div class="field"><label>No. nota (opsional)</label><input class="inp" name="id_nota" value="' + esc(k.id_nota || '') + '" placeholder="NJ-000123"></div><div class="field"><label>Tanggal antar</label><input class="inp" type="date" name="tanggal" value="' + esc(String(k.tanggal).slice(0, 10)) + '"></div>' +
        '<div class="field"><label>Penerima</label><input class="inp" name="penerima" value="' + esc(k.penerima || '') + '"></div><div class="field"><label>No. HP</label><input class="inp" name="no_hp" inputmode="tel" value="' + esc(F.hp(k.no_hp || '')) + '"></div>' +
        '<div class="field full"><label>Alamat *</label><textarea class="inp" name="alamat" rows="2" required>' + esc(k.alamat || '') + '</textarea></div>' +
        '<div class="field"><label>Sopir</label><input class="inp" name="sopir" value="' + esc(k.sopir || '') + '"></div><div class="field"><label>Armada / plat</label><input class="inp" name="armada" value="' + esc(k.armada || '') + '"></div>' +
        '<div class="field"><label>Ongkir</label><input class="inp num" name="ongkir" inputmode="numeric" value="' + esc(k.ongkir || '') + '"></div><div class="field"><label>Status</label><select class="inp" name="status">' + ['DIJADWALKAN', 'DIKIRIM', 'SELESAI', 'BATAL'].map(s => '<option ' + (k.status === s ? 'selected' : '') + '>' + s + '</option>').join('') + '</select></div>' +
        '<div class="field full"><label>Catatan</label><input class="inp" name="catatan" maxlength="300" value="' + esc(k.catatan || '') + '"></div></form>',
      kaki: '<button class="btn primary" data-s>' + ic('check') + 'Simpan</button>'
    });
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const f = $('[data-f]', m.el), d = Object.fromEntries(new FormData(f));
      if (!d.alamat.trim()) throw new Error('Isi alamat pengiriman');
      await API.call('kirim.simpan', { kirim: Object.assign({ id: k.id }, d) });
      API.lupakan('kirim.', 'dash.'); m.tutup(); UI.toast('Surat jalan disimpan', 'ok'); selesai && selesai();
    });
  }
};
window.Penjualan = Penjualan; window.Tab = Tab;
