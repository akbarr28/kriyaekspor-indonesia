# Penjelasan Lengkap Alur *End-to-End*, Fitur per Aktor, & Mekanisme Aplikasi — KriyaEkspor Indonesia

> **Penyusun:** Mohammad Akbar H. B (`5053241023`)  
> **Mata Kuliah:** Manajemen Proyek Perangkat Lunak (MPPL) — Ir. Suhadi Lili, M.T.I.  
> **Tujuan Dokumen:** Menjadi referensi belajar deskriptif yang menyeluruh mengenai cara kerja aplikasi **KriyaEkspor Indonesia** — mulai dari alur *end-to-end*, rincian setiap fitur pada seluruh 7 peran (+ Sub-peran Inspektur QC), mekanisme *offline-first* & keamanan, hingga cerita data awal (*seed data*) yang ada di dalam aplikasi.

---

## 1. Gambaran Umum & Karakteristik Aplikasi

**KriyaEkspor Indonesia** dibangun sebagai **Progressive Web App (PWA) *Mobile-First & Offline-First*** yang terhubung ke **Backend REST API (Node.js + Express + SQLite)** dan penyimpanan lokal peramban (**IndexedDB melalui `Dexie.js`**).

Secara tampilan dan pengalaman pengguna, aplikasi dirancang dengan palet **Earth-Tone** (*Oyster, Sand, Terracotta, Sage, Truffle, Copper*) yang bersih, kontras nyaman, serta ukuran tombol sentuh minimal 44px agar mudah digunakan oleh perajin pada layar HP Android menengah di bengkel, sekaligus tetap responsif dan informatif saat dibuka melalui laptop oleh Eksportir, Dinas Perindustrian, Lembaga Verifikasi, dan Admin Koperasi.

Prinsip utama yang membedakan KriyaEkspor dari aplikasi pencatatan biasa adalah **Strict Role-Based Access Control (RBAC)** dan **Data Tiering 3-Tier**: setiap akun yang masuk hanya melihat menu, data, dan tombol aksi yang memang menjadi hak dan tanggung jawabnya, sedangkan data sensitif (seperti HPP privat perajin dan *blueprint* desain) dikunci langsung dari sisi *backend server*.

---

## 2. Alur *End-to-End* Aplikasi (Dari Hulu hingga Hilir)

Alur kerja aplikasi mengikuti siklus nyata produksi hingga ekspor furnitur/kerajinan di 3 sentra pilot (**Jepara, Yogyakarta, dan Bali**) dalam **8 tahapan berurutan** yang saling terhubung antar-aktor:

### Tahap 1 — Autentikasi, Pembentukan Hak Akses, & Hidrasi Data Lokal
Pengguna masuk melalui halaman **Masuk ke Portal** menggunakan email dan kata sandi (seluruh akun pilot memakai sandi `kriya123`). *Backend server* memverifikasi kredensial dan mengeluarkan token sesi beserta identitas peran (`role`), organisasi, sentra lokasi, serta tautan `workshop_id` atau `supplier_id` bila relevan. Setelah autentikasi berhasil, aplikasi melakukan **hidrasi data (*snapshot pull*)** dari SQLite ke IndexedDB sesuai cakupan hak akses pengguna tersebut — misalnya data HPP bengkel lain sama sekali tidak pernah dikirim ke perangkat pengguna yang tidak berhak. Menu navigasi bawah (*bottom navigation*) langsung menyesuaikan secara otomatis dengan peran yang sedang masuk.

### Tahap 2 — Persiapan Hulu: Kapasitas Bengkel & Katalog Desain 2-Tingkat
Sebelum transaksi dimulai, dua informasi hulu disiapkan:
1. **Perajin / Bengkel** memperbarui profil dan **sisa kapasitas produksi mingguan** (total kapasitas vs kapasitas terpakai) langsung dari HP. Informasi status kapasitas ini masuk kategori **Tier 1** sehingga dapat dipantau oleh Eksportir, Dinas, dan Admin Koperasi untuk mencegah *overbooking*.
2. **Desainer** mengunggah rancangan produk ke **Katalog Desain 2-Tingkat**. Informasi promosi (judul, kategori, asal sentra, ringkasan publik, dimensi umum, dan *thumbnail*) bersifat terbuka, sedangkan rincian konstruksi teknis, spesifikasi kadar air, *joinery*, *finishing*, catatan rahasia, dan berkas CAD/gambar kerja dikunci pada **Tier 2 (`RESTRICTED`)** (kecuali desain bersama konsorsium yang sengaja diberi status `OPEN`).

### Tahap 3 — Pembuatan RFQ, Spesifikasi Terversi, & Izin Akses Desain (IP)
**Eksportir / Pembeli** memilih desain dan bengkel yang masih memiliki sisa slot kapasitas, lalu membuat **Permintaan Penawaran (RFQ) / Pesanan Baru** lengkap dengan nama pembeli luar negeri, negara tujuan, jumlah unit, nilai kesepakatan, target tanggal kirim, estimasi hari pengeringan kayu, dan spesifikasi awal (`v1`).
* Jika ada perubahan permintaan dari pembeli luar negeri (misalnya penambahan *felt-pad* anti-gores pada kaki kursi), Eksportir menerbitkan **revisi spesifikasi (`v2`, `v3`, dst.)** yang tercatat pada riwayat perubahan (*change log*) dan menunggu persetujuan eksplisit dari Perajin agar tidak ada salah paham spesifikasi.
* Apabila Eksportir atau Perajin membutuhkan gambar kerja penuh dari desain berstatus `RESTRICTED`, mereka mengajukan **Permintaan Izin Akses (*Access Grant*)** beserta tujuan penggunaannya. **Desainer** meninjau permintaan tersebut dan dapat memilih **Setujui**, **Tolak**, atau **Cabut Izin (*Revoke*)**. Begitu disetujui, *blueprint* terbuka dalam kanvas khusus ber-***Dynamic Watermark*** (mencetak kode watermark, nama pengakses, peran, dan waktu akses) serta otomatis tercatat di **Log Akses IP**.

### Tahap 4 — Pencatatan *Batch* Bahan Baku, Hash SHA-256, Inklusi, & Verifikasi Hukum
**Pemasok Bahan** (atau Perajin penerima bahan) mendaftarkan pasokan kayu/rotan/bambu **per *batch*** ke bengkel penerima dan melampirkan berkas dokumen asal bahan (seperti SVLK/S-LK, SKSHHK, atau NAKR).
* Saat berkas dipilih, aplikasi langsung menghitung **sidik jari digital SHA-256** menggunakan *Web Crypto API* (dan diverifikasi ulang di server) untuk menjamin berkas tidak diubah-ubah serta **mendeteksi duplikasi dokumen** jika file yang sama pernah dipakai pada *batch* lain.
* **Jalur Inklusif Pemasok Kecil:** Jika pemasok skala kecil baru memiliki dokumen parsial (misalnya baru punya NAKR, belum memiliki DKP), sistem **tidak memblokirnya**. *Batch* tetap diterima dengan status **`TERVERIFIKASI_BERTAHAP`** dan terhubung ke **Klinik Dokumen Dinas Perindustrian** dengan masa tenggang (*grace period*) yang jelas. **Dinas** mendampingi pemasok hingga berkas kurangnya selesai dilengkapi, lalu *batch* naik ke antrean verifikasi resmi.
* **Jalur Verifikasi Hukum Resmi:** Untuk *batch* berstatus **`MENUNGGU_VERIFIKASI`**, hanya **Lembaga Verifikasi (`VERIFIER`)** yang berwenang memeriksa dokumen, memverifikasi integritas hash, dan menetapkan keputusan hukum resmi: **`SAH`**, **`REVISI`**, atau **`DITOLAK`** beserta catatan auditor. Keputusan final bersifat ***immutable*** (terkunci) dan terekam pada tabel `verification_records` serta `audit_logs`.

### Tahap 5 — Eksekusi Produksi, Bagi Kerja, Operasi *Offline*, & Brankas HPP Privat
Setelah pesanan berstatus `PENAWARAN`, **Perajin** dapat memilih **Terima**, **Negosiasi** (dengan catatan), atau **Tolak**. Untuk pesanan bervolume besar yang melampaui kapasitas satu bengkel, **Admin Koperasi** menjalankan **Pembagian Kerja (*Work Allocation*)** dengan memecah jumlah unit ke beberapa bengkel sesuai sisa kapasitasnya.
* Selama pengerjaan, Perajin memajukan pesanan melewati **5 tahap progres terstruktur**: `DITERIMA` → `BAHAN_SIAP` → `PRODUKSI` → `PENGERINGAN` → `SIAP_QC`.
* Seluruh pencatatan lapangan (respon pesanan, progres produksi, *self-check* QC, kapasitas bengkel, dan HPP) tetap bekerja penuh saat **internet terputus (*Offline-First*)**; perubahan masuk ke antrean **`sync_queue`** di IndexedDB dan otomatis dikirim ke server begitu sinyal kembali.
* Secara paralel, Perajin dapat membuka **Brankas HPP Privat (Tier 3)** untuk memasukkan biaya bahan, biaya tenaga kerja, biaya *overhead*, dan pendapatan pesanan guna menghitung laba bersih dan persentase margin bersih bengkelnya secara otomatis. Data ini 100% terisolasi hanya untuk pemilik bengkel tersebut.

### Tahap 6 — Pemeriksaan Mutu (QC) Digital Dua Lapis & Siklus *Rework*
Begitu pesanan mencapai status `SIAP_QC`, pemeriksaan kualitas dilakukan melalui ***Checklist* QC Digital** yang memeriksa 4 parameter utama: **presisi dimensi**, **kadar air kayu (dalam %)**, **kualitas *finishing***, dan **kesesuaian spesifikasi**, dilengkapi unggahan **foto bukti** (bisa diisi *offline*).
* Perajin dapat melakukan ***self-check* internal** untuk memastikan barang benar-benar siap, sementara **Admin Koperasi / Inspektur QC** melakukan **inspeksi resmi (*append-only*)**.
* Jika salah satu parameter gagal (misalnya kadar air kayu masih 14,8% padahal batas maksimal 12%), status pesanan berubah menjadi **`REWORK`** dan riwayat kegagalan pertama (`attempt_no = 1`) **tetap tersimpan permanen**. Setelah bengkel melakukan pengeringan tambahan dan mengajukan ulang, inspeksi ke-2 (`attempt_no = 2`) dicatat sebagai baris baru hingga lolos (**`LULUS_QC`**). Dengan cara ini, perhitungan *First-Pass Yield* tetap jujur dan tidak bisa dimanipulasi.

### Tahap 7 — Konsolidasi Kontainer & Ekspor *Manifest CSV*
Pesanan yang telah berstatus **`LULUS_QC`** dan didukung *batch* bahan legal siap digabungkan oleh **Admin Koperasi** melalui fitur **Konsolidasi Pengiriman**. Admin memilih sentra asal (*origin hub*), tipe kontainer (misalnya *Kontainer 20ft FCL Tanjung Emas*), tanggal keberangkatan, dan mencentang pesanan-pesanan yang siap dimuat bersama.
* Status konsolidasi bergerak dari `TERJADWAL` → `MUAT` → `BERANGKAT`. Saat konsolidasi berstatus `BERANGKAT`, seluruh pesanan di dalamnya otomatis diperbarui menjadi **`TERKIRIM`** dan *lead time* aktualnya tercatat.
* Admin dapat mengunduh **Manifest CSV** yang berisi daftar kode konsolidasi, pesanan, pembeli, negara tujuan, bengkel, kode *batch* legal, dan jumlah unit sebagai dokumen operasional pengiriman.

### Tahap 8 — Evaluasi 6 Indikator MOV, Ekspor Terbuka, & Audit Log
Pada tahap tata kelola, **Dinas Perindustrian, Lembaga Verifikasi, dan Admin Koperasi** membuka **Dashboard 6 KPI MOV** yang menghitung realisasi operasional secara langsung (*live*) terhadap *baseline*, ambang kelayakan **70%**, dan target penuh 100% (dapat difilter untuk *Semua Wilayah*, *Jepara*, *Yogyakarta*, atau *Bali*).
* Indikator **Margin Bersih Perajin** dihitung dari **agregat anonim** sehingga tidak pernah membocorkan rincian HPP bengkel mana pun.
* Laporan dapat diunduh kapan saja dalam format **JSON** dan **CSV** standar terbuka (dengan penanda eksplisit `TIER_3_PRIVATE_HPP_EXCLUDED`).
* Seluruh kejadian penting lintas aktor tercatat secara kronologis di **Audit Log** yang dapat dicari dan difilter berdasarkan kategori (`IP`, `VERIF`, `OPS`, `SYNC`).

---

## 3. Penjelasan Fitur Setiap Aktor (7 Peran + Sub-Peran Inspektur QC)

Berikut rincian lengkap fitur yang dimiliki setiap aktor di aplikasi, lengkap dengan akun pilot, menu yang terlihat, fungsi masing-masing fitur, dan batasan aksesnya.

---

### Aktor 1: Perajin / Bengkel
* **Akun Pilot:**
  * `bambang@kriyaekspor.id` / `kriya123` — **Pak Bambang**, Pemilik *CV Jati Indah Jepara* (Sentra Jepara)
  * `sari@kriyaekspor.id` / `kriya123` — **Ibu Sari**, Pemilik *Sanggar Rotan Krebet* (Sentra Yogyakarta)
* **Menu Navigasi Bawah (5 Tab):** `Beranda` · `Pesanan` · `Bahan` · `Desain` · `Bengkel & HPP`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Ringkasan Bengkel (`Beranda`):**
   Menampilkan 4 kartu metrik khusus bengkel sendiri — jumlah pesanan aktif (beserta pengingat jumlah penawaran masuk & siap QC), jumlah *batch* bahan, rasio kapasitas terpakai/mingguan (`32/40`), dan rata-rata margin bersih privat bengkel (`16,8%`). Juga menyediakan *banner* status *offline* dan tombol aksi cepat menuju *Checklist QC* atau *Brankas HPP*.
2. **Manajemen Pesanan & 5 Tahap Progres (`Pesanan` → subtab `Daftar Pesanan`):**
   * Melihat pesanan yang masuk ke bengkelnya, mencari berdasarkan kode/pembeli, dan menyaring status.
   * **Merespons RFQ (`PENAWARAN` / `NEGOSIASI`):** Tombol *Terima Pesanan*, *Negosiasi* (dengan catatan), atau *Tolak*.
   * **Persetujuan Spesifikasi Terversi:** Melihat riwayat perubahan spesifikasi (`v1, v2...`) dari Eksportir dan klik **Setujui Revisi Spesifikasi** sebelum memproduksi perubahan.
   * **Pembaruan Progres 5 Tahap:** Memajukan status produksi satu ketukan (`DITERIMA` → `BAHAN_SIAP` → `PRODUKSI` → `PENGERINGAN` → `SIAP_QC`, atau dari `REWORK` → `SIAP_QC`), berjalan baik *online* maupun *offline*.
3. **Checklist Self-Check QC Internal (`Pesanan` → subtab `QC`):**
   Mengisi *checklist* pengecekan mutu mandiri (dimensi, kadar air %, *finishing*, kesesuaian spesifikasi, catatan, dan foto bukti) untuk pesanan yang siap QC. Mendukung penyimpanan *offline* di bengkel.
4. **Pemantauan Pembagian Kerja (`Pesanan` → subtab `Alokasi`):**
   Melihat jatah pembagian unit dari pesanan kolektif yang dialokasikan Admin Koperasi ke bengkelnya (misalnya 25 unit dari total 45 unit pada `ORD-2026-005`) dan memperbarui status progres alokasinya.
5. **Pencatatan & Pemantauan *Batch* Bahan (`Bahan`):**
   Melihat status legalitas bahan yang diterima bengkelnya (`SAH`, `TERVERIFIKASI_BERTAHAP`, `MENUNGGU_VERIFIKASI`) serta dapat ikut mencatat *batch* bahan baru lengkap dengan unggah dokumen & kalkulasi SHA-256 (termasuk saat *offline*).
6. **Katalog Desain & Permintaan Izin Blueprint (`Desain`):**
   Melihat katalog produk 2-tingkat, mengajukan izin akses (*Access Grant*) untuk desain `RESTRICTED`, dan membuka *blueprint* ber-*Dynamic Watermark* pada desain yang sudah disetujui Desainer (contoh: Pak Bambang sudah memiliki izin `WM-JPR-001A` untuk *Jepara Nordic Teak Dining Chair*).
7. **Brankas HPP & Kalkulator Margin Privat Tier-3 (`Bengkel & HPP` → subtab `HPP Privat`):**
   Fitur eksklusif khusus Perajin untuk mencatat dan menyunting **biaya bahan, upah tenaga kerja, biaya *overhead*, pendapatan, dan catatan internal** per pesanan. Sistem langsung menghitung **Total HPP, Laba Bersih, dan Margin Bersih (%)** secara *real-time*, menampilkan ringkasan keuangan total bengkel, dan mendukung simpan *offline*.
8. **Pengelolaan Profil & Kapasitas Bengkel (`Bengkel & HPP` → subtab `Bengkel`):**
   Menyunting profil dan **sisa kapasitas mingguan** khusus milik bengkelnya sendiri (bengkel lain hanya tampil *read-only*).
9. **Antrean Sinkronisasi *Offline* (`Bengkel & HPP` → subtab `Sync Offline`):**
   Memantau status transaksi lokal (`PENDING`, `SYNCED`, `CONFLICT`), memicu sinkronisasi manual, atau menyelesaikan konflik jika terjadi bentrokan versi data.
* **Batasan Keamanan:** Tidak bisa melihat HPP bengkel lain, tidak bisa mengesahkan legalitas *batch*, tidak bisa membuat konsolidasi kontainer, dan tidak bisa mengakses Dashboard MOV maupun Audit Log sistem.

---

### Aktor 2: Desainer
* **Akun Pilot:** `raka@kriyaekspor.id` / `kriya123` — **Raka Pratama**, Lead Product Designer *Studio Desain Kriya Nusantara* (Sentra Yogyakarta)
* **Menu Navigasi Bawah (3 Tab):** `Beranda` · `Desain` · `Log Akses IP`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Ringkasan Karya & Permintaan Izin (`Beranda`):**
   Menampilkan jumlah karya desain yang dimiliki (termasuk berapa yang berstatus `RESTRICTED`), jumlah permintaan izin akses yang menunggu persetujuan (`REQUESTED`), serta jumlah izin aktif (`APPROVED`).
2. **Manajemen Katalog Desain 2-Tingkat (`Desain`):**
   * **Buat & Sunting Desain Baru:** Mengisi metadata publik (judul, kategori, sentra asal, ringkasan publik, dimensi umum, *thumbnail*), memilih tingkat akses (`RESTRICTED` atau `OPEN`), serta mengisi **spesifikasi *blueprint* rahasia** (grade kayu, batas kadar air maksimal, detail *joinery*, jenis *finishing*, toleransi milimeter, nama berkas CAD, catatan rahasia produksi, dan unggahan file *blueprint*).
   * **Pratinjau Penuh Pemilik Hak Cipta:** Sebagai pemilik karya, Desainer selalu dapat membuka detail teknis penuh karyanya sendiri.
3. **Persetujuan & Pencabutan Izin Akses IP (*Access Grant*, di tab `Desain`):**
   Meninjau setiap permintaan akses yang diajukan oleh Eksportir atau Perajin (terlihat nama pemohon, peran, dan alasan permohonan), lalu mengambil keputusan **Setujui** (sistem otomatis menerbitkan kode *watermark* unik dan masa berlaku izin), **Tolak**, atau **Cabut Izin (*Revoke*)** sewaktu-waktu bila kerja sama berakhir.
4. **Log Akses IP Khusus Desainer (`Log Akses IP`):**
   Menampilkan jejak audit seluruh aktivitas yang berkaitan dengan kekayaan intelektual desainnya: pembuatan/pembaruan desain, permintaan akses, persetujuan/penolakan/pencabutan izin, hingga setiap kali *blueprint* dibuka atau diunduh lengkap dengan identitas pengakses dan stempel waktunya.
* **Batasan Keamanan:** Tidak memiliki akses ke tab Pesanan, Bahan/Legalitas, Bengkel, HPP Privat, Konsolidasi, maupun Dashboard MOV.

---

### Aktor 3: Pemasok Bahan (Skala Kecil / Kayu Rakyat)
* **Akun Pilot:** `hadi@kriyaekspor.id` / `kriya123` — **Pak Hadi**, *Kelompok Tani Kayu Muria* (Sentra Jepara)
* **Menu Navigasi Bawah (3 Tab):** `Beranda` · `Bahan` · `Sync Offline`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Status Pasokan & Pembinaan (`Beranda`):**
   Menampilkan ringkasan jumlah *batch* yang sudah dipasok, berapa yang berstatus `SAH` maupun `TERVERIFIKASI_BERTAHAP`, serta status pendampingan **Klinik Dokumen Dinas** (termasuk tenggat masa tenggang dan jadwal klinik berikutnya).
2. **Registrasi *Batch* Asal Bahan & SHA-256 (`Bahan` → subtab `Daftar Batch`):**
   * Mencatat *batch* pasokan baru (memilih pemasok, bengkel penerima, jenis material, volume dalam m³, serta mengunggah dokumen pendukung).
   * **Hitung SHA-256 Otomatis & Deteksi Duplikasi:** Saat berkas dipilih, sistem langsung menampilkan nilai hash SHA-256 64 karakter dan memperingatkan/memblokir bila dokumen yang sama persis terdeteksi pernah digunakan pada *batch* lain.
   * **Opsi Dokumen Parsial (Inklusif):** Pemasok kecil dapat mencentang *"Dokumen masih parsial (ikut pembinaan bertahap)"* sehingga *batch* langsung masuk dengan status **`TERVERIFIKASI_BERTAHAP`**, bukan ditolak mentah-mentah.
   * **Revisi Dokumen *Batch*:** Jika *batch* mendapat catatan `REVISI` dari Lembaga Verifikasi atau dokumen kekurangannya sudah terbit, Pemasok dapat mengunggah ulang dokumen perbaikan pada *batch* tersebut.
3. **Pemantauan Klinik Dokumen (`Bahan` → subtab `Klinik Dokumen`):**
   Melihat daftar dokumen yang sudah lengkap (misalnya *KTP & Surat Keterangan Desa*, *NAKR*), dokumen yang masih perlu dilengkapi (misalnya *Deklarasi Kesesuaian Pemasok / DKP*), tanggal jadwal klinik berikutnya, dan batas masa tenggang (*grace period*).
4. **Antrean Sinkronisasi *Offline* (`Sync Offline`):**
   Memungkinkan pencatatan *batch* dan perhitungan hash SHA-256 langsung dari area gudang kayu/hutan rakyat yang minim sinyal, lalu menyinkronkannya ke server saat koneksi tersedia.
* **Batasan Keamanan:** Tidak dapat melihat Pesanan/harga beli ekspor, Desain, HPP Privat bengkel, Dashboard MOV, maupun melakukan pengesahan legalitas `SAH`.

---

### Aktor 4: Eksportir / Pembeli
* **Akun Pilot:** `dian@kriyaekspor.id` / `kriya123` — **Dian Kusuma**, Export Sourcing Manager *PT Nusantara Exportindo* (Sentra Jepara)
* **Menu Navigasi Bawah (5 Tab):** `Beranda` · `Pesanan` · `Bahan` · `Desain` · `Bengkel`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Pemantauan Sumber Pasokan Ekspor (`Beranda`):**
   Menampilkan ringkasan seluruh pesanan ekspor aktif lintas sentra, pesanan yang siap kirim (`LULUS_QC` / `TERKIRIM`), serta kesiapan legalitas *batch* bahan.
2. **Pembuatan RFQ & Manajemen Spesifikasi Terversi (`Pesanan`):**
   * **Buat Pesanan (RFQ) Baru:** Menentukan nama pembeli luar negeri, negara tujuan, status pembeli baru 12 bulan terakhir, memilih desain, bengkel utama, *batch* bahan, jumlah unit, nilai kesepakatan (Rp), target tanggal kirim, dan ringkasan spesifikasi `v1`.
   * **Penerbitan Revisi Spesifikasi (`v2`, `v3`, ...):** Menambahkan perubahan spesifikasi teknis pada pesanan aktif yang tercatat rapi bersama status apakah sudah disetujui Perajin.
   * **Pemantauan *Read-Only* Progres & Status QC:** Melihat secara transparan posisi pesanan (`PENAWARAN` hingga `TERKIRIM`), riwayat hasil QC, dan waktu *lead time* tanpa bisa mengubah status produksi secara sepihak.
3. **Pemantauan Status Legalitas Bahan (`Bahan` — *Read-Only*):**
   Mengecek lencana status legalitas setiap *batch* (`SAH`, `TERVERIFIKASI_BERTAHAP`, `MENUNGGU_VERIFIKASI`), nama pemasok, sidik jari SHA-256, dan catatan resmi dari Lembaga Verifikasi sebagai dasar kepatuhan pembeli luar negeri.
4. **Eksplorasi Katalog Desain & Pembukaan Blueprint Ber-Watermark (`Desain`):**
   Melihat seluruh katalog desain, menyaring berdasarkan kategori/sentra, mengajukan **Izin Akses** untuk desain `RESTRICTED`, dan membuka pratinjau *blueprint* penuh yang telah ditempeli ***Dynamic Watermark*** setelah disetujui Desainer.
5. **Portal Kapasitas Bengkel *Read-Only* (`Bengkel`):**
   Melihat profil, spesialisasi, lokasi sentra, status aktif 30 hari, serta sisa kapasitas mingguan seluruh bengkel untuk memilih mitra produksi. **Tidak ada menu HPP maupun angka biaya produksi bengkel di seluruh akun Eksportir (*Zero HPP Leak*).**
* **Batasan Keamanan:** Tidak memiliki akses Brankas HPP Tier 3, tidak bisa memverifikasi *batch*, tidak bisa mengisi QC, tidak bisa mengelola Klinik Dokumen, serta tidak mengakses Audit Log/Sync internal.

---

### Aktor 5: Lembaga Verifikasi (`VERIFIER`)
* **Akun Pilot:** `ratna@kriyaekspor.id` / `kriya123` — **Ibu Ratna**, Auditor Legalitas Senior *Lembaga Verifikasi Legalitas Kayu (LVLK)* (Sentra Jepara)
* **Menu Navigasi Bawah (3 Tab):** `Beranda` · `Verifikasi` · `MOV & Audit`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Antrean Verifikasi Legalitas (`Beranda`):**
   Menyoroti langsung jumlah *batch* yang sedang **`MENUNGGU_VERIFIKASI`**, jumlah *batch* yang sudah disahkan `SAH`, dan total catatan keputusan verifikasi resmi yang pernah diterbitkan.
2. **Panel Verifikasi Hukum Eksklusif (`Verifikasi`):**
   * Meninjau seluruh *batch* bahan baku beserta informasi pemasok, skala pemasok, bengkel penerima, pratinjau dokumen bukti, dan hash **SHA-256**.
   * **Keputusan Eksklusif (`SAH` / `REVISI` / `DITOLAK`):** Satu-satunya peran dalam sistem yang memiliki form & tombol keputusan hukum resmi disertai catatan auditor.
   * **Sifat *Immutable*:** Begitu *batch* disahkan final (`SAH` atau `DITOLAK`), statusnya terkunci di server (`409 Conflict` bila dicoba diubah ulang) dan riwayat keputusan dicatat permanen pada `verification_records` & `audit_logs`.
3. **Dashboard 6 KPI MOV (`MOV & Audit` → subtab `Dashboard MOV`):**
   Memantau indikator kepatuhan legalitas bahan (`Batch bukti asal bahan valid %`) dan indikator MOV lainnya lintas sentra serta mengekspor laporan JSON/CSV.
4. **Audit Log Sistem (`MOV & Audit` → subtab `Audit Log`):**
   Memantau jejak audit verifikasi, deteksi duplikasi hash yang diblokir, dan revisi dokumen *batch*.
* **Batasan Keamanan:** Independen dari transaksi komersial — tidak bisa membuat/mengubah pesanan, tidak bisa menyentuh desain, tidak bisa menyunting bengkel, dan tidak pernah melihat HPP privat perajin.

---

### Aktor 6: Dinas Perindustrian (`DINAS`)
* **Akun Pilot:** `hendra@kriyaekspor.id` / `kriya123` — **Pak Hendra**, Kepala Bidang IKM & Fasilitasi Ekspor *Dinas Perindustrian Jateng–DIY* (Sentra Yogyakarta)
* **Menu Navigasi Bawah (3 Tab):** `Beranda` · `Klinik & Bahan` · `MOV & Audit`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Pengawasan Inklusi & Kepatuhan (`Beranda`):**
   Menampilkan ringkasan jumlah pemasok kecil yang sedang dalam pembinaan Dinas, *batch* berstatus `TERVERIFIKASI_BERTAHAP`, serta capaian *batch* `SAH` lintas sentra.
2. **Manajemen Klinik Dokumen Pemasok Kecil (`Klinik & Bahan` → subtab `Klinik Dokumen`):**
   * Melihat profil seluruh pemasok (skala `KECIL` dan `BESAR`), daftar dokumen yang sudah lengkap, dan daftar dokumen yang masih kurang.
   * **Mendaftarkan Pemasok Kecil Baru** ke dalam program pembinaan.
   * **Memperbarui Status Pembinaan & Kelengkapan Dokumen:** Memperbarui tanggal jadwal klinik, menyesuaikan masa tenggang (*grace period*), menandai dokumen yang telah dilengkapi, dan mengubah status pemasok dari `PEMBINAAN_DINAS` menjadi `LENGKAP` (yang membantu *batch* bertahap naik ke antrean verifikasi LVLK).
3. **Pemantauan *Batch* Bahan (`Klinik & Bahan` → subtab `Daftar Batch`):**
   Melihat daftar seluruh *batch* bahan baku lintas sentra secara *read-only* untuk memetakan wilayah mana yang paling membutuhkan dukungan klinik dokumen.
4. **Dashboard 6 Indikator MOV & Ekspor Terbuka (`MOV & Audit` → subtab `Dashboard MOV`):**
   * Melihat perbandingan *Baseline*, Ambang Minimum **70%**, Target Penuh **100%**, dan Realisasi aktual saat ini untuk seluruh **6 indikator MOV** lengkap dengan *progress bar* dan penghitung berapa indikator yang telah lolos ambang 70%.
   * Menyaring data per wilayah (*Semua Wilayah, Jepara, Yogyakarta, Bali*).
   * Mengunduh data terbuka via tombol **Ekspor JSON** dan **Ekspor CSV** (bebas *vendor lock-in* dan otomatis mengecualikan HPP privat).
5. **Direktori Bengkel & Audit Log (`MOV & Audit` → subtab `Bengkel` & `Audit Log`):**
   Memantau daftar bengkel aktif 30 hari di 3 sentra (secara *read-only*) dan memeriksa log audit tata kelola.
* **Batasan Keamanan:** Tidak bisa menyunting transaksi pesanan/QC, tidak bisa mengambil alih wewenang pengesahan `SAH` dari Lembaga Verifikasi, dan tidak pernah melihat rincian HPP privat per bengkel (hanya agregat margin anonim di Dashboard MOV).

---

### Aktor 7: Admin / Operator Koperasi (+ Sub-peran Inspektur QC)
* **Akun Pilot:** `nisa@kriyaekspor.id` / `kriya123` — **Mbak Nisa**, Koordinator Operasi & Data Steward *Koperasi KriyaEkspor Indonesia* (Sentra Jepara)
* **Menu Navigasi Bawah (5 Tab):** `Beranda` · `Pesanan` · `Bahan` · `Desain` · `Tata Kelola`

#### Rincian Fitur & Penjelasannya:
1. **Beranda Pusat Operasi Koperasi (`Beranda`):**
   Menyajikan ringkasan lintas sentra (pesanan aktif, antrean siap QC, *batch* legal, bengkel aktif) serta status sinkronisasi *offline* lapangan.
2. **Koordinasi Pesanan & Sub-peran Inspektur QC (`Pesanan` → 4 Subtab Lengkap):**
   * **`Daftar Pesanan`:** Memantau seluruh pesanan di 3 sentra, membuat pesanan bila diperlukan sebagai fasilitator koperasi, dan memantau progres produksi.
   * **`QC` (Inspeksi Resmi *Append-Only*):** Melakukan **inspeksi mutu resmi** terhadap pesanan berstatus `SIAP_QC` atau `REWORK` (memeriksa dimensi, mencatat pembacaan kadar air %, *finishing*, kesesuaian spesifikasi, foto bukti, dan catatan inspektur). Setiap inspeksi tercatat permanen (*append-only*) sehingga menjadi dasar perhitungan *First-Pass Yield* yang objektif.
   * **`Alokasi` (Pembagian Kerja Antar-Bengkel):** Memecah pesanan bervolume besar (contoh: `ORD-2026-005`, 45 kursi) ke beberapa bengkel sesuai sisa kapasitasnya dan memantau status pengerjaan tiap bagian.
   * **`Konsolidasi` (Konsolidasi Kontainer & Manifest CSV):** Membuat jadwal pengiriman kontainer gabungan dari pesanan-pesanan yang sudah `LULUS_QC`, memajukan status kontainer (`TERJADWAL` → `MUAT` → `BERANGKAT`), serta mengunduh **Manifest CSV**.
3. **Koordinasi Bahan & Klinik (`Bahan` — *Read-Only* + Pantau Klinik):**
   Memantau status legalitas *batch* bahan dan jadwal Klinik Dokumen pemasok agar pasokan ke bengkel tidak terhambat — namun **tidak memiliki tombol pengesahan legalitas `SAH`/`DITOLAK`** (tetap eksklusif milik `VERIFIER`).
4. **Katalog Desain Ringkas (`Desain`):**
   Melihat daftar katalog desain yang tersedia di konsorsium (untuk desain `RESTRICTED`, *blueprint* penuh tetap terkunci tanpa izin Desainer).
5. **Pusat Tata Kelola (`Tata Kelola` → 4 Subtab):**
   * **`Dashboard MOV`:** Memantau 6 indikator MOV lintas sentra + Ekspor JSON/CSV (margin tampil sebagai agregat anonim).
   * **`Bengkel`:** Mendaftarkan bengkel pilot baru (*Create*) dan membantu pembaruan profil/kapasitas bengkel bila dibutuhkan.
   * **`Sync Offline`:** Memantau dan mengelola antrean sinkronisasi lapangan bila Admin/Inspektur QC melakukan inspeksi di bengkel tanpa sinyal.
   * **`Audit Log`:** Memantau seluruh log aktivitas sistem lintas kategori (`ALL`, `IP`, `VERIF`, `OPS`, `SYNC`) dengan kotak pencarian.
* **Batasan Keamanan:** Bahkan sebagai Admin Koperasi, Mbak Nisa **tetap diblokir dari Brankas HPP Privat Tier-3** dan **tidak dapat melangkahi kewenangan hukum Lembaga Verifikasi**.

---

## 4. Penjelasan Mekanisme Teknis Penting Lainnya

### A. Cara Kerja Mode *Offline-First* & Resolusi Konflik
1. **Deteksi Jaringan Real-Time:** Aplikasi memantau `navigator.onLine` sekaligus keterjangkauan server backend. Indikator di bagian atas (*header*) otomatis berubah dari **Terhubung** menjadi **Offline** apabila sinyal terputus.
2. **Pola *Outbox* (`sync_queue`):** Untuk peran lapangan (`PERAJIN`, `PEMASOK`, `ADMIN`), setiap kali menyimpan perubahan saat *offline*, data langsung diperbarui di IndexedDB lokal (<300 ms) sehingga layar tetap responsif, sekaligus dicatat sebagai entri `PENDING` di `sync_queue` lengkap dengan `id` UUID (*idempotency key*) dan `base_version`.
3. **Sinkronisasi Otomatis & Manual:** Begitu browser mendeteksi sinyal kembali (*event* `online`) atau pengguna menekan tombol **Sinkronkan**, *Sync Manager* mendorong antrean ke endpoint `/api/sync` lalu menarik pembaruan terbaru (*snapshot pull*) dari server.
4. **4 Aturan Penanganan Konflik:**
   * ***Idempotency Key* (`mutation_id`):** Server mencatat setiap mutasi yang sukses pada tabel `sync_mutations`; kiriman ulang akibat sinyal putus-nyambung otomatis dikenali sehingga tidak membuat data ganda.
   * ***Append-Only*:** Inspeksi QC dan Audit Log selalu ditambahkan sebagai catatan baru.
   * ***Authority Wins*:** Keputusan resmi Lembaga Verifikasi tidak pernah bisa ditimpa oleh perubahan lokal klien.
   * ***Optimistic Locking* (`version`) & `CONFLICT_REVIEW`:** Jika versi data di server ternyata sudah lebih baru dibanding `base_version` milik klien, item ditandai sebagai `CONFLICT` agar pengguna bisa memilih secara sadar di tab *Sync Offline*: **Gunakan Data Server** atau **Kirim Ulang Perubahan Lokal** (*zero data loss*).

### B. Ringkasan Matriks Keamanan 3-Tier & RBAC
* **Tier 1 (Terbuka Terkendali):** Kapasitas bengkel, metadata katalog, status progres pesanan, hasil QC, dan lencana legalitas *batch*.
* **Tier 2 (*Controlled IP*):** *Blueprint* desain penuh. Terkunci di belakang persetujuan Desainer, tidak pernah di-*cache* *offline*, dirender bersama ***Dynamic Watermark*** (nama, peran, kode unik, waktu), dan setiap akses dicatat pada `audit_logs`.
* **Tier 3 (*Strictly Private*):** Brankas HPP & margin bengkel. Server hanya mengembalikan data HPP untuk `workshop_id` milik akun `PERAJIN` yang bersangkutan (mengembalikan **`403 Forbidden`** untuk peran atau bengkel lain), dibersihkan dari perangkat saat *logout*, dan pada Dashboard MOV hanya disajikan sebagai nilai **agregat anonim** (dengan prinsip *k-anonymity* `k ≥ 5` bengkel).

### C. Keterbukaan Data & Anti *Vendor Lock-in*
Seluruh tumpukan teknologi aplikasi menggunakan komponen **100% *open-source*** (React, TypeScript, Vite, Tailwind, Dexie.js, Node.js, Express, SQLite/PostgreSQL). Selain itu, pengguna tata kelola dapat mengekspor data operasional kapan saja dalam format **JSON**, **CSV**, dan **Manifest CSV**, serta sistem menyediakan dokumentasi kontrak API terbuka (**`API_CONTRACT.md`** / spesifikasi REST OpenAPI 3.0) untuk integrasi lanjutan pada Fase 2.

---

## 5. Cerita Data Awal (*Seed Data*) yang Sudah Siap di Aplikasi

Agar saat presentasi kamu langsung hafal konteks setiap kode yang muncul di layar, berikut ringkasan data awal realistis yang sudah ditanam di database server (`server/seed.ts`):

* **6 Bengkel di 3 Sentra:**
  * *Jepara:* **CV Jati Indah Jepara** (Pak Bambang, kapasitas 32/40), **Bengkel Ukir Kartini** (Pak Slamet, 18/25).
  * *Yogyakarta:* **Sanggar Rotan Krebet** (Ibu Sari, 44/60), **Kriya Bambu Bantul** (Mas Agung, 20/45).
  * *Bali:* **Ubud Suar Living** (Bli Made, 16/20), **Gianyar Teak Craft** (Bli Wayan, 8/30 — berstatus belum aktif 30 hari untuk memicu indikator MOV adopsi).
* **4 Karya Desain (Milik Raka Pratama):**
  * `dsn-001` **Jepara Nordic Teak Dining Chair** (`RESTRICTED` — Pak Bambang sudah punya izin `WM-JPR-001A`).
  * `dsn-002` **Krebet Woven Rattan Pendant Lamp** (`RESTRICTED` — Ibu Sari sudah punya izin `WM-YGY-002B`).
  * `dsn-003` **Ubud Live-Edge Suar Dining Table** (`RESTRICTED` — belum ada izin untuk Eksportir, ideal untuk demo alur pengajuan & persetujuan izin IP!).
  * `dsn-004` **Bantul Minimalist Bamboo Serving Tray** (`OPEN` — desain publik terbuka koperasi).
* **4 Pemasok & 5 *Batch* Bahan Baku:**
  * `BCH-2026-001` (Kayu Jati Perhutani — PT Kayu Jati Lestari, `BESAR`) → **`SAH`** (diverifikasi Ibu Ratna).
  * `BCH-2026-002` (Kayu Suar Slab — CV Bali Suar Timber, `BESAR`) → **`SAH`**.
  * `BCH-2026-003` (Kayu Jati Rakyat — Kelompok Tani Kayu Muria, `KECIL`) → **`TERVERIFIKASI_BERTAHAP`** (dalam pembinaan Klinik Dinas, tenggat 15 Mar 2027).
  * `BCH-2026-004` (Kayu Jati Kiln-Dried — PT Kayu Jati Lestari, `BESAR`) → **`MENUNGGU_VERIFIKASI`** (siap disahkan oleh Ibu Ratna saat demo!).
  * `BCH-2026-005` (Rotan Manau & Pitrit — Koperasi Rotan Mandiri DIY, `KECIL`) → **`SAH`**.
* **7 Pesanan Ekspor (`ORD-2026-001` s.d. `ORD-2026-007`):**
  * `ORD-2026-001` (*Nordic Home Living GmbH*, Jerman, 36 kursi jati, spesifikasi `v2`) → **`TERKIRIM`** (masuk konsolidasi `KSL-2026-001`, punya catatan HPP Pak Bambang dengan margin **16,8%**).
  * `ORD-2026-002` (*Atelier Soleil Paris*, Prancis, 80 lampu rotan) → **`LULUS_QC`** (siap dikonsolidasi, punya HPP Ibu Sari margin **18,9%**).
  * `ORD-2026-003` (*Kyoto Natural Living Co.*, Jepang, 12 meja suar) → **`LULUS_QC`** (punya 2 riwayat QC: ke-1 gagal kadar air 14,8%, ke-2 lolos 11,5% — bukti *append-only*!).
  * `ORD-2026-004` (*Dutch Craft Collective B.V.*, Belanda, 24 kursi jati) → **`SIAP_QC`** (siap diinspeksi QC saat demo!).
  * `ORD-2026-005` (*Melbourne Coastal Furnishings*, Australia, 45 kursi jati) → **`PENGERINGAN`** (memiliki **Pembagian Kerja**: 25 unit ke CV Jati Indah Jepara + 20 unit ke Bengkel Ukir Kartini).
  * `ORD-2026-006` (*Boho Living UK Ltd.*, Inggris, 120 nampan bambu) → **`PRODUKSI`**.
  * `ORD-2026-007` (*Oslo Timber Studio AS*, Norwegia, 18 kursi jati) → **`PENAWARAN`** (siap diterima/dinegosiasikan Pak Bambang saat demo *offline*!).
