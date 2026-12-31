/* MaterialKu — menu Tutorial: video panduan YouTube ("Tidak publik") yang diputar di dalam aplikasi.
   Pemilik toko menonton (Hal.tutorial); Super Admin mengatur daftar & urutannya (Hal['sa-tutorial']). */
'use strict';
const Tutorial = {
  MAKS: 40,
  /** Daftar bawaan, sama dengan TUTORIAL_BAWAAN di backend (00_Config.gs). Dipakai mode demo. */
  BAWAAN: {
    playlist: 'PLdZVHY4fw6ME',
    video: [
      ['DXUQzWlRiuY', 'Masuk pertama kali', 'Cara masuk ke MaterialKu pertama kali setelah membeli: buka tautan dari pesan pembelian, lalu masuk dengan Google memakai email yang dipakai saat membeli.'],
      ['xE9iDRJBEC8', 'Pasang di HP', 'Pasang MaterialKu di layar HP supaya punya ikon sendiri dan terbuka layar penuh seperti aplikasi biasa. Gratis, tanpa Play Store. Untuk Android lewat Chrome dan iPhone lewat Safari.'],
      ['6D769G1IF7I', 'Profil toko & printer struk', 'Isi nama toko, alamat, dan nomor WhatsApp toko yang tercetak di struk, lalu atur printer struk.'],
      ['cHEdK8kjfVA', 'Menambah barang', 'Tambah barang baru: foto, nama, kode atau barcode, kategori, satuan, stok awal, stok minimum, harga beli dan harga jual, serta satuan lain seperti dus.'],
      ['6H-dGd2Yc6E', 'Impor barang dari Excel', 'Masukkan ratusan barang sekaligus dari Excel: unduh template, isi, lalu impor. Cara yang sama berlaku untuk data pelanggan dan supplier.'],
      ['2PrqutWrMTw', 'Transaksi di kasir', 'Buat nota penjualan tunai di Kasir: cari atau scan barang, atur jumlah, terima pembayaran, lalu cetak atau kirim struknya.'],
      ['fn8yvlET9Rg', 'Jual tempo & terima cicilan', 'Catat penjualan yang dibayar belakangan sebagai piutang lengkap dengan tanggal jatuh tempo, lalu terima cicilan dari pelanggan.'],
      ['LCO5NaCQLZU', 'Belanja ke supplier', 'Catat barang masuk dari supplier. Stok bertambah sendiri dan harga beli ikut diperbarui.'],
      ['pcriujgCL_c', 'Cek stok', 'Lihat barang yang menipis atau habis, buka kartu stok, hitung ulang lewat stok opname, dan catat barang rusak atau hilang lewat penyesuaian.'],
      ['TgIp3TOAXv8', 'Riwayat penjualan', 'Cari nota per rentang waktu, lihat rinciannya, cetak ulang struk, terima pembayaran, batalkan nota, dan unduh daftar penjualan ke Excel.']
    ]
  },
  /** ID video (11 huruf) dari link apa pun: youtu.be/ID, watch?v=ID, embed/ID, shorts/ID, live/ID, atau ID saja. '' = tidak dikenali */
  idYt(v) {
    const s = String(v == null ? '' : v).trim();
    if (/^[\w-]{11}$/.test(s)) return s;
    const m = s.match(/^(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})(?:[?&#/].*)?$/i);
    return m ? m[1] : '';
  },
  /** ID playlist dari link (…list=ID) atau ID saja. '' = kosong, null = tidak dikenali */
  idPlaylist(v) {
    const s = String(v == null ? '' : v).trim();
    if (!s) return '';
    const m = s.match(/[?&]list=([\w-]{10,64})(?:[&#].*)?$/);
    if (m) return m[1];
    return /^[\w-]{10,64}$/.test(s) ? s : null;
  },
  /** Pemeriksaan yang sama dengan server (saTutorialSimpan_), agar baris yang salah bisa ditunjuk sebelum dikirim */
  periksa(p) {
    const salah = (pesan, baris, f) => Object.assign(new Error(pesan), { baris, f });
    const daftar = Array.isArray(p.video) ? p.video : null;
    if (!daftar) throw salah('Daftar video tidak terbaca.');
    if (daftar.length > Tutorial.MAKS) throw salah('Maksimal ' + Tutorial.MAKS + ' video.');
    const ada = {};
    const video = daftar.map((v, i) => {
      const no = 'Video ke-' + (i + 1); v = v || {};
      const yt = Tutorial.idYt(v.yt);
      if (!yt) throw salah(no + ': link YouTube tidak dikenali. Salin dari tombol Bagikan di YouTube, mis. https://youtu.be/xxxxxxxxxxx', i, 'yt');
      if (ada[yt]) throw salah(no + ': video ini sudah ada di daftar.', i, 'yt');
      ada[yt] = 1;
      const judul = String(v.judul || '').trim(), ringkas = String(v.ringkas || '').trim();
      if (!judul) throw salah(no + ': judul wajib diisi.', i, 'judul');
      if (judul.length > 100) throw salah(no + ': judul terlalu panjang (maksimal 100 huruf).', i, 'judul');
      if (ringkas.length > 300) throw salah(no + ': ringkasan terlalu panjang (maksimal 300 huruf).', i, 'ringkas');
      return { yt, judul, ringkas, aktif: v.aktif !== false };
    });
    const playlist = Tutorial.idPlaylist(p.playlist);
    if (playlist === null) throw salah('Link playlist tidak dikenali. Salin link playlist yang berisi list=…', -1, 'playlist');
    return { playlist, video };
  },
  /** Mode demo: daftar tersimpan, atau bawaan */
  data(simpanan) {
    if (simpanan && Array.isArray(simpanan.video)) return { bawaan: false, playlist: simpanan.playlist || '', video: simpanan.video.map(v => Object.assign({}, v)) };
    return { bawaan: true, playlist: Tutorial.BAWAAN.playlist, video: Tutorial.BAWAAN.video.map(r => ({ yt: r[0], judul: r[1], ringkas: r[2], aktif: true })) };
  },
  gambarKecil: id => 'https://i.ytimg.com/vi/' + encodeURIComponent(id) + '/mqdefault.jpg',
  /** Video yang sudah dibuka di perangkat ini: { idVideo: waktu } */
  tonton: () => LS.get('tutorial_tonton') || {},
  tandai(id) { const t = Tutorial.tonton(); if (!t[id]) { t[id] = Date.now(); LS.set('tutorial_tonton', t); } },
  /** Pemutar di jendela: video diganti di tempat (iframe baru) agar tombol Kembali HP tetap menutup jendela */
  putar(daftar, i, o = {}) {
    const m = UI.modal({
      judul: '', ukuran: 'lg',
      isi: '<div class="tut-layar"></div><p class="small muted tut-ringkas"></p>',
      kaki: daftar.length > 1 ? '<button class="btn ghost" data-sb>' + ic('left') + 'Sebelumnya</button><span class="tut-pos tiny muted" data-pos></span><button class="btn primary" data-br>Berikutnya' + ic('right') + '</button>' : undefined,
      onTutup: o.onTutup
    });
    if (m.kaki && daftar.length > 1) m.kaki.classList.add('tut-kaki');
    const tampil = k => {
      i = k; const v = daftar[k];
      $('.dlg-h h2', m.el).textContent = (daftar.length > 1 ? (k + 1) + '. ' : '') + v.judul;
      $('.tut-ringkas', m.el).textContent = v.ringkas || '';
      const layar = $('.tut-layar', m.el);
      if (!navigator.onLine) layar.innerHTML = UI.kosong('Video butuh koneksi internet. Sambungkan internet, lalu buka lagi.', 'wifioff');
      else {
        const f = document.createElement('iframe');
        f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.yt) + '?rel=0&modestbranding=1&playsinline=1&autoplay=1';
        f.title = 'Video tutorial: ' + v.judul;
        f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        f.allowFullscreen = true;
        f.referrerPolicy = 'strict-origin-when-cross-origin';
        layar.replaceChildren(f);
        if (o.tandai !== false) Tutorial.tandai(v.yt);
      }
      if (daftar.length > 1) {
        $('[data-pos]', m.el).textContent = (k + 1) + ' dari ' + daftar.length;
        $('[data-sb]', m.el).disabled = k === 0;
        $('[data-br]', m.el).disabled = k === daftar.length - 1;
      }
    };
    if (daftar.length > 1) {
      $('[data-sb]', m.el).onclick = () => tampil(i - 1);
      $('[data-br]', m.el).onclick = () => tampil(i + 1);
    }
    tampil(i);
    return m;
  }
};
window.Tutorial = Tutorial;

/* ---------------- Pemilik toko ---------------- */
Hal.tutorial = {
  judul: 'Video tutorial',
  render(el) {
    el.innerHTML = UI.skel(1, 110) + '<div class="tut-grid mt">' + UI.skel(3, 230) + '</div>';
    API.swr('tutorial.list', {}, d => { if (el.isConnected) this.gambar(el, d); }).catch(e => { el.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  gambar(el, d) {
    const vid = (d && d.video) || [];
    if (!vid.length) { el.innerHTML = UI.kosong('Belum ada video tutorial.', 'play'); return; }
    const sudah = Tutorial.tonton(), n = vid.filter(v => sudah[v.yt]).length, lanjut = vid.findIndex(v => !sudah[v.yt]);
    const persen = Math.round(n / vid.length * 100);
    el.innerHTML = '<div class="card tut-atas"><div class="grow stack gap-s">' +
      '<div class="card-title" style="margin:0">' + ic('play') + 'Belajar MaterialKu lewat video</div>' +
      '<div class="small muted">' + vid.length + ' video pendek, berurutan dari langkah pertama. Video diputar di sini tanpa keluar dari aplikasi.</div>' +
      '<div class="row"><div class="bar grow" role="progressbar" aria-label="Video yang sudah ditonton" aria-valuemin="0" aria-valuemax="' + vid.length + '" aria-valuenow="' + n + '"><i style="width:' + persen + '%"></i></div><span class="tiny muted nowrap">' + n + ' dari ' + vid.length + ' sudah ditonton</span></div></div>' +
      '<div class="row wrap gap-s"><button class="btn primary" data-lanjut>' + ic('play') + (lanjut < 0 ? 'Tonton lagi dari awal' : n ? 'Lanjutkan: video ' + (lanjut + 1) : 'Mulai dari video 1') + '</button>' +
      (d.playlist ? '<a class="btn" target="_blank" rel="noopener" href="https://www.youtube.com/playlist?list=' + encodeURIComponent(d.playlist) + '">' + ic('link') + 'Buka di YouTube</a>' : '') + '</div></div>' +
      '<div class="tut-grid mt">' + vid.map((v, k) => '<button class="tut-kartu" data-i="' + k + '">' +
        '<span class="tut-gbr"><img loading="lazy" decoding="async" src="' + Tutorial.gambarKecil(v.yt) + '" alt=""><span class="tut-no">' + (k + 1) + '</span><span class="tut-putar">' + ic('play') + '</span>' +
        (sudah[v.yt] ? '<span class="badge ok tut-sudah">' + ic('check') + 'Sudah ditonton</span>' : '') + '</span>' +
        '<span class="tut-isi"><b>' + esc(v.judul) + '</b>' + (v.ringkas ? '<span class="small muted clamp3">' + esc(v.ringkas) + '</span>' : '') + '</span></button>').join('') + '</div>' +
      (navigator.onLine ? '' : '<div class="banner small mt">' + ic('wifioff') + '<div>Sedang offline. Video tutorial butuh koneksi internet.</div></div>');
    const buka = k => Tutorial.putar(vid, k, { onTutup: () => { if (el.isConnected) this.gambar(el, d); } });
    $('[data-lanjut]', el).onclick = () => buka(lanjut < 0 ? 0 : lanjut);
    $$('[data-i]', el).forEach(b => b.onclick = () => buka(+b.dataset.i));
  }
};

/* ---------------- Super Admin: kelola daftar video ---------------- */
Hal['sa-tutorial'] = {
  judul: 'Video tutorial',
  render(el) {
    el.innerHTML = UI.skel(5);
    API.call('sa.tutorial.get', {}, { solo: true }).then(d => this.gambar(el, d)).catch(e => { el.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  gambar(el, d) {
    const maks = d.maks || Tutorial.MAKS;
    const st = {
      playlist: d.playlist ? 'https://www.youtube.com/playlist?list=' + d.playlist : '',
      video: d.video.map(v => ({ yt: 'https://youtu.be/' + v.yt, judul: v.judul, ringkas: v.ringkas || '', aktif: v.aktif !== false }))
    };
    el.innerHTML = '<div data-wadah><div class="card stack"><div class="row between wrap"><div class="card-title" style="margin:0">' + ic('play') + 'Video menu Tutorial</div>' +
      (d.bawaan ? '<span class="badge info">Memakai daftar bawaan</span>' : '<span class="badge ok">Daftar sudah diatur</span>') + '</div>' +
      '<div class="small muted" style="line-height:1.6">Pemilik toko melihat video ini di menu <b>Tutorial</b>, sesuai urutan di bawah. Video harus berstatus <b>Tidak publik</b> atau <b>Publik</b> dengan penyematan diizinkan. Video <b>Pribadi</b> tidak bisa diputar di aplikasi.</div>' +
      '<div class="field"><label for="tutPl">Link playlist YouTube (opsional)</label><input class="inp" id="tutPl" data-pl value="' + esc(st.playlist) + '" placeholder="https://www.youtube.com/playlist?list=…" spellcheck="false" autocomplete="off"><div class="hint">Muncul sebagai tombol "Buka di YouTube". Kosongkan bila tidak perlu.</div></div></div>' +
      '<div class="stack mt" data-daftar></div>' +
      '<div class="card row wrap gap-s mt tut-aksi"><button class="btn" data-tambah>' + ic('plus') + 'Tambah video</button><span class="grow tiny muted" data-ubah></span>' +
      '<button class="btn ghost" data-bawaan>' + ic('refresh') + 'Kembalikan daftar bawaan</button><button class="btn primary" data-simpan>' + ic('check') + 'Simpan daftar</button></div></div>';
    const daftar = $('[data-daftar]', el), ubah = $('[data-ubah]', el), tambah = $('[data-tambah]', el);
    const tandaiUbah = () => { ubah.textContent = 'Ada perubahan yang belum disimpan.'; };
    const baris = (v, k) => {
      const id = Tutorial.idYt(v.yt);
      return '<div class="card tut-baris" data-k="' + k + '"><div class="tut-baris-gbr" data-gbr>' + (id ? '<img loading="lazy" src="' + Tutorial.gambarKecil(id) + '" alt="">' : ic('play')) + '<span class="tut-no">' + (k + 1) + '</span></div>' +
        '<div class="grow stack gap-s"><div class="fgrid">' +
        '<div class="field"><label for="tutY' + k + '">Link YouTube</label><input class="inp" id="tutY' + k + '" data-f="yt" value="' + esc(v.yt) + '" placeholder="https://youtu.be/…" spellcheck="false" autocomplete="off"><div class="hint" data-cek>' + (v.yt && !id ? '<span class="danger-text">Link tidak dikenali</span>' : '') + '</div></div>' +
        '<div class="field"><label for="tutJ' + k + '">Judul</label><input class="inp" id="tutJ' + k + '" data-f="judul" maxlength="100" value="' + esc(v.judul) + '"></div></div>' +
        '<div class="field"><label for="tutR' + k + '">Ringkasan</label><textarea class="inp" id="tutR' + k + '" data-f="ringkas" rows="2" maxlength="300">' + esc(v.ringkas) + '</textarea></div>' +
        '<div class="row wrap gap-s"><label class="check"><input type="checkbox" data-f="aktif" ' + (v.aktif ? 'checked' : '') + '> Tampilkan ke pemilik toko</label><span class="grow"></span>' +
        '<button class="btn sm ghost icon" data-naik title="Naikkan" aria-label="Naikkan video ' + (k + 1) + '"' + (k === 0 ? ' disabled' : '') + '>' + ic('up') + '</button>' +
        '<button class="btn sm ghost icon" data-turun title="Turunkan" aria-label="Turunkan video ' + (k + 1) + '"' + (k === st.video.length - 1 ? ' disabled' : '') + '>' + ic('down') + '</button>' +
        '<button class="btn sm" data-lihat>' + ic('play') + 'Pratinjau</button><button class="btn sm ghost danger-text" data-hapus>' + ic('trash') + 'Hapus</button></div></div></div>';
    };
    const baca = () => {
      st.playlist = $('[data-pl]', el).value;
      $$('[data-k]', daftar).forEach(r => {
        const v = st.video[+r.dataset.k];
        v.yt = $('[data-f="yt"]', r).value; v.judul = $('[data-f="judul"]', r).value; v.ringkas = $('[data-f="ringkas"]', r).value; v.aktif = $('[data-f="aktif"]', r).checked;
      });
    };
    const gambarDaftar = fokus => {
      daftar.innerHTML = st.video.length ? st.video.map(baris).join('') : UI.kosong('Belum ada video. Pemilik toko akan melihat menu Tutorial kosong.', 'play');
      tambah.disabled = st.video.length >= maks;
      $$('[data-k]', daftar).forEach(r => {
        const k = +r.dataset.k, yt = $('[data-f="yt"]', r);
        yt.oninput = () => {
          const id = Tutorial.idYt(yt.value), gbr = $('[data-gbr]', r);
          gbr.innerHTML = (id ? '<img src="' + Tutorial.gambarKecil(id) + '" alt="">' : ic('play')) + '<span class="tut-no">' + (k + 1) + '</span>';
          $('[data-cek]', r).innerHTML = yt.value.trim() && !id ? '<span class="danger-text">Link tidak dikenali</span>' : '';
        };
        $('[data-naik]', r).onclick = () => { baca(); st.video.splice(k - 1, 0, st.video.splice(k, 1)[0]); tandaiUbah(); gambarDaftar([k - 1, 'naik']); };
        $('[data-turun]', r).onclick = () => { baca(); st.video.splice(k + 1, 0, st.video.splice(k, 1)[0]); tandaiUbah(); gambarDaftar([k + 1, 'turun']); };
        $('[data-hapus]', r).onclick = () => { baca(); st.video.splice(k, 1); tandaiUbah(); gambarDaftar(); };
        $('[data-lihat]', r).onclick = () => {
          baca(); const v = st.video[k], id = Tutorial.idYt(v.yt);
          if (!id) { UI.toast('Isi link YouTube yang benar dulu.', 'warn'); yt.focus(); return; }
          Tutorial.putar([{ yt: id, judul: v.judul.trim() || 'Pratinjau', ringkas: v.ringkas }], 0, { tandai: false });
        };
      });
      if (fokus) { const r = $('[data-k="' + fokus[0] + '"]', daftar), b = r && $('[data-' + fokus[1] + ']', r); if (b) (b.disabled ? $('[data-f="judul"]', r) : b).focus(); }
    };
    const wadah = $('[data-wadah]', el); // #view dipakai bersama semua halaman: pendengar dipasang di wadah yang ikut diganti
    wadah.addEventListener('input', tandaiUbah);
    wadah.addEventListener('change', tandaiUbah);
    gambarDaftar();
    tambah.onclick = () => {
      baca(); st.video.push({ yt: '', judul: '', ringkas: '', aktif: true }); tandaiUbah(); gambarDaftar();
      const r = $('[data-k="' + (st.video.length - 1) + '"]', daftar); r.scrollIntoView({ block: 'center', behavior: 'smooth' }); $('[data-f="yt"]', r).focus({ preventScroll: true });
    };
    $('[data-simpan]', el).onclick = e => {
      baca();
      let data;
      try { data = Tutorial.periksa(st); } catch (er) {
        UI.toast(er.message, 'bad', 5000);
        const r = er.baris >= 0 ? $('[data-k="' + er.baris + '"]', daftar) : null, f = r ? $('[data-f="' + er.f + '"]', r) : er.f === 'playlist' ? $('[data-pl]', el) : null;
        if (f) { f.scrollIntoView({ block: 'center' }); f.focus({ preventScroll: true }); }
        return;
      }
      UI.sibuk(e.currentTarget, async () => { const d2 = await API.call('sa.tutorial.simpan', data); UI.toast('Daftar video disimpan', 'ok'); this.gambar(el, d2); });
    };
    $('[data-bawaan]', el).onclick = async e => {
      const b = e.currentTarget;
      if (!(await UI.konfirmasi('Daftar video kembali ke <b>' + Tutorial.BAWAAN.video.length + ' video bawaan</b>. Daftar yang sekarang akan diganti.', { ok: 'Kembalikan', bahaya: true }))) return;
      UI.sibuk(b, async () => { const d2 = await API.call('sa.tutorial.simpan', { bawaan: true }); UI.toast('Kembali ke daftar bawaan', 'ok'); this.gambar(el, d2); });
    };
  }
};
