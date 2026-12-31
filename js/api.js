/* MaterialKu — klien API (batch + dedupe + SWR), data master lokal berversi, dan antrean nota (outbox) */
'use strict';

const Bus = {
  h: {},
  on(e, f) { (this.h[e] = this.h[e] || []).push(f); return () => { this.h[e] = (this.h[e] || []).filter(x => x !== f); }; },
  emit(e, d) { (this.h[e] || []).slice().forEach(f => { try { f(d); } catch (er) { console.error(er); } }); }
};

class ApiError extends Error { constructor(m, code) { super(m); this.code = code || ''; } }

/** Alamat server: Supabase (API_URL) bila diisi, selain itu Apps Script lama (GAS_URL). Kosong = mode demo. */
window.alamatServer = () => String(window.API_URL || window.GAS_URL || '').trim();
(function () {                                                    // sambungan ke server dibuka lebih awal
  try { const o = new URL(alamatServer()).origin, l = document.createElement('link'); l.rel = 'preconnect'; l.href = o; document.head.appendChild(l); } catch (e) { }
})();

const API = {
  _inflight: {}, _antri: [], _timer: null, _mem: new Map(),
  // Aksi baca boleh digabung (batch) & dibagi (dedupe). Aksi tulis selalu dikirim sendiri, langsung.
  BACA: /^(boot|ping|auth\.me|dash\.|lap\.|katalog\.get|kontak\.get|stok\.(peta|kartu)|toko\.pengaturan|struk\.(get|riwayat)|langganan\.(saya|kwitansi)|hutang\.(ringkasan|rincian)|kasir\.(ringkasan|riwayat)|sa\.(dashboard|setting\.get|migrasi\.pindai|tagihan\.pending))|\.(list|detail)$/,
  demo: () => !alamatServer() || LS.get('demo') === true,
  async kirim(body) {
    if (API.demo()) return Demo.kirim(body);
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    try {
      const r = await fetch(alamatServer(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' });
      if (!r.ok) throw new ApiError('Server sedang sibuk (' + r.status + '). Coba lagi sebentar.', 'NET');
      return await r.json();
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError(navigator.onLine ? 'Tidak bisa menghubungi server. Coba lagi.' : 'Tidak ada koneksi internet.', 'NET');
    } finally { clearTimeout(t); }
  },
  hasil(res) {
    if (res && res.success) return res.data;
    const e = new ApiError((res && res.message) || 'Terjadi kesalahan.', res && res.code);
    API.tanganiError(e);
    throw e;
  },
  tanganiError(e) {
    if (e.code === 'AUTH') App.keluar(e.message);
    else if (e.code === 'HABIS') App.tandaiHabis(e.message);
  },
  call(action, data = {}, opts = {}) {
    if (!API.BACA.test(action) || opts.solo) return API.kirim({ action, token: App.token(), data }).then(API.hasil);
    const k = action + '|' + JSON.stringify(data);
    if (API._inflight[k]) return API._inflight[k];
    const p = new Promise((res, rej) => {
      API._antri.push({ action, data, res, rej });
      if (!API._timer) API._timer = setTimeout(API._flush, 0);
    });
    API._inflight[k] = p;
    p.then(() => delete API._inflight[k], () => delete API._inflight[k]);
    return p;
  },
  _flush() {
    const q = API._antri.splice(0); API._timer = null;
    while (q.length) {
      const grup = q.splice(0, 15);
      if (grup.length === 1) {
        const c = grup[0];
        API.kirim({ action: c.action, token: App.token(), data: c.data }).then(r => { try { c.res(API.hasil(r)); } catch (e) { c.rej(e); } }, c.rej);
        continue;
      }
      API.kirim({ action: 'batch', token: App.token(), calls: grup.map(c => ({ action: c.action, data: c.data })) }).then(r => {
        if (!r.success) { const e = new ApiError(r.message, r.code); API.tanganiError(e); grup.forEach(c => c.rej(e)); return; }
        r.data.forEach((x, i) => { try { grup[i].res(API.hasil(x)); } catch (e) { grup[i].rej(e); } });
      }, e => grup.forEach(c => c.rej(e)));
    }
  },
  /** Stale-while-revalidate: tampilkan cache seketika, segarkan di belakang layar */
  swr(action, data, cb, o = {}) {
    const k = 'swr_' + ((App.sesi && App.sesi.me && App.sesi.me.id) || '') + '_' + action + '_' + JSON.stringify(data || {});
    const c = API._mem.get(k) || (o.simpan !== false ? LS.get(k) : null);
    if (c) { try { cb(c.d, true); } catch (e) { console.error(e); } }
    if (c && o.ttl && Date.now() - c.t < o.ttl) return Promise.resolve(c.d);
    return API.call(action, data).then(d => {
      const v = { d, t: Date.now() };
      API._mem.set(k, v);
      if (o.simpan !== false) LS.set(k, v);
      cb(d, false);
      return d;
    }, e => {
      if (!c) throw e;
      if (e.code === 'NET') UI.toast('Offline — menampilkan data terakhir', 'warn');
    });
  },
  lupakan(...awalan) {
    const cocok = k => awalan.some(a => k.includes('_' + a));
    for (const k of Array.from(API._mem.keys())) if (cocok(k)) API._mem.delete(k);
    Object.keys(localStorage).forEach(k => { if (k.startsWith('mk_swr_') && cocok(k)) localStorage.removeItem(k); });
  }
};

/* ============================================================
   DATA MASTER LOKAL (katalog, satuan, kontak, stok) — sinkron berversi
   ============================================================ */
const DB = {
  barang: [], peta: {}, satuan: {}, pelanggan: [], petaP: {}, supplier: [], petaS: {}, stokServer: {}, stok: {}, ver: {}, _raw: {}, siap: false,
  /** Foto yang baru dipilih/diunggah di perangkat ini (memori saja, tidak disimpan): tampil instan tanpa menunggu server/Drive */
  fotoLokal: new Map(),
  k: () => 'db_' + App.tokoId(),
  muat() {
    const d = LS.get(DB.k());
    if (d) { DB._raw = d; DB.ver = d.ver || {}; DB._bangun(); DB.siap = true; return; }
    // Belum ada data toko ini di perangkat: kosongkan sisa toko/akun sebelumnya agar tidak terbawa
    Object.assign(DB, { barang: [], peta: {}, satuan: {}, pelanggan: [], petaP: {}, supplier: [], petaS: {}, stokServer: {}, stok: {}, ver: {}, _raw: {}, siap: false });
  },
  _bangun() {
    const r = DB._raw;
    if (r.barang) {
      DB.barang = unpack(r.barang).map(b => {
        ['stok_min', 'hpp', 'harga_beli', 'harga_ecer', 'harga_tukang', 'harga_proyek'].forEach(k => b[k] = num(b[k]));
        b._q = (b.kode + ' ' + b.barcode + ' ' + b.nama + ' ' + b.kategori + ' ' + b.merek).toLowerCase();
        if (DB.fotoLokal.has(b.id)) b.foto = DB.fotoLokal.get(b.id);
        return b;
      }).sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
      DB.peta = {}; DB.barang.forEach(b => DB.peta[b.id] = b);
      DB.satuan = {};
      unpack(r.satuan).forEach(s => { ['isi', 'harga_ecer', 'harga_tukang', 'harga_proyek'].forEach(k => s[k] = num(s[k])); (DB.satuan[s.id_barang] = DB.satuan[s.id_barang] || []).push(s); });
    }
    if (r.pelanggan) {
      DB.pelanggan = unpack(r.pelanggan).map(p => { p.saldo = num(p.saldo); p.limit_hutang = num(p.limit_hutang); p._q = (p.nama + ' ' + p.no_hp + ' ' + p.alamat).toLowerCase(); return p; }).sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
      DB.petaP = {}; DB.pelanggan.forEach(p => DB.petaP[p.id] = p);
      DB.supplier = unpack(r.supplier).map(s => { s.saldo = num(s.saldo); s._q = (s.nama + ' ' + s.kontak + ' ' + s.no_hp).toLowerCase(); return s; }).sort((a, b) => String(a.nama).localeCompare(String(b.nama)));
      DB.petaS = {}; DB.supplier.forEach(s => DB.petaS[s.id] = s);
    }
    if (r.stok) DB.stokServer = r.stok;
    DB.hitungStok();
  },
  simpan() { DB._raw.ver = DB.ver; DB._raw.stok = DB.stokServer; LS.set(DB.k(), DB._raw); },
  /** Stok tampil = stok server − nota yang masih antre di outbox */
  hitungStok() {
    const s = Object.assign({}, DB.stokServer);
    Outbox.daftar().forEach(o => { if (o.status !== 'TERKIRIM') (o.nota.items || []).forEach(i => { s[i.id_barang] = bulat(num(s[i.id_barang]) - num(i.qty) * (num(i.isi) || 1), 4); }); });
    DB.stok = s;
  },
  setStok(peta) { Object.keys(peta || {}).forEach(k => DB.stokServer[k] = num(peta[k])); DB.hitungStok(); DB.simpan(); Bus.emit('stok'); },
  async sinkron(paksa) {
    if (App.peran() !== 'OWNER') return;
    const v = paksa ? {} : DB.ver;
    const [kat, kon, st] = await Promise.all([
      API.call('katalog.get', { ver: v.kat || '' }), API.call('kontak.get', { ver: v.kon || '' }), API.call('stok.peta', { ver: v.stok || '' })
    ]);
    let ubah = false;
    if (!kat.sama) { DB._raw.barang = kat.barang; DB._raw.satuan = kat.satuan; DB.ver.kat = kat.ver; ubah = true; }
    if (!kon.sama) { DB._raw.pelanggan = kon.pelanggan; DB._raw.supplier = kon.supplier; DB.ver.kon = kon.ver; ubah = true; }
    // _raw.stok ikut diganti: _bangun() mengambil stok dari _raw, jadi stok baru dari server tidak tertimpa stok lama
    if (!st.sama) { DB.stokServer = DB._raw.stok = st.s || {}; DB.ver.stok = st.ver; ubah = true; }
    if (ubah) { DB._bangun(); DB.simpan(); Bus.emit('db'); Bus.emit('stok'); }
    DB.siap = true;
    return ubah;
  },
  /** Setelah aksi tulis: tandai versi usang lalu sinkron di belakang layar */
  segarkan: debounce(() => DB.sinkron().catch(() => { }), 400),
  /** Harga per tipe pelanggan (ECER/TUKANG/PROYEK) untuk satuan tertentu; jatuh ke tingkat di bawahnya bila kosong */
  harga(b, tipe, sat) {
    const k = { TUKANG: 'harga_tukang', PROYEK: 'harga_proyek' }[tipe] || 'harga_ecer';
    const dari = o => num(o[k]) || (k === 'harga_proyek' ? num(o.harga_tukang) : 0) || num(o.harga_ecer);
    if (sat && !sat.dasar) return dari(sat) || dari(b) * num(sat.isi || 1);
    return dari(b);
  },
  satuanDari(b) { return [{ satuan: b.satuan, isi: 1, harga_ecer: b.harga_ecer, harga_tukang: b.harga_tukang, harga_proyek: b.harga_proyek, dasar: true }].concat(DB.satuan[b.id] || []); },
  cari(q, kat) {
    q = String(q || '').toLowerCase().trim();
    const kata = q.split(/\s+/).filter(Boolean);
    return DB.barang.filter(b => (!kat || b.kategori === kat) && kata.every(w => b._q.includes(w)));
  },
  kategori() {
    const m = {};
    DB.barang.forEach(b => { const k = b.kategori || 'Lainnya'; m[k] = (m[k] || 0) + 1; });
    return Object.keys(m).sort().map(k => ({ nama: k, n: m[k] }));
  },
  pengaturan: () => (App.boot && App.boot.pengaturan) || {}
};

/* ============================================================
   OUTBOX — nota disimpan dulu di perangkat (UI instan), lalu dikirim berurutan.
   Nomor nota dipesan di muka per perangkat sehingga tidak pernah ganda.
   ============================================================ */
const Outbox = {
  k: () => 'outbox_' + App.tokoId(), kp: () => 'pool_' + App.tokoId(),
  daftar: () => LS.get(Outbox.k(), []),
  _set(a) { LS.set(Outbox.k(), a); DB.hitungStok(); Bus.emit('outbox', a); },
  pool: () => LS.get(Outbox.kp(), []),
  isiPool(min = 8) {
    if (Outbox._isi) return Outbox._isi;
    if (Outbox.pool().length >= min) return Promise.resolve();
    Outbox._isi = API.call('nota.pesan', { n: 20 }).then(r => {
      const ada = new Set(Outbox.pool());
      LS.set(Outbox.kp(), Outbox.pool().concat(r.nomor.filter(x => !ada.has(x))));
      Bus.emit('pool');
    }).finally(() => { Outbox._isi = null; });
    return Outbox._isi;
  },
  intip: () => Outbox.pool()[0] || '',
  async ambilNomor() {
    if (!Outbox.pool().length) await Outbox.isiPool(1);
    const p = Outbox.pool();
    if (!p.length) throw new Error('Belum mendapat nomor nota dari server. Periksa koneksi lalu coba lagi.');
    const no = p.shift();
    LS.set(Outbox.kp(), p);
    if (p.length < 6) Outbox.isiPool().catch(() => { });
    Bus.emit('pool');
    return no;
  },
  tambah(nota) {
    const a = Outbox.daftar();
    a.push({ id: nota.id, nota, t: Date.now(), coba: 0, status: 'ANTRI', pesan: '' });
    Outbox._set(a);
    Bus.emit('stok');
    setTimeout(() => Outbox.kirimSemua(), 30);
  },
  async kirimSemua() {
    if (Outbox._jalan || !App.sesi || App.peran() !== 'OWNER') return;
    Outbox._jalan = true;
    try {
      for (let guard = 0; guard < 200; guard++) {
        const x = Outbox.daftar().find(o => o.status === 'ANTRI');
        if (!x) break;
        try {
          const r = await API.call('penjualan.simpan', { nota: x.nota });
          Outbox._set(Outbox.daftar().filter(o => o.id !== x.id));
          if (r.stok) DB.setStok(r.stok);
          API.lupakan('dash.', 'penjualan.', 'hutang.', 'lap.', 'kasir.');
          if (x.nota.metode === 'HUTANG' || num(r.sisa) > 0) DB.segarkan();
          Bus.emit('nota-terkirim', r);
        } catch (e) {
          if (e.code === 'NET' || e.code === 'AUTH') break;
          const b = Outbox.daftar(), y = b.find(o => o.id === x.id);
          if (y) { y.status = 'GAGAL'; y.pesan = e.message; y.coba++; }
          Outbox._set(b);
          UI.toast('Nota ' + x.id + ' gagal disimpan: ' + e.message, 'bad', 7000);
        }
      }
    } finally { Outbox._jalan = false; }
  },
  ulang(id) { const a = Outbox.daftar(); const x = a.find(o => o.id === id); if (x) { x.status = 'ANTRI'; x.pesan = ''; } Outbox._set(a); Outbox.kirimSemua(); },
  hapus(id) { Outbox._set(Outbox.daftar().filter(o => o.id !== id)); Bus.emit('stok'); }
};
setInterval(() => { if (navigator.onLine) Outbox.kirimSemua(); }, 20000);
window.addEventListener('online', () => { Outbox.kirimSemua(); UI.toast('Kembali online', 'ok', 1500); });
window.addEventListener('offline', () => UI.toast('Offline — nota tetap tersimpan di perangkat', 'warn', 3500));

Object.assign(window, { Bus, ApiError, API, DB, Outbox });
