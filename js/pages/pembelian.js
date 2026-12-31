/* MaterialKu — Pembelian / barang masuk dari supplier (stok & HPP rata-rata diperbarui otomatis) */
'use strict';
Hal.pembelian = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'baru';
    Tab.bar($('[data-tabs]', el), [['baru', 'Barang masuk'], ['riwayat', 'Riwayat pembelian']], tab, t => this.buka($('[data-isi]', el), t));
    if (q.barang && tab === 'baru') Beli.tambahDraf(q.barang);
    this.buka($('[data-isi]', el), tab);
  },
  buka(el, t) { (t === 'baru' ? Beli.form : Beli.riwayat).call(Beli, el); }
};

const Beli = {
  kunci: () => 'beli_draf_' + App.tokoId(),
  baru: () => ({ tanggal: hariIni(), no_faktur: '', id_supplier: '', nama_supplier: '', items: [], dibayar: '', lunas: true, metode: 'TUNAI', jatuh_tempo: tambahHari(hariIni(), 30), catatan: '' }),
  /** Dari tombol "Beli" di Beranda: masukkan barang ke draf dengan saran jumlah sampai 2× stok minimum */
  tambahDraf(id) {
    const b = DB.peta[id]; if (!b) return;
    const d = Object.assign(this.baru(), LS.get(this.kunci()) || {});
    if (!d.items.find(i => i.id_barang === id)) {
      const saran = Math.max(1, Math.ceil(num(b.stok_min) * 2 - Math.max(0, num(DB.stok[id]))));
      d.items.push({ id_barang: b.id, nama: b.nama, satuan: b.satuan, isi: 1, qty: saran, harga: Math.round(b.harga_beli || b.hpp || 0) });
      LS.set(this.kunci(), d);
    }
    history.replaceState(null, '', '#/pembelian');
  },
  /** Pratinjau stok & HPP rata-rata baru, rumus sama dengan server (hitungHppBaru_) */
  dampak(items) {
    const st = {}, hpp = {}, tambah = {};
    items.forEach(i => {
      const b = DB.peta[i.id_barang]; if (!b) return;
      const qd = num(i.qty) * (num(i.isi) || 1); if (qd <= 0) return;
      const harga = num(i.harga) / (num(i.isi) || 1);
      if (!(b.id in st)) { st[b.id] = num(DB.stok[b.id]); hpp[b.id] = num(b.hpp); tambah[b.id] = 0; }
      hpp[b.id] = st[b.id] <= 0 ? bulat(harga, 2) : bulat((st[b.id] * hpp[b.id] + qd * harga) / (st[b.id] + qd), 2);
      st[b.id] += qd; tambah[b.id] += qd;
    });
    return Object.keys(st).map(id => ({ b: DB.peta[id], tambah: tambah[id], stok: st[id], hppLama: num(DB.peta[id].hpp), hpp: hpp[id] }));
  },
  form(el) {
    const d = Object.assign(this.baru(), LS.get(this.kunci()) || {});
    let foto = null;
    const simpanDraf = debounce(() => LS.set(this.kunci(), d), 200);
    el.innerHTML = '<div class="grid g3 g-1m" style="align-items:start"><div class="card span2 stack">' +
      '<div class="fgrid"><div class="field"><label>Supplier</label><div class="row gap-s"><select class="inp" data-sup></select><button class="btn icon" data-supbaru title="Supplier baru">' + ic('plus') + '</button></div></div>' +
      '<div class="field"><label>Tanggal terima</label><input class="inp" type="date" data-k="tanggal" max="' + hariIni() + '" value="' + esc(d.tanggal) + '"></div>' +
      '<div class="field"><label>No. faktur / nota supplier</label><input class="inp" data-k="no_faktur" value="' + esc(d.no_faktur) + '" placeholder="opsional"></div>' +
      '<div class="field"><label>Foto faktur</label><div class="row wrap gap-s">' + UI.tombolFoto('data-foto', 'btn', 'Pilih foto') + '<span class="small muted ellipsis" data-fotonm>belum ada</span></div></div></div>' +
      '<div class="field"><label>Tambah barang</label><div class="search">' + ic('search') + '<input class="inp" data-cari placeholder="Ketik nama / kode / scan barcode, lalu Enter" autocomplete="off"></div><div class="list" data-hasil style="max-height:260px;overflow:auto"></div></div>' +
      '<div data-items></div></div>' +
      '<div class="card stack" style="position:sticky;top:12px"><div class="card-title">' + ic('receipt') + 'Ringkasan pembelian</div><div data-ring></div><div data-dampak></div>' +
      '<div class="field"><label>Pembayaran</label><div class="seg" data-lunas><button data-v="1">Lunas</button><button data-v="0">Tempo / sebagian</button></div></div>' +
      '<div data-bayar></div>' +
      '<div class="field"><label>Catatan</label><input class="inp" data-k="catatan" maxlength="300" value="' + esc(d.catatan) + '"></div>' +
      '<button class="btn primary lg block" data-simpan>' + ic('check') + 'Simpan pembelian</button><button class="btn ghost sm" data-reset>Kosongkan form</button></div></div>' +
      '<div class="card mt" style="padding:0;overflow:hidden"><div class="card-title" style="padding:14px 18px 0">' + ic('clock') + 'Riwayat pembelian terbaru<a class="more" href="#/pembelian?tab=riwayat">Semua</a></div><div data-terbaru>' + UI.skel(2, 40) + '</div></div>';
    const gambarSup = () => {
      $('[data-sup]', el).innerHTML = '<option value="">— tanpa supplier —</option>' + DB.supplier.map(s => '<option value="' + esc(s.id) + '" ' + (s.id === d.id_supplier ? 'selected' : '') + '>' + esc(s.nama) + (s.saldo > 0 ? ' (hutang ' + F.rpS(s.saldo) + ')' : '') + '</option>').join('');
    };
    const total = () => d.items.reduce((t, i) => t + Math.round(num(i.qty) * num(i.harga)), 0);
    // Peringatan harga per baris: diperbarui langsung saat harga diketik (tanpa menggambar ulang tabel)
    const peringatan = i => {
      const b = DB.peta[i.id_barang]; if (!b) return '';
      const dasar = num(i.harga) / (num(i.isi) || 1);
      if (dasar >= b.harga_ecer) return '<div class="tiny danger-text">Harga beli ≥ harga ecer (' + F.rp(b.harga_ecer) + '). Periksa harga jual.</div>';
      if (b.harga_beli && dasar > b.harga_beli * 1.001) return '<div class="tiny" style="color:var(--warning)">Harga naik dari pembelian terakhir</div>';
      return '';
    };
    const gambarItems = () => {
      $('[data-items]', el).innerHTML = d.items.length ? '<div class="tbl-wrap" tabindex="0"><table class="tbl"><thead><tr><th>Barang</th><th>Satuan</th><th class="r">Qty</th><th class="r">Harga beli / satuan</th><th class="r">Subtotal</th><th></th></tr></thead><tbody>' +
        d.items.map((i, k) => {
          const b = DB.peta[i.id_barang], sats = b ? DB.satuanDari(b) : [{ satuan: i.satuan, isi: i.isi }];
          return '<tr><td><b>' + esc(i.nama) + '</b><div class="tiny muted">stok ' + F.angka(DB.stok[i.id_barang]) + ' ' + esc(b ? b.satuan : '') + (b && b.harga_beli ? ' · beli terakhir ' + F.rp(b.harga_beli) : '') + '</div>' +
            '<div data-warn="' + k + '" aria-live="polite">' + peringatan(i) + '</div></td>' +
            '<td>' + (sats.length > 1 ? '<select class="inp sm" data-sat="' + k + '" aria-label="Satuan" style="width:auto">' + sats.map(x => '<option value="' + esc(x.satuan) + '" ' + (x.satuan === i.satuan ? 'selected' : '') + '>' + esc(x.satuan) + (num(x.isi) !== 1 ? ' (' + F.angka(x.isi) + ')' : '') + '</option>').join('') + '</select>' : esc(i.satuan)) + '</td>' +
            '<td class="r"><input class="inp sm num" style="width:84px" inputmode="decimal" data-q="' + k + '" value="' + esc(i.qty) + '"></td>' +
            '<td class="r"><input class="inp sm num" style="width:120px" inputmode="numeric" data-h="' + k + '" value="' + esc(i.harga) + '"></td>' +
            '<td class="r" data-sub="' + k + '">' + F.rp(num(i.qty) * num(i.harga)) + '</td><td><button class="btn sm ghost" data-del="' + k + '">' + ic('x') + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada barang. Cari barang di atas untuk menambahkan.', 'truck');
      $$('[data-q]', el).forEach(i => i.oninput = () => { d.items[+i.dataset.q].qty = i.value; ubahBaris(+i.dataset.q); });
      $$('[data-h]', el).forEach(i => i.oninput = () => { d.items[+i.dataset.h].harga = i.value.replace(/\D/g, ''); ubahBaris(+i.dataset.h); });
      $$('[data-del]', el).forEach(b => b.onclick = () => { d.items.splice(+b.dataset.del, 1); gambarItems(); gambarRing(); simpanDraf(); });
      $$('[data-sat]', el).forEach(s => s.onchange = () => {
        const i = d.items[+s.dataset.sat], b = DB.peta[i.id_barang], x = DB.satuanDari(b).find(z => z.satuan === s.value);
        i.satuan = x.satuan; i.isi = num(x.isi) || 1; i.harga = Math.round(num(b.harga_beli || b.hpp) * i.isi);
        gambarItems(); gambarRing(); simpanDraf();
      });
    };
    const ubahBaris = k => {
      const s = $('[data-sub="' + k + '"]', el); if (s) s.textContent = F.rp(num(d.items[k].qty) * num(d.items[k].harga));
      const w = $('[data-warn="' + k + '"]', el), h = peringatan(d.items[k]); if (w && w.innerHTML !== h) w.innerHTML = h;
      gambarRing(); simpanDraf();
    };
    const gambarRing = () => {
      const t = total(), dibayar = d.lunas ? t : Math.min(num(d.dibayar), t);
      $('[data-ring]', el).innerHTML = '<div class="row between" style="align-items:baseline"><span class="muted">Total faktur</span><b class="num" style="font-size:24px;letter-spacing:-.5px">' + F.rp(t) + '</b></div>' +
        '<div class="sum mt-s"><div class="r"><span class="muted">Jumlah barang</span><span>' + d.items.length + ' baris</span></div>' +
        (!d.lunas ? '<div class="r"><span class="muted">Dibayar</span><span>' + F.rp(dibayar) + '</span></div><div class="r"><span class="muted">Jadi hutang</span><b class="danger-text">' + F.rp(t - dibayar) + '</b></div>' : '<div class="r"><span class="muted">Status</span><span>Lunas</span></div>') + '</div>';
      const dp = this.dampak(d.items);
      $('[data-dampak]', el).innerHTML = dp.length ? '<div class="dampak"><div class="small bold">Pratinjau dampak stok & HPP</div>' + dp.map(x => '<div class="r"><span class="ellipsis">' + esc(x.b.nama) + '</span><span class="num">+' + F.angka(x.tambah) + ' ' + esc(x.b.satuan) + '</span></div>' +
        '<div class="r small" title="HPP lama ' + F.rp(x.hppLama) + ' · stok jadi ' + F.angka(x.stok) + ' ' + esc(x.b.satuan) + '"><span class="muted">HPP baru</span><span><b class="' + (x.hpp > x.hppLama * 1.001 ? 'down' : x.hpp < x.hppLama * .999 ? 'up' : '') + '">' + F.rp(Math.round(x.hpp)) + '</b> / ' + esc(x.b.satuan) + '</span></div>').join('') + '</div>' : '';
    };
    const gambarBayar = () => {
      $$('[data-v]', el).forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === d.lunas));
      $('[data-bayar]', el).innerHTML = '<div class="field"><label>Dibayar dengan</label><div class="seg" data-met><button data-m="TUNAI">Tunai (kas toko)</button><button data-m="TRANSFER">Transfer</button></div></div>' +
        (d.lunas ? '' : '<div class="fgrid"><div class="field"><label>Uang muka (Rp)</label><input class="inp num" inputmode="numeric" data-dp value="' + esc(d.dibayar) + '" placeholder="0"></div><div class="field"><label>Jatuh tempo</label><input class="inp" type="date" data-jt value="' + esc(d.jatuh_tempo) + '"></div></div>');
      $$('[data-m]', el).forEach(b => { b.classList.toggle('on', b.dataset.m === d.metode); b.onclick = () => { d.metode = b.dataset.m; gambarBayar(); simpanDraf(); }; });
      const dp = $('[data-dp]', el); if (dp) dp.oninput = () => { d.dibayar = dp.value.replace(/\D/g, ''); gambarRing(); simpanDraf(); };
      const jt = $('[data-jt]', el); if (jt) jt.onchange = () => { d.jatuh_tempo = jt.value; simpanDraf(); };
    };
    const tambah = b => {
      if (!b) return;
      const ada = d.items.find(i => i.id_barang === b.id && num(i.isi) === 1);
      if (ada) ada.qty = bulat(num(ada.qty) + 1, 3);
      else d.items.push({ id_barang: b.id, nama: b.nama, satuan: b.satuan, isi: 1, qty: 1, harga: Math.round(b.harga_beli || b.hpp || 0) });
      $('[data-cari]', el).value = ''; $('[data-hasil]', el).innerHTML = '';
      gambarItems(); gambarRing(); simpanDraf();
      const all = $$('[data-q]', el); const last = all[d.items.indexOf(ada || d.items[d.items.length - 1])]; if (last) { last.focus(); last.select(); }
    };
    const cari = $('[data-cari]', el);
    cari.oninput = debounce(() => {
      const v = cari.value.trim(); const list = v ? DB.cari(v).slice(0, 15) : [];
      $('[data-hasil]', el).innerHTML = list.map(b => '<div class="li click" data-id="' + esc(b.id) + '"><div class="thumb" style="background:' + warnaDari(b.kategori) + '">' + ic(ikonKategori(b.kategori)) + '</div><div class="grow"><div class="ttl">' + esc(b.nama) + '</div><div class="meta">' + esc(b.kode) + ' · stok ' + F.angka(DB.stok[b.id]) + ' ' + esc(b.satuan) + ' · beli ' + F.rp(b.harga_beli) + '</div></div></div>').join('') +
        (v && !list.length ? '<div class="small muted pad-s">Tidak ditemukan. <a href="javascript:void 0" data-brgbaru>Tambah barang baru</a></div>' : '');
      $$('[data-id]', el).forEach(li => li.onclick = () => tambah(DB.peta[li.dataset.id]));
      const nb = $('[data-brgbaru]', el); if (nb) nb.onclick = () => Barang.form(null);
    }, 90);
    cari.onkeydown = e => {
      if (e.key !== 'Enter') return; e.preventDefault();
      const v = cari.value.trim().toLowerCase(); if (!v) return;
      const pas = DB.barang.find(b => String(b.barcode).toLowerCase() === v || String(b.kode).toLowerCase() === v);
      const h = pas ? [pas] : DB.cari(v); if (h.length === 1) tambah(h[0]); else if (h.length) tambah(h[0]);
    };
    $$('[data-k]', el).forEach(i => i.oninput = () => { d[i.dataset.k] = i.value; simpanDraf(); });
    $('[data-sup]', el).onchange = e => { d.id_supplier = e.target.value; simpanDraf(); };
    $('[data-supbaru]', el).onclick = () => Kontak.form('supplier', null, s => { d.id_supplier = s.id; gambarSup(); simpanDraf(); });
    $$('[data-v]', el).forEach(b => b.onclick = () => { d.lunas = b.dataset.v === '1'; gambarBayar(); gambarRing(); simpanDraf(); });
    $$('[data-foto]', el).forEach(b => b.onclick = async () => {
      const f = await UI.pilihBerkas('image/*', b.dataset.foto === 'kamera'); if (!f) return;
      try { foto = await UI.kompresGambar(f, 1600, .8); $('[data-fotonm]', el).textContent = (b.dataset.foto === 'kamera' ? 'Foto kamera' : f.name) + ' · ' + Math.round(foto.data.length * .75 / 1024) + ' KB'; } catch (e) { UI.toast(e.message, 'bad'); }
    });
    $('[data-reset]', el).onclick = async () => { if (await UI.konfirmasi('Kosongkan form barang masuk?')) { LS.del(this.kunci()); this.form(el); } };
    $('[data-simpan]', el).onclick = e => {
      const items = d.items.filter(i => num(i.qty) > 0);
      if (!items.length) return UI.toast('Tambahkan minimal satu barang', 'warn');
      const t = total(), dibayar = d.lunas ? t : Math.min(num(d.dibayar), t);
      if (t - dibayar > 0 && !d.id_supplier) return UI.toast('Pembelian tempo wajib memilih supplier', 'bad');
      if (!App.bolehTulis()) return App.tandaiHabis('Masa aktif toko habis. Hubungi admin untuk membuka fitur simpan.');
      UI.sibuk(e.currentTarget, async () => {
        const sup = DB.petaS[d.id_supplier];
        const r = await API.call('pembelian.simpan', {
          pembelian: { tanggal: d.tanggal, no_faktur: d.no_faktur, id_supplier: d.id_supplier, nama_supplier: sup ? sup.nama : '', items: items.map(i => ({ id_barang: i.id_barang, nama: i.nama, satuan: i.satuan, isi: num(i.isi) || 1, qty: num(i.qty), harga: num(i.harga) })), dibayar, metode: d.metode, jatuh_tempo: d.lunas ? '' : d.jatuh_tempo, catatan: d.catatan },
          foto
        });
        DB.setStok(r.stok || {});
        Object.keys(r.hpp || {}).forEach(k => { if (DB.peta[k]) DB.peta[k].hpp = num(r.hpp[k]); });
        LS.del(this.kunci());
        API.lupakan('pembelian.', 'dash.', 'lap.', 'hutang.');
        DB.segarkan();
        const ganti = items.filter(i => { const b = DB.peta[i.id_barang]; return b && num(i.harga) / (num(i.isi) || 1) >= b.harga_ecer * .97; });
        UI.toast(r.id + ' tersimpan · stok bertambah' + (r.sisa > 0 ? ' · hutang ' + F.rp(r.sisa) : ''), 'ok', 4000);
        this.form(el);
        if (ganti.length) {
          const m = UI.modal({ judul: 'Periksa harga jual', ukuran: 'sm', isi: '<p class="small" style="margin-top:0">Harga beli barang berikut sudah mendekati atau melebihi harga ecer. Sesuaikan harga jual agar tidak rugi:</p><div class="list">' + ganti.map(i => '<div class="li click" data-b="' + esc(i.id_barang) + '"><div class="grow"><div class="ttl">' + esc(i.nama) + '</div><div class="meta">Beli ' + F.rp(num(i.harga) / (num(i.isi) || 1)) + ' · ecer ' + F.rp(DB.peta[i.id_barang].harga_ecer) + '</div></div>' + ic('edit') + '</div>').join('') + '</div>' });
          $$('[data-b]', m.el).forEach(li => li.onclick = () => { m.tutup(); Barang.form(DB.peta[li.dataset.b]); });
        }
      });
    };
    gambarSup(); gambarItems(); gambarBayar(); gambarRing();
    API.swr('pembelian.list', { dari: tambahHari(hariIni(), -29), sampai: hariIni() }, r => {
      const box = $('[data-terbaru]', el); if (!box) return;
      const rows = unpack(r).slice().sort((a, b) => String(b.tanggal + b.id).localeCompare(String(a.tanggal + a.id))).slice(0, 5);
      box.innerHTML = rows.length ? '<div class="tbl-wrap" tabindex="0" style="border:0;border-radius:0"><table class="tbl"><thead><tr><th>No.</th><th>Tanggal</th><th>Supplier</th><th class="r">Total</th><th class="r hide-mobile">Sisa</th><th>Status</th></tr></thead><tbody>' +
        rows.map(x => '<tr class="click" data-pb="' + esc(x.id) + '"><td><b>' + esc(x.id) + '</b></td><td>' + F.tgl(x.tanggal) + '</td><td>' + esc(x.nama_supplier || '-') + '</td><td class="r">' + F.rp(x.total) + '</td><td class="r hide-mobile">' + F.rp(x.sisa) + '</td><td>' + UI.badgeStatus(x.status === 'BATAL' ? 'BATAL' : x.status_bayar) + '</td></tr>').join('') + '</tbody></table></div>' :
        '<div class="small muted" style="padding:12px 18px 16px">Belum ada pembelian 30 hari terakhir.</div>';
      $$('[data-pb]', box).forEach(tr => tr.onclick = () => this.detail && this.detail(tr.dataset.pb));
    }).catch(() => { const box = $('[data-terbaru]', el); if (box) box.innerHTML = ''; });
  },

  f: { dari: tambahHari(hariIni(), -29), sampai: hariIni(), p: '30' },
  riwayat(el) {
    const f = this.f;
    el.innerHTML = '<div class="stack"><div class="toolbar"><div data-rng></div><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="No. / faktur / supplier"></div><button class="btn sm" data-xl>' + ic('download') + 'Excel</button></div><div class="grid g3" data-ring></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    let rows = [], q = '';
    const gambar = () => {
      const list = rows.filter(r => !q || (r.id + ' ' + r.no_faktur + ' ' + r.nama_supplier).toLowerCase().includes(q));
      const aktif = list.filter(r => r.status !== 'BATAL'), sum = k => aktif.reduce((s, r) => s + num(r[k]), 0);
      $('[data-ring]', el).innerHTML = '<div class="kpi"><div class="lbl">Pembelian</div><div class="val">' + aktif.length + '</div></div><div class="kpi"><div class="lbl">Total belanja</div><div class="val">' + F.rp(sum('total')) + '</div></div><div class="kpi"><div class="lbl">Belum dibayar</div><div class="val down">' + F.rp(sum('sisa')) + '</div></div>';
      Tabel.render($('[data-tbl]', el), {
        kunci: 'beli', baris: list, kosong: 'Belum ada pembelian pada rentang ini', ikonKosong: 'truck', klik: r => this.detail(r.id, () => muat()),
        kolom: [{ k: 'id', label: 'No.', f: r => '<b>' + esc(r.id) + '</b>' + (r.foto ? ' ' + ic('image', 'sm') : '') }, { k: 'tanggal', label: 'Tanggal', f: r => F.tgl(r.tanggal) }, { k: 'nama_supplier', label: 'Supplier' }, { k: 'no_faktur', label: 'Faktur', cls: 'hide-mobile' },
          { k: 'jml_item', label: 'Item', r: 1 }, { k: 'total', label: 'Total', r: 1, f: r => F.rp(r.total) }, { k: 'status_bayar', label: 'Status', f: r => r.status === 'BATAL' ? UI.badgeStatus('BATAL') : UI.badgeStatus(r.status_bayar) + (num(r.sisa) > 0 ? ' <span class="small muted">' + F.rpS(r.sisa) + '</span>' : '') }]
      });
    };
    const muat = () => API.swr('pembelian.list', { dari: f.dari, sampai: f.sampai }, d => { rows = unpack(d); if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    UI.rentang($('[data-rng]', el), { dari: f.dari, sampai: f.sampai, preset: f.p, onUbah: (a, b) => { f.dari = a; f.sampai = b; f.p = ''; muat(); } });
    $('[data-q]', el).oninput = debounce(e => { q = e.target.value.toLowerCase(); gambar(); }, 150);
    $('[data-xl]', el).onclick = e => UI.sibuk(e.currentTarget, () => Ekspor.excel('Pembelian ' + f.dari + ' sd ' + f.sampai, [{ nama: 'Pembelian', baris: rows, kolom: [{ k: 'id', label: 'No' }, { k: 'tanggal', label: 'Tanggal' }, { k: 'nama_supplier', label: 'Supplier', w: 24 }, { k: 'no_faktur', label: 'Faktur' }, { k: 'jml_item', label: 'Item' }, { k: 'total', label: 'Total', x: r => num(r.total) }, { k: 'dibayar', label: 'Dibayar', x: r => num(r.dibayar) }, { k: 'sisa', label: 'Sisa', x: r => num(r.sisa) }, { k: 'metode', label: 'Metode' }, { k: 'status_bayar', label: 'Status bayar' }, { k: 'jatuh_tempo', label: 'Jatuh tempo' }, { k: 'status', label: 'Status' }] }]));
    muat();
  },
  async detail(id, selesai) {
    const m = UI.modal({ judul: 'Pembelian ' + esc(id), laci: true, ukuran: 'lg', isi: UI.skel(6) });
    try {
      const d = await API.call('pembelian.detail', { id }), p = d.pembelian, batal = p.status === 'BATAL';
      m.body.innerHTML = '<div class="row wrap gap-s" style="margin-bottom:12px">' + (batal ? UI.badgeStatus('BATAL') : UI.badgeStatus(p.status_bayar)) + '<span class="badge">' + esc(String(p.metode).toLowerCase()) + '</span></div>' +
        '<div class="grid g2" style="margin-bottom:12px"><div><div class="lbl-s muted">Supplier</div><b>' + esc(p.nama_supplier) + '</b><div class="small muted">Faktur: ' + esc(p.no_faktur || '-') + '</div></div><div><div class="lbl-s muted">Tanggal</div>' + F.tgl(p.tanggal) + '<div class="small muted">Dicatat ' + esc(p.user || '') + '</div></div></div>' +
        '<div class="tbl-wrap" tabindex="0"><table class="tbl"><thead><tr><th>Barang</th><th class="r">Qty</th><th class="r">Harga</th><th class="r">Subtotal</th></tr></thead><tbody>' + d.items.map(i => '<tr><td>' + esc(i.nama) + '</td><td class="r">' + F.angka(i.qty) + ' ' + esc(i.satuan) + '</td><td class="r">' + F.rp(i.harga) + '</td><td class="r">' + F.rp(i.subtotal) + '</td></tr>').join('') + '</tbody></table></div>' +
        '<div class="sum mt"><div class="r tot"><span>Total</span><span>' + F.rp(p.total) + '</span></div><div class="r"><span class="muted">Dibayar</span><span>' + F.rp(p.dibayar) + '</span></div>' + (num(p.sisa) > 0 ? '<div class="r"><span class="muted">Sisa hutang</span><b class="danger-text">' + F.rp(p.sisa) + '</b></div><div class="r"><span class="muted">Jatuh tempo</span><span>' + F.tgl(p.jatuh_tempo) + '</span></div>' : '') + '</div>' +
        (p.foto ? '<a class="btn sm mt" target="_blank" rel="noopener" href="' + esc(p.foto) + '">' + ic('image') + 'Lihat foto faktur</a>' : '') +
        (p.catatan ? '<div class="small mt"><span class="muted">Catatan:</span> ' + esc(p.catatan) + '</div>' : '') +
        (d.pembayaran.length ? '<div class="card-title mt">' + ic('history') + 'Pembayaran hutang</div><div class="list">' + d.pembayaran.map(b => '<div class="li"><div class="grow"><div class="ttl">' + F.rp(b.jumlah) + '</div><div class="meta">' + esc(b.id) + ' · ' + F.tgl(b.tanggal) + '</div></div>' + UI.badgeStatus(b.status === 'OK' ? 'LUNAS' : b.status) + '</div>').join('') + '</div>' : '');
      if (!batal) {
        const k = document.createElement('div'); k.className = 'dlg-f';
        k.innerHTML = '<button class="btn ghost danger-text" data-b>' + ic('x') + 'Batalkan pembelian</button><span class="grow"></span>' + (num(p.sisa) > 0 ? '<button class="btn primary" data-h>' + ic('wallet') + 'Bayar hutang</button>' : '');
        $('.dlg', m.el).appendChild(k);
        const h = $('[data-h]', k); if (h) h.onclick = () => { m.tutup(); App.pergi('hutang', { tab: 'hutang', id: p.id_supplier }); };
        $('[data-b]', k).onclick = async () => {
          const alasan = await UI.tanya('Batalkan ' + p.id, { label: 'Alasan', area: true, wajib: true, bahaya: true, ok: 'Batalkan', hint: 'Stok barang dikurangi kembali. Pembelian yang sudah dibayar sebagian harus dibatalkan pembayarannya dulu.' });
          if (alasan === null) return;
          try { const r = await API.call('pembelian.batal', { id: p.id, alasan }); if (r.stok) DB.setStok(r.stok); API.lupakan('pembelian.', 'dash.', 'lap.', 'hutang.'); DB.segarkan(); m.tutup(); UI.toast('Pembelian dibatalkan', 'ok'); selesai && selesai(); } catch (e) { UI.toast(e.message, 'bad', 5000); }
        };
      }
    } catch (e) { m.body.innerHTML = UI.kosong(e.message, 'alert'); }
  }
};
window.Beli = Beli;
