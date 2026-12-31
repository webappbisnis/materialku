/* MaterialKu — Panel Super Admin: dasbor, toko, kode akses + Lynk, pengguna, notifikasi, migrasi, pengaturan sistem (halaman tagihan lama tidak ada di menu) */
'use strict';
const SA = {
  toko: [],
  async daftarToko(paksa) { if (!SA.toko.length || paksa) SA.toko = await API.call('sa.toko.list'); return SA.toko; },
  opsiToko: (pilih, semua) => (semua ? '<option value="">' + semua + '</option>' : '') + SA.toko.map(t => '<option value="' + esc(t.id_toko) + '" ' + (t.id_toko === pilih ? 'selected' : '') + '>' + esc(t.nama) + ' (' + esc(t.kode) + ')</option>').join(''),
  /** Tampilkan akun baru + tombol kirim lewat WA milik admin */
  infoAkun(a, nama, hp) {
    const teks = 'Halo ' + (nama || '') + ', akun MaterialKu Anda sudah aktif.\n\nAlamat: ' + App.appUrl() + '\nUsername: ' + a.username + '\nSandi sementara: ' + a.sandi + '\n\nSilakan masuk lalu ganti sandi. Simpan pesan ini baik-baik.';
    const m = UI.modal({ judul: 'Akun siap dipakai', ukuran: 'sm', isi: '<div class="banner info small">' + ic('key') + '<div>Sandi sementara hanya ditampilkan <b>sekali ini</b>. Catat atau kirim sekarang.</div></div><div class="sum mt"><div class="r"><span class="muted">Username</span><b>' + esc(a.username) + '</b></div><div class="r"><span class="muted">Sandi sementara</span><b style="font-family:ui-monospace,monospace;font-size:16px">' + esc(a.sandi) + '</b></div></div>', kaki: '<button class="btn" data-c>' + ic('copy') + 'Salin</button>' + (hp ? '<button class="btn success" data-w>' + ic('wa') + 'Kirim via WA</button>' : '') });
    $('[data-c]', m.el).onclick = () => UI.salin(teks);
    const w = $('[data-w]', m.el); if (w) w.onclick = () => window.open('https://wa.me/' + hp62(hp) + '?text=' + encodeURIComponent(teks), '_blank', 'noopener');
  }
};

/* ---------------- DASBOR ---------------- */
Hal['sa-dashboard'] = {
  render(el) {
    el.innerHTML = '<div class="stack"><div class="grid g4">' + UI.skel(1, 96).repeat(4) + '</div>' + UI.skel(4, 120) + '</div>';
    API.swr('sa.dashboard', {}, d => { if (el.isConnected) this.gambar(el, d); App.gambarSA && App.gambarSA(d); }).catch(e => { el.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  // Model jual putus: angka toko aktif & aktivasi kode, bukan tagihan bulanan
  gambar(el, d) {
    const s = d.statusToko || {}, n = d.notif || {}, k = d.kode || { terbaru: [] };
    const kartu = (st, lbl, ikon, val, cap, warna) => '<button class="kpi stat klik" ' + (st ? 'data-st="' + st + '"' : 'data-go="' + cap[1] + '"') + '><div class="lbl"><span class="ki"' + (warna ? ' style="background:' + warna + '"' : '') + '>' + ic(ikon) + '</span>' + lbl + '</div><div class="val">' + val + '</div><div class="delta muted">' + cap[0] + '</div></button>';
    el.innerHTML = '<div class="stack" style="gap:14px">' +
      (d.googleAktif === false ? '<div class="banner">' + ic('alert') + '<div>Tombol <b>Lanjutkan dengan Google</b> belum aktif, jadi pembeli tidak bisa masuk lagi setelah aktivasi. Isi <b>google client id</b> di Pengaturan.</div><button class="btn sm dark" data-go="sa-setting">Isi Client ID</button></div>' : '') +
      '<div class="grid g4">' +
      kartu('AKTIF', 'Toko aktif', 'store', F.angka(s.AKTIF || 0), [F.angka(d.selamanya || 0) + ' aktif selamanya'], 'var(--success-soft)') +
      kartu('', 'Aktivasi bulan ini', 'trendup', F.angka(k.bulanIni || 0), ['toko baru dari kode', 'sa-kode'], 'var(--primary-soft)') +
      kartu('', 'Kode belum dipakai', 'tag', F.angka(k.baru || 0), [F.angka(k.lynkBulanIni || 0) + ' pesanan Lynk bulan ini', 'sa-kode'], 'var(--info-soft)') +
      kartu('NONAKTIF', 'Nonaktif', 'lock', F.angka(s.NONAKTIF || 0), ['diblokir admin']) +
      '</div>' +
      '<div class="grid g3 g-1m">' +
      '<div class="card"><div class="card-title">' + ic('zap') + 'Aktivasi terbaru<a class="more" href="#/sa-kode">Kode akses</a></div>' +
      (k.terbaru.length ? '<div class="list">' + k.terbaru.map(x => '<div class="li"><div class="thumb" style="background:' + warnaDari(x.nama_toko || '') + '">' + esc(F.inisial(x.nama_toko || '?')) + '</div><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(x.nama_toko || '-') + '</div><div class="meta ellipsis">' + esc(x.email || '') + ' · ' + F.tglJam(x.waktu) + '</div></div>' + (x.sumber === 'LYNK' ? '<span class="badge violet">Lynk</span>' : '<span class="badge">Manual</span>') + '</div>').join('') + '</div>' : UI.kosong('Belum ada toko yang aktivasi', 'tag')) + '</div>' +
      '<div class="card"><div class="card-title">' + ic('send') + 'Antrean notifikasi<a class="more" href="#/sa-notif">Kelola</a></div><div class="sum">' +
      '<div class="r"><span class="muted">Gateway WhatsApp</span><span>Fonnte ' + (n.fonnte ? '<span class="badge ok">Terpasang</span>' : '<span class="badge">Tidak dipakai (opsional)</span>') + '</span></div>' +
      '<div class="r"><span class="muted">Menunggu kirim</span><b class="num">' + F.angka(n.antri || 0) + '</b></div>' +
      '<div class="r"><span class="muted">Gagal (300 terakhir)</span><b class="num ' + (n.gagal ? 'down' : '') + '">' + F.angka(n.gagal || 0) + '</b></div></div>' +
      '<div class="small muted mt-s">Pesan ke pembeli Lynk dikirim Lynk sendiri. Pemberitahuan dari MaterialKu dikirim pemicu waktu tiap 5 menit.</div></div>' +
      '<div class="card"><div class="card-title">' + ic('clock') + 'Terakhir aktif<span class="muted small" style="font-weight:400">' + F.angka(d.notaBulanIni) + ' nota bulan ini</span></div><div class="list">' + (d.terakhirAktif.length ? d.terakhirAktif.map(t => '<div class="li"><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(t.nama) + '</div><div class="meta">' + (t.terakhir_aktif ? F.tglJam(t.terakhir_aktif) : 'belum pernah') + '</div></div><span class="small muted num">' + F.angka(t.nota_bulan_ini) + ' nota</span></div>').join('') : UI.kosong('Belum ada toko', 'store')) + '</div></div>' +
      '</div></div>';
    $$('[data-st]', el).forEach(b => b.onclick = () => { Hal['sa-toko'].st = b.dataset.st; App.pergi('sa-toko'); });
    $$('[data-go]', el).forEach(b => b.onclick = () => App.pergi(b.dataset.go));
  }
};

/* ---------------- TOKO ---------------- */
Hal['sa-toko'] = {
  render(el) {
    el.innerHTML = '<div class="stack"><div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari toko, kode, pemilik"></div><select class="inp sm" data-st aria-label="Filter status" style="width:auto"><option value="">Semua status</option>' + ['AKTIF', 'NONAKTIF'].map(s => '<option value="' + s + '">' + s.replace('_', ' ').toLowerCase() + '</option>').join('') + '</select><span class="grow"></span><button class="btn sm primary" data-baru>' + ic('plus') + 'Toko baru</button></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    let q = '', st = this.st || ''; this.st = '';
    const sel = $('[data-st]', el); if (sel) sel.value = st;
    const gambar = () => Tabel.render($('[data-tbl]', el), {
      kunci: 'satoko', baris: SA.toko.filter(t => (!q || (t.nama + ' ' + t.kode + ' ' + t.pemilik).toLowerCase().includes(q)) && (!st || t.status === st)), klik: t => this.form(t, muat), kosong: 'Belum ada toko', ikonKosong: 'store',
      kolom: [{ k: 'nama', label: 'Toko', f: t => '<b>' + esc(t.nama) + '</b><div class="tiny muted">' + esc(t.kode) + ' · ' + esc(t.pemilik || '-') + '</div>' }, { k: 'no_hp', label: 'WA', cls: 'hide-mobile', f: t => esc(F.hp(t.no_hp)) },
        { k: 'status', label: 'Status', f: t => UI.badgeStatus(t.status) }, { k: 'aktif_sampai', label: 'Lisensi', f: t => t.selamanya ? '<span class="badge violet">Selamanya</span>' : !t.aktif_sampai ? '<span class="muted">-</span>' : 's/d ' + F.tgl(t.aktif_sampai) },
        { k: 'email', label: 'Email masuk', cls: 'hide-mobile', f: t => t.email ? esc(t.email) : '<span class="muted">-</span>' }, { k: 'jumlah_user', label: 'User', r: 1, cls: 'hide-mobile' }, { k: 'nota_bulan_ini', label: 'Nota bln ini', r: 1 }, { k: 'terakhir_aktif', label: 'Terakhir aktif', cls: 'hide-mobile', f: t => t.terakhir_aktif ? F.tglJam(t.terakhir_aktif) : '<span class="muted">-</span>' }]
    });
    const muat = paksa => SA.daftarToko(paksa).then(() => { if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    $('[data-q]', el).oninput = debounce(e => { q = e.target.value.toLowerCase(); gambar(); }, 120);
    $('[data-st]', el).onchange = e => { st = e.target.value; gambar(); };
    $('[data-baru]', el).onclick = () => this.form(null, muat);
    muat(true);
  },
  form(t, selesai) {
    const baru = !t; t = t || {};
    const m = UI.modal({
      judul: baru ? 'Toko baru' : esc(t.nama), laci: true, ukuran: 'lg',
      aksiH: !baru && t.ss_url ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(t.ss_url) + '">' + ic('link') + 'Spreadsheet</a>' : '',
      isi: '<form class="stack" data-f><div class="fgrid"><div class="field"><label>Nama toko *</label><input class="inp" name="nama" required value="' + esc(t.nama || '') + '"></div>' +
        '<div class="field"><label>Kode toko</label><input class="inp" name="kode" value="' + esc(t.kode || '') + '" ' + (baru ? 'placeholder="otomatis dari nama"' : 'readonly') + '></div>' +
        '<div class="field"><label>Nama pemilik</label><input class="inp" name="pemilik" value="' + esc(t.pemilik || '') + '"></div><div class="field"><label>No. WA</label><input class="inp" name="no_hp" inputmode="tel" value="' + esc(F.hp(t.no_hp || '')) + '"></div>' +
        '<div class="field full"><label>Email Google pemilik</label><input class="inp" name="email" type="email" value="' + esc(t.email || '') + '"><div class="hint">' + (baru ? 'Dipakai pemilik untuk masuk dengan Google bila akun pemilik dibuat di bawah.' : 'Email kontak toko. Email akun masuk diubah di menu Pengguna.') + '</div></div>' +
        '<div class="field full"><label>Alamat</label><input class="inp" name="alamat" value="' + esc(t.alamat || '') + '"></div><div class="field full"><label>Catatan</label><input class="inp" name="catatan" value="' + esc(t.catatan || '') + '"></div></div>' +
        (baru ? '<div class="banner info small">' + ic('shield') + '<div>Toko baru langsung <b>aktif selamanya</b>. Biasanya toko dibuat sendiri oleh pembeli lewat kode akses; form ini untuk toko yang Anda siapkan sendiri.</div></div>' : '') +
        (baru ? '<div class="card flat" style="background:var(--line-2)"><div class="card-title">' + ic('user') + 'Akun pemilik (opsional)</div><div class="fgrid"><div class="field"><label>Username</label><input class="inp" name="o_username" autocapitalize="none" placeholder="mis. tbmaju"></div><div class="field"><label>Nama</label><input class="inp" name="o_nama"></div></div><label class="check"><input type="checkbox" name="o_wa" checked> Kirim info akun ke WA pemilik otomatis</label></div>' : '') +
        '</form>' +
        (!baru ? '<div class="card mt"><div class="card-title">' + ic('shield') + 'Lisensi & status</div><div class="row wrap gap-s"><span>Sekarang: ' + UI.badgeStatus(t.status) + (t.selamanya ? ' <span class="badge violet">Selamanya</span>' : t.aktif_sampai ? ' s/d <b>' + F.tgl(t.aktif_sampai) + '</b>' : '') + '</span></div>' +
          '<div class="row wrap gap-s mt">' + (t.selamanya || t.status_dasar === 'NONAKTIF' ? '' : '<button class="btn sm" data-sel style="background:var(--lime);color:#1F1F1F;border-color:transparent">' + ic('shield') + 'Jadikan selamanya</button>') +
          (t.status_dasar === 'NONAKTIF' ? '<button class="btn sm primary" data-ss="AKTIF">' + ic('check') + 'Aktifkan kembali</button>' : '<button class="btn sm ghost danger-text" data-ss="NONAKTIF">' + ic('lock') + 'Nonaktifkan toko</button>') + '</div>' +
          '<div class="small muted mt">Nonaktifkan untuk memblokir toko (mis. bukan pembeli sah). Semua pengguna toko langsung keluar; data tetap aman dan bisa diaktifkan kembali.</div></div>' : ''),
      kaki: '<button class="btn primary" data-s>' + ic('check') + (baru ? 'Buat toko' : 'Simpan') + '</button>'
    });
    const f = $('[data-f]', m.el);
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      if (!f.reportValidity()) return;
      const d = Object.fromEntries(new FormData(f));
      const data = { id_toko: t.id_toko, nama: d.nama, kode: d.kode, pemilik: d.pemilik, no_hp: d.no_hp, email: d.email, alamat: d.alamat, catatan: d.catatan };
      if (baru && d.o_username) data.owner = { username: d.o_username.trim().toLowerCase(), nama: d.o_nama || d.pemilik, no_hp: d.no_hp, kirimWa: !!f.o_wa.checked };
      if (baru && !String(window.API_URL || '').trim()) UI.toast('Membuat spreadsheet toko… (±10 detik)', '', 6000);
      const r = await API.call('sa.toko.simpan', data);
      m.tutup(); UI.toast(baru ? 'Toko ' + r.toko.nama + ' dibuat' : 'Tersimpan', 'ok');
      API.lupakan('sa.'); selesai && selesai(true);
      if (r.akun) SA.infoAkun(r.akun, data.owner.nama, d.no_hp);
    });
    const ubah = async patch => { try { const r = await API.call('sa.toko.status', Object.assign({ id_toko: t.id_toko }, patch)); UI.toast(r.toko.nama + ': ' + r.toko.status.toLowerCase().replace('_', ' ') + (r.toko.selamanya ? ' selamanya' : ' s/d ' + F.tgl(r.toko.aktif_sampai)), 'ok', 4000); API.lupakan('sa.'); m.tutup(); selesai && selesai(true); } catch (e) { UI.toast(e.message, 'bad'); } };
    const sel = $('[data-sel]', m.el); if (sel) sel.onclick = async () => { if (await UI.konfirmasi('Jadikan <b>' + esc(t.nama) + '</b> aktif <b>selamanya</b>? Toko tidak punya tanggal akhir dan tidak ditagih.', { ok: 'Jadikan selamanya' })) ubah({ selamanya: true }); };
    $$('[data-ss]', m.el).forEach(b => b.onclick = async () => { if (b.dataset.ss === 'NONAKTIF' && !(await UI.konfirmasi('Nonaktifkan <b>' + esc(t.nama) + '</b>? Semua pengguna toko langsung keluar.', { bahaya: true, ok: 'Nonaktifkan' }))) return; ubah({ status: b.dataset.ss }); });
  }
};

/* ---------------- KODE AKSES (jual putus "akses selamanya") ---------------- */
// Pembeli di Lynk.id otomatis dapat 1 kode unik lewat webhook (WA + email). Kode manual tetap bisa dibuat di sini.
Hal['sa-kode'] = {
  judul: 'Kode akses',
  render(el) {
    el.innerHTML = '<div class="stack"><div class="grid g4" data-kpi>' + UI.skel(1, 96).repeat(4) + '</div>' +
      '<div data-lynk>' + UI.skel(1, 150) + '</div>' +
      '<div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari 4 huruf akhir, pembeli, email, toko"></div>' +
      '<select class="inp sm" data-st aria-label="Filter status" style="width:auto"><option value="">Semua kode</option><option value="BARU">Belum dipakai</option><option value="TERPAKAI">Sudah dipakai</option><option value="BATAL">Dibatalkan</option></select>' +
      '<select class="inp sm" data-sb aria-label="Filter sumber" style="width:auto"><option value="">Semua sumber</option><option value="LYNK">Lynk</option><option value="MANUAL">Manual</option></select>' +
      '<span class="grow"></span><button class="btn sm" data-baru>' + ic('plus') + 'Buat kode manual</button></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    let d = { kode: [], hitung: {} }, q = '', st = '', sb = '';
    const label = { BARU: 'Belum dipakai', TERPAKAI: 'Terpakai', BATAL: 'Dibatalkan' };
    const badge = s => '<span class="badge ' + ({ BARU: 'info', TERPAKAI: 'ok', BATAL: '' }[s] || '') + '">' + (label[s] || s) + '</span>';
    const gambar = () => {
      const h = d.hitung || {};
      const kpi = (ikon, lbl, val, cap, warna) => '<div class="kpi stat"><div class="lbl"><span class="ki"' + (warna ? ' style="background:' + warna + '"' : '') + '>' + ic(ikon) + '</span>' + lbl + '</div><div class="val">' + val + '</div><div class="delta muted">' + cap + '</div></div>';
      $('[data-kpi]', el).innerHTML = kpi('zap', 'Pesanan Lynk', F.angka(h.lynk || 0), 'akses otomatis bulan ini', 'var(--primary-soft)') + kpi('tag', 'Belum dipakai', F.angka(h.BARU || 0), 'menunggu aktivasi', 'var(--info-soft)') +
        kpi('store', 'Terpakai', F.angka(h.TERPAKAI || 0), F.angka(h.bulanIni || 0) + ' aktivasi bulan ini', 'var(--success-soft)') + kpi('x', 'Dibatalkan', F.angka(h.BATAL || 0), 'tidak bisa dipakai');
      Tabel.render($('[data-tbl]', el), {
        kunci: 'sakode', kosong: 'Belum ada kode. Kode muncul otomatis saat ada pesanan Lynk, atau buat manual.', ikonKosong: 'tag',
        baris: d.kode.filter(k => (!st || k.status === st) && (!sb || (k.sumber || 'MANUAL') === sb) && (!q || [k.ujung, k.catatan, k.pembeli, k.email_pembeli, F.hp(k.hp_pembeli), k.dipakai_email, k.nama_toko, k.ref_order].join(' ').toLowerCase().includes(q))),
        kolom: [
          { k: 'ujung', label: 'Kode', f: k => '<b style="font-family:ui-monospace,Consolas,monospace;letter-spacing:.04em;white-space:nowrap">MK-····-' + esc(k.ujung) + '</b><div class="tiny">' + (k.sumber === 'LYNK' ? '<span class="badge violet">Lynk</span>' : '<span class="muted">Manual</span>') + '</div>' },
          { k: 'status', label: 'Status', f: k => badge(k.status) },
          { k: 'pembeli', label: 'Pembeli', f: k => (k.pembeli || k.email_pembeli || k.hp_pembeli) ? '<b>' + esc(k.pembeli || '-') + '</b><div class="tiny muted">' + esc([k.email_pembeli, F.hp(k.hp_pembeli)].filter(Boolean).join(' · ')) + '</div>' : (k.catatan ? esc(k.catatan) : '<span class="muted">-</span>') },
          { k: 'kirim', label: 'Dikirim', cls: 'hide-mobile', f: k => k.kirim && k.kirim !== '-' ? '<span class="badge ok">' + esc(k.kirim) + '</span>' : k.kirim === '-' ? '<span class="badge bad">Tidak terkirim</span>' : '<span class="muted">manual</span>' },
          { k: 'nama_toko', label: 'Dipakai untuk', f: k => k.status === 'TERPAKAI' ? '<b>' + esc(k.nama_toko || '-') + '</b><div class="tiny muted">' + esc(k.dipakai_email || '') + ' · ' + F.tglJam(k.dipakai_at) + '</div>' : '<span class="muted">-</span>' },
          { k: 'dibuat', label: 'Dibuat', cls: 'hide-mobile', f: k => F.tglJam(k.dibuat) + (k.ref_order ? '<div class="tiny muted">' + esc(k.ref_order) + '</div>' : k.oleh ? '<div class="tiny muted">' + esc(k.oleh) + '</div>' : '') },
          { k: 'x', label: '', f: k => k.status === 'BARU' && k.id_kode !== 'KDADEMO' ? '<div class="row gap-s" style="flex-wrap:nowrap"><button class="btn sm" data-ku="' + esc(k.id_kode) + '">' + ic('edit') + 'Ubah email</button><button class="btn sm ghost icon danger-text" data-bt="' + esc(k.id_kode) + '" title="Batalkan kode" aria-label="Batalkan kode">' + ic('x') + '</button></div>' : '' }
        ],
        setelah: box => {
          $$('[data-bt]', box).forEach(b => b.onclick = async () => {
            const k = d.kode.find(x => x.id_kode === b.dataset.bt);
            if (!(await UI.konfirmasi('Batalkan kode <b>MK-····-' + esc(k.ujung) + '</b>' + (k.pembeli ? ' milik ' + esc(k.pembeli) : '') + '? Kode tidak bisa dipakai lagi.', { bahaya: true, ok: 'Batalkan kode' }))) return;
            try { await API.call('sa.kode.batal', { id_kode: k.id_kode }); UI.toast('Kode dibatalkan', 'ok'); muat(); } catch (e) { UI.toast(e.message, 'bad'); }
          });
          $$('[data-ku]', box).forEach(b => b.onclick = () => this.kirimUlang(d.kode.find(x => x.id_kode === b.dataset.ku), muat));
        }
      });
    };
    const muat = () => API.call('sa.kode.list', {}, { solo: true }).then(r => { d = r; if (el.isConnected) gambar(); }).catch(e => { if (el.isConnected) $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    const muatLynk = () => API.call('sa.lynk.info', {}, { solo: true }).then(r => { if (el.isConnected) this.kartuLynk($('[data-lynk]', el), r, () => { muatLynk(); muat(); }); }).catch(e => { if (el.isConnected) $('[data-lynk]', el).innerHTML = '<div class="banner danger small">' + ic('alert') + '<div>' + esc(e.message) + '</div></div>'; });
    $('[data-q]', el).oninput = debounce(e => { q = e.target.value.toLowerCase(); gambar(); }, 120);
    $('[data-st]', el).onchange = e => { st = e.target.value; gambar(); };
    $('[data-sb]', el).onchange = e => { sb = e.target.value; gambar(); };
    $('[data-baru]', el).onclick = () => this.buat(muat);
    muat(); muatLynk();
  },
  urlWebhook(kunci) {
    const g = alamatServer() || 'https://KODE-PROYEK.supabase.co/functions/v1/api';
    return g + (g.includes('?') ? '&' : '?') + 'aksi=lynk&k=' + kunci;
  },
  /** Teks statis untuk kolom pesan setelah pembelian di produk Lynk (kodenya dikirim terpisah oleh sistem) */
  teksLynk(r) {
    const url = (r.app_url || App.appUrl()).replace(/\/?$/, '/');
    return 'Akses MaterialKu Anda sudah aktif ✅\n' +
      '1. Buka ' + url + '#aktivasi\n2. Ketuk "Lanjutkan dengan Google", pilih Gmail yang SAMA dengan email saat membeli\n3. Isi nama toko, selesai\n' +
      'Selanjutnya cukup masuk dengan Gmail itu.\n\n' +
      'Email checkout bukan Gmail? Login Google tidak bisa dipakai. Kirim Gmail Anda ke admin' + (r.wa_admin ? ': wa.me/' + hp62(r.wa_admin) : '') + ', akses kami pindahkan.';
  },
  kartuLynk(box, r, segarkan) {
    const t = r.terakhir || {}, url = this.urlWebhook(r.kunci);
    const st = {
      TES: ['ok', 'Tes dari Lynk diterima', 'Sambungan berhasil. Pesanan berikutnya otomatis mendapat akses.'],
      KODE_DIBUAT: ['ok', 'Akses aktif' + (t.email ? ' untuk ' + t.email : ''), 'Pesanan ' + (t.order || '-') + ' · jatah ' + (t.kode || '') + (t.kirim && t.kirim !== '-' ? ' · kode cadangan dikirim lewat ' + t.kirim : '')],
      GANDA: ['info', 'Kiriman ulang dari Lynk', 'Pesanan ' + (t.order || '-') + ' sudah punya akses ' + (t.kode || '') + ', tidak dibuat dobel.'],
      DILEWATI: ['', 'Pesanan dilewati', t.alasan === 'produk lain' ? 'Produk "' + (t.produk || '-') + '" tidak cocok dengan saringan produk di Pengaturan.' : String(t.alasan || '')],
      GAGAL: ['bad', 'Akses tidak bisa dibuat', String(t.alasan || '') + (t.kolom && t.kolom.length ? '. Kolom yang diterima: ' + t.kolom.join(', ') : '')]
    }[t.hasil];
    const peringatan = [];
    if (r.google === false) peringatan.push('<b>google client id</b> belum diisi di Pengaturan, jadi pembeli belum bisa masuk dengan Google.');
    if (!r.produk) peringatan.push('Saringan <b>lynk produk</b> kosong: semua pesanan di akun Lynk ini mendapat akses MaterialKu. Isi (mis. MaterialKu) bila akun Lynk menjual produk lain.');
    if (!r.wa_admin) peringatan.push('<b>wa admin</b> belum diisi di Pengaturan, jadi pesan Lynk belum memuat nomor Anda untuk pembeli yang checkout tanpa Gmail.');
    if (!r.app_url) peringatan.push('Alamat aplikasi (<b>app url</b>) belum diisi di Pengaturan, jadi tautan aktivasi di pesan belum lengkap.');
    if (r.kurir !== undefined) {   // server Supabase: email dikirim kurir Apps Script (KurirEmail.gs)
      const menit = r.kurir ? (Date.now() - new Date(String(r.kurir).replace(' ', 'T') + '+07:00').getTime()) / 60000 : Infinity;
      if (!(menit < 10)) peringatan.push(r.kurir ? 'Kurir email terakhir aktif <b>' + F.tglJam(r.kurir) + '</b>. Email ke pembeli tertahan sampai kurir jalan lagi: buka proyek Apps Script <b>MaterialKu Kurir Email</b> lalu jalankan <b>pasangKurir</b>.'
        : 'Kurir email <b>belum dipasang</b>, jadi email ke pembeli belum terkirim. Pasang <b>KurirEmail.gs</b> sesuai panduan (sekitar 3 menit).');
    }
    if (r.email_sisa != null && r.email_sisa < 10) peringatan.push('Kuota email hari ini tinggal <b>' + F.angka(r.email_sisa) + '</b>. Pemberitahuan email bisa tertunda, tetapi pembeli tetap bisa aktivasi lewat Google dengan email pembelian.');
    box.innerHTML = '<div class="card"><div class="card-title">' + ic('zap') + 'Akses otomatis dari Lynk' + (st ? '<span class="badge ' + st[0] + '">' + (t.hasil === 'GAGAL' ? 'Perlu dicek' : 'Tersambung') + '</span>' : '<span class="badge">Belum tersambung</span>') + '</div>' +
      '<p class="small muted" style="margin:0 0 10px">Setiap pesanan yang <b>sudah dibayar</b> di Lynk langsung dicatat atas email pembeli. Email checkout = akses: pembeli cukup ketuk <b>Lanjutkan dengan Google</b> memakai email itu. Semua pesan ke pembeli dikirim Lynk (invoice + Custom Message); Anda tidak perlu mengirim apa pun.</p>' +
      (st ? '<div class="banner small ' + (st[0] === 'bad' ? 'danger' : st[0] === 'ok' ? 'success' : 'info') + '">' + ic(st[0] === 'bad' ? 'alert' : 'check') + '<div><b>' + esc(st[1]) + '</b> · ' + F.tglJam(t.waktu) + '<br>' + esc(st[2]) + '</div></div>' : '') +
      peringatan.map(p => '<div class="banner small mt-s">' + ic('alert') + '<div>' + p + '</div></div>').join('') +
      '<div class="field mt"><label>URL webhook (tempel di Lynk)</label><div class="lynk-url" data-url>' + esc(url) + '</div><div class="hint">Rahasiakan URL ini: siapa pun yang tahu bisa membuat akses palsu. Bila bocor, ketuk <b>Ganti kunci</b> lalu tempel URL baru di Lynk.</div></div>' +
      '<div class="row wrap gap-s mt-s"><button class="btn sm primary" data-cu>' + ic('copy') + 'Salin URL</button><button class="btn sm" data-tl>' + ic('copy') + 'Salin teks pesan Lynk</button><button class="btn sm ghost" data-gk>' + ic('refresh') + 'Ganti kunci</button>' +
      (API.demo() ? '<button class="btn sm" data-sim style="background:var(--lime);color:#1F1F1F;border-color:transparent">' + ic('zap') + 'Simulasikan pesanan Lynk</button>' : '') + '</div>' +
      '<details class="mt"><summary class="small bold" style="cursor:pointer">Cara memasang di Lynk (sekali saja)</summary><ol class="small" style="margin:8px 0 0;padding-left:20px;display:grid;gap:4px">' +
      '<li>Buka Lynk.id → <b>Settings</b> → <b>Integrations</b> → <b>Webhook</b>.</li><li>Tempel <b>URL webhook</b> di atas → <b>Save URL</b>.</li>' +
      '<li>Ketuk <b>Test URL</b>. Kartu ini berubah menjadi <b>Tes dari Lynk diterima</b> (muat ulang halaman ini).</li>' +
      '<li>Edit produk MaterialKu → <b>Platform: Other (link)</b> → isi <code>' + esc((r.app_url || App.appUrl()).replace(/\/?$/, '/')) + '#aktivasi</code>.</li>' +
      '<li>Isi <b>Custom Message</b> dengan <b>teks pesan Lynk</b> (tombol Salin di atas, di bawah 400 huruf).</li>' +
      '<li>Tulis di deskripsi produk: <b>"Gunakan Gmail saat checkout"</b>. Email checkout itulah akses pembeli.</li>' +
      '<li>Opsional: nyalakan <b>Enable Whatsapp notification</b> (Rp600/transaksi) agar link juga sampai ke WA pembeli.</li>' +
      '<li>Judul produk harus memuat kata di <b>lynk produk</b> (Pengaturan). Satu akun Lynk menjual beberapa aplikasi? Webhook Lynk hanya satu per akun: tempel URL Lynk Hub di Lynk, lalu URL ini masuk daftar tujuan Hub.</li></ol></details></div>';
    $('[data-cu]', box).onclick = () => UI.salin(url);
    $('[data-tl]', box).onclick = () => UI.salin(this.teksLynk(r));
    $('[data-gk]', box).onclick = async () => {
      if (!(await UI.konfirmasi('Buat kunci baru? URL lama langsung <b>tidak berlaku</b>. Setelah ini, tempel URL baru di Lynk agar pesanan tetap mendapat akses.', { ok: 'Ganti kunci' }))) return;
      try { await API.call('sa.lynk.kunci', {}); UI.toast('Kunci diganti. Tempel URL baru di Lynk.', 'ok', 4000); segarkan(); } catch (e) { UI.toast(e.message, 'bad'); }
    };
    const sim = $('[data-sim]', box);
    if (sim) sim.onclick = e => UI.sibuk(e.currentTarget, async () => {
      const d = await API.call('sa.demo.lynk', {});
      UI.toast('Pesanan contoh masuk atas ' + (d.email || 'email pembeli') + '. Coba: keluar → Lanjutkan dengan Google → isi email itu.', 'ok', 7000);
      segarkan();
    }).catch(() => { });
  },
  buat(selesai) {
    const m = UI.modal({
      judul: 'Buat kode manual', ukuran: 'sm',
      isi: '<form class="stack" data-f><div class="banner info small">' + ic('shield') + '<div>Kode berlaku <b>selamanya</b>, sekali pakai untuk satu toko. Untuk pembeli di luar Lynk (transfer langsung, reseller).</div></div>' +
        '<div class="field"><label>Nama pembeli</label><input class="inp" name="nama" placeholder="opsional"></div>' +
        '<div class="fgrid"><div class="field"><label>No. WA pembeli</label><input class="inp" name="wa" inputmode="tel" placeholder="0812xxxxxxxx"></div><div class="field"><label>Email pembeli</label><input class="inp" name="email" type="email" autocapitalize="none" placeholder="nama@gmail.com"></div></div>' +
        '<div class="field"><label>Catatan</label><input class="inp" name="catatan" placeholder="mis. no. pesanan / transfer BCA"></div>' +
        '<label class="check"><input type="checkbox" name="kirim" checked> Kirim kode otomatis ke WA/email pembeli</label>' +
        '<div class="err small" data-err></div></form>',
      kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn primary" data-s>' + ic('tag') + 'Buat kode</button>'
    });
    const f = $('[data-f]', m.el);
    $('[data-t]', m.el).onclick = () => m.tutup();
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const v = Object.fromEntries(new FormData(f));
      const kirim = !!v.kirim && !!(v.wa || v.email);
      const r = await API.call('sa.kode.buat', { jumlah: 1, nama: v.nama, hp: v.wa, email: v.email, catatan: v.catatan, kirim });
      m.tutup(); selesai && selesai();
      this.hasil(r, v);
    }).catch(ex => { $('[data-err]', m.el).textContent = ex.message; });
  },
  kirimUlang(k, selesai) {
    const m = UI.modal({
      judul: 'Ubah email pembeli', ukuran: 'sm',
      isi: '<form class="stack" data-f><p class="small muted" style="margin:0">Untuk pembeli yang checkout tanpa Gmail atau salah ketik email. Akses dipindah ke <b>Gmail</b> di bawah (jatah lama <b>…' + esc(k.ujung) + '</b> dibatalkan). Setelah disimpan, pembeli tinggal ketuk <b>Lanjutkan dengan Google</b> memakai Gmail itu.</p>' +
        '<div class="field"><label>Nama pembeli</label><input class="inp" name="nama" value="' + esc(k.pembeli || '') + '"></div>' +
        '<div class="fgrid"><div class="field"><label>No. WA</label><input class="inp" name="hp" inputmode="tel" value="' + esc(F.hp(k.hp_pembeli)) + '"></div><div class="field"><label>Email</label><input class="inp" name="email" type="email" autocapitalize="none" value="' + esc(k.email_pembeli || '') + '"></div></div>' +
        '<label class="check"><input type="checkbox" name="kirim" checked> Kirim pesan akses ke pembeli (WA lewat Fonnte bila aktif, dan email)</label>' +
        '<div class="err small" data-err></div></form>',
      kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn primary" data-s>' + ic('check') + 'Simpan</button>'
    });
    const f = $('[data-f]', m.el);
    $('[data-t]', m.el).onclick = () => m.tutup();
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const v = Object.fromEntries(new FormData(f));
      const r = await API.call('sa.kode.kirimUlang', { id_kode: k.id_kode, nama: v.nama, hp: v.hp, email: v.email, kirim: !!v.kirim });
      m.tutup(); selesai && selesai();
      this.hasilUbahEmail(r, v);
    }).catch(ex => { $('[data-err]', m.el).textContent = ex.message; });
  },
  /** Setelah Ubah email: tanpa kode, pembeli cukup masuk Google dengan Gmail baru (pesan sama dengan AKSES_PINDAH di server) */
  hasilUbahEmail(r, v) {
    const url = (r.app_url || App.appUrl()).replace(/\/?$/, '/'), email = (r.baris && r.baris.email_pembeli) || v.email || '';
    const kirim = r.kirim && r.kirim !== '-' ? r.kirim : '', viaWa = /WA/.test(kirim);
    const pesan = 'Halo ' + (v.nama ? 'kak ' + v.nama : 'kak') + ', ini akses *MaterialKu* Anda ✅\n\nEmail: *' + email + '*\nLink: ' + url + '#aktivasi\n\n' +
      'Cara masuk: buka link, ketuk *Lanjutkan dengan Google*, pilih Gmail di atas, lalu isi nama toko.\n\nBerlaku selamanya, tanpa biaya bulanan.';
    const info = kirim ? 'Pesan akses sudah dikirim lewat <b>' + esc(kirim) + '</b>.' + (viaWa ? '' : ' WA otomatis butuh token Fonnte; kirim WA dengan tombol di bawah.') : 'Pesan belum dikirim ke pembeli; kirim dengan tombol di bawah.';
    const m = UI.modal({
      judul: viaWa ? 'Akses terkirim ke WA pembeli' : 'Email pembeli diubah', ukuran: 'sm',
      isi: '<div class="banner success small">' + ic('check') + '<div>Akses sekarang atas <b>' + esc(email || '-') + '</b>. ' + info + '</div></div>' +
        '<div class="field mt"><label>Pesan untuk pembeli</label><pre class="wa-pratinjau">' + esc(pesan) + '</pre></div>',
      kaki: (v.hp ? '<button class="btn' + (viaWa ? '' : ' success') + '" data-kirim>' + ic('wa') + 'Kirim lewat WA saya</button>' : '<button class="btn" data-sp>' + ic('copy') + 'Salin pesan</button>') + '<button class="btn primary" data-t>Selesai</button>'
    });
    const sp = $('[data-sp]', m.el); if (sp) sp.onclick = () => UI.salin(pesan);
    const kr = $('[data-kirim]', m.el); if (kr) kr.onclick = () => window.open('https://wa.me/' + hp62(v.hp) + '?text=' + encodeURIComponent(pesan), '_blank', 'noopener');
    $('[data-t]', m.el).onclick = () => m.tutup();
  },
  /** Pesan kode manual (sama dengan KODE_MANUAL di server) */
  pesanWa(kode, r, nama, email) {
    const url = (r.app_url || App.appUrl()).replace(/\/?$/, '/');
    return 'Halo ' + (nama ? 'kak ' + nama : 'kak') + ', ini akses *MaterialKu* Anda ✅\n\n' +
      'Email: *' + (email || '(Gmail Anda)') + '*\nKode akses: *' + kode + '*\nLink: ' + url + '#aktivasi=' + kode + '\n\n' +
      'Cara masuk: buka link, isi Gmail di atas dan nama toko, lalu ketuk *Aktifkan toko*. Berikutnya cukup ketuk *Lanjutkan dengan Google* memakai Gmail itu.\n\n' +
      'Berlaku selamanya. Satu kode untuk satu toko, jangan dibagikan.';
  },
  hasil(r, v) {
    const k = r.kode[0], terkirim = r.kirim && r.kirim !== '-';
    const m = UI.modal({
      judul: terkirim ? 'Kode terkirim ke pembeli' : 'Kode siap dikirim', ukuran: 'sm', wajib: !terkirim,
      isi: (terkirim ? '<div class="banner success small">' + ic('check') + '<div>Sistem sudah mengirim kode ini lewat <b>' + esc(r.kirim) + '</b>.' + (/Email/.test(r.kirim) ? ' Minta pembeli memeriksa folder Spam/Promosi bila email belum terlihat.' : '') + '</div></div>' :
        '<div class="banner small">' + ic('alert') + '<div>Kode utuh hanya tampil <b>sekali ini</b>. Salin atau kirim sekarang sebelum menutup jendela.</div></div>') +
        '<div class="kode-hasil mt"><div class="kd"><div style="min-width:0"><b>' + esc(k.kode) + '</b><div class="tiny muted">selamanya</div></div><button class="btn sm" data-sk title="Salin kode">' + ic('copy') + 'Salin</button></div></div>' +
        '<div class="field mt"><label>Pesan untuk pembeli</label><pre class="wa-pratinjau">' + esc(this.pesanWa(k.kode, r, v.nama, v.email)) + '</pre></div>',
      kaki: (v.wa ? '<button class="btn ' + (terkirim ? '' : 'success') + '" data-kirim>' + ic('wa') + 'Kirim lewat WA saya</button>' : '<button class="btn" data-sp>' + ic('copy') + 'Salin pesan</button>') + '<button class="btn primary" data-t>Selesai</button>'
    });
    $('[data-sk]', m.el).onclick = () => UI.salin(k.kode);
    const sp = $('[data-sp]', m.el); if (sp) sp.onclick = () => UI.salin(this.pesanWa(k.kode, r, v.nama, v.email));
    const kr = $('[data-kirim]', m.el); if (kr) kr.onclick = () => window.open('https://wa.me/' + hp62(v.wa) + '?text=' + encodeURIComponent(this.pesanWa(k.kode, r, v.nama, v.email)), '_blank', 'noopener');
    $('[data-t]', m.el).onclick = async () => { if (terkirim || await UI.konfirmasi('Sudah menyalin atau mengirim kodenya? Setelah ditutup, kode utuh tidak bisa dilihat lagi.', { ok: 'Sudah, tutup' })) m.tutup(); };
  }
};

/* ---------------- PENGGUNA ---------------- */
Hal['sa-user'] = {
  render(el) {
    el.innerHTML = '<div class="stack"><div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari nama, username, toko"></div><span class="grow"></span><button class="btn sm primary" data-baru>' + ic('plus') + 'Pengguna baru</button></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    let rows = [], q = '';
    const saya = (App.sesi && App.sesi.me && App.sesi.me.id) || '';
    const gambar = () => Tabel.render($('[data-tbl]', el), {
      kunci: 'sauser', baris: rows.filter(u => !q || (u.nama + ' ' + u.username + ' ' + u.nama_toko).toLowerCase().includes(q)), kosong: 'Belum ada pengguna', ikonKosong: 'users',
      kolom: [{ k: 'nama', label: 'Nama', f: u => '<b>' + esc(u.nama) + '</b><div class="tiny muted">@' + esc(u.username) + '</div>' }, { k: 'peran', label: 'Peran', f: u => '<span class="badge ' + (u.peran === 'SUPERADMIN' ? 'violet' : '') + '">' + (u.peran === 'SUPERADMIN' ? 'super admin' : 'owner') + '</span>' },
        { k: 'nama_toko', label: 'Toko', f: u => esc(u.nama_toko || '-') }, { k: 'login_terakhir', label: 'Login terakhir', cls: 'hide-mobile', f: u => u.login_terakhir ? F.tglJam(u.login_terakhir) : '<span class="muted">belum</span>' + (u.wajib_ganti ? ' <span class="badge warn">sandi sementara</span>' : '') },
        { k: 'aktif', label: 'Aktif', f: u => '<label class="switch"><input type="checkbox" data-ak="' + esc(u.id_user) + '" ' + (u.aktif ? 'checked' : '') + '><span></span></label>' },
        { k: 'x', label: '', f: u => '<div class="row gap-s" style="justify-content:flex-end"><button class="btn sm" data-rs="' + esc(u.id_user) + '" title="Reset sandi">' + ic('key') + '</button><button class="btn sm ghost" data-ed="' + esc(u.id_user) + '" title="Ubah">' + ic('edit') + '</button>' + (u.id_user === saya ? '' : '<button class="btn sm ghost danger-text" data-hp="' + esc(u.id_user) + '" title="Hapus pengguna">' + ic('trash') + '</button>') + '</div>' }],
      setelah: box => {
        $$('[data-ak]', box).forEach(c => c.onchange = async () => { try { await API.call('sa.user.aktif', { id_user: c.dataset.ak, aktif: c.checked }); UI.toast(c.checked ? 'Diaktifkan' : 'Dinonaktifkan', 'ok', 1500); } catch (e) { c.checked = !c.checked; UI.toast(e.message, 'bad'); } });
        $$('[data-rs]', box).forEach(b => b.onclick = async () => { const u = rows.find(x => x.id_user === b.dataset.rs); if (!(await UI.konfirmasi('Buat sandi sementara baru untuk <b>' + esc(u.nama) + '</b>? Sesi lamanya berakhir.'))) return; try { const r = await API.call('sa.user.reset', { id_user: u.id_user }); SA.infoAkun(r, u.nama, u.no_hp); muat(); } catch (e) { UI.toast(e.message, 'bad'); } });
        $$('[data-ed]', box).forEach(b => b.onclick = () => this.form(rows.find(x => x.id_user === b.dataset.ed), muat));
        $$('[data-hp]', box).forEach(b => b.onclick = () => this.hapus(rows.find(x => x.id_user === b.dataset.hp), rows, muat));
      }
    });
    const muat = () => Promise.all([API.call('sa.user.list', {}, { solo: true }), SA.daftarToko()]).then(([u]) => { rows = u; if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    $('[data-q]', el).oninput = debounce(e => { q = e.target.value.toLowerCase(); gambar(); }, 120);
    $('[data-baru]', el).onclick = () => this.form(null, muat);
    muat();
  },
  /** Hapus pengguna. Pengguna terakhir sebuah toko → toko & seluruh datanya ikut dihapus. Wajib ketik username. */
  hapus(u, rows, selesai) {
    const sisa = u.id_toko ? rows.filter(x => x.id_toko === u.id_toko && x.id_user !== u.id_user).length : 0;
    const tokoIkut = u.peran === 'OWNER' && u.id_toko && !sisa;
    const daftar = tokoIkut ? ['Akun <b>@' + esc(u.username) + '</b> beserta sandi dan sesi login-nya',
      'Toko <b>' + esc(u.nama_toko || '-') + '</b> dari daftar toko',
      'Spreadsheet data toko: barang, stok, penjualan, pembelian, pelanggan, supplier, hutang-piutang, kas, laporan',
      'Folder Drive toko: foto barang dan foto faktur pembelian',
      'Salinan cadangan harian toko ini',
      'Tagihan, pembayaran langganan, dan foto bukti transfernya',
      'Data pembeli pada riwayat kode akses (kodenya ditandai batal)',
      'Pesan WA/email yang masih antre untuk akun ini']
      : ['Akun <b>@' + esc(u.username) + '</b> beserta sandi dan sesi login-nya', 'Pesan WA/email yang masih antre untuk akun ini'];
    const catatan = tokoIkut ? 'Berkas Drive dipindah ke Sampah Google Drive dan terhapus permanen otomatis setelah 30 hari. Sebelum itu masih bisa dipulihkan dari Sampah, tetapi akun dan toko di aplikasi tidak kembali.'
      : u.id_toko ? 'Toko <b>' + esc(u.nama_toko || '-') + '</b> tidak ikut dihapus karena masih dipakai ' + sisa + ' pengguna lain.' : 'Akun ini tidak terhubung ke toko.';
    const m = UI.modal({
      judul: 'Hapus pengguna', ukuran: 'sm',
      isi: '<div class="stack"><div class="banner danger small">' + ic('alert') + '<div><b>Tidak bisa dibatalkan.</b> Yang akan dihapus:</div></div>' +
        '<ul class="small" style="margin:0;padding-left:20px;line-height:1.7">' + daftar.map(x => '<li>' + x + '</li>').join('') + '</ul>' +
        '<div class="small muted">' + catatan + ' Catatan log sistem tetap disimpan untuk jejak audit.</div>' +
        '<div class="field"><label>Ketik <b>' + esc(u.username) + '</b> untuk konfirmasi</label><input class="inp" data-k autocomplete="off" autocapitalize="none" spellcheck="false"></div></div>',
      kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn danger" data-ok disabled>' + ic('trash') + 'Hapus permanen</button>'
    });
    const inp = $('[data-k]', m.el), ok = $('[data-ok]', m.el);
    inp.oninput = () => ok.disabled = inp.value.trim().toLowerCase() !== String(u.username).toLowerCase();
    $('[data-t]', m.el).onclick = () => m.tutup();
    ok.onclick = () => UI.sibuk(ok, async () => {
      const r = await API.call('sa.user.hapus', { id_user: u.id_user, konfirmasi: inp.value.trim() });
      m.tutup();
      API.lupakan('sa.');
      if (r.toko) SA.toko = [];
      UI.toast(r.toko ? 'Pengguna dan toko ' + r.toko + ' dihapus' : 'Pengguna dihapus', 'ok', 4000);
      selesai && selesai();
    });
    setTimeout(() => inp.focus(), 60);
  },
  form(u, selesai) {
    const baru = !u; u = u || { peran: 'OWNER' };
    const m = UI.modal({
      judul: baru ? 'Pengguna baru' : esc(u.nama), ukuran: 'sm',
      isi: '<form class="stack" data-f><div class="field"><label>Peran</label><select class="inp" name="peran" ' + (baru ? '' : 'disabled') + '><option value="OWNER">Owner (pemilik toko)</option><option value="SUPERADMIN">Super admin</option></select></div>' +
        '<div class="field" data-tk><label>Toko</label><select class="inp" name="id_toko">' + SA.opsiToko(u.id_toko, '— pilih toko —') + '</select></div>' +
        '<div class="field"><label>Username</label><input class="inp" name="username" autocapitalize="none" value="' + esc(u.username || '') + '" ' + (baru ? 'required' : 'readonly') + '></div>' +
        '<div class="field"><label>Nama</label><input class="inp" name="nama" value="' + esc(u.nama || '') + '"></div><div class="field"><label>No. WA</label><input class="inp" name="no_hp" inputmode="tel" value="' + esc(F.hp(u.no_hp || '')) + '"></div>' +
        '<div class="field"><label>Email</label><input class="inp" name="email" type="email" value="' + esc(u.email || '') + '"></div>' + (baru ? '<label class="check"><input type="checkbox" name="kirimWa" checked> Kirim info akun ke WA otomatis</label>' : '') + '</form>',
      kaki: '<button class="btn primary" data-s>' + ic('check') + 'Simpan</button>'
    });
    const f = $('[data-f]', m.el);
    f.peran.value = u.peran;
    const tk = () => $('[data-tk]', m.el).style.display = f.peran.value === 'OWNER' ? '' : 'none';
    f.peran.onchange = tk; tk();
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      if (!f.reportValidity()) return;
      const d = Object.fromEntries(new FormData(f)); d.id_user = u.id_user; d.peran = f.peran.value; d.kirimWa = baru ? !!f.kirimWa.checked : false; d.username = String(d.username || u.username).trim().toLowerCase();
      const r = await API.call('sa.user.simpan', d);
      m.tutup(); UI.toast('Pengguna disimpan', 'ok'); selesai && selesai();
      if (r.sandi) SA.infoAkun({ username: r.user.username, sandi: r.sandi }, r.user.nama, d.no_hp);
    });
  }
};

/* ---------------- TAGIHAN LANGGANAN ---------------- */
Hal['sa-tagihan'] = {
  judul: 'Tagihan langganan',
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'verifikasi';
    Tab.bar($('[data-tabs]', el), [['verifikasi', 'Verifikasi bukti'], ['tagihan', 'Daftar tagihan'], ['terbit', 'Terbitkan'], ['potongan', 'Potongan'], ['reminder', 'Pengingat']], tab, t => this[t]($('[data-isi]', el)));
    SA.daftarToko().catch(() => { }).finally(() => this[tab]($('[data-isi]', el)));
  },
  verifikasi(el) {
    el.innerHTML = UI.skel(3, 140);
    API.call('sa.tagihan.pending', {}, { solo: true }).then(rows => {
      el.innerHTML = rows.length ? '<div class="grid g2">' + rows.map((g, i) => '<div class="card stack"><div class="row between"><div><b>' + esc(g.nama_toko) + '</b><div class="small muted">' + F.tglJam(g.tgl_bayar) + ' · ' + esc(String(g.metode || '').toLowerCase()) + (g.no_ref ? ' · ref ' + esc(g.no_ref) : '') + '</div></div><b style="font-size:18px">' + F.rp(g.total) + '</b></div>' +
        (g.bukti_thumb ? '<a href="' + esc(g.bukti_url) + '" target="_blank" rel="noopener"><img src="' + esc(g.bukti_thumb) + '" alt="Bukti transfer" loading="lazy" referrerpolicy="no-referrer" style="width:100%;max-height:260px;object-fit:contain;background:var(--line-2);border-radius:12px"></a>' : '') +
        '<div class="small">' + g.tagihan.map(t => esc(t.nama_tagihan) + ' — ' + F.rp(t.jumlah)).join('<br>') + '</div>' + (g.catatan ? '<div class="small muted">Catatan: ' + esc(g.catatan) + '</div>' : '') +
        '<div class="row gap-s"><button class="btn ghost danger-text" data-tolak="' + i + '">' + ic('x') + 'Tolak</button><span class="grow"></span><button class="btn success" data-terima="' + i + '">' + ic('check') + 'Terima & terbitkan kwitansi</button></div></div>').join('') + '</div>' : UI.kosong('Tidak ada bukti yang menunggu verifikasi', 'check');
      const v = async (g, terima, catatan) => { try { const r = await API.call('sa.tagihan.verifikasi', { grup: g.grup, terima, catatan }); UI.toast(terima ? 'Diterima' + (r && r.no_kwitansi ? ' · ' + r.no_kwitansi : '') : 'Ditolak', 'ok', 4000); API.lupakan('sa.'); this.verifikasi(el); } catch (e) { UI.toast(e.message, 'bad'); } };
      $$('[data-terima]', el).forEach(b => b.onclick = () => UI.sibuk(b, () => v(rows[+b.dataset.terima], true, '')));
      $$('[data-tolak]', el).forEach(b => b.onclick = async () => { const c = await UI.tanya('Tolak bukti pembayaran', { label: 'Alasan (dikirim ke toko)', area: true, wajib: true, bahaya: true, ok: 'Tolak' }); if (c !== null) v(rows[+b.dataset.tolak], false, c); });
    }).catch(e => { el.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  tagihan(el) {
    el.innerHTML = '<div class="stack"><div class="toolbar"><select class="inp sm" data-tk aria-label="Filter toko" style="width:auto">' + SA.opsiToko('', 'Semua toko') + '</select><input type="month" class="inp sm" data-per style="width:170px"><select class="inp sm" data-st aria-label="Filter status" style="width:auto"><option value="">Semua status</option>' + ['BELUM_BAYAR', 'TERLAMBAT', 'MENUNGGU', 'LUNAS', 'GRATIS', 'BATAL'].map(s => '<option value="' + s + '">' + s.replace('_', ' ').toLowerCase() + '</option>').join('') + '</select><span class="grow"></span><button class="btn sm" data-xl>' + ic('download') + 'Excel</button></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    let rows = [];
    const muat = () => { $('[data-tbl]', el).innerHTML = UI.skel(6); API.call('sa.tagihan.list', { id_toko: $('[data-tk]', el).value, periode: $('[data-per]', el).value, status: $('[data-st]', el).value }, { solo: true }).then(r => { rows = r; gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); }); };
    const gambar = () => Tabel.render($('[data-tbl]', el), {
      kunci: 'satg', baris: rows, kosong: 'Tidak ada tagihan', ikonKosong: 'receipt',
      kolom: [{ k: 'nama_toko', label: 'Toko' }, { k: 'nama_tagihan', label: 'Tagihan' }, { k: 'jatuh_tempo', label: 'Jatuh tempo', f: t => F.tgl(t.jatuh_tempo) }, { k: 'jumlah', label: 'Jumlah', r: 1, f: t => F.rp(t.jumlah) + (t.potongan ? '<div class="tiny muted">asal ' + F.rp(t.jumlah_asal) + '</div>' : '') }, { k: 'status', label: 'Status', f: t => UI.badgeStatus(t.status) },
        { k: 'x', label: '', f: t => ['BELUM_BAYAR', 'TERLAMBAT', 'GRATIS'].includes(t.status) ? '<div class="row gap-s" style="justify-content:flex-end"><button class="btn sm" data-ub="' + esc(t.id_tagihan) + '" title="Ubah nominal">' + ic('edit') + '</button><button class="btn sm ghost" data-bt="' + esc(t.id_tagihan) + '" title="Batalkan">' + ic('x') + '</button></div>' : '' }],
      setelah: box => {
        $$('[data-ub]', box).forEach(b => b.onclick = async () => { const t = rows.find(x => x.id_tagihan === b.dataset.ub); const v = await UI.tanya('Ubah nominal ' + t.nama_tagihan, { label: 'Jumlah baru (Rp)', nilai: String(t.jumlah), tipe: 'number' }); if (v === null) return; const a = await UI.tanya('Alasan perubahan', { area: true, wajib: true }); if (a === null) return; try { await API.call('sa.tagihan.ubah', { id_tagihan: t.id_tagihan, jumlah: num(v), alasan: a }); UI.toast('Nominal diubah', 'ok'); muat(); } catch (e) { UI.toast(e.message, 'bad'); } });
        $$('[data-bt]', box).forEach(b => b.onclick = async () => { const a = await UI.tanya('Batalkan tagihan', { label: 'Alasan', area: true, wajib: true, bahaya: true, ok: 'Batalkan' }); if (a === null) return; try { await API.call('sa.tagihan.batal', { id_tagihan: b.dataset.bt, alasan: a }); UI.toast('Tagihan dibatalkan', 'ok'); muat(); } catch (e) { UI.toast(e.message, 'bad'); } });
      }
    });
    $$('[data-tk],[data-per],[data-st]', el).forEach(i => i.onchange = muat);
    $('[data-xl]', el).onclick = e => UI.sibuk(e.currentTarget, () => Ekspor.excel('Tagihan langganan ' + hariIni(), [{ nama: 'Tagihan', baris: rows, kolom: [{ k: 'nama_toko', label: 'Toko', w: 24 }, { k: 'periode', label: 'Periode' }, { k: 'nama_tagihan', label: 'Tagihan', w: 28 }, { k: 'jumlah_asal', label: 'Jumlah asal' }, { k: 'potongan', label: 'Potongan' }, { k: 'jumlah', label: 'Jumlah' }, { k: 'jatuh_tempo', label: 'Jatuh tempo' }, { k: 'status', label: 'Status' }, { k: 'tgl_lunas', label: 'Tgl lunas' }] }]));
    muat();
  },
  terbit(el) {
    const bln = []; const d = new Date(); d.setDate(1);
    for (let i = -1; i < 12; i++) { const x = new Date(d.getFullYear(), d.getMonth() + i, 1); bln.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); }
    const pilihP = new Set([bln[2]]), pilihT = new Set();
    el.innerHTML = '<div class="grid g2 g-1m" style="align-items:start"><div class="card stack"><div class="card-title">' + ic('calendar') + '1. Pilih bulan</div><div class="quick" data-p>' + bln.map(p => '<button data-v="' + p + '">' + F.periode(p) + '</button>').join('') + '</div>' +
      '<div class="small muted">Tiap bulan menjadi tagihan terpisah, jadi toko bisa membayar per bulan atau sekaligus.</div></div>' +
      '<div class="card stack"><div class="card-title">' + ic('store') + '2. Pilih toko</div><label class="check"><input type="checkbox" data-semua checked> Semua toko (kecuali nonaktif)</label><div class="list" data-tl style="max-height:280px;overflow:auto;display:none">' + SA.toko.map(t => '<label class="li click"><input type="checkbox" data-t="' + esc(t.id_toko) + '"><div class="grow"><div class="ttl">' + esc(t.nama) + '</div><div class="meta">' + F.rp(t.harga_bulanan) + ' · ' + t.status.toLowerCase() + '</div></div></label>').join('') + '</div>' +
      '<div class="row gap-s"><button class="btn" data-cek>' + ic('eye') + 'Pratinjau</button><button class="btn primary" data-go>' + ic('send') + 'Terbitkan</button></div><div data-hasil></div></div></div>';
    const gp = () => $$('[data-v]', el).forEach(b => b.classList.toggle('on', pilihP.has(b.dataset.v)));
    $$('[data-v]', el).forEach(b => b.onclick = () => { pilihP.has(b.dataset.v) ? pilihP.delete(b.dataset.v) : pilihP.add(b.dataset.v); gp(); });
    gp();
    $('[data-semua]', el).onchange = e => $('[data-tl]', el).style.display = e.target.checked ? 'none' : '';
    $$('[data-t]', el).forEach(c => c.onchange = () => c.checked ? pilihT.add(c.dataset.t) : pilihT.delete(c.dataset.t));
    const data = dry => ({ periode: Array.from(pilihP).sort(), semua: $('[data-semua]', el).checked, id_toko: Array.from(pilihT), dryRun: dry });
    $('[data-cek]', el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const r = await API.call('sa.tagihan.terbit', data(true));
      $('[data-hasil]', el).innerHTML = '<div class="banner info small">' + ic('eye') + '<div><b>' + r.akanTerbit + ' tagihan</b> akan terbit, ' + r.dilewati + ' dilewati (sudah ada / toko nonaktif).' + (r.contoh.length ? '<br>' + r.contoh.map(t => esc(t.nama_toko) + ' · ' + esc(F.periode(t.periode)) + ' · ' + F.rp(t.jumlah)).join('<br>') : '') + '</div></div>';
    });
    $('[data-go]', el).onclick = async e => {
      if (!pilihP.size) return UI.toast('Pilih minimal satu bulan', 'warn');
      if (!(await UI.konfirmasi('Terbitkan tagihan ' + Array.from(pilihP).sort().map(F.periode).join(', ') + ' untuk ' + ($('[data-semua]', el).checked ? 'semua toko' : pilihT.size + ' toko') + '? Toko akan menerima notifikasi WA.'))) return;
      UI.sibuk(e.target.closest('button'), async () => { const r = await API.call('sa.tagihan.terbit', data(false)); $('[data-hasil]', el).innerHTML = '<div class="banner info small" style="background:var(--success-soft)">' + ic('check') + '<div><b>' + r.diterbitkan + ' tagihan diterbitkan</b>, ' + r.dilewati + ' dilewati.</div></div>'; API.lupakan('sa.'); });
    };
  },
  potongan(el) {
    el.innerHTML = '<div class="grid g3 g-1m" style="align-items:start"><div class="card span2"><div class="card-title">' + ic('percent') + 'Potongan aktif</div><div data-tbl>' + UI.skel(4) + '</div></div>' +
      '<form class="card stack" data-f><div class="card-title">' + ic('plus') + 'Potongan baru</div><div class="field"><label>Toko</label><select class="inp" name="id_toko" required>' + SA.opsiToko('', '— pilih —') + '</select></div>' +
      '<div class="field"><label>Tipe</label><select class="inp" name="tipe"><option value="PERSEN">Persen (%)</option><option value="NOMINAL">Nominal (Rp)</option><option value="GRATIS">Gratis</option></select></div><div class="field"><label>Nilai</label><input class="inp num" name="nilai" inputmode="numeric"></div>' +
      '<div class="fgrid"><div class="field"><label>Mulai periode</label><input class="inp" type="month" name="mulai"></div><div class="field"><label>Sampai periode</label><input class="inp" type="month" name="sampai"></div></div>' +
      '<div class="field"><label>Alasan</label><input class="inp" name="alasan" placeholder="mis. promo toko pertama"></div><button class="btn primary" data-s>' + ic('check') + 'Simpan</button><div class="small muted">Berlaku saat tagihan diterbitkan. Tagihan yang sudah terbit tidak berubah.</div></form></div>';
    const muat = () => API.call('sa.potongan.list', {}, { solo: true }).then(rows => Tabel.render($('[data-tbl]', el), {
      kunci: 'sapot', baris: rows.filter(r => String(r.aktif) !== '0'), kosong: 'Belum ada potongan', ikonKosong: 'percent',
      kolom: [{ k: 'nama_toko', label: 'Toko' }, { k: 'tipe', label: 'Potongan', f: r => r.tipe === 'GRATIS' ? 'Gratis' : r.tipe === 'PERSEN' ? r.nilai + '%' : F.rp(r.nilai) }, { k: 'mulai', label: 'Periode', f: r => esc((r.mulai ? F.periode(r.mulai) : 'awal') + ' – ' + (r.sampai ? F.periode(r.sampai) : 'seterusnya')) }, { k: 'alasan', label: 'Alasan' }, { k: 'x', label: '', f: r => '<button class="btn sm ghost" data-h="' + esc(r.id_potongan) + '">' + ic('trash') + '</button>' }],
      setelah: box => $$('[data-h]', box).forEach(b => b.onclick = async () => { if (!(await UI.konfirmasi('Hapus potongan ini?', { bahaya: true }))) return; try { await API.call('sa.potongan.hapus', { id_potongan: b.dataset.h }); muat(); } catch (e) { UI.toast(e.message, 'bad'); } })
    })).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    const f = $('[data-f]', el);
    f.onsubmit = e => { e.preventDefault(); UI.sibuk($('[data-s]', f), async () => { await API.call('sa.potongan.simpan', Object.assign(Object.fromEntries(new FormData(f)), { nilai: num(f.nilai.value) })); f.reset(); UI.toast('Potongan disimpan', 'ok'); muat(); }); };
    muat();
  },
  reminder(el) {
    el.innerHTML = '<div class="card stack" style="max-width:720px"><div class="card-title">' + ic('bell') + 'Pengingat tagihan (H-3 & hari jatuh tempo)</div><div class="small muted">Berjalan otomatis setiap pagi. Satu pesan per toko per jenis pengingat, tidak pernah dikirim dua kali.</div><div class="row gap-s"><button class="btn" data-p>' + ic('eye') + 'Pratinjau hari ini</button><button class="btn primary" data-k>' + ic('send') + 'Kirim sekarang</button></div><div data-h></div></div>';
    const run = (preview, b) => UI.sibuk(b, async () => { const r = await API.call('sa.reminder.jalankan', { preview }); $('[data-h]', el).innerHTML = r.jumlahToko ? '<div class="list">' + r.daftar.map(x => '<div class="li"><div class="grow"><div class="ttl">' + esc(x.toko) + '</div><div class="meta">' + (x.jenis === 'H3' ? '3 hari sebelum jatuh tempo' : 'hari jatuh tempo') + ' · ' + x.tagihan + ' tagihan</div></div>' + (preview ? '' : '<span class="badge ok">diantrekan</span>') + '</div>').join('') + '</div>' : UI.kosong('Tidak ada pengingat untuk hari ini', 'check'); });
    $('[data-p]', el).onclick = e => run(true, e.currentTarget);
    $('[data-k]', el).onclick = e => run(false, e.currentTarget);
  }
};

/* ---------------- NOTIFIKASI ---------------- */
Hal['sa-notif'] = {
  render(el) {
    el.innerHTML = '<div class="grid g3 g-1m" style="align-items:start"><div class="card span2"><div class="card-title">' + ic('bell') + 'Antrean notifikasi<span class="more"><select class="inp sm" data-st aria-label="Filter status"><option value="">Semua</option><option value="ANTRI">Antre</option><option value="TERKIRIM">Terkirim</option><option value="GAGAL">Gagal</option></select></span></div><div data-tbl>' + UI.skel(6) + '</div></div>' +
      '<div class="stack"><form class="card stack" data-tes><div class="card-title">' + ic('send') + 'Tes kirim WA</div><div class="field"><label>Nomor tujuan</label><input class="inp" name="no_hp" inputmode="tel" placeholder="kosong = WA admin"></div><button class="btn" data-s>' + ic('wa') + 'Kirim tes</button><div class="small" data-hasil></div></form>' +
      '<form class="card stack" data-pg><div class="card-title">' + ic('users') + 'Pengumuman ke semua toko</div><div class="field"><label>Sasaran</label><select class="inp" name="sasaran"><option value="aktif">Toko aktif & uji coba</option><option value="semua">Semua kecuali nonaktif</option></select></div><div class="field"><label>Pesan</label><textarea class="inp" name="pesan" rows="5" placeholder="mis. Pemeliharaan server Minggu pukul 22.00"></textarea></div><button class="btn primary" data-s>' + ic('send') + 'Kirim pengumuman</button><div class="small muted">Dikirim bertahap dengan jeda acak agar nomor WA aman.</div></form></div></div>';
    const muat = () => { $('[data-tbl]', el).innerHTML = UI.skel(6); API.call('sa.notif.list', { status: $('[data-st]', el).value }, { solo: true }).then(rows => Tabel.render($('[data-tbl]', el), {
      kunci: 'sanotif', baris: rows, kosong: 'Antrean kosong', ikonKosong: 'bell',
      kolom: [{ k: 'dibuat', label: 'Waktu', f: r => F.tglJam(r.dibuat) }, { k: 'event', label: 'Kejadian', f: r => '<span class="badge">' + esc(String(r.event).replace(/_/g, ' ').toLowerCase()) + '</span>' }, { k: 'tujuan', label: 'Tujuan', f: r => (r.kanal === 'WA' ? ic('wa', 'sm') : ic('send', 'sm')) + ' ' + esc(r.nama || '') + '<div class="tiny muted">' + esc(r.tujuan) + '</div>' },
        { k: 'status', label: 'Status', f: r => UI.badgeStatus(r.status) + (r.percobaan > 1 ? ' <span class="tiny muted">×' + r.percobaan + '</span>' : '') }, { k: 'respon', label: 'Respon', cls: 'hide-mobile', f: r => '<span class="tiny muted">' + esc(r.respon || '') + '</span>' }]
    })).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); }); };
    $('[data-st]', el).onchange = muat;
    const t = $('[data-tes]', el);
    t.onsubmit = e => { e.preventDefault(); UI.sibuk($('[data-s]', t), async () => { const r = await API.call('sa.notif.tes', { no_hp: t.no_hp.value }); $('[data-hasil]', t).innerHTML = r.ok ? '<span class="up">Terkirim ✓</span>' : '<span class="danger-text">Gagal: ' + esc(String(r.respon || '').slice(0, 200)) + '</span>'; }); };
    const p = $('[data-pg]', el);
    p.onsubmit = async e => { e.preventDefault(); if (!(await UI.konfirmasi('Kirim pengumuman ke ' + (p.sasaran.value === 'aktif' ? 'semua toko aktif' : 'semua toko') + '?'))) return; UI.sibuk($('[data-s]', p), async () => { const r = await API.call('sa.notif.pengumuman', { pesan: p.pesan.value, sasaran: p.sasaran.value }); UI.toast(r.jumlah + ' pesan masuk antrean', 'ok'); p.pesan.value = ''; muat(); }); };
    muat();
  }
};

/* ---------------- MIGRASI DATA ---------------- */
Hal['sa-migrasi'] = {
  judul: 'Migrasi data',
  render(el) {
    let peta = {}, hasil = null;
    el.innerHTML = '<div class="stack"><div class="banner info">' + ic('shield') + '<div>Spreadsheet lama <b>hanya dibaca</b>, tidak pernah diubah. Data dicocokkan berdasarkan nama kolom dan aman dijalankan berulang (upsert), jadi bisa dipakai untuk sinkron terakhir sebelum toko pindah ke MaterialKu.</div></div>' +
      '<div class="card stack"><div class="fgrid"><div class="field full"><label>Spreadsheet sumber (URL atau ID, di akun Google yang sama)</label><input class="inp" data-src placeholder="https://docs.google.com/spreadsheets/d/…"></div>' +
      '<div class="field"><label>Toko tujuan</label><select class="inp" data-tk></select></div><div class="field"><label>Jenis data</label><select class="inp" data-j><option value="barang">Barang & stok</option><option value="pelanggan">Pelanggan</option><option value="supplier">Supplier</option></select></div>' +
      '<div class="field"><label>Sheet</label><select class="inp" data-sh><option value="">(sheet pertama)</option></select></div></div>' +
      '<div class="row gap-s"><button class="btn" data-pindai>' + ic('eye') + 'Pindai (tanpa menyimpan)</button><button class="btn primary" data-go disabled>' + ic('upload') + 'Jalankan migrasi</button></div></div><div data-out></div>' +
      '<div class="card stack"><div class="card-title">' + ic('layers') + 'Pembaruan struktur database</div><div class="small muted">Setelah memperbarui kode backend, jalankan ini untuk menambah sheet/kolom baru ke semua spreadsheet toko. Data lama tidak disentuh.</div><button class="btn" data-skema style="align-self:flex-start">' + ic('refresh') + 'Perbarui struktur semua toko</button><div data-sk></div></div></div>';
    SA.daftarToko().then(() => { $('[data-tk]', el).innerHTML = SA.opsiToko('', '— pilih toko —'); }).catch(e => UI.toast(e.message, 'bad'));
    const body = () => ({ sumber: $('[data-src]', el).value.trim(), id_toko: $('[data-tk]', el).value, jenis: $('[data-j]', el).value, sheet: $('[data-sh]', el).value, peta });
    const gambar = () => {
      const r = hasil, h = r.hasil;
      $('[data-sh]', el).innerHTML = r.sheets.map(s => '<option ' + (s === r.sheet ? 'selected' : '') + '>' + esc(s) + '</option>').join('');
      $('[data-out]', el).innerHTML = '<div class="card stack"><div class="card-title">' + ic('sliders') + 'Pencocokan kolom · ' + r.jumlahSumber + ' baris di "' + esc(r.sheet) + '"</div><div class="grid g4">' +
        r.kolomTarget.map(k => '<div class="field"><label>' + k + '</label><select class="inp sm" data-pk="' + k + '"><option value="">— lewati —</option>' + r.headers.map(x => '<option ' + (peta[k] === x ? 'selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></div>').join('') + '</div>' +
        '<div class="banner info small">' + ic('eye') + '<div><b>Hasil pindai:</b> ' + h.ditambah + ' baru, ' + h.diperbarui + ' diperbarui, ' + h.dilewati + ' dilewati.' + (h.error.length ? '<br>' + h.error.slice(0, 10).map(esc).join('<br>') : '') + '</div></div>' +
        (h.contoh.length ? '<div class="small muted">Contoh baris baru: ' + h.contoh.slice(0, 3).map(c => esc(c.nama || c.kode || '')).join(', ') + '</div>' : '') + '<div class="small muted">Ubah pencocokan lalu klik Pindai lagi untuk melihat hasil baru.</div></div>';
      $$('[data-pk]', el).forEach(s => s.onchange = () => { if (s.value) peta[s.dataset.pk] = s.value; else delete peta[s.dataset.pk]; });
      $('[data-go]', el).disabled = false;
    };
    $('[data-j]', el).onchange = () => { peta = {}; $('[data-go]', el).disabled = true; };
    $('[data-src]', el).onchange = () => { peta = {}; $('[data-sh]', el).innerHTML = '<option value="">(sheet pertama)</option>'; $('[data-go]', el).disabled = true; };
    $('[data-pindai]', el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      const b = body(); if (!b.sumber || !b.id_toko) throw new Error('Isi spreadsheet sumber dan pilih toko tujuan');
      hasil = await API.call('sa.migrasi.pindai', b, { solo: true }); peta = hasil.peta || {}; gambar();
    });
    $('[data-go]', el).onclick = async e => {
      if (!(await UI.konfirmasi('Jalankan migrasi <b>' + $('[data-j]', el).selectedOptions[0].text + '</b> ke toko <b>' + esc($('[data-tk]', el).selectedOptions[0].text) + '</b>?'))) return;
      UI.sibuk(e.target.closest('button'), async () => { const r = await API.call('sa.migrasi.jalankan', body()); UI.toast('Migrasi selesai: ' + r.ditambah + ' baru, ' + r.diperbarui + ' diperbarui', 'ok', 6000); $('[data-out]', el).insertAdjacentHTML('afterbegin', '<div class="banner info" style="background:var(--success-soft)">' + ic('check') + '<div><b>Migrasi selesai.</b> ' + r.ditambah + ' baru, ' + r.diperbarui + ' diperbarui, ' + r.dilewati + ' dilewati.</div></div>'); });
    };
    $('[data-skema]', el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      let mulai = 0, semua = [];
      for (let i = 0; i < 20; i++) { const r = await API.call('sa.skema.upgrade', { mulai }); semua = semua.concat(r.hasil); if (r.selesai) break; mulai = r.lanjut; }
      $('[data-sk]', el).innerHTML = '<div class="list">' + semua.map(h => '<div class="li"><div class="grow"><div class="ttl">' + esc(h.toko) + '</div><div class="meta">' + (h.error ? '<span class="danger-text">' + esc(h.error) + '</span>' : 'sheet baru: ' + (h.sheetBaru || []).length + ' · kolom baru: ' + (h.kolomBaru || []).length) + '</div></div></div>').join('') + '</div>';
    });
  }
};

/* ---------------- PENGATURAN SISTEM ---------------- */
Hal['sa-setting'] = {
  judul: 'Pengaturan sistem',
  render(el) {
    el.innerHTML = UI.skel(6);
    API.call('sa.setting.get', {}, { solo: true }).then(d => this.gambar(el, d)).catch(e => { el.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  gambar(el, d) {
    // Model jual putus: setelan & kejadian tagihan bulanan disembunyikan (nilainya tetap tersimpan, tidak dipakai)
    const lewati = ['NOTIF_MATRIKS', 'NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF', 'TERBIT_OTOMATIS', 'REKENING', 'HARGA_BULANAN', 'MASA_UJI_HARI', 'MASA_TENGGANG_HARI', 'HARI_JATUH_TEMPO'];
    const evTagihan = ['TAGIHAN_TERBIT', 'TAGIHAN_PENGINGAT', 'PEMBAYARAN_STATUS', 'BUKTI_MASUK'];
    el.innerHTML = '<div class="grid g2 g-1m" style="align-items:start"><form class="card stack" data-f><div class="card-title">' + ic('settings') + 'Pengaturan umum</div>' +
      d.daftar.filter(x => !lewati.includes(x.kunci)).map(x => '<div class="field"><label>' + esc(x.kunci.replace(/_/g, ' ').toLowerCase()) + '</label>' + (x.kunci === 'REKENING' ? '<textarea class="inp" rows="3" name="' + x.kunci + '">' + esc(d.nilai[x.kunci] || '') + '</textarea>' : '<input class="inp" name="' + x.kunci + '" value="' + esc(d.nilai[x.kunci] || '') + '">') + '<div class="hint">' + esc(x.keterangan) + '</div></div>').join('') +
      '<div class="card-title mt">' + ic('bell') + 'Notifikasi</div><label class="check"><input type="checkbox" name="NOTIF_WA_AKTIF" ' + (d.nilai.NOTIF_WA_AKTIF !== '0' ? 'checked' : '') + '> WhatsApp aktif</label><label class="check"><input type="checkbox" name="NOTIF_EMAIL_AKTIF" ' + (d.nilai.NOTIF_EMAIL_AKTIF !== '0' ? 'checked' : '') + '> Email aktif (sisa kuota hari ini: ' + d.info.emailSisa + ')</label>' +
      '<div class="tbl-wrap" tabindex="0"><table class="tbl"><thead><tr><th>Kejadian</th><th class="r">WA</th><th class="r">Email</th></tr></thead><tbody>' + d.events.filter(ev => !evTagihan.includes(ev.kode)).map(ev => '<tr><td>' + esc(ev.label) + '</td><td class="r"><input type="checkbox" data-ev="' + ev.kode + '" data-k="wa" ' + (ev.wa ? 'checked' : '') + '></td><td class="r"><input type="checkbox" data-ev="' + ev.kode + '" data-k="email" ' + (ev.email ? 'checked' : '') + '></td></tr>').join('') + '</tbody></table></div>' +
      '<button class="btn primary" data-s style="align-self:flex-start">' + ic('check') + 'Simpan pengaturan</button></form>' +
      '<div class="stack"><form class="card stack" data-r><div class="card-title">' + ic('lock') + 'Rahasia (Script Properties)</div>' +
      d.rahasia.map(r => '<div class="field"><label>' + esc(r.kunci) + ' ' + (r.ada ? '<span class="badge ok">tersimpan</span>' : '<span class="badge warn">belum diisi</span>') + '</label><input class="inp" name="' + r.kunci + '" type="password" autocomplete="off" placeholder="' + esc(r.ada ? r.samaran + ' (kosongkan = tidak diubah)' : 'tempel token di sini') + '"><div class="hint">Disimpan di Script Properties server, tidak pernah dikirim balik ke browser. Ketik __HAPUS__ untuk menghapus.</div></div>').join('') +
      '<div class="hint">FONNTE_TOKEN dipakai untuk pesan akses ke pembeli, pengumuman, dan pemberitahuan ke Anda. Notifikasi harian toko (ringkasan, stok, jatuh tempo) memakai Fonnte milik toko masing-masing, diisi pemilik di Pengaturan → Notifikasi WA.</div>' +
      '<button class="btn" data-s style="align-self:flex-start">' + ic('key') + 'Simpan rahasia</button></form>' +
      '<div class="card stack"><div class="card-title">' + ic('info') + 'Info sistem</div><div class="sum"><div class="r"><span class="muted">Versi backend</span><b>' + esc(d.info.versi) + '</b></div><div class="r"><span class="muted">Versi frontend</span><b>' + esc(window.APP_VERSI || '') + '</b></div></div>' +
      '<div class="row wrap gap-s">' + (d.info.master ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(d.info.master) + '">' + ic('link') + 'Spreadsheet master</a>' : '') + (d.info.folder ? '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(d.info.folder) + '">' + ic('link') + 'Folder Drive</a>' : '') + '</div></div></div></div>';
    const f = $('[data-f]', el);
    f.onsubmit = e => {
      e.preventDefault();
      const nilai = Object.fromEntries(new FormData(f));
      ['NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF'].forEach(k => nilai[k] = f[k].checked ? '1' : '0');
      nilai.TERBIT_OTOMATIS = '0';
      const matriks = {}; $$('[data-ev]', f).forEach(c => { (matriks[c.dataset.ev] = matriks[c.dataset.ev] || {})[c.dataset.k] = c.checked; });
      UI.sibuk($('[data-s]', f), async () => { await API.call('sa.setting.simpan', { nilai, matriks }); UI.toast('Pengaturan sistem disimpan', 'ok'); });
    };
    const r = $('[data-r]', el);
    r.onsubmit = e => {
      e.preventDefault();
      const d2 = Object.fromEntries(new FormData(r)); Object.keys(d2).forEach(k => { if (!d2[k]) delete d2[k]; });
      if (!Object.keys(d2).length) return UI.toast('Tidak ada yang diubah', 'warn');
      UI.sibuk($('[data-s]', r), async () => { await API.call('sa.rahasia.simpan', d2); UI.toast('Rahasia disimpan', 'ok'); this.render(el); });
    };
  }
};
window.SA = SA;
