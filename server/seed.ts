import { hashPassword, sqlite } from './db';

export function seedServerDatabaseIfEmpty(): void {
  const row = sqlite.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (row && row.cnt > 0) return;

  const now = '2026-12-16T08:00:00.000Z';
  const defaultPassHash = hashPassword('kriya123');

  const insertUser = sqlite.prepare(`
    INSERT INTO users (id, email, password_hash, name, title, organization, role, location, workshop_id, supplier_id, avatar_initials, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const users = [
    ['usr-perajin-1', 'bambang@kriyaekspor.id', defaultPassHash, 'Pak Bambang', 'Pemilik Bengkel', 'CV Jati Indah Jepara', 'PERAJIN', 'Jepara', 'ws-jepara-1', null, 'PB', now],
    ['usr-perajin-2', 'sari@kriyaekspor.id', defaultPassHash, 'Ibu Sari', 'Pemilik Bengkel', 'Sanggar Rotan Krebet', 'PERAJIN', 'Yogyakarta', 'ws-jogja-1', null, 'IS', now],
    ['usr-desainer-1', 'raka@kriyaekspor.id', defaultPassHash, 'Raka Pratama', 'Lead Product Designer', 'Studio Desain Kriya Nusantara', 'DESAINER', 'Yogyakarta', null, null, 'RP', now],
    ['usr-pemasok-1', 'hadi@kriyaekspor.id', defaultPassHash, 'Pak Hadi', 'Pemasok Kayu Rakyat (Skala Kecil)', 'Kelompok Tani Kayu Muria', 'PEMASOK', 'Jepara', null, 'sup-kecil-1', 'PH', now],
    ['usr-eksportir-1', 'dian@kriyaekspor.id', defaultPassHash, 'Dian Kusuma', 'Export Sourcing Manager', 'PT Nusantara Exportindo', 'EKSPORTIR', 'Jepara', null, null, 'DK', now],
    ['usr-verifier-1', 'ratna@kriyaekspor.id', defaultPassHash, 'Ibu Ratna', 'Auditor Legalitas Senior', 'Lembaga Verifikasi Legalitas Kayu (LVLK)', 'VERIFIER', 'Jepara', null, null, 'IR', now],
    ['usr-dinas-1', 'hendra@kriyaekspor.id', defaultPassHash, 'Pak Hendra', 'Kepala Bidang IKM & Fasilitasi Ekspor', 'Dinas Perindustrian Jateng–DIY', 'DINAS', 'Yogyakarta', null, null, 'HD', now],
    ['usr-admin-1', 'nisa@kriyaekspor.id', defaultPassHash, 'Mbak Nisa', 'Koordinator Operasi & Data Steward', 'Koperasi KriyaEkspor Indonesia', 'ADMIN', 'Jepara', null, null, 'MN', now],
  ];
  for (const u of users) insertUser.run(...u);

  const insertWorkshop = sqlite.prepare(`
    INSERT INTO workshops (id, name, owner_name, location, specialty, weekly_capacity_units, used_capacity_units, is_active_30d, has_new_buyer_12m, version, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const workshops = [
    ['ws-jepara-1', 'CV Jati Indah Jepara', 'Pak Bambang', 'Jepara', 'Kursi & Meja Makan Kayu Jati Solid', 40, 32, 1, 1, '2026-12-15T14:20:00.000Z'],
    ['ws-jepara-2', 'Bengkel Ukir Kartini', 'Pak Slamet', 'Jepara', 'Ukiran Relief & Frame Jati Ekspor', 25, 18, 1, 0, '2026-12-14T10:15:00.000Z'],
    ['ws-jogja-1', 'Sanggar Rotan Krebet', 'Ibu Sari', 'Yogyakarta', 'Lampu Gantung & Anyaman Rotan Alami', 60, 44, 1, 1, '2026-12-15T09:00:00.000Z'],
    ['ws-jogja-2', 'Kriya Bambu Bantul', 'Mas Agung', 'Yogyakarta', 'Aksesori Meja & Dekorasi Bambu', 45, 20, 1, 0, '2026-12-12T16:45:00.000Z'],
    ['ws-bali-1', 'Ubud Suar Living', 'Bli Made', 'Bali', 'Meja Kayu Suar (Trembesi) Live-Edge', 20, 16, 1, 0, '2026-12-15T11:30:00.000Z'],
    ['ws-bali-2', 'Gianyar Teak Craft', 'Bli Wayan', 'Bali', 'Stool & Bench Jati Minimalis', 30, 8, 0, 0, '2026-11-01T08:00:00.000Z'],
  ];
  for (const w of workshops) insertWorkshop.run(...w);

  const insertDesign = sqlite.prepare(`
    INSERT INTO designs (id, designer_id, designer_name, title, category, location_origin, public_summary, dimensions_public, access_level, thumbnail_url, blueprint_url, blueprint_specs_json, version, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  const designs = [
    [
      'dsn-001',
      'usr-desainer-1',
      'Raka Pratama',
      'Jepara Nordic Teak Dining Chair',
      'Kursi Jati',
      'Jepara',
      'Kursi makan minimalis berbahan kayu jati Grade-A dengan sandaran melengkung ergonomis untuk pasar Skandinavia.',
      '54 × 52 × 79 cm',
      'RESTRICTED',
      null,
      null,
      JSON.stringify({
        wood_grade: 'Jati Perhutani Grade A (Kiln Dried)',
        moisture_max_pct: 12,
        joinery_detail: 'Mortise & Tenon 18mm + Dowel tersembunyi sudut 102°',
        finish_coat: 'Water-based Matte Teak Oil (VOC < 50g/L, EU REACH)',
        tolerance_mm: 1.0,
        cad_filename: 'KE-DSN001-NordicChair-v2.dxf',
        secret_notes: 'Radius lengkung sandaran R=415mm; jig khusus Jepara kode J-14.',
      }),
      '2026-09-10T08:00:00.000Z',
      '2026-09-10T08:00:00.000Z',
    ],
    [
      'dsn-002',
      'usr-desainer-1',
      'Raka Pratama',
      'Krebet Woven Rattan Pendant Lamp',
      'Lampu Rotan',
      'Yogyakarta',
      'Kap lampu gantung anyaman rotan alami diameter 45cm dengan pola kisi cahaya hangat untuk kafe & hotel Eropa.',
      'Ø 45 × 38 cm',
      'RESTRICTED',
      null,
      null,
      JSON.stringify({
        wood_grade: 'Rotan Manau & Pitrit 3mm Grade Ekspor',
        moisture_max_pct: 14,
        joinery_detail: 'Anyaman 3-lapis simpul ganda + ring baja anti-karat Ø 12cm',
        finish_coat: 'Anti-jamur Borax-free + Clear Water-based Sealer',
        tolerance_mm: 2.5,
        cad_filename: 'KE-DSN002-KrebetLamp-v1.pdf',
        secret_notes: 'Kunci anyaman di baris ke-7 dan ke-14 agar tidak melorot saat lembap.',
      }),
      '2026-09-18T08:00:00.000Z',
      '2026-09-18T08:00:00.000Z',
    ],
    [
      'dsn-003',
      'usr-desainer-1',
      'Raka Pratama',
      'Ubud Live-Edge Suar Dining Table',
      'Meja Suar',
      'Bali',
      'Meja makan kayu suar utuh 220cm mempertahankan lekuk alami tepi kayu dengan kaki besi powder-coated.',
      '220 × 95 × 76 cm',
      'RESTRICTED',
      null,
      null,
      JSON.stringify({
        wood_grade: 'Suar (Albizia saman) Slab Utuh Tebal 7cm',
        moisture_max_pct: 12,
        joinery_detail: 'Butterfly key kayu jati 4 titik + C-channel baja bawah meja',
        finish_coat: 'Natural Matte Polyurethane 3 lapis (Anti-gores)',
        tolerance_mm: 2.0,
        cad_filename: 'KE-DSN003-UbudSuarTable-v3.dwg',
        secret_notes: 'Wajib pengeringan oven 14 hari + aklimatisasi 48 jam sebelum amplas akhir.',
      }),
      '2026-10-02T08:00:00.000Z',
      '2026-10-02T08:00:00.000Z',
    ],
    [
      'dsn-004',
      'usr-desainer-1',
      'Raka Pratama',
      'Bantul Minimalist Bamboo Serving Tray',
      'Set Ruang Makan',
      'Yogyakarta',
      'Nampan saji bambu laminasi desain terbuka (Open Catalog) untuk promosi bersama koperasi.',
      '42 × 28 × 4 cm',
      'OPEN',
      null,
      null,
      JSON.stringify({
        wood_grade: 'Bambu Petung Laminasi Food-Grade',
        moisture_max_pct: 11,
        joinery_detail: 'Finger-joint sudut 45° lem D3 water-resistant',
        finish_coat: 'Beeswax & Mineral Oil Food-Safe',
        tolerance_mm: 1.0,
        cad_filename: 'KE-DSN004-OpenTray-v1.pdf',
        secret_notes: 'Desain publik milik konsorsium untuk onboarding bengkel baru.',
      }),
      '2026-10-12T08:00:00.000Z',
      '2026-10-12T08:00:00.000Z',
    ],
  ];
  for (const d of designs) insertDesign.run(...d);

  const insertGrant = sqlite.prepare(`
    INSERT INTO design_access_grants (id, design_id, requester_id, requester_name, requester_role, purpose, status, watermark_code, approved_by, expires_at, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertGrant.run('grt-001', 'dsn-001', 'usr-perajin-1', 'Pak Bambang (CV Jati Indah Jepara)', 'PERAJIN', 'Produksi pesanan ekspor ORD-2026-001 & ORD-2026-004', 'APPROVED', 'WM-JPR-001A', 'Raka Pratama', '2027-03-31', '2026-11-05T09:00:00.000Z', '2026-11-05T11:30:00.000Z');
  insertGrant.run('grt-002', 'dsn-002', 'usr-perajin-2', 'Ibu Sari (Sanggar Rotan Krebet)', 'PERAJIN', 'Produksi pesanan lampu rotan ORD-2026-002', 'APPROVED', 'WM-YGY-002B', 'Raka Pratama', '2027-03-31', '2026-11-08T08:30:00.000Z', '2026-11-08T10:00:00.000Z');

  const insertSupplier = sqlite.prepare(`
    INSERT INTO suppliers (id, name, scale, location, material_focus, coaching_status, grace_period_until, next_clinic_date, docs_completed_json, docs_missing_json, version, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const suppliers = [
    ['sup-besar-1', 'PT Kayu Jati Lestari (TPT-KB)', 'BESAR', 'Jepara', 'Kayu Jati Perhutani & SVLK Penuh', 'LENGKAP', null, null, JSON.stringify(['Sertifikat SVLK / S-LK', 'SKSHHK', 'Nota Angkutan']), JSON.stringify([]), now],
    ['sup-kecil-1', 'Kelompok Tani Kayu Muria', 'KECIL', 'Jepara', 'Kayu Jati Rakyat Hutan Desa', 'PEMBINAAN_DINAS', '2027-03-15', '2026-12-22', JSON.stringify(['KTP & Surat Keterangan Desa', 'Nota Angkutan Kayu Rakyat (NAKR)']), JSON.stringify(['Deklarasi Kesesuaian Pemasok (DKP)']), now],
    ['sup-kecil-2', 'Koperasi Rotan Mandiri DIY', 'KECIL', 'Yogyakarta', 'Rotan Alam & Bambu Petung', 'PEMBINAAN_DINAS', '2027-03-30', '2026-12-24', JSON.stringify(['Nota Pembelian Petani', 'Surat Asal Komoditas']), JSON.stringify(['Registrasi IKM Dinas']), now],
    ['sup-besar-2', 'CV Bali Suar Timber', 'BESAR', 'Bali', 'Kayu Suar (Trembesi) Legal', 'LENGKAP', null, null, JSON.stringify(['S-LK Aktif', 'Nota Angkutan Kayu Bulat']), JSON.stringify([]), now],
  ];
  for (const s of suppliers) insertSupplier.run(...s);

  const insertBatch = sqlite.prepare(`
    INSERT INTO material_batches (id, batch_code, supplier_id, supplier_name, supplier_scale, workshop_id, workshop_name, location, material_type, volume_m3, doc_filename, doc_file_url, doc_sha256_hash, is_partial_doc, verification_status, verifier_notes, verified_by, verified_at, version, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);
  const batches = [
    ['bch-001', 'BCH-2026-001', 'sup-besar-1', 'PT Kayu Jati Lestari (TPT-KB)', 'BESAR', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 'Kayu Jati Perhutani Grade A', 6.5, 'SVLK-JPR-2026-001.pdf', null, 'a3f19c8e4b2d7105f8c9a12e6d4b3019f7e8a2c4b6d8e0f1a2b3c4d5e6f70819', 0, 'SAH', 'Dokumen S-LK dan SKSHHK valid sesuai registrasi LVLK.', 'Ibu Ratna (LVLK)', '2026-11-12T10:15:00.000Z', '2026-11-10T08:00:00.000Z', '2026-11-12T10:15:00.000Z'],
    ['bch-002', 'BCH-2026-002', 'sup-besar-2', 'CV Bali Suar Timber', 'BESAR', 'ws-bali-1', 'Ubud Suar Living', 'Bali', 'Kayu Suar Slab 7cm', 4.2, 'SLK-BLI-2026-002.pdf', null, '7b4e2d901c5f8a3e6b1d4c7f9a2e5b8d0c3f6a9e2b5d8c1f4a7e0b3d6c9f2a51', 0, 'SAH', 'Asal kayu suar terverifikasi sah untuk ekspor Uni Eropa.', 'Ibu Ratna (LVLK)', '2026-11-18T13:40:00.000Z', '2026-11-16T09:20:00.000Z', '2026-11-18T13:40:00.000Z'],
    ['bch-003', 'BCH-2026-003', 'sup-kecil-1', 'Kelompok Tani Kayu Muria', 'KECIL', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 'Kayu Jati Rakyat Hutan Desa', 3.0, 'NAKR-MURIA-003.jpg', null, 'c9e41b7a2f6d083e5a9c1b4d7f2e8a0c3b6d9f1e4a7c0b3d6f9e2a5c8b1d4e70', 1, 'TERVERIFIKASI_BERTAHAP', 'Dokumen NAKR tersedia; melengkapi DKP pada Klinik Dokumen Dinas (tenggat 15 Mar 2027).', null, null, '2026-12-02T07:45:00.000Z', '2026-12-02T07:45:00.000Z'],
    ['bch-004', 'BCH-2026-004', 'sup-besar-1', 'PT Kayu Jati Lestari (TPT-KB)', 'BESAR', 'ws-jepara-2', 'Bengkel Ukir Kartini', 'Jepara', 'Kayu Jati Kiln-Dried 12%', 5.0, 'SVLK-JPR-2026-004.pdf', null, '1d8f3a6c9e2b5d0a4f7c1e8b3a6d9f2c5e0b4a7d1f8c3e6b9a2d5f0c4e7b1a83', 0, 'MENUNGGU_VERIFIKASI', null, null, null, '2026-12-14T11:10:00.000Z', '2026-12-14T11:10:00.000Z'],
    ['bch-005', 'BCH-2026-005', 'sup-kecil-2', 'Koperasi Rotan Mandiri DIY', 'KECIL', 'ws-jogja-1', 'Sanggar Rotan Krebet', 'Yogyakarta', 'Rotan Manau & Pitrit Alami', 1.8, 'SURAT-ROTAN-DIY-005.pdf', null, '5f2a8c4e0b6d9a1f3c7e5b2d8a4f0c6e9b1d3a7f5c2e8b4d0a6f9c1e3b7d5a29', 0, 'SAH', 'Surat asal komoditas rotan & nota petani diverifikasi sah.', 'Ibu Ratna (LVLK)', '2026-12-04T15:00:00.000Z', '2026-12-01T10:00:00.000Z', '2026-12-04T15:00:00.000Z'],
  ];
  for (const b of batches) insertBatch.run(...b);

  const insertVerif = sqlite.prepare(`
    INSERT INTO verification_records (id, batch_id, batch_code, verifier_id, verifier_name, decision, notes, verified_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertVerif.run('vrf-001', 'bch-001', 'BCH-2026-001', 'usr-verifier-1', 'Ibu Ratna (LVLK)', 'SAH', 'Dokumen S-LK dan SKSHHK valid sesuai registrasi LVLK.', '2026-11-12T10:15:00.000Z');
  insertVerif.run('vrf-002', 'bch-002', 'BCH-2026-002', 'usr-verifier-1', 'Ibu Ratna (LVLK)', 'SAH', 'Asal kayu suar terverifikasi sah untuk ekspor Uni Eropa.', '2026-11-18T13:40:00.000Z');
  insertVerif.run('vrf-003', 'bch-005', 'BCH-2026-005', 'usr-verifier-1', 'Ibu Ratna (LVLK)', 'SAH', 'Surat asal komoditas rotan & nota petani diverifikasi sah.', '2026-12-04T15:00:00.000Z');

  const insertOrder = sqlite.prepare(`
    INSERT INTO orders (id, order_code, exporter_id, exporter_name, buyer_name, buyer_country, is_new_buyer_12m, design_id, design_title, primary_workshop_id, primary_workshop_name, location, batch_id, batch_code, consolidation_id, quantity, spec_version, spec_revisions_json, agreed_price_total, negotiation_notes, status, drying_days_required, lead_time_days, ordered_at, target_ship_date, shipped_at, version, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  const orders = [
    ['ord-001', 'ORD-2026-001', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Nordic Home Living GmbH', 'Jerman', 1, 'dsn-001', 'Jepara Nordic Teak Dining Chair', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 'bch-001', 'BCH-2026-001', 'ksl-001', 36, 2, JSON.stringify([{ version_no: 1, change_summary: 'Spesifikasi awal 36 kursi jati finishing matte oil.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-11-12T11:00:00.000Z' }, { version_no: 2, change_summary: 'Penambahan felt-pad anti gores pada 4 kaki kursi sesuai permintaan buyer Jerman.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-11-15T14:20:00.000Z' }]), 61200000, null, 'TERKIRIM', 12, 31, '2026-11-12', '2026-12-14', '2026-12-13', '2026-12-13T16:00:00.000Z'],
    ['ord-002', 'ORD-2026-002', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Atelier Soleil Paris', 'Prancis', 1, 'dsn-002', 'Krebet Woven Rattan Pendant Lamp', 'ws-jogja-1', 'Sanggar Rotan Krebet', 'Yogyakarta', 'bch-005', 'BCH-2026-005', null, 80, 1, JSON.stringify([{ version_no: 1, change_summary: '80 unit kap lampu rotan Ø 45cm + fitting kabel linen EU.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-11-22T09:30:00.000Z' }]), 36000000, null, 'LULUS_QC', 7, 26, '2026-11-22', '2026-12-20', null, '2026-12-15T15:10:00.000Z'],
    ['ord-003', 'ORD-2026-003', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Kyoto Natural Living Co.', 'Jepang', 0, 'dsn-003', 'Ubud Live-Edge Suar Dining Table', 'ws-bali-1', 'Ubud Suar Living', 'Bali', 'bch-002', 'BCH-2026-002', null, 12, 1, JSON.stringify([{ version_no: 1, change_summary: '12 meja suar 220cm kadar air ≤12% dengan butterfly key jati.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-11-19T10:00:00.000Z' }]), 90000000, null, 'LULUS_QC', 14, 34, '2026-11-19', '2026-12-24', null, '2026-12-15T12:00:00.000Z'],
    ['ord-004', 'ORD-2026-004', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Dutch Craft Collective B.V.', 'Belanda', 1, 'dsn-001', 'Jepara Nordic Teak Dining Chair', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 'bch-001', 'BCH-2026-001', null, 24, 1, JSON.stringify([{ version_no: 1, change_summary: '24 unit kursi Nordic Teak untuk pengiriman Januari.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-11-25T08:00:00.000Z' }]), 42000000, null, 'SIAP_QC', 12, 28, '2026-11-25', '2026-12-26', null, '2026-12-16T08:15:00.000Z'],
    ['ord-005', 'ORD-2026-005', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Melbourne Coastal Furnishings', 'Australia', 0, 'dsn-001', 'Jepara Nordic Teak Dining Chair', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 'bch-003', 'BCH-2026-003', null, 45, 1, JSON.stringify([{ version_no: 1, change_summary: 'Pesanan volume besar 45 kursi jati (dibagi ke 2 bengkel Jepara).', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-12-05T09:00:00.000Z' }]), 76500000, null, 'PENGERINGAN', 14, 33, '2026-12-05', '2027-01-08', null, '2026-12-15T17:00:00.000Z'],
    ['ord-006', 'ORD-2026-006', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Boho Living UK Ltd.', 'Inggris', 0, 'dsn-004', 'Bantul Minimalist Bamboo Serving Tray', 'ws-jogja-2', 'Kriya Bambu Bantul', 'Yogyakarta', 'bch-005', 'BCH-2026-005', null, 120, 1, JSON.stringify([{ version_no: 1, change_summary: '120 nampan bambu food-safe kemasan karton daur ulang.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: true, created_at: '2026-12-08T10:30:00.000Z' }]), 21600000, null, 'PRODUKSI', 5, 24, '2026-12-08', '2027-01-04', null, '2026-12-15T10:30:00.000Z'],
    ['ord-007', 'ORD-2026-007', 'usr-eksportir-1', 'PT Nusantara Exportindo', 'Oslo Timber Studio AS', 'Norwegia', 1, 'dsn-001', 'Jepara Nordic Teak Dining Chair', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 'bch-001', 'BCH-2026-001', null, 18, 1, JSON.stringify([{ version_no: 1, change_summary: 'Permintaan penawaran 18 unit kursi jati untuk showroom Oslo.', changed_by: 'Dian Kusuma (EKSPORTIR)', artisan_approved: false, created_at: '2026-12-16T09:00:00.000Z' }]), 31500000, null, 'PENAWARAN', 12, 30, '2026-12-16', '2027-01-15', null, '2026-12-16T09:00:00.000Z'],
  ];
  for (const o of orders) insertOrder.run(...o);

  const insertAlloc = sqlite.prepare(`
    INSERT INTO work_allocations (id, order_id, workshop_id, workshop_name, location, allocated_qty, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAlloc.run('alc-001', 'ord-005', 'ws-jepara-1', 'CV Jati Indah Jepara', 'Jepara', 25, 'PROSES', now);
  insertAlloc.run('alc-002', 'ord-005', 'ws-jepara-2', 'Bengkel Ukir Kartini', 'Jepara', 20, 'PROSES', now);

  const insertQc = sqlite.prepare(`
    INSERT INTO qc_inspections (id, order_id, order_code, workshop_id, location, attempt_no, check_dimension, check_moisture_ok, moisture_reading_pct, check_finishing, check_spec_match, passed, notes, photo_url, inspector_id, inspector_name, inspected_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertQc.run('qc-001', 'ord-001', 'ORD-2026-001', 'ws-jepara-1', 'Jepara', 1, 1, 1, 11.2, 1, 1, 1, 'Dimensi presisi toleransi <1mm, kadar air 11.2%, felt-pad terpasang rapi.', null, 'usr-perajin-1', 'Pak Bambang', '2026-12-10T10:30:00.000Z');
  insertQc.run('qc-002', 'ord-002', 'ORD-2026-002', 'ws-jogja-1', 'Yogyakarta', 1, 1, 1, 13.1, 1, 1, 1, 'Anyaman simetris, ring anti-karat kuat, bebas jamur.', null, 'usr-perajin-2', 'Ibu Sari', '2026-12-14T14:00:00.000Z');
  insertQc.run('qc-003', 'ord-003', 'ORD-2026-003', 'ws-bali-1', 'Bali', 1, 1, 0, 14.8, 1, 1, 0, 'Kadar air masih 14.8% (batas maksimal 12%). Perlu tambahan oven 3 hari.', null, 'usr-admin-1', 'Mbak Nisa (QC Koperasi)', '2026-12-11T09:00:00.000Z');
  insertQc.run('qc-004', 'ord-003', 'ORD-2026-003', 'ws-bali-1', 'Bali', 2, 1, 1, 11.5, 1, 1, 1, 'Re-inspeksi lolos: kadar air turun menjadi 11.5%, finishing matte rata.', null, 'usr-admin-1', 'Mbak Nisa (QC Koperasi)', '2026-12-15T11:45:00.000Z');

  sqlite
    .prepare(
      `INSERT INTO shipment_consolidations (id, consolidation_code, origin_hub, container_type, order_ids_json, total_units, departure_date, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run('ksl-001', 'KSL-2026-001', 'Jepara', 'Kontainer 20ft FCL (Tanjung Emas)', JSON.stringify(['ord-001']), 36, '2026-12-13', 'BERANGKAT', 'Mbak Nisa (Admin Koperasi)', '2026-12-12T08:00:00.000Z', '2026-12-13T16:00:00.000Z');

  const insertCost = sqlite.prepare(`
    INSERT INTO workshop_private_costs (id, workshop_id, order_id, order_code, material_cost, labor_cost, overhead_cost, revenue_received, net_margin_pct, notes, version, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  insertCost.run('hpp-001', 'ws-jepara-1', 'ord-001', 'ORD-2026-001', 28500000, 17400000, 5020000, 61200000, 16.8, 'Termasuk biaya kiln-dry 12 hari & felt-pad.', '2026-12-13T18:00:00.000Z');
  insertCost.run('hpp-002', 'ws-jogja-1', 'ord-002', 'ORD-2026-002', 14200000, 11800000, 3200000, 36000000, 18.9, 'Anyaman lembur 4 perajin.', '2026-12-15T16:00:00.000Z');
  insertCost.run('hpp-003', 'ws-bali-1', 'ord-003', 'ORD-2026-003', 44000000, 21500000, 9600000, 90000000, 16.6, 'Tambahan oven 3 hari pasca QC pertama.', '2026-12-15T14:30:00.000Z');

  const insertAudit = sqlite.prepare(`
    INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, target_entity, target_id, summary, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const audits = [
    ['aud-001', 'usr-desainer-1', 'Raka Pratama', 'DESAINER', 'APPROVE_DESIGN_GRANT', 'designs', 'dsn-001', 'Menyetujui akses berkas penuh Jepara Nordic Teak Dining Chair untuk Pak Bambang (WM-JPR-001A).', '2026-11-05T11:30:00.000Z'],
    ['aud-002', 'usr-verifier-1', 'Ibu Ratna', 'VERIFIER', 'VERIFY_BATCH', 'material_batches', 'BCH-2026-001', 'Keputusan resmi Lembaga Verifikasi: SAH untuk batch kayu jati BCH-2026-001.', '2026-11-12T10:15:00.000Z'],
    ['aud-003', 'usr-eksportir-1', 'Dian Kusuma', 'EKSPORTIR', 'UPDATE_SPEC', 'orders', 'ORD-2026-001', 'Menerbitkan spesifikasi v2 (penambahan felt-pad pada kaki kursi).', '2026-11-15T14:20:00.000Z'],
    ['aud-004', 'usr-perajin-1', 'Pak Bambang', 'PERAJIN', 'APPROVE_SPEC', 'orders', 'ORD-2026-001', 'Menyetujui revisi spesifikasi v2 untuk pesanan ORD-2026-001.', '2026-11-15T15:05:00.000Z'],
    ['aud-005', 'usr-pemasok-1', 'Pak Hadi', 'PEMASOK', 'CREATE_BATCH_HASH', 'material_batches', 'BCH-2026-003', 'Mencatat batch kayu rakyat BCH-2026-003 dengan status TERVERIFIKASI_BERTAHAP (Masa Pembinaan Dinas).', '2026-12-02T07:45:00.000Z'],
    ['aud-006', 'usr-perajin-1', 'Pak Bambang', 'PERAJIN', 'QC_SUBMIT', 'qc_inspections', 'ORD-2026-001', 'Lulus inspeksi mutu pertama (kadar air 11.2%, dimensi & finishing memenuhi standar).', '2026-12-10T10:30:00.000Z'],
  ];
  for (const a of audits) insertAudit.run(...a);
}
