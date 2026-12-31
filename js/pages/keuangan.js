/* MaterialKu — Pengeluaran operasional & tutup kasir harian */
'use strict';
Hal.keuangan = {
  render(el, q) {
    el.innerHTML = '<div class="stack"><div data-tabs></div><div data-isi></div></div>';
    const tab = q.tab || 'keluar';
    Tab.bar($('[data-tabs]', el), [['keluar', 'Pengeluaran'], ['kasir', 'Tutup kasir']], tab, t => (t === 'kasir' ? Kas.tutup : Kas.pengeluaran).call(Kas, $('[data-isi]', el)));
    (tab === 'kasir' ? Kas.tutup : Kas.pengeluaran).call(Kas, $('[data-isi]', el));
  }
};

const Kas = {
  kategori: () => String(DB.pengaturan().kategori_pengeluaran || 'Gaji karyawan,Listrik & air,Sewa,Transport & BBM,Konsumsi,Perawatan,Lain-lain').split(',').map(s => s.trim()).filter(Boolean),
  f: { dari: awalBulan(), sampai: hariIni(), p: 'bulan', kat: '' },
  pengeluaran(el) {
    const f = this.f;
    el.innerHTML = '<div class="grid g3 g-1m" style="align-items:start"><div class="stack span2"><div class="toolbar"><div data-rng></div><select class="inp sm" data-kat aria-label="Filter kategori" style="width:auto"><option value="">Semua kategori</option>' + this.kategori().map(k => '<option ' + (k === f.kat ? 'selected' : '') + '>' + esc(k) + '</option>').join('') + '</select></div>' +
      '<div class="grid g2 g-1m" data-ring></div><div data-tbl>' + UI.skel(6) + '</div></div>' +
      '<div class="card stack kas-catat"><div class="card-title">' + ic('cash') + 'Catat pengeluaran</div><form class="stack" data-f>' +
      '<div class="field"><label>Kategori</label><div class="quick" data-kp>' + this.kategori().map((k, i) => '<button type="button" data-k="' + esc(k) + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(k) + '</button>').join('') + '</div></div>' +
      '<div class="field"><label>Jumlah (Rp)</label><input class="inp num" name="jumlah" inputmode="numeric" required style="height:48px;font-size:18px;font-weight:600"></div>' +
      '<div class="fgrid"><div class="field"><label>Tanggal</label><input class="inp" type="date" name="tanggal" max="' + hariIni() + '" value="' + hariIni() + '"></div><div class="field"><label>Dibayar dari</label><select class="inp" name="metode"><option value="TUNAI">Kas toko (tunai)</option><option value="TRANSFER">Transfer / rekening</option></select></div></div>' +
      '<div class="field"><label>Keterangan</label><input class="inp" name="catatan" maxlength="300" placeholder="mis. token listrik bulan Desember"></div>' +
      '<button class="btn primary block" data-s>' + ic('check') + 'Simpan</button></form></div></div>';
    let rows = [], kat = this.kategori()[0];
    $$('[data-k]', el).forEach(b => b.onclick = () => { kat = b.dataset.k; $$('[data-k]', el).forEach(x => x.classList.toggle('on', x === b)); });
    const gambar = () => {
      const list = rows.filter(r => !f.kat || r.kategori === f.kat), tot = list.reduce((s, r) => s + num(r.jumlah), 0);
      const per = {}; list.forEach(r => per[r.kategori] = (per[r.kategori] || 0) + num(r.jumlah));
      const top = Object.keys(per).sort((a, b) => per[b] - per[a]);
      $('[data-ring]', el).innerHTML = '<div class="kpi dark"><div class="lbl">' + ic('cash') + 'Total pengeluaran</div><div class="val">' + F.rp(tot) + '</div><div class="delta">' + list.length + ' catatan</div></div>' +
        '<div class="card"><div class="small bold" style="margin-bottom:8px">Terbesar</div>' + (top.length ? top.slice(0, 4).map(k => '<div class="row between small" style="margin-bottom:6px"><span>' + esc(k) + '</span><b>' + F.rp(per[k]) + '</b></div><div class="bar" style="margin-bottom:8px"><i style="width:' + (per[k] / tot * 100) + '%"></i></div>').join('') : '<div class="small muted">-</div>') + '</div>';
      Tabel.render($('[data-tbl]', el), {
        kunci: 'kel', baris: list, kosong: 'Belum ada pengeluaran pada rentang ini', ikonKosong: 'cash',
        kolom: [{ k: 'tanggal', label: 'Tanggal', f: r => F.tgl(r.tanggal) }, { k: 'kategori', label: 'Kategori', f: r => '<span class="badge">' + esc(r.kategori) + '</span>' }, { k: 'catatan', label: 'Keterangan', f: r => esc(r.catatan || '-') },
          { k: 'metode', label: 'Dari', cls: 'hide-mobile', f: r => esc(String(r.metode).toLowerCase()) }, { k: 'jumlah', label: 'Jumlah', r: 1, f: r => '<b>' + F.rp(r.jumlah) + '</b>' },
          { k: 'x', label: '', f: r => '<button class="btn sm ghost" data-h="' + esc(r.id) + '" title="Hapus">' + ic('trash') + '</button>' }],
        setelah: box => $$('[data-h]', box).forEach(b => b.onclick = async () => {
          if (!(await UI.konfirmasi('Hapus pengeluaran ini? Laporan laba rugi ikut dikoreksi.', { bahaya: true, ok: 'Hapus' }))) return;
          try { await API.call('pengeluaran.hapus', { id: b.dataset.h }); rows = rows.filter(r => r.id !== b.dataset.h); API.lupakan('pengeluaran.', 'dash.', 'lap.', 'kasir.'); gambar(); UI.toast('Dihapus', 'ok'); } catch (e) { UI.toast(e.message, 'bad'); }
        })
      });
    };
    const muat = () => API.swr('pengeluaran.list', { dari: f.dari, sampai: f.sampai }, d => { rows = d; if (el.isConnected) gambar(); }).catch(e => { $('[data-tbl]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    UI.rentang($('[data-rng]', el), { dari: f.dari, sampai: f.sampai, preset: f.p, onUbah: (a, b) => { f.dari = a; f.sampai = b; f.p = ''; muat(); } });
    $('[data-kat]', el).onchange = e => { f.kat = e.target.value; gambar(); };
    const fm = $('[data-f]', el);
    fm.jumlah.oninput = () => fm.jumlah.value = fm.jumlah.value.replace(/\D/g, '');
    fm.onsubmit = e => {
      e.preventDefault();
      if (!App.bolehTulis()) return App.tandaiHabis();
      UI.sibuk($('[data-s]', fm), async () => {
        const d = Object.fromEntries(new FormData(fm)); d.kategori = kat; d.jumlah = num(d.jumlah);
        if (d.jumlah <= 0) throw new Error('Isi jumlah pengeluaran');
        const row = await API.call('pengeluaran.simpan', { pengeluaran: d });
        API.lupakan('pengeluaran.', 'dash.', 'lap.', 'kasir.');
        if (row.tanggal >= f.dari && row.tanggal <= f.sampai) { rows.unshift(row); gambar(); }
        fm.jumlah.value = ''; fm.catatan.value = '';
        UI.toast('Pengeluaran ' + F.rp(row.jumlah) + ' dicatat', 'ok');
      });
    };
    muat();
  },

  tutup(el) {
    let tgl = hariIni();
    el.innerHTML = '<div class="grid g2 g-1m" style="align-items:start"><div class="card stack"><div class="row between"><div class="card-title" style="margin:0">' + ic('clipboard') + 'Hitung uang di laci</div><input type="date" class="inp sm" data-tgl value="' + tgl + '" style="width:160px"></div><div data-hit>' + UI.skel(5) + '</div></div>' +
      '<div class="card"><div class="card-title">' + ic('history') + 'Riwayat tutup kasir</div><div data-riw>' + UI.skel(5) + '</div></div></div>';
    const muat = () => {
      $('[data-hit]', el).innerHTML = UI.skel(5);
      API.call('kasir.ringkasan', { tanggal: tgl }, { solo: true }).then(r => {
        const box = $('[data-hit]', el); if (!box) return;
        box.innerHTML = (r.sudah.length ? '<div class="banner info small">' + ic('check') + '<div>Kasir tanggal ini sudah ditutup ' + r.sudah.length + '× (terakhir oleh ' + esc(r.sudah[r.sudah.length - 1].user) + '). Anda tetap bisa menutup ulang.</div></div>' : '') +
          '<div class="sum"><div class="r"><span class="muted">Nota hari ini</span><span>' + r.nota + ' nota · ' + F.rp(r.omzet) + '</span></div><div class="r"><span class="muted">Penjualan tunai</span><span>' + F.rp(r.tunai_masuk) + '</span></div><div class="r"><span class="muted">Terima piutang (tunai)</span><span>' + F.rp(r.piutang_masuk) + '</span></div>' +
          '<div class="r"><span class="muted">Keluar tunai (pengeluaran & bayar supplier)</span><span class="danger-text">−' + F.rp(r.keluar_tunai) + '</span></div><div class="r"><span class="muted">Non-tunai (transfer/QRIS, tidak di laci)</span><span>' + F.rp(r.nontunai) + '</span></div></div>' +
          '<form class="stack mt" data-f><div class="fgrid"><div class="field"><label>Modal awal laci</label><input class="inp num" name="saldo_awal" inputmode="numeric" value="' + r.saldo_awal_saran + '"><div class="hint">Saran: uang fisik saat tutup kasir terakhir.</div></div>' +
          '<div class="field"><label>Uang fisik dihitung</label><input class="inp num" name="uang_fisik" inputmode="numeric" required style="font-weight:600"></div></div>' +
          '<div class="kembali" data-sel></div><div class="field"><label>Catatan</label><input class="inp" name="catatan" maxlength="300" placeholder="mis. selisih karena uang receh"></div><button class="btn primary block" data-s>' + ic('lock') + 'Tutup kasir</button></form>';
        const f = $('[data-f]', box);
        const hit = () => {
          const sis = num(f.saldo_awal.value) + r.tunai_masuk + r.piutang_masuk - r.keluar_tunai, fis = f.uang_fisik.value === '' ? null : num(f.uang_fisik.value);
          const s = $('[data-sel]', box);
          if (fis === null) { s.className = 'kembali'; s.innerHTML = '<span>Seharusnya ada di laci</span><span class="num">' + F.rp(sis) + '</span>'; return; }
          const d = fis - sis; s.className = 'kembali' + (d < 0 ? ' minus' : '');
          s.innerHTML = '<span>' + (d === 0 ? 'Pas, tidak ada selisih' : d > 0 ? 'Lebih' : 'Kurang') + ' <span class="small" style="opacity:.7">(seharusnya ' + F.rp(sis) + ')</span></span><span class="num">' + F.rp(Math.abs(d)) + '</span>';
        };
        [f.saldo_awal, f.uang_fisik].forEach(i => i.oninput = () => { i.value = i.value.replace(/\D/g, ''); hit(); });
        hit();
        f.onsubmit = e => {
          e.preventDefault();
          UI.sibuk($('[data-s]', f), async () => {
            const row = await API.call('kasir.tutup', { tanggal: tgl, saldo_awal: num(f.saldo_awal.value), uang_fisik: num(f.uang_fisik.value), catatan: f.catatan.value });
            API.lupakan('kasir.', 'lap.');
            UI.toast('Kasir ditutup · ' + (row.selisih === 0 ? 'tanpa selisih' : 'selisih ' + F.rp(row.selisih)), row.selisih === 0 ? 'ok' : 'warn', 4500);
            muat(); riwayat();
          });
        };
      }).catch(e => { $('[data-hit]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    };
    const riwayat = () => API.swr('kasir.riwayat', { dari: tambahHari(hariIni(), -60), sampai: hariIni() }, rows => {
      const box = $('[data-riw]', el); if (!box) return;
      box.innerHTML = rows.length ? '<div class="list">' + rows.map(x => '<div class="li"><div class="grow"><div class="ttl">' + F.tgl(x.tanggal) + ' · ' + esc(x.user) + '</div><div class="meta">Sistem ' + F.rp(x.saldo_sistem) + ' · fisik ' + F.rp(x.uang_fisik) + (x.catatan ? ' · ' + esc(x.catatan) : '') + '</div></div>' +
        (num(x.selisih) === 0 ? '<span class="badge ok">pas</span>' : '<span class="badge ' + (num(x.selisih) < 0 ? 'bad' : 'warn') + '">' + (num(x.selisih) > 0 ? '+' : '') + F.rp(x.selisih) + '</span>') + '</div>').join('') + '</div>' : UI.kosong('Belum pernah tutup kasir', 'clipboard');
    }).catch(e => { $('[data-riw]', el).innerHTML = UI.kosong(e.message, 'alert'); });
    $('[data-tgl]', el).onchange = e => { tgl = e.target.value || hariIni(); muat(); };
    muat(); riwayat();
  }
};
window.Kas = Kas;
