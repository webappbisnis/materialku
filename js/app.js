/* MaterialKu — kerangka aplikasi: login, router, shell, banner status toko, antrean nota */
'use strict';
const Hal = {};
const MENU = {
  OWNER: [
    ['dashboard', 'Beranda', 'home'], ['kasir', 'Kasir', 'cart'], ['penjualan', 'Penjualan', 'receipt'], ['barang', 'Barang & Stok', 'box'],
    ['pembelian', 'Pembelian', 'truck'], ['hutang', 'Hutang Piutang', 'wallet'], ['kontak', 'Pelanggan & Supplier', 'users'],
    ['keuangan', 'Kas & Pengeluaran', 'cash'], ['laporan', 'Laporan', 'chart'], ['-'], ['tutorial', 'Tutorial', 'play'], ['pengaturan', 'Pengaturan', 'settings']
  ],
  SUPERADMIN: [
    ['sa-dashboard', 'Dasbor', 'home'], ['sa-toko', 'Toko', 'store'], ['sa-kode', 'Kode akses', 'tag'], ['sa-user', 'Pengguna', 'users'],
    ['sa-notif', 'Notifikasi', 'bell'], ['sa-tutorial', 'Tutorial', 'play'], ['sa-migrasi', 'Migrasi data', 'upload'], ['-'], ['sa-setting', 'Pengaturan', 'settings']
  ]
};
// Server Supabase tidak bisa membaca Google Sheets: impor dari spreadsheet (Migrasi data) hanya untuk server Apps Script lama.
if (String(window.API_URL || '').trim()) MENU.SUPERADMIN = MENU.SUPERADMIN.filter(m => m[0] !== 'sa-migrasi');
const BNAV = { OWNER: [['dashboard', 'Beranda', 'home'], ['kasir', 'Kasir', 'cart'], ['barang', 'Barang', 'box'], ['hutang', 'Hutang', 'wallet']], SUPERADMIN: [['sa-dashboard', 'Dasbor', 'home'], ['sa-toko', 'Toko', 'store'], ['sa-kode', 'Kode', 'tag'], ['sa-user', 'Pengguna', 'users']] };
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
      idle(() => { API.swr('dash.ringkas', Hal.dashboard ? Hal.dashboard.param() : {}, d => App.gambarBell(d)).catch(() => { }); API.swr('hutang.ringkasan', {}, () => { }).catch(() => { }); });
    } else {
      App.pasangShell(); App.rute();
      if (App.sesi.me.wajib_ganti) App.gantiSandi(true);
    }
  },

  /* ---------- Login: Google · sandi · kode akses ---------- */
  konfig: () => LS.get('konfig') || {},
  /** Browser bawaan aplikasi (WhatsApp, Instagram, Facebook, Line) diblokir Google untuk login */
  dalamApp() {
    const ua = navigator.userAgent || '';
    if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) return false;
    return /; wv\)|FBAN|FBAV|Instagram|Line\/|WhatsApp/i.test(ua) || (/iPhone|iPad/.test(ua) && !/Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua));
  },
  layarLogin(pesan) {
    App._shell = false;
    // Sisa tanda "Coba mode demo" membuat login dikirim ke server demo walau server asli sudah terhubung
    // (pesan "Username atau sandi salah" untuk akun asli). Di layar masuk tanda itu selalu dibuang;
    // tombol "Coba mode demo" memasangnya lagi bila memang ingin mencoba.
    if (alamatServer() && LS.get('demo')) LS.del('demo');
    const demo = !alamatServer();
    $('#app').innerHTML = '<div class="login"><div class="login-card stack">' +
      '<div class="brand"><div class="logo">' + ic('brick') + '</div><div>MaterialKu</div></div>' +
      '<p class="sub">Kelola toko bangunan dari satu layar</p>' +
      '<div class="stack login-g hide" data-gblok><div class="banner info small">' + ic('shield') + '<div>Pemilik toko masuk dengan akun Google yang <b>emailnya dipakai saat membeli atau aktivasi</b>.</div></div>' +
      '<div class="g-wrap" data-g></div><div class="err small" data-gerr></div></div>' +
      '<button type="button" class="btn ghost sm login-admin" data-aktivasi>' + ic('tag') + 'Punya kode akses?</button>' +
      '<button type="button" class="btn ghost sm login-admin" data-pakai>' + ic('key') + 'Masuk dengan username &amp; sandi</button>' +
      '<form class="stack hide" data-f autocomplete="on"><div class="login-or"><span>masuk dengan sandi</span></div>' +
      '<div class="field"><label for="lu">Email atau username</label><input id="lu" class="inp" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></div>' +
      '<div class="field"><label for="lp">Kata sandi</label><div class="pw"><input id="lp" class="inp" name="password" type="password" autocomplete="current-password" required><button type="button" class="btn ghost icon sm" data-eye aria-label="Lihat sandi">' + ic('eye') + '</button></div></div>' +
      '<div class="err small" data-err>' + esc(pesan || '') + '</div>' +
      '<button class="btn primary lg block" data-masuk>Masuk</button></form>' +
      (demo ? '<div class="banner info small">' + ic('info') + '<div>Mode demo (server belum dihubungkan).<br>Pemilik toko: ketuk <b>Lanjutkan dengan Google</b> → <b>pemilik.demo@gmail.com</b><br>Super admin: <b>Masuk dengan username &amp; sandi</b> → <b>admin</b> / <b>admin123</b><br>Kode akses contoh: <b>MK-DEMO-2026</b></div></div>' :
        '<button type="button" class="btn ghost sm" data-demo style="align-self:center">Coba mode demo</button>') +
      '<div class="login-foot small muted"><span data-beli></span><span class="tiny"><a href="privasi.html" target="_blank" rel="noopener">Privasi</a> · v' + (window.APP_VERSI || '1.2.3') + '</span></div></div></div>';
    const box = $('#app .login-card'), f = $('[data-f]', box);
    const bukaForm = fokus => { f.classList.remove('hide'); $('[data-pakai]', box).classList.add('hide'); if (fokus) setTimeout(() => $('#lu') && $('#lu').focus(), 30); };
    $('[data-pakai]', box).onclick = () => bukaForm(true);
    $('[data-eye]', f).onclick = () => { const i = $('#lp'); i.type = i.type === 'password' ? 'text' : 'password'; };
    $('[data-aktivasi]', box).onclick = () => App.aktivasi();
    const dm = $('[data-demo]', box); if (dm) dm.onclick = () => { LS.set('demo', true); UI.toast('Mode demo aktif', 'ok'); bukaForm(); $('#lu').value = 'demo'; $('#lp').value = 'demo123'; };
    f.onsubmit = async e => {
      e.preventDefault();
      const btn = $('[data-masuk]', f), err = $('[data-err]', f);
      err.textContent = '';
      btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
      const nama = f.username.value.trim();
      try {
        const r = await API.kirim({ action: 'auth.login', data: { username: nama, password: f.password.value } });
        if (!r.success) throw new Error(r.message);
        LS.set('cara_masuk', 'sandi');
        App.setelahMasuk(r.data);
      } catch (ex) {
        err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Masuk';
        // Pembeli Lynk mencoba sandi dengan Gmail-nya: arahkan ke tombol Google (tanpa menyebut akun ada/tidak)
        const g = $('[data-gblok]', box);
        if (/@(gmail|googlemail)\.com$/i.test(nama) && g && !g.classList.contains('hide')) {
          err.insertAdjacentHTML('beforeend', '<div class="login-saran">Membeli lewat Lynk? Masuk dengan tombol Google di atas. <button type="button" class="btn sm" data-keg>' + ic('up') + 'Ke tombol Google</button></div>');
          $('[data-keg]', err).onclick = () => { g.scrollIntoView({ block: 'center', behavior: 'smooth' }); const t = $('[data-g] [role=button], [data-g] iframe, [data-g] button', g); if (t) t.focus({ preventScroll: true }); };
        }
      }
    };
    // Perangkat ini terakhir masuk dengan sandi: formnya langsung terbuka (tanpa memunculkan keyboard di HP)
    if (pesan) bukaForm(false);
    else if (LS.get('cara_masuk') === 'sandi') bukaForm(!('ontouchstart' in window));
    if (demo) $('[data-pakai]', box).onclick = () => { bukaForm(true); $('#lu').value = 'admin'; $('#lp').value = 'admin123'; };
    App.gambarMasukGoogle(App.konfig());
    API.kirim({ action: 'auth.config' }).then(r => {
      if (!r || !r.success) return;
      const lama = JSON.stringify(App.konfig());
      LS.set('konfig', r.data);
      if (JSON.stringify(r.data) !== lama && !App._shell && $('[data-gblok]')) App.gambarMasukGoogle(r.data);
    }).catch(() => { });
    // Tautan produk Lynk (.../#aktivasi) → arahkan ke tombol Google; tautan berkode (#aktivasi=MK-XXXX-XXXX) → formulir kode
    const ha = location.hash.match(/^#aktivasi(?:=([A-Za-z0-9-]+))?/);
    if (ha) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e2) { } App.bukaAktivasi(ha[1] || ''); }
  },
  bukaAktivasi(kode) {
    if (kode) return App.aktivasi(kode);
    const sub = $('#app .login-card .sub');
    if (!sub || $('[data-pembeli]')) return;
    sub.insertAdjacentHTML('afterend', '<div class="banner success small" data-pembeli>' + ic('check') + '<div><b>Sudah membeli MaterialKu?</b> Ketuk <b>Lanjutkan dengan Google</b>, lalu pilih akun Google dengan <b>email yang sama dengan email saat membeli</b>. Toko langsung disiapkan, tanpa kode.</div></div>');
  },
  /** Tombol Google (Google Identity Services). Disembunyikan bila admin belum mengisi Client ID. */
  gambarMasukGoogle(k) {
    const blok = $('[data-gblok]'); if (!blok) return;
    const el = $('[data-g]', blok), err = $('[data-gerr]', blok), demo = API.demo();
    const beli = $('[data-beli]');
    const link = k.link_beli || (k.wa_admin ? 'https://wa.me/' + hp62(k.wa_admin) + '?text=' + encodeURIComponent('Halo, saya ingin membeli MaterialKu untuk toko saya.') : '');
    if (beli) beli.innerHTML = link ? 'Belum membeli? <a href="' + esc(link) + '" target="_blank" rel="noopener">Beli MaterialKu</a>' : '';
    if (!demo && !k.google_client_id) {
      blok.classList.add('hide');
      $('[data-f]').classList.remove('hide'); $('[data-pakai]').classList.add('hide');
      return;
    }
    blok.classList.remove('hide');
    if (App.dalamApp()) {
      el.innerHTML = '<div class="banner small" style="text-align:left">' + ic('alert') + '<div>Masuk dengan Google tidak bisa dari browser bawaan WhatsApp/Instagram. Ketuk <b>⋮</b> lalu <b>Buka di Chrome</b> (iPhone: buka di Safari).</div></div>' +
        '<button type="button" class="btn sm" data-salin-link>' + ic('copy') + 'Salin tautan aplikasi</button>';
      $('[data-salin-link]', el).onclick = () => UI.salin(location.href.replace(/#.*$/, ''));
      return;
    }
    if (demo) {
      el.innerHTML = '<button type="button" class="g-demo" data-gdemo>' + App.logoG() + 'Lanjutkan dengan Google</button>';
      $('[data-gdemo]', el).onclick = async () => {
        const e = await UI.tanya('Simulasi masuk Google', { label: 'Email akun Google', nilai: 'pemilik.demo@gmail.com', tipe: 'email', ok: 'Lanjutkan', hint: 'Mode demo. Di aplikasi asli, jendela pilih akun Google yang muncul.' });
        if (e && e.trim()) App.masukGoogle('demo:' + e.trim());
      };
      return;
    }
    el.innerHTML = '<span class="spin"></span>';
    muatSkrip('https://accounts.google.com/gsi/client').then(() => {
      if (!el.isConnected) return;
      google.accounts.id.initialize({ client_id: k.google_client_id, callback: r => App.masukGoogle(r.credential), ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true, use_fedcm_for_button: true });
      el.innerHTML = '';
      google.accounts.id.renderButton(el, {
        type: 'standard', theme: document.documentElement.dataset.theme === 'dark' ? 'filled_black' : 'outline', size: 'large', shape: 'pill',
        text: 'continue_with', logo_alignment: 'center', locale: 'id', width: Math.round(Math.min(360, Math.max(220, blok.clientWidth || 320)))
      });
    }).catch(e => { el.innerHTML = ''; err.textContent = e.message; });
  },
  logoG: () => '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>',
  async masukGoogle(credential) {
    const err = $('[data-gerr]'), el = $('[data-g]');
    if (err) err.innerHTML = '';
    const tunggu = document.createElement('div'); tunggu.className = 'g-tunggu'; tunggu.innerHTML = '<span class="spin"></span> Memeriksa akun Google…';
    if (el) el.after(tunggu);
    try {
      const r = await API.kirim({ action: 'auth.google', data: { credential } });
      if (!r.success) throw new ApiError(r.message, r.code);
      // Pembeli Lynk: email Google cocok dengan email pembelian → tinggal isi nama toko
      LS.set('cara_masuk', 'google');
      if (r.data && r.data.klaim) { tunggu.remove(); return App.klaimToko(r.data); }
      App.setelahMasuk(r.data);
    } catch (e) {
      tunggu.remove();
      if (!err) return UI.toast(e.message, 'bad', 6000);
      // Belum terdaftar: tombol WA penjual (email checkout bukan Gmail / salah ketik → penjual memindahkan aksesnya)
      const wa = (App.konfig() || {}).wa_admin;
      err.innerHTML = esc(e.message) + (e.code === 'BELUM_TERDAFTAR' && wa ? ' <a class="btn sm" target="_blank" rel="noopener" href="https://wa.me/' + hp62(wa) + '?text=' + encodeURIComponent('Halo, saya sudah membeli MaterialKu tetapi email Google saya belum terdaftar.') + '">' + ic('wa') + 'Hubungi penjual</a>' : '');
    }
  },
  setelahMasuk(d, sambut) {
    App.sesi = d; LS.set('sesi', App.sesi);
    location.hash = App.peran() === 'OWNER' ? '#/dashboard' : '#/sa-dashboard';
    App.mulai();
    if (sambut) setTimeout(() => App.sambutan(d), 300);
  },
  /** Pembelian ditemukan atas email Google ini: isi nama toko → toko dibuat (tiket klaim berlaku 30 menit) */
  klaimToko(d) {
    const m = UI.modal({
      judul: 'Pembelian ditemukan 🎉', ukuran: 'sm',
      isi: '<div class="banner success small">' + ic('check') + '<div>Terima kasih sudah membeli MaterialKu. Toko akan dibuat untuk akun <b>' + esc(d.email) + '</b>, aktif <b>selamanya</b>.</div></div>' +
        '<form class="stack mt" data-f autocomplete="on"><div class="fgrid"><div class="field"><label>Nama toko *</label><input class="inp" name="nama_toko" required minlength="3" autocomplete="organization" placeholder="mis. TB Maju Jaya"></div>' +
        '<div class="field"><label>Nama Anda</label><input class="inp" name="nama" autocomplete="name" placeholder="nama pemilik" value="' + esc(d.nama || '') + '"></div></div>' +
        '<div class="field"><label>No. WhatsApp</label><input class="inp" name="no_hp" inputmode="tel" autocomplete="tel" placeholder="opsional, mis. 0812xxxxxxxx" value="' + esc(F.hp(d.no_hp)) + '"></div>' +
        '<div class="err small" data-err></div></form>',
      kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn primary" data-s>' + ic('check') + 'Buat toko</button>'
    });
    const f = $('[data-f]', m.el), err = $('[data-err]', m.el);
    setTimeout(() => f.nama_toko.focus(), 60);
    $('[data-t]', m.el).onclick = () => m.tutup();
    f.onsubmit = e => { e.preventDefault(); $('[data-s]', m.el).click(); };
    $('[data-s]', m.el).onclick = e => {
      err.innerHTML = '';
      if (!f.reportValidity()) return;
      const v = Object.fromEntries(new FormData(f));
      UI.sibuk(e.currentTarget, async () => {
        UI.toast('Menyiapkan toko Anda… (±15 detik)', '', 15000);
        const r = await API.kirim({ action: 'akses.redeem', data: { klaim: d.klaim, nama_toko: v.nama_toko, nama: v.nama, no_hp: v.no_hp } });
        if (!r.success) { $$('.toast').forEach(t => t.remove()); err.textContent = r.message; throw new Error(r.message); }
        $$('.toast').forEach(t => t.remove());
        m.tutup();
        App.setelahMasuk(r.data, true);
      }).catch(() => { });
    };
  },
  /** Formulir aktivasi: kode akses + email Google + nama toko → toko langsung dibuat (tanpa sandi) */
  aktivasi(kodeAwal) {
    const rapikan = v => { let k = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (k.length === 10 && k.startsWith('MK')) k = k.slice(2); return k.length === 8 ? 'MK-' + k.slice(0, 4) + '-' + k.slice(4) : String(v || '').toUpperCase().trim(); };
    const m = UI.modal({
      judul: 'Aktifkan toko', ukuran: 'sm',
      isi: '<p class="muted small" style="margin:0 0 12px">Masukkan kode akses yang Anda terima setelah membeli MaterialKu. Toko dan tempat datanya langsung disiapkan.</p>' +
        (kodeAwal ? '' : '<div class="banner info small" style="margin:0 0 12px">' + ic('info') + '<div>Membeli lewat Lynk? Tidak perlu kode: tutup jendela ini, ketuk <b>Lanjutkan dengan Google</b>, pilih email yang sama dengan email saat membeli. Kode hanya untuk memakai akun Google lain.</div></div>') +
        '<form class="stack" data-f autocomplete="on"><div class="field"><label>Kode akses *</label><input class="inp kode-inp" name="kode" required placeholder="MK-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="16" value="' + esc(rapikan(kodeAwal)) + '"></div>' +
        '<div class="field"><label>Email Google (Gmail) *</label><input class="inp" name="email" type="email" required autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="nama@gmail.com"><div class="hint">Email ini menjadi akun masuk Anda: lain kali cukup ketuk <b>Lanjutkan dengan Google</b>. Pastikan penulisannya benar.</div></div>' +
        '<div class="fgrid"><div class="field"><label>Nama toko *</label><input class="inp" name="nama_toko" required minlength="3" autocomplete="organization" placeholder="mis. TB Maju Jaya"></div>' +
        '<div class="field"><label>Nama Anda</label><input class="inp" name="nama" autocomplete="name" placeholder="nama pemilik"></div></div>' +
        '<div class="field"><label>No. WhatsApp</label><input class="inp" name="no_hp" inputmode="tel" autocomplete="tel" placeholder="opsional, mis. 0812xxxxxxxx"></div>' +
        '<div class="err small" data-err></div></form>',
      kaki: '<button class="btn ghost" data-t>Batal</button><button class="btn primary" data-s>' + ic('check') + 'Aktifkan toko</button>'
    });
    const f = $('[data-f]', m.el), err = $('[data-err]', m.el);
    f.kode.oninput = () => { const p = f.kode.selectionStart, v = f.kode.value.toUpperCase(); if (v !== f.kode.value) { f.kode.value = v; try { f.kode.setSelectionRange(p, p); } catch (e) { } } };
    f.kode.onblur = () => { f.kode.value = rapikan(f.kode.value); };
    if (kodeAwal) setTimeout(() => f.email.focus(), 60);
    $('[data-t]', m.el).onclick = () => m.tutup();
    f.onsubmit = e => { e.preventDefault(); $('[data-s]', m.el).click(); };
    $('[data-s]', m.el).onclick = e => {
      err.innerHTML = '';
      f.kode.value = rapikan(f.kode.value);
      if (!f.reportValidity()) return;
      const d = Object.fromEntries(new FormData(f)); d.email = d.email.trim().toLowerCase();
      UI.sibuk(e.currentTarget, async () => {
        UI.toast('Menyiapkan toko Anda… (±15 detik)', '', 15000);
        const r = await API.kirim({ action: 'akses.redeem', data: d });
        if (!r.success) {
          err.innerHTML = esc(r.message) + (r.code === 'TERDAFTAR' ? ' <button type="button" class="btn sm" data-ms>Masuk dengan Google</button>' : '');
          const ms = $('[data-ms]', err); if (ms) ms.onclick = () => { m.tutup(); const g = $('[data-gblok]'); if (g) g.scrollIntoView({ block: 'center' }); };
          throw new Error(r.message);
        }
        $$('.toast').forEach(t => t.remove());
        m.tutup();
        App.setelahMasuk(r.data, true);
      }).catch(() => { });
    };
  },
  sambutan(d) {
    const t = d.toko || {}, me = d.me || {};
    const m = UI.modal({
      judul: 'Toko Anda siap dipakai 🎉', ukuran: 'sm',
      isi: '<div class="card flat sambut"><div class="small">Toko</div><div class="bold" style="font-size:20px">' + esc(t.nama || '') + '</div><div class="small">' + (t.selamanya ? 'Aktif <b>selamanya</b>, tanpa biaya bulanan' : 'Aktif sampai <b>' + F.tgl(t.aktif_sampai) + '</b>') + '</div></div>' +
        '<ol class="sambut-l"><li>Isi data barang di <b>Barang &amp; Stok</b>: tambah satu per satu atau impor dari Excel.</li><li>Atur nama, alamat, dan struk di <b>Pengaturan</b>.</li><li>Bingung mulai dari mana? Tonton video singkat di menu <b>Tutorial</b>.</li>' +
        '<li>Lain kali ketuk <b>Lanjutkan dengan Google</b> dan pilih akun' + (me.email ? ' <b>' + esc(me.email) + '</b>' : ' Google yang sama') + '.</li></ol>' +
        (App.dalamApp() ? '<div class="banner small">' + ic('alert') + '<div>Anda membuka dari browser WhatsApp. Agar mudah dibuka lagi, ketuk <b>⋮</b> → <b>Buka di Chrome</b>, lalu pasang aplikasinya lewat <b>⋮</b> → <b>Instal dan buat pintasan</b> (di versi Chrome lain: <b>Tambahkan ke layar utama</b>).</div></div>' : ''),
      kaki: '<button class="btn ghost" data-t>Nanti saja</button><button class="btn primary" data-b>' + ic('box') + 'Mulai isi barang</button>'
    });
    $('[data-t]', m.el).onclick = () => m.tutup();
    $('[data-b]', m.el).onclick = () => { m.tutup(); setTimeout(() => App.pergi('barang'), 10); };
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
    $('#app').innerHTML = '<div class="shell"><aside class="side" aria-label="Menu utama"><div class="brand"><div class="logo">' + ic('brick') + '</div><span>MaterialKu</span></div>' +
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
    $('[data-sb]').onclick = () => App.pergi(p === 'OWNER' ? 'pengaturan' : 'sa-toko');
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
      b.title = 'Buka Pengaturan toko';
      b.innerHTML = '<b>' + esc(t.nama || 'Toko saya') + '</b><span>Status ' + UI.badgeStatus(t.status || 'AKTIF') + '</span>' +
        (t.selamanya ? '<span>Aktif selamanya</span>' : t.aktif_sampai ? '<span>s.d. ' + F.tgl(t.aktif_sampai) + '</span>' : '');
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
    // Toko jual putus selalu "selamanya"; banner hanya muncul untuk toko lama bertanggal akhir
    if (t.selamanya) { el.innerHTML = ''; return; }
    if (t.status === 'HABIS') h = '<div class="banner danger">' + ic('lock') + '<div><b>Masa aktif toko sudah habis.</b> Data tetap aman dan bisa dilihat, tetapi fitur simpan dikunci. Hubungi admin MaterialKu untuk mengaktifkan kembali.</div><button class="btn sm danger" data-bayar>' + ic('wa') + 'Hubungi admin</button></div>';
    else if (t.status === 'TENGGANG') h = '<div class="banner">' + ic('alert') + '<div><b>Masa aktif toko lewat.</b> Masa tenggang sampai ' + F.tgl(t.tenggang_sampai) + '. Hubungi admin agar toko tetap bisa dipakai.</div><button class="btn sm dark" data-bayar>' + ic('wa') + 'Hubungi admin</button></div>';
    else if (t.sisa_hari >= 0 && t.sisa_hari <= 7) h = '<div class="banner info">' + ic('clock') + '<div>Masa aktif toko berakhir <b>' + (t.sisa_hari === 0 ? 'hari ini' : 'dalam ' + t.sisa_hari + ' hari') + '</b> (' + F.tgl(t.aktif_sampai) + ').</div><button class="btn sm" data-bayar>' + ic('wa') + 'Hubungi admin</button></div>';
    el.innerHTML = h;
    const b = $('[data-bayar]', el); if (b) b.onclick = () => App.hubungiAdmin('Halo admin, saya pemilik toko ' + (t.nama || '') + '. Mohon bantu mengaktifkan kembali toko saya di MaterialKu.');
  },
  hubungiAdmin(teks) {
    const k = App.konfig(), wa = k.wa_admin || (App.boot && App.boot.app && App.boot.app.wa_admin);
    if (wa) window.open('https://wa.me/' + hp62(wa) + '?text=' + encodeURIComponent(teks || ''), '_blank', 'noopener');
    else UI.toast('Nomor WA admin belum diatur. Hubungi penjual tempat Anda membeli.', 'warn', 5000);
  },
  tandaiHabis(pesan) {
    if (App.boot && App.boot.toko) App.boot.toko.status = 'HABIS';
    App.gambarBanner();
    UI.toast(pesan || 'Masa aktif toko habis. Hubungi admin.', 'bad', 6000);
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
    API.swr('dash.ringkas', Hal.dashboard.param(), d => {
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
        (me.email ? '<div class="muted small">' + ic('shield', 'sm') + ' ' + esc(me.email) + ' · bisa masuk dengan Google</div>' : '') +
        (me.peran === 'OWNER' ? '<div class="small">' + esc(t.nama || '') + ' ' + UI.badgeStatus(t.status) + (t.selamanya ? ' <span class="badge violet">Selamanya</span>' : '') + '</div>' : '') + '</div></div>' +
        '<div class="stack" style="gap:8px">' + (Pasang.bisa() ? '<button class="btn block" data-pasang>' + ic('download') + 'Pasang aplikasi di perangkat ini</button>' : '') + '<button class="btn block' + (me.sandi === false ? ' hide' : '') + '" data-gs>' + ic('key') + 'Ganti sandi</button><button class="btn block" data-ks>' + ic('shield') + 'Keluar dari semua perangkat</button><button class="btn block danger" data-k>' + ic('logout') + 'Keluar</button></div>'
    });
    $('[data-gs]', m.el).onclick = () => { m.tutup(); App.gantiSandi(false); };
    const bp = $('[data-pasang]', m.el); if (bp) bp.onclick = () => { m.tutup(); Pasang.mulai(); };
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
  // Halaman tagihan bulanan lama tidak dipakai lagi (jual putus), jadi tidak bisa dibuka walau lewat alamat
  izin: n => !!Hal[n] && !['langganan', 'sa-tagihan'].includes(n) && (n !== 'sa-migrasi' || MENU.SUPERADMIN.some(m => m[0] === n)) && (n.startsWith('sa-') ? App.peran() === 'SUPERADMIN' : App.peran() === 'OWNER'),
  pergi(n, q) {
    const h = '#/' + n + (q && Object.keys(q).length ? '?' + new URLSearchParams(q) : '');
    if (location.hash === h) App.rute(); else location.hash = h;
  },
  rute() {
    if (!App._shell || !App.sesi) return;
    // Tautan aktivasi dibuka saat sudah masuk: kode akses selalu membuat toko BARU (satu email = satu toko)
    const ha = location.hash.match(/^#aktivasi(?:=([A-Za-z0-9-]+))?/);
    if (ha) {
      if (App.peran() !== 'OWNER') return App.pergi('sa-kode');
      history.replaceState(null, '', location.pathname + location.search + '#/dashboard');
      if (!ha[1]) return App.rute();   // tautan produk Lynk dibuka lagi setelah toko aktif: langsung ke dashboard
      UI.konfirmasi('Kode akses dipakai untuk membuat <b>toko baru</b> dengan email lain. Keluar dari akun ini lalu aktifkan toko baru?', { ok: 'Keluar & aktifkan' }).then(ya => {
        if (!ya) return App.rute();
        App.keluar(null).then(() => { if (!App.sesi) App.aktivasi(ha[1]); });
      });
      return;
    }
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

/* ============================================================
   PASANG APLIKASI (PWA): ikon di layar HP/laptop, terbuka layar penuh tanpa bilah browser
   Android/Chrome/Edge: jendela pasang bawaan (beforeinstallprompt, ditangkap di index.html).
   iPhone/iPad: tidak ada jendela otomatis, jadi tampilkan langkah lewat tombol Bagikan.
   ============================================================ */
const Pasang = {
  terpasang: () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches,
  ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  /** Ada cara memasang di perangkat ini? (jendela bawaan, iPhone, atau Android lewat menu browser) */
  bisa: () => !Pasang.terpasang() && !API.demo() && (!!window._promptPasang || Pasang.ios() || /Android/i.test(navigator.userAgent)),
  async mulai() {
    const p = window._promptPasang;
    if (p) {
      window._promptPasang = null;
      try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === 'accepted') Pasang.selesai(); } catch (e) { Pasang.panduan(); }
      return;
    }
    Pasang.panduan();
  },
  panduan() {
    const ios = Pasang.ios(), bawaan = App.dalamApp();
    const langkah = bawaan
      ? ['Anda sedang membuka MaterialKu dari dalam WhatsApp/Instagram. Ketuk <b>⋮</b> atau <b>…</b> lalu pilih <b>' + (ios ? 'Buka di Safari' : 'Buka di Chrome') + '</b>.', 'Setelah terbuka di ' + (ios ? 'Safari' : 'Chrome') + ', ketuk lagi tombol <b>Pasang</b>.']
      : ios
        ? ['Buka alamat ini di <b>Safari</b>.', 'Ketuk tombol <b>Bagikan</b> ' + ic('share', 'sm') + ' (kotak dengan panah ke atas) di bawah atau atas layar.', 'Gulir lalu pilih <b>Tambah ke Layar Utama</b>, kemudian ketuk <b>Tambah</b>.']
        : ['Ketuk menu <b>⋮</b> di kanan atas Chrome.', 'Pilih <b>Instal dan buat pintasan</b>. Di versi Chrome lain namanya <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.', 'Ketuk <b>Instal</b>. Ikon MaterialKu muncul di layar HP.'];
    const m = UI.modal({
      judul: 'Pasang MaterialKu di ' + (ios ? 'iPhone' : 'HP'), ukuran: 'sm',
      isi: '<ol class="sambut-l">' + langkah.map(x => '<li>' + x + '</li>').join('') + '</ol>' +
        '<div class="small muted mt">Setelah terpasang, buka MaterialKu dari ikonnya. Tampil layar penuh seperti aplikasi biasa, tanpa Play Store atau App Store.</div>',
      kaki: '<button class="btn primary" data-ok>Mengerti</button>'
    });
    $('[data-ok]', m.el).onclick = () => m.tutup();
  },
  selesai() { LS.set('pasang_tutup', Date.now()); Bus.emit('pasang'); },
  /** Banner di Beranda. Disembunyikan 30 hari setelah ditutup. */
  banner(el) {
    if (!el) return;
    const tutup = LS.get('pasang_tutup');
    if (!Pasang.bisa() || (tutup && Date.now() - tutup < 30 * 864e5)) { el.innerHTML = ''; return; }
    el.innerHTML = '<div class="banner info pasang-b">' + ic('phone') + '<div><b>Pasang MaterialKu di layar ' + (Pasang.ios() ? 'iPhone' : 'HP') + '</b><div class="small">Sekali ketuk dari ikon, terbuka layar penuh seperti aplikasi. Gratis, tanpa Play Store.</div></div>' +
      '<button class="btn sm primary" data-pasang>' + ic('download') + 'Pasang</button><button class="icon-btn" data-nanti title="Nanti saja" aria-label="Nanti saja">' + ic('x') + '</button></div>';
    $('[data-pasang]', el).onclick = () => Pasang.mulai();
    $('[data-nanti]', el).onclick = () => { LS.set('pasang_tutup', Date.now()); el.innerHTML = ''; };
  }
};
window.addEventListener('mk-pasang', () => Bus.emit('pasang'));
window.addEventListener('appinstalled', () => { window._promptPasang = null; Pasang.selesai(); UI.toast('MaterialKu terpasang. Buka dari ikonnya di layar utama.', 'ok', 5000); });
window.Pasang = Pasang;
window.App = App; window.Hal = Hal;
