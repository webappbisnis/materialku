/* MaterialKu — ekspor Excel/PDF & kwitansi langganan ber-QR (dibuat di browser, 0 kuota Drive) */
'use strict';
const Ekspor = {
  async excel(nama, sheets) {
    await muatSkrip(PUSTAKA.xlsx);
    const wb = XLSX.utils.book_new();
    sheets.forEach(s => {
      const aoa = [s.kolom.map(c => c.label)].concat(s.baris.map(r => s.kolom.map(c => c.x ? c.x(r) : r[c.k])));
      if (s.total) aoa.push(s.kolom.map((c, i) => i === 0 ? 'TOTAL' : s.total[c.k] !== undefined ? s.total[c.k] : ''));
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = s.kolom.map(c => ({ wch: c.w || Math.max(10, c.label.length + 2) }));
      XLSX.utils.book_append_sheet(wb, ws, String(s.nama).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31));
    });
    XLSX.writeFile(wb, nama.replace(/[^\w\- ]+/g, '_') + '.xlsx');
  },
  async bacaExcel(file) {
    await muatSkrip(PUSTAKA.xlsx);
    const buf = await file.arrayBuffer(), wb = XLSX.read(buf, { type: 'array', cellDates: true });
    const out = {};
    wb.SheetNames.forEach(n => { out[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '', raw: true }); });
    return { sheets: wb.SheetNames, data: out };
  },
  async templateImpor(jenis, kolom) {
    await muatSkrip(PUSTAKA.xlsx);
    const contoh = {
      barang: [['BRG-00001', '8991234567890', 'Semen Tiga Roda 50kg', 'Semen', 'Tiga Roda', 'sak', 120, 20, 62000, 68000, 66500, 65500, 'A1']],
      pelanggan: [['Pak Budi', '081234567890', 'Jl. Melati 7', 'TUKANG', 5000000, '']],
      supplier: [['CV Sumber Makmur', 'Pak Hadi', '081298765432', 'Jl. Raya 10', '']]
    }[jenis] || [];
    const ws = XLSX.utils.aoa_to_sheet([kolom].concat(contoh));
    ws['!cols'] = kolom.map(k => ({ wch: Math.max(12, k.length + 4) }));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, jenis);
    XLSX.writeFile(wb, 'template-impor-' + jenis + '.xlsx');
  },
  async _pdf() { await muatSkrip(PUSTAKA.jspdf); await muatSkrip(PUSTAKA.autotable); return window.jspdf.jsPDF; },
  /** PDF laporan: {nama, judul, sub, ringkas:[[label,nilai]], kolom:[{label,r}], baris:[[...]], kaki:[...], orient} */
  async pdf(o) {
    const jsPDF = await Ekspor._pdf();
    const doc = new jsPDF({ orientation: o.orient || 'p', unit: 'mm', format: 'a4' }), W = doc.internal.pageSize.getWidth();
    const toko = (App.boot && (App.boot.pengaturan.nama_toko || App.boot.toko.nama)) || 'MaterialKu';
    doc.setFillColor(42, 42, 47); doc.rect(0, 0, W, 24, 'F');
    doc.setTextColor(228, 243, 106); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(toko, 12, 11);
    doc.setTextColor(255, 255, 255); doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.text(o.judul + (o.sub ? '  ·  ' + o.sub : ''), 12, 18);
    let y = 32;
    if (o.ringkas && o.ringkas.length) {
      doc.autoTable({ startY: y, body: o.ringkas, theme: 'plain', styles: { fontSize: 9.5, cellPadding: 1.4 }, columnStyles: { 0: { textColor: [110, 110, 120] }, 1: { fontStyle: 'bold', halign: 'right' } }, tableWidth: 110, margin: { left: 12 } });
      y = doc.lastAutoTable.finalY + 6;
    }
    doc.autoTable({
      startY: y, head: [o.kolom.map(c => c.label)], body: o.baris, foot: o.kaki ? [o.kaki] : undefined, theme: 'striped', margin: { left: 12, right: 12 },
      styles: { fontSize: 8.5, cellPadding: 1.8, overflow: 'linebreak' }, headStyles: { fillColor: [139, 92, 246], textColor: 255 }, footStyles: { fillColor: [239, 234, 253], textColor: [30, 30, 34], fontStyle: 'bold' },
      columnStyles: Object.fromEntries(o.kolom.map((c, i) => [i, { halign: c.r ? 'right' : 'left' }])),
      didDrawPage: () => { const h = doc.internal.pageSize.getHeight(); doc.setFontSize(8); doc.setTextColor(140); doc.text('Dicetak ' + new Date().toLocaleString('id-ID') + ' · MaterialKu', 12, h - 6); doc.text('Hal. ' + doc.internal.getNumberOfPages(), W - 12, h - 6, { align: 'right' }); }
    });
    doc.save((o.nama || o.judul).replace(/[^\w\- ]+/g, '_') + '.pdf');
  },
  /** Kwitansi langganan A5 dengan QR verifikasi HMAC */
  async kwitansi(k) {
    const jsPDF = await Ekspor._pdf();
    await muatSkrip(PUSTAKA.qr);
    const doc = new jsPDF({ orientation: 'l', unit: 'mm', format: 'a5' }), W = 210, H = 148;
    doc.setFillColor(42, 42, 47); doc.rect(0, 0, W, 26, 'F');
    doc.setTextColor(228, 243, 106); doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text(k.penjual.nama || 'MaterialKu', 12, 12);
    doc.setTextColor(255); doc.setFontSize(9); doc.setFont('helvetica', 'normal'); doc.text('Langganan aplikasi kasir & stok toko bangunan' + (k.penjual.wa ? ' · WA ' + k.penjual.wa : ''), 12, 19);
    doc.setFontSize(20); doc.setFont('helvetica', 'bold'); doc.text('KWITANSI', W - 12, 15, { align: 'right' });
    doc.setTextColor(30, 30, 34); doc.setFontSize(10);
    const baris = [['Nomor', k.no_kwitansi], ['Tanggal', F.tglJam(k.tanggal)], ['Telah terima dari', (k.toko.nama || '') + (k.toko.kode ? ' (' + k.toko.kode + ')' : '')], ['Uang sejumlah', terbilang(k.total) + ' rupiah'], ['Metode', (k.metode || '-') + (k.no_ref ? ' · ref ' + k.no_ref : '')]];
    let y = 36;
    baris.forEach(([a, b]) => { doc.setFont('helvetica', 'normal'); doc.setTextColor(120); doc.text(a, 12, y); doc.setTextColor(30, 30, 34); doc.setFont('helvetica', a === 'Uang sejumlah' ? 'bolditalic' : 'bold'); doc.text(doc.splitTextToSize(String(b), 118), 52, y); y += a === 'Uang sejumlah' ? 11 : 7; });
    doc.autoTable({
      startY: y, margin: { left: 12, right: 58 }, head: [['Pembayaran', 'Tagihan', 'Potongan', 'Dibayar']],
      body: k.items.map(i => [(i.nama || 'Langganan') + (i.periode ? ' — ' + F.periode(i.periode) : ''), F.rp(i.jumlah_asal), i.potongan ? '-' + F.rp(i.potongan) : '-', F.rp(i.jumlah)]),
      foot: [['TOTAL', '', '', F.rp(k.total)]], theme: 'striped', styles: { fontSize: 8.5, cellPadding: 1.6 }, headStyles: { fillColor: [139, 92, 246] }, footStyles: { fillColor: [228, 243, 106], textColor: [30, 30, 34] },
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right', fontStyle: 'bold' } }
    });
    if (k.url_verifikasi) {
      const m = Struk.qrMatriks(k.url_verifikasi), s = 40 / m.n, x0 = W - 52, y0 = 34;
      doc.setFillColor(0, 0, 0);
      for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.gelap(r, c)) doc.rect(x0 + c * s, y0 + r * s, s + .02, s + .02, 'F');
      doc.setFontSize(7.5); doc.setTextColor(110); doc.text(doc.splitTextToSize('Scan untuk cek keaslian kwitansi', 40), x0 + 20, y0 + 45, { align: 'center' });
      doc.setFontSize(6.5); doc.text(doc.splitTextToSize(k.kode_verifikasi, 44), x0 + 20, y0 + 52, { align: 'center' });
    }
    doc.setFontSize(8.5); doc.setTextColor(110);
    doc.text('Diverifikasi oleh ' + (k.diverifikasi || '-') + ' · ' + F.tglJam(k.tanggal), 12, H - 10);
    doc.setFillColor(31, 157, 107); doc.roundedRect(W - 52, H - 22, 40, 10, 2, 2, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.text('LUNAS', W - 32, H - 15.3, { align: 'center' });
    doc.save(k.no_kwitansi + '.pdf');
  }
};
window.Ekspor = Ekspor;
