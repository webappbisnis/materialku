/* MaterialKu — Pengaturan toko: profil & logo, printer, editor template struk, operasional, notifikasi, perangkat */
'use strict';
Hal.pengaturan = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'toko';
    Tab.bar($('[data-tabs]', el), [['toko', 'Profil toko'], ['struk', 'Struk & printer'], ['operasional', 'Operasional'], ['notif', 'Notifikasi WA'], ['perangkat', 'Perangkat']], tab, t => Atur.buka($('[data-isi]', el), t));
    Atur.buka($('[data-isi]', el), tab);
  }
};

const Atur = {
  set: () => Object.assign({}, (App.boot && App.boot.pengaturan) || {}),
  buka(el, t) { this[t](el); },
  /** Simpan sebagian pengaturan lalu perbarui boot lokal & mesin struk */
  async simpan(nilai) {
    const s = await API.call('toko.simpanPengaturan', { nilai });
    App.boot.pengaturan = s;
    App.boot.struk = App.boot.struk || {};
    App.boot.struk.printer = { lebar: num(s.lebar_struk) || 58, metode: s.metode_cetak || 'dialog', rangkap: num(s.rangkap) || 1, potong: s.potong_otomatis === '1', ultra: s.ultra_hemat === '1' };
    if (s.nama_toko) App.boot.toko.nama = App.boot.toko.nama || s.nama_toko;
    LS.set('boot_' + App.tokoId(), App.boot);
    Struk.pasang(App.boot);
    API.lupakan('toko.');
    UI.toast('Pengaturan disimpan', 'ok');
    return s;
  },

  toko(el) {
    const s = this.set();
    let logo = s.logo || '';
    el.innerHTML = '<div class="grid g2 g-1m" style="align-items:start"><form class="card stack" data-f><div class="card-title">' + ic('store') + 'Identitas di struk & nota</div>' +
      '<div class="field"><label>Nama toko</label><input class="inp" name="nama_toko" value="' + esc(s.nama_toko || App.toko().nama || '') + '"></div>' +
      '<div class="field"><label>Alamat</label><textarea class="inp" name="alamat" rows="2">' + esc(s.alamat || '') + '</textarea></div>' +
      '<div class="field"><label>No. WhatsApp toko</label><input class="inp" name="no_hp" inputmode="tel" value="' + esc(F.hp(s.no_hp || '')) + '"><div class="hint">Dicetak di struk dan dipakai sebagai tujuan notifikasi WA untuk pemilik.</div></div>' +
      '<div class="field"><label>Pesan kaki struk</label><textarea class="inp" name="footer_nota" rows="3">' + esc(s.footer_nota || '') + '</textarea></div>' +
      '<div class="field"><label>Logo (hitam putih paling bagus di printer thermal)</label><div class="row gap-s"><div data-logo style="width:72px;height:72px;border-radius:14px;border:1px dashed var(--line);display:grid;place-items:center;overflow:hidden;background:#fff"></div><div class="stack gap-s"><button type="button" class="btn sm" data-pl>' + ic('upload') + 'Pilih logo</button><button type="button" class="btn sm ghost" data-hl>' + ic('trash') + 'Hapus</button></div></div></div>' +
      '<button class="btn primary" data-s>' + ic('check') + 'Simpan profil</button></form>' +
      '<div class="card"><div class="card-title">' + ic('eye') + 'Contoh tampilan di struk</div><div class="paper-wrap" tabindex="0" data-prev></div></div></div>';
    const f = $('[data-f]', el);
    const prev = () => {
      const d = Struk.contoh('STRUK'); Object.assign(d, { TOKO_NAMA: f.nama_toko.value, TOKO_ALAMAT: f.alamat.value, TOKO_WA: f.no_hp.value, FOOTER: f.footer_nota.value, LOGO: logo });
      $('[data-prev]', el).innerHTML = Struk.html(Struk.render(Struk.tpl('STRUK'), d, Struk.cfg.printer.lebar).slice(0, 26), Struk.cfg.printer.lebar);
      $('[data-logo]', el).innerHTML = logo ? '<img src="' + logo + '" alt="logo" style="max-width:100%;max-height:100%">' : ic('image');
    };
    $$('input,textarea', f).forEach(i => i.addEventListener('input', debounce(prev, 150)));
    $('[data-pl]', el).onclick = async () => {
      const file = await UI.pilihBerkas('image/png,image/jpeg,image/webp'); if (!file) return;
      try {
        let r = await UI.kompresGambar(file, 300, .8);
        if (r.data.length > 46000) r = await UI.kompresGambar(file, 200, .7);
        if (r.data.length > 46000) throw new Error('Logo terlalu besar, gunakan gambar yang lebih sederhana');
        logo = r.data; prev();
      } catch (e) { UI.toast(e.message, 'bad'); }
    };
    $('[data-hl]', el).onclick = () => { logo = ''; prev(); };
    f.onsubmit = e => {
      e.preventDefault();
      UI.sibuk($('[data-s]', f), async () => {
        const d = Object.fromEntries(new FormData(f));
        d.logo = logo || (s.logo ? '__HAPUS__' : '');
        if (!d.logo) delete d.logo;
        await this.simpan(d);
      });
    };
    prev();
  },

  struk(el) {
    const s = this.set(), lokal = LS.get('printer_lokal') || {};
    let jenis = 'STRUK', isi = Struk.tpl(jenis);
    el.innerHTML = '<div class="stack"><div class="grid g2 g-1m" style="align-items:start"><form class="card stack" data-p><div class="card-title">' + ic('print') + 'Printer bawaan toko</div>' +
      '<div class="fgrid"><div class="field"><label>Lebar kertas</label><select class="inp" name="lebar_struk"><option value="58">58 mm (32 kolom)</option><option value="80">80 mm (48 kolom)</option></select></div>' +
      '<div class="field"><label>Cara cetak</label><select class="inp" name="metode_cetak"><option value="dialog">Dialog cetak (printer USB/LAN)</option><option value="bluetooth">Bluetooth langsung (Chrome)</option><option value="rawbt">Aplikasi RawBT (Android)</option></select></div>' +
      '<div class="field"><label>Rangkap</label><select class="inp" name="rangkap"><option>1</option><option>2</option><option>3</option></select></div></div>' +
      '<label class="check"><input type="checkbox" name="potong_otomatis"> Potong kertas otomatis</label><label class="check"><input type="checkbox" name="ultra_hemat"> Mode ultra hemat kertas (tanpa logo & baris kosong)</label>' +
      '<div class="banner info small">' + ic('info') + '<div>Perangkat ini memakai: <b data-lok></b>. Pilihan di jendela cetak disimpan khusus untuk perangkat ini.</div><button type="button" class="btn sm" data-rl>Ikuti bawaan</button></div>' +
      '<div class="row gap-s"><button class="btn primary" data-s>' + ic('check') + 'Simpan</button><button type="button" class="btn" data-tes>' + ic('print') + 'Tes cetak</button></div></form>' +
      '<div class="card stack"><div class="card-title">' + ic('bt') + 'Petunjuk singkat</div><div class="small" style="line-height:1.7"><b>Printer USB/LAN (komputer kasir):</b> pakai "Dialog cetak", pilih printer thermal, atur ukuran kertas 58/80 mm dan margin "None".<br><b>Printer Bluetooth + HP Android (Chrome):</b> pilih "Bluetooth langsung"; saat pertama kali, Chrome menampilkan daftar printer untuk dipasangkan.<br><b>Printer Bluetooth lama (HP Android):</b> pasang aplikasi RawBT dari Play Store, lalu pilih "Aplikasi RawBT".<br><b>iPhone:</b> Safari belum bisa mencetak langsung ke printer Bluetooth, dan RawBT hanya ada di Android. Pakai "Dialog cetak" untuk printer AirPrint, atau simpan struk sebagai gambar (Unduh PNG) lalu cetak lewat aplikasi bawaan printer.</div></div></div>' +
      '<div class="card"><div class="card-title">' + ic('brush') + 'Editor template<span class="more"><select class="inp sm" data-j aria-label="Jenis template">' + Object.keys(Struk.NAMA).map(k => '<option value="' + k + '">' + esc(Struk.NAMA[k]) + '</option>').join('') + '</select></span></div>' +
      '<div class="grid g2 g-1m" style="align-items:start"><div class="stack"><textarea class="inp" data-t rows="22" spellcheck="false" style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px;line-height:1.5"></textarea>' +
      '<details class="small"><summary class="bold" style="cursor:pointer">Panduan kode template</summary><div style="line-height:1.8;margin-top:6px"><code>[C]</code> tengah · <code>[L]</code> kiri · <code>[R]</code> kanan · <code>[B]</code> tebal · <code>[2]</code> besar · <code>[LR]kiri||kanan</code><br><code>[-]</code> garis · <code>[=]</code> garis ganda · <code>[BOX]</code> teks sorot · <code>[QR]</code> QR verifikasi · <code>[BAR]isi</code> barcode · <code>[LOGO]</code> · <code>[FEED]</code> · <code>[CUT]</code><br><code>{{TOTAL|rp}}</code> · <code>{{QTY|angka}}</code> · <code>{{TANGGAL|tgl}}</code> · <code>{{TOTAL|terbilang:rupiah}}</code> · <code>{{DISKON|kosong0|rp}}</code><br><code>{{#ITEM}}…{{/ITEM}}</code> ulangi barang · <code>{{?KUNCI}}…{{/KUNCI}}</code> tampil bila ada · <code>// komentar</code></div><div class="mt-s" data-var></div></details>' +
      '<div class="row wrap gap-s"><button class="btn primary" data-st>' + ic('check') + 'Simpan template</button><button class="btn" data-riw>' + ic('history') + 'Versi lama</button><button class="btn ghost" data-rs>Kembalikan bawaan</button></div></div>' +
      '<div><div class="row between" style="margin-bottom:8px"><span class="small muted">Pratinjau langsung</span><div class="seg" data-w><button data-l="58">58</button><button data-l="80">80</button></div></div><div class="paper-wrap" tabindex="0" data-prev></div></div></div></div></div>';
    const p = $('[data-p]', el);
    p.lebar_struk.value = s.lebar_struk || '58'; p.metode_cetak.value = s.metode_cetak || 'dialog'; p.rangkap.value = s.rangkap || '1';
    p.potong_otomatis.checked = s.potong_otomatis === '1'; p.ultra_hemat.checked = s.ultra_hemat === '1';
    const lok = () => { const l = LS.get('printer_lokal') || {}; $('[data-lok]', el).textContent = ({ dialog: 'dialog cetak', bluetooth: 'Bluetooth', rawbt: 'RawBT' }[l.metode || s.metode_cetak || 'dialog']) + (l.metode ? ' (khusus perangkat ini)' : ' (bawaan toko)'); };
    lok();
    $('[data-rl]', el).onclick = () => { LS.del('printer_lokal'); Struk.pasang(App.boot); lok(); UI.toast('Perangkat ini mengikuti pengaturan bawaan toko', 'ok'); };
    p.onsubmit = e => { e.preventDefault(); UI.sibuk($('[data-s]', p), () => this.simpan({ lebar_struk: p.lebar_struk.value, metode_cetak: p.metode_cetak.value, rangkap: p.rangkap.value, potong_otomatis: p.potong_otomatis.checked ? '1' : '0', ultra_hemat: p.ultra_hemat.checked ? '1' : '0' })); };
    $('[data-tes]', el).onclick = () => Struk.pratinjau({ jenis: 'STRUK', data: Struk.contoh('STRUK'), judul: 'Tes cetak' });
    let lebar = num(Struk.cfg.printer.lebar) || 58;
    const t = $('[data-t]', el);
    const prev = () => {
      try { $('[data-prev]', el).innerHTML = Struk.html(Struk.render(isi, Struk.contoh(jenis), lebar), lebar); Struk.isiGambar($('[data-prev]', el)); }
      catch (e) { $('[data-prev]', el).innerHTML = '<div class="banner danger small">' + esc(e.message) + '</div>'; }
      $$('[data-l]', el).forEach(b => b.classList.toggle('on', +b.dataset.l === lebar));
      $('[data-var]', el).innerHTML = '<b>Variabel tersedia:</b> ' + Object.keys(Struk.contoh(jenis)).map(k => '<code>{{' + k + '}}</code>').join(' ');
    };
    const pilihJenis = j => { jenis = j; isi = Struk.tpl(j); t.value = isi; prev(); };
    t.oninput = debounce(() => { isi = t.value; prev(); }, 120);
    $('[data-j]', el).onchange = e => pilihJenis(e.target.value);
    $$('[data-l]', el).forEach(b => b.onclick = () => { lebar = +b.dataset.l; prev(); });
    const pasangTpl = r => { App.boot.struk = Object.assign(App.boot.struk || {}, { templates: r.templates }); LS.set('boot_' + App.tokoId(), App.boot); Struk.pasang(App.boot); };
    $('[data-st]', el).onclick = e => UI.sibuk(e.currentTarget, async () => { pasangTpl(await API.call('struk.simpan', { jenis, isi: t.value })); API.lupakan('struk.'); UI.toast('Template ' + Struk.NAMA[jenis] + ' disimpan', 'ok'); });
    $('[data-rs]', el).onclick = async () => {
      if (!(await UI.konfirmasi('Kembalikan template ' + Struk.NAMA[jenis] + ' ke bawaan? Versi sekarang tetap tersimpan di riwayat.'))) return;
      try { pasangTpl(await API.call('struk.reset', { jenis })); API.lupakan('struk.'); pilihJenis(jenis); UI.toast('Template dikembalikan', 'ok'); } catch (er) { UI.toast(er.message, 'bad'); }
    };
    $('[data-riw]', el).onclick = async () => {
      const m = UI.modal({ judul: 'Versi template · ' + Struk.NAMA[jenis], laci: true, isi: UI.skel(4) });
      try {
        const rows = await API.call('struk.riwayat', { jenis }, { solo: true });
        m.body.innerHTML = rows.length ? '<div class="list">' + rows.map((r, i) => '<div class="li"><div class="grow"><div class="ttl">Versi ' + r.versi + (r.aktif ? ' <span class="badge ok">aktif</span>' : '') + '</div><div class="meta">' + F.tglJam(r.diubah) + ' · ' + esc(r.oleh || '') + '</div></div><button class="btn sm" data-v="' + i + '">Pakai di editor</button></div>').join('') + '</div>' : UI.kosong('Belum ada versi tersimpan. Template bawaan sedang dipakai.', 'history');
        $$('[data-v]', m.body).forEach(b => b.onclick = () => { isi = rows[+b.dataset.v].isi; t.value = isi; prev(); m.tutup(); UI.toast('Versi dimuat ke editor. Klik Simpan template untuk memakainya.', 'ok', 3500); });
      } catch (er) { m.body.innerHTML = UI.kosong(er.message, 'alert'); }
    };
    $('[data-j]', el).value = jenis; t.value = isi; prev();
  },

  operasional(el) {
    const s = this.set();
    el.innerHTML = '<form class="card stack" data-f style="max-width:760px"><div class="card-title">' + ic('sliders') + 'Aturan transaksi</div>' +
      '<label class="check"><input type="checkbox" name="izinkan_stok_minus"> Boleh menjual walau stok di sistem kurang (stok bisa minus)</label><div class="hint" style="margin-top:-6px">Berguna bila barang datang lebih dulu sebelum dicatat. Matikan agar kasir tidak bisa menjual melebihi stok.</div>' +
      '<div class="field" style="max-width:240px"><label>Tempo hutang bawaan (hari)</label><input class="inp num" name="tempo_hari" inputmode="numeric" value="' + esc(s.tempo_hari || '30') + '"></div>' +
      '<div class="banner info small">' + ic('info') + '<div>Tiga daftar di bawah sama persis dengan pilihan di form barang, sesuai urutan di sini. Yang masih dipakai barang tidak bisa dihapus dari daftar. Yang baru bisa ditambah di sini atau langsung dari pilihannya (<b>+ … baru</b>).</div></div>' +
      '<div class="field"><label>Kategori barang (pisahkan dengan koma)</label><textarea class="inp" name="kategori_barang" rows="3">' + esc(Barang.daftarPilihan('kategori').join(', ')) + '</textarea></div>' +
      '<div class="field"><label>Satuan barang (pisahkan dengan koma)</label><textarea class="inp" name="satuan_barang" rows="2">' + esc(Barang.daftarPilihan('satuan').join(', ')) + '</textarea></div>' +
      '<div class="field"><label>Lokasi rak (pisahkan dengan koma)</label><textarea class="inp" name="rak_barang" rows="2" placeholder="mis. A1, A2, B1, Gudang belakang">' + esc(Barang.daftarPilihan('rak').join(', ')) + '</textarea></div>' +
      '<div class="field"><label>Kategori pengeluaran (pisahkan dengan koma)</label><textarea class="inp" name="kategori_pengeluaran" rows="2">' + esc(s.kategori_pengeluaran || '') + '</textarea></div>' +
      '<button class="btn primary" data-s style="align-self:flex-start">' + ic('check') + 'Simpan</button></form>';
    const f = $('[data-f]', el);
    f.izinkan_stok_minus.checked = s.izinkan_stok_minus !== '0';
    f.onsubmit = e => {
      e.preventDefault();
      const rapi = v => v.split(',').map(x => x.trim()).filter(Boolean).join(',');
      UI.sibuk($('[data-s]', f), async () => {
        const s = await this.simpan({ izinkan_stok_minus: f.izinkan_stok_minus.checked ? '1' : '0', tempo_hari: String(Math.max(1, Math.round(num(f.tempo_hari.value)) || 30)), kategori_barang: rapi(f.kategori_barang.value), satuan_barang: rapi(f.satuan_barang.value), rak_barang: rapi(f.rak_barang.value), kategori_pengeluaran: rapi(f.kategori_pengeluaran.value) });
        // Backend lama (sebelum 1.1.2) belum mengenal satuan_barang dan diam-diam mengabaikannya
        if (s && s.satuan_barang === undefined) { UI.toast('Daftar satuan & rak belum tersimpan: server masih versi lama. Perbarui backend (00_Config.gs) lalu deploy versi baru.', 'warn', 7000); return; }
        // Tampilkan ulang daftar persis seperti pilihan di form; beri tahu yang tidak bisa dihapus karena masih dipakai
        const tetap = [];
        [['kategori', 'kategori_barang', 'Kategori'], ['satuan', 'satuan_barang', 'Satuan'], ['rak', 'rak_barang', 'Rak']].forEach(([j, nm, label]) => {
          const isi = rapi(f[nm].value).toLowerCase().split(','), sisa = [...new Set(Barang.dipakaiPilihan(j))].filter(v => isi.indexOf(v.toLowerCase()) < 0);
          if (sisa.length) tetap.push(label + ' ' + sisa.join(', '));
          f[nm].value = Barang.daftarPilihan(j).join(', ');
        });
        if (tetap.length) UI.toast('Tersimpan. Masih dipakai barang, jadi tetap ada di daftar: ' + tetap.join('; '), 'warn', 8000);
      });
    };
  },

  notif(el) {
    const s = this.set();
    const opsi = [['notif_wa', 'Aktifkan notifikasi ke pemilik', 'Saklar utama. Bila mati, tidak ada notifikasi (WA maupun email) untuk toko ini.'], ['notif_ringkasan', 'Ringkasan harian setiap malam', 'Omzet, laba, pengeluaran, piutang baru, dan kas masuk hari itu.'], ['notif_stok', 'Peringatan stok menipis', 'Dikirim maksimal sekali sehari per barang saat stok menyentuh batas minimum.'], ['notif_tempo', 'Pengingat jatuh tempo', 'Setiap pagi: piutang pelanggan yang jatuh tempo dan hutang supplier yang jatuh tempo 3 hari lagi.']];
    el.innerHTML = '<div class="stack" style="max-width:760px"><div class="card stack" data-fon>' + UI.skel(2, 40) + '</div>' +
      '<form class="card stack" data-f><div class="card-title">' + ic('bell') + 'Pesan apa saja yang dikirim</div>' +
      '<div class="banner info small">' + ic('info') + '<div>Pesan WA dikirim lewat akun Fonnte toko di atas ke nomor penerima yang tertulis di sana. Tanpa token Fonnte, WA tidak dikirim; ringkasan harian tetap bisa masuk lewat email pemilik.</div></div>' +
      opsi.map(([k, l, h]) => '<label class="row between" style="gap:14px;padding:10px 0;border-bottom:1px solid var(--line-2)"><div><div class="bold">' + l + '</div><div class="small muted">' + h + '</div></div><span class="switch"><input type="checkbox" name="' + k + '" ' + (s[k] !== '0' ? 'checked' : '') + '><span></span></span></label>').join('') +
      '<button class="btn primary" data-s style="align-self:flex-start">' + ic('check') + 'Simpan</button></form></div>';
    const f = $('[data-f]', el);
    f.onsubmit = e => { e.preventDefault(); const n = {}; opsi.forEach(([k]) => n[k] = f[k].checked ? '1' : '0'); UI.sibuk($('[data-s]', f), () => this.simpan(n)); };
    this.fonnte($('[data-fon]', el));
  },

  /** Kartu token Fonnte milik toko. Token tidak pernah dikirim balik ke browser, hanya versi tersamar. */
  fonnte(el, d) {
    if (!d) {
      API.call('toko.fonnte', {}, { solo: true }).then(x => { if (el.isConnected) this.fonnte(el, x); })
        .catch(e => { if (el.isConnected) el.innerHTML = '<div class="card-title">' + ic('wa') + 'WhatsApp toko (Fonnte)</div><div class="banner small">' + ic('alert') + '<div>' + esc(e.message) + '</div></div>'; });
      return;
    }
    const st = d.status || {}, ganti = !d.ada;
    let info = '';
    if (d.ada && st.ok === true) info = '<div class="sum"><div class="r"><span class="muted">Nomor pengirim</span><b>' + esc(F.hp(st.nomor) || st.nomor || '-') + '</b></div>' +
      '<div class="r"><span class="muted">Status perangkat</span><b>' + (st.terhubung === false ? '<span class="badge bad">terputus</span>' : st.terhubung ? '<span class="badge ok">terhubung</span>' : '-') + '</b></div>' +
      (st.kuota ? '<div class="r"><span class="muted">Sisa kuota Fonnte</span><b>' + esc(st.kuota) + '</b></div>' : '') + '</div>' +
      (st.terhubung === false ? '<div class="banner small">' + ic('alert') + '<div>Nomor WA belum tersambung di Fonnte. Buka fonnte.com → menu <b>Device</b> → <b>Connect</b>, lalu pindai QR dari WhatsApp di HP.</div></div>' : '');
    else if (d.ada && st.ok === false) info = '<div class="banner small">' + ic('alert') + '<div>Token ditolak Fonnte' + (st.alasan ? ' (' + esc(st.alasan) + ')' : '') + '. Salin ulang token dari menu Device di fonnte.com lalu tekan Ganti token.</div></div>';
    else if (d.ada) info = '<div class="small muted">Status Fonnte belum bisa dicek saat ini. Coba lagi nanti.</div>';
    el.innerHTML = '<div class="row between wrap gap-s"><div class="card-title" style="margin:0">' + ic('wa') + 'WhatsApp toko (Fonnte)</div>' + (d.ada ? '<span class="badge ok">tersimpan · ' + esc(d.samaran) + '</span>' : '<span class="badge warn">belum diisi</span>') + '</div>' +
      '<div class="small" style="line-height:1.6">Notifikasi toko (ringkasan harian, stok menipis, jatuh tempo) dikirim dari <b>nomor WhatsApp Anda sendiri</b> lewat layanan Fonnte. Caranya: daftar di fonnte.com, hubungkan nomor WA di menu <b>Device</b>, salin <b>Token</b>-nya, lalu tempel di sini.</div>' +
      info +
      '<div class="small">Penerima: ' + (d.tujuan ? '<b>' + esc(F.hp(d.tujuan)) + '</b> <span class="muted">(No. WhatsApp toko di tab Profil toko)</span>' : '<b>belum ada</b> <span class="muted">— isi No. WhatsApp toko di tab Profil toko</span>') + '</div>' +
      '<form class="stack" data-tf' + (ganti ? '' : ' style="display:none"') + '><div class="field"><label>Token Fonnte</label><input class="inp" name="token" type="password" autocomplete="off" spellcheck="false" placeholder="tempel token dari menu Device di fonnte.com"><div class="hint">Disimpan di server, tidak ditampilkan lagi utuh. Token dicek ke Fonnte saat disimpan.</div></div>' +
      '<div class="row wrap gap-s"><button class="btn primary" data-ts>' + ic('key') + 'Simpan token</button>' + (d.ada ? '<button type="button" class="btn ghost" data-tb>Batal</button>' : '<a class="btn ghost" href="https://fonnte.com" target="_blank" rel="noopener">' + ic('link') + 'Buka fonnte.com</a>') + '</div></form>' +
      (d.ada ? '<div class="row wrap gap-s" data-ta><button class="btn" data-uji>' + ic('send') + 'Kirim pesan uji</button><button class="btn ghost" data-gt>' + ic('key') + 'Ganti token</button><button class="btn ghost" data-hp>' + ic('trash') + 'Hapus</button></div>' : '') +
      '<div class="small muted">Tip: gunakan nomor pengirim yang berbeda dari nomor WA toko, agar pesan masuk sebagai chat baru dan berbunyi.</div>';
    const tf = $('[data-tf]', el), ta = $('[data-ta]', el);
    tf.onsubmit = e => {
      e.preventDefault();
      const token = tf.token.value.trim();
      if (!token) return UI.toast('Tempel token Fonnte dulu', 'warn');
      UI.sibuk($('[data-ts]', tf), async () => { const x = await API.call('toko.fonnte.simpan', { token }); UI.toast('Token Fonnte toko disimpan', 'ok'); this.fonnte(el, x); }).catch(() => {});
    };
    if (!ta) return;
    $('[data-tb]', tf).onclick = () => { tf.style.display = 'none'; ta.style.display = ''; };
    $('[data-gt]', ta).onclick = () => { tf.style.display = ''; ta.style.display = 'none'; tf.token.focus(); };
    $('[data-uji]', ta).onclick = e => UI.sibuk(e.currentTarget, async () => { const x = await API.call('toko.fonnte.uji', {}); UI.toast('Pesan uji dikirim ke ' + (F.hp(x.tujuan) || x.tujuan) + '. Cek WhatsApp toko.', 'ok', 5000); }).catch(() => {});
    $('[data-hp]', ta).onclick = async e => {
      const b = e.currentTarget;
      if (!(await UI.konfirmasi('Hapus token Fonnte toko? Setelah dihapus, notifikasi WA untuk toko ini berhenti.'))) return;
      UI.sibuk(b, async () => { const x = await API.call('toko.fonnte.simpan', { hapus: true }); UI.toast('Token Fonnte toko dihapus', 'ok'); this.fonnte(el, x); }).catch(() => {});
    };
  },

  perangkat(el) {
    const antre = Outbox.daftar(), pool = Outbox.pool();
    let pakai = 0; Object.keys(localStorage).forEach(k => { if (k.startsWith('mk_')) pakai += (localStorage.getItem(k) || '').length; });
    el.innerHTML = '<div class="grid g2 g-1m" style="align-items:start"><div class="card stack"><div class="card-title">' + ic('phone') + 'Perangkat ini</div><div class="sum">' +
      '<div class="r"><span class="muted">ID perangkat</span><b>' + esc(Kasir.perangkat()) + '</b></div><div class="r"><span class="muted">Nota dalam antrean kirim</span><b>' + antre.length + '</b></div>' +
      '<div class="r"><span class="muted">Nomor nota cadangan</span><b>' + pool.length + ' (' + esc(pool[0] || '-') + ' … ' + esc(pool[pool.length - 1] || '-') + ')</b></div>' +
      '<div class="r"><span class="muted">Barang tersimpan lokal</span><b>' + F.angka(DB.barang.length) + '</b></div><div class="r"><span class="muted">Pelanggan / supplier lokal</span><b>' + DB.pelanggan.length + ' / ' + DB.supplier.length + '</b></div>' +
      '<div class="r"><span class="muted">Penyimpanan dipakai</span><b>' + F.angka(pakai / 1024, 0) + ' KB</b></div><div class="r"><span class="muted">Versi aplikasi</span><b>' + esc(window.APP_VERSI || '1.0.0') + (API.demo() ? ' · demo' : '') + '</b></div></div>' +
      '<div class="row wrap gap-s"><button class="btn" data-ob>' + ic('refresh') + 'Lihat antrean nota</button><button class="btn" data-sk>' + ic('cloud') + 'Sinkron ulang data</button><button class="btn ghost" data-bc>' + ic('trash') + 'Bersihkan cache laporan</button></div></div>' +
      '<div class="card stack"><div class="card-title">' + ic('zap') + 'Kenapa aplikasi terasa instan?</div><div class="small" style="line-height:1.7">Daftar barang, harga, pelanggan, dan stok disimpan di perangkat ini dan disinkronkan otomatis hanya bila ada perubahan. Nota disimpan dulu di perangkat (dengan nomor yang sudah dipesan dari server) lalu dikirim di belakang layar, sehingga kasir tetap bisa berjalan saat sinyal lemah.<br><br><b>Jangan hapus data browser</b> selagi masih ada nota dalam antrean.</div>' +
      (Pasang.terpasang() ? '<div class="small muted">' + ic('check', 'sm') + ' Sudah dibuka sebagai aplikasi terpasang.</div>' : '<button class="btn" data-pasang style="align-self:flex-start">' + ic('download') + 'Pasang di layar utama</button>') + '</div></div>';
    $('[data-ob]', el).onclick = () => App.panelOutbox();
    $('[data-sk]', el).onclick = e => UI.sibuk(e.currentTarget, async () => { await DB.sinkron(true); await Outbox.isiPool(); UI.toast('Data perangkat diperbarui', 'ok'); this.perangkat(el); });
    $('[data-bc]', el).onclick = () => { API._mem.clear(); LS.bersihkanCache(); UI.toast('Cache laporan dibersihkan', 'ok'); this.perangkat(el); };
    const bp = $('[data-pasang]', el); if (bp) bp.onclick = () => Pasang.mulai();
  }
};
window.Atur = Atur;
