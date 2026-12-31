/* MaterialKu — MODE DEMO: backend tiruan di browser (tanpa server), data contoh toko bangunan 30 hari.
   Aktif bila window.GAS_URL kosong atau pengguna menekan "Coba mode demo". Data tersimpan di localStorage perangkat ini. */
'use strict';
const Demo = (() => {
  const K = 'demo_db_v3';
  let db = null;
  const salah = (m, code) => { const e = new Error(m); e.code = code || ''; return e; };
  const PUBLIK = ['auth.login', 'auth.config', 'auth.google', 'akses.redeem', 'nota.verify', 'kwitansi.verify'];
  const KODE_DEMO = 'DEMO2026';  // MK-DEMO-2026: kode contoh yang bisa dipakai berulang di mode demo
  const normKode = s => { let k = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (k.length === 10 && k.startsWith('MK')) k = k.slice(2); return k; };
  const teksKode = n => 'MK-' + n.slice(0, 4) + '-' + n.slice(4);
  const hp08d = s => { let d = String(s || '').replace(/\D/g, ''); if (d.startsWith('62')) d = '0' + d.slice(2); else if (d.startsWith('8')) d = '0' + d; return d; };
  const labelKode = k => k.jenis === 'SELAMANYA' ? 'selamanya' : k.hari + ' hari';
  const BOLEH_HABIS = /^(langganan\.|auth\.|toko\.pengaturan)/;
  const BACA = /^(boot|auth\.me|dash\.|lap\.|katalog\.get|kontak\.get|stok\.(peta|kartu)|toko\.pengaturan|struk\.(get|riwayat)|langganan\.(saya|kwitansi)|hutang\.|kasir\.(ringkasan|riwayat)|sa\.(dashboard|setting\.get|tagihan\.(list|pending)|potongan\.list|user\.list|toko\.list|notif\.list))|\.(list|detail)$/;
  const NOTA_LIST = ['id', 'tanggal', 'waktu', 'user', 'id_pelanggan', 'nama_pelanggan', 'jml_item', 'subtotal', 'diskon', 'ongkir', 'total', 'laba', 'dibayar', 'sisa', 'metode', 'status_bayar', 'jatuh_tempo', 'status', 'kirim'];
  const BELI_LIST = ['id', 'tanggal', 'no_faktur', 'id_supplier', 'nama_supplier', 'jml_item', 'total', 'dibayar', 'sisa', 'metode', 'status_bayar', 'jatuh_tempo', 'foto', 'status', 'user', 'catatan'];
  const KAT = ['id', 'kode', 'barcode', 'nama', 'kategori', 'merek', 'satuan', 'stok_min', 'hpp', 'harga_beli', 'harga_ecer', 'harga_tukang', 'harga_proyek', 'rak', 'foto', 'diubah'];
  const SAT = ['id', 'id_barang', 'satuan', 'isi', 'harga_ecer', 'harga_tukang', 'harga_proyek'];
  const PEL = ['id', 'nama', 'no_hp', 'alamat', 'tipe', 'limit_hutang', 'saldo', 'catatan', 'dibuat'];
  const SUP = ['id', 'nama', 'kontak', 'no_hp', 'alamat', 'saldo', 'catatan', 'dibuat'];
  const SET_DEF = { nama_toko: 'TB Maju Jaya', alamat: 'Jl. Raya Cibinong No. 21, Bogor', no_hp: '081234567890', logo: '', footer_nota: 'Terima kasih atas kepercayaan Anda.\nBarang yang sudah dibeli tidak dapat ditukar kecuali ada perjanjian.', lebar_struk: '58', metode_cetak: 'dialog', rangkap: '1', potong_otomatis: '1', ultra_hemat: '0', izinkan_stok_minus: '1', tempo_hari: '30', notif_wa: '1', notif_ringkasan: '1', notif_stok: '1', notif_tempo: '1', kategori_barang: 'Semen,Besi & Baja,Pasir & Batu,Bata & Hebel,Kayu & Triplek,Cat,Keramik,Pipa & Sanitasi,Listrik,Paku & Baut,Atap,Alat', satuan_barang: 'pcs,sak,batang,lembar,kg,ons,m,m2,m3,dus,ikat,roll,liter,kaleng,pail,buah,set,truk,rit', rak_barang: '', kategori_pengeluaran: 'Gaji karyawan,Listrik & air,Sewa,Transport & BBM,Konsumsi,Perawatan,Lain-lain' };
  const pack = (rows, h) => ({ h, r: rows.map(o => h.map(k => o[k] === undefined || o[k] === null ? '' : o[k])) });
  const pad = (n, w) => String(n).padStart(w, '0');
  const id = (p, n = 8) => p + Math.random().toString(36).slice(2, 2 + n).toUpperCase();
  const selisih = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  const tgl = s => String(s || '').slice(0, 10);
  const bump = (...k) => k.forEach(x => db.ver[x] = (db.ver[x] || 0) + 1);
  /** Barang contoh memakai gambar ilustrasi (js/demo-foto.js); ditandai '#demo' agar penyimpanan perangkat tetap kecil */
  const fotoTampil = b => b.foto === '#demo' ? Object.assign({}, b, { foto: window.DemoFoto ? DemoFoto.buat(b) : '' }) : b;

  /* ---------------- DATA CONTOH ---------------- */
  function seed() {
    let s = 20261223; const r = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pilih = a => a[Math.floor(r() * a.length)];
    const B = [
      ['Semen', 'Semen Tiga Roda 50kg', 'Tiga Roda', 'sak', 62000, 68000, 66500, 65500, 20, 'A1'], ['Semen', 'Semen Gresik 40kg', 'Gresik', 'sak', 52000, 57500, 56000, 55000, 20, 'A1'], ['Semen', 'Semen Putih Instan 25kg', 'Mortar Utama', 'sak', 78000, 89000, 86000, 84000, 6, 'A2'],
      ['Besi & Baja', 'Besi beton 10mm SNI', 'Master Steel', 'batang', 64000, 72500, 70000, 68500, 40, 'B1'], ['Besi & Baja', 'Besi beton 8mm SNI', 'Master Steel', 'batang', 41000, 47000, 45500, 44500, 40, 'B1'], ['Besi & Baja', 'Besi beton 12mm SNI', 'Master Steel', 'batang', 92000, 104000, 101000, 99000, 20, 'B1'], ['Besi & Baja', 'Kawat bendrat 1kg', '', 'kg', 19000, 25000, 23500, 23000, 10, 'B2'], ['Besi & Baja', 'Wiremesh M6 2,1x5,4m', '', 'lembar', 230000, 265000, 258000, 252000, 5, 'B3'],
      ['Pasir & Batu', 'Pasir Lumajang', '', 'm3', 280000, 340000, 330000, 320000, 4, 'Halaman'], ['Pasir & Batu', 'Pasir pasang', '', 'm3', 210000, 260000, 250000, 245000, 4, 'Halaman'], ['Pasir & Batu', 'Batu split 1/2', '', 'm3', 290000, 345000, 335000, 330000, 3, 'Halaman'],
      ['Bata & Hebel', 'Bata merah press', '', 'biji', 750, 1000, 950, 900, 2000, 'Halaman'], ['Bata & Hebel', 'Bata ringan hebel 10cm', 'Grand Elephant', 'm3', 640000, 720000, 705000, 690000, 3, 'C1'], ['Bata & Hebel', 'Perekat hebel 40kg', 'MU-380', 'sak', 82000, 95000, 92000, 90000, 8, 'C1'],
      ['Kayu & Triplek', 'Triplek 9mm 122x244', 'Sengon', 'lembar', 98000, 118000, 114000, 111000, 10, 'D1'], ['Kayu & Triplek', 'Kayu kaso 4x6 4m', 'Meranti', 'batang', 36000, 45000, 43000, 42000, 30, 'D2'], ['Kayu & Triplek', 'Papan cor 2x20 4m', '', 'lembar', 42000, 52000, 50000, 48500, 20, 'D2'],
      ['Cat', 'Cat tembok Avitex 5kg putih', 'Avian', 'pail', 118000, 139000, 134000, 131000, 6, 'E1'], ['Cat', 'Cat tembok Dulux 5kg', 'Dulux', 'pail', 245000, 279000, 272000, 266000, 4, 'E1'], ['Cat', 'Cat kayu besi Avian 1kg', 'Avian', 'kaleng', 62000, 74000, 71500, 70000, 8, 'E2'], ['Cat', 'Thinner A 1L', 'Nippon', 'kaleng', 21000, 28000, 26500, 26000, 10, 'E2'],
      ['Keramik', 'Keramik lantai 40x40 putih', 'Roman', 'dus', 56000, 67000, 65000, 63500, 20, 'F1'], ['Keramik', 'Granit 60x60 abu', 'Indogress', 'dus', 165000, 192000, 186000, 182000, 10, 'F1'], ['Keramik', 'Nat keramik 1kg', 'AM', 'bungkus', 9000, 13000, 12000, 11500, 15, 'F2'],
      ['Pipa & Sanitasi', 'Pipa PVC 3/4" AW 4m', 'Rucika', 'batang', 31000, 38500, 37000, 36000, 25, 'G1'], ['Pipa & Sanitasi', 'Pipa PVC 4" D 4m', 'Wavin', 'batang', 98000, 118000, 114000, 111000, 10, 'G1'], ['Pipa & Sanitasi', 'Kloset jongkok putih', 'Ina', 'buah', 135000, 165000, 160000, 155000, 3, 'G2'], ['Pipa & Sanitasi', 'Kran air 1/2" plastik', 'Onda', 'buah', 11000, 16000, 15000, 14500, 12, 'G3'],
      ['Listrik', 'Kabel NYM 2x1,5 50m', 'Eterna', 'roll', 395000, 455000, 445000, 435000, 3, 'H1'], ['Listrik', 'Stop kontak arde', 'Broco', 'buah', 14000, 21000, 20000, 19000, 15, 'H2'], ['Listrik', 'Lampu LED 12W', 'Philips', 'buah', 32000, 42000, 40000, 39000, 12, 'H2'],
      ['Paku & Baut', 'Paku 2" (5cm)', '', 'kg', 17500, 23000, 22000, 21500, 15, 'I1'], ['Paku & Baut', 'Paku 3" (7cm)', '', 'kg', 17500, 23000, 22000, 21500, 15, 'I1'], ['Paku & Baut', 'Sekrup gypsum 1"', '', 'dus', 22000, 30000, 28500, 28000, 8, 'I2'],
      ['Atap', 'Seng gelombang 0,3 x 180', '', 'lembar', 46000, 56000, 54000, 53000, 20, 'J1'], ['Atap', 'Genteng metal pasir', 'Multiroof', 'lembar', 34000, 43000, 41500, 40500, 40, 'J1'], ['Atap', 'Baja ringan C75 6m', 'Taso', 'batang', 79000, 95000, 92000, 90000, 15, 'J2'],
      ['Alat', 'Cangkul baja', 'Bima', 'buah', 52000, 68000, 65000, 63000, 4, 'K1'], ['Alat', 'Ember cor hitam', '', 'buah', 9000, 14000, 13000, 12500, 10, 'K1'], ['Alat', 'Meteran 5m', 'Krisbow', 'buah', 28000, 39000, 37000, 36000, 5, 'K2']
    ];
    const now = sekarangStr(), d = { fotoDemo: 1, ver: { kat: 1, kon: 1, stok: 1 }, seq: { NJ: 0, PB: 0, PW: 0, SJ: 0, KW: 0 } };
    d.barang = B.map((x, i) => ({ id: 'B' + pad(i + 1, 4), kode: 'BRG-' + pad(i + 1, 5), barcode: '899' + pad(1000000 + i * 7919, 10), nama: x[1], kategori: x[0], merek: x[2], satuan: x[3], hpp: x[4], harga_beli: x[4], harga_ecer: x[5], harga_tukang: x[6], harga_proyek: x[7], stok_min: x[8], rak: x[9], foto: '#demo', diubah: now, aktif: 1, stok: 0, _awal: x[3] === 'biji' ? 100000 : x[3] === 'm3' ? 260 : Math.max(x[8] * 16, 720) }));
    const bi = n => d.barang.find(b => b.nama === n).id;
    d.satuan = [
      { id: 'S1', id_barang: bi('Besi beton 10mm SNI'), satuan: 'ikat', isi: 10, harga_ecer: 715000, harga_tukang: 690000, harga_proyek: 675000 },
      { id: 'S2', id_barang: bi('Pasir Lumajang'), satuan: 'truk', isi: 7, harga_ecer: 2250000, harga_tukang: 2200000, harga_proyek: 2150000 },
      { id: 'S3', id_barang: bi('Bata merah press'), satuan: 'seribu', isi: 1000, harga_ecer: 950000, harga_tukang: 900000, harga_proyek: 870000 },
      { id: 'S4', id_barang: bi('Paku 2" (5cm)'), satuan: 'ons', isi: 0.1, harga_ecer: 2500, harga_tukang: 2400, harga_proyek: 2300 },
      { id: 'S5', id_barang: bi('Keramik lantai 40x40 putih'), satuan: 'm2', isi: 1 / 1.44, harga_ecer: 47000, harga_tukang: 46000, harga_proyek: 45000 }
    ];
    d.pelanggan = [['Pak Budi Santoso', '081311112222', 'Kp. Cilember RT 02', 'TUKANG', 5000000], ['CV Bangun Jaya Abadi', '081322223333', 'Ruko Cibinong Blok B3', 'PROYEK', 25000000], ['Bu Sari Wulandari', '081333334444', 'Perum Griya Asri C7', 'UMUM', 0], ['Mandor Joko', '081344445555', 'Desa Pabuaran', 'TUKANG', 7500000], ['Pak Hendra (Kontraktor)', '081355556666', 'Jl. Tegar Beriman 8', 'PROYEK', 30000000], ['Pak Rahmat', '081366667777', 'Gg. Mawar 3', 'UMUM', 2000000], ['Bang Udin Las', '081377778888', 'Jl. Raya Bogor km 40', 'TUKANG', 3000000], ['Ibu Lina', '', 'Perum Bukit Golf', 'UMUM', 0]]
      .map((x, i) => ({ id: 'P' + pad(i + 1, 4), nama: x[0], no_hp: x[1], alamat: x[2], tipe: x[3], limit_hutang: x[4], saldo: 0, catatan: '', aktif: 1, dibuat: now }));
    d.supplier = [['PT Semen Nusantara (distributor)', 'Pak Agus', '081211110000', 'Kawasan Industri Citeureup'], ['CV Baja Prima', 'Bu Rina', '081222220000', 'Jl. Industri 12 Bekasi'], ['UD Pasir Jaya', 'Pak Dadang', '081233330000', 'Galian Parung'], ['Toko Cat & Keramik Sentosa', 'Ko Hendrik', '081244440000', 'Pasar Anyar Bogor']]
      .map((x, i) => ({ id: 'S' + pad(i + 1, 4), nama: x[0], kontak: x[1], no_hp: x[2], alamat: x[3], saldo: 0, catatan: '', aktif: 1, dibuat: now }));
    Object.assign(d, { penjualan: [], pembelian: [], pembayaran: [], pengeluaran: [], mutasi: [], tutup: [], kirim: [], penawaran: [], tpl: [], pengaturan: Object.assign({}, SET_DEF) });
    db = d;
    d.barang.forEach(b => { mutasi(b, 'STOK_AWAL', b._awal, 0, 'AWAL', tambahHari(hariIni(), -90) + ' 07:00:00', 'Pak Owner', 'Stok awal'); delete b._awal; });
    // Riwayat 90 hari (agar pilihan 3 bulan di Beranda terisi)
    for (let h = 89; h >= 0; h--) {
      const t = tambahHari(hariIni(), -h), n = h === 0 ? 5 : 4 + Math.floor(r() * 9);
      if (h % 6 === 3) {
        const sup = pilih(d.supplier), items = [1, 2, 3].map(() => pilih(d.barang)).filter((b, i, a) => a.indexOf(b) === i).map(b => ({ id_barang: b.id, nama: b.nama, satuan: b.satuan, isi: 1, qty: b.satuan === 'biji' ? 3000 : b.satuan === 'm3' ? 10 : 30 + Math.floor(r() * 50), harga: b.harga_beli }));
        const tot = items.reduce((a, i) => a + i.qty * i.harga, 0);
        simpanBeli({ tanggal: t, no_faktur: 'INV/' + t.replace(/-/g, '') + '/' + Math.floor(r() * 900 + 100), id_supplier: sup.id, items, dibayar: h >= 30 || r() < .5 ? tot : Math.round(tot * .4 / 1000) * 1000, metode: 'TRANSFER', catatan: '' }, t + ' 09:15:00');
      }
      for (let k = 0; k < n; k++) {
        const pel = r() < .45 ? pilih(d.pelanggan) : null, tipe = pel ? ({ TUKANG: 'TUKANG', PROYEK: 'PROYEK' }[pel.tipe] || 'ECER') : 'ECER';
        const items = Array.from({ length: 1 + Math.floor(r() * 4) }, () => pilih(d.barang)).filter((b, i, a) => a.indexOf(b) === i).map(b => {
          const q = b.satuan === 'biji' ? 100 * (1 + Math.floor(r() * 10)) : b.satuan === 'm3' ? 1 + Math.floor(r() * 3) : 1 + Math.floor(r() * (pel && pel.tipe === 'PROYEK' ? 40 : 10));
          return { id_barang: b.id, nama: b.nama, satuan: b.satuan, isi: 1, qty: q, harga: hargaTipe(b, tipe), diskon: 0 };
        });
        const sub = items.reduce((a, i) => a + i.qty * i.harga, 0), hut = pel && h < 30 && r() < .35, met = hut ? 'HUTANG' : pilih(['TUNAI', 'TUNAI', 'TUNAI', 'TRANSFER', 'QRIS']);
        const jam = pad(8 + Math.floor(r() * 9), 2) + ':' + pad(Math.floor(r() * 60), 2) + ':' + pad(Math.floor(r() * 60), 2);
        simpanNota({ id: 'NJ-' + pad(++d.seq.NJ, 6), tanggal: t, waktu: t + ' ' + jam, id_pelanggan: pel ? pel.id : '', nama_pelanggan: pel ? pel.nama : 'Umum', tipe_harga: tipe, items, diskon: sub > 2000000 && r() < .3 ? 10000 : 0, ongkir: pel && pel.tipe === 'PROYEK' && r() < .5 ? 50000 : 0, dibayar: hut ? (r() < .4 ? Math.round(sub * .3 / 1000) * 1000 : 0) : sub + 999999, metode: met, catatan: '' }, { nama: 'Pak Owner' });
      }
      if (h % 7 === 1) tambahKeluar({ tanggal: t, kategori: 'Gaji karyawan', jumlah: 700000, metode: 'TUNAI', catatan: 'Gaji mingguan 2 kuli angkut' });
      if (h % 30 === 20) tambahKeluar({ tanggal: t, kategori: 'Listrik & air', jumlah: 485000, metode: 'TRANSFER', catatan: 'Token listrik & PDAM' });
      if (h % 5 === 2) tambahKeluar({ tanggal: t, kategori: 'Transport & BBM', jumlah: 150000 + Math.floor(r() * 4) * 25000, metode: 'TUNAI', catatan: 'Solar truk antar' });
      if (h % 4 === 0 && h > 0) { const p = d.pelanggan.find(x => x.saldo > 0); if (p) bayar('PIUTANG', p.id, { jumlah: Math.min(p.saldo, Math.round(p.saldo * .5 / 1000) * 1000 || p.saldo), metode: 'TUNAI' }, t, { nama: 'Pak Owner' }); }
    }
    // Beberapa barang dibuat menipis agar pengingat terlihat
    ['Semen Putih Instan 25kg', 'Kabel NYM 2x1,5 50m', 'Kloset jongkok putih', 'Cangkul baja'].forEach((n, i) => { const b = d.barang.find(x => x.nama === n), target = i === 3 ? 0 : Math.max(1, Math.floor(b.stok_min / 2)); if (b.stok > target) mutasi(b, 'OPNAME', 0, bulat(b.stok - target, 4), 'OPNAME', tambahHari(hariIni(), -1) + ' 18:00:00', 'Pak Owner', 'Hasil hitung fisik'); });
    // Jatuh tempo beberapa piutang dimajukan
    d.penjualan.filter(n => n.sisa > 0).slice(0, 3).forEach(n => n.jatuh_tempo = tambahHari(hariIni(), -2));
    const kirim = d.penjualan.filter(n => n.ongkir > 0).slice(-2);
    kirim.forEach((n, i) => { n.kirim = 1; d.kirim.push({ id: 'SJ-' + pad(++d.seq.SJ, 6), id_nota: n.id, tanggal: hariIni(), penerima: n.nama_pelanggan, no_hp: '', alamat: (d.pelanggan.find(p => p.id === n.id_pelanggan) || {}).alamat || 'Lokasi proyek', sopir: 'Joko', armada: 'Colt Diesel F 8123 AB', ongkir: n.ongkir, status: i ? 'DIKIRIM' : 'DIJADWALKAN', catatan: '', dibuat: now }); });
    d.penawaran.push({ id: 'PW-' + pad(++d.seq.PW, 5), tanggal: tambahHari(hariIni(), -1), id_pelanggan: 'P0002', nama_pelanggan: 'CV Bangun Jaya Abadi', tipe_harga: 'PROYEK', total: 18640000, berlaku_sampai: tambahHari(hariIni(), 6), status: 'AKTIF', isi: { items: [{ id_barang: 'B0004', nama: 'Besi beton 10mm SNI', satuan: 'batang', isi: 1, qty: 200, harga: 68500, diskon: 0 }, { id_barang: 'B0001', nama: 'Semen Tiga Roda 50kg', satuan: 'sak', isi: 1, qty: 75, harga: 65500, diskon: 0 }], diskon: 0, ongkir: 150000 }, user: 'Pak Owner', dibuat: now });
    // Super admin & langganan
    d.users = [{ id_user: 'U001', username: 'demo', pass: 'demo123', nama: 'Pak Owner', peran: 'OWNER', id_toko: 'TDEMO', no_hp: '081234567890', email: 'pemilik.demo@gmail.com', aktif: true, wajib_ganti: false, dibuat: now, login_terakhir: '' },
      { id_user: 'U000', username: 'admin', pass: 'admin123', nama: 'Super Admin', peran: 'SUPERADMIN', id_toko: '', no_hp: '081200001111', email: '', aktif: true, wajib_ganti: false, dibuat: now, login_terakhir: '' }];
    d.toko = [{ id_toko: 'TDEMO', kode: 'TBMAJU', nama: 'TB Maju Jaya', pemilik: 'Pak Owner', no_hp: '081234567890', email: '', alamat: SET_DEF.alamat, status: 'AKTIF', aktif_sampai: '', harga_bulanan: 100000, catatan: 'Aktivasi kode …DEMO', dibuat: tambahHari(hariIni(), -25), terakhir_aktif: now },
      { id_toko: 'T0002', kode: 'TBSUMBER', nama: 'TB Sumber Rejeki', pemilik: 'Bu Ani', no_hp: '081277778888', email: '', alamat: 'Depok', status: 'AKTIF', aktif_sampai: '', harga_bulanan: 100000, catatan: '', dibuat: tambahHari(hariIni(), -90), terakhir_aktif: tambahHari(hariIni(), -1) + ' 17:02:11' },
      { id_toko: 'T0003', kode: 'TBBAROKAH', nama: 'TB Barokah', pemilik: 'Pak Haji Umar', no_hp: '081299990000', email: '', alamat: 'Citeureup', status: 'AKTIF', aktif_sampai: '', harga_bulanan: 85000, catatan: '', dibuat: tambahHari(hariIni(), -200), terakhir_aktif: tambahHari(hariIni(), -2) + ' 10:44:00' }];
    const per = tambahHari(hariIni(), 20).slice(0, 7);
    d.tagihan = [{ id_tagihan: 'TG001', id_toko: 'TDEMO', jenis: 'BULANAN', periode: per, kode: per, nama_tagihan: 'Langganan MaterialKu ' + F.periode(per), jumlah_asal: 100000, potongan: 0, jumlah: 100000, alasan_potongan: '', status: 'BELUM_BAYAR', tgl_terbit: hariIni(), jatuh_tempo: tambahHari(hariIni(), 5), tgl_lunas: '', keterangan: '' },
      { id_tagihan: 'TG002', id_toko: 'T0003', jenis: 'BULANAN', periode: per, kode: per, nama_tagihan: 'Langganan MaterialKu ' + F.periode(per), jumlah_asal: 85000, potongan: 0, jumlah: 85000, alasan_potongan: '', status: 'MENUNGGU', tgl_terbit: tambahHari(hariIni(), -6), jatuh_tempo: tambahHari(hariIni(), -1), tgl_lunas: '', keterangan: '' }];
    d.bayarLg = [{ id_bayar: 'BL001', grup: 'BL001', id_tagihan: 'TG002', id_toko: 'T0003', jumlah: 85000, metode: 'TRANSFER', no_ref: '88213', status: 'MENUNGGU', tgl_bayar: hariIni() + ' 08:12:00', catatan: 'Transfer BRI', no_kwitansi: '', verified_by: '', verified_at: '' }];
    d.potongan = []; d.notif = [{ id: 'N1', kanal: 'WA', tujuan: '6281234567890', nama: 'Pak Owner', event: 'RINGKASAN_HARIAN', status: 'TERKIRIM', percobaan: 1, respon: '{"status":true}', dibuat: tambahHari(hariIni(), -1) + ' 21:00:04' }];
    d.sistem = { NAMA_USAHA: 'MaterialKu', APP_URL: '', WA_ADMIN: '081200001111', REKENING: 'BCA 1234567890 a.n. Contoh Penjual\nBRI 0987654321 a.n. Contoh Penjual', HARGA_BULANAN: '100000', MASA_UJI_HARI: '30', MASA_TENGGANG_HARI: '3', HARI_JATUH_TEMPO: '5', TERBIT_OTOMATIS: '0', LYNK_PRODUK: 'MaterialKu', BACKUP_HARI: '14', NOTIF_WA_AKTIF: '1', NOTIF_EMAIL_AKTIF: '1', NOTIF_MATRIKS: '' };
    d.kunciQr = 'demo-qr-' + Math.random().toString(36).slice(2);
    return d;
  }

  /* ---------------- LOGIKA INTI (cermin server) ---------------- */
  function hargaTipe(b, tipe) { const k = { TUKANG: 'harga_tukang', PROYEK: 'harga_proyek' }[tipe] || 'harga_ecer'; return num(b[k]) || (k === 'harga_proyek' ? num(b.harga_tukang) : 0) || num(b.harga_ecer); }
  function mutasi(b, jenis, masuk, keluar, ref, waktu, user, catatan) { b.stok = bulat(num(b.stok) + masuk - keluar, 4); db.mutasi.push({ waktu, tanggal: tgl(waktu), id_barang: b.id, nama: b.nama, jenis, masuk, keluar, stok_akhir: b.stok, ref, user, catatan: catatan || '' }); }
  function simpanNota(n, ctx) {
    if (db.penjualan.some(x => x.id === n.id)) return Object.assign({ duplikat: true }, db.penjualan.find(x => x.id === n.id));
    const items = (n.items || []).filter(i => num(i.qty) > 0); if (!items.length) throw salah('Nota kosong.');
    let subtotal = 0, totalHpp = 0, diskonItem = 0; const detail = [], stok = {};
    items.forEach(i => {
      const b = db.barang.find(x => x.id === i.id_barang); if (!b) throw salah('Barang "' + i.nama + '" tidak ditemukan.');
      const isi = num(i.isi) || 1, qty = bulat(i.qty, 3), qd = bulat(qty * isi, 4), harga = Math.max(0, Math.round(num(i.harga))), dis = Math.min(Math.max(0, Math.round(num(i.diskon))), Math.round(qty * harga)), sub = Math.round(qty * harga) - dis, hppT = Math.round(b.hpp * qd);
      if (db.pengaturan.izinkan_stok_minus === '0' && b.stok < qd) throw salah('Stok ' + b.nama + ' tidak cukup (sisa ' + b.stok + ').');
      subtotal += sub; totalHpp += hppT; diskonItem += dis;
      detail.push({ id_nota: n.id, tanggal: n.tanggal, id_barang: b.id, kode: b.kode, nama: b.nama, satuan: i.satuan || b.satuan, isi, qty, qty_dasar: qd, harga, diskon: dis, subtotal: sub, hpp: b.hpp, hpp_total: hppT, laba: sub - hppT });
      mutasi(b, 'JUAL', 0, qd, n.id, n.waktu, ctx.nama, ''); stok[b.id] = b.stok;
    });
    const diskon = Math.min(Math.max(0, Math.round(num(n.diskon))), Math.max(0, subtotal)), ongkir = Math.max(0, Math.round(num(n.ongkir))), total = Math.max(0, subtotal - diskon + ongkir);
    const dibayar = Math.min(Math.max(0, Math.round(num(n.dibayar))), total), sisa = total - dibayar;
    let metode = ['TUNAI', 'TRANSFER', 'QRIS', 'HUTANG'].includes(n.metode) ? n.metode : 'TUNAI';
    if (dibayar === 0 && sisa > 0) metode = 'HUTANG'; if (metode === 'HUTANG' && dibayar > 0) metode = 'TUNAI';
    const pel = n.id_pelanggan ? db.pelanggan.find(p => p.id === n.id_pelanggan) : null;
    if (sisa > 0 && !pel) throw salah('Sisa pembayaran hanya bisa dicatat sebagai hutang bila pelanggan dipilih.');
    const diterima = Math.max(dibayar, Math.round(num(n.diterima)));
    const row = { id: n.id, tanggal: n.tanggal, waktu: n.waktu, user: ctx.nama, id_pelanggan: pel ? pel.id : '', nama_pelanggan: pel ? pel.nama : (n.nama_pelanggan || 'Umum'), tipe_harga: n.tipe_harga || 'ECER', jml_item: detail.length, subtotal, diskon, ongkir, total, total_hpp: totalHpp, laba: subtotal - diskon - totalHpp + ongkir, dibayar, kembali: metode === 'TUNAI' ? diterima - dibayar : 0, sisa, metode, status_bayar: sisa <= 0 ? 'LUNAS' : dibayar > 0 ? 'SEBAGIAN' : 'HUTANG', jatuh_tempo: sisa > 0 ? (n.jatuh_tempo || tambahHari(n.tanggal, num(db.pengaturan.tempo_hari) || 30)) : '', status: 'SELESAI', kirim: n.kirim && n.kirim.alamat ? 1 : 0, catatan: n.catatan || '', diskon_item: diskonItem, items: detail };
    db.penjualan.push(row);
    if (pel && sisa > 0) pel.saldo += sisa;
    if (row.kirim) db.kirim.push(Object.assign({ id: 'SJ-' + pad(++db.seq.SJ, 6), id_nota: n.id, status: 'DIJADWALKAN', ongkir, dibuat: sekarangStr() }, n.kirim));
    if (n.dari_penawaran) { const pw = db.penawaran.find(x => x.id === n.dari_penawaran); if (pw) pw.status = 'DIPROSES'; }
    bump('stok'); if (sisa > 0) bump('kon');
    return { id: row.id, total, laba: row.laba, sisa, status_bayar: row.status_bayar, metode, stok, jatuh_tempo: row.jatuh_tempo };
  }
  function simpanBeli(d, waktu, ctx = { nama: 'Pak Owner' }) {
    const items = (d.items || []).filter(i => num(i.qty) > 0); if (!items.length) throw salah('Tambahkan minimal satu barang.');
    const pbId = 'PB-' + pad(++db.seq.PB, 6), tanggal = d.tanggal || hariIni(); let total = 0; const detail = [], stok = {}, hpp = {};
    items.forEach(i => {
      const b = db.barang.find(x => x.id === i.id_barang); if (!b) throw salah('Barang tidak ditemukan.');
      const isi = num(i.isi) || 1, qty = bulat(i.qty, 3), qd = bulat(qty * isi, 4), harga = Math.max(0, num(i.harga)), sub = Math.round(qty * harga), dasar = harga / isi;
      b.hpp = b.stok > 0 ? Math.round((b.stok * b.hpp + qd * dasar) / (b.stok + qd)) : Math.round(dasar); b.harga_beli = bulat(dasar, 2); b.diubah = waktu;
      mutasi(b, 'BELI', qd, 0, pbId, waktu, ctx.nama, qty + ' ' + (i.satuan || b.satuan) + ' @' + harga);
      stok[b.id] = b.stok; hpp[b.id] = b.hpp; total += sub;
      detail.push({ id_pembelian: pbId, tanggal, id_barang: b.id, nama: b.nama, satuan: i.satuan || b.satuan, isi, qty, qty_dasar: qd, harga, subtotal: sub });
    });
    const sup = d.id_supplier ? db.supplier.find(s => s.id === d.id_supplier) : null, dibayar = Math.min(Math.max(0, Math.round(num(d.dibayar))), total), sisa = total - dibayar;
    if (sisa > 0 && !sup) throw salah('Pembelian tempo/sebagian wajib memilih supplier.');
    const row = { id: pbId, tanggal, no_faktur: d.no_faktur || '', id_supplier: sup ? sup.id : '', nama_supplier: sup ? sup.nama : (d.nama_supplier || '-'), jml_item: detail.length, total, dibayar, sisa, metode: d.metode === 'TRANSFER' ? 'TRANSFER' : 'TUNAI', status_bayar: sisa <= 0 ? 'LUNAS' : dibayar > 0 ? 'SEBAGIAN' : 'TEMPO', jatuh_tempo: sisa > 0 ? (d.jatuh_tempo || tambahHari(tanggal, 30)) : '', foto: d.foto ? 'data:demo' : '', status: 'SELESAI', user: ctx.nama, catatan: d.catatan || '', dibuat: waktu, items: detail };
    db.pembelian.push(row); if (sup && sisa > 0) sup.saldo += sisa;
    bump('stok', 'kat'); if (sisa > 0) bump('kon');
    return { id: pbId, total, sisa, status_bayar: row.status_bayar, stok, hpp, hutang: sisa > 0 };
  }
  function tambahKeluar(d) { const row = { id: id('KL'), tanggal: d.tanggal || hariIni(), kategori: d.kategori, jumlah: Math.round(num(d.jumlah)), metode: d.metode === 'TRANSFER' ? 'TRANSFER' : 'TUNAI', catatan: d.catatan || '', user: 'Pak Owner', dibuat: sekarangStr() }; db.pengeluaran.push(row); return row; }
  function bayar(jenis, idPihak, p, tanggal, ctx) {
    const P = jenis === 'PIUTANG', pihak = (P ? db.pelanggan : db.supplier).find(x => x.id === idPihak); if (!pihak) throw salah((P ? 'Pelanggan' : 'Supplier') + ' tidak ditemukan.');
    const jumlah = Math.round(num(p.jumlah)); if (jumlah <= 0) throw salah('Isi jumlah pembayaran.');
    const buka = (P ? db.penjualan : db.pembelian).filter(o => (P ? o.id_pelanggan : o.id_supplier) === idPihak && o.status === 'SELESAI' && o.sisa > 0)
      .sort((a, b) => p.ref ? (a.id === p.ref ? -1 : b.id === p.ref ? 1 : 0) || String(a.tanggal + a.id).localeCompare(b.tanggal + b.id) : String(a.tanggal + a.id).localeCompare(b.tanggal + b.id));
    const totalSisa = buka.reduce((s, o) => s + o.sisa, 0);
    if (!buka.length) throw salah('Tidak ada sisa hutang.'); if (jumlah > totalSisa) throw salah('Jumlah melebihi sisa hutang (' + F.rp(totalSisa) + ').');
    let sisaBayar = jumlah; const alokasi = [];
    buka.forEach(o => { if (sisaBayar <= 0) return; const a = Math.min(sisaBayar, o.sisa); o.sisa -= a; o.dibayar += a; o.status_bayar = o.sisa <= 0 ? 'LUNAS' : 'SEBAGIAN'; alokasi.push({ ref: o.id, tanggal: tgl(o.tanggal), jumlah: a, sisa: o.sisa }); sisaBayar -= a; });
    pihak.saldo = totalSisa - jumlah;
    const metode = ['TUNAI', 'TRANSFER', 'QRIS'].includes(String(p.metode).toUpperCase()) ? String(p.metode).toUpperCase() : 'TUNAI', w = (tanggal || hariIni()) + ' ' + sekarangStr().slice(11);
    const row = { id: (P ? 'BP' : 'BH') + w.slice(2, 10).replace(/-/g, '') + id('', 4), tanggal: tanggal || hariIni(), jenis, id_pihak: idPihak, nama_pihak: pihak.nama, jumlah, metode, alokasi, catatan: p.catatan || '', user: ctx.nama, status: 'OK', dibuat: w };
    db.pembayaran.push(row); bump('kon');
    return { id: row.id, tanggal: w, jenis, jumlah, metode, alokasi, saldo: pihak.saldo, nama: pihak.nama, no_hp: pihak.no_hp };
  }
  /** Rekap harian dihitung langsung dari transaksi (server memakai sheet Rekap_Harian) */
  function rekap(t) {
    const r = { tanggal: t, nota: 0, omzet: 0, hpp: 0, laba: 0, diskon: 0, ongkir: 0, tunai: 0, nontunai: 0, piutang_baru: 0, terima_piutang: 0, bayar_hutang: 0, pembelian: 0, pengeluaran: 0, batal: 0, kas_masuk: 0, kas_keluar: 0 };
    db.penjualan.forEach(n => {
      if (tgl(n.tanggal) !== t) return;
      if (n.status === 'BATAL') { r.batal++; return; }
      const awal = n.total - (n.sisa_awal !== undefined ? n.sisa_awal : n.sisa + bayarKe(n.id)), ini = n.sisa_awal !== undefined ? n.total - n.sisa_awal : awal;
      r.nota++; r.omzet += n.total; r.hpp += n.total_hpp; r.laba += n.laba; r.diskon += n.diskon + (n.diskon_item || 0); r.ongkir += n.ongkir;
      const dp = n.total - (n.sisa + bayarKe(n.id));
      if (n.metode === 'TUNAI') { r.tunai += dp; r.kas_masuk += dp; } else if (n.metode !== 'HUTANG') r.nontunai += dp;
      r.piutang_baru += n.total - dp; void ini;
    });
    db.pembayaran.forEach(b => { if (b.status !== 'OK' || tgl(b.tanggal) !== t) return; if (b.jenis === 'PIUTANG') { r.terima_piutang += b.jumlah; if (b.metode === 'TUNAI') r.kas_masuk += b.jumlah; } else { r.bayar_hutang += b.jumlah; if (b.metode === 'TUNAI') r.kas_keluar += b.jumlah; } });
    db.pembelian.forEach(p => { if (p.status !== 'SELESAI' || tgl(p.tanggal) !== t) return; r.pembelian += p.total; if (p.metode === 'TUNAI') r.kas_keluar += p.total - (p.sisa + bayarKe(p.id)); });
    db.pengeluaran.forEach(k => { if (tgl(k.tanggal) !== t) return; r.pengeluaran += k.jumlah; if (k.metode === 'TUNAI') r.kas_keluar += k.jumlah; });
    return r;
  }
  const bayarKe = ref => db.pembayaran.filter(b => b.status === 'OK').reduce((s, b) => s + b.alokasi.filter(a => a.ref === ref).reduce((x, a) => x + a.jumlah, 0), 0);
  function rentang(p, def = 29) { const sampai = /^\d{4}-\d{2}-\d{2}$/.test(p.sampai || '') ? p.sampai : hariIni(), dari = /^\d{4}-\d{2}-\d{2}$/.test(p.dari || '') ? p.dari : tambahHari(sampai, -def); if (dari > sampai) throw salah('Tanggal awal melebihi tanggal akhir.'); if (selisih(dari, sampai) > 400) throw salah('Rentang maksimal 400 hari.'); return { dari, sampai }; }
  function hari(dari, sampai) { const a = []; for (let t = dari; t <= sampai; t = tambahHari(t, 1)) a.push(rekap(t)); return a; }
  const jumlah = rows => rows.reduce((s, r) => { Object.keys(r).forEach(k => { if (k !== 'tanggal') s[k] = (s[k] || 0) + r[k]; }); return s; }, {});
  function terjual(dari, sampai) {
    const m = {}, notaSet = {};
    db.penjualan.forEach(n => { if (n.status === 'BATAL' || tgl(n.tanggal) < dari || tgl(n.tanggal) > sampai) return; n.items.forEach(i => { const x = m[i.id_barang] = m[i.id_barang] || { id: i.id_barang, kode: i.kode, nama: i.nama, qty: 0, omzet: 0, laba: 0, hpp: 0, nota: 0 }; x.qty = bulat(x.qty + i.qty_dasar, 3); x.omzet += i.subtotal; x.laba += i.laba; x.hpp += i.hpp_total; if (!notaSet[n.id + i.id_barang]) { notaSet[n.id + i.id_barang] = 1; x.nota++; } }); });
    return Object.values(m).map(x => Object.assign(x, { margin: x.omzet ? bulat(x.laba / x.omzet * 100, 1) : 0 })).sort((a, b) => b.omzet - a.omzet);
  }
  function hutangData() {
    const h = hariIni(), out = { piutang: {}, hutang: {} };
    db.penjualan.forEach(o => { if (o.status !== 'SELESAI' || o.sisa <= 0 || !o.id_pelanggan) return; const k = db.pelanggan.find(p => p.id === o.id_pelanggan) || {}; const g = out.piutang[o.id_pelanggan] = out.piutang[o.id_pelanggan] || { id: o.id_pelanggan, nama: k.nama || o.nama_pelanggan, no_hp: k.no_hp || '', tipe: k.tipe || '', limit: num(k.limit_hutang), nota: [] }; g.nota.push({ id: o.id, tanggal: tgl(o.tanggal), total: o.total, sisa: o.sisa, jatuh_tempo: tgl(o.jatuh_tempo) }); });
    db.pembelian.forEach(o => { if (o.status !== 'SELESAI' || o.sisa <= 0 || !o.id_supplier) return; const k = db.supplier.find(p => p.id === o.id_supplier) || {}; const g = out.hutang[o.id_supplier] = out.hutang[o.id_supplier] || { id: o.id_supplier, nama: k.nama || o.nama_supplier, no_hp: k.no_hp || '', nota: [] }; g.nota.push({ id: o.id, no_faktur: o.no_faktur, tanggal: tgl(o.tanggal), total: o.total, sisa: o.sisa, jatuh_tempo: tgl(o.jatuh_tempo) }); });
    const olah = g => { let saldo = 0, tertua = '', jt = ''; const umur = { a: 0, b: 0, c: 0 }; g.nota.sort((x, y) => (x.tanggal + x.id).localeCompare(y.tanggal + y.id)).forEach(n => { saldo += n.sisa; if (!tertua || n.tanggal < tertua) tertua = n.tanggal; if (n.jatuh_tempo && (!jt || n.jatuh_tempo < jt)) jt = n.jatuh_tempo; const u = selisih(n.tanggal, h); if (u <= 30) umur.a += n.sisa; else if (u <= 60) umur.b += n.sisa; else umur.c += n.sisa; }); return { id: g.id, nama: g.nama, no_hp: g.no_hp, tipe: g.tipe || '', limit: g.limit || 0, saldo, jumlah_nota: g.nota.length, tertua, jatuh_tempo: jt, terlambat: jt && jt < h ? selisih(jt, h) : 0, umur }; };
    return { raw: out, olah };
  }
  function statusToko(t) {
    // Tanpa tanggal akhir = lisensi selamanya (kode akses jual putus)
    if (!t.aktif_sampai) return Object.assign({}, t, { status: t.status, status_dasar: t.status, sisa_hari: 999, tenggang_sampai: '', selamanya: t.status === 'AKTIF' });
    const h = hariIni(), teng = tambahHari(t.aktif_sampai, num(db.sistem.MASA_TENGGANG_HARI) || 3);
    const st = t.status === 'NONAKTIF' ? 'NONAKTIF' : h <= t.aktif_sampai ? t.status : h <= teng ? 'TENGGANG' : 'HABIS';
    return Object.assign({}, t, { status: st, status_dasar: t.status, sisa_hari: selisih(h, t.aktif_sampai), tenggang_sampai: teng });
  }
  const publikToko = t => { const s = statusToko(t); return { id: s.id_toko, kode: s.kode, nama: s.nama, pemilik: s.pemilik, no_hp: s.no_hp, alamat: s.alamat, status: s.status, status_dasar: s.status_dasar, aktif_sampai: s.aktif_sampai, sisa_hari: s.sisa_hari, tenggang_sampai: s.tenggang_sampai, harga_bulanan: s.harga_bulanan, selamanya: !!s.selamanya }; };
  const me = u => ({ id: u.id_user, username: u.username, nama: u.nama, peran: u.peran, email: u.email || '', id_toko: u.id_toko, no_hp: u.no_hp, wajib_ganti: !!u.wajib_ganti, sandi: !!u.pass });
  const masuk = u => {
    if (!u.aktif) throw salah('Akun dinonaktifkan. Hubungi admin.');
    const t = u.id_toko ? db.toko.find(x => x.id_toko === u.id_toko) : null;
    if (t && t.status === 'NONAKTIF') throw salah('Toko dinonaktifkan. Hubungi admin MaterialKu.');
    u.login_terakhir = sekarangStr();
    return { token: 'demo.' + u.id_user, me: me(u), toko: t ? publikToko(t) : null };
  };
  const pubKode = k => ({ id_kode: k.id_kode, ujung: k.ujung, jenis: k.jenis, hari: k.hari, label: labelKode(k), status: k.status, catatan: k.catatan, dibuat: k.dibuat, oleh: k.oleh, dipakai_email: k.dipakai_email, id_toko: k.id_toko, nama_toko: k.nama_toko, dipakai_at: k.dipakai_at, sumber: k.sumber || 'MANUAL', ref_order: k.ref_order || '', pembeli: k.pembeli || '', email_pembeli: k.email_pembeli || '', hp_pembeli: k.hp_pembeli || '', kirim: k.kirim || '' });
  /** Kode baru (selalu selamanya). Di demo pengiriman WA/email hanya dicatat ke antrean notifikasi. */
  const kodeBaru = (x, c) => {
    const H = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let n;
    do { n = Array.from({ length: 8 }, () => H[Math.floor(Math.random() * H.length)]).join(''); } while (db.kode.some(k => k.norm === n));
    const k = { id_kode: id('KDA'), norm: n, ujung: n.slice(-4), jenis: 'SELAMANYA', hari: '', status: 'BARU', catatan: String(x.catatan || '').slice(0, 160), dibuat: sekarangStr(), oleh: x.oleh || (c && c.nama) || '', dipakai_email: '', id_toko: '', nama_toko: '', dipakai_at: '', sumber: x.sumber || 'MANUAL', ref_order: x.ref_order || '', pembeli: x.pembeli || '', email_pembeli: String(x.email || '').toLowerCase(), hp_pembeli: x.hp ? hp08d(x.hp) : '', kirim: '' };
    if (x.kirim) {
      const a = []; if (db.sistem.FONNTE && k.hp_pembeli) a.push('WA'); if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k.email_pembeli)) a.push('Email');
      k.kirim = a.join('+') || '-';
      a.forEach(kn => db.notif.unshift({ id: id('N'), kanal: kn === 'WA' ? 'WA' : 'EMAIL', tujuan: kn === 'WA' ? hp62(k.hp_pembeli) : k.email_pembeli, nama: k.pembeli || 'Pembeli', event: x.event || 'KODE_PEMBELI', status: 'TERKIRIM', percobaan: 1, respon: 'demo', dibuat: sekarangStr() }));
    }
    db.kode.push(k);
    return { k, kode: teksKode(n) };
  };
  const cariKode = s => { const n = normKode(s); const k = db.kode.find(x => x.norm === n); if (!k) throw salah('Kode akses tidak dikenal. Periksa lagi penulisannya (contoh: MK-ABCD-EFGH).'); if (k.status === 'TERPAKAI' && n !== KODE_DEMO) throw salah('Kode ini sudah dipakai untuk toko lain. Satu kode hanya untuk satu toko.'); if (k.status === 'BATAL') throw salah('Kode ini sudah dibatalkan. Hubungi penjual MaterialKu.'); return k; };
  const pakaiKode = (k, email, t) => { if (k.norm === KODE_DEMO) return; Object.assign(k, { status: 'TERPAKAI', dipakai_email: email, id_toko: t.id_toko, nama_toko: t.nama, dipakai_at: sekarangStr() }); };
  const statusTg = t => t.status === 'BELUM_BAYAR' && t.jatuh_tempo < hariIni() ? 'TERLAMBAT' : t.status;
  const pubTg = t => Object.assign({}, t, { status: statusTg(t), nama_toko: (db.toko.find(x => x.id_toko === t.id_toko) || {}).nama || '' });
  const strukData = () => { const s = db.pengaturan, tpl = {}; db.tpl.filter(x => x.aktif).forEach(x => tpl[x.jenis] = x.isi); return { templates: tpl, printer: { lebar: num(s.lebar_struk) || 58, metode: s.metode_cetak, rangkap: num(s.rangkap) || 1, potong: s.potong_otomatis === '1', ultra: s.ultra_hemat === '1' }, bawaan: Object.keys(Struk.NAMA).map(j => ({ jenis: j, nama: Struk.NAMA[j] })) }; };
  const tokoBaris = t => { const s = statusToko(t); return Object.assign(s, { jumlah_user: db.users.filter(u => u.id_toko === t.id_toko).length, nota_bulan_ini: t.id_toko === 'TDEMO' ? db.penjualan.filter(n => n.tanggal.slice(0, 7) === hariIni().slice(0, 7) && n.status !== 'BATAL').length : 0, skema_versi: 1, ss_url: '' }); };

  /* ---------------- RUTE ---------------- */
  const R = {
    'auth.login'(p) {
      const n = String(p.username || '').toLowerCase().trim();
      const u = db.users.find(x => n.includes('@') ? String(x.email || '').toLowerCase() === n : x.username === n);
      if (!u || u.pass !== p.password) throw salah('Email/username atau sandi salah.', 'LOGIN');
      return masuk(u);
    },
    'auth.config'() { return { google_client_id: '', link_beli: db.sistem.LINK_BELI || '', wa_admin: db.sistem.WA_ADMIN, nama_usaha: db.sistem.NAMA_USAHA }; },
    /** Simulasi masuk Google: credential "demo:email" */
    'auth.google'(p) {
      const email = String(p.credential || '').replace(/^demo:/, '').toLowerCase().trim();
      const u = db.users.find(x => String(x.email || '').toLowerCase() === email);
      if (!u) {
        const k = db.kode.filter(x => x.status === 'BARU' && x.email_pembeli === email).sort((a, b) => String(a.dibuat).localeCompare(String(b.dibuat)))[0];
        if (k) return { klaim: 'demo|' + k.id_kode + '|' + email, email, nama: k.pembeli || '', no_hp: k.hp_pembeli || '' };
        throw salah('Email ' + email + ' belum terdaftar di MaterialKu. Sudah membeli? Pilih akun Google dengan email yang sama seperti saat checkout di Lynk. Email checkout bukan Gmail atau salah ketik? Hubungi penjual MaterialKu.', 'BELUM_TERDAFTAR');
      }
      return masuk(u);
    },
    'akses.redeem'(p) {
      const kl = p.klaim ? String(p.klaim).split('|') : null;
      if (kl && (kl[0] !== 'demo' || !kl[1])) throw salah('Sesi aktivasi tidak sah. Ketuk Lanjutkan dengan Google lagi.');
      const email = kl ? kl.slice(2).join('|') : String(p.email || '').toLowerCase().trim(), namaToko = String(p.nama_toko || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw salah('Tulis email yang benar, mis. nama@gmail.com.');
      if (namaToko.length < 3) throw salah('Isi nama toko (minimal 3 huruf).');
      if (db.users.some(u => String(u.email || '').toLowerCase() === email)) throw salah('Email ini sudah dipakai untuk toko lain. Masuk dengan Google memakai email ini, atau pakai email lain untuk toko baru.', 'TERDAFTAR');
      const k = kl ? db.kode.find(x => x.id_kode === kl[1] && x.email_pembeli === email) : cariKode(p.kode);
      if (kl && (!k || k.status !== 'BARU')) throw salah('Pembelian ini sudah dipakai untuk toko lain. Hubungi penjual MaterialKu.');
      const t = { id_toko: id('T', 6), kode: namaToko.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10), nama: namaToko, pemilik: p.nama || namaToko, no_hp: p.no_hp || '', email, alamat: '', status: 'AKTIF', aktif_sampai: '', harga_bulanan: num(db.sistem.HARGA_BULANAN), catatan: 'Aktivasi kode …' + k.ujung, dibuat: sekarangStr(), terakhir_aktif: '' };
      db.toko.push(t);
      let un = email.split('@')[0].replace(/[^a-z0-9._]/g, '').slice(0, 24); if (un.length < 4) un = (un + 'toko').slice(0, 8); while (db.users.some(u => u.username === un)) un = un.slice(0, 24) + Math.floor(100 + Math.random() * 900);
      const u = { id_user: id('U'), username: un, pass: '', nama: p.nama || namaToko, peran: 'OWNER', id_toko: t.id_toko, no_hp: p.no_hp || '', email, aktif: true, wajib_ganti: false, dibuat: sekarangStr(), login_terakhir: '' };
      db.users.push(u); pakaiKode(k, email, t);
      return Object.assign(masuk(u), { baru: true });
    },
    'langganan.redeem'(p, c) {
      const t = db.toko.find(x => x.id_toko === c.id_toko);
      if (statusToko(t).selamanya) throw salah('Toko Anda sudah aktif selamanya. Kode ini bisa dipakai untuk toko lain.');
      const k = cariKode(p.kode); let batal = 0;
      if (k.jenis === 'SELAMANYA') { t.status = 'AKTIF'; t.aktif_sampai = ''; db.tagihan.forEach(x => { if (x.id_toko === t.id_toko && x.status === 'BELUM_BAYAR') { x.status = 'BATAL'; batal++; } }); }
      else { t.status = 'AKTIF'; t.aktif_sampai = tambahHari(t.aktif_sampai > hariIni() ? t.aktif_sampai : hariIni(), num(k.hari)); }
      pakaiKode(k, c.u.username, t);
      const tk = publikToko(t);
      return { toko: tk, tagihan_batal: batal, pesan: tk.selamanya ? 'Toko Anda sekarang aktif selamanya.' : 'Masa aktif diperpanjang sampai ' + F.tgl(tk.aktif_sampai) + '.' };
    },
    'sa.kode.list'() {
      const rows = db.kode.map(pubKode).sort((a, b) => String(b.dibuat).localeCompare(String(a.dibuat))), h = { BARU: 0, TERPAKAI: 0, BATAL: 0, bulanIni: 0, lynk: 0 }, bln = hariIni().slice(0, 7);
      const ps = new Set(); rows.forEach(r => { h[r.status]++; if (r.status === 'TERPAKAI' && String(r.dipakai_at).slice(0, 7) === bln) h.bulanIni++; if (r.sumber === 'LYNK' && String(r.dibuat).slice(0, 7) === bln) ps.add(String(r.ref_order).split('#')[0] || r.id_kode); }); h.lynk = ps.size;
      return { kode: rows, hitung: h, app_url: db.sistem.APP_URL };
    },
    'sa.kode.buat'(p, c) {
      if (p.hp && !/^08\d{8,12}$/.test(hp08d(p.hp))) throw salah('Nomor WA pembeli tidak valid. Contoh: 0812xxxxxxxx.');
      if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) throw salah('Email pembeli tidak valid.');
      const b = kodeBaru({ catatan: p.catatan, pembeli: p.nama, hp: p.hp, email: p.email, kirim: !!p.kirim }, c);
      return { kode: [{ kode: b.kode, id_kode: b.k.id_kode, label: 'selamanya' }], jenis: 'SELAMANYA', label: 'selamanya', catatan: p.catatan || '', app_url: db.sistem.APP_URL, kirim: b.k.kirim };
    },
    'sa.kode.kirimUlang'(p, c) {
      const o = db.kode.find(x => x.id_kode === p.id_kode); if (!o) throw salah('Kode tidak ditemukan.');
      if (o.status !== 'BARU') throw salah('Hanya pesanan yang belum dipakai yang bisa diubah emailnya.');
      const hp = p.hp !== undefined ? p.hp : o.hp_pembeli, email = p.email !== undefined ? p.email : o.email_pembeli;
      if (!hp && !email) throw salah('Isi No. WA atau email pembeli dulu.');
      o.status = 'BATAL';
      const b = kodeBaru({ sumber: o.sumber, ref_order: o.ref_order, pembeli: p.nama || o.pembeli, hp, email, catatan: o.catatan, kirim: !!p.kirim, event: 'AKSES_PINDAH' }, c);
      o.catatan = (o.catatan ? o.catatan + ' · ' : '') + 'diganti …' + b.k.ujung;
      return { kode: b.kode, baris: pubKode(b.k), kirim: b.k.kirim, app_url: db.sistem.APP_URL };
    },
    'sa.lynk.info'() { const l = db.lynk; return { kunci: l.kunci, terakhir: l.terakhir || {}, produk: db.sistem.LYNK_PRODUK || '', fonnte: !!db.sistem.FONNTE, google: true, app_url: db.sistem.APP_URL, wa_admin: db.sistem.WA_ADMIN, email_sisa: 100 }; },
    'sa.lynk.kunci'() { db.lynk.kunci = id('', 32).toLowerCase().padEnd(32, 'x'); return R['sa.lynk.info'](); },
    /** Mode demo: tiru pesanan Lynk yang sudah dibayar (di aplikasi asli ini dikirim Lynk ke URL webhook) */
    'sa.demo.lynk'() {
      const nama = ['Pak Darmawan', 'Bu Sri Wahyuni', 'Pak Joko Santoso', 'Bu Lestari', 'Pak Agus Salim', 'Pak Rudi Hartono'][Math.floor(Math.random() * 6)];
      const email = nama.toLowerCase().replace(/^(pak|bu) /, '').replace(/[^a-z]+/g, '.') + Math.floor(10 + Math.random() * 89) + '@gmail.com';
      const order = (Date.now().toString(16) + Math.random().toString(16).slice(2)).slice(0, 32);   // refId format Lynk
      const b = kodeBaru({ sumber: 'LYNK', ref_order: order, pembeli: nama, email, hp: '08' + Math.floor(1e9 + Math.random() * 8e9), oleh: 'Lynk', catatan: 'Lynk · MaterialKu Lifetime · 199000', kirim: false });
      db.lynk.terakhir = { waktu: sekarangStr(), hasil: 'KODE_DIBUAT', order, produk: 'MaterialKu Lifetime', email: email.slice(0, 2) + '•••' + email.slice(email.indexOf('@')), wa: 'ada', kode: '…' + b.k.ujung, kirim: b.k.kirim, jumlah: 1, resmi: true };
      return { ok: true, email };
    },
    'sa.kode.batal'(p) { const k = db.kode.find(x => x.id_kode === p.id_kode); if (!k) throw salah('Kode tidak ditemukan.'); if (k.status !== 'BARU') throw salah('Hanya kode yang belum dipakai yang bisa dibatalkan.'); if (k.norm === KODE_DEMO) throw salah('Kode contoh demo tidak bisa dibatalkan.'); k.status = 'BATAL'; return pubKode(k); },
    'auth.gantiSandi'(p, c) { const u = db.users.find(x => x.id_user === c.id); if (u.pass !== p.lama) throw salah('Sandi lama salah.'); if (String(p.baru).length < 8) throw salah('Sandi baru minimal 8 karakter.'); u.pass = p.baru; u.wajib_ganti = false; return { token: 'demo.' + u.id_user, me: me(u) }; },
    'auth.keluarSemua'() { return { ok: true }; },
    boot(p, c) { const t = db.toko.find(x => x.id_toko === c.id_toko); t.terakhir_aktif = sekarangStr(); return { me: me(c.u), toko: publikToko(t), pengaturan: Object.assign({}, db.pengaturan), kunciQr: db.kunciQr, struk: strukData(), ver: { kat: String(db.ver.kat), kon: String(db.ver.kon), stok: String(db.ver.stok) }, app: { nama: 'MaterialKu', versi: 'demo', url: '', wa_admin: db.sistem.WA_ADMIN } }; },
    'katalog.get'(p) { const v = String(db.ver.kat); if (p.ver && String(p.ver) === v) return { ver: v, sama: true }; return { ver: v, barang: pack(db.barang.filter(b => b.aktif).map(fotoTampil), KAT), satuan: pack(db.satuan, SAT) }; },
    'kontak.get'(p) { const v = String(db.ver.kon); if (p.ver && String(p.ver) === v) return { ver: v, sama: true }; return { ver: v, pelanggan: pack(db.pelanggan.filter(x => x.aktif), PEL), supplier: pack(db.supplier.filter(x => x.aktif), SUP) }; },
    'stok.peta'(p) { const v = String(db.ver.stok); if (p.ver && String(p.ver) === v) return { ver: v, sama: true }; const s = {}; db.barang.forEach(b => s[b.id] = b.stok); return { ver: v, s }; },
    'nota.pesan'(p) { const n = Math.min(50, Math.max(1, num(p.n) || 20)), a = []; for (let i = 0; i < n; i++) a.push('NJ-' + pad(++db.seq.NJ, 6)); return { nomor: a }; },
    'penjualan.simpan'(p, c) { return simpanNota(Object.assign({}, p.nota, { waktu: p.nota.waktu || sekarangStr(), tanggal: p.nota.tanggal || hariIni() }), c); },
    'penjualan.batal'(p, c) {
      const n = db.penjualan.find(x => x.id === p.id); if (!n) throw salah('Nota tidak ditemukan.'); if (n.status === 'BATAL') throw salah('Nota sudah dibatalkan.');
      if (bayarKe(n.id) > 0) throw salah('Nota ini sudah menerima pembayaran piutang. Batalkan pembayarannya dulu.');
      const stok = {}; n.items.forEach(i => { const b = db.barang.find(x => x.id === i.id_barang); if (b) { mutasi(b, 'BATAL_JUAL', i.qty_dasar, 0, n.id, sekarangStr(), c.nama, p.alasan); stok[b.id] = b.stok; } });
      if (n.sisa > 0) { const pl = db.pelanggan.find(x => x.id === n.id_pelanggan); if (pl) pl.saldo -= n.sisa; }
      n.status = 'BATAL'; n.catatan = (n.catatan + ' [BATAL: ' + p.alasan + ']').trim(); bump('stok', 'kon');
      return { id: n.id, stok, hutang: n.sisa > 0 };
    },
    'penjualan.list'(p) { const r = rentang(p, 30), q = String(p.q || '').toLowerCase(); return pack(db.penjualan.filter(n => tgl(n.tanggal) >= r.dari && tgl(n.tanggal) <= r.sampai && (!q || (n.id + ' ' + n.nama_pelanggan).toLowerCase().includes(q))).slice().sort((a, b) => b.waktu.localeCompare(a.waktu)), NOTA_LIST); },
    'penjualan.detail'(p) { const n = db.penjualan.find(x => x.id === p.id); if (!n) throw salah('Nota tidak ditemukan.'); const nota = Object.assign({}, n); delete nota.items; return { nota, items: n.items, pembayaran: db.pembayaran.filter(b => b.alokasi.some(a => a.ref === n.id)).map(b => ({ id: b.id, tanggal: b.tanggal, jumlah: b.alokasi.find(a => a.ref === n.id).jumlah, metode: b.metode, status: b.status })), pengiriman: db.kirim.filter(k => k.id_nota === n.id), pelanggan: db.pelanggan.find(x => x.id === n.id_pelanggan) || null }; },
    'penawaran.simpan'(p, c) { const d = p.penawaran || {}; if (!(d.items || []).length) throw salah('Penawaran kosong.'); const row = { id: d.id || 'PW-' + pad(++db.seq.PW, 5), tanggal: hariIni(), id_pelanggan: d.id_pelanggan || '', nama_pelanggan: d.nama_pelanggan || 'Umum', tipe_harga: d.tipe_harga || 'ECER', total: Math.round(num(d.total)), berlaku_sampai: tambahHari(hariIni(), num(d.berlaku_hari) || 7), status: 'AKTIF', isi: { items: d.items, diskon: num(d.diskon), ongkir: num(d.ongkir), subtotal: num(d.subtotal) }, catatan: d.catatan || '', user: c.nama, dibuat: sekarangStr() }; db.penawaran = db.penawaran.filter(x => x.id !== row.id).concat(row); return row; },
    'penawaran.list'(p) { return db.penawaran.map(x => Object.assign({}, x, { status: x.status === 'AKTIF' && x.berlaku_sampai < hariIni() ? 'KADALUARSA' : x.status })).filter(x => !p.status || x.status === p.status).reverse(); },
    'penawaran.status'(p) { const x = db.penawaran.find(y => y.id === p.id); if (!x) throw salah('Penawaran tidak ditemukan.'); x.status = p.status; return { ok: true }; },
    'pembelian.simpan'(p, c) { return simpanBeli(Object.assign({}, p.pembelian, { foto: p.foto }), sekarangStr(), c); },
    'pembelian.list'(p) { const r = rentang(p, 30); return pack(db.pembelian.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai).slice().reverse(), BELI_LIST); },
    'pembelian.detail'(p) { const x = db.pembelian.find(y => y.id === p.id); if (!x) throw salah('Pembelian tidak ditemukan.'); const pb = Object.assign({}, x); delete pb.items; return { pembelian: pb, items: x.items, pembayaran: db.pembayaran.filter(b => b.alokasi.some(a => a.ref === x.id)).map(b => ({ id: b.id, tanggal: b.tanggal, jumlah: b.alokasi.find(a => a.ref === x.id).jumlah, status: b.status })) }; },
    'pembelian.batal'(p, c) {
      const x = db.pembelian.find(y => y.id === p.id); if (!x || x.status === 'BATAL') throw salah('Pembelian tidak ditemukan / sudah batal.'); if (bayarKe(x.id) > 0) throw salah('Batalkan dulu pembayaran hutang untuk pembelian ini.');
      const stok = {}; x.items.forEach(i => { const b = db.barang.find(y => y.id === i.id_barang); if (b) { mutasi(b, 'BATAL_BELI', 0, i.qty_dasar, x.id, sekarangStr(), c.nama, p.alasan); stok[b.id] = b.stok; } });
      if (x.sisa > 0) { const s = db.supplier.find(y => y.id === x.id_supplier); if (s) s.saldo -= x.sisa; } x.status = 'BATAL'; bump('stok', 'kon'); return { id: x.id, stok, hutang: x.sisa > 0 };
    },
    'stok.kartu'(p) { return db.mutasi.filter(m => m.id_barang === p.id_barang).slice(-Math.min(num(p.maks) || 200, 1000)).reverse(); },
    'stok.opname'(p, c) { const stok = {}; let nilai = 0, beda = 0; (p.items || []).forEach(i => { const b = db.barang.find(x => x.id === i.id_barang); if (!b) return; const d = bulat(num(i.fisik) - b.stok, 4); if (d) { mutasi(b, 'OPNAME', Math.max(0, d), Math.max(0, -d), 'OPNAME', sekarangStr(), c.nama, p.catatan); nilai += d * b.hpp; beda++; } stok[b.id] = b.stok; }); bump('stok'); return { stok, ringkas: { barang: (p.items || []).length, berbeda: beda, selisih_nilai: Math.round(nilai) } }; },
    'stok.sesuaikan'(p, c) { const arah = { RUSAK: -1, HILANG: -1, RETUR_SUPPLIER: -1, PEMAKAIAN: -1, RETUR_PELANGGAN: 1, TEMUAN: 1, PENYESUAIAN_MASUK: 1 }[p.jenis]; if (!arah) throw salah('Jenis penyesuaian tidak valid.'); const b = db.barang.find(x => x.id === p.id_barang); if (!b) throw salah('Barang tidak ditemukan.'); const q = Math.abs(num(p.qty)); if (!q) throw salah('Isi jumlah.'); mutasi(b, p.jenis, arah > 0 ? q : 0, arah < 0 ? q : 0, 'SESUAI', sekarangStr(), c.nama, p.catatan); bump('stok'); return { stok: b.stok, nilai: Math.round(q * b.hpp) }; },
    'barang.simpan'(p) {
      const d = p.barang || {}; if (!String(d.nama || '').trim()) throw salah('Nama barang wajib diisi.');
      let b = d.id ? db.barang.find(x => x.id === d.id) : null, baru = !b;
      if (d.kode && db.barang.some(x => x.kode === d.kode && x.id !== d.id && x.aktif)) throw salah('Kode ' + d.kode + ' sudah dipakai.');
      if (baru) { b = { id: 'B' + pad(db.barang.length + 1, 4) + id('', 3), stok: 0, aktif: 1, foto: '' }; db.barang.push(b); }
      ['kode', 'barcode', 'nama', 'kategori', 'merek', 'satuan', 'rak'].forEach(k => { if (d[k] !== undefined) b[k] = String(d[k]).trim(); });
      ['stok_min', 'hpp', 'harga_beli', 'harga_ecer', 'harga_tukang', 'harga_proyek'].forEach(k => { if (d[k] !== undefined) b[k] = num(d[k]); });
      if (!b.kode) b.kode = 'BRG-' + pad(db.barang.length, 5); b.diubah = sekarangStr();
      if (baru && num(d.stok)) mutasi(b, 'STOK_AWAL', num(d.stok), 0, 'AWAL', sekarangStr(), 'Pak Owner', 'Stok awal');
      db.satuan = db.satuan.filter(s => s.id_barang !== b.id).concat((p.satuan || []).map(s => Object.assign({ id: id('SA'), id_barang: b.id }, s)));
      bump('kat', 'stok'); return { id: b.id, baru, stok: b.stok, satuan: db.satuan.filter(s => s.id_barang === b.id) };
    },
    'barang.hapus'(p) { const b = db.barang.find(x => x.id === p.id); if (!b) throw salah('Barang tidak ditemukan.'); b.aktif = 0; bump('kat'); return { ok: true }; },
    'barang.foto'(p) {
      const b = db.barang.find(x => x.id === p.id && x.aktif); if (!b) throw salah('Barang tidak ditemukan.');
      if (p.hapus) b.foto = '';
      else { const f = p.file || {}; if (!/^image\/(jpeg|png|webp)$/.test(f.mime || '')) throw salah('Foto harus JPG, PNG, atau WEBP.'); b.foto = f.data; }
      b.diubah = sekarangStr(); bump('kat'); return { id: b.id, foto: b.foto };
    },
    'barang.impor'(p) {
      const jenis = p.jenis || 'barang', rows = p.rows || [], res = { ditambah: 0, diperbarui: 0, dilewati: 0, error: [], contoh: [] };
      const src = jenis === 'barang' ? db.barang : jenis === 'pelanggan' ? db.pelanggan : db.supplier, kunci = o => jenis === 'barang' ? String(o.kode || '').trim().toUpperCase() : String(o.nama || '').trim().toLowerCase();
      rows.forEach((o, i) => {
        if (jenis === 'barang' && o.foto !== undefined && String(o.foto).trim() !== '') {
          const s = String(o.foto).trim(), m = s.match(/\/d\/([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/);
          const u = /^https:\/\/(drive|docs)\.google\.com\//i.test(s) ? (m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w500' : '') : /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
          if (u) o.foto = u; else { delete o.foto; res.error.push('Baris ' + (i + 2) + ': alamat foto tidak dipakai (harus diawali https://)'); }
        }
        if (!String(o.nama || '').trim()) { res.dilewati++; res.error.push('Baris ' + (i + 2) + ': nama kosong'); return; }
        const ada = kunci(o) && src.find(x => x.aktif && kunci(x) === kunci(o));
        if (ada) { res.diperbarui++; if (!p.dryRun) Object.keys(o).forEach(k => { if (k !== 'stok' && o[k] !== '' && o[k] !== undefined) ada[k] = ['stok_min', 'harga_beli', 'harga_ecer', 'harga_tukang', 'harga_proyek', 'limit_hutang'].includes(k) ? num(o[k]) : String(o[k]); }); return; }
        res.ditambah++; if (res.contoh.length < 5) res.contoh.push(o);
        if (p.dryRun) return;
        if (jenis === 'barang') { const b = { id: id('B'), kode: o.kode || 'BRG-' + pad(db.barang.length + 1, 5), barcode: o.barcode || '', nama: o.nama, kategori: o.kategori || 'Lainnya', merek: o.merek || '', satuan: o.satuan || 'pcs', stok_min: num(o.stok_min), hpp: num(o.harga_beli), harga_beli: num(o.harga_beli), harga_ecer: num(o.harga_ecer), harga_tukang: num(o.harga_tukang), harga_proyek: num(o.harga_proyek), rak: o.rak || '', foto: o.foto || '', diubah: sekarangStr(), aktif: 1, stok: 0 }; db.barang.push(b); if (num(o.stok)) mutasi(b, 'STOK_AWAL', num(o.stok), 0, 'IMPOR', sekarangStr(), 'Pak Owner', 'Impor data'); }
        else src.push(Object.assign({ id: id(jenis === 'pelanggan' ? 'P' : 'S'), saldo: 0, aktif: 1, dibuat: sekarangStr(), no_hp: '', alamat: '', catatan: '' }, o, jenis === 'pelanggan' ? { tipe: ['TUKANG', 'PROYEK'].includes(String(o.tipe).toUpperCase()) ? String(o.tipe).toUpperCase() : 'UMUM', limit_hutang: num(o.limit_hutang) } : {}));
      });
      if (!p.dryRun) bump('kat', 'kon', 'stok'); return res;
    },
    'pelanggan.simpan'(p) { return simpanKontak('pelanggan', p.pelanggan || {}); },
    'supplier.simpan'(p) { return simpanKontak('supplier', p.supplier || {}); },
    'pelanggan.hapus'(p) { const x = db.pelanggan.find(y => y.id === p.id); if (x.saldo > 0) throw salah('Pelanggan masih punya piutang. Lunasi dulu sebelum dihapus.'); x.aktif = 0; bump('kon'); return { ok: true }; },
    'supplier.hapus'(p) { const x = db.supplier.find(y => y.id === p.id); if (x.saldo > 0) throw salah('Masih ada hutang ke supplier ini. Lunasi dulu sebelum dihapus.'); x.aktif = 0; bump('kon'); return { ok: true }; },
    'hutang.ringkasan'() {
      const { raw, olah } = hutangData(), h = hariIni(), h7 = tambahHari(h, 7);
      const piutang = Object.values(raw.piutang).map(olah).sort((a, b) => b.terlambat - a.terlambat || b.saldo - a.saldo), hutang = Object.values(raw.hutang).map(olah).sort((a, b) => String(a.jatuh_tempo || '9').localeCompare(b.jatuh_tempo || '9'));
      const tp = [], th = [];
      Object.values(raw.piutang).forEach(g => g.nota.forEach(n => { if (n.jatuh_tempo && n.jatuh_tempo <= h) tp.push({ id_pihak: g.id, nama: g.nama, no_hp: g.no_hp, id: n.id, sisa: n.sisa, jatuh_tempo: n.jatuh_tempo, terlambat: selisih(n.jatuh_tempo, h) }); }));
      Object.values(raw.hutang).forEach(g => g.nota.forEach(n => { if (n.jatuh_tempo && n.jatuh_tempo <= h7) th.push({ id_pihak: g.id, nama: g.nama, id: n.id, no_faktur: n.no_faktur, sisa: n.sisa, jatuh_tempo: n.jatuh_tempo, sisa_hari: selisih(h, n.jatuh_tempo) }); }));
      return { piutang, hutang, total_piutang: piutang.reduce((s, x) => s + x.saldo, 0), total_hutang: hutang.reduce((s, x) => s + x.saldo, 0), tempo_piutang: tp.sort((a, b) => b.terlambat - a.terlambat), tempo_hutang: th };
    },
    'hutang.rincian'(p) {
      const P = p.jenis === 'PIUTANG', { raw, olah } = hutangData(), g = raw[P ? 'piutang' : 'hutang'][p.id], pihak = (P ? db.pelanggan : db.supplier).find(x => x.id === p.id);
      if (!pihak) throw salah('Data tidak ditemukan.');
      return { pihak, nota: g ? g.nota : [], ringkas: g ? olah(g) : null, riwayat: db.pembayaran.filter(b => b.id_pihak === p.id && b.jenis === p.jenis).slice().reverse().slice(0, 50) };
    },
    'bayar.piutang'(p, c) { return bayar('PIUTANG', p.id_pelanggan, p, hariIni(), c); },
    'bayar.hutang'(p, c) { return bayar('HUTANG', p.id_supplier, p, hariIni(), c); },
    'bayar.batal'(p) {
      const b = db.pembayaran.find(x => x.id === p.id); if (!b || b.status !== 'OK') throw salah('Pembayaran tidak ditemukan / sudah batal.');
      const P = b.jenis === 'PIUTANG';
      b.alokasi.forEach(a => { const o = (P ? db.penjualan : db.pembelian).find(x => x.id === a.ref); if (o) { o.sisa += a.jumlah; o.dibayar -= a.jumlah; o.status_bayar = o.dibayar <= 0 ? (P ? 'HUTANG' : 'TEMPO') : 'SEBAGIAN'; } });
      const k = (P ? db.pelanggan : db.supplier).find(x => x.id === b.id_pihak); if (k) k.saldo += b.jumlah;
      b.status = 'BATAL'; b.catatan = (b.catatan + ' [BATAL: ' + p.alasan + ']').trim(); bump('kon'); return { id: b.id };
    },
    'pengeluaran.simpan'(p) { const d = p.pengeluaran || {}; if (num(d.jumlah) <= 0) throw salah('Isi jumlah pengeluaran.'); if (!d.kategori) throw salah('Pilih kategori.'); return tambahKeluar(d); },
    'pengeluaran.list'(p) { const r = rentang(p, 30); return db.pengeluaran.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai && (!p.kategori || x.kategori === p.kategori)).slice().reverse(); },
    'pengeluaran.hapus'(p) { db.pengeluaran = db.pengeluaran.filter(x => x.id !== p.id); return { ok: true }; },
    'kasir.ringkasan'(p) { const t = p.tanggal || hariIni(), r = rekap(t), riw = db.tutup.slice().reverse(), last = riw.find(x => x.tanggal < t); return { tanggal: t, tunai_masuk: r.tunai, piutang_masuk: Math.max(0, r.kas_masuk - r.tunai), keluar_tunai: r.kas_keluar, nontunai: r.nontunai, nota: r.nota, omzet: r.omzet, saldo_awal_saran: last ? last.uang_fisik : 500000, sudah: riw.filter(x => x.tanggal === t) }; },
    'kasir.tutup'(p, c) { const r = R['kasir.ringkasan'](p), sa = Math.round(num(p.saldo_awal)), fis = Math.round(num(p.uang_fisik)), sis = sa + r.tunai_masuk + r.piutang_masuk - r.keluar_tunai; const row = { id: id('TK'), tanggal: r.tanggal, user: c.nama, saldo_awal: sa, tunai_masuk: r.tunai_masuk, piutang_masuk: r.piutang_masuk, keluar_tunai: r.keluar_tunai, saldo_sistem: sis, uang_fisik: fis, selisih: fis - sis, catatan: p.catatan || '', dibuat: sekarangStr() }; db.tutup.push(row); return row; },
    'kasir.riwayat'(p) { const r = rentang(p, 60); return db.tutup.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai).slice().reverse(); },
    'kirim.list'() { return db.kirim.slice().reverse(); },
    'kirim.simpan'(p) { const d = p.kirim || {}; if (!String(d.alamat || '').trim()) throw salah('Isi alamat pengiriman.'); let k = d.id ? db.kirim.find(x => x.id === d.id) : null; if (!k) { k = { id: 'SJ-' + pad(++db.seq.SJ, 6), dibuat: sekarangStr() }; db.kirim.push(k); } Object.assign(k, d, { id: k.id, ongkir: num(d.ongkir), status: d.status || 'DIJADWALKAN' }); return k; },
    'kirim.status'(p) { const k = db.kirim.find(x => x.id === p.id); if (!k) throw salah('Pengiriman tidak ditemukan.'); k.status = p.status; return k; },
    'dash.ringkas'(p) {
      const h = hariIni(), pakai = /^\d{4}-\d{2}-\d{2}$/.test(p.dari || '') && /^\d{4}-\d{2}-\d{2}$/.test(p.sampai || '');
      const r = pakai ? rentang(p) : { dari: tambahHari(h, -29), sampai: h }, n = selisih(r.dari, r.sampai) + 1;
      const tr = hari(r.dari, r.sampai), tot = jumlah(tr), bm = db.barang.filter(b => b.aktif);
      const menipis = bm.filter(b => b.stok <= 0 || (b.stok_min > 0 && b.stok <= b.stok_min)).sort((a, b) => a.stok / (a.stok_min || 1) - b.stok / (b.stok_min || 1));
      const hs = R['hutang.ringkasan']();
      const out = { hari: rekap(h), kemarin: rekap(tambahHari(h, -1)), total30: tot, tren: tr.map(x => ({ t: x.tanggal, o: x.omzet, l: x.laba, k: x.pengeluaran, n: x.nota })), metode: { tunai: tot.tunai, nontunai: tot.nontunai, piutang: tot.piutang_baru }, terlaris: terjual(r.dari, r.sampai).slice(0, 10), stokMenipis: menipis.slice(0, 20).map(b => ({ id: b.id, nama: b.nama, stok: b.stok, stok_min: b.stok_min, satuan: b.satuan })), jumlahMenipis: menipis.length, jumlahBarang: bm.length, nilaiStok: bm.reduce((s, b) => s + Math.max(0, b.stok) * b.hpp, 0), piutangTempo: hs.tempo_piutang, hutangTempo: hs.tempo_hutang, totalPiutang: hs.total_piutang, totalHutang: hs.total_hutang, kirim: db.kirim.filter(k => k.status === 'DIJADWALKAN' || k.status === 'DIKIRIM') };
      if (!pakai) return out;
      const jam = n === 1 ? Array.from({ length: 24 }, () => ({ o: 0, l: 0, n: 0 })) : null;
      if (jam) db.penjualan.forEach(x => { if (x.status === 'BATAL' || tgl(x.tanggal) !== r.dari) return; const j = +String(x.waktu).slice(11, 13); if (j >= 0 && j < 24) { jam[j].o += x.total; jam[j].l += x.laba; jam[j].n++; } });
      delete out.total30;
      return Object.assign(out, { rentang: { dari: r.dari, sampai: r.sampai, hari: n }, ringkas: tot, banding: jumlah(hari(tambahHari(r.dari, -n), tambahHari(r.dari, -1))), jam });
    },
    'lap.penjualan'(p) {
      const r = rentang(p), rows = db.penjualan.filter(n => tgl(n.tanggal) >= r.dari && tgl(n.tanggal) <= r.sampai), s = { nota: 0, omzet: 0, laba: 0, diskon: 0, ongkir: 0, dibayar: 0, sisa: 0, batal: 0 }, pm = {}, ph = {};
      rows.forEach(n => { if (n.status === 'BATAL') { s.batal++; return; } s.nota++; s.omzet += n.total; s.laba += n.laba; s.diskon += n.diskon; s.ongkir += n.ongkir; s.dibayar += n.dibayar; s.sisa += n.sisa; pm[n.metode] = (pm[n.metode] || 0) + n.total; const x = ph[n.tanggal] = ph[n.tanggal] || { tanggal: n.tanggal, nota: 0, omzet: 0, laba: 0 }; x.nota++; x.omzet += n.total; x.laba += n.laba; });
      return { dari: r.dari, sampai: r.sampai, ringkas: s, perMetode: pm, perHari: Object.keys(ph).sort().map(k => ph[k]), rows: pack(rows.slice().sort((a, b) => b.waktu.localeCompare(a.waktu)), NOTA_LIST) };
    },
    'lap.labarugi'(p) {
      const r = rentang(p), hr = hari(r.dari, r.sampai), s = jumlah(hr), kat = {};
      db.pengeluaran.forEach(k => { if (k.tanggal >= r.dari && k.tanggal <= r.sampai) kat[k.kategori] = (kat[k.kategori] || 0) + k.jumlah; });
      return { dari: r.dari, sampai: r.sampai, omzet: s.omzet, ongkir: s.ongkir, diskon: s.diskon, hpp: s.hpp, laba_kotor: s.laba, pengeluaran: s.pengeluaran, laba_bersih: s.laba - s.pengeluaran, nota: s.nota, batal: s.batal, margin: s.omzet ? bulat(s.laba / s.omzet * 100, 1) : 0, pengeluaranKategori: Object.keys(kat).map(k => ({ kategori: k, jumlah: kat[k] })).sort((a, b) => b.jumlah - a.jumlah), harian: hr.map(h => ({ tanggal: h.tanggal, omzet: h.omzet, hpp: h.hpp, laba: h.laba, pengeluaran: h.pengeluaran, bersih: h.laba - h.pengeluaran })), kas: { masuk: s.kas_masuk, keluar: s.kas_keluar, piutang_baru: s.piutang_baru, terima_piutang: s.terima_piutang, pembelian: s.pembelian, bayar_hutang: s.bayar_hutang } };
    },
    'lap.barang'(p) { const r = rentang(p), t = terjual(r.dari, r.sampai), laku = new Set(t.map(x => x.id)); return { dari: r.dari, sampai: r.sampai, terlaris: t, lambat: db.barang.filter(b => b.aktif && b.stok > 0 && !laku.has(b.id)).map(b => ({ id: b.id, kode: b.kode, nama: b.nama, kategori: b.kategori, satuan: b.satuan, stok: b.stok, nilai: Math.round(b.stok * b.hpp) })).sort((a, b) => b.nilai - a.nilai) }; },
    'lap.persediaan'() { const rows = db.barang.filter(b => b.aktif).map(b => ({ id: b.id, kode: b.kode, nama: b.nama, kategori: b.kategori, merek: b.merek, satuan: b.satuan, rak: b.rak, stok: b.stok, stok_min: b.stok_min, hpp: b.hpp, nilai: Math.round(Math.max(0, b.stok) * b.hpp), harga_ecer: b.harga_ecer, potensi: Math.round(Math.max(0, b.stok) * b.harga_ecer), status: b.stok <= 0 ? 'HABIS' : b.stok_min > 0 && b.stok <= b.stok_min ? 'MENIPIS' : 'AMAN' })).sort((a, b) => (a.kategori + a.nama).localeCompare(b.kategori + b.nama)); const s = { barang: rows.length, nilai: 0, potensi: 0, habis: 0, menipis: 0 }; rows.forEach(o => { s.nilai += o.nilai; s.potensi += o.potensi; if (o.status === 'HABIS') s.habis++; if (o.status === 'MENIPIS') s.menipis++; }); return { ringkas: s, rows }; },
    'lap.pembelian'(p) { const r = rentang(p), rows = db.pembelian.filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai), ps = {}, s = { faktur: 0, total: 0, dibayar: 0, sisa: 0 }; rows.forEach(o => { if (o.status === 'BATAL') return; s.faktur++; s.total += o.total; s.dibayar += o.dibayar; s.sisa += o.sisa; ps[o.nama_supplier] = (ps[o.nama_supplier] || 0) + o.total; }); return { dari: r.dari, sampai: r.sampai, ringkas: s, perSupplier: Object.keys(ps).map(k => ({ supplier: k, total: ps[k] })).sort((a, b) => b.total - a.total), rows: pack(rows.slice().reverse(), BELI_LIST) }; },
    'lap.kasir'(p) { return R['kasir.riwayat'](p); },
    'struk.get'() { return strukData(); },
    'struk.simpan'(p, c) { if (!Struk.NAMA[p.jenis]) throw salah('Jenis template tidak dikenal.'); if (!String(p.isi || '').trim()) throw salah('Template kosong.'); const v = db.tpl.filter(x => x.jenis === p.jenis); v.forEach(x => x.aktif = false); db.tpl.push({ jenis: p.jenis, isi: p.isi, aktif: true, versi: v.reduce((m, x) => Math.max(m, x.versi), 0) + 1, diubah: sekarangStr(), oleh: c.nama }); return strukData(); },
    'struk.reset'(p, c) { return R['struk.simpan']({ jenis: p.jenis, isi: Struk.BAWAAN[p.jenis] }, c); },
    'struk.riwayat'(p) { return db.tpl.filter(x => x.jenis === p.jenis).slice().sort((a, b) => b.versi - a.versi); },
    'toko.pengaturan'() { return Object.assign({}, db.pengaturan); },
    'toko.fonnte'() { const t = db.fonnte || ''; return { ada: !!t, samaran: t ? t.slice(0, 4) + '••••••' + t.slice(-3) : '', status: t ? { ok: true, nomor: '081299990000', terhubung: true, kuota: '1000' } : null, tujuan: db.pengaturan.no_hp || '' }; },
    'toko.fonnte.simpan'(p) { if (p.hapus === true) db.fonnte = ''; else { const t = String(p.token || '').replace(/\s+/g, ''); if (!/^\S{8,200}$/.test(t)) throw salah('Tempel token Fonnte dari menu Device di fonnte.com.'); db.fonnte = t; } return R['toko.fonnte'](); },
    'toko.fonnte.uji'() { if (!db.fonnte) throw salah('Simpan token Fonnte toko dulu.'); if (!db.pengaturan.no_hp) throw salah('Nomor WA toko belum diisi. Isi di Pengaturan → Profil toko.'); return { ok: true, tujuan: db.pengaturan.no_hp }; },
    'toko.simpanPengaturan'(p) { const n = p.nilai || {}; Object.keys(n).forEach(k => { if (SET_DEF[k] !== undefined) db.pengaturan[k] = k === 'logo' && n[k] === '__HAPUS__' ? '' : String(n[k]); }); return Object.assign({}, db.pengaturan); },
    'langganan.saya'(p, c) {
      const t = db.toko.find(x => x.id_toko === c.id_toko), g = {};
      db.bayarLg.filter(b => b.id_toko === c.id_toko).forEach(b => { const x = g[b.grup] = g[b.grup] || { grup: b.grup, tgl_bayar: b.tgl_bayar, metode: b.metode, status: b.status, no_kwitansi: b.no_kwitansi, catatan: b.catatan, total: 0, jumlah_tagihan: 0 }; x.total += b.jumlah; x.jumlah_tagihan++; });
      return { toko: publikToko(t), tagihan: db.tagihan.filter(x => x.id_toko === c.id_toko && x.status !== 'BATAL').map(pubTg).reverse(), pembayaran: Object.values(g).reverse(), rekening: db.sistem.REKENING, penjual: db.sistem.NAMA_USAHA, wa_admin: db.sistem.WA_ADMIN };
    },
    'langganan.kirimBukti'(p, c) { const ids = p.ids || []; if (!ids.length) throw salah('Pilih tagihan yang dibayar.'); if (!p.file || !p.file.data) throw salah('Lampirkan foto/berkas bukti transfer.'); const grup = id('BL'); ids.forEach(i => { const t = db.tagihan.find(x => x.id_tagihan === i); if (!t || t.status !== 'BELUM_BAYAR') throw salah('Tagihan sudah dibayar / sedang diverifikasi.'); t.status = 'MENUNGGU'; db.bayarLg.push({ id_bayar: id('BL'), grup, id_tagihan: i, id_toko: c.id_toko, jumlah: t.jumlah, metode: p.metode, no_ref: p.no_ref || '', status: 'MENUNGGU', tgl_bayar: sekarangStr(), catatan: p.catatan || '', no_kwitansi: '', bukti: p.file.data.length < 300000 ? p.file.data : '' }); }); return { grup, pesan: 'Bukti terkirim. Admin akan memverifikasi (di demo: masuk sebagai admin/admin123 untuk memverifikasi).' }; },
    'langganan.kwitansi'(p) {
      const b = db.bayarLg.filter(x => x.grup === p.grup); if (!b.length || b[0].status !== 'TERVERIFIKASI') throw salah('Kwitansi belum tersedia.');
      const t = db.toko.find(x => x.id_toko === b[0].id_toko), kode = b[0].no_kwitansi + '.' + btoa(b[0].no_kwitansi).slice(0, 10);
      return { no_kwitansi: b[0].no_kwitansi, tanggal: b[0].verified_at, tgl_bayar: b[0].tgl_bayar, metode: b[0].metode, no_ref: b[0].no_ref, diverifikasi: b[0].verified_by, toko: { nama: t.nama, kode: t.kode }, penjual: { nama: db.sistem.NAMA_USAHA, wa: db.sistem.WA_ADMIN }, items: b.map(x => { const tg = db.tagihan.find(y => y.id_tagihan === x.id_tagihan) || {}; return { nama: tg.nama_tagihan, periode: tg.periode, jumlah_asal: tg.jumlah_asal, potongan: tg.potongan, jumlah: x.jumlah }; }), total: b.reduce((s, x) => s + x.jumlah, 0), kode_verifikasi: kode, url_verifikasi: App.appUrl() + 'verifikasi.html#kwitansi=' + encodeURIComponent(kode) };
    },
    'nota.verify'(p) { const [kode, no] = String(p.k || '').split('.'); const n = db.penjualan.find(x => x.id === no); if (!n || kode !== 'TBMAJU') return { valid: false, pesan: 'Nota tidak ditemukan di data demo.' }; return { valid: true, jenis: 'NOTA', no: n.id, toko: db.pengaturan.nama_toko, tanggal: n.tanggal, total: n.total, jml_item: n.jml_item, status_bayar: n.status_bayar, status: n.status, pelanggan: String(n.nama_pelanggan).replace(/(\S)\S*/g, '$1***') }; },
    'kwitansi.verify'(p) { const no = String(p.kode || '').split('.')[0], b = db.bayarLg.find(x => x.no_kwitansi === no); if (!b) return { valid: false, pesan: 'Kwitansi tidak ditemukan.' }; const t = db.toko.find(x => x.id_toko === b.id_toko); const g = db.bayarLg.filter(x => x.grup === b.grup); return { valid: true, jenis: 'KWITANSI', no, tanggal: b.verified_at, total: g.reduce((s, x) => s + x.jumlah, 0), jumlah_tagihan: g.length, toko: t.nama.replace(/(\S)\S*/g, '$1***'), penerbit: db.sistem.NAMA_USAHA, status: b.status }; },
    /* ---- super admin ---- */
    'sa.dashboard'() {
      const tk = db.toko.map(tokoBaris), per = { UJI_COBA: 0, AKTIF: 0, TENGGANG: 0, HABIS: 0, NONAKTIF: 0 }; tk.forEach(t => per[t.status]++);
      const bln = hariIni().slice(0, 7), pend = db.bayarLg.filter(b => b.status === 'TERVERIFIKASI' && String(b.verified_at).slice(0, 7) === bln).reduce((s, b) => s + b.jumlah, 0);
      const kd = { baru: 0, terpakai: 0, bulanIni: 0, lynkBulanIni: 0, terbaru: [], ps: new Set() };
      db.kode.forEach(k => { if (k.status === 'BARU') kd.baru++; if (k.status === 'TERPAKAI') { kd.terpakai++; if (String(k.dipakai_at).slice(0, 7) === bln) kd.bulanIni++; } if (k.sumber === 'LYNK' && String(k.dibuat).slice(0, 7) === bln) kd.ps.add(String(k.ref_order).split('#')[0] || k.id_kode); }); kd.lynkBulanIni = kd.ps.size; delete kd.ps;
      kd.terbaru = db.kode.filter(k => k.status === 'TERPAKAI').sort((a, b) => String(b.dipakai_at).localeCompare(String(a.dipakai_at))).slice(0, 5).map(k => ({ nama_toko: k.nama_toko, email: k.dipakai_email, waktu: k.dipakai_at, sumber: k.sumber || 'MANUAL', id_toko: k.id_toko }));
      return { kode: kd, selamanya: tk.filter(t => t.selamanya).length, googleAktif: true, lynkAktif: !!(db.lynk && db.lynk.terakhir), statusToko: per, totalToko: tk.length, habisSegera: tk.filter(t => (t.status === 'AKTIF' || t.status === 'UJI_COBA') && t.sisa_hari <= 7), pendapatanBulanIni: pend, menungguVerifikasi: new Set(db.bayarLg.filter(b => b.status === 'MENUNGGU').map(b => b.grup)).size, tagihanBelumBayar: db.tagihan.filter(t => t.status === 'BELUM_BAYAR').length, nilaiBelumBayar: db.tagihan.filter(t => t.status === 'BELUM_BAYAR').reduce((s, t) => s + t.jumlah, 0), notaBulanIni: tk.reduce((s, t) => s + t.nota_bulan_ini, 0), notif: { antri: db.notif.filter(n => n.status === 'ANTRI').length, gagal: db.notif.filter(n => n.status === 'GAGAL').length, fonnte: !!db.sistem.FONNTE }, terakhirAktif: tk.slice().sort((a, b) => String(b.terakhir_aktif).localeCompare(a.terakhir_aktif)).slice(0, 5) };
    },
    'sa.toko.list'() { return db.toko.map(tokoBaris); },
    'sa.toko.simpan'(p) {
      if (!String(p.nama || '').trim()) throw salah('Nama toko wajib diisi.');
      if (p.id_toko) { const t = db.toko.find(x => x.id_toko === p.id_toko); ['nama', 'pemilik', 'no_hp', 'email', 'alamat', 'catatan'].forEach(k => t[k] = p[k] || ''); if (p.harga_bulanan) t.harga_bulanan = num(p.harga_bulanan); return { toko: tokoBaris(t) }; }
      const t = { id_toko: id('T', 6), kode: String(p.kode || p.nama).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10), nama: p.nama, pemilik: p.pemilik || '', no_hp: p.no_hp || '', email: p.email || '', alamat: p.alamat || '', status: 'AKTIF', aktif_sampai: '', harga_bulanan: num(p.harga_bulanan) || num(db.sistem.HARGA_BULANAN), catatan: p.catatan || '', dibuat: sekarangStr(), terakhir_aktif: '' };
      db.toko.push(t); let akun = null;
      if (p.owner && p.owner.username) { const s = Math.random().toString(36).slice(2, 8) + '7K'; if (db.users.some(u => u.username === p.owner.username)) throw salah('Username sudah dipakai.'); db.users.push({ id_user: id('U'), username: p.owner.username, pass: s, nama: p.owner.nama || p.pemilik || p.nama, peran: 'OWNER', id_toko: t.id_toko, no_hp: p.no_hp, email: '', aktif: true, wajib_ganti: true, dibuat: sekarangStr(), login_terakhir: '' }); akun = { username: p.owner.username, sandi: s }; }
      return { toko: tokoBaris(t), akun };
    },
    'sa.toko.status'(p) { const t = db.toko.find(x => x.id_toko === p.id_toko); if (p.selamanya) { t.status = 'AKTIF'; t.aktif_sampai = ''; db.tagihan.forEach(x => { if (x.id_toko === t.id_toko && x.status === 'BELUM_BAYAR') x.status = 'BATAL'; }); return { toko: tokoBaris(t) }; } if (p.status) t.status = p.status; if (p.aktif_sampai) t.aktif_sampai = p.aktif_sampai; if (p.tambah_hari) t.aktif_sampai = tambahHari(t.aktif_sampai > hariIni() ? t.aktif_sampai : hariIni(), num(p.tambah_hari)); return { toko: tokoBaris(t) }; },
    'sa.user.list'() { return db.users.map(u => ({ id_user: u.id_user, username: u.username, nama: u.nama, peran: u.peran, id_toko: u.id_toko, nama_toko: (db.toko.find(t => t.id_toko === u.id_toko) || {}).nama || '', no_hp: u.no_hp, email: u.email, aktif: u.aktif, wajib_ganti: u.wajib_ganti, dibuat: u.dibuat, login_terakhir: u.login_terakhir })); },
    'sa.user.simpan'(p) {
      if (p.id_user) { const u = db.users.find(x => x.id_user === p.id_user); ['nama', 'no_hp', 'email'].forEach(k => u[k] = p[k] || ''); if (p.id_toko && u.peran === 'OWNER') u.id_toko = p.id_toko; return { user: R['sa.user.list']().find(x => x.id_user === u.id_user) }; }
      if (!/^[a-z0-9._]{4,30}$/.test(p.username || '')) throw salah('Username 4–30 karakter: huruf kecil, angka, titik, atau garis bawah.'); if (db.users.some(u => u.username === p.username)) throw salah('Username sudah dipakai.');
      if (p.peran !== 'SUPERADMIN' && !p.id_toko) throw salah('Pilih toko untuk akun Owner.');
      const s = Math.random().toString(36).slice(2, 8) + '3Q', u = { id_user: id('U'), username: p.username, pass: s, nama: p.nama || p.username, peran: p.peran === 'SUPERADMIN' ? 'SUPERADMIN' : 'OWNER', id_toko: p.peran === 'SUPERADMIN' ? '' : p.id_toko, no_hp: p.no_hp || '', email: p.email || '', aktif: true, wajib_ganti: true, dibuat: sekarangStr(), login_terakhir: '' };
      db.users.push(u); return { user: R['sa.user.list']().find(x => x.id_user === u.id_user), sandi: s };
    },
    'sa.user.reset'(p) { const u = db.users.find(x => x.id_user === p.id_user); u.pass = Math.random().toString(36).slice(2, 8) + '9W'; u.wajib_ganti = true; return { sandi: u.pass, username: u.username }; },
    'sa.user.hapus'(p, c) {
      const u = db.users.find(x => x.id_user === p.id_user); if (!u) throw salah('Pengguna tidak ditemukan.');
      if (u.id_user === c.id) throw salah('Tidak bisa menghapus akun sendiri.');
      if (String(p.konfirmasi || '').toLowerCase() !== u.username.toLowerCase()) throw salah('Ketik username "' + u.username + '" untuk konfirmasi.');
      db.users = db.users.filter(x => x !== u);
      const t = u.peran === 'OWNER' && db.toko.find(x => x.id_toko === u.id_toko) && !db.users.some(x => x.id_toko === u.id_toko) ? db.toko.find(x => x.id_toko === u.id_toko) : null;
      if (t) { db.toko = db.toko.filter(x => x !== t); ['tagihan', 'bayarLg', 'potongan'].forEach(k => { if (Array.isArray(db[k])) db[k] = db[k].filter(x => x.id_toko !== t.id_toko); }); (db.kode || []).forEach(k => { if (k.id_toko === t.id_toko) { k.status = 'BATAL'; k.nama_toko = '(toko dihapus)'; k.email_pembeli = ''; k.pembeli = ''; } }); }
      return { toko: t ? t.nama : '', baris: 1, berkas: t ? 2 : 0, cadangan: 0 };
    },
    'sa.user.aktif'(p, c) { if (p.id_user === c.id) throw salah('Tidak bisa menonaktifkan akun sendiri.'); db.users.find(x => x.id_user === p.id_user).aktif = !!p.aktif; return { ok: true }; },
    'sa.setting.get'() { const ev = [['PIUTANG_JATUH_TEMPO', 'Piutang pelanggan jatuh tempo'], ['HUTANG_JATUH_TEMPO', 'Hutang supplier jatuh tempo'], ['STOK_MENIPIS', 'Stok menipis'], ['RINGKASAN_HARIAN', 'Ringkasan harian'], ['TAGIHAN_TERBIT', 'Tagihan langganan terbit'], ['TAGIHAN_PENGINGAT', 'Pengingat tagihan langganan'], ['BUKTI_MASUK', 'Bukti transfer masuk (ke admin)'], ['PEMBAYARAN_STATUS', 'Pembayaran diverifikasi/ditolak'], ['AKUN_DIBUAT', 'Info akun baru'], ['KODE_PEMBELI', 'Kode cadangan ke pembeli (opsional; akses cukup email checkout + Google)'], ['KODE_MANUAL', 'Kode manual ke pembeli (centang "Kirim kode otomatis" saat buat kode)'], ['AKSES_PINDAH', 'Akses dipindah ke Gmail pembeli (tombol "Ubah email")'], ['KODE_DIPAKAI', 'Toko baru aktivasi (ke Super Admin: WA admin / email akun superadmin)'], ['PENGUMUMAN', 'Pengumuman']]; return { nilai: Object.assign({}, db.sistem), daftar: Object.keys(db.sistem).filter(k => !['FONNTE', 'TERBIT_OTOMATIS', 'NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF', 'NOTIF_MATRIKS'].includes(k)).map(k => ({ kunci: k, keterangan: { NAMA_USAHA: 'Nama penjual aplikasi (tampil di kwitansi)', APP_URL: 'URL frontend (GitHub Pages)', WA_ADMIN: 'No WA Super Admin: pemberitahuan toko baru & tombol bantuan', LYNK_PRODUK: 'Kata dalam judul produk Lynk yang dibuatkan kode, mis. MaterialKu. Wajib bila akun Lynk menjual produk lain. Kosong = semua pesanan Lynk', REKENING: 'Rekening tujuan transfer langganan', HARGA_BULANAN: 'Harga langganan bawaan (Rp)', MASA_UJI_HARI: 'Lama uji coba (hari)', MASA_TENGGANG_HARI: 'Hari tenggang', HARI_JATUH_TEMPO: 'Tanggal jatuh tempo tagihan', BACKUP_HARI: 'Lama simpan backup (hari)', LINK_BELI: 'Tautan beli kode akses (mis. halaman produk). Kosong = tombol chat WA admin', GOOGLE_CLIENT_ID: 'OAuth Client ID Google (berakhiran .apps.googleusercontent.com). WAJIB: pemilik toko masuk hanya dengan Google' }[k] || '' })), rahasia: [{ kunci: 'FONNTE_TOKEN', ada: !!db.sistem.FONNTE, samaran: db.sistem.FONNTE ? 'ABCD••••••xyz' : '' }], events: ev.map(([k, l]) => ({ kode: k, label: l, wa: k !== 'KODE_PEMBELI', email: ['TAGIHAN_TERBIT', 'PEMBAYARAN_STATUS', 'AKUN_DIBUAT', 'KODE_MANUAL', 'AKSES_PINDAH', 'KODE_DIPAKAI'].includes(k) })), info: { versi: 'demo', master: '', folder: '', emailSisa: 100 } }; },
    'sa.setting.simpan'(p) { Object.keys(p.nilai || {}).forEach(k => { if (k in db.sistem) db.sistem[k] = String(p.nilai[k]); }); return { ok: true }; },
    'sa.rahasia.simpan'(p) { if (p.FONNTE_TOKEN) db.sistem.FONNTE = p.FONNTE_TOKEN === '__HAPUS__' ? '' : '1'; return { ok: true }; },
    'tutorial.list'() { const d = Tutorial.data(db.tutorial); return { playlist: d.playlist, video: d.video.filter(v => v.aktif).map(v => ({ yt: v.yt, judul: v.judul, ringkas: v.ringkas })) }; },
    'sa.tutorial.get'() { return Object.assign(Tutorial.data(db.tutorial), { maks: Tutorial.MAKS }); },
    'sa.tutorial.simpan'(p) { db.tutorial = p.bawaan === true ? null : Tutorial.periksa(p); return R['sa.tutorial.get'](); },
    'sa.notif.list'(p) { return db.notif.filter(n => !p.status || n.status === p.status).slice().reverse(); },
    'sa.notif.tes'() { return { ok: false, respon: 'Mode demo: pesan tidak benar-benar dikirim. Isi token Fonnte di server asli.' }; },
    'sa.notif.pengumuman'(p) { if (String(p.pesan || '').length < 5) throw salah('Isi pesan pengumuman.'); const tk = db.toko.map(statusToko).filter(t => t.status !== 'NONAKTIF' && (p.sasaran !== 'aktif' || t.status !== 'HABIS')); tk.forEach(t => db.notif.push({ id: id('N'), kanal: 'WA', tujuan: hp62(t.no_hp), nama: t.pemilik, event: 'PENGUMUMAN', status: 'ANTRI', percobaan: 0, respon: '', dibuat: sekarangStr() })); return { jumlah: tk.length }; },
    'sa.migrasi.pindai'() { throw salah('Migrasi antar-spreadsheet hanya tersedia setelah server Apps Script terpasang.'); },
    'sa.migrasi.jalankan'() { throw salah('Migrasi antar-spreadsheet hanya tersedia setelah server Apps Script terpasang.'); },
    'sa.skema.upgrade'() { return { selesai: true, hasil: db.toko.map(t => ({ toko: t.nama, sheetBaru: [], kolomBaru: [] })) }; },
    'sa.tagihan.list'(p) { return db.tagihan.map(pubTg).filter(t => (!p.id_toko || t.id_toko === p.id_toko) && (!p.periode || t.periode === p.periode) && (!p.status || t.status === p.status) && (t.status !== 'BATAL' || p.status === 'BATAL')).reverse(); },
    'sa.tagihan.terbit'(p) {
      const per = (p.periode || []).filter(x => /^\d{4}-\d{2}$/.test(x)); if (!per.length) throw salah('Pilih minimal satu bulan.');
      const baru = []; let lewat = 0;
      db.toko.filter(t => p.semua || (p.id_toko || []).includes(t.id_toko)).forEach(t => per.forEach(x => {
        if (statusToko(t).status === 'NONAKTIF' || statusToko(t).selamanya || db.tagihan.some(g => g.id_toko === t.id_toko && g.periode === x && g.status !== 'BATAL')) { lewat++; return; }
        const pot = db.potongan.find(q => q.id_toko === t.id_toko && (!q.mulai || q.mulai <= x) && (!q.sampai || q.sampai >= x)), asal = t.harga_bulanan, ptg = !pot ? 0 : pot.tipe === 'GRATIS' ? asal : pot.tipe === 'PERSEN' ? Math.round(asal * pot.nilai / 100) : Math.min(asal, pot.nilai);
        baru.push({ id_tagihan: id('TG'), id_toko: t.id_toko, jenis: 'BULANAN', periode: x, kode: x, nama_tagihan: 'Langganan MaterialKu ' + F.periode(x), jumlah_asal: asal, potongan: ptg, jumlah: asal - ptg, alasan_potongan: pot ? pot.alasan : '', status: asal - ptg <= 0 ? 'GRATIS' : 'BELUM_BAYAR', tgl_terbit: hariIni(), jatuh_tempo: x + '-' + pad(num(db.sistem.HARI_JATUH_TEMPO) || 5, 2), tgl_lunas: '', keterangan: '' });
      }));
      if (p.dryRun) return { akanTerbit: baru.length, dilewati: lewat, contoh: baru.slice(0, 10).map(pubTg) };
      db.tagihan.push(...baru); return { diterbitkan: baru.length, dilewati: lewat };
    },
    'sa.tagihan.batal'(p) { const t = db.tagihan.find(x => x.id_tagihan === p.id_tagihan); if (!['BELUM_BAYAR', 'GRATIS'].includes(t.status)) throw salah('Hanya tagihan yang belum dibayar yang bisa dibatalkan.'); t.status = 'BATAL'; t.keterangan = p.alasan; return { ok: true }; },
    'sa.tagihan.ubah'(p) { const t = db.tagihan.find(x => x.id_tagihan === p.id_tagihan); if (t.status !== 'BELUM_BAYAR') throw salah('Hanya tagihan belum dibayar.'); t.jumlah = Math.max(0, Math.round(num(p.jumlah))); t.keterangan = p.alasan; return pubTg(t); },
    'sa.tagihan.pending'() { const g = {}; db.bayarLg.filter(b => b.status === 'MENUNGGU').forEach(b => { const t = db.toko.find(x => x.id_toko === b.id_toko), tg = db.tagihan.find(x => x.id_tagihan === b.id_tagihan); const x = g[b.grup] = g[b.grup] || { grup: b.grup, id_toko: b.id_toko, nama_toko: t ? t.nama : '', metode: b.metode, no_ref: b.no_ref, tgl_bayar: b.tgl_bayar, catatan: b.catatan, bukti_url: b.bukti || '', bukti_thumb: b.bukti || '', tagihan: [], total: 0 }; x.tagihan.push(pubTg(tg)); x.total += b.jumlah; }); return Object.values(g); },
    'sa.tagihan.verifikasi'(p, c) {
      const b = db.bayarLg.filter(x => x.grup === p.grup && x.status === 'MENUNGGU'); if (!b.length) throw salah('Bukti tidak ditemukan / sudah diproses.');
      const no = p.terima ? 'KW-' + hariIni().slice(0, 4) + '-' + pad(++db.seq.KW, 6) : '';
      b.forEach(x => { x.status = p.terima ? 'TERVERIFIKASI' : 'DITOLAK'; x.catatan = p.catatan || x.catatan; x.no_kwitansi = no; x.verified_by = c.nama; x.verified_at = sekarangStr(); const t = db.tagihan.find(y => y.id_tagihan === x.id_tagihan); if (t) { t.status = p.terima ? 'LUNAS' : 'BELUM_BAYAR'; t.tgl_lunas = p.terima ? hariIni() : ''; } });
      if (p.terima) { const tk = db.toko.find(x => x.id_toko === b[0].id_toko); tk.aktif_sampai = tambahHari(tk.aktif_sampai > hariIni() ? tk.aktif_sampai : hariIni(), 30 * b.length); if (tk.status === 'UJI_COBA') tk.status = 'AKTIF'; }
      return { no_kwitansi: no };
    },
    'sa.potongan.list'() { return db.potongan.map(x => Object.assign({}, x, { nama_toko: (db.toko.find(t => t.id_toko === x.id_toko) || {}).nama || '' })); },
    'sa.potongan.simpan'(p, c) { if (!p.id_toko) throw salah('Pilih toko.'); const row = { id_potongan: id('POT'), id_toko: p.id_toko, tipe: p.tipe, nilai: p.tipe === 'GRATIS' ? 0 : num(p.nilai), mulai: p.mulai || '', sampai: p.sampai || '', alasan: p.alasan || '', aktif: 1, oleh: c.nama, dibuat: sekarangStr() }; db.potongan.push(row); return row; },
    'sa.potongan.hapus'(p) { db.potongan = db.potongan.filter(x => x.id_potongan !== p.id_potongan); return { ok: true }; },
    'sa.reminder.jalankan'() { const h3 = tambahHari(hariIni(), 3), d = db.tagihan.filter(t => t.status === 'BELUM_BAYAR' && (t.jatuh_tempo === h3 || t.jatuh_tempo === hariIni())); return { jumlahToko: d.length, daftar: d.map(t => ({ toko: (db.toko.find(x => x.id_toko === t.id_toko) || {}).nama, jenis: t.jatuh_tempo === h3 ? 'H3' : 'H0', tagihan: 1 })) }; }
  };
  function simpanKontak(jenis, d) {
    const P = jenis === 'pelanggan', list = P ? db.pelanggan : db.supplier;
    if (!String(d.nama || '').trim()) throw salah('Nama ' + jenis + ' wajib diisi.');
    const hp = String(d.no_hp || '').replace(/\D/g, '').replace(/^62/, '0'); if (hp && !/^08\d{7,12}$/.test(hp)) throw salah('Nomor HP ' + jenis + ' tidak valid.');
    let o = d.id ? list.find(x => x.id === d.id) : null;
    if (!o) { o = { id: (P ? 'P' : 'S') + id('', 9), saldo: 0, aktif: 1, dibuat: sekarangStr() }; list.push(o); }
    Object.assign(o, { nama: d.nama.trim(), no_hp: hp, alamat: d.alamat || '', catatan: d.catatan || '' }, P ? { tipe: ['UMUM', 'TUKANG', 'PROYEK'].includes(d.tipe) ? d.tipe : 'UMUM', limit_hutang: num(d.limit_hutang) } : { kontak: d.kontak || '' });
    bump('kon'); return Object.assign({}, o);
  }

  /* ---------------- PINTU MASUK ---------------- */
  function sesi(token) {
    const u = db.users.find(x => 'demo.' + x.id_user === token && x.aktif); if (!u) return null;
    return { id: u.id_user, nama: u.nama, peran: u.peran, id_toko: u.id_toko, u };
  }
  function satu(action, data, token) {
    try {
      const fn = R[action]; if (!fn) throw salah('Aksi "' + action + '" belum tersedia di mode demo.');
      let ctx = null;
      if (!PUBLIK.includes(action)) {
        ctx = sesi(token); if (!ctx) return { success: false, code: 'AUTH', message: 'Sesi berakhir. Silakan masuk lagi.' };
        if (action.startsWith('sa.') && ctx.peran !== 'SUPERADMIN') throw salah('Akses ditolak.', 'FORBIDDEN');
        if (ctx.peran === 'OWNER') {
          const t = statusToko(db.toko.find(x => x.id_toko === ctx.id_toko));
          if (t.status === 'NONAKTIF') return { success: false, code: 'AUTH', message: 'Toko dinonaktifkan.' };
          if (t.status === 'HABIS' && !BACA.test(action) && !BOLEH_HABIS.test(action)) throw salah('Masa aktif toko habis. Hubungi admin untuk membuka fitur simpan.', 'HABIS');
        }
      }
      const r = fn(data || {}, ctx);
      simpan();
      return { success: true, data: JSON.parse(JSON.stringify(r === undefined ? { ok: true } : r)), v: 'demo' };
    } catch (e) { console.warn('[demo]', action, e.message); return { success: false, message: e.message, code: e.code || '' }; }
  }
  const simpan = debounce(() => { if (!LS.set(K, db)) console.warn('Penyimpanan demo penuh'); }, 250);
  return {
    async kirim(body) {
      if (!db) db = LS.get(K) || seed();
      if (!db.kode) { // data demo dari versi sebelum 1.2.0: kode akses contoh + email pemilik demo untuk simulasi masuk Google
        db.kode = []; const u = db.users.find(x => x.id_user === 'U001'); if (u && !u.email) u.email = 'pemilik.demo@gmail.com';
        Object.assign(db.sistem, { LINK_BELI: db.sistem.LINK_BELI || '', GOOGLE_CLIENT_ID: db.sistem.GOOGLE_CLIENT_ID || '' }); simpan();
      }
      if (!db.lynk) { // data demo dari versi sebelum 1.2.1: semua toko jadi aktif selamanya, sambungan Lynk tiruan
        db.toko.forEach(x => { if (x.status !== 'NONAKTIF') { x.status = 'AKTIF'; x.aktif_sampai = ''; } });
        db.lynk = { kunci: 'demo' + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 14), terakhir: null };
        Object.assign(db.sistem, { TERBIT_OTOMATIS: '0', LYNK_PRODUK: db.sistem.LYNK_PRODUK || '' }); simpan();
      }
      if (!db.kode.some(x => x.norm === KODE_DEMO)) db.kode.push({ id_kode: 'KDADEMO', norm: KODE_DEMO, ujung: '2026', jenis: 'SELAMANYA', hari: '', status: 'BARU', catatan: 'Kode contoh demo (bisa dipakai berulang)', dibuat: sekarangStr(), oleh: 'Sistem', dipakai_email: '', id_toko: '', nama_toko: '', dipakai_at: '' });
      if (!db.fotoDemo) { // data demo dari versi sebelum 1.1.2: beri gambar pada 40 barang contoh yang belum berfoto
        db.barang.forEach(b => { if (!b.foto && /^B\d{4}$/.test(b.id) && +b.id.slice(1) <= 40) b.foto = '#demo'; });
        db.fotoDemo = 1; bump('kat'); simpan();
      }
      await sleep(30 + Math.random() * 70);
      if (body.action === 'batch') return { success: true, data: (body.calls || []).map(c => satu(c.action, c.data, body.token)) };
      return satu(body.action, body.data, body.token);
    },
    reset() { LS.del(K); db = null; Object.keys(localStorage).filter(k => k.startsWith('mk_')).forEach(k => localStorage.removeItem(k)); location.reload(); }
  };
})();
window.Demo = Demo;
