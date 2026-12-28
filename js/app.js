/* MaterialKu — kerangka aplikasi: login, router, shell, banner langganan, antrean nota */
'use strict';
const Hal = {};
const MENU = {
  OWNER: [
    ['dashboard', 'Beranda', 'home'], ['kasir', 'Kasir', 'cart'], ['penjualan', 'Penjualan', 'receipt'], ['barang', 'Barang & Stok', 'box'],
    ['pembelian', 'Pembelian', 'truck'], ['hutang', 'Hutang Piutang', 'wallet'], ['kontak', 'Pelanggan & Supplier', 'users'],
    ['keuangan', 'Kas & Pengeluaran', 'cash'], ['laporan', 'Laporan', 'chart'], ['-'], ['langganan', 'Langganan', 'card'], ['pengaturan', 'Pengaturan', 'settings']
  ],
  SUPERADMIN: [
    ['sa-dashboard', 'Dasbor', 'home'], ['sa-toko', 'Toko', 'store'], ['sa-user', 'Pengguna', 'users'], ['sa-tagihan', 'Tagihan', 'card'],
    ['sa-notif', 'Notifikasi', 'bell'], ['sa-migrasi', 'Migrasi data', 'upload'], ['-'], ['sa-setting', 'Pengaturan', 'settings']
  ]
};
const BNAV = { OWNER: [['dashboard', 'Beranda', 'home'], ['kasir', 'Kasir', 'cart'], ['barang', 'Barang', 'box'], ['hutang', 'Hutang', 'wallet']], SUPERADMIN: [['sa-dashboard', 'Dasbor', 'home'], ['sa-toko', 'Toko', 'store'], ['sa-tagihan', 'Tagihan', 'card'], ['sa-user', 'Pengguna', 'users']] };
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const App = {
  sesi: LS.get('sesi'), boot: null, _hal: null, _nama: '', _shell: false,
  token: () => (App.sesi && App.sesi.token) || '',
  peran: () => App.sesi && App.sesi.me && App.sesi.me.peran,
  tokoId: () => (App.sesi && App.sesi.toko && App.sesi.toko.id) || 'sa',
  toko: () => (App.boot && App.boot.toko) || (App.sesi && App.sesi.toko) || {},
  bolehTulis: () => App.toko().status !== 'HABIS',
  appUrl: () => { const u = App.boot && App.boot.app && App.boot.app.url; return u ? u.replace(/\/?$/, '/') : location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, ''); },

  mulai() {
    if (!App.sesi) return App.layarLogin();
    if (App.peran() === 'OWNER') {
      DB.muat();
      App.boot = LS.get('boot_' + App.tokoId());
      if (App.boot) { Struk.pasang(App.boot); App.pasangShell(); App.rute(); }
      else $('#app').innerHTML = '<div class="login"><div class="stack center" style="align-items:center"><span class="spin" style="width:28px;height:28px;border:3px solid var(--primary);border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite"></span><div class="muted">Menyiapkan toko…</div></div></div>';
      API.call('boot').then(b => {
        App.boot = b; LS.set('boot_' + App.tokoId(), b);
        App.sesi.me = b.me; App.sesi.toko = b.toko; LS.set('sesi', App.sesi);
        Struk.pasang(b);
        if (!App._shell) { App.pasangShell(); App.rute(); } else App.segarkanShell();
        if (b.me.wajib_ganti) App.gantiSandi(true);
      }).catch(e => {
        if (!App.boot && App.sesi) $('#app').innerHTML = '<div class="login"><div class="login-card stack center">' + ic('wifioff') + '<b>Gagal memuat data toko</b><div class="muted">' + esc(e.message) + '</div><button class="btn primary" onclick="location.reload()">Coba lagi</button><button class="btn ghost" onclick="App.keluar()">Keluar</button></div></div>';
      });
      DB.sinkron().catch(() => { });
      Outbox.isiPool().catch(() => { });
      Outbox.kirimSemua();
      const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
      idle(() => { API.swr('dash.ringkas', {}, d => App.gambarBell(d)).catch(() => { }); API.swr('hutang.ringkasan', {}, () => { }).catch(() => { }); });
    } else {
      App.pasangShell(); App.rute();
      if (App.sesi.me.wajib_ganti) App.gantiSandi(true);
    }
  },

  /* ---------- Login ---------- */
  layarLogin(pesan) {
    App._shell = false;
    // Sisa tanda "Coba mode demo" membuat login dikirim ke server demo walau server asli sudah terhubung
    // (pesan "Username atau sandi salah" untuk akun asli). Di layar masuk tanda itu selalu dibuang;
    // tombol "Coba mode demo" memasangnya lagi bila memang ingin mencoba.
    if (window.GAS_URL && LS.get('demo')) LS.del('demo');
    const demo = !window.GAS_URL;
    $('#app').innerHTML = '<div class="login"><form class="login-card stack" autocomplete="on">' +
      '<div class="brand"><div class="logo">' + ic('brick') + '</div><div>MaterialKu</div></div>' +
      '<p class="sub">Kelola toko bangunan dari satu layar</p>' +
      '<div class="field"><label for="lu">Username</label><input id="lu" class="inp" name="username" autocomplete="username" autocapitalize="none" required></div>' +
      '<div class="field"><label for="lp">Kata sandi</label><div class="pw"><input id="lp" class="inp" name="password" type="password" autocomplete="current-password" required><button type="button" class="btn ghost icon sm" data-eye aria-label="Lihat sandi">' + ic('eye') + '</button></div></div>' +
      '<div class="err small" data-err style="color:var(--danger);min-height:18px">' + esc(pesan || '') + '</div>' +
      '<button class="btn primary lg block" data-masuk>Masuk</button>' +
      (demo ? '<div class="banner info small">' + ic('info') + '<div>Mode demo (server belum dihubungkan).<br>Pemilik toko: <b>demo</b> / <b>demo123</b> · Super admin: <b>admin</b> / <b>admin123</b></div></div>' :
        '<button type="button" class="btn ghost sm" data-demo style="align-self:center">Coba mode demo</button>') +
      '<div class="login-foot small muted">Lupa sandi? Hubungi admin MaterialKu.<span class="tiny">v' + (window.APP_VERSI || '1.1.4') + '</span></div></form></div>';
    const f = $('#app form');
    $('[data-eye]', f).onclick = () => { const i = $('#lp'); i.type = i.type === 'password' ? 'text' : 'password'; };
    const dm = $('[data-demo]', f); if (dm) dm.onclick = () => { LS.set('demo', true); UI.toast('Mode demo aktif', 'ok'); $('#lu').value = 'demo'; $('#lp').value = 'demo123'; };
    f.onsubmit = async e => {
      e.preventDefault();
      const btn = $('[data-masuk]', f), err = $('[data-err]', f);
      err.textContent = '';
      btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
      try {
        const r = await API.kirim({ action: 'auth.login', data: { username: f.username.value.trim(), password: f.password.value } });
        if (!r.success) throw new Error(r.message);
        App.sesi = r.data; LS.set('sesi', App.sesi);
        location.hash = App.peran() === 'OWNER' ? '#/dashboard' : '#/sa-dashboard';
        App.mulai();
      } catch (ex) { err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Masuk'; }
    };
    setTimeout(() => $('#lu') && $('#lu').focus(), 50);
  },
  async keluar(pesan) {
    if (!pesan && Outbox.daftar().length && !(await UI.konfirmasi('Masih ada <b>' + Outbox.daftar().length + ' nota</b> yang belum terkirim ke server. Nota tetap tersimpan di perangkat ini dan akan dikirim saat Anda masuk lagi.', { ok: 'Tetap keluar' }))) return;
    App.sesi = null; App.boot = null; LS.del('sesi');
    if (App._hal && App._hal.keluar) try { App._hal.keluar(); } catch (e) { }
    App._hal = null;
    UI._stack.slice().forEach(m => m.tutup(true));
    if (pesan === undefined && LS.get('demo')) LS.del('demo');
    App.layarLogin(pesan || '');
  },

  /* ---------- Shell ---------- */
  pasangShell() {
    App._shell = true;
    const p = App.peran();
    $('#app').innerHTML = '<div class="shell"><aside class="side"><div class="brand"><div class="logo">' + ic('brick') + '</div><span>MaterialKu</span></div>' +
      '<nav class="stack" style="gap:6px">' + MENU[p].map(m => m[0] === '-' ? '<div class="nav-sep"></div>' : '<button class="nav-item" data-nav="' + m[0] + '" title="' + esc(m[1]) + '">' + ic(m[2]) + '<span>' + esc(m[1]) + '</span><b class="cnt hide" data-cnt="' + m[0] + '"></b></button>').join('') + '</nav>' +
      '<div class="side-foot"><div class="side-box"><button class="sb" data-sb></button><button class="icon-btn" data-keluar title="Keluar" aria-label="Keluar">' + ic('logout') + '</button></div></div></aside>' +
      '<main class="main"><header class="top"><div class="grow" style="min-width:0"><h1 data-judul></h1><div class="sub ellipsis" data-sub></div></div><div class="top-right">' +
      (p === 'OWNER' ? '<button class="sync-pill" data-sync></button>' : '') +
      '<div class="top-actions"><button class="icon-btn" data-cari aria-label="Cari cepat" title="Cari cepat (Ctrl+K)">' + ic('search') + '</button>' +
      '<button class="icon-btn" data-tema aria-label="Ganti tema" title="Tema terang / gelap">' + ic(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon') + '</button>' +
      (p === 'OWNER' ? '<button class="icon-btn" data-bell aria-label="Pengingat" title="Pengingat hari ini">' + ic('bell') + '<span class="dot hide" data-bellcnt></span></button>' : '') +
      '<button class="icon-btn hide-m" data-segar aria-label="Segarkan data" title="Segarkan data">' + ic('refresh') + '</button>' +
      '<button class="avatar" data-akun aria-label="Akun" title="Akun saya">' + esc(F.inisial(App.sesi.me.nama)) + '</button></div></div></header>' +
      '<div data-banner></div><div class="view" id="view"></div></main></div>' +
      '<nav class="bnav">' + BNAV[p].map(m => '<button data-nav="' + m[0] + '">' + ic(m[2]) + '<span>' + m[1] + '</span></button>').join('') + '<button data-menu>' + ic('menu') + '<span>Menu</span></button></nav>';
    $$('[data-nav]').forEach(b => b.onclick = () => App.pergi(b.dataset.nav));
    $('[data-keluar]').onclick = () => App.keluar();
    $('[data-menu]').onclick = () => App.menuMobile();
    $('[data-tema]').onclick = () => App.gantiTema();
    $('[data-akun]').onclick = () => App.menuAkun();
    $('[data-cari]').onclick = () => App.cariCepat();
    $('[data-sb]').onclick = () => App.pergi(p === 'OWNER' ? 'langganan' : 'sa-toko');
    $('[data-segar]').onclick = e => UI.sibuk(e.currentTarget, async () => { API._mem.clear(); LS.bersihkanCache(); if (p === 'OWNER') await DB.sinkron(true); App.rute(); UI.toast('Data diperbarui', 'ok', 1500); });
    if (p === 'OWNER') {
      $('[data-sync]').onclick = () => App.panelOutbox();
      $('[data-bell]').onclick = () => App.panelPengingat();
      App.gambarSync();
      Bus.on('outbox', App.gambarSync);
    } else {
      API.swr('sa.dashboard', {}, d => App.gambarSA(d)).catch(() => { });
    }
    App.segarkanShell();
  },
  segarkanShell() {
    if (!App._shell) return;
    App.gambarBanner();
    App.gambarSub();
    App.gambarKotakToko();
  },
  gambarSub() {
    const d = new Date(), s = $('[data-sub]');
    if (s) s.textContent = (App.peran() === 'OWNER' ? (App.toko().nama || '') : 'Panel pengelola MaterialKu') + ' · ' + HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
  },
  /** Kotak di kaki menu samping: nama toko + status langganan (pemilik) atau ringkasan super admin */
  gambarKotakToko() {
    const b = $('[data-sb]'); if (!b) return;
    if (App.peran() === 'OWNER') {
      const t = App.toko();
      b.title = 'Buka Langganan';
      b.innerHTML = '<b>' + esc(t.nama || 'Toko saya') + '</b><span>Status ' + UI.badgeStatus(t.status || 'AKTIF') + '</span>' +
        (t.aktif_sampai ? '<span>s.d. ' + F.tgl(t.aktif_sampai) + '</span>' : '');
    } else {
      const d = App._sa || {};
      b.title = 'Buka daftar toko';
      b.innerHTML = '<b>Super Admin</b><span>' + (d.totalToko != null ? F.angka(d.totalToko) + ' toko terdaftar' : '@' + esc(App.sesi.me.username || '')) + '</span>';
    }
  },
  gambarSA(d) {
    if (!d) return;
    App._sa = d;
    App.gambarKotakToko();
    App.setHitung('sa-tagihan', d.menungguVerifikasi);
  },
  /** Angka kecil di menu samping (mis. stok menipis, piutang jatuh tempo) */
  setHitung(nav, n) {
    const c = $('[data-cnt="' + nav + '"]'); if (!c) return;
    n = num(n);
    c.textContent = n > 99 ? '99+' : n; c.classList.toggle('hide', !n);
  },
  gambarBanner() {
    const el = $('[data-banner]'); if (!el) return;
    const t = App.toko();
    if (App.peran() !== 'OWNER' || !t.status) { el.innerHTML = ''; return; }
    let h = '';
    if (t.status === 'HABIS') h = '<div class="banner danger">' + ic('lock') + '<div><b>Masa langganan sudah habis.</b> Data tetap aman dan bisa dilihat, tetapi fitur simpan dikunci sampai tagihan dibayar.</div><button class="btn sm danger" data-bayar>Bayar sekarang</button></div>';
    else if (t.status === 'TENGGANG') h = '<div class="banner">' + ic('alert') + '<div><b>Masa langganan lewat.</b> Masa tenggang sampai ' + F.tgl(t.tenggang_sampai) + '. Bayar sebelum itu agar aplikasi tetap bisa dipakai.</div><button class="btn sm dark" data-bayar>Bayar</button></div>';
    else if (t.sisa_hari >= 0 && t.sisa_hari <= 7) h = '<div class="banner info">' + ic('clock') + '<div>' + (t.status === 'UJI_COBA' ? 'Masa uji coba' : 'Langganan') + ' berakhir <b>' + (t.sisa_hari === 0 ? 'hari ini' : 'dalam ' + t.sisa_hari + ' hari') + '</b> (' + F.tgl(t.aktif_sampai) + ').</div><button class="btn sm" data-bayar>Perpanjang</button></div>';
    el.innerHTML = h;
    const b = $('[data-bayar]', el); if (b) b.onclick = () => App.pergi('langganan');
  },
  tandaiHabis(pesan) {
    if (App.boot && App.boot.toko) App.boot.toko.status = 'HABIS';
    App.gambarBanner();
    UI.toast(pesan || 'Masa langganan habis', 'bad', 6000);
  },
  gambarSync() {
    const b = $('[data-sync]'); if (!b) return;
    const a = Outbox.daftar(), gagal = a.filter(o => o.status === 'GAGAL').length, antri = a.length - gagal;
    const off = !navigator.onLine;
    b.className = 'sync-pill' + (gagal ? ' bad' : antri ? ' warn' : off ? ' off' : '');
    b.innerHTML = '<i class="dot"></i>' + (gagal ? '<b class="n">' + gagal + '</b><span class="t">' + gagal + ' nota gagal dikirim</span>' :
      antri ? '<b class="n">' + antri + '</b><span class="t">' + (off ? 'Offline · ' : '') + antri + ' nota menunggu kirim</span>' + ic('refresh', 'sm') :
        off ? '<span class="t">Offline — nota disimpan di perangkat</span>' : '<span class="t">Tersinkron</span>');
    b.title = gagal ? 'Ada nota yang gagal disimpan. Ketuk untuk melihat.' : antri ? 'Nota sedang dikirim ke server' : off ? 'Tidak ada internet. Nota tetap tersimpan di perangkat ini.' : 'Semua nota sudah tersimpan di server';
  },
  panelOutbox() {
    const gambar = () => {
      const a = Outbox.daftar();
      m.body.innerHTML = '<p class="muted small" style="margin-top:0">Nota disimpan dulu di perangkat agar kasir tidak pernah menunggu, lalu dikirim otomatis ke server. Nomor nota cadangan di perangkat ini: <b>' + Outbox.pool().length + '</b>.</p>' +
        (a.length ? '<div class="list">' + a.map(o => '<div class="li"><div class="grow"><div class="ttl">' + esc(o.id) + ' · ' + F.rp(o.nota.total_tampil || 0) + '</div><div class="meta">' + esc(o.nota.nama_pelanggan || 'Umum') + ' · ' + F.tglJam(o.nota.waktu) + '</div>' +
          (o.pesan ? '<div class="small" style="color:var(--danger)">' + esc(o.pesan) + '</div>' : '') + '</div>' + UI.badgeStatus(o.status === 'GAGAL' ? 'GAGAL' : 'ANTRI') +
          '<button class="btn sm" data-ulang="' + o.id + '">' + ic('refresh') + '</button>' + (o.status === 'GAGAL' ? '<button class="btn sm ghost" data-hapus="' + o.id + '">' + ic('trash') + '</button>' : '') + '</div>').join('') + '</div>' : UI.kosong('Semua nota sudah tersimpan di server', 'cloud'));
      $$('[data-ulang]', m.body).forEach(b => b.onclick = () => { Outbox.ulang(b.dataset.ulang); UI.toast('Mengirim ulang…'); });
      $$('[data-hapus]', m.body).forEach(b => b.onclick = async () => { if (await UI.konfirmasi('Hapus nota <b>' + b.dataset.hapus + '</b> dari antrean? Nota ini tidak akan tercatat dan stok dikembalikan.', { bahaya: true, ok: 'Hapus' })) Outbox.hapus(b.dataset.hapus); });
    };
    const m = UI.modal({ judul: 'Antrean nota', isi: '', kaki: '<button class="btn" data-kirim>' + ic('send') + 'Kirim sekarang</button>', onTutup: () => off() });
    const off = Bus.on('outbox', gambar);
    gambar();
    $('[data-kirim]', m.el).onclick = () => { Outbox.kirimSemua(); UI.toast('Mengirim…'); };
  },
  panelPengingat() {
    const m = UI.modal({ judul: 'Pengingat hari ini', laci: true, isi: UI.skel(4) });
    API.swr('dash.ringkas', {}, d => {
      const tp = d.piutangTempo || [], sm = d.stokMenipis || [], th = d.hutangTempo || [];
      m.body.innerHTML = (!tp.length && !sm.length && !th.length) ? UI.kosong('Tidak ada pengingat. Semua aman 👍', 'check') :
        (tp.length ? '<div class="card-title">' + ic('wallet') + 'Piutang jatuh tempo</div><div class="list">' + tp.map(x => '<div class="li click" data-p="' + esc(x.id_pihak) + '"><div class="grow"><div class="ttl">' + esc(x.nama) + '</div><div class="meta">' + esc(x.id) + ' · ' + (x.terlambat > 0 ? 'terlambat ' + x.terlambat + ' hari' : 'jatuh tempo hari ini') + '</div></div><b class="num">' + F.rp(x.sisa) + '</b></div>').join('') + '</div>' : '') +
        (th.length ? '<div class="card-title mt">' + ic('truck') + 'Hutang ke supplier</div><div class="list">' + th.map(x => '<div class="li"><div class="grow"><div class="ttl">' + esc(x.nama) + '</div><div class="meta">' + esc(x.no_faktur || x.id) + ' · ' + F.tgl(x.jatuh_tempo) + '</div></div><b class="num">' + F.rp(x.sisa) + '</b></div>').join('') + '</div>' : '') +
        (sm.length ? '<div class="card-title mt">' + ic('box') + 'Stok menipis</div><div class="list">' + sm.map(x => '<div class="li"><div class="grow"><div class="ttl">' + esc(x.nama) + '</div><div class="meta">Minimal ' + F.angka(x.stok_min) + ' ' + esc(x.satuan) + '</div></div><b class="stok-low num">' + F.angka(x.stok) + ' ' + esc(x.satuan) + '</b></div>').join('') + '</div>' : '');
      $$('[data-p]', m.body).forEach(li => li.onclick = () => { m.tutup(); App.pergi('hutang', { id: li.dataset.p }); });
    }).catch(e => { m.body.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  gambarBell(d) {
    if (!d) return;
    const c = $('[data-bellcnt]'); if (!c) return;
    const n = (d.piutangTempo || []).length + (d.jumlahMenipis || 0) + (d.hutangTempo || []).length;
    c.textContent = n > 99 ? '99+' : n; c.classList.toggle('hide', !n);
    App.setHitung('barang', d.jumlahMenipis);
    App.setHitung('hutang', (d.piutangTempo || []).length);
  },
  menuMobile() {
    const p = App.peran();
    // Menu HP: petak ikon + nama, dikelompokkan seperti menu samping; angka peringatan diambil dari menu samping
    const grup = [[]]; MENU[p].forEach(x => x[0] === '-' ? grup.push([]) : grup[grup.length - 1].push(x));
    const petak = x => { const c = $('[data-cnt="' + x[0] + '"]'), n = c && !c.classList.contains('hide') ? c.textContent : '';
      return '<button class="mtile' + (App._nama === x[0] ? ' on' : '') + '" data-n="' + x[0] + '"><span class="mi">' + ic(x[2]) + '</span><span class="ml">' + esc(x[1]) + '</span>' + (n ? '<b class="mcnt">' + esc(n) + '</b>' : '') + '</button>'; };
    const m = UI.modal({
      judul: 'Menu', laci: true,
      isi: grup.filter(g => g.length).map((g, i) => (i ? '<div class="mjudul">Lainnya</div>' : '') + '<div class="mgrid">' + g.map(petak).join('') + '</div>').join('') +
        '<button class="btn block mkeluar" data-o>' + ic('logout') + 'Keluar</button>'
    });
    $$('[data-n]', m.el).forEach(b => b.onclick = () => { m.tutup(); setTimeout(() => App.pergi(b.dataset.n), 10); });
    $('[data-o]', m.el).onclick = () => { m.tutup(); App.keluar(); };
  },
  menuAkun() {
    const me = App.sesi.me, t = App.toko();
    const m = UI.modal({
      judul: 'Akun saya', ukuran: 'sm',
      isi: '<div class="row" style="gap:14px;margin-bottom:14px"><div class="avatar" style="width:52px;height:52px;font-size:18px">' + esc(F.inisial(me.nama)) + '</div><div><div class="bold">' + esc(me.nama) + '</div><div class="muted small">@' + esc(me.username) + ' · ' + (me.peran === 'OWNER' ? 'Pemilik toko' : 'Super admin') + '</div>' +
        (me.peran === 'OWNER' ? '<div class="small">' + esc(t.nama || '') + ' ' + UI.badgeStatus(t.status) + '</div>' : '') + '</div></div>' +
        '<div class="stack" style="gap:8px"><button class="btn block" data-gs>' + ic('key') + 'Ganti sandi</button><button class="btn block" data-ks>' + ic('shield') + 'Keluar dari semua perangkat</button><button class="btn block danger" data-k>' + ic('logout') + 'Keluar</button></div>'
    });
    $('[data-gs]', m.el).onclick = () => { m.tutup(); App.gantiSandi(false); };
    $('[data-k]', m.el).onclick = () => { m.tutup(); App.keluar(); };
    $('[data-ks]', m.el).onclick = async () => {
      if (!(await UI.konfirmasi('Semua sesi di perangkat lain akan berakhir (termasuk perangkat ini).'))) return;
      try { await API.call('auth.keluarSemua'); } catch (e) { }
      m.tutup(); App.keluar('Anda sudah keluar dari semua perangkat.');
    };
  },
  gantiSandi(wajib) {
    const m = UI.modal({
      judul: wajib ? 'Buat sandi baru <span class="badge dark">Wajib</span>' : 'Ganti sandi', ukuran: 'sm', wajib,
      isi: (wajib ? '<div class="banner info small" style="margin-bottom:12px">' + ic('shield') + '<div>Demi keamanan, ganti sandi sementara dari admin dengan sandi Anda sendiri.</div></div>' : '') +
        '<form class="stack" data-f><div class="field"><label>Sandi lama</label><input class="inp" type="password" name="lama" autocomplete="current-password" required></div>' +
        '<div class="field"><label>Sandi baru</label><input class="inp" type="password" name="baru" autocomplete="new-password" required minlength="8"><div class="hint">Minimal 8 karakter, campuran huruf dan angka.</div></div>' +
        '<div class="field"><label>Ulangi sandi baru</label><input class="inp" type="password" name="ulang" autocomplete="new-password" required></div><button class="btn primary block" data-s>Simpan sandi</button></form>'
    });
    const f = $('[data-f]', m.el);
    f.onsubmit = e => {
      e.preventDefault();
      if (f.baru.value !== f.ulang.value) return UI.toast('Ulangi sandi baru belum sama', 'bad');
      UI.sibuk($('[data-s]', f), async () => {
        const r = await API.call('auth.gantiSandi', { lama: f.lama.value, baru: f.baru.value });
        App.sesi.token = r.token; App.sesi.me = r.me; LS.set('sesi', App.sesi);
        m.tutup(); UI.toast('Sandi berhasil diganti', 'ok');
      });
    };
  },
  /** Cari cepat (Ctrl+K): halaman, barang, pelanggan, supplier, nomor nota. Semua dari data lokal, tanpa menunggu server. */
  cariCepat() {
    if (!App._shell || $('.dlg [data-cq]')) return;
    const p = App.peran(), menu = MENU[p].filter(x => x[0] !== '-');
    const m = UI.modal({
      judul: 'Cari cepat', ukuran: 'cari',
      isi: '<div class="search">' + ic('search') + '<input class="inp" data-cq placeholder="' + (p === 'OWNER' ? 'Nama barang, kode, pelanggan, NJ-000125, menu…' : 'Nama menu atau toko…') + '" autocomplete="off" autofocus></div>' +
        '<div class="list cari-hasil" data-hasil></div><div class="tiny muted cari-kaki">↑ ↓ pilih · Enter buka · Esc tutup</div>'
    });
    const inp = $('[data-cq]', m.el), box = $('[data-hasil]', m.el);
    let hasil = [], pilih = 0;
    const buka = h => { m.tutup(); setTimeout(h.go, 10); };
    const tandai = () => $$('.li', box).forEach((li, i) => { li.classList.toggle('on', i === pilih); if (i === pilih) li.scrollIntoView({ block: 'nearest' }); });
    const cari = () => {
      const q = inp.value.trim(), ql = q.toLowerCase();
      hasil = [];
      if (p === 'OWNER' && /^nj-?\d+$/i.test(q)) {
        const no = q.toUpperCase().replace(/^NJ-?/, 'NJ-');
        hasil.push({ ikon: 'receipt', ttl: 'Cari nota ' + no, meta: 'Riwayat penjualan 90 hari', go: () => { Object.assign(Penjualan.f, { q: no, dari: tambahHari(hariIni(), -89), sampai: hariIni(), p: '' }); App.pergi('penjualan'); } });
      }
      menu.filter(x => !ql || x[1].toLowerCase().includes(ql)).slice(0, ql ? 3 : 20)
        .forEach(x => hasil.push({ ikon: x[2], ttl: x[1], meta: 'Buka halaman', go: () => App.pergi(x[0]) }));
      if (p === 'OWNER' && ql.length >= 2) {
        DB.cari(q).slice(0, 6).forEach(b => hasil.push({
          ikon: 'box', ttl: b.nama, meta: b.kode + ' · stok ' + F.angka(num(DB.stok[b.id])) + ' ' + b.satuan + ' · ' + F.rp(b.harga_ecer),
          go: () => { Barang.f.q = b.kode; Barang.f.kat = ''; Barang.f.filter = ''; App.pergi('barang'); }
        }));
        DB.pelanggan.filter(x => x._q.includes(ql)).slice(0, 4).forEach(x => hasil.push({
          ikon: 'users', ttl: x.nama, meta: 'Pelanggan ' + ({ TUKANG: 'tukang', PROYEK: 'proyek' }[x.tipe] || 'umum') + (x.saldo > 0 ? ' · hutang ' + F.rp(x.saldo) : '') + (x.no_hp ? ' · ' + F.hp(x.no_hp) : ''),
          go: () => { if (x.saldo > 0) App.pergi('hutang', { id: x.id }); else { Kontak.f.q = x.nama; App.pergi('kontak'); } }
        }));
        DB.supplier.filter(x => x._q.includes(ql)).slice(0, 3).forEach(x => hasil.push({
          ikon: 'truck', ttl: x.nama, meta: 'Supplier' + (x.saldo > 0 ? ' · hutang kita ' + F.rp(x.saldo) : ''),
          go: () => { Kontak.f.q = x.nama; App.pergi('kontak', { tab: 'supplier' }); }
        }));
      }
      if (p === 'SUPERADMIN' && ql.length >= 2 && window.SA) {
        SA.toko.filter(t => (t.nama + ' ' + t.kode + ' ' + (t.pemilik || '')).toLowerCase().includes(ql)).slice(0, 6)
          .forEach(t => hasil.push({ ikon: 'store', ttl: t.nama, meta: t.kode + ' · ' + (t.pemilik || '-'), go: () => Hal['sa-toko'].form(t, () => SA.daftarToko(true)) }));
      }
      pilih = 0;
      box.innerHTML = hasil.length ? hasil.map((h, i) => '<div class="li click" data-i="' + i + '"><div class="thumb">' + ic(h.ikon) + '</div><div class="grow" style="min-width:0"><div class="ttl ellipsis">' + esc(h.ttl) + '</div><div class="meta ellipsis">' + esc(h.meta) + '</div></div></div>').join('') :
        UI.kosong('Tidak ada yang cocok dengan "' + q + '"', 'search');
      $$('[data-i]', box).forEach(li => li.onclick = () => buka(hasil[+li.dataset.i]));
      tandai();
    };
    inp.oninput = debounce(cari, 80);
    inp.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (hasil.length) { pilih = (pilih + (e.key === 'ArrowDown' ? 1 : -1) + hasil.length) % hasil.length; tandai(); } }
      else if (e.key === 'Enter' && hasil[pilih]) { e.preventDefault(); buka(hasil[pilih]); }
    };
    cari();
  },
  gantiTema() {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t; LS.set('tema', t);
    const b = $('[data-tema]'); if (b) b.innerHTML = ic(t === 'dark' ? 'sun' : 'moon');
    if (App._hal && App._hal.tema) App._hal.tema();
  },

  /* ---------- Router ---------- */
  izin: n => !!Hal[n] && (n.startsWith('sa-') ? App.peran() === 'SUPERADMIN' : App.peran() === 'OWNER'),
  pergi(n, q) {
    const h = '#/' + n + (q && Object.keys(q).length ? '?' + new URLSearchParams(q) : '');
    if (location.hash === h) App.rute(); else location.hash = h;
  },
  rute() {
    if (!App._shell || !App.sesi) return;
    const [nama, qs] = location.hash.replace(/^#\/?/, '').split('?');
    const n = App.izin(nama) ? nama : MENU[App.peran()][0][0];
    const q = Object.fromEntries(new URLSearchParams(qs || ''));
    if (App._hal && App._hal.keluar) { try { App._hal.keluar(); } catch (e) { console.error(e); } }
    App._nama = n; App._hal = Hal[n];
    $$('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === n));
    const m = MENU[App.peran()].find(x => x[0] === n);
    const sapa = n === 'dashboard' || n === 'sa-dashboard';
    $('[data-judul]').textContent = sapa ? 'Selamat datang, ' + (App.peran() === 'OWNER' ? App.sesi.me.nama || 'Bos' : 'Super Admin') : (Hal[n].judul || (m && m[1]) || '');
    document.body.classList.toggle('beranda', sapa);
    document.title = (m ? m[1] + ' · ' : '') + 'MaterialKu';
    document.body.dataset.hal = n;
    const v = $('#view');
    v.innerHTML = '';
    window.scrollTo(0, 0);
    try { Hal[n].render(v, q); } catch (e) { console.error(e); v.innerHTML = UI.kosong('Terjadi kesalahan saat membuka halaman: ' + e.message, 'alert'); }
  }
};
window.addEventListener('hashchange', () => App.rute());
// Ctrl+K / Cmd+K atau "/" (di luar kolom isian) membuka Cari cepat
document.addEventListener('keydown', e => {
  if (!App._shell) return;
  const ketik = e.target.matches && e.target.matches('input,textarea,select,[contenteditable]');
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !ketik && !UI._stack.length)) { e.preventDefault(); e.stopPropagation(); App.cariCepat(); }
}, true);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !App.sesi || App.peran() !== 'OWNER') return;
  DB.sinkron().catch(() => { });
  Outbox.kirimSemua();
});
Bus.on('nota-terkirim', () => App.gambarSync());
window.App = App; window.Hal = Hal;
