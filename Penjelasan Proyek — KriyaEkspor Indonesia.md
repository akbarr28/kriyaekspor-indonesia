# Materi Pemahaman & Penjelasan Lengkap Proyek — KriyaEkspor Indonesia

> **Penyusun:** Mohammad Akbar H. B (`5053241023`)  
> **Mata Kuliah:** Manajemen Proyek Perangkat Lunak (MPPL) — Ir. Suhadi Lili, M.T.I.  
> **Cakupan:** Penjelasan deskriptif utuh mengenai konteks proyek, permasalahan bisnis, perubahan proses bisnis (*sebelum vs sesudah*), dasar-dasar rumusan **Dokumen Project Plan** & **Dokumen System Design**, serta penjelasan fitur dan alur setiap aktor pada aplikasi **KriyaEkspor Indonesia**.

---

## 1. Proyek Aplikasinya Tentang Apa?

**KriyaEkspor Indonesia** adalah proyek transformasi digital sekaligus aplikasi **Progressive Web App (PWA) *Mobile-First & Offline-First*** yang dibangun untuk konsorsium koperasi perajin, Dinas Perindustrian, dan eksportir di industri kerajinan dan furnitur berorientasi ekspor.

Secara skala, ekosistem ini menaungi **1.200 bengkel perajin** di seluruh jaringan konsorsium, **40 pemasok bahan baku** (kayu jati, kayu suar, rotan, bambu), dan **60 pembeli/eksportir global**. Pada **Fase 1 (Pilot)**, implementasi difokuskan pada **3 sentra utama dengan ±180 bengkel pilot**, yaitu **Jepara** (furnitur kayu jati), **Yogyakarta** (anyaman rotan & kerajinan bambu), dan **Bali** (furnitur kayu suar *live-edge*).

Inti dari aplikasi ini bukan sekadar aplikasi pencatatan atau *e-commerce* biasa, melainkan **platform koordinasi rantai pasok dan penengah kepercayaan (*trust enabler*)**. Aplikasi menghubungkan 7 peran utama sekaligus — **Perajin/Bengkel, Desainer, Pemasok Bahan, Eksportir/Pembeli, Lembaga Verifikasi, Dinas Perindustrian, dan Admin Koperasi (beserta sub-peran Inspektur QC)** — dalam satu alur kerja ekspor yang transparan di permukaan, namun tetap melindungi data rahasia dan wewenang hukum masing-masing pihak.

---

## 2. Permasalahan Bisnis yang Berusaha Diselesaikan

Mengacu pada **Marchewka (2015) Bab 1**, tantangan di KriyaEkspor Indonesia bersifat **sosio-teknis** — artinya masalahnya bukan sekadar "belum punya aplikasi", melainkan gabungan antara lemahnya kinerja operasional, konflik kepentingan sosial antar-aktor, dan kendala infrastruktur lapangan.

### A. Masalah Kinerja Operasional (*Baseline* Sebelum Proyek)
Sebelum adanya sistem, daya saing ekspor perajin tertahan oleh enam kondisi berikut:
1. **Waktu pemenuhan pesanan (*lead time*) sangat lama (45 hari):** Koordinasi kapasitas, revisi spesifikasi, dan pengiriman masih manual sehingga pesanan sering molor.
2. **Tingkat lolos inspeksi mutu pertama (*First-Pass Yield*) rendah (68%):** Banyak produk harus diperbaiki ulang (*rework*) karena standar kualitas (seperti kadar air kayu dan dimensi) tidak terdokumentasi sejak awal.
3. **Bukti asal bahan baku yang valid baru 65%:** Pasar ekspor (terutama Eropa dan Jepang) menuntut bukti legalitas bahan (seperti SVLK/VLK), namun pencatatan dokumen masih manual dan rawan tidak lengkap atau diduplikasi.
4. **Margin bersih perajin tipis (12%):** Rantai koordinasi tidak efisien, biaya kirim tinggi karena kirim terpisah, dan perajin jarang memiliki catatan kalkulasi HPP yang rapi.
5. **Akses ke pembeli baru rendah (15%):** Eksportir baru ragu masuk karena tidak ada kejelasan kapasitas bengkel, kualitas produk, maupun legalitas bahan.
6. **Adopsi digital perajin sangat rendah (baru 30% aktif rutin):** Perajin memakai HP Android kelas menengah di bengkel dengan **sinyal internet yang sering terputus**, sehingga aplikasi berbasis web biasa sulit dipakai sehari-hari.

### B. Masalah Sosial & Krisis Kepercayaan (*Trust*) Antar-Aktor
Di balik masalah operasional tersebut, ada **benturan kepentingan** yang membuat para aktor enggan bergabung ke sistem digital biasa:
* **Perajin / Bengkel** takut jika data biaya produksi (HPP: biaya bahan, upah, *overhead*) tercatat di sistem, eksportir atau koperasi akan mengintipnya lalu menekan harga beli.
* **Desainer** takut file rancangan teknis (*blueprint*/CAD) yang diunggah ke sistem akan dicuri dan diproduksi diam-diam oleh pihak lain tanpa izin dan royalti.
* **Pemasok Bahan Skala Kecil** khawatir langsung tersingkir atau diblokir otomatis oleh sistem jika dokumen legalitasnya belum selengkap perusahaan kayu besar.
* **Lembaga Verifikasi (LVLK)** menjaga prinsip bahwa keabsahan hukum legalitas kayu adalah kewenangan independen lembaga — tidak boleh diambil alih oleh koperasi atau disahkan otomatis oleh perangkat lunak.
* **Eksportir / Pembeli** membutuhkan transparansi penuh atas sisa kapasitas bengkel, progres produksi, hasil QC, dan status legalitas agar berani menempatkan pesanan ekspor.
* **Dinas Perindustrian & Konsorsium** membutuhkan bukti dampak nyata (bukan sekadar laporan seremonial) serta takut terjebak ketergantungan vendor (*vendor lock-in*).

---

## 3. Keadaan Sebelum vs Sesudah Ada Aplikasi dalam Proses Bisnisnya

Untuk memahami dampak nyata aplikasi KriyaEkspor, berikut gambaran alur proses bisnis dari hulu ke hilir **sebelum (*As-Is*)** dan **sesudah (*To-Be*)** sistem diterapkan:

### 1. Pengecekan Kapasitas & Pembuatan Pesanan (RFQ)
* **Sebelum:** Eksportir atau koperasi harus menghubungi bengkel satu per satu lewat telepon atau WhatsApp untuk menanyakan apakah bengkel masih sanggup menerima order. Hal ini sering memicu *overbooking*. Ketika pembeli mengubah spesifikasi (misalnya menambah *felt-pad* kaki kursi atau mengubah *finishing*), revisi tercecer di riwayat chat sehingga perajin kerap memproduksi dengan spesifikasi lama.
* **Sesudah:** Perajin memperbarui profil dan **sisa kapasitas mingguan langsung dari HP** dalam waktu ≤10 menit (bahkan saat *offline*). Eksportir melihat sisa kapasitas secara *real-time* (status publik Tier 1) lalu membuat **RFQ dan pesanan dengan spesifikasi terversi (`v1, v2, ...`)**. Setiap perubahan spesifikasi tercatat rapi lengkap dengan *change log* dan persetujuan eksplisit dari perajin.

### 2. Pengelolaan & Pembagian Desain Produk (Proteksi IP)
* **Sebelum:** Desainer mengirim file gambar kerja mentah lewat WhatsApp atau email. Begitu file terkirim, desainer kehilangan kendali — file mudah diteruskan ke bengkel lain tanpa sepengetahuannya dan tidak ada bukti siapa yang menyebarkannya.
* **Sesudah:** Aplikasi menerapkan **Katalog 2-Tingkat**. Semua pihak bisa melihat informasi promosi (*preview*, ringkasan, dimensi umum), tetapi **berkas *blueprint* teknis penuh dikunci (`RESTRICTED` / Tier 2)**. Jika eksportir atau perajin ingin melihat detail konstruksi, mereka harus mengajukan **Izin Akses (*Access Grant*)** dan menunggu persetujuan Desainer. Saat disetujui dan dibuka, *blueprint* otomatis ditempeli ***Dynamic Watermark*** (identitas pengakses, kode watermark unik, dan waktu akses) serta langsung dicatat di **Log Akses IP**.

### 3. Pencatatan Asal Bahan Baku & Verifikasi Legalitas
* **Sebelum:** Dokumen asal kayu/rotan berupa lembaran kertas atau foto lepas yang rentan hilang, diubah, atau dipakai berulang kali untuk *batch* bahan berbeda. Di sisi lain, pemasok kayu rakyat skala kecil yang dokumennya baru sebagian (misalnya baru punya NAKR, belum punya DKP) sering langsung ditolak sehingga kehilangan mata pencaharian.
* **Sesudah:** Pemasok mencatat bahan **per *batch*** dan mengunggah bukti dokumen. Sistem otomatis menghitung **sidik jari digital SHA-256** (di perangkat dan diverifikasi ulang di server) untuk mencegah perubahan file dan mendeteksi duplikasi dokumen.
  * Bagi pemasok dengan dokumen lengkap, berkas masuk antrean **Lembaga Verifikasi (`VERIFIER`)** yang secara eksklusif berwenang menetapkan status resmi **`SAH` / `REVISI` / `DITOLAK`** (*immutable*).
  * Bagi pemasok kecil yang dokumennya masih parsial, sistem **tidak memblokirnya**, melainkan memberikan status inklusif **`TERVERIFIKASI_BERTAHAP`** dengan masa tenggang yang terhubung ke **Klinik Dokumen Dinas Perindustrian**. Setelah Dinas mendampingi hingga dokumennya lengkap, *batch* otomatis naik ke antrean verifikasi resmi.

### 4. Pelaksanaan Produksi & Pencatatan Biaya (HPP) di Bengkel
* **Sebelum:** Begitu bengkel masuk tahap produksi dan pengeringan kayu (*kiln-dry* 10–14 hari), eksportir "buta" terhadap progresnya. Jika sinyal internet di desa/bengkel mati, perajin berhenti mencatat. Selain itu, perajin tidak mau mencatat biaya bahan dan upah di sistem bersama karena takut marginnya diketahui pembeli.
* **Sesudah:** Aplikasi berjalan ***Offline-First*** (mampu beroperasi penuh **≥72 jam tanpa sinyal** melalui penyimpanan lokal IndexedDB). Perajin dapat memperbarui **5 tahap progres produksi** (*Diterima → Bahan Siap → Produksi → Pengeringan → Siap QC*) meski tanpa koneksi, lalu data tersinkron otomatis saat sinyal tersedia. Untuk urusan keuangan, perajin memiliki **Brankas HPP Privat (Tier 3)** untuk menghitung biaya bahan, upah, *overhead*, dan margin bersihnya sendiri — data ini terenkripsi di perangkat, ditolak `403` untuk aktor lain di server, dan tidak pernah terlihat oleh eksportir maupun admin.

### 5. Pemeriksaan Mutu (Quality Control / QC)
* **Sebelum:** Pemeriksaan kualitas dilakukan tidak seragam dan sering kali dinilai sendiri oleh pembuat barang tanpa dokumentasi foto atau catatan kadar air, sehingga cacat baru ketahuan saat barang sudah sampai di eksportir atau pelabuhan (*First-Pass Yield* hanya 68%).
* **Sesudah:** Aplikasi menyediakan ***Checklist* QC digital + bukti foto yang bisa diisi secara *offline*** (mencakup dimensi, kadar air, *finishing*, dan kesesuaian spesifikasi). Kunci objektivitasnya adalah **pemisahan peran**: perajin hanya mengisi ***self-check* internal** untuk kontrol pribadi, sedangkan **penilaian QC resmi dilakukan oleh Inspektur QC** secara ***append-only*** (riwayat kegagalan pertama tidak bisa dihapus, sehingga jika gagal lalu lolos pada inspeksi ke-2, keduanya tercatat jujur sebagai dasar perhitungan *First-Pass Yield*).

### 6. Pembagian Kerja & Konsolidasi Pengiriman Kontainer
* **Sebelum:** Jika datang pesanan bervolume besar (misalnya 45–100 unit) yang melebihi kapasitas satu bengkel, pesanan terpaksa ditolak atau dikerjakan terlambat. Barang juga dikirim secara terpisah dengan biaya logistik mahal.
* **Sesudah:** Admin Koperasi dapat memecah pesanan besar melalui fitur **Pembagian Kerja (*Work Allocation*)** ke beberapa bengkel sesuai sisa kapasitasnya. Setelah pesanan berstatus **`LULUS_QC`** dan memakai *batch* bahan yang memenuhi syarat legalitas, Admin menggabungkannya dalam satu **Konsolidasi Kontainer** lintas bengkel dan mengunduh **Manifest CSV** untuk kebutuhan pengiriman ekspor, sehingga *lead time* terpangkas menuju target ≤30 hari.

### 7. Pengawasan, Evaluasi Dampak (MOV), & Keterbukaan Data
* **Sebelum:** Dinas Perindustrian dan pengurus koperasi tidak memiliki dashboard terpadu untuk mengukur apakah digitalisasi benar-benar menaikkan kesejahteraan perajin atau kepatuhan legalitas.
* **Sesudah:** Dinas, Lembaga Verifikasi, dan Admin memantau **Dashboard 6 Indikator MOV** (*Baseline vs Ambang 70% vs Target Penuh*) yang bisa difilter per sentra (Jepara, Yogyakarta, Bali). Khusus untuk margin perajin, dashboard hanya menampilkan **agregat anonim** (dengan syarat privasi *k-anonymity* `k ≥ 5` bengkel) tanpa pernah membuka HPP bengkel per individu. Seluruh data non-privat dapat diekspor kapan saja dalam format standar terbuka (**CSV, JSON, dan OpenAPI 3.0**).

---

## 4. Dasar-Dasar Rumusan dalam Dokumen 1: Project Plan

Dokumen **Project Plan** (`Project_Plan_KriyaEkspor_Indonesia.pdf`, 7 halaman) disusun mengikuti kerangka **Jack T. Marchewka (2015), *Information Technology Project Management*, Edisi ke-5 (Bab 1–8)** dan *PMBOK® Guide*. Berikut penjelasan dasar dari setiap rumusan penting di dalamnya:

### A. Dasar Perumusan MOV — Membedakan *Output* dan *Outcome* (Hal. 1–2, Bab 3)
Dalam teori Marchewka Bab 3, menyelesaikan aplikasi tepat waktu dan sesuai anggaran hanyalah ***output***, belum berarti proyek berhasil bagi organisasi (***outcome***). Oleh karena itu, keberhasilan KriyaEkspor diukur secara kuantitatif melalui **6 indikator *Measurable Organizational Value* (MOV)** yang mencakup 5 dimensi (*Strategic, Financial, Operational, Customer, Social*) dalam **6 bulan pasca-*go-live* di 3 sentra pilot**:
* Bukti asal bahan valid (`Strategic`, 25%): **65% → ≥95%** *(ambang min 70%: **86%**)*.
* Margin bersih perajin (`Financial`, 25%): **12% → ≥18%** *(ambang min 70%: **16%**)*.
* Lolos inspeksi pertama (`Operational`, 20%): **68% → ≥90%** *(ambang min 70%: **84%**)*.
* Waktu pemenuhan pesanan (`Operational`, 20%): **45 hari → ≤30 hari** *(ambang min 70%: **35 hari**)*.
* Perajin mendapat pembeli baru (`Customer`, 15%): **15% → ≥35%** *(ambang min 70%: **29%**)*.
* Perajin aktif rutin 30 hari (`Social`, 15%): **30% → ≥85%** *(ambang min 70%: **69%**)*.

Rumusan **ambang minimum 70% penutupan selisih** berfungsi sebagai gerbang objektif: proyek dianggap berhasil secara organisasional dan layak diekspansi ke 1.200 bengkel apabila pada evaluasi bulan ke-6 minimal 70% jarak dari *baseline* ke target berhasil ditutup.

### B. Dasar Pemilihan Alternatif pada *Business Case* (Hal. 2, Bab 3)
Untuk memastikan investasi layak secara finansial maupun strategis, dilakukan analisis 5 tahun (tingkat diskonto **12%/tahun**, pertumbuhan bengkel aktif `180 → 600` bengkel, manfaat dasar Rp3 juta/bengkel/tahun dengan 75% atribusi TI) terhadap 4 alternatif:
1. **Bangun Sendiri (*Custom*):** Biaya sistem inti Rp1.900 juta — langsung menyerap 95% pagu proyek tanpa ruang untuk pelatihan/adopsi, dan merugi di skenario terburuk.
2. **SaaS Komersial:** Biaya awal memang kecil (Rp600 juta), tetapi biaya langganan tinggi (Rp290 juta/tahun) membuat TCO 5 tahun membengkak jadi Rp1.978 juta, NPV terendah (Rp835 juta), berisiko *vendor lock-in*, dan kaku untuk kebutuhan khas lapangan (*offline* ≥72 jam dan alur SVLK inklusif).
3. **Kustomisasi OSS (*Big-Bang*):** Layak bersyarat (NPV Rp1.810 juta), namun biaya awal sistem (Rp1.200 juta) masih menyempitkan ruang anggaran non-TI seperti pelatihan lapangan.
4. **Digitalisasi Bertahap berbasis *Open-Source* (Terpilih):** Biaya awal sistem inti **Rp900 juta**, operasi **Rp130 juta/tahun**, **TCO 5 tahun terendah (Rp1.496 juta)**, **NPV tertinggi (Rp1.837 juta)**, **ROI 215%**, **Payback tercepat (2,15 tahun)**, dan **skor tertimbang tertinggi (3,95/5,00)**. Dalam uji sensitivitas skenario terburuk (manfaat turun 30% sekaligus biaya naik 20%), NPV-nya tetap positif (**Rp626 juta**).

### C. Dasar Metodologi Hibrida & Alasan Penentuan 3 Iterasi (Hal. 2–3, Bab 2 & 5)
Proyek menggabungkan **PLC 5 Fase** (untuk tata kelola investasi lewat *Stage-Gate* G0–G3), **SDLC Agile Iteratif-Inkremental**, dan ***Learning Cycles* (LLC)** untuk menguji hipotesis adopsi lapangan di tiap tahap.

Alasan mengapa pengembangan dibagi menjadi tepat **3 iterasi** (total **98 *story points*** dengan kecepatan stabil ±1,72–1,86 SP/hari kerja konstruksi) bukan 1 kali rilis atau 5 iterasi:
* **Jika 1 kali rilis (*waterfall*):** Terlalu berisiko — jika perajin ternyata kesulitan memakai UI atau sinyal bengkel bermasalah, baru ketahuan di bulan ke-7 saat anggaran sudah habis.
* **Jika terlalu banyak iterasi (5+ iterasi):** Biaya koordinasi *Stage-Gate*, UAT, dan pelatihan lapangan di 3 daerah berbeda (Jepara, Jogja, Bali) akan membengkak dan menabrak musim puncak ekspor.
* **Dengan 3 Iterasi berimbang:**
  * **Iterasi 1 (Hari 32–72 | 31 SP):** Membangun fondasi transaksi (kapasitas bengkel, katalog 2-tingkat, RFQ, progres) plus ***walking skeleton*** autentikasi (`US-11a`) dan *offline* dasar (`US-10a`). Tujuannya menguji **Hipotesis H1–H2** (apakah perajin bisa isi profil via HP ≤10 menit).
  * **Iterasi 2 (Hari 72–128 | 41 SP):** Membangun **jantung kepercayaan & kepatuhan** (Izin IP + Watermark, *batch* + SHA-256, Klinik Dinas, otoritas `VERIFIER`, QC digital, *offline* penuh ≥72 jam, dan *Data Tiering* Tier 3). Tujuannya menguji **Hipotesis H3–H4** (apakah lembaga menerima pencatatan *batch* dan *sync* mencapai ≥98% di sinyal lemah).
  * **Iterasi 3 (Hari 128–164 | 26 SP):** Membangun fitur **optimasi & tata kelola** (bagi kerja, konsolidasi kontainer, Brankas HPP privat, portal eksportir, Dashboard MOV, OpenAPI) sekaligus stabilisasi dan serah terima (**Hipotesis H5–H6**).

### D. Dasar Tata Kelola, Tim Inti, & Strategi Pengadaan (Hal. 3, Bab 4)
* **Project Board yang Inklusif:** Selain Ketua Konsorsium, Dinas, Eksportir, dan Lembaga Verifikasi (*Ex-Officio*), diberikan kursi resmi dengan **hak suara dan hak keberatan formal** kepada **2 Perwakilan Perajin** dan **1 Perwakilan Pemasok Kecil**. Tujuannya agar kebijakan akses data HPP/IP tidak bisa diputuskan sepihak oleh pihak yang lebih kuat.
* **Struktur Organisasi Berbasis Proyek (Marchewka Bab 4 Fig. 4.3):** Tim inti berisi **8 personel penuh waktu** (5 Internal + 3 Eksternal: *Tech Lead*, *Dev Senior PWA*, *QA & Keamanan Independen*). Digunakan skema ***pair programming*** agar terjadi transfer pengetahuan ke tim internal sebelum proyek selesai.
* **Kontrak Anti *Vendor Lock-in*:** Menggunakan kontrak ***Fixed-Price* per Iterasi** (termin 30% awal / 50% lulus UAT / 20% pasca-pilot), 100% komponen *open-source*, *source code escrow*, dan kepemilikan penuh kode sumber serta data di tangan konsorsium.

### E. Dasar WBS 100% Rule & Penyatuan Anggaran Rp900 Juta vs Rp2.000 Juta (Hal. 3–4, Bab 6)
Anggaran disusun berdasarkan prinsip **WBS 100% Rule** (mencakup seluruh pekerjaan proyek, bukan hanya *coding*):
* **Biaya Sistem Inti TI (`WBS 3.0 + 4.0`):** Arsitektur/Infrastruktur (Rp120 jt) + Pengembangan 3 Iterasi (Rp780 jt) = **Rp900 juta** — angka inilah yang dibandingkan secara adil pada *Business Case*.
* **Biaya Non-Sistem yang Wajib Ada (`WBS 1.0, 2.0, 5.0, 6.0, 7.0`):** Manajemen Proyek (Rp155 jt), Pemahaman & Fondasi Lapangan (Rp180 jt), Kualitas & Pen-Test Independen (Rp160 jt), Adopsi, Pelatihan & Pilot 3 Lokasi (Rp380 jt — porsi non-TI terbesar karena adopsi adalah risiko tertinggi!), dan Serah Terima + *Hypercare* (Rp60 jt) = **Rp935 juta**.
* **Total *Cost Baseline*:** Rp900 jt + Rp935 jt = **Rp1.835 juta**.
* ***Contingency Reserve* (Berbasis Risiko):** **Rp165 juta** — bukan angka kira-kira, melainkan dibulatkan dari **Total EMV 16 risiko sebesar Rp164,50 juta**.
* **Total *Budget at Completion* (BAC):** Rp1.835 jt + Rp165 jt = **Rp2.000 juta** (sesuai pagu maksimum proyek).

### F. Dasar Penjadwalan CPM/PERT & Penanganan Kendala Lapangan (Hal. 4–5, Bab 6)
* **CPM vs PERT:** Durasi jalur kritis deterministik (**CPM**) adalah **164 hari kerja** (±7,8 bulan), menyisakan *buffer* 4 hari terhadap batas 8 bulan (168 hari kerja). Ketika ketidakpastian dihitung menggunakan **PERT**, ekspektasi durasinya adalah **Tₑ = 168,0 hari kerja** (`∑σ² = 13,00`; `σ_CP = 3,61 hari`; peluang selesai ≤168 hari ±50%, ≤175 hari ±97%). Risiko jadwal ini dikendalikan dengan mengawal ketat dua aktivitas paling bervariasi (**Konstruksi It-2** `σ = 1,67` & **Konstruksi It-1** `σ = 1,33`), kebijakan *schedule reserve* di Gate 0, serta opsi penyederhanaan fitur *Should* (`US-14/16`) jika `SPI < 0,90`.
* **Kendala Nyata Lapangan yang Dikunci di Jadwal:**
  1. **Musim Puncak Ekspor (Hari 106–147):** Seluruh pelatihan tatap muka It-1 (Hari 55–59) dan It-2 (Hari 100–105) diselesaikan **sebelum Hari ke-106** agar tidak mengganggu bengkel saat sibuk produksi.
  2. **Siklus Pengeringan Kayu (10–14 hari):** Durasi Pilot It-2 ditetapkan **20 hari kerja (*non-compressible*)** agar satu siklus penuh produksi termasuk pengeringan kayu benar-benar teruji.
  3. **Slot Inspeksi Lembaga Verifikasi:** Dipesan secara paralel sejak Gate 1 sehingga memiliki kelonggaran (*float*) 23 hari.

### G. Dasar Manajemen Risiko (EMV), Kendali EVM, & PIR (Hal. 5–7, Bab 7 & 8)
* **16 Risiko Terukur (EMV = Rp164,50 juta):** Risiko dinilai berdasarkan Probabilitas × Dampak. Tiga risiko terbesarnya adalah **adopsi perajin rendah (`R07`, skor 4,50, EMV Rp20 jt)**, **dokumen asal bahan palsu/dimanipulasi (`R01`, skor 3,60, EMV Rp12 jt)**, dan **perubahan spesifikasi berulang / *scope creep* (`R03`, skor 3,60, EMV Rp24 jt)**.
* **Kendali EVM & PIR:** Selama proyek berjalan, kinerja biaya dan jadwal dipantau setiap bulan menggunakan **`CPI = EV / AC`** dan **`SPI = EV / PV`** (jika `< 0,90`, wajib memicu *Learning Cycle* korektif atau *rebaseline* ke Project Board). Pasca serah terima (*hypercare* 90 hari, anggaran operasi ±Rp130 jt/tahun), dilakukan **Post-Implementation Review (PIR) bulan ke-3 dan ke-6** untuk membuktikan pencapaian 6 MOV.

---

## 5. Dasar-Dasar Rumusan dalam Dokumen 2: System Design

Dokumen **System Design** (`System_Design_KriyaEkspor_Indonesia_v2.pdf`, 9 halaman) menjawab satu prinsip krusial: **bagaimana menjaga kepentingan seluruh aktor melalui mekanisme teknis yang ditegakkan oleh sistem, bukan sekadar janji di atas kertas.**

### A. Pertahanan Kepentingan Aktor (*System Design Defense*, Hal. 1 & 3)
Setiap aktor yang memiliki kekhawatiran dijawab dengan kunci arsitektur spesifik:
* **Perajin** dilindungi oleh **Isolasi Tier 3** (endpoint `/api/private-costs` menolak `403` untuk selain pemilik `workshop_id`) dan **PWA *Offline-First*** (IndexedDB).
* **Desainer** dilindungi oleh **Katalog 2-Tingkat + *Access Grant* + *Dynamic Watermark* + *Audit Log***.
* **Eksportir** dipenuhi kebutuhannya melalui **Transparansi Berbasis Status (*Read-Only*)** atas kapasitas, versi spesifikasi, QC, dan lencana legalitas tanpa perlu melihat HPP perajin.
* **Pemasok Kecil** dilindungi oleh ***Inclusive State Machine*** (`TERVERIFIKASI_BERTAHAP` + masa tenggang + Klinik Dokumen Dinas).
* **Lembaga Verifikasi** dilindungi oleh **Otoritas Eksklusif `VERIFIER`** (`403` untuk Admin, `409` *immutable* jika sudah final) serta **SHA-256** (yang secara tegas diposisikan sebagai penjamin integritas/anti-duplikasi, bukan pengganti keaslian hukum).
* **Dinas & Konsorsium** dipenuhi kebutuhannya lewat **Dashboard 6 KPI MOV** dan **Ekspor Terbuka (CSV/JSON/OpenAPI 3.0)** berbasis 100% *open-source*.

### B. 5 Keputusan Arsitektur Inti (`ADR-01` s.d. `ADR-05`, Hal. 4 & 9)
1. **`ADR-01` — PWA *Mobile-First & Offline-First*:** Dipilih dibanding aplikasi Android native (APK) atau web konvensional karena 1 basis kode (React + TypeScript + Vite + Tailwind + Workbox + IndexedDB `Dexie.js`) langsung melayani HP Android perajin tanpa hambatan instalasi Play Store sekaligus responsif di laptop eksportir/Dinas.
2. **`ADR-02` — Katalog Berlapis + *Access Grant* & *Watermark*:** Menyeimbangkan kebutuhan promosi produk (tetap bisa dilihat eksportir) dengan keamanan hak cipta (detail CAD terkunci).
3. **`ADR-03` — Pelacakan Asal Bahan *Per Batch* + SHA-256 (bukan *Per Unit*):** Melacak dokumen per 1 unit kursi akan membebani bengkel kecil secara ekstrem. Pelacakan **per *batch* bahan** jauh lebih ringan di lapangan, tetap sah untuk pembuktian ekspor, dan anti-duplikasi berkat hash SHA-256 (pelacakan per unit ditunda ke Fase 2).
4. **`ADR-04` — Verifikasi Manual oleh `VERIFIER` + *Adapter* OpenAPI:** Integrasi langsung ke sistem eksternal pemerintah/SVLK berisiko tinggi pada jadwal (`R06`). Solusinya, Fase 1 menyediakan peran khusus `VERIFIER` di dalam aplikasi sekaligus menyiapkan *adapter* standar `/api/v1/adapter/batches` (OpenAPI 3.0) agar siap terintegrasi kapan saja.
5. **`ADR-05` — Backend Wajib & Keamanan Sisi Perangkat:** Backend (Node.js + Express + SQLite di pilot / PostgreSQL saat ekspansi 1.200 bengkel) bersifat **wajib**, tidak cukup hanya frontend+IndexedDB. Alasannya: kontrol di browser/HP bisa dimanipulasi, sehingga **server-lah satu-satunya penegak otoritatif** untuk RBAC, *Data Tiering*, perhitungan ulang SHA-256, *watermark* server, dan *audit log append-only*.

### C. Kejujuran Teknis: Mitigasi Keterbatasan iOS & Kepatuhan UU PDP (`NFR-01` s.d. `NFR-09`, Hal. 2–4)
* **Keterbatasan iOS/Safari diakui terbuka:** Safari tidak mendukung *Background Sync API* dan berpotensi membersihkan IndexedDB jika situs tidak dibuka ±7 hari. Mitigasinya: sinkronisasi dipicu otomatis saat aplikasi dibuka (*foreground*), saat sinyal kembali *online*, dan lewat tombol manual **"Sinkronkan"**; pengguna wajib memasang *Add to Home Screen*; aplikasi memanggil `navigator.storage.persist()` dan memberi peringatan bila ada data >5 hari belum tersinkron.
* **Kepatuhan UU PDP (`NFR-09` — UU No. 27/2022):** Mencakup persetujuan (*consent*) eksplisit saat *onboarding*, tujuan pemrosesan data yang jelas, hak akses/hapus, masa retensi, dan enkripsi data sensitif Tier 3.

### D. Mekanisme *Offline-First Sync* & Keamanan 3-Tier / RBAC (Hal. 5–7)
* **Pola *Outbox* & 4 Aturan Resolusi Konflik:** Saat sinyal terputus, perubahan dicatat di IndexedDB dan antrean lokal **`sync_queue`**. Saat sinyal kembali, *Sync Manager* menjalankan *Push Outbox → Pull Delta* dengan 4 aturan:
  1. ***Idempotency Key* (`mutation_id` UUID):** Mencegah duplikasi transaksi bila sinyal putus-nyambung saat *retry*.
  2. ***Append-Only*:** Data `qc_inspections` dan `audit_logs` selalu ditambahkan sebagai catatan baru, tidak saling menimpa.
  3. ***Authority Wins*:** Keputusan resmi Lembaga Verifikasi tidak pernah bisa ditimpa oleh perubahan klien lokal.
  4. ***Optimistic Locking* (`version`):** Jika dua pihak menyunting data status/kapasitas yang sama saat *offline*, sistem tidak menimpa diam-diam melainkan menandainya **`CONFLICT_REVIEW`** agar ditinjau (*zero data loss*).
* **Pembagian *Data Tiering* 3-Tier:**
  * **Tier 1 (Status Publik Terkendali):** Profil bengkel, sisa kapasitas, metadata katalog, progres pesanan, status QC, dan lencana legalitas *batch*.
  * **Tier 2 (*Controlled IP*):** *Blueprint* desain penuh; **tidak pernah di-*cache* *offline***; ber-*watermark* identitas & waktu *(diakui secara jujur bahwa watermark berfungsi untuk efek jera/deterensi dan pelacakan hukum, bukan mencegah kamera fisik memfoto layar)*.
  * **Tier 3 (*Strictly Private*):** Rincian HPP & margin bengkel eksklusif pemilik; dienkripsi **AES-GCM berbasis PIN** di perangkat dengan database lokal terpisah per pengguna (otomatis dibersihkan saat *logout*); di Dashboard MOV hanya tampil sebagai agregat anonim jika memenuhi **`k ≥ 5` bengkel** (*k-anonymity*).

### E. Dasar Desain Basis Data / ERD (Hal. 8)
Basis data terdiri dari **15 entitas inti** ditambah 2 tabel sinkronisasi (`sync_queue` di perangkat dan `sync_mutations` di server). Empat keputusan teknis penting di ERD:
1. **`ORDER_BATCHES`:** Tabel jembatan untuk memodelkan relasi *Many-to-Many* antara pesanan dan *batch* bahan (1 pesanan bisa memakai beberapa *batch* kayu/rotan, dan 1 *batch* besar bisa dipakai di beberapa pesanan).
2. **Tipe Data `numeric` untuk Uang:** Menghindari galat pembulatan desimal pada tipe `float` untuk perhitungan Rupiah/HPP.
3. **Kolom `prev_hash` di `AUDIT_LOGS`:** Membentuk rantai *hash* sederhana (*tamper-evident*) sehingga manipulasi catatan log lama dapat terdeteksi.
4. **Kolom `version`, `updated_at`, `deleted_at`, `server_seq`, serta `inspection_type` (`SELF_CHECK|OFFICIAL`):** Menopang sinkronisasi dua arah, *soft delete*, dan pemisahan QC internal vs resmi.

---

## 6. Fitur Setiap Aktor & Alurnya pada Aplikasi Live

Aplikasi telah di-*deploy* secara *live* di HTTPS dengan **data awal realistis dari 3 sentra** (6 bengkel, 4 desain, 5 *batch* bahan, 7 pesanan ekspor, 1 alokasi bagi kerja, 1 konsolidasi kontainer, catatan HPP privat, dan audit log). Seluruh 8 akun pilot menggunakan kata sandi **`kriya123`**.

Berikut peran, hak akses (RBAC), dan alur fitur masing-masing aktor di dalam aplikasi:

### 1. Perajin / Bengkel (`bambang@kriyaekspor.id` — CV Jati Indah Jepara; & `sari@kriyaekspor.id` — Sanggar Rotan Krebet)
* **Menu yang tampil:** *Beranda, Pesanan, Bahan, Desain, Bengkel & HPP*.
* **Fitur utama & alurnya:**
  * Memperbarui profil dan sisa kapasitas mingguan bengkel (contoh: CV Jati Indah `32/40` unit/minggu).
  * Merespons penawaran pesanan baru (contoh: `ORD-2026-007` dari *Oslo Timber Studio AS* berstatus `PENAWARAN`), menyetujui revisi spesifikasi, dan memperbarui 5 tahap progres produksi (contoh: `ORD-2026-005` di tahap `PENGERINGAN`).
  * Mengisi ***self-check* QC internal** untuk persiapan sebelum inspeksi resmi, serta melihat atau mengajukan izin *blueprint* desain.
  * Mengakses **Brankas HPP & Margin Privat (Tier 3)** khusus milik bengkelnya sendiri (contoh: `ORD-2026-001` dengan margin bersih **16,8%**).
  * **Kemampuan *Offline*:** Saat koneksi terputus (*Airplane Mode* / *Offline*), semua aksi tetap berjalan mulus, tersimpan di **Sync Offline (`sync_queue`)**, dan otomatis tersinkron ke server saat sinyal kembali.
* **Batasan RBAC:** Tidak dapat melihat HPP bengkel lain, tidak dapat mengesahkan legalitas `SAH`, dan tidak memiliki akses konsolidasi kontainer maupun Dashboard MOV.

### 2. Eksportir / Pembeli (`dian@kriyaekspor.id` — PT Nusantara Exportindo)
* **Menu yang tampil:** *Beranda, Pesanan, Bahan, Desain, Bengkel* (**tanpa HPP** dan **tanpa Sync/Audit**).
* **Fitur utama & alurnya:**
  * Memantau sisa kapasitas 6 bengkel lintas Jepara, Yogyakarta, dan Bali secara *read-only* di menu **Bengkel** — membuktikan ***Zero HPP Leak*** (tidak ada angka biaya modal perajin sedikit pun).
  * Membuat permintaan penawaran (**RFQ / Pesanan Baru**) dan menerbitkan revisi **spesifikasi terversi** (contoh: `ORD-2026-001` memiliki revisi `v1 → v2` penambahan *felt-pad* kaki kursi yang telah disetujui perajin).
  * Memantau status progres pesanan, hasil QC, dan lencana legalitas *batch* (`SAH` / `TERVERIFIKASI_BERTAHAP`).
  * Menjelajahi katalog desain: desain `OPEN` (*Bantul Minimalist Bamboo Serving Tray*) langsung terbuka, sedangkan desain `RESTRICTED` (*Ubud Live-Edge Suar Dining Table*) terkunci sehingga Eksportir harus klik **Ajukan Izin Akses** ke Desainer. Begitu disetujui, *blueprint* terbuka lengkap dengan ***Dynamic Watermark***.

### 3. Desainer (`raka@kriyaekspor.id` — Studio Desain Kriya Nusantara)
* **Menu yang tampil:** *Beranda, Desain, Log Akses IP* (RBAC sangat ketat: Desainer tidak bisa mengintip Pesanan, Bahan, maupun HPP).
* **Fitur utama & alurnya:**
  * Mengunggah dan mengelola **katalog desain 2-tingkat** (mengatur status `OPEN` atau `RESTRICTED` beserta detail teknis CAD).
  * Meninjau daftar permintaan izin akses yang masuk dari Eksportir/Perajin lalu memilih **Setujui (*Approve*)**, **Tolak**, atau **Cabut Izin (*Revoke*)**.
  * Memantau **Log Akses IP** untuk melihat secara transparan siapa saja, kode *watermark* apa, dan jam berapa *blueprint* miliknya dibuka.

### 4. Pemasok Bahan Skala Kecil (`hadi@kriyaekspor.id` — Kelompok Tani Kayu Muria)
* **Menu yang tampil:** *Beranda, Bahan, Sync Offline*.
* **Fitur utama & alurnya:**
  * Mencatat ***batch* bahan baku baru** dan mengunggah bukti dokumen — aplikasi otomatis menghitung **hash SHA-256** dan memeriksa potensi duplikasi dokumen sebelum dikirim.
  * Memanfaatkan mekanisme **inklusi pemasok kecil**: bila dokumen baru sebagian (seperti `BCH-2026-003` yang baru memiliki NAKR), sistem tidak menolaknya melainkan memberi status **`TERVERIFIKASI_BERTAHAP`** dan menampilkan jadwal pembinaan di subtab **Klinik Dokumen**.
  * Dapat beroperasi secara *offline* dari lokasi hutan rakyat/gudang kayu dan menyinkronkan data saat mendapat sinyal.

### 5. Lembaga Verifikasi (`ratna@kriyaekspor.id` — LVLK)
* **Menu yang tampil:** *Beranda, Verifikasi, MOV & Audit*.
* **Fitur utama & alurnya:**
  * Memegang **otoritas hukum eksklusif** di tab **Verifikasi** untuk meninjau *batch* berstatus `MENUNGGU_VERIFIKASI` (contoh: `BCH-2026-004`), memeriksa dokumen dan integritas hash SHA-256, lalu menetapkan keputusan resmi **`SAH`**, **`REVISI`**, atau **`DITOLAK`** beserta catatan auditor.
  * Keputusan final bersifat ***immutable*** (tidak dapat diubah sembarangan setelah disahkan). Aktor lain — termasuk Admin Koperasi — sama sekali tidak memiliki tombol ini dan ditolak oleh server (`403`).
  * Dapat memantau **Dashboard MOV** (khususnya kepatuhan legalitas bahan) dan **Audit Log**.

### 6. Dinas Perindustrian (`hendra@kriyaekspor.id` — Dinas Perindustrian Jateng–DIY)
* **Menu yang tampil:** *Beranda, Klinik & Bahan, MOV & Audit*.
* **Fitur utama & alurnya:**
  * Mengelola **Klinik Dokumen** di tab *Klinik & Bahan*: memantau pemasok kecil dalam pembinaan (*Kelompok Tani Kayu Muria*, tenggat 15 Mar 2027), memperbarui jadwal klinik, dan menandai kelengkapan dokumen sehingga *batch* bertahap naik ke antrean verifikasi LVLK.
  * Memantau **Dashboard 6 Indikator MOV** lintas 3 sentra (*Baseline vs Ambang 70% vs Target*) dengan filter wilayah (Jepara, Yogyakarta, Bali), di mana indikator margin perajin hanya tampil sebagai **agregat anonim** (tanpa HPP per bengkel).
  * Mengunduh laporan terbuka melalui tombol **Ekspor CSV** dan **Ekspor JSON** serta meninjau **Audit Log**.

### 7. Admin Koperasi & Sub-peran Inspektur QC (`nisa@kriyaekspor.id` — Koperasi KriyaEkspor Indonesia)
* **Menu yang tampil:** *Beranda, Pesanan, Bahan, Desain, Tata Kelola*.
* **Fitur utama & alurnya:**
  * **Inspeksi QC Resmi (*Append-Only*):** Di tab *Pesanan → QC*, mencatat hasil inspeksi resmi yang menjadi dasar objektif *First-Pass Yield* (contoh: `ORD-2026-003` tercatat gagal pada inspeksi ke-1 karena kadar air 14,8% dan lulus pada re-inspeksi ke-2 di 11,5% tanpa menghapus riwayat pertama; serta inspeksi resmi pada `ORD-2026-004` berstatus `SIAP_QC`).
  * **Pembagian Kerja (*Work Allocation*):** Di tab *Pesanan → Bagi Kerja*, memecah pesanan bervolume besar ke beberapa bengkel sesuai sisa kapasitas (contoh: `ORD-2026-005` sebanyak 45 kursi dibagi ke CV Jati Indah Jepara 25 unit dan Bengkel Ukir Kartini 20 unit).
  * **Konsolidasi Pengiriman & Manifest CSV:** Di tab *Pesanan → Konsolidasi*, menggabungkan pesanan yang telah `LULUS_QC` dan legal ke dalam jadwal kontainer (contoh: `KSL-2026-001`) lalu mengunduh **Manifest CSV**.
  * **Tata Kelola:** Memantau Dashboard MOV, kapasitas seluruh bengkel, antrean *Sync*, dan **Audit Log** — namun tetap **tidak memiliki akses ke Brankas HPP Tier 3** maupun **tombol pengesahan hukum `VERIFIER`**.

---

## 7. Ringkasan Jawaban untuk Pertanyaan Kritis yang Sering Muncul

* **Mengapa dibagi menjadi 3 iterasi?**  
  Karena batas waktu proyek 8 bulan (168 hari) dengan risiko utama adopsi dan kepercayaan. 3 iterasi (31 / 41 / 26 SP) membagi risiko secara paling sehat: It-1 merilis inti transaksi + *walking skeleton* auth/offline agar langsung diuji perajin; It-2 mengunci seluruh mekanisme *trust* (IP, SHA-256, `VERIFIER`, QC, offline 72 jam) + pilot 3 sentra; It-3 menyelesaikan optimasi logistik, Brankas HPP, dan Dashboard MOV sebelum musim puncak & serah terima.
* **Mengapa di Business Case biaya awal Rp900 juta tetapi total BAC di WBS Rp2.000 juta?**  
  Rp900 juta adalah biaya **sistem inti TI (`WBS 3.0 + 4.0`)** agar 4 alternatif investasi bisa dibandingkan secara setara. Pada WBS 100% Rule, angka tersebut digabung dengan biaya non-TI yang wajib ada (manajemen proyek, studi lapangan, keamanan/UAT, pelatihan 3 sentra, serah terima = Rp935 juta) menjadi *Cost Baseline* Rp1.835 juta, ditambah *Contingency Reserve* Rp165 juta (berbasis EMV 16 risiko = Rp164,50 juta) sehingga total **BAC = Rp2.000 juta**.
* **Mengapa CPM 164 hari sedangkan PERT 168 hari?**  
  164 hari adalah target baseline deterministik (*buffer* 4 hari dari batas 168 hari), sedangkan PERT memperhitungkan ketidakpastian sehingga ekspektasinya 168,0 hari (`σ_CP = 3,61 hari`). Risiko keterlambatan diantisipasi dengan mengawal ketat Konstruksi It-1 & It-2, kebijakan *schedule reserve*, dan opsi penyederhanaan fitur *Should* (`US-14/16`) jika `SPI < 0,90`.
* **Mengapa memilih PWA dan bukan Android Native (APK)?**  
  Karena 7 aktor memakai perangkat berbeda (perajin pakai HP Android menengah, eksportir & Dinas pakai laptop). PWA memungkinkan 1 basis kode untuk mobile & desktop (hemat biaya dan masuk 8 bulan), bebas hambatan instalasi Play Store, dan tetap mampu *offline* ≥72 jam via Service Worker + IndexedDB.
* **Jika data *offline* disimpan di HP, apakah HPP aman bila HP perajin hilang?**  
  Aman, karena data HPP (Tier 3) di IndexedDB disimpan terenkripsi **AES-GCM berbasis PIN**, dipisah per pengguna, dan otomatis dibersihkan saat *logout*. Selain itu, file desain sensitif (Tier 2) tidak pernah di-*cache* *offline*, dan validasi otorisasi utama tetap dikunci di backend server (`ADR-05`).
* **Apakah *watermark* menjamin desain tidak bisa difoto memakai kamera HP lain?**  
  Tidak ada sistem web/mobile yang dapat mencegah kamera fisik memfoto layar secara mutlak — hal ini diakui secara jujur di System Design. Peran *Dynamic Watermark* dan *Audit Log* adalah memberikan efek jera (*deterrence*) dan bukti pelacakan (*traceability*) agar pemilik desain tahu persis siapa dan kapan file itu diakses bila terjadi kebocoran.
* **Apakah SHA-256 menjamin dokumen SVLK itu asli secara hukum?**  
  Tidak. SHA-256 menjamin **integritas dokumen** (file tidak dimodifikasi setelah diunggah) dan **anti-duplikasi**. Penentuan keaslian hukum tetap sepenuhnya berada di tangan **Lembaga Verifikasi (`VERIFIER`)**.
* **Mengapa Perajin dan Inspektur QC dipisah hak aksesnya?**  
  Untuk menjaga objektivitas indikator MOV *First-Pass Yield* (68% → ≥90%). Perajin hanya mengisi *self-check* internal, sementara hasil QC resmi dicatat oleh Inspektur QC secara *append-only* (tidak dapat dihapus atau diubah mundur).
