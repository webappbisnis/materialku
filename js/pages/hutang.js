/* MaterialKu — Piutang pelanggan & hutang supplier: umur, rincian, bayar FIFO, bukti pelunasan, pengingat WA */
'use strict';
Hal.hutang = {
  judul: 'Hutang Piutang',
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'piutang';
    Tab.bar($('[data-tabs]', el), [['piutang', 'Piutang pelanggan'], ['hutang', 'Hutang ke supplier']], tab, t => Hutang.daftar($('[data-isi]', el), t));
    Hutang.daftar($('[data-isi]', el), tab);
    if (q.id) Hutang.rincian(tab === 'hutang' ? 'HUTANG' : 'PIUTANG', q.id);
  }
};

const Hutang = {
  daftar(el, tab) {
    const P = tab !== 'hutang';
    el.innerHTML = '<div class="stack"><div class="grid g5" data-kpi>' + UI.skel(1, 96).repeat(5) + '</div><div class="toolbar"><div class="search">' + ic('search') + '<input class="inp" data-q placeholder="Cari nama"></div>' +
      (P ? '<div class="seg" data-f><button data-v="" class="on">Semua</button><button data-v="telat">Terlambat</button><button data-v="limit">Lewat limit</button></div>' : '') + '<span class="grow"></span>' +
      '<button class="btn sm" data-xl>' + ic('download') + 'Excel</button></div><div data-tbl>' + UI.skel(6) + '</div></div>';
    let data = null, q = '', fl = '';
    const gambar = () => {
      if (!el.isConnected || !data) return;
      const rows = P ? data.piutang : data.hutang, tot = P ? data.total_piutang : data.total_hutang;
      const umur = rows.reduce((s, r) => ({ a: s.a + r.umur.a, b: s.b + r.umur.b, c: s.c + r.umur.c }), { a: 0, b: 0, c: 0 });
      const telat = rows.filter(r => r.terlambat > 0), hr = hariIni();
      // Nilai yang sudah lewat jatuh tempo (per nota, bukan per pihak)
      const nTelat = (P ? data.tempo_piutang || [] : data.tempo_hutang || []).filter(x => P ? x.terlambat > 0 : x.jatuh_tempo && x.jatuh_tempo < hr).reduce((s, x) => s + num(x.sisa), 0);
      $('[data-kpi]', el).innerHTML = '<div class="kpi ' + (P ? 'violet' : 'dark') + '"><div class="lbl">' + ic('wallet') + (P ? 'Total piutang' : 'Total hutang') + '</div><div class="val">' + F.rp(tot) + '</div><div class="delta">' + rows.length + (P ? ' pelanggan' : ' supplier') + '</div></div>' +
        '<div class="kpi' + (nTelat ? ' telat' : '') + '"><div class="lbl">' + ic('alert') + 'Terlambat</div><div class="val ' + (nTelat ? 'down' : '') + '">' + F.rp(nTelat) + '</div><div class="delta">' + (telat.length ? '<span class="down">' + telat.length + (P ? ' pelanggan' : ' supplier') + '</span>' : '<span class="muted">tidak ada yang telat</span>') + '</div></div>' +
        '<div class="kpi"><div class="lbl">0–30 hari</div><div class="val">' + F.rp(umur.a) + '</div></div><div class="kpi"><div class="lbl">31–60 hari</div><div class="val" style="color:var(--warning)">' + F.rp(umur.b) + '</div></div>' +
        '<div class="kpi"><div class="lbl">&gt; 60 hari</div><div class="val down">' + F.rp(umur.c) + '</div></div>';
      const list = rows.filter(r => (!q || String(r.nama).toLowerCase().includes(q)) && (!fl || (fl === 'telat' ? r.terlambat > 0 : r.limit > 0 && r.saldo > r.limit)));
      Tabel.render($('[data-tbl]', el), {
        kunci: 'hut' + tab, baris: list, klik: r => this.rincian(P ? 'PIUTANG' : 'HUTANG', r.id, () => muat()), kosong: P ? 'Tidak ada piutang. Semua pelanggan lunas 👍' : 'Tidak ada hutang ke supplier', ikonKosong: 'check',
        kolom: [
          { k: 'nama', label: P ? 'Pelanggan' : 'Supplier', f: r => '<div class="row" style="gap:10px"><div class="thumb" style="width:34px;height:34px;background:' + warnaDari(r.nama) + '">' + esc(F.inisial(r.nama)) + '</div><div><b>' + esc(r.nama) + '</b><div class="tiny muted">' + esc(F.hp(r.no_hp) || '-') + (r.tipe ? ' · ' + esc(r.tipe.toLowerCase()) : '') + '</div></div></div>' },
          { k: 'jumlah_nota', label: 'Nota', r: 1 },
          { k: 'tertua', label: 'Tertua', cls: 'hide-mobile nowrap', f: r => F.tgl(r.tertua) },
          { k: 'jatuh_tempo', label: 'Jatuh tempo', f: r => r.jatuh_tempo ? F.tgl(r.jatuh_tempo) + (r.terlambat > 0 ? ' <span class="badge bad">telat ' + r.terlambat + ' hr</span>' : '') : '<span class="muted">-</span>' },
          { k: 'umur', label: 'Umur', cls: 'hide-mobile', v: r => r.umur.c * 1e6 + r.umur.b, f: r => { const t = r.saldo || 1; return '<div class="bar" style="width:120px;display:flex;gap:1px;background:none"><i style="width:' + (r.umur.a / t * 100) + '%;background:#1F9D6B"></i><i style="width:' + (r.umur.b / t * 100) + '%;background:var(--warning)"></i><i style="width:' + (r.umur.c / t * 100) + '%;background:var(--danger)"></i></div>'; } },
          { k: 'saldo', label: 'Sisa', r: 1, f: r => '<b>' + F.rp(r.saldo) + '</b>' + (P && r.limit > 0 ? '<div class="tiny ' + (r.saldo > r.limit ? 'danger-text' : 'muted') + '">limit ' + F.rpS(r.limit) + '</div>' : '') },
          { k: 'x', label: '', f: r => '<div class="row gap-s" style="justify-content:flex-end">' + (P && r.no_hp ? '<button class="btn sm" data-wa="' + esc(r.id) + '" title="Kirim pengingat WhatsApp">' + ic('wa') + '<span class="hide-mobile">Ingatkan</span></button>' : '') + '<button class="btn sm primary" data-bayar="' + esc(r.id) + '">' + (P ? 'Catat bayar' : 'Bayar') + '</button></div>' }
        ],
        setelah: box => {
          $$('[data-bayar]', box).forEach(b => b.onclick = () => this.bayar(P ? 'PIUTANG' : 'HUTANG', rows.find(r => r.id === b.dataset.bayar), null, () => muat()));
          $$('[data-wa]', box).forEach(b => b.onclick = async () => { const r = rows.find(x => x.id === b.dataset.wa); try { const d = await API.call('hutang.rincian', { jenis: 'PIUTANG', id: r.id }); this.waPengingat(d); } catch (e) { UI.toast(e.message, 'bad'); } });
        }
      });
    };
    const muat = () => API.swr('hutang.ringkasan', {}, d => { data = d; gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    $('[data-q]', el).oninput = debounce(e => { q = e.target.value.toLowerCase(); gambar(); }, 120);
    $$('[data-v]', el).forEach(b => b.onclick = () => { fl = b.dataset.v; $$('[data-v]', el).forEach(x => x.classList.toggle('on', x === b)); gambar(); });
    $('[data-xl]', el).onclick = e => UI.sibuk(e.currentTarget, () => Ekspor.excel((P ? 'Piutang ' : 'Hutang ') + hariIni(), [{ nama: P ? 'Piutang' : 'Hutang', baris: (P ? data.piutang : data.hutang), kolom: [{ k: 'nama', label: 'Nama', w: 26 }, { k: 'no_hp', label: 'No HP' }, { k: 'jumlah_nota', label: 'Jumlah nota' }, { k: 'tertua', label: 'Nota tertua' }, { k: 'jatuh_tempo', label: 'Jatuh tempo' }, { k: 'terlambat', label: 'Terlambat (hari)' }, { k: 'a', label: '0-30 hari', x: r => r.umur.a }, { k: 'b', label: '31-60 hari', x: r => r.umur.b }, { k: 'c', label: '>60 hari', x: r => r.umur.c }, { k: 'saldo', label: 'Sisa' }] }]));
    this._muat = muat;
    muat();
  },

  async rincian(jenis, id, selesai) {
    const P = jenis === 'PIUTANG';
    const m = UI.modal({ judul: P ? 'Rincian piutang' : 'Rincian hutang', laci: true, ukuran: 'lg', isi: UI.skel(6) });
    const muat = async () => {
      try {
        const d = await API.call('hutang.rincian', { jenis, id }, { solo: true }), p = d.pihak, r = d.ringkas || { saldo: 0, umur: { a: 0, b: 0, c: 0 } };
        m.body.innerHTML = '<div class="row" style="gap:14px;margin-bottom:14px"><div class="thumb" style="width:52px;height:52px;font-size:18px;background:' + warnaDari(p.nama) + '">' + esc(F.inisial(p.nama)) + '</div><div class="grow"><div class="bold" style="font-size:17px">' + esc(p.nama) + '</div><div class="small muted">' + esc(F.hp(p.no_hp) || '-') + (p.alamat ? ' · ' + esc(p.alamat) : '') + '</div></div>' +
          '<div class="right"><div class="tiny muted">Sisa ' + (P ? 'piutang' : 'hutang') + '</div><div class="bold" style="font-size:22px;color:' + (r.saldo ? 'var(--danger)' : 'var(--success)') + '">' + F.rp(r.saldo) + '</div></div></div>' +
          '<div class="card-title">' + ic('receipt') + (P ? 'Nota belum lunas' : 'Faktur belum lunas') + '</div>' +
          (d.nota.length ? '<div class="tbl-wrap" tabindex="0"><table class="tbl"><thead><tr><th>No.</th><th>Tanggal</th><th>Jatuh tempo</th><th class="r">Total</th><th class="r">Sisa</th><th><span class="sr-only">Aksi</span></th></tr></thead><tbody>' +
            d.nota.map(n => { const telat = n.jatuh_tempo && n.jatuh_tempo < hariIni(); return '<tr><td><b>' + esc(n.id) + '</b>' + (n.no_faktur ? '<div class="tiny muted">' + esc(n.no_faktur) + '</div>' : '') + '</td><td>' + F.tgl(n.tanggal) + '</td><td>' + (n.jatuh_tempo ? '<span class="' + (telat ? 'danger-text' : '') + '">' + F.tgl(n.jatuh_tempo) + '</span>' : '-') + '</td><td class="r">' + F.rp(n.total) + '</td><td class="r"><b>' + F.rp(n.sisa) + '</b></td><td class="r"><button class="btn sm" data-ref="' + esc(n.id) + '">Bayar nota ini</button></td></tr>'; }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada sisa ' + (P ? 'piutang' : 'hutang'), 'check')) +
          '<div class="card-title mt">' + ic('history') + 'Riwayat pembayaran</div>' +
          (d.riwayat.length ? '<div class="list">' + d.riwayat.map(b => '<div class="li"><div class="grow"><div class="ttl">' + F.rp(b.jumlah) + ' · ' + esc(String(b.metode).toLowerCase()) + ' ' + (b.status !== 'OK' ? UI.badgeStatus('BATAL') : '') + '</div><div class="meta">' + esc(b.id) + ' · ' + F.tgl(b.tanggal) + ' · ' + esc((b.alokasi || []).map(a => a.ref).join(', ')) + '</div>' + (b.catatan ? '<div class="tiny muted">' + esc(b.catatan) + '</div>' : '') + '</div>' +
            (b.status === 'OK' ? '<button class="btn sm" data-cetak="' + esc(b.id) + '" title="Cetak bukti">' + ic('print') + '</button><button class="btn sm ghost" data-batal="' + esc(b.id) + '" title="Batalkan">' + ic('x') + '</button>' : '') + '</div>').join('') + '</div>' : '<div class="small muted">Belum ada pembayaran.</div>');
        let kaki = $('.dlg-f', m.el);
        if (!kaki) { kaki = document.createElement('div'); kaki.className = 'dlg-f'; $('.dlg', m.el).appendChild(kaki); }
        kaki.innerHTML = (P && p.no_hp && r.saldo > 0 ? '<button class="btn" data-wa>' + ic('wa') + 'Ingatkan via WhatsApp</button>' : '') + '<span class="grow"></span>' + (r.saldo > 0 ? '<button class="btn primary" data-bayar>' + ic('wallet') + (P ? 'Terima pembayaran' : 'Bayar hutang') + '</button>' : '');
        const pihak = Object.assign({}, p, { saldo: r.saldo });
        const lanjut = () => { muat(); selesai && selesai(); };
        const by = $('[data-bayar]', kaki); if (by) by.onclick = () => this.bayar(jenis, pihak, null, lanjut);
        const wa = $('[data-wa]', kaki); if (wa) wa.onclick = () => this.waPengingat(d);
        $$('[data-ref]', m.body).forEach(b => b.onclick = () => this.bayar(jenis, pihak, d.nota.find(n => n.id === b.dataset.ref), lanjut));
        $$('[data-cetak]', m.body).forEach(b => b.onclick = () => { const x = d.riwayat.find(y => y.id === b.dataset.cetak); Struk.pratinjau({ jenis: 'PELUNASAN', data: Struk.dataPelunasan(x, p.nama, r.saldo), wa: P && p.no_hp }); });
        $$('[data-batal]', m.body).forEach(b => b.onclick = async () => {
          const alasan = await UI.tanya('Batalkan pembayaran ' + b.dataset.batal, { label: 'Alasan', area: true, wajib: true, bahaya: true, ok: 'Batalkan pembayaran', hint: 'Sisa ' + (P ? 'piutang' : 'hutang') + ' pada nota terkait dikembalikan seperti semula.' });
          if (alasan === null) return;
          try { await API.call('bayar.batal', { id: b.dataset.batal, alasan }); API.lupakan('hutang.', 'dash.', 'lap.', 'kasir.', 'penjualan.', 'pembelian.'); DB.segarkan(); UI.toast('Pembayaran dibatalkan', 'ok'); lanjut(); } catch (e) { UI.toast(e.message, 'bad'); }
        });
      } catch (e) { m.body.innerHTML = UI.kosong(e.message, 'alert'); }
    };
    muat();
  },

  bayar(jenis, pihak, nota, selesai) {
    if (!App.bolehTulis()) return App.tandaiHabis('Masa aktif toko habis. Hubungi admin untuk membuka fitur simpan.');
    const P = jenis === 'PIUTANG', maks = nota ? num(nota.sisa) : num(pihak.saldo);
    let metode = 'TUNAI';
    const m = UI.modal({
      judul: (P ? 'Catat pelunasan · ' : 'Bayar hutang · ') + esc(pihak.nama), ukuran: 'sm',
      isi: '<div class="card flat" style="background:var(--line-2);margin-bottom:12px"><div class="row between"><span class="small muted">' + (nota ? 'Sisa nota ' + esc(nota.id) : 'Total sisa ' + (P ? 'piutang' : 'hutang')) + '</span><b>' + F.rp(maks) + '</b></div></div>' +
        '<div class="field"><label>Jumlah dibayar</label><input class="inp num" data-j inputmode="numeric" style="height:52px;font-size:20px;font-weight:600" value="' + maks + '"></div>' +
        '<div class="quick mt-s"><button data-c="' + maks + '">Lunas</button>' + [0.5, 0.25].map(x => Math.round(maks * x / 1000) * 1000).filter(v => v > 0 && v < maks).map(v => '<button data-c="' + v + '">' + F.rp(v) + '</button>').join('') + '</div>' +
        '<div class="field mt"><label>Metode</label><div class="seg" data-m><button data-v="TUNAI" class="on">Tunai</button><button data-v="TRANSFER">Transfer</button><button data-v="QRIS">QRIS</button></div></div>' +
        '<div class="field"><label>Catatan</label><input class="inp" data-cat placeholder="opsional"></div>' +
        '<div class="small muted" data-info></div>',
      kaki: '<button class="btn" data-s>Simpan</button><button class="btn primary" data-sc>' + ic('print') + 'Simpan & cetak bukti</button>'
    });
    const j = $('[data-j]', m.el);
    let buka = null;
    const info = () => {
      const v = num(j.value);
      if (v > maks) { $('[data-info]', m.el).innerHTML = '<span class="danger-text">Melebihi sisa ' + F.rp(maks) + '</span>'; return; }
      if (nota) { $('[data-info]', m.el).innerHTML = ''; return; }
      // Pratinjau FIFO, urutan sama dengan server: tanggal lalu nomor, tertua dulu
      let s = v, baris = '';
      (buka || []).forEach(n => {
        if (s <= 0) return;
        const a = Math.min(s, num(n.sisa)); s -= a;
        baris += '<div class="r"><span><b>' + esc(n.id) + '</b> <span class="muted">(' + F.tglS(n.tanggal) + ')</span></span><span class="num">' + F.rp(a) + ' → ' + (a >= num(n.sisa) ? '<b class="up">Lunas</b>' : 'sisa ' + F.rp(num(n.sisa) - a)) + '</span></div>';
      });
      $('[data-info]', m.el).innerHTML = (baris ? '<div class="dampak mt-s"><div class="small bold">Pratinjau alokasi (' + (P ? 'nota' : 'faktur') + ' tertua dulu)</div>' + baris + '</div>' : 'Dialokasikan otomatis ke ' + (P ? 'nota' : 'faktur') + ' tertua lebih dulu.') +
        '<div class="mt-s">Sisa setelah bayar: <b>' + F.rp(maks - v) + '</b></div>';
    };
    if (!nota) API.call('hutang.rincian', { jenis, id: pihak.id }).then(d => {
      buka = (d.nota || []).filter(n => num(n.sisa) > 0).sort((a, b) => String(a.tanggal + a.id).localeCompare(String(b.tanggal + b.id)));
      if (!m.tertutup) info();
    }).catch(() => { });
    j.oninput = () => { j.value = j.value.replace(/\D/g, ''); info(); };
    $$('[data-c]', m.el).forEach(b => b.onclick = () => { j.value = b.dataset.c; info(); });
    $$('[data-v]', m.el).forEach(b => b.onclick = () => { metode = b.dataset.v; $$('[data-v]', m.el).forEach(x => x.classList.toggle('on', x === b)); });
    info();
    const simpan = (cetak, btn) => UI.sibuk(btn, async () => {
      const jumlah = num(j.value);
      if (jumlah <= 0) throw new Error('Isi jumlah pembayaran');
      if (jumlah > num(pihak.saldo)) throw new Error('Jumlah melebihi sisa ' + F.rp(pihak.saldo));
      const data = { jumlah, metode, catatan: $('[data-cat]', m.el).value, ref: nota ? nota.id : '' };
      data[P ? 'id_pelanggan' : 'id_supplier'] = pihak.id;
      const r = await API.call(P ? 'bayar.piutang' : 'bayar.hutang', data);
      if (P && DB.petaP[pihak.id]) DB.petaP[pihak.id].saldo = r.saldo;
      if (!P && DB.petaS[pihak.id]) DB.petaS[pihak.id].saldo = r.saldo;
      API.lupakan('hutang.', 'dash.', 'lap.', 'kasir.', 'penjualan.', 'pembelian.'); DB.segarkan();
      m.tutup();
      UI.toast('Pembayaran ' + F.rp(jumlah) + ' tersimpan' + (r.saldo > 0 ? ' · sisa ' + F.rp(r.saldo) : ' · LUNAS'), 'ok', 4000);
      selesai && selesai();
      if (cetak) Struk.pratinjau({ jenis: 'PELUNASAN', data: Struk.dataPelunasan(r, r.nama, r.saldo), wa: P && r.no_hp });
    });
    $('[data-s]', m.el).onclick = e => simpan(false, e.currentTarget);
    $('[data-sc]', m.el).onclick = e => simpan(true, e.currentTarget);
  },

  /** Pengingat via wa.me (dari HP pemilik, tanpa kuota Fonnte) */
  waPengingat(d) {
    const p = d.pihak, toko = (DB.pengaturan().nama_toko || App.toko().nama || 'toko kami');
    const total = d.nota.reduce((s, n) => s + num(n.sisa), 0);
    const teks = 'Assalamu\'alaikum / Selamat ' + (new Date().getHours() < 11 ? 'pagi' : new Date().getHours() < 15 ? 'siang' : 'sore') + ' ' + p.nama + ',\n\nKami dari *' + toko + '* ingin mengingatkan tagihan yang belum lunas:\n' +
      d.nota.map(n => '• ' + n.id + ' (' + F.tgl(n.tanggal) + ')' + (n.jatuh_tempo ? ', jatuh tempo ' + F.tgl(n.jatuh_tempo) : '') + ': ' + F.rp(n.sisa)).join('\n') +
      '\n\nTotal: *' + F.rp(total) + '*\n\nTerima kasih atas kepercayaannya 🙏';
    const m = UI.modal({ judul: 'Pengingat WhatsApp', ukuran: 'sm', isi: '<div class="field"><label>Pesan (bisa diubah)</label><textarea class="inp" rows="12" data-t>' + esc(teks) + '</textarea></div><div class="small muted">Dikirim lewat WhatsApp di perangkat ini ke ' + esc(F.hp(p.no_hp)) + '.</div>', kaki: '<button class="btn" data-salin>' + ic('copy') + 'Salin</button><button class="btn success" data-kirim>' + ic('wa') + 'Buka WhatsApp</button>' });
    $('[data-salin]', m.el).onclick = () => UI.salin($('[data-t]', m.el).value);
    $('[data-kirim]', m.el).onclick = () => { window.open('https://wa.me/' + hp62(p.no_hp) + '?text=' + encodeURIComponent($('[data-t]', m.el).value), '_blank', 'noopener'); m.tutup(); };
  }
};
window.Hutang = Hutang;
