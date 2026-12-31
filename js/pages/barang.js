/* MaterialKu — Barang & stok: katalog, multi-satuan, kartu stok, opname, penyesuaian, impor Excel */
'use strict';
const JENIS_SESUAI = [['RUSAK', 'Rusak / pecah', -1], ['HILANG', 'Hilang', -1], ['RETUR_SUPPLIER', 'Retur ke supplier', -1], ['PEMAKAIAN', 'Pemakaian sendiri', -1], ['RETUR_PELANGGAN', 'Retur dari pelanggan', 1], ['TEMUAN', 'Temuan (selisih lebih)', 1], ['PENYESUAIAN_MASUK', 'Koreksi masuk', 1]];
const SINONIM = {
  kode: ['kode', 'kode barang', 'sku', 'kode_barang', 'id barang', 'plu'], barcode: ['barcode', 'ean', 'kode batang'],
  nama: ['nama', 'nama barang', 'nama_barang', 'barang', 'produk', 'nama produk', 'nama pelanggan', 'nama supplier', 'pelanggan', 'supplier'],
  kategori: ['kategori', 'jenis', 'golongan', 'kelompok'], merek: ['merek', 'merk', 'brand'], satuan: ['satuan', 'unit', 'sat'],
  stok: ['stok', 'stock', 'qty', 'jumlah', 'stok akhir'], stok_min: ['stok min', 'stok minimum', 'min stok', 'stok_min', 'minimum'],
  harga_beli: ['harga beli', 'hpp', 'modal', 'harga modal', 'harga_beli'], harga_ecer: ['harga jual', 'harga ecer', 'harga', 'harga_jual', 'harga_ecer', 'jual'],
  harga_tukang: ['harga tukang', 'harga grosir', 'grosir', 'harga_tukang'], harga_proyek: ['harga proyek', 'harga kontraktor', 'harga_proyek'], rak: ['rak', 'lokasi', 'posisi'],
  foto: ['foto', 'gambar', 'image', 'photo', 'url foto', 'link foto', 'url gambar', 'link gambar'],
  no_hp: ['no hp', 'hp', 'telepon', 'telp', 'wa', 'no wa', 'nomor', 'no_hp', 'handphone'], alamat: ['alamat', 'address'], tipe: ['tipe', 'jenis pelanggan', 'golongan pelanggan'],
  limit_hutang: ['limit', 'limit hutang', 'plafon'], kontak: ['kontak', 'sales', 'cp', 'contact person'], catatan: ['catatan', 'keterangan', 'ket']
};
const KOLOM_IMPOR = {
  barang: ['kode', 'barcode', 'nama', 'kategori', 'merek', 'satuan', 'stok', 'stok_min', 'harga_beli', 'harga_ecer', 'harga_tukang', 'harga_proyek', 'rak', 'foto'],
  pelanggan: ['nama', 'no_hp', 'alamat', 'tipe', 'limit_hutang', 'catatan'], supplier: ['nama', 'kontak', 'no_hp', 'alamat', 'catatan']
};
/** Satuan bawaan (dipakai bila toko belum mengatur daftarnya di Pengaturan → Operasional) */
const SATUAN_DEF = 'pcs,sak,batang,lembar,kg,ons,m,m2,m3,dus,ikat,roll,liter,kaleng,pail,buah,set,truk,rit';
/** Dropdown di form barang: kunci daftarnya di Pengaturan → Operasional, isi bawaan, dan teks dialog "+ … baru" */
const PILIHAN_BARANG = {
  satuan: { set: 'satuan_barang', bawaan: SATUAN_DEF, nama: 'Satuan', contoh: 'mis. zak, kubik, ikat', maks: 20 },
  kategori: { set: 'kategori_barang', bawaan: '', nama: 'Kategori', contoh: 'mis. Besi Hollow, Alat Listrik', maks: 30 },
  rak: { set: 'rak_barang', bawaan: '', nama: 'Rak', contoh: 'mis. A1, Gudang belakang', maks: 20 }
};

Hal.barang = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'daftar';
    Tab.bar($('[data-tabs]', el), [['daftar', 'Daftar barang'], ['opname', 'Stok opname'], ['sesuai', 'Penyesuaian'], ['impor', 'Impor Excel']], tab, t => this.buka($('[data-isi]', el), t));
    this.buka($('[data-isi]', el), tab);
    if (q.baru) Barang.form(null);
    this._off = [Bus.on('db', () => this._ref && this._ref()), Bus.on('stok', () => this._ref && this._ref())];
  },
  keluar() { (this._off || []).forEach(f => f()); this._ref = null; },
  buka(el, t) { this._ref = null; ({ daftar: Barang.daftar, opname: Barang.opname, sesuai: Barang.sesuai, impor: Barang.impor })[t].call(Barang, el); }
};

const Barang = {
  /** Isi dropdown: urutan dari Pengaturan, lalu nilai yang sudah dipakai barang (mis. hasil impor) */
  /** Nilai yang sedang dipakai barang aktif (satuan: termasuk satuan lain) */
  dipakaiPilihan(jenis) {
    const pakai = DB.barang.map(b => b[jenis]);
    if (jenis === 'satuan') Object.values(DB.satuan).forEach(l => l.forEach(x => pakai.push(x.satuan)));
    return pakai.map(x => String(x == null ? '' : x).trim()).filter(Boolean);
  },
  daftarPilihan(jenis) {
    const j = PILIHAN_BARANG[jenis], s = DB.pengaturan()[j.set];
    const pakai = this.dipakaiPilihan(jenis);
    const ada = new Set(), hasil = [], tambahan = [];
    const masuk = (x, ke) => { x = String(x == null ? '' : x).trim(); if (x && !ada.has(x.toLowerCase())) { ada.add(x.toLowerCase()); ke.push(x); } };
    String(s === undefined ? j.bawaan : s).split(',').forEach(x => masuk(x, hasil));
    pakai.forEach(x => masuk(x, tambahan));
    return hasil.concat(tambahan.sort((a, b) => a.localeCompare(b, 'id', { numeric: true })));
  },
  /** <option> dropdown. Nilai lama yang tidak ada di daftar tetap ditampilkan agar tidak berubah diam-diam. */
  opsiPilihan(jenis, daftar, nilai, kosong) {
    const v = String(nilai == null ? '' : nilai).trim(), l = v && daftar.indexOf(v) < 0 ? daftar.concat(v) : daftar;
    return '<option value="">' + esc(kosong) + '</option>' + l.map(x => '<option value="' + esc(x) + '"' + (x === v ? ' selected' : '') + '>' + esc(x) + '</option>').join('') +
      '<option value="__baru">+ ' + PILIHAN_BARANG[jenis].nama + ' baru…</option>';
  },
  /** Perilaku dropdown: "+ … baru" menanyakan nama, lalu menambahkannya ke semua dropdown sejenis di form */
  pasangPilihan(jenis, sel, akar, daftar, ubah) {
    const j = PILIHAN_BARANG[jenis];
    let lama = sel.value;
    const sisip = (s, v) => { if (![...s.options].some(o => o.value === v)) s.insertBefore(new Option(v, v), s.querySelector('option[value="__baru"]')); };
    sel.addEventListener('change', async () => {
      if (sel.value !== '__baru') { lama = sel.value; if (ubah) ubah(sel.value); return; }
      const t = await UI.tanya(j.nama + ' baru', { label: 'Nama ' + j.nama.toLowerCase(), placeholder: j.contoh, ok: 'Tambah', wajib: true, hint: 'Setelah barang disimpan, ' + j.nama.toLowerCase() + ' ini ikut muncul di pilihan barang lain.' });
      const v = String(t || '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim().slice(0, j.maks);
      if (!v) { sel.value = lama; return; }
      const sama = daftar.find(x => x.toLowerCase() === v.toLowerCase()), nilai = sama || v;
      if (!sama) { daftar.push(v); $$('select[data-pil="' + jenis + '"]', akar).forEach(s => sisip(s, v)); }
      sisip(sel, nilai);
      sel.value = nilai; lama = nilai;
      if (ubah) ubah(nilai);
    });
  },
  f: { q: '', kat: '', filter: '' },
  daftar(el) {
    const f = this.f;
    el.innerHTML = '<div class="stack"><div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari nama, kode, merek" value="' + esc(f.q) + '"></div>' +
      '<select class="inp sm" data-kat aria-label="Filter kategori" style="width:auto"></select><div class="seg" data-fl><button data-v="">Semua</button><button data-v="tipis">Menipis</button><button data-v="habis">Habis</button></div>' +
      '<button class="btn sm" data-xl aria-label="Unduh Excel">' + ic('download') + '<span class="hide-mobile">Excel</span></button><button class="btn sm primary" data-baru>' + ic('plus') + 'Barang baru</button></div>' +
      '<div class="grid g4" data-ring></div><div data-tbl>' + UI.skel(8) + '</div></div>';
    const gambar = () => {
      if (!el.isConnected) return;
      const ks = DB.kategori();
      $('[data-kat]', el).innerHTML = '<option value="">Semua kategori</option>' + ks.map(k => '<option ' + (k.nama === f.kat ? 'selected' : '') + '>' + esc(k.nama) + '</option>').join('');
      $$('[data-v]', el).forEach(b => b.classList.toggle('on', b.dataset.v === f.filter));
      const list = DB.cari(f.q, f.kat).filter(b => { const s = num(DB.stok[b.id]); return !f.filter || (f.filter === 'habis' ? s <= 0 : s > 0 && b.stok_min > 0 && s <= b.stok_min); });
      const semua = DB.barang, nilai = semua.reduce((t, b) => t + Math.max(0, num(DB.stok[b.id])) * b.hpp, 0);
      $('[data-ring]', el).innerHTML = '<div class="kpi"><div class="lbl">Barang aktif</div><div class="val">' + F.angka(semua.length) + '</div></div><div class="kpi"><div class="lbl">Nilai stok (HPP)</div><div class="val">' + F.rp(nilai) + '</div></div>' +
        '<div class="kpi"><div class="lbl">Menipis</div><div class="val" style="color:var(--warning)">' + semua.filter(b => { const s = num(DB.stok[b.id]); return s > 0 && b.stok_min > 0 && s <= b.stok_min; }).length + '</div></div><div class="kpi"><div class="lbl">Habis</div><div class="val down">' + semua.filter(b => num(DB.stok[b.id]) <= 0).length + '</div></div>';
      Tabel.render($('[data-tbl]', el), {
        kunci: 'brg', baris: list, kosong: DB.barang.length ? 'Tidak ada barang yang cocok' : 'Belum ada barang. Tambahkan satu per satu atau impor dari Excel.', ikonKosong: 'box', klik: b => this.form(b),
        kolom: [
          { k: 'nama', label: 'Barang', f: b => '<div class="row" style="gap:10px"><div class="thumb" style="width:34px;height:34px;background:' + warnaDari(b.kategori) + '">' + gambarBarang(b) + '</div><div style="min-width:0"><div class="bold">' + esc(b.nama) + '</div><div class="tiny muted">' + esc(b.kode) + (b.merek ? ' · ' + esc(b.merek) : '') + (DB.satuan[b.id] ? ' · ' + DB.satuan[b.id].length + ' satuan lain' : '') + '</div></div></div>' },
          { k: 'kategori', label: 'Kategori', cls: 'hide-mobile' },
          { k: 'stok', label: 'Stok', r: 1, v: b => num(DB.stok[b.id]), f: b => { const s = num(DB.stok[b.id]); return '<b class="' + (s <= 0 || (b.stok_min && s <= b.stok_min) ? 'stok-low' : '') + '">' + F.angka(s) + '</b> <span class="muted small">' + esc(b.satuan) + '</span>'; } },
          { k: 'hpp', label: 'HPP', r: 1, cls: 'hide-mobile', f: b => F.rp(b.hpp) },
          { k: 'harga_ecer', label: 'Ecer', r: 1, f: b => F.rp(b.harga_ecer) },
          { k: 'harga_tukang', label: 'Tukang', r: 1, cls: 'hide-mobile', f: b => b.harga_tukang ? F.rp(b.harga_tukang) : '<span class="muted">-</span>' },
          { k: 'harga_proyek', label: 'Proyek', r: 1, cls: 'hide-mobile', f: b => b.harga_proyek ? F.rp(b.harga_proyek) : '<span class="muted">-</span>' },
          { k: 'rak', label: 'Rak', cls: 'hide-mobile' }
        ]
      });
    };
    Hal.barang._ref = gambar;
    $('[data-q]', el).oninput = debounce(e => { f.q = e.target.value; gambar(); }, 120);
    $('[data-kat]', el).onchange = e => { f.kat = e.target.value; gambar(); };
    $$('[data-v]', el).forEach(b => b.onclick = () => { f.filter = b.dataset.v; gambar(); });
    $('[data-baru]', el).onclick = () => this.form(null);
    $('[data-xl]', el).onclick = e => UI.sibuk(e.currentTarget, () => Ekspor.excel('Daftar barang ' + hariIni(), [{ nama: 'Barang', baris: DB.barang, kolom: [{ k: 'kode', label: 'kode' }, { k: 'barcode', label: 'barcode' }, { k: 'nama', label: 'nama', w: 34 }, { k: 'kategori', label: 'kategori' }, { k: 'merek', label: 'merek' }, { k: 'satuan', label: 'satuan' }, { k: 'stok', label: 'stok', x: b => num(DB.stok[b.id]) }, { k: 'stok_min', label: 'stok_min' }, { k: 'hpp', label: 'hpp' }, { k: 'harga_beli', label: 'harga_beli' }, { k: 'harga_ecer', label: 'harga_ecer' }, { k: 'harga_tukang', label: 'harga_tukang' }, { k: 'harga_proyek', label: 'harga_proyek' }, { k: 'rak', label: 'rak' }, { k: 'foto', label: 'foto', w: 40, x: b => /^https:\/\//.test(b.foto || '') ? b.foto : '' }] }]));
    if (DB.siap) gambar(); else DB.sinkron().then(gambar, e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
  },

  form(b) {
    const baru = !b; b = b || { satuan: '', kategori: Barang.f.kat || '' };
    const daftarSat = this.daftarPilihan('satuan'), daftarKat = this.daftarPilihan('kategori'), daftarRak = this.daftarPilihan('rak');
    const sat = (b.id ? (DB.satuan[b.id] || []) : []).map(s => Object.assign({}, s));
    const m = UI.modal({
      judul: baru ? 'Barang baru' : esc(b.nama), laci: true, ukuran: 'lg',
      aksiH: baru ? '' : '<button class="btn sm" data-kartu>' + ic('history') + 'Kartu stok</button>',
      isi: '<form data-f class="stack"><div class="foto-brg"><div class="foto-kotak" data-fk></div><div class="stack" style="gap:6px;min-width:0"><div class="bold small">Foto barang</div>' +
        '<div class="row wrap gap-s">' + UI.tombolFoto('data-fpilih') + '<button type="button" class="btn sm ghost" data-fhapus style="color:var(--danger)">' + ic('trash') + 'Hapus foto</button></div>' +
        '<div class="hint">Opsional. Foto diperkecil otomatis dan diunggah di belakang layar, jadi Anda tidak perlu menunggu. Tanpa foto, kasir menampilkan ikon kategori.</div></div></div><div class="fgrid">' +
        '<div class="field full"><label>Nama barang *</label><input class="inp" name="nama" maxlength="150" required value="' + esc(b.nama || '') + '" placeholder="mis. Semen Tiga Roda 50kg"></div>' +
        '<div class="field"><label>Kode</label><input class="inp" name="kode" maxlength="40" value="' + esc(b.kode || '') + '" placeholder="Otomatis bila kosong"></div>' +
        '<div class="field"><label>Barcode</label><div class="row gap-s"><input class="inp" name="barcode" maxlength="60" value="' + esc(b.barcode || '') + '" placeholder="Scan / ketik"></div></div>' +
        '<div class="field"><label>Kategori</label><select class="inp" name="kategori" data-pil="kategori">' + this.opsiPilihan('kategori', daftarKat, b.kategori, '— Tanpa kategori —') + '</select></div>' +
        '<div class="field"><label>Merek</label><input class="inp" name="merek" maxlength="60" value="' + esc(b.merek || '') + '"></div>' +
        '<div class="field"><label>Satuan dasar *</label><select class="inp" name="satuan" data-pil="satuan" required>' + this.opsiPilihan('satuan', daftarSat, b.satuan, '— Pilih satuan —') + '</select><div class="hint">Stok & HPP dihitung dalam satuan ini.</div></div>' +
        '<div class="field"><label>Lokasi rak</label><select class="inp" name="rak" data-pil="rak">' + this.opsiPilihan('rak', daftarRak, b.rak, '— Tanpa rak —') + '</select></div>' +
        (baru ? '<div class="field"><label>Stok awal</label><input class="inp num" name="stok" inputmode="decimal" placeholder="0"></div>' : '<div class="field"><label>Stok saat ini</label><input class="inp num" readonly value="' + F.angka(DB.stok[b.id]) + ' ' + esc(b.satuan) + '"><div class="hint">Ubah stok lewat Pembelian, Opname, atau Penyesuaian.</div></div>') +
        '<div class="field"><label>Stok minimum (pengingat)</label><input class="inp num" name="stok_min" inputmode="decimal" value="' + esc(b.stok_min || '') + '"></div></div>' +
        '<div class="card flat" style="background:var(--line-2)"><div class="card-title">' + ic('tag') + 'Harga per ' + '<span data-satlbl>' + esc(b.satuan || 'satuan') + '</span></div><div class="fgrid">' +
        '<div class="field"><label>Harga beli terakhir</label><input class="inp num" name="harga_beli" inputmode="numeric" value="' + esc(b.harga_beli || '') + '"></div>' +
        '<div class="field"><label>HPP rata-rata</label><input class="inp num" name="hpp" inputmode="numeric" value="' + esc(b.hpp || '') + '"' + (baru ? ' placeholder="= harga beli"' : '') + '><div class="hint">Otomatis diperbarui tiap pembelian.</div></div>' +
        '<div class="field"><label>Harga ecer *</label><input class="inp num" name="harga_ecer" inputmode="numeric" required value="' + esc(b.harga_ecer || '') + '"></div>' +
        '<div class="field"><label>Harga tukang</label><input class="inp num" name="harga_tukang" inputmode="numeric" value="' + esc(b.harga_tukang || '') + '" placeholder="= ecer"></div>' +
        '<div class="field"><label>Harga proyek</label><input class="inp num" name="harga_proyek" inputmode="numeric" value="' + esc(b.harga_proyek || '') + '" placeholder="= tukang"></div>' +
        '<div class="field"><label>Margin ecer</label><input class="inp num" readonly data-margin></div></div></div>' +
        '<div class="card flat" style="border:1px dashed var(--line)"><div class="card-title">' + ic('layers') + 'Satuan lain (opsional)<span class="more"><button type="button" class="btn sm" data-tsat>' + ic('plus') + 'Tambah</button></span></div><div class="small muted" style="margin-top:-6px;margin-bottom:8px">Contoh: 1 dus = 20 pcs, 1 truk = 7 m3. Harga kosong = harga dasar × isi.</div><div data-sat></div></div>' +
        '</form>',
      kaki: (baru ? '' : '<button class="btn ghost" data-hapus style="color:var(--danger)">' + ic('trash') + 'Hapus</button>') + '<span class="grow"></span><button class="btn primary" data-s>' + ic('check') + 'Simpan</button>'
    });
    const f = $('[data-f]', m.el);
    const margin = () => { const h = num(f.hpp.value || f.harga_beli.value), e = num(f.harga_ecer.value); $('[data-margin]', m.el).value = h && e ? Math.round((e - h) / e * 100) + '% (' + F.rp(e - h) + ')' : '-'; };
    ['hpp', 'harga_beli', 'harga_ecer'].forEach(n => f[n].addEventListener('input', margin)); margin();
    this.pasangPilihan('satuan', f.satuan, m.el, daftarSat, v => { $('[data-satlbl]', m.el).textContent = v || 'satuan'; });
    this.pasangPilihan('kategori', f.kategori, m.el, daftarKat);
    this.pasangPilihan('rak', f.rak, m.el, daftarRak);
    const gambarSat = () => {
      $('[data-sat]', m.el).innerHTML = sat.length ? sat.map((s, i) => '<div class="row wrap gap-s" style="margin-bottom:8px"><select class="inp sm" aria-label="Satuan" style="width:120px" data-pil="satuan" data-si="' + i + '" data-k="satuan">' + this.opsiPilihan('satuan', daftarSat, s.satuan, '— satuan —') + '</select>' +
        '<span class="small muted">isi</span><input class="inp sm num" style="width:80px" data-si="' + i + '" data-k="isi" inputmode="decimal" value="' + esc(s.isi || '') + '">' +
        '<input class="inp sm num" style="width:110px" data-si="' + i + '" data-k="harga_ecer" inputmode="numeric" placeholder="ecer" value="' + esc(s.harga_ecer || '') + '">' +
        '<input class="inp sm num" style="width:110px" data-si="' + i + '" data-k="harga_tukang" inputmode="numeric" placeholder="tukang" value="' + esc(s.harga_tukang || '') + '">' +
        '<input class="inp sm num" style="width:110px" data-si="' + i + '" data-k="harga_proyek" inputmode="numeric" placeholder="proyek" value="' + esc(s.harga_proyek || '') + '">' +
        '<button type="button" class="btn sm ghost" data-hs="' + i + '">' + ic('x') + '</button></div>').join('') : '<div class="small muted">Belum ada.</div>';
      $$('input[data-si]', m.el).forEach(i => i.oninput = () => sat[+i.dataset.si][i.dataset.k] = i.value);
      $$('select[data-si]', m.el).forEach(s => this.pasangPilihan('satuan', s, m.el, daftarSat, v => { sat[+s.dataset.si].satuan = v; }));
      $$('[data-hs]', m.el).forEach(x => x.onclick = () => { sat.splice(+x.dataset.hs, 1); gambarSat(); });
    };
    $('[data-tsat]', m.el).onclick = () => { sat.push({ satuan: '', isi: '' }); gambarSat(); };
    gambarSat();
    const foto = this._foto(m, b, f);
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      if (!f.reportValidity()) return;
      const d = Object.fromEntries(new FormData(f));
      ['stok', 'stok_min', 'harga_beli', 'hpp', 'harga_ecer', 'harga_tukang', 'harga_proyek'].forEach(k => { if (d[k] !== undefined) d[k] = num(String(d[k]).replace(/\./g, '').replace(',', '.')); });
      if (baru && !d.hpp) d.hpp = d.harga_beli;
      const satuan = sat.filter(s => String(s.satuan).trim() && num(s.isi) > 0).map(s => ({ satuan: String(s.satuan).trim(), isi: num(s.isi), harga_ecer: num(s.harga_ecer), harga_tukang: num(s.harga_tukang), harga_proyek: num(s.harga_proyek) }));
      const r = await API.call('barang.simpan', { barang: Object.assign({ id: b.id }, d), satuan });
      if (baru) DB.setStok({ [r.id]: r.stok });
      // Foto diunggah di belakang layar: form langsung tertutup, foto baru langsung tampil dari perangkat ini
      const adaFoto = !!(foto.baru || (foto.hapus && b.foto)), nama = d.nama || b.nama || 'barang';
      const unggah = this._simpanFoto(r.id, foto, !!b.foto);
      await DB.sinkron().catch(() => { });
      m.tutup();
      UI.toast(foto.baru ? 'Barang disimpan · foto sedang diunggah' : 'Barang disimpan', 'ok');
      if (adaFoto) unggah.then(g => {
        if (g) { UI.toast('Foto ' + nama + ' gagal diunggah: ' + g + '. Buka barangnya lalu pilih foto lagi.', 'warn', 8000); DB._bangun(); Bus.emit('db'); }
        else DB.sinkron().catch(() => { });
      });
    });
    const h = $('[data-hapus]', m.el);
    if (h) h.onclick = async () => {
      if (!(await UI.konfirmasi('Hapus <b>' + esc(b.nama) + '</b>? Riwayat transaksi tetap tersimpan.', { bahaya: true, ok: 'Hapus' }))) return;
      try { await API.call('barang.hapus', { id: b.id }); await DB.sinkron().catch(() => { }); m.tutup(); UI.toast('Barang dihapus', 'ok'); } catch (er) { UI.toast(er.message, 'bad'); }
    };
    const kt = $('[data-kartu]', m.el); if (kt) kt.onclick = () => this.kartu(b);
  },

  /** Kotak foto di form barang. fotoBaru = {data,mime} hasil kompres; hapus = buang foto lama saat disimpan. */
  _foto(m, b, f) {
    const st = { baru: null, hapus: false };
    const gambar = () => {
      const src = st.baru ? st.baru.data : st.hapus ? '' : (b.foto || '');
      const k = $('[data-fk]', m.el);
      k.style.background = warnaDari(f.kategori.value || b.kategori);
      k.innerHTML = gambarBarang({ kategori: f.kategori.value || b.kategori, foto: src });
      $('[data-fhapus]', m.el).style.display = src ? '' : 'none';
    };
    $$('[data-fpilih]', m.el).forEach(btn => btn.onclick = async () => {
      const file = await UI.pilihBerkas('image/*', btn.dataset.fpilih === 'kamera'); if (!file) return;
      btn.disabled = true;
      try { st.baru = await UI.kompresGambar(file, 640, .8); st.hapus = false; gambar(); }
      catch (er) { UI.toast(er.message, 'bad'); }
      finally { btn.disabled = false; }
    });
    $('[data-fhapus]', m.el).onclick = () => { st.baru = null; st.hapus = !!b.foto; gambar(); };
    f.kategori.addEventListener('change', gambar);
    gambar();
    return st;
  },
  /** Unggah/hapus foto setelah barang tersimpan. Gagal → barang tetap tersimpan, Owner diberi tahu. */
  async _simpanFoto(id, st, adaLama) {
    if (st.baru) {
      DB.fotoLokal.set(id, st.baru.data);
      try { await API.call('barang.foto', { id, file: st.baru }); return ''; }
      catch (e) { DB.fotoLokal.delete(id); return e.message; }
    }
    if (st.hapus && adaLama) {
      DB.fotoLokal.delete(id);
      try { await API.call('barang.foto', { id, hapus: true }); return ''; } catch (e) { return e.message; }
    }
    return '';
  },

  kartu(b) {
    const m = UI.modal({ judul: 'Kartu stok · ' + esc(b.nama), ukuran: 'lg', isi: UI.skel(6) });
    API.call('stok.kartu', { id_barang: b.id, maks: 300 }).then(rows => {
      m.body.innerHTML = '<div class="row between" style="margin-bottom:10px"><div>Stok sekarang <b>' + F.angka(DB.stok[b.id]) + ' ' + esc(b.satuan) + '</b></div><span class="small muted">' + rows.length + ' mutasi terakhir</span></div><div data-t></div>';
      Tabel.render($('[data-t]', m.body), {
        kunci: 'kartu', baris: rows, kosong: 'Belum ada mutasi', kolom: [{ k: 'waktu', label: 'Waktu', f: r => F.tglJam(r.waktu) }, { k: 'jenis', label: 'Jenis', f: r => '<span class="badge">' + esc(String(r.jenis).replace(/_/g, ' ').toLowerCase()) + '</span>' },
          { k: 'masuk', label: 'Masuk', r: 1, f: r => r.masuk ? '<span class="up">+' + F.angka(r.masuk) + '</span>' : '' }, { k: 'keluar', label: 'Keluar', r: 1, f: r => r.keluar ? '<span class="down">−' + F.angka(r.keluar) + '</span>' : '' },
          { k: 'stok_akhir', label: 'Saldo', r: 1, f: r => '<b>' + F.angka(r.stok_akhir) + '</b>' }, { k: 'ref', label: 'Ref' }, { k: 'user', label: 'Oleh', cls: 'hide-mobile' }]
      });
    }).catch(e => m.body.innerHTML = UI.kosong(e.message, 'alert'));
  },

  opname(el) {
    const isi = LS.get('opname_' + App.tokoId(), {});
    let kat = '', q = '';
    el.innerHTML = '<div class="stack"><div class="banner info">' + ic('clipboard') + '<div>Hitung stok fisik di gudang, ketik jumlahnya, lalu simpan. Hanya barang yang diisi yang diproses. Isian tersimpan otomatis di perangkat bila belum selesai.</div></div>' +
      '<div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari barang"></div><select class="inp sm" data-kat aria-label="Filter kategori" style="width:auto"><option value="">Semua kategori</option>' + DB.kategori().map(k => '<option>' + esc(k.nama) + '</option>').join('') + '</select>' +
      '<span class="small muted" data-n></span><button class="btn sm ghost" data-reset>Kosongkan</button><button class="btn sm primary" data-s>' + ic('check') + 'Simpan opname</button></div><div data-tbl></div></div>';
    const gambar = () => {
      const list = DB.cari(q, kat);
      const diisi = Object.keys(isi).filter(k => isi[k] !== '' && DB.peta[k]);
      $('[data-n]', el).textContent = diisi.length + ' barang diisi';
      Tabel.render($('[data-tbl]', el), {
        kunci: 'opn', baris: list, per: 60, kosong: 'Tidak ada barang',
        kolom: [{ k: 'nama', label: 'Barang', f: b => '<b>' + esc(b.nama) + '</b><div class="tiny muted">' + esc(b.kode) + ' · rak ' + esc(b.rak || '-') + '</div>' },
          { k: 'stok', label: 'Stok sistem', r: 1, v: b => num(DB.stok[b.id]), f: b => F.angka(DB.stok[b.id]) + ' ' + esc(b.satuan) },
          { k: 'fisik', label: 'Stok fisik', r: 1, f: b => '<input class="inp sm num" style="width:110px" inputmode="decimal" data-id="' + esc(b.id) + '" value="' + esc(isi[b.id] ?? '') + '">' },
          { k: 'sel', label: 'Selisih', r: 1, f: b => '<span data-sel="' + esc(b.id) + '"></span>' }],
        setelah: box => {
          const sel = id => { const s = $('[data-sel="' + id + '"]', box); if (!s) return; const v = isi[id]; if (v === undefined || v === '') { s.innerHTML = ''; return; } const d = bulat(num(v) - num(DB.stok[id]), 3); s.innerHTML = d ? '<b class="' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '+' : '') + F.angka(d) + '</b>' : '<span class="muted">cocok</span>'; };
          $$('[data-id]', box).forEach(i => { sel(i.dataset.id); i.oninput = () => { isi[i.dataset.id] = i.value; LS.set('opname_' + App.tokoId(), isi); sel(i.dataset.id); $('[data-n]', el).textContent = Object.keys(isi).filter(k => isi[k] !== '').length + ' barang diisi'; }; i.onkeydown = e => { if (e.key === 'Enter') { const all = $$('[data-id]', box), j = all.indexOf(i); if (all[j + 1]) all[j + 1].focus(); } }; });
        }
      });
    };
    $('[data-q]', el).oninput = debounce(e => { q = e.target.value; gambar(); }, 120);
    $('[data-kat]', el).onchange = e => { kat = e.target.value; gambar(); };
    $('[data-reset]', el).onclick = async () => { if (await UI.konfirmasi('Kosongkan semua isian opname?')) { Object.keys(isi).forEach(k => delete isi[k]); LS.del('opname_' + App.tokoId()); gambar(); } };
    $('[data-s]', el).onclick = e => {
      const items = Object.keys(isi).filter(k => isi[k] !== '' && DB.peta[k]).map(k => ({ id_barang: k, fisik: num(isi[k]) }));
      if (!items.length) return UI.toast('Belum ada stok fisik yang diisi', 'warn');
      const beda = items.filter(i => bulat(i.fisik - num(DB.stok[i.id_barang]), 3) !== 0);
      UI.konfirmasi('Simpan opname untuk <b>' + items.length + ' barang</b>? <b>' + beda.length + '</b> barang berbeda dengan stok sistem dan akan dikoreksi.').then(ok => {
        if (!ok) return;
        UI.sibuk(e.target.closest('button'), async () => {
          const catatan = 'Opname ' + F.tgl(hariIni());
          const r = await API.call('stok.opname', { items, catatan });
          DB.setStok(r.stok || {});
          LS.del('opname_' + App.tokoId()); Object.keys(isi).forEach(k => delete isi[k]);
          API.lupakan('dash.', 'lap.');
          const rk = r.ringkas || {};
          UI.toast('Opname tersimpan' + (rk.selisih_nilai !== undefined ? ' · selisih ' + F.rp(rk.selisih_nilai) : ''), 'ok', 4000);
          gambar();
        });
      });
    };
    Hal.barang._ref = gambar;
    gambar();
  },

  sesuai(el) {
    el.innerHTML = '<div class="grid g2 g-1m" style="align-items:start"><div class="card"><div class="card-title">' + ic('sliders') + 'Catat penyesuaian stok</div><form class="stack" data-f>' +
      '<div class="field"><label>Barang</label><div class="search">' + ic('search') + '<input class="inp" data-cari placeholder="Ketik nama / kode barang" autocomplete="off"></div><div class="list" data-hasil style="max-height:220px;overflow:auto"></div><input type="hidden" name="id_barang"><div class="small mt-s" data-pilih></div></div>' +
      '<div class="field"><label>Jenis</label><select class="inp" name="jenis">' + JENIS_SESUAI.map(([k, l, a]) => '<option value="' + k + '">' + (a < 0 ? '➖ ' : '➕ ') + l + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Jumlah (satuan dasar)</label><input class="inp num" name="qty" inputmode="decimal" required></div>' +
      '<div class="field"><label>Catatan</label><input class="inp" name="catatan" maxlength="300" placeholder="mis. 2 sak semen basah kena hujan"></div>' +
      '<button class="btn primary" data-s>' + ic('check') + 'Simpan penyesuaian</button></form></div>' +
      '<div class="card"><div class="card-title">' + ic('info') + 'Kapan dipakai?</div><div class="small" style="line-height:1.7"><b>Rusak/pecah, hilang, pemakaian sendiri, retur ke supplier</b> mengurangi stok dan dicatat sebagai kerugian sebesar HPP.<br><b>Retur dari pelanggan, temuan, koreksi masuk</b> menambah stok.<br><br>Untuk menghitung ulang seluruh gudang, gunakan tab <b>Stok opname</b>. Semua perubahan tercatat di kartu stok.</div></div></div>';
    const f = $('[data-f]', el);
    $('[data-cari]', el).oninput = debounce(e => {
      const list = e.target.value.trim() ? DB.cari(e.target.value).slice(0, 12) : [];
      $('[data-hasil]', el).innerHTML = list.map(b => '<div class="li click" data-id="' + esc(b.id) + '"><div class="grow"><div class="ttl">' + esc(b.nama) + '</div><div class="meta">' + esc(b.kode) + ' · stok ' + F.angka(DB.stok[b.id]) + ' ' + esc(b.satuan) + '</div></div></div>').join('');
      $$('[data-id]', el).forEach(li => li.onclick = () => { const b = DB.peta[li.dataset.id]; f.id_barang.value = b.id; $('[data-pilih]', el).innerHTML = 'Dipilih: <b>' + esc(b.nama) + '</b> (stok ' + F.angka(DB.stok[b.id]) + ' ' + esc(b.satuan) + ')'; $('[data-hasil]', el).innerHTML = ''; e.target.value = ''; });
    }, 100);
    f.onsubmit = ev => {
      ev.preventDefault();
      if (!f.id_barang.value) return UI.toast('Pilih barang dulu', 'warn');
      UI.sibuk($('[data-s]', el), async () => {
        const r = await API.call('stok.sesuaikan', { id_barang: f.id_barang.value, jenis: f.jenis.value, qty: num(f.qty.value), catatan: f.catatan.value });
        DB.setStok({ [f.id_barang.value]: r.stok });
        API.lupakan('dash.', 'lap.');
        UI.toast('Tersimpan · stok sekarang ' + F.angka(r.stok), 'ok');
        f.reset(); f.id_barang.value = ''; $('[data-pilih]', el).innerHTML = '';
      });
    };
  },

  impor(el) {
    let jenis = 'barang', data = null, sheet = '', peta = {};
    el.innerHTML = '<div class="stack"><div class="card"><div class="card-title">' + ic('upload') + 'Impor data dari Excel</div>' +
      '<div class="row wrap gap-s"><div class="seg" data-j><button data-v="barang" class="on">Barang</button><button data-v="pelanggan">Pelanggan</button><button data-v="supplier">Supplier</button></div>' +
      '<button class="btn sm" data-tpl>' + ic('download') + 'Unduh template</button><button class="btn sm primary" data-file>' + ic('upload') + 'Pilih file Excel</button><span class="small muted" data-nama></span></div>' +
      '<p class="small muted" style="margin-bottom:0">Data yang sudah ada dicocokkan berdasarkan <b>kode</b> (barang) atau <b>nama</b> (pelanggan/supplier): baris lama diperbarui, baris baru ditambahkan. Stok barang lama tidak ditimpa. Aman dijalankan berulang.</p><p class="small muted" style="margin-bottom:0">Kolom <b>foto</b> (opsional, barang): tempel tautan berbagi Google Drive (akses "Siapa saja yang memiliki link") atau alamat gambar yang diawali <code>https://</code>. Kosongkan bila belum ada; foto bisa ditambahkan nanti dari form barang.</p></div><div data-langkah></div></div>';
    $$('[data-v]', el).forEach(b => b.onclick = () => { jenis = b.dataset.v; $$('[data-v]', el).forEach(x => x.classList.toggle('on', x === b)); if (data) petakan(); });
    $('[data-tpl]', el).onclick = e => UI.sibuk(e.currentTarget, () => Ekspor.templateImpor(jenis, KOLOM_IMPOR[jenis]));
    $('[data-file]', el).onclick = async () => {
      const file = await UI.pilihBerkas('.xlsx,.xls,.csv'); if (!file) return;
      $('[data-nama]', el).textContent = file.name;
      try { data = await Ekspor.bacaExcel(file); sheet = data.sheets[0]; petakan(); } catch (e) { UI.toast(e.message, 'bad'); }
    };
    const petakan = () => {
      const rows = data.data[sheet] || [], headers = rows.length ? Object.keys(rows[0]) : [];
      peta = {};
      KOLOM_IMPOR[jenis].forEach(k => { const c = [k].concat(SINONIM[k] || []); const h = headers.find(x => c.includes(String(x).toLowerCase().trim())); if (h) peta[k] = h; });
      const box = $('[data-langkah]', el);
      box.innerHTML = '<div class="card"><div class="card-title">Cocokkan kolom<span class="more">' + (data.sheets.length > 1 ? '<select class="inp sm" data-sh aria-label="Pilih lembar">' + data.sheets.map(s => '<option ' + (s === sheet ? 'selected' : '') + '>' + esc(s) + '</option>').join('') + '</select>' : '') + '</span></div>' +
        '<div class="grid g4">' + KOLOM_IMPOR[jenis].map(k => '<div class="field"><label>' + k + (k === 'nama' ? ' *' : '') + '</label><select class="inp sm" data-pk="' + k + '"><option value="">— lewati —</option>' + headers.map(h => '<option ' + (peta[k] === h ? 'selected' : '') + '>' + esc(h) + '</option>').join('') + '</select></div>').join('') + '</div>' +
        '<div class="small muted mt">' + rows.length + ' baris ditemukan di sheet "' + esc(sheet) + '"</div><div class="row gap-s mt"><button class="btn" data-cek>' + ic('eye') + 'Periksa dulu (tanpa menyimpan)</button><button class="btn primary" data-go>' + ic('upload') + 'Impor sekarang</button></div><div data-hasil class="mt"></div></div>';
      const sh = $('[data-sh]', box); if (sh) sh.onchange = () => { sheet = sh.value; petakan(); };
      $$('[data-pk]', box).forEach(s => s.onchange = () => { if (s.value) peta[s.dataset.pk] = s.value; else delete peta[s.dataset.pk]; });
      const baris = () => rows.map(r => { const o = {}; Object.keys(peta).forEach(k => { let v = r[peta[k]]; if (v instanceof Date) v = tglLokal(v); o[k] = typeof v === 'string' ? v.trim() : v; }); return o; }).filter(o => Object.values(o).some(v => v !== '' && v !== undefined));
      const tampil = (r, uji) => { $('[data-hasil]', box).innerHTML = '<div class="banner ' + (r.error && r.error.length ? '' : 'info') + '">' + ic(uji ? 'eye' : 'check') + '<div><b>' + (uji ? 'Hasil pemeriksaan' : 'Impor selesai') + ':</b> ' + r.ditambah + ' baru, ' + r.diperbarui + ' diperbarui, ' + r.dilewati + ' dilewati.' + (r.error && r.error.length ? '<br><span class="small">' + r.error.map(esc).join('<br>') + '</span>' : '') + '</div></div>'; };
      $('[data-cek]', box).onclick = e => UI.sibuk(e.currentTarget, async () => { if (!peta.nama) throw new Error('Kolom "nama" wajib dicocokkan'); tampil(await API.call('barang.impor', { jenis, rows: baris(), dryRun: true }), true); });
      $('[data-go]', box).onclick = e => UI.sibuk(e.currentTarget, async () => {
        if (!peta.nama) throw new Error('Kolom "nama" wajib dicocokkan');
        const b = baris(); if (b.length > 3000) throw new Error('Maksimal 3.000 baris per impor. Pecah file Anda.');
        const r = await API.call('barang.impor', { jenis, rows: b, dryRun: false });
        tampil(r, false); await DB.sinkron(true).catch(() => { }); API.lupakan('dash.', 'lap.');
      });
    };
  }
};
window.Barang = Barang;
