/* MaterialKu — Pelanggan & supplier (data lokal, cari instan) */
'use strict';
Hal.kontak = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'pelanggan';
    Tab.bar($('[data-tabs]', el), [['pelanggan', 'Pelanggan'], ['supplier', 'Supplier']], tab, t => Kontak.daftar($('[data-isi]', el), t));
    Kontak.daftar($('[data-isi]', el), tab);
    this._off = Bus.on('db', () => Kontak._ref && Kontak._ref());
  },
  keluar() { this._off && this._off(); Kontak._ref = null; }
};

const Kontak = {
  f: { q: '', tipe: '' },
  daftar(el, jenis) {
    const P = jenis === 'pelanggan', f = this.f;
    el.innerHTML = '<div class="stack"><div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari nama, HP, alamat" value="' + esc(f.q) + '"></div>' +
      (P ? '<div class="seg" data-t><button data-v="">Semua</button><button data-v="UMUM">Umum</button><button data-v="TUKANG">Tukang</button><button data-v="PROYEK">Proyek</button></div>' : '') +
      '<span class="grow"></span><a class="btn sm" href="#/barang?tab=impor" aria-label="Impor Excel">' + ic('upload') + '<span class="hide-mobile">Impor Excel</span></a><button class="btn sm primary" data-baru>' + ic('plus') + (P ? 'Pelanggan baru' : 'Supplier baru') + '</button></div><div data-tbl></div></div>';
    const gambar = () => {
      if (!el.isConnected) return;
      $$('[data-v]', el).forEach(b => b.classList.toggle('on', b.dataset.v === f.tipe));
      const q = f.q.toLowerCase().trim(), src = P ? DB.pelanggan : DB.supplier;
      const list = src.filter(r => (!q || r._q.includes(q)) && (!P || !f.tipe || (r.tipe || 'UMUM') === f.tipe));
      Tabel.render($('[data-tbl]', el), {
        kunci: 'kon' + jenis, baris: list, klik: r => this.form(jenis, r), kosong: src.length ? 'Tidak ada yang cocok' : (P ? 'Belum ada pelanggan. Pelanggan diperlukan untuk mencatat hutang (bon).' : 'Belum ada supplier.'), ikonKosong: 'users',
        kolom: [
          { k: 'nama', label: 'Nama', f: r => '<div class="row" style="gap:10px"><div class="thumb" style="width:34px;height:34px;background:' + warnaDari(r.nama) + '">' + esc(F.inisial(r.nama)) + '</div><div><b>' + esc(r.nama) + '</b>' + (P ? ' ' + UI.badgeTipe(r.tipe) + '' : r.kontak ? '<div class="tiny muted">' + esc(r.kontak) + '</div>' : '') + '</div></div>' },
          { k: 'no_hp', label: 'No. HP', f: r => r.no_hp ? '<a href="https://wa.me/' + hp62(r.no_hp) + '" target="_blank" rel="noopener" class="row gap-s" style="color:inherit">' + ic('wa', 'sm') + esc(F.hp(r.no_hp)) + '</a>' : '<span class="muted">-</span>' },
          { k: 'alamat', label: 'Alamat', cls: 'hide-mobile', f: r => '<span class="ellipsis" style="display:inline-block;max-width:260px">' + esc(r.alamat || '-') + '</span>' },
          P ? { k: 'limit_hutang', label: 'Limit', r: 1, cls: 'hide-mobile', f: r => r.limit_hutang ? F.rp(r.limit_hutang) : '<span class="muted">-</span>' } : null,
          { k: 'saldo', label: P ? 'Piutang' : 'Hutang', r: 1, f: r => r.saldo > 0 ? '<b class="danger-text">' + F.rp(r.saldo) + '</b>' : '<span class="muted">0</span>' }
        ].filter(Boolean)
      });
    };
    this._ref = gambar;
    $('[data-q]', el).oninput = debounce(e => { f.q = e.target.value; gambar(); }, 100);
    $$('[data-v]', el).forEach(b => b.onclick = () => { f.tipe = b.dataset.v; gambar(); });
    $('[data-baru]', el).onclick = () => this.form(jenis, null);
    if (DB.siap) gambar(); else { $('[data-tbl]', el).innerHTML = UI.skel(6); DB.sinkron().then(gambar, e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); }); }
  },

  /** Form pelanggan/supplier. cb(row) dipanggil setelah tersimpan (dipakai juga dari Kasir & Pembelian) */
  form(jenis, r, cb) {
    const P = jenis === 'pelanggan', baru = !r; r = r || { tipe: 'UMUM' };
    const m = UI.modal({
      judul: baru ? (P ? 'Pelanggan baru' : 'Supplier baru') : esc(r.nama), laci: true,
      aksiH: !baru && r.saldo > 0 ? '<button class="btn sm" data-h>' + ic('wallet') + (P ? 'Piutang' : 'Hutang') + '</button>' : '',
      isi: '<form class="stack" data-f><div class="field"><label>Nama *</label><input class="inp" name="nama" maxlength="150" required value="' + esc(r.nama || '') + '"></div>' +
        (P ? '' : '<div class="field"><label>Nama sales / kontak</label><input class="inp" name="kontak" maxlength="60" value="' + esc(r.kontak || '') + '"></div>') +
        '<div class="field"><label>No. HP / WhatsApp</label><input class="inp" name="no_hp" inputmode="tel" value="' + esc(F.hp(r.no_hp || '')) + '" placeholder="08…"></div>' +
        '<div class="field"><label>Alamat</label><textarea class="inp" name="alamat" maxlength="300" rows="2">' + esc(r.alamat || '') + '</textarea></div>' +
        (P ? '<div class="field"><label>Tingkat harga</label><div class="seg" data-tipe>' + [['UMUM', 'Ecer'], ['TUKANG', 'Tukang'], ['PROYEK', 'Proyek']].map(([k, l]) => '<button type="button" data-v="' + k + '" class="' + ((r.tipe || 'UMUM') === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div class="hint">Kasir otomatis memakai harga ini saat pelanggan dipilih.</div></div>' +
          '<div class="field"><label>Limit hutang (Rp)</label><input class="inp num" name="limit_hutang" inputmode="numeric" value="' + esc(r.limit_hutang || '') + '" placeholder="0 = tanpa limit"></div>' : '') +
        '<div class="field"><label>Catatan</label><input class="inp" name="catatan" maxlength="300" value="' + esc(r.catatan || '') + '"></div></form>',
      kaki: (baru ? '' : '<button class="btn ghost danger-text" data-hapus>' + ic('trash') + 'Hapus</button>') + '<span class="grow"></span><button class="btn primary" data-s>' + ic('check') + 'Simpan</button>'
    });
    let tipe = r.tipe || 'UMUM';
    $$('[data-v]', m.el).forEach(b => b.onclick = () => { tipe = b.dataset.v; $$('[data-v]', m.el).forEach(x => x.classList.toggle('on', x === b)); });
    const f = $('[data-f]', m.el);
    f.onsubmit = e => { e.preventDefault(); $('[data-s]', m.el).click(); };
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      if (!f.reportValidity()) return;
      const d = Object.fromEntries(new FormData(f)); d.id = r.id;
      if (P) { d.tipe = tipe; d.limit_hutang = num(String(d.limit_hutang || '').replace(/\D/g, '')); }
      const row = await API.call(P ? 'pelanggan.simpan' : 'supplier.simpan', P ? { pelanggan: d } : { supplier: d });
      Kontak.pasangLokal(jenis, row);
      API.lupakan('hutang.');
      m.tutup(); UI.toast((P ? 'Pelanggan' : 'Supplier') + ' disimpan', 'ok');
      DB.segarkan();
      cb && cb(row);
    });
    const h = $('[data-hapus]', m.el);
    if (h) h.onclick = async () => {
      if (!(await UI.konfirmasi('Hapus <b>' + esc(r.nama) + '</b>? Riwayat transaksinya tetap tersimpan.', { bahaya: true, ok: 'Hapus' }))) return;
      try { await API.call(P ? 'pelanggan.hapus' : 'supplier.hapus', { id: r.id }); m.tutup(); UI.toast('Dihapus', 'ok'); await DB.sinkron().catch(() => { }); } catch (er) { UI.toast(er.message, 'bad', 5000); }
    };
    const hb = $('[data-h]', m.el); if (hb) hb.onclick = () => { m.tutup(); App.pergi('hutang', { tab: P ? 'piutang' : 'hutang', id: r.id }); };
  },
  /** Masukkan hasil simpan ke data lokal seketika (sebelum sinkron) */
  pasangLokal(jenis, row) {
    const P = jenis === 'pelanggan', list = P ? DB.pelanggan : DB.supplier, peta = P ? DB.petaP : DB.petaS;
    row.saldo = num(row.saldo); if (P) row.limit_hutang = num(row.limit_hutang);
    row._q = (row.nama + ' ' + (row.no_hp || '') + ' ' + (P ? row.alamat || '' : row.kontak || '')).toLowerCase();
    const i = list.findIndex(x => x.id === row.id);
    if (i > -1) list[i] = Object.assign(list[i], row); else list.push(row);
    list.sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
    peta[row.id] = i > -1 ? list.find(x => x.id === row.id) : row;
    Bus.emit('db');
  }
};
window.Kontak = Kontak;
