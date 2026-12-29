/* MaterialKu — Langganan aplikasi: tagihan, kirim bukti (1 bukti banyak tagihan), riwayat, kwitansi PDF ber-QR */
'use strict';
Hal.langganan = {
  render(el, q) {
    if (q && q.kode) this.kodeAwal = q.kode;
    el.innerHTML = '<div class="stack">' + UI.skel(1, 120) + UI.skel(5) + '</div>';
    API.swr('langganan.saya', {}, d => { if (el.isConnected) this.gambar(el, d); }).catch(e => { el.innerHTML = UI.kosong(e.message, 'alert'); });
  },
  gambar(el, d) {
    const t = d.toko, bisa = d.tagihan.filter(x => x.status === 'BELUM_BAYAR' || x.status === 'TERLAMBAT');
    if (App.boot && App.boot.toko) { Object.assign(App.boot.toko, t); App.gambarBanner(); }
    const pilih = new Set(bisa.map(x => x.id_tagihan));
    const warna = { AKTIF: 'lime', UJI_COBA: 'violet', TENGGANG: '', HABIS: 'dark', NONAKTIF: 'dark' }[t.status] || '';
    const riwayatKosong = !d.pembayaran.length && !d.tagihan.length;
    // Lisensi selamanya (kode akses jual putus): tanpa biaya bulanan, tanpa tanggal akhir
    const kartuSelamanya = '<div class="card lisensi"><div class="ikon-besar">' + ic('shield') + '</div><div class="grow" style="min-width:0"><div class="bold" style="font-size:18px">Lisensi selamanya</div>' +
      '<div class="small muted">' + esc(t.nama || 'Toko Anda') + ' aktif tanpa batas waktu dan tanpa biaya bulanan. Semua fitur terbuka.</div></div>' + UI.badgeStatus('AKTIF') + '</div>';
    const kartuKode = '<div class="card"><div class="card-title">' + ic('tag') + 'Punya kode akses?</div><div class="small muted">Masukkan kode dari penjual MaterialKu. Kode <b>selamanya</b> membuat toko aktif seterusnya tanpa biaya bulanan; kode berjangka menambah masa aktif.</div>' +
      '<form class="row wrap gap-s mt" data-kd><input class="inp kode-inp" name="kode" placeholder="MK-XXXX-XXXX" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" style="max-width:260px;flex:1 1 200px"><button class="btn primary">' + ic('check') + 'Pakai kode</button></form></div>';
    el.innerHTML = '<div class="stack">' + (t.selamanya ? kartuSelamanya : '<div class="grid g3"><div class="kpi ' + warna + '"><div class="lbl">' + ic('shield') + 'Status langganan</div><div class="val">' + UI.badgeStatus(t.status) + '</div><div class="delta">' +
      (t.status === 'HABIS' ? 'Fitur simpan dikunci' : t.status === 'TENGGANG' ? 'Tenggang sampai ' + F.tgl(t.tenggang_sampai) : 'Aktif sampai ' + F.tgl(t.aktif_sampai) + (t.sisa_hari >= 0 ? ' (' + t.sisa_hari + ' hari lagi)' : '')) + '</div></div>' +
      '<div class="kpi"><div class="lbl">' + ic('card') + 'Biaya bulanan</div><div class="val">' + F.rp(t.harga_bulanan) + '</div><div class="delta muted">per toko per bulan</div></div>' +
      '<div class="kpi"><div class="lbl">' + ic('alert') + 'Belum dibayar</div><div class="val ' + (bisa.length ? 'down' : '') + '">' + F.rp(bisa.reduce((s, x) => s + x.jumlah, 0)) + '</div><div class="delta">' + bisa.length + ' tagihan</div></div></div>' + kartuKode) +
      (bisa.length ? '<div class="card"><div class="card-title">' + ic('receipt') + 'Tagihan yang perlu dibayar<span class="more small muted hide-mobile">Centang yang ingin dibayar sekaligus</span></div><div class="list">' +
        bisa.map(x => '<label class="li click"><input type="checkbox" data-id="' + esc(x.id_tagihan) + '" checked style="width:18px;height:18px"><div class="grow" style="min-width:0"><div class="ttl">' + esc(x.nama_tagihan) + '</div><div class="meta">' + UI.badgeStatus(x.status) + ' Jatuh tempo ' + F.tgl(x.jatuh_tempo) + (x.potongan ? ' · potongan ' + F.rp(x.potongan) + (x.alasan_potongan ? ' (' + esc(x.alasan_potongan) + ')' : '') : '') + '</div></div><b class="num">' + F.rp(x.jumlah) + '</b></label>').join('') +
        '</div><div class="row between wrap mt" style="gap:10px"><div>Total dipilih: <b data-tot style="font-size:18px;white-space:nowrap"></b></div><button class="btn primary lg" data-bayar>' + ic('upload') + 'Bayar & kirim bukti</button></div></div>' :
        t.selamanya ? '' : '<div class="card"><div class="row" style="gap:12px">' + ic('check') + '<div><b>Tidak ada tagihan yang perlu dibayar.</b><div class="small muted">Tagihan bulan berikutnya terbit otomatis menjelang masa aktif berakhir.</div></div></div></div>') +
      (t.selamanya && riwayatKosong ? '' : '<div class="grid g2 g-1m" style="align-items:start"><div class="card"><div class="card-title">' + ic('history') + 'Riwayat pembayaran</div>' +
      (d.pembayaran.length ? '<div class="list">' + d.pembayaran.map(b => '<div class="li"><div class="grow"><div class="ttl">' + F.rp(b.total) + ' · ' + b.jumlah_tagihan + ' tagihan</div><div class="meta">' + F.tgl(b.tgl_bayar) + ' · ' + esc(String(b.metode || '').toLowerCase()) + (b.no_kwitansi ? ' · ' + esc(b.no_kwitansi) : '') + '</div>' + (b.status === 'DITOLAK' && b.catatan ? '<div class="tiny danger-text">' + esc(b.catatan) + '</div>' : '') + '</div>' + UI.badgeStatus(b.status) +
        (b.status === 'TERVERIFIKASI' ? '<button class="btn sm" data-kw="' + esc(b.grup) + '">' + ic('download') + 'Kwitansi</button>' : '') + '</div>').join('') + '</div>' : UI.kosong('Belum ada pembayaran', 'card')) + '</div>' +
      '<div class="card"><div class="card-title">' + ic('receipt') + 'Semua tagihan</div>' +
      (d.tagihan.length ? '<div class="list">' + d.tagihan.map(x => '<div class="li"><div class="grow"><div class="ttl">' + esc(x.nama_tagihan) + '</div><div class="meta">Terbit ' + F.tgl(x.tgl_terbit) + (x.tgl_lunas ? ' · lunas ' + F.tgl(x.tgl_lunas) : '') + '</div></div>' + UI.badgeStatus(x.status) + '<b class="small">' + F.rp(x.jumlah) + '</b></div>').join('') + '</div>' : UI.kosong('Belum ada tagihan', 'receipt')) + '</div></div>') +
      '<div class="card"><div class="row wrap" style="gap:14px">' + ic('phone') + '<div class="grow"><b>Butuh bantuan?</b><div class="small muted">Hubungi ' + esc(d.penjual || 'admin MaterialKu') + ' untuk pertanyaan tagihan, perpanjangan, atau kendala aplikasi.</div></div>' + (d.wa_admin ? '<a class="btn success" target="_blank" rel="noopener" href="https://wa.me/' + hp62(d.wa_admin) + '?text=' + encodeURIComponent('Halo admin MaterialKu, saya dari toko ' + (t.nama || '') + ' (' + (t.kode || '') + ').') + '">' + ic('wa') + 'Chat admin</a>' : '') + '</div></div></div>';
    const total = () => bisa.filter(x => pilih.has(x.id_tagihan)).reduce((s, x) => s + x.jumlah, 0);
    const tot = () => { const e = $('[data-tot]', el); if (e) e.textContent = F.rp(total()); const b = $('[data-bayar]', el); if (b) b.disabled = !pilih.size; };
    $$('[data-id]', el).forEach(c => c.onchange = () => { c.checked ? pilih.add(c.dataset.id) : pilih.delete(c.dataset.id); tot(); });
    tot();
    const by = $('[data-bayar]', el); if (by) by.onclick = () => this.kirim(d, bisa.filter(x => pilih.has(x.id_tagihan)), () => { API.lupakan('langganan.'); this.render(el); });
    $$('[data-kw]', el).forEach(b => b.onclick = () => UI.sibuk(b, async () => Ekspor.kwitansi(await API.call('langganan.kwitansi', { grup: b.dataset.kw }))));
    const kd = $('[data-kd]', el);
    if (kd) {
      if (this.kodeAwal) { kd.kode.value = this.kodeAwal; this.kodeAwal = ''; setTimeout(() => kd.kode.focus(), 50); }
      kd.onsubmit = e => {
        e.preventDefault();
        const v = kd.kode.value.trim(); if (!v) return kd.kode.focus();
        UI.sibuk($('button', kd), async () => {
          const r = await API.call('langganan.redeem', { kode: v });
          if (App.boot && App.boot.toko) Object.assign(App.boot.toko, r.toko);
          if (App.sesi && App.sesi.toko) { Object.assign(App.sesi.toko, r.toko); LS.set('sesi', App.sesi); }
          App.gambarBanner(); App.gambarKotakToko && App.gambarKotakToko();
          API.lupakan('');
          UI.toast(r.pesan + (r.tagihan_batal ? ' ' + r.tagihan_batal + ' tagihan yang belum dibayar dibatalkan.' : ''), 'ok', 6000);
          this.render(el);
        }).catch(() => { });
      };
    }
  },
  kirim(d, list, selesai) {
    const total = list.reduce((s, x) => s + x.jumlah, 0);
    let file = null, metode = 'TRANSFER';
    const m = UI.modal({
      judul: 'Kirim bukti pembayaran', ukuran: 'sm',
      isi: '<div class="card flat" style="background:var(--primary-soft);text-align:center;margin-bottom:12px"><div class="small muted">' + list.length + ' tagihan</div><div class="bold" style="font-size:26px">' + F.rp(total) + '</div><div class="tiny muted">' + list.map(x => esc(F.periode(x.periode) || x.nama_tagihan)).join(', ') + '</div></div>' +
        (d.rekening ? '<div class="field"><label>Transfer ke</label><div class="card flat" style="background:var(--line-2);white-space:pre-line;font-weight:600">' + esc(d.rekening) + '</div><button class="btn sm ghost" data-salin style="align-self:flex-start">' + ic('copy') + 'Salin rekening</button></div>' : '') +
        '<div class="field"><label>Metode</label><div class="seg"><button data-m="TRANSFER" class="on">Transfer bank</button><button data-m="QRIS">QRIS / e-wallet</button><button data-m="TUNAI">Tunai ke admin</button></div></div>' +
        '<div class="field"><label>Foto / PDF bukti transfer *</label><button class="btn block" data-file>' + ic('image') + 'Pilih foto bukti</button><div data-prev class="mt-s"></div></div>' +
        '<div class="fgrid"><div class="field"><label>Jumlah ditransfer</label><input class="inp num" data-j inputmode="numeric" value="' + total + '"></div><div class="field"><label>No. referensi</label><input class="inp" data-ref placeholder="opsional"></div></div>' +
        '<div class="field"><label>Catatan</label><input class="inp" data-cat placeholder="opsional"></div>',
      kaki: '<button class="btn primary block" data-s>' + ic('send') + 'Kirim untuk diverifikasi</button>'
    });
    const sl = $('[data-salin]', m.el); if (sl) sl.onclick = () => UI.salin(d.rekening);
    $$('[data-m]', m.el).forEach(b => b.onclick = () => { metode = b.dataset.m; $$('[data-m]', m.el).forEach(x => x.classList.toggle('on', x === b)); });
    $('[data-file]', m.el).onclick = async () => {
      const f = await UI.pilihBerkas('image/*,application/pdf'); if (!f) return;
      try {
        file = await UI.kompresGambar(f, 1600, .82);
        $('[data-prev]', m.el).innerHTML = file.mime === 'application/pdf' ? '<div class="small">' + ic('file') + ' ' + esc(f.name) + '</div>' : '<img src="' + file.data + '" alt="Bukti" style="max-width:100%;max-height:220px;border-radius:12px;display:block">';
        $('[data-file]', m.el).innerHTML = ic('refresh') + 'Ganti berkas';
      } catch (e) { UI.toast(e.message, 'bad'); }
    };
    $('[data-s]', m.el).onclick = e => UI.sibuk(e.currentTarget, async () => {
      if (!file) throw new Error('Lampirkan foto bukti pembayaran');
      const r = await API.call('langganan.kirimBukti', { ids: list.map(x => x.id_tagihan), file, jumlah: num($('[data-j]', m.el).value), metode, no_ref: $('[data-ref]', m.el).value, catatan: $('[data-cat]', m.el).value });
      m.tutup();
      UI.toast(r.pesan || 'Bukti terkirim. Admin akan memverifikasi secepatnya.', 'ok', 5000);
      selesai && selesai();
    });
  }
};
