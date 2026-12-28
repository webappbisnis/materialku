/* MaterialKu — gambar contoh untuk barang MODE DEMO.
   Ilustrasi digambar sebagai SVG di browser (tanpa unduhan, tanpa merek dagang), lalu dipakai sebagai foto barang demo.
   Ukuran 400×300 (4:3) mengikuti kotak produk di Kasir; objek diletakkan di tengah agar tetap utuh saat dipotong persegi. */
'use strict';
const DemoFoto = (() => {
  const LATAR = {
    'Semen': ['#EEF2F7', '#D6DFEC'], 'Besi & Baja': ['#EFF1F4', '#D5DBE3'], 'Pasir & Batu': ['#FBF4E6', '#EEDBB8'],
    'Bata & Hebel': ['#FCEFE8', '#F0D3C3'], 'Kayu & Triplek': ['#F9F1E4', '#EAD8BC'], 'Cat': ['#F4EFFC', '#E0D5F5'],
    'Keramik': ['#EEF7F8', '#D4E8EB'], 'Pipa & Sanitasi': ['#EBF4FC', '#D0E3F4'], 'Listrik': ['#FFF8E3', '#F5E3A8'],
    'Paku & Baut': ['#F3F3F3', '#DCDCDC'], 'Atap': ['#FCEFEC', '#EFD1C9'], 'Alat': ['#EFF8EF', '#D2E9D2']
  };
  const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  /** f > 0 mencerahkan, f < 0 menggelapkan */
  const sh = (c, f) => '#' + rgb(c).map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)).map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  const acak = benih => { let s = 0; for (const ch of String(benih)) s = (s * 31 + ch.charCodeAt(0)) | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const n = v => Math.round(v * 10) / 10;
  const poly = (p, f, o = '') => '<polygon points="' + p.map(q => n(q[0]) + ',' + n(q[1])).join(' ') + '" fill="' + f + '"' + o + '/>';
  const teks = (cx, cy, t, s, c, w = 800) => '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="' + w + '" font-size="' + s + '" fill="' + c + '">' + x(t) + '</text>';
  /** Balok miring (proyeksi oblik): muka depan w×h di (px,py), kedalaman d ke kanan-atas */
  const balok = (px, py, w, h, d, c, depan = '') => {
    const dx = d * 0.7, dy = -d * 0.45;
    return poly([[px, py], [px + dx, py + dy], [px + w + dx, py + dy], [px + w, py]], sh(c, 0.28)) +
      poly([[px + w, py], [px + w + dx, py + dy], [px + w + dx, py + dy + h], [px + w, py + h]], sh(c, -0.22)) +
      '<rect x="' + n(px) + '" y="' + n(py) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + c + '"/>' + depan;
  };
  const bungkus = (isi, bg) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300">' +
    '<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + bg[0] + '"/><stop offset="1" stop-color="' + bg[1] + '"/></linearGradient>' +
    '<linearGradient id="sil" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".32" stop-color="#fff" stop-opacity=".28"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>' +
    '<radialGradient id="glow"><stop offset="0" stop-color="#FFE98A" stop-opacity=".95"/><stop offset="1" stop-color="#FFE98A" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="400" height="300" fill="url(#bg)"/><circle cx="330" cy="58" r="90" fill="#fff" opacity=".35"/><ellipse cx="200" cy="262" rx="132" ry="13" fill="#1D2433" opacity=".13"/>' + isi + '</svg>';

  /* ---------- gambar per jenis barang ---------- */
  const sak = (c, judul, sub) =>
    '<path d="M122 76 Q200 60 278 76 Q291 160 285 244 Q200 262 115 244 Q109 160 122 76Z" fill="' + c + '"/>' +
    '<path d="M122 76 Q200 60 278 76 L279 95 Q200 80 121 95Z" fill="#000" opacity=".2"/><path d="M115 228 Q200 246 285 228 L285 244 Q200 262 115 244Z" fill="#000" opacity=".2"/>' +
    '<path d="M124 89 Q200 74 276 89" stroke="#fff" stroke-opacity=".55" stroke-dasharray="4 5" stroke-width="2" fill="none"/>' +
    '<path d="M148 100 Q138 160 148 222" stroke="#fff" stroke-opacity=".22" stroke-width="16" stroke-linecap="round" fill="none"/>' +
    '<rect x="138" y="116" width="124" height="84" rx="12" fill="#fff"/><rect x="138" y="116" width="124" height="10" rx="5" fill="' + c + '" opacity=".25"/>' +
    teks(200, 156, judul, judul.length > 6 ? 19 : 23, c) + teks(200, 186, sub, 19, '#2A2D33', 700);

  const besi = (mm, r) => {
    const d = mm <= 8 ? 14 : mm <= 10 ? 17 : 20, sp = d * 1.04, pusat = [];
    [[3, 0], [2, 1], [1, 2]].forEach(([k, b]) => { for (let i = 0; i < k; i++) pusat.push([96 + b * sp / 2 + i * sp, 236 - b * sp * 0.88]); });
    pusat.sort((a, b) => a[1] - b[1]);
    let s = '';
    pusat.forEach(([cx, cy]) => {
      const ex = cx + 190, ey = cy - 112;
      s += '<line x1="' + n(cx) + '" y1="' + n(cy) + '" x2="' + n(ex) + '" y2="' + n(ey) + '" stroke="#4E5661" stroke-width="' + d + '" stroke-linecap="round"/>' +
        '<line x1="' + n(cx) + '" y1="' + n(cy) + '" x2="' + n(ex) + '" y2="' + n(ey) + '" stroke="#2F353C" stroke-width="' + d + '" stroke-dasharray="1.6 6" opacity=".55"/>' +
        '<line x1="' + n(cx - d * 0.18) + '" y1="' + n(cy - d * 0.25) + '" x2="' + n(ex - d * 0.18) + '" y2="' + n(ey - d * 0.25) + '" stroke="#A9B2BC" stroke-width="' + n(d * 0.26) + '" stroke-linecap="round" opacity=".8"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(d / 2) + '" fill="#7E8792" stroke="#353B42" stroke-width="1.5"/>';
    });
    [0.32, 0.72].forEach(t => { s += '<line x1="' + n(96 + 190 * t - 6) + '" y1="' + n(240 - 112 * t) + '" x2="' + n(96 + sp + 190 * t + 6) + '" y2="' + n(236 - sp * 1.9 - 112 * t) + '" stroke="#8B6B3E" stroke-width="5" opacity=".9"/>'; });
    return s + '<rect x="238" y="198" width="78" height="34" rx="8" fill="#E53935"/>' + teks(277, 222, mm + ' mm', 17, '#fff');
  };

  const wiremesh = () => {
    let s = '';
    [[0, 18], [0, 9], [0, 0]].forEach(([, o], lapis) => {
      const f = u => [72 + 250 * u, 232 - o - 28 * u], b = u => [132 + 218 * u, 108 - o - 30 * u], warna = lapis === 2 ? '#56606B' : '#7A838D';
      for (let k = 0; k <= 10; k++) { const u = k / 10; s += '<line x1="' + n(f(u)[0]) + '" y1="' + n(f(u)[1]) + '" x2="' + n(b(u)[0]) + '" y2="' + n(b(u)[1]) + '" stroke="' + warna + '" stroke-width="2.6"/>'; }
      for (let k = 0; k <= 6; k++) { const v = k / 6, a = [72 + 60 * v, 232 - o - 124 * v], z = [322 + 28 * v, 204 - o - 126 * v]; s += '<line x1="' + n(a[0]) + '" y1="' + n(a[1]) + '" x2="' + n(z[0]) + '" y2="' + n(z[1]) + '" stroke="' + warna + '" stroke-width="2.6"/>'; }
    });
    return s + '<rect x="250" y="214" width="76" height="30" rx="7" fill="#E53935"/>' + teks(288, 235, 'M6', 16, '#fff');
  };

  const kawat = () => {
    let s = '';
    for (let i = 0; i < 16; i++) s += '<ellipse cx="' + n(176 + i * 3) + '" cy="' + n(178 - i * 1.2) + '" rx="86" ry="58" fill="none" stroke="' + (i % 2 ? '#7B8087' : '#B3B8BE') + '" stroke-width="3.2"/>';
    return s + '<rect x="244" y="196" width="66" height="34" rx="6" fill="#C9A26A" transform="rotate(-8 277 213)"/>' + teks(277, 220, '1 kg', 16, '#4A3820');
  };

  const gundukan = (c, benih, batu) => {
    const r = acak(benih);
    let s = '<path d="M60 254 C108 176 148 108 200 102 C252 108 292 176 340 254Z" fill="' + c + '"/>' +
      '<path d="M200 102 C252 108 292 176 340 254 L246 254 C236 176 222 128 200 102Z" fill="#000" opacity=".12"/>';
    const atas = px => 102 + 152 * Math.pow(Math.abs(px - 200) / 140, 1.55);
    for (let i = 0; i < (batu ? 95 : 140); i++) {
      const px = 70 + r() * 260, top = atas(px);
      if (top > 250) continue;
      const py = top + 6 + r() * (250 - top - 6);
      if (batu) {
        const rr = 5 + r() * 7, k = 5 + Math.floor(r() * 3), p = [];
        for (let j = 0; j < k; j++) { const a = j / k * Math.PI * 2 + r() * 0.5; p.push([px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.75]); }
        s += poly(p, sh(c, (r() - 0.5) * 0.6));
      } else s += '<circle cx="' + n(px) + '" cy="' + n(py) + '" r="' + n(1.2 + r() * 1.8) + '" fill="' + sh(c, (r() - 0.5) * 0.7) + '" opacity=".75"/>';
    }
    return s;
  };

  const bata = benih => {
    const r = acak(benih), w = 60, h = 26, g = 4;
    let s = '';
    [[4, 236], [3, 206], [2, 176], [1, 146]].forEach(([k, y], baris) => {
      const lebar = k * w + (k - 1) * g, x0 = 192 - lebar / 2;
      for (let i = 0; i < k; i++) s += balok(x0 + i * (w + g), y - (baris ? 0 : 0), w, h, 16, sh('#B5482B', (r() - 0.5) * 0.18));
    });
    return s;
  };

  const hebel = () => {
    const c = '#D9D7D1', titik = '<circle cx="0" cy="0" r="0"/>';
    return balok(92, 196, 108, 54, 40, c) + balok(204, 196, 108, 54, 40, c) + balok(148, 138, 108, 54, 40, sh(c, 0.04)) + titik +
      [[110, 212], [150, 230], [180, 208], [232, 218], [270, 236], [292, 206], [170, 160], [214, 172], [236, 152]].map(([a, b]) => '<circle cx="' + a + '" cy="' + b + '" r="2" fill="#9C9A94"/>').join('');
  };

  const triplek = () => {
    let s = '';
    for (let i = 0; i < 7; i++) s += balok(88, 232 - i * 10, 196, 8, 118, i % 2 ? '#CF9B5C' : '#DDAE70', '<line x1="88" y1="' + (236 - i * 10) + '" x2="284" y2="' + (236 - i * 10) + '" stroke="#A8743C" stroke-width="1" opacity=".6"/>');
    const y = 172, dx = 82.6, dy = -53.1;
    for (let k = 1; k < 6; k++) s += '<path d="M' + n(88 + dx * k / 6) + ' ' + n(y + dy * k / 6) + ' q 60 ' + (k % 2 ? 4 : -4) + ' 196 0" stroke="#B9844A" stroke-width="1.4" fill="none" opacity=".55"/>';
    return s;
  };

  const kayu = (tipis) => {
    const c = tipis ? '#D9B27A' : '#C98F55', w = tipis ? 104 : 40, h = tipis ? 14 : 54, d = 170;
    const susun = tipis ? [[96, 238], [96, 222], [96, 206], [96, 190], [96, 174]] : [[92, 236], [134, 236], [176, 236], [113, 180], [155, 180], [134, 124]];
    return susun.map(([px, by]) => {
      const py = by - h;
      const cincin = tipis ? '<line x1="' + px + '" y1="' + (py + h / 2) + '" x2="' + (px + w) + '" y2="' + (py + h / 2) + '" stroke="#A8743C" stroke-width="1" opacity=".5"/>' :
        [16, 11, 6].map(rr => '<ellipse cx="' + (px + w / 2) + '" cy="' + (py + h / 2) + '" rx="' + rr + '" ry="' + n(rr * 1.25) + '" fill="none" stroke="#9A6532" stroke-width="1.3" opacity=".6"/>').join('');
      return balok(px, py, w, h, d, c, cincin);
    }).join('');
  };

  const silinder = (x0, x1, y0, y1, ry, badan) => {
    const rx = (x1 - x0) / 2, cx = x0 + rx, bentuk = 'M' + x0 + ' ' + y0 + ' L' + x0 + ' ' + y1 + ' A' + rx + ' ' + ry + ' 0 0 0 ' + x1 + ' ' + y1 + ' L' + x1 + ' ' + y0 + ' Z';
    return { badan: '<path d="' + bentuk + '" fill="' + badan + '"/>', kilau: '<path d="' + bentuk + '" fill="url(#sil)"/>', tutup: '<ellipse cx="' + cx + '" cy="' + y0 + '" rx="' + rx + '" ry="' + ry + '" fill="' + sh(badan, -0.08) + '"/><ellipse cx="' + cx + '" cy="' + y0 + '" rx="' + (rx - 7) + '" ry="' + (ry - 4) + '" fill="' + sh(badan, -0.2) + '"/>', cx };
  };

  const pail = (pita, warnaCat, judul, sub) => {
    const s = silinder(128, 272, 102, 240, 17, '#F4F5F7');
    return '<path d="M133 106 Q200 34 267 106" stroke="#8D949C" stroke-width="5" fill="none"/>' + s.badan +
      '<rect x="128" y="134" width="144" height="86" fill="' + pita + '"/>' +
      '<path d="M128 134 H272 V150 q-10 0 -12 8 q-2 8 -6 0 q-4 -8 -14 -8 H196 q-8 0 -9 12 q-1 8 -5 0 q-2 -12 -12 -12 H150 q-8 0 -9 6 q-2 6 -5 0 q-2 -6 -8 -6Z" fill="' + warnaCat + '"/>' +
      '<line x1="128" y1="134" x2="272" y2="134" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>' +
      teks(200, 190, judul, judul.length > 7 ? 16 : 18, '#fff') + teks(200, 211, sub, 15, '#fff', 700) + s.kilau + s.tutup;
  };

  const kaleng = (badan, pita, warnaCat, judul, sub, cerat) => {
    const s = silinder(146, 254, 128, 244, 13, badan);
    return s.badan + '<rect x="146" y="152" width="108" height="66" fill="' + pita + '"/>' +
      (warnaCat ? '<rect x="146" y="152" width="108" height="12" fill="' + warnaCat + '"/>' : '') +
      teks(200, 190, judul, judul.length > 7 ? 14 : 16, '#fff') + teks(200, 210, sub, 14, '#fff', 700) + s.kilau + s.tutup +
      (cerat ? '<rect x="214" y="104" width="20" height="24" rx="4" fill="#9AA1A9"/><rect x="211" y="98" width="26" height="9" rx="3" fill="#D23B2E"/>' : '');
  };

  const keramik = (c, benih, bintik) => {
    const r = acak(benih);
    let s = '';
    [194, 182, 170, 158].forEach((y, i) => {
      s += poly([[80, y], [200, y + 60], [200, y + 70], [80, y + 10]], sh(c, -0.18)) + poly([[200, y + 60], [320, y], [320, y + 10], [200, y + 70]], sh(c, -0.3)) +
        poly([[80, y], [200, y - 60], [320, y], [200, y + 60]], i === 3 ? c : sh(c, -0.05));
    });
    const y = 158;
    if (bintik) for (let i = 0; i < 70; i++) { const u = r() * 2 - 1, v = r() * 2 - 1; if (Math.abs(u) + Math.abs(v) > 0.92) continue; s += '<circle cx="' + n(200 + u * 120) + '" cy="' + n(y + v * 60) + '" r="' + n(0.8 + r() * 1.6) + '" fill="' + sh(c, (r() - 0.5) * 0.7) + '"/>'; }
    else s += '<path d="M122 150 q40 -10 70 8 t80 -4" stroke="#C9CED4" stroke-width="1.6" fill="none"/><path d="M150 176 q30 -18 70 -6" stroke="#D5D9DE" stroke-width="1.2" fill="none"/>';
    return s + poly([[150, 133], [180, 118], [252, 154], [222, 169]], '#fff', ' opacity=".45"');
  };

  const kantong = (c, judul, sub) =>
    '<path d="M146 92 L254 92 L266 244 Q200 256 134 244Z" fill="#ECE7DA"/><path d="M146 92 l9 -10 l9 10 l9 -10 l9 10 l9 -10 l9 10 l9 -10 l9 10 l9 -10 l9 10 l9 -10 l9 10Z" fill="#DCD5C3"/>' +
    '<rect x="150" y="130" width="100" height="86" rx="10" fill="' + c + '"/>' + teks(200, 170, judul, 24, '#fff') + teks(200, 198, sub, 17, '#fff', 700) +
    '<path d="M158 104 Q150 170 158 236" stroke="#fff" stroke-opacity=".35" stroke-width="10" stroke-linecap="round" fill="none"/>';

  const pipa = (d, c, tingkat) => {
    const sp = d * 1.04, pusat = [];
    for (let b = 0; b < tingkat; b++) for (let i = 0; i < tingkat - b; i++) pusat.push([100 + b * sp / 2 + i * sp, 238 - d / 2 - b * sp * 0.88]);
    pusat.sort((a, b) => a[1] - b[1]);
    return pusat.map(([cx, cy]) => {
      const ex = cx + 184, ey = cy - 108;
      return '<line x1="' + n(cx) + '" y1="' + n(cy) + '" x2="' + n(ex) + '" y2="' + n(ey) + '" stroke="' + c + '" stroke-width="' + d + '"/>' +
        '<line x1="' + n(cx - d * 0.2) + '" y1="' + n(cy - d * 0.3) + '" x2="' + n(ex - d * 0.2) + '" y2="' + n(ey - d * 0.3) + '" stroke="#fff" stroke-width="' + n(d * 0.2) + '" opacity=".45"/>' +
        '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(d / 2) + '" fill="' + sh(c, 0.15) + '"/><circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(d * 0.34) + '" fill="#30353B"/>';
    }).join('');
  };

  const kloset = () =>
    '<path d="M112 120 Q112 88 200 86 Q288 88 288 120 L300 224 Q300 252 200 254 Q100 252 100 224Z" fill="#FBFBFA" stroke="#D3D7DC" stroke-width="2"/>' +
    '<path d="M112 120 Q112 88 200 86 Q288 88 288 120" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/>' +
    [128, 272].map(cx => '<ellipse cx="' + cx + '" cy="196" rx="20" ry="40" fill="#EEF0F3"/>' + [-22, -11, 0, 11, 22].map(o => '<line x1="' + (cx - 12) + '" y1="' + (196 + o) + '" x2="' + (cx + 12) + '" y2="' + (196 + o) + '" stroke="#D3D7DC" stroke-width="3" stroke-linecap="round"/>').join('')).join('') +
    '<ellipse cx="200" cy="158" rx="50" ry="60" fill="#E3E7EB"/><ellipse cx="200" cy="164" rx="40" ry="50" fill="#C8CFD6"/><ellipse cx="200" cy="190" rx="17" ry="13" fill="#5A6570"/>';

  const kran = () =>
    '<rect x="96" y="138" width="44" height="26" rx="4" fill="#B9C2CC"/>' + [104, 112, 120, 128].map(a => '<line x1="' + a + '" y1="138" x2="' + a + '" y2="164" stroke="#8E99A5" stroke-width="2"/>').join('') +
    '<rect x="134" y="128" width="128" height="46" rx="23" fill="#F1F4F7" stroke="#CDD5DD" stroke-width="2"/><rect x="214" y="150" width="34" height="76" rx="12" fill="#E7ECF1" stroke="#CDD5DD" stroke-width="2"/>' +
    '<rect x="188" y="100" width="18" height="34" rx="4" fill="#D5DCE3"/><rect x="160" y="84" width="96" height="20" rx="10" fill="#2F80C9" transform="rotate(-12 208 94)"/>' +
    '<path d="M231 238 q-9 14 0 20 q9 -6 0 -20z" fill="#4AA3F0"/><path d="M146 138 q40 -6 100 0" stroke="#fff" stroke-width="5" opacity=".8" fill="none"/>';

  const kabel = () => {
    let s = '<circle cx="190" cy="160" r="94" fill="#ECEBE6"/>';
    for (let rr = 40; rr <= 92; rr += 6) s += '<circle cx="190" cy="160" r="' + rr + '" fill="none" stroke="#C6C4BB" stroke-width="1.6"/>';
    return s + '<circle cx="190" cy="160" r="36" fill="#CFC9B8"/><circle cx="190" cy="160" r="28" fill="#B9B29E"/>' +
      '<path d="M270 206 C300 220 312 244 290 252 C270 258 262 240 280 236" stroke="#ECEBE6" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M280 236 l10 -4" stroke="#C77B30" stroke-width="5" stroke-linecap="round"/>' +
      '<rect x="134" y="214" width="112" height="32" rx="8" fill="#1E63C6"/>' + teks(190, 237, '50 m', 18, '#fff');
  };

  const stopKontak = () =>
    '<rect x="124" y="94" width="152" height="152" rx="28" fill="#D6DAE0"/><rect x="124" y="84" width="152" height="152" rx="28" fill="#FAFAFB" stroke="#E0E3E8" stroke-width="2"/>' +
    '<circle cx="200" cy="160" r="54" fill="#EEF0F3" stroke="#D9DDE2" stroke-width="2"/><circle cx="180" cy="160" r="8" fill="#3A3F46"/><circle cx="220" cy="160" r="8" fill="#3A3F46"/>' +
    '<rect x="193" y="108" width="14" height="10" rx="2" fill="#B5BCC5"/><rect x="193" y="202" width="14" height="10" rx="2" fill="#B5BCC5"/><path d="M140 104 q50 -10 110 0" stroke="#fff" stroke-width="5" fill="none"/>';

  const lampu = () =>
    '<circle cx="200" cy="122" r="104" fill="url(#glow)"/>' +
    '<path d="M200 48 C256 48 282 90 276 130 C272 156 252 168 246 190 L154 190 C148 168 128 156 124 130 C118 90 144 48 200 48Z" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="2"/>' +
    '<path d="M160 80 Q150 100 152 128" stroke="#FFF8D6" stroke-width="10" stroke-linecap="round" fill="none"/>' + teks(200, 142, 'LED 12W', 18, '#9AA3AD') +
    '<rect x="156" y="188" width="88" height="20" rx="4" fill="#E9ECEF"/><rect x="164" y="206" width="72" height="36" rx="6" fill="#B9BEC5"/>' +
    [214, 222, 230].map(y => '<line x1="164" y1="' + y + '" x2="236" y2="' + y + '" stroke="#959BA3" stroke-width="2"/>').join('') + '<path d="M178 242 L222 242 L210 256 L190 256Z" fill="#6B7280"/>';

  const paku = (panjang, benih) => {
    const r = acak(benih);
    let s = '<path d="M86 252 Q200 176 314 252Z" fill="#9097A0" opacity=".35"/>';
    for (let i = 0; i < 30; i++) {
      const cx = 104 + r() * 192, cy = 176 + r() * 70, a = r() * Math.PI, dx = Math.cos(a) * panjang / 2, dy = Math.sin(a) * panjang / 2 * 0.6;
      const kx = -Math.sin(a) * 7, ky = Math.cos(a) * 7 * 0.6;
      s += '<line x1="' + n(cx - dx) + '" y1="' + n(cy - dy) + '" x2="' + n(cx + dx) + '" y2="' + n(cy + dy) + '" stroke="#7E858E" stroke-width="5" stroke-linecap="round"/>' +
        '<line x1="' + n(cx - dx) + '" y1="' + n(cy - dy) + '" x2="' + n(cx + dx * 0.7) + '" y2="' + n(cy + dy * 0.7) + '" stroke="#C4CAD1" stroke-width="1.6"/>' +
        '<line x1="' + n(cx - dx - kx) + '" y1="' + n(cy - dy - ky) + '" x2="' + n(cx - dx + kx) + '" y2="' + n(cy - dy + ky) + '" stroke="#5E656D" stroke-width="6" stroke-linecap="round"/>';
    }
    return s + '<rect x="250" y="88" width="76" height="34" rx="8" fill="#37474F"/>' + teks(288, 111, panjang > 60 ? '3 inch' : '2 inch', 15, '#fff');
  };

  const sekrup = () => {
    let s = balok(110, 150, 150, 92, 72, '#C99A5B', '<rect x="122" y="168" width="126" height="56" rx="8" fill="#fff"/>' + teks(185, 194, 'SEKRUP', 20, '#7A5426') + teks(185, 216, '1 inch', 15, '#333', 700));
    [[150, 120, 20], [196, 112, -30], [236, 122, 60], [176, 132, 100]].forEach(([cx, cy, a]) => {
      s += '<g transform="rotate(' + a + ' ' + cx + ' ' + cy + ')"><circle cx="' + (cx - 16) + '" cy="' + cy + '" r="6" fill="#26292E"/><rect x="' + (cx - 14) + '" y="' + (cy - 2.5) + '" width="30" height="5" rx="2" fill="#26292E"/>' +
        [0, 6, 12, 18, 24].map(o => '<line x1="' + (cx - 12 + o) + '" y1="' + (cy - 4) + '" x2="' + (cx - 9 + o) + '" y2="' + (cy + 4) + '" stroke="#5B6068" stroke-width="1.5"/>').join('') + '</g>';
    });
    return s;
  };

  const lembaranAtap = (warna1, warna2, benih, pasir) => {
    const r = acak(benih), N = 12, f = t => [70 + 250 * t, 228 - 30 * t], b = t => [128 + 222 * t, 110 - 32 * t];
    let s = poly([f(0), f(1), [f(1)[0], f(1)[1] + 10], [f(0)[0], f(0)[1] + 10]], sh(warna2, -0.25));
    for (let k = 0; k < N; k++) s += poly([f(k / N), f((k + 1) / N), b((k + 1) / N), b(k / N)], k % 2 ? warna2 : warna1);
    if (pasir) {
      for (let j = 1; j < 5; j++) { const t = j / 5; s += '<line x1="' + n(70 + 58 * t) + '" y1="' + n(228 - 118 * t) + '" x2="' + n(320 + 30 * t) + '" y2="' + n(198 - 120 * t) + '" stroke="' + sh(warna1, -0.35) + '" stroke-width="5"/>'; }
      for (let i = 0; i < 160; i++) { const u = r(), v = r(), px = 70 + 250 * u + 58 * v, py = 228 - 30 * u - 118 * v; s += '<circle cx="' + n(px) + '" cy="' + n(py) + '" r="' + n(0.7 + r()) + '" fill="' + (r() > 0.5 ? '#F2D5B8' : '#5E2318') + '" opacity=".55"/>'; }
    }
    return s;
  };

  const bajaRingan = () => {
    const w = 30, h = 74, t = 4, l = 12, dx = 168, dy = -98, c = '#C5CBD3';
    const bentuk = (ox, oy) => [[0, 0], [w, 0], [w, l], [w - t, l], [w - t, t], [t, t], [t, h - t], [w - t, h - t], [w - t, h - l], [w, h - l], [w, h], [0, h]].map(([a, b]) => [ox + a, oy + b]);
    return [[96, 168], [134, 168], [172, 168], [115, 120]].sort((a, b) => a[1] - b[1]).map(([ox, oy]) =>
      poly(bentuk(ox + dx, oy + dy), sh(c, -0.35)) + poly([[ox, oy], [ox + w, oy], [ox + w + dx, oy + dy], [ox + dx, oy + dy]], sh(c, 0.3)) +
      poly([[ox + w, oy], [ox + w + dx, oy + dy], [ox + w + dx, oy + dy + l], [ox + w, oy + l]], sh(c, -0.12)) +
      poly([[ox + t, oy + t], [ox + t + dx, oy + t + dy], [ox + t + dx, oy + h - t + dy], [ox + t, oy + h - t]], sh(c, -0.45)) + poly(bentuk(ox, oy), c, ' stroke="#8E96A0" stroke-width="1"')
    ).join('') + '<rect x="262" y="206" width="70" height="30" rx="7" fill="#37474F"/>' + teks(297, 227, 'C75', 16, '#fff');
  };

  const cangkul = () =>
    '<line x1="150" y1="104" x2="336" y2="248" stroke="#9A6130" stroke-width="15" stroke-linecap="round"/><line x1="158" y1="100" x2="334" y2="236" stroke="#C88A4C" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
    '<path d="M64 150 L150 86 L174 118 L104 224 Q84 214 64 150Z" fill="#59616B"/><path d="M64 150 Q84 214 104 224" stroke="#D7DCE1" stroke-width="5" fill="none"/>' +
    '<path d="M86 150 L146 106" stroke="#8C949E" stroke-width="5" opacity=".7"/><ellipse cx="160" cy="106" rx="16" ry="12" fill="#3F454C"/>';

  const ember = () => {
    let s = '<path d="M118 102 L282 102 L258 244 Q200 258 142 244Z" fill="#2B2D31"/><path d="M118 102 L282 102 L258 244 Q200 258 142 244Z" fill="url(#sil)"/>';
    [150, 190, 222].forEach(y => { s += '<path d="M' + (118 + (y - 102) * 0.17) + ' ' + y + ' Q200 ' + (y + 10) + ' ' + (282 - (y - 102) * 0.17) + ' ' + y + '" stroke="#44474D" stroke-width="3" fill="none"/>'; });
    return s + '<ellipse cx="200" cy="102" rx="82" ry="17" fill="#3B3E44"/><ellipse cx="200" cy="103" rx="73" ry="12" fill="#151619"/>' +
      '<rect x="104" y="108" width="20" height="26" rx="6" fill="#3B3E44"/><rect x="276" y="108" width="20" height="26" rx="6" fill="#3B3E44"/>';
  };

  const meteran = () => {
    let s = '<rect x="226" y="208" width="118" height="20" fill="#F7D83A" stroke="#C9A80F" stroke-width="1"/>';
    for (let i = 0; i <= 19; i++) s += '<line x1="' + (232 + i * 6) + '" y1="208" x2="' + (232 + i * 6) + '" y2="' + (i % 5 ? 214 : 220) + '" stroke="#333" stroke-width="1.2"/>';
    return s + '<rect x="340" y="202" width="7" height="32" rx="2" fill="#8D949C"/>' +
      '<rect x="104" y="104" width="136" height="136" rx="36" fill="#F5C518"/><path d="M104 150 L104 200 Q104 240 140 240 L200 240 L200 222 L140 222 Q122 222 122 200 L122 150Z" fill="#26292E"/>' +
      '<circle cx="172" cy="170" r="32" fill="#E2AE0B"/><circle cx="172" cy="170" r="8" fill="#9C7A06"/><rect x="204" y="90" width="20" height="28" rx="5" fill="#26292E"/>' +
      '<path d="M120 116 q40 -10 90 0" stroke="#FFE27A" stroke-width="5" fill="none"/>' + teks(172, 226, '5 m', 16, '#fff');
  };

  /** Gambar untuk satu barang demo berdasarkan namanya; '' bila tidak dikenali */
  function gambar(b) {
    const nm = String(b.nama || ''), kg = (nm.match(/(\d+)\s?kg/i) || [])[1];
    const cocok = [
      [/semen putih/i, () => sak('#6F7B88', 'MORTAR', (kg || 25) + ' kg')], [/semen/i, () => sak(/gresik/i.test(nm) ? '#1F63A8' : '#B23A2E', 'SEMEN', (kg || 50) + ' kg')],
      [/perekat/i, () => sak('#2F7D5B', 'PEREKAT', (kg || 40) + ' kg')], [/besi beton/i, () => besi(+((nm.match(/(\d+)\s?mm/i) || [])[1] || 10))], [/kawat/i, kawat], [/wiremesh|wire mesh/i, wiremesh],
      [/^pasir lumajang/i, () => gundukan('#5F5B57', nm)], [/^pasir/i, () => gundukan('#D8B47A', nm)], [/^batu/i, () => gundukan('#8D9298', nm, true)],
      [/bata merah/i, () => bata(nm)], [/hebel/i, hebel], [/triplek/i, triplek], [/papan/i, () => kayu(true)], [/^kayu|kaso/i, () => kayu(false)],
      [/cat tembok.*dulux|dulux/i, () => pail('#6C3FA0', '#4A86E8', 'CAT TEMBOK', '5 kg')], [/cat tembok/i, () => pail('#2E7D4F', '#F4F4EE', 'CAT TEMBOK', '5 kg')],
      [/cat kayu|cat besi/i, () => kaleng('#C9CDD2', '#263238', '#C0392B', 'CAT BESI', '1 kg')], [/thinner/i, () => kaleng('#C9CDD2', '#C62828', '', 'THINNER', '1 liter', true)],
      [/^nat/i, () => kantong('#5C6BC0', 'NAT', '1 kg')], [/granit/i, () => keramik('#A3A8AE', nm, true)], [/keramik/i, () => keramik('#F7F7F5', nm, false)],
      [/pipa.*4"/i, () => pipa(34, '#BCC3CA', 3)], [/pipa/i, () => pipa(20, '#7F8FA0', 4)], [/kloset/i, kloset], [/kran/i, kran],
      [/kabel/i, kabel], [/stop kontak/i, stopKontak], [/lampu/i, lampu],
      [/paku 3/i, () => paku(72, nm)], [/paku/i, () => paku(52, nm)], [/sekrup/i, sekrup],
      [/seng/i, () => lembaranAtap('#DDE2E8', '#A2AAB4', nm)], [/genteng/i, () => lembaranAtap('#A8432F', '#7E2C1E', nm, true)], [/baja ringan/i, bajaRingan],
      [/cangkul/i, cangkul], [/ember/i, ember], [/meteran/i, meteran]
    ].find(([re]) => re.test(nm));
    if (!cocok) return '';
    return 'data:image/svg+xml,' + encodeURIComponent(bungkus(cocok[1](), LATAR[b.kategori] || ['#F3F4F6', '#E2E5EA']));
  }
  const memo = new Map();
  return {
    /** Alamat gambar (data URI SVG) untuk barang demo; hasil disimpan agar tidak digambar ulang */
    buat(b) { const k = b.id + '|' + b.nama; if (!memo.has(k)) memo.set(k, gambar(b)); return memo.get(k); }
  };
})();
window.DemoFoto = DemoFoto;
