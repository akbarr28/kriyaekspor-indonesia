# DOKUMEN PERENCANAAN PROYEK & PERANCANGAN SISTEM
## Ekosistem Digital Kerajinan dan Furnitur Berorientasi Ekspor — **KriyaEkspor Indonesia**

| Informasi Dokumen | Keterangan |
| :--- | :--- |
| **Nama Proyek** | Ekosistem Digital Kerajinan dan Furnitur Berorientasi Ekspor (*KriyaEkspor Indonesia*) |
| **Studi Kasus** | Varian P — KriyaEkspor Indonesia (Jepara, Yogyakarta, dan Bali) |
| **Penyusun / Project Manager** | Mohammad Akbar H. B (NRP: 5053241023) |
| **Mata Kuliah** | Manajemen Proyek Perangkat Lunak (MPPL) — Departemen Teknik Informatika, ITS |
| **Dosen Pengampu** | Ir. Suhadi Lili, M.T.I. |
| **Acuan Metodologi** | Jack T. Marchewka (2015), *Information Technology Project Management*, 5th Edition, Wiley; dan *PMBOK® Guide* 5th Edition (PMI, 2013) |
| **Versi & Tanggal** | v1.0 (Deliverable 1 — Baseline Perencanaan Proyek & Perancangan Sistem), Desember 2026 |
| **Tujuan Dokumen** | Menjadi *single source of truth* untuk persetujuan *Project Board*, dasar pertahanan rancangan (*system design defense*), serta cetak biru (*blueprint*) implementasi aplikasi mobile *offline-first* (Deliverable 2). |

---

## Daftar Isi

- [Ringkasan Eksekutif](#ringkasan-eksekutif)
- [BAGIAN I — KONSEPTUALISASI, MOV & BUSINESS CASE (Marchewka Bab 1 & Bab 3)](#bagian-i--konseptualisasi-mov--business-case-marchewka-bab-1--bab-3)
  - [1.1 Latar Belakang Kasus & Permasalahan Bisnis](#11-latar-belakang-kasus--permasalahan-bisnis)
  - [1.2 Team Charter (Marchewka Bab 1)](#12-team-charter-marchewka-bab-1)
  - [1.3 Measurable Organizational Value (MOV) & Project Objectives](#13-measurable-organizational-value-mov--project-objectives)
  - [1.4 Business Case Lengkap (Template Figure 3.6 Marchewka)](#14-business-case-lengkap-template-figure-36-marchewka)
- [BAGIAN II — ANALISIS KEBUTUHAN BERBASIS USER STORY (Marchewka Bab 2 & Bab 5)](#bagian-ii--analisis-kebutuhan-berbasis-user-story-marchewka-bab-2--bab-5)
  - [2.1 Pemetaan Aktor & Persona Pengguna](#21-pemetaan-aktor--persona-pengguna)
  - [2.2 Product Backlog & User Stories Lengkap](#22-product-backlog--user-stories-lengkap)
  - [2.3 Kebutuhan Non-Fungsional (NFR)](#23-kebutuhan-non-fungsional-nfr)
  - [2.4 Batasan Scope (In-Scope & Out-of-Scope)](#24-batasan-scope-in-scope--out-of-scope)
- [BAGIAN III — PERANCANGAN SISTEM / SYSTEM DESIGN (Defensible Multi-Actor Design)](#bagian-iii--perancangan-sistem--system-design-defensible-multi-actor-design)
  - [3.1 Matriks Pertahanan Kepentingan Aktor (Actor Interest Defense Matrix)](#31-matriks-pertahanan-kepentingan-aktor-actor-interest-defense-matrix)
  - [3.2 Rekomendasi Bentuk Aplikasi & Tech Stack](#32-rekomendasi-bentuk-aplikasi--tech-stack)
  - [3.3 Use Case Diagram (Marchewka Bab 5 Fig. 5.5)](#33-use-case-diagram-marchewka-bab-5-fig-55)
  - [3.4 Arsitektur Sistem & Mekanisme Offline-First Synchronization](#34-arsitektur-sistem--mekanisme-offline-first-synchronization)
  - [3.5 Desain Keamanan, Data Tiering (Privasi HPP), Proteksi IP Desain & Integritas Dokumen](#35-desain-keamanan-data-tiering-privasi-hpp-proteksi-ip-desain--integritas-dokumen)
  - [3.6 Desain Basis Data (ERD & Kamus Data Siap Implementasi)](#36-desain-basis-data-erd--kamus-data-siap-implementasi)
  - [3.7 Architecture Decision Records (ADR-01 s.d. ADR-05)](#37-architecture-decision-records-adr-01-sd-adr-05)
  - [3.8 Requirements Traceability Matrix (RTM)](#38-requirements-traceability-matrix-rtm)
  - [3.9 Perancangan UI/UX Mobile-First, Data Awal (Seed Data) & Skenario Demo](#39-perancangan-uiux-mobile-first-data-awal-seed-data--skenario-demo)
- [BAGIAN IV — RENCANA PROYEK LENGKAP SESUAI MARCHEWKA (2015) EDISI KE-5](#bagian-iv--rencana-proyek-lengkap-sesuai-marchewka-2015-edisi-ke-5)
  - [4.1 Metodologi Proyek: Integrasi PLC, SDLC & Learning Cycles (Marchewka Bab 2)](#41-metodologi-proyek-integrasi-plc-sdlc--learning-cycles-marchewka-bab-2)
  - [4.2 Project Charter & Project Infrastructure (Marchewka Bab 4 Fig. 4.5)](#42-project-charter--project-infrastructure-marchewka-bab-4-fig-45)
  - [4.3 Scope Management Plan, DSC, WBS & Scope Change Control (Marchewka Bab 5)](#43-scope-management-plan-dsc-wbs--scope-change-control-marchewka-bab-5)
  - [4.4 Schedule, Critical Path, PERT, Gantt Chart & Cost Baseline (Marchewka Bab 6)](#44-schedule-critical-path-pert-gantt-chart--cost-baseline-marchewka-bab-6)
  - [4.5 Risk Management Plan & Quality Plan (Marchewka Bab 7)](#45-risk-management-plan--quality-plan-marchewka-bab-7)
  - [4.6 Stakeholder Analysis, Communications Plan & EVM Control Framework (Marchewka Bab 8)](#46-stakeholder-analysis-communications-plan--evm-control-framework-marchewka-bab-8)
  - [4.7 Referensi & Glosarium Terminologi](#47-referensi--glosarium-terminologi)

---

## Ringkasan Eksekutif

**KriyaEkspor Indonesia** merupakan inisiatif transformasi digital konsorsium koperasi perajin, Dinas Perindustrian, dan eksportir yang menghimpun **1.200 bengkel** kerajinan kayu, rotan, dan furnitur, **40 pemasok bahan**, serta **60 pembeli** di **Jepara, Yogyakarta, dan Bali**. Saat ini, pesanan ekspor sering terlambat (*lead time* rata-rata **45 hari**), tingkat lolos inspeksi pertama baru **68%**, validitas bukti asal bahan baru **65%**, tingkat perajin aktif baru **30%**, perajin dengan pembeli baru **15%**, dan margin bersih perajin hanya **12%**.

Tantangan proyek ini bukan semata teknis, melainkan **sosio-teknis** (*socio-technical*, Marchewka Bab 1): terdapat ketegangan kepentingan antar-aktor—perajin khawatir desain ditiru dan Harga Pokok Produksi (HPP) bocor ke pesaing/eksportir; eksportir menuntut transparansi kapasitas, mutu, dan legalitas asal bahan; pemasok kecil khawatir tersisih akibat dokumen belum lengkap; sementara kewenangan verifikasi legalitas tetap berada pada lembaga verifikasi independen. Di sisi lapangan, konektivitas internet tidak merata, literasi digital bervariasi, data historis belum terstandar, dan jadwal harus memperhitungkan musim puncak ekspor serta jeda pengeringan kayu.

Dokumen ini merumuskan:
1. **Business Case & MOV** yang memilih alternatif **Digitalisasi Bertahap berbasis komponen *open-source* dan standar terbuka** (Skor tertinggi **3,95/5,00**, NPV 5 tahun **Rp1.837 juta**, ROI **215%**, Payback **2,15 tahun**).
2. **Analisis User Story (17 *user story* aktif + 1 *Won't*, dengan US-10 dan US-11 dipecah menjadi 10a/10b dan 11a/11b)** yang diturunkan langsung dari 6 indikator MOV dan diprioritaskan dengan **MoSCoW**.
3. **System Design yang dapat dipertahankan (*defensible*)** dalam bentuk **Progressive Web App (PWA) *Mobile-First* & *Offline-First***, lengkap dengan mekanisme teknis penjaga kepentingan setiap aktor (*Data Tiering* privasi HPP, *Dynamic Watermark* & *Access Request* proteksi IP desain, *SHA-256 Document Hash*, status *Terverifikasi Bertahap* bagi pemasok kecil, *Immutable Audit Log*, dan *Offline Sync Queue*).
4. **Rencana Proyek Lengkap** mengacu pada **Marchewka (2015) Edisi ke-5 Bab 1–8**: integrasi PLC–SDLC–LLC (3 iterasi *strict stage-gate*), Project Charter, WBS *100% Rule* (7 elemen level-1), jadwal CPM/PERT **164 hari kerja** (≤ 168 hari / 8 bulan; seluruh pelatihan selesai sebelum musim puncak hari ke-106), *Cost Baseline* **Rp1.835 juta** + *Contingency Reserve* **Rp165 juta** = **BAC Rp2.000 juta**, Risk Register 16 risiko (EMV Rp164,50 juta), Quality Plan, Stakeholder Analysis, Communications Plan, dan kerangka kendali EVM.

---

# BAGIAN I — KONSEPTUALISASI, MOV & BUSINESS CASE (Marchewka Bab 1 & Bab 3)

## 1.1 Latar Belakang Kasus & Permasalahan Bisnis

Ekosistem kerajinan dan furnitur ekspor di Jepara, Yogyakarta, dan Bali menghadapi empat hambatan struktural utama dalam rantai nilai (*Pemasok Kayu/Rotan → Bengkel Perajin → Inspeksi & Konsolidasi → Eksportir/Pembeli*):
1. **Ketidakpastian Kapasitas & Spesifikasi:** Kapasitas riil bengkel tidak terlihat dan perubahan spesifikasi tidak terdokumentasi rapi, menyebabkan penumpukan antrean, *rework*, dan keterlambatan pengiriman (rata-rata 45 hari; lolos inspeksi pertama hanya 68%).
2. **Fragmentasi Bukti Legalitas Bahan:** Dokumen asal kayu/rotan tersebar di berbagai pemasok (hanya 65% batch memiliki bukti asal valid), mengancam akses pasar ekspor yang mensyaratkan legalitas bahan. Verifikasi legalitas mutlak menjadi kewenangan lembaga verifikasi resmi.
3. **Konflik Kepercayaan Antar-Aktor:**
   - **Perajin & Desainer** takut file desain asli ditiru pihak lain dan struktur HPP diketahui pesaing atau dimanfaatkan eksportir untuk menekan harga beli.
   - **Eksportir & Pembeli** menuntut transparansi kapasitas produksi, status mutu, dan keabsahan asal bahan.
   - **Pemasok Kecil** (bagian dari 40 pemasok) khawatir tersingkir dari rantai pasok karena kelengkapan dokumen administratif belum sebaik pemasok besar.
4. **Kendala Lingkungan Lapangan:** Akses internet tidak merata di sentra bengkel, literasi digital perajin rendah–menengah, data historis belum terstandar, adanya musim puncak permintaan ekspor (bulan ke-6–7 / hari kerja ke-106–147), jeda pengeringan kayu (±10–14 hari per siklus), ketergantungan jadwal inspeksi lembaga, serta kewajiban menjaga layanan rutin agar tidak terganggu.

### Asumsi Global Perencanaan
1. **Batas Sumber Daya Kasus:** Anggaran maksimum **Rp2.000 juta** (termasuk *contingency*), durasi maksimum **8 bulan** (±168 hari kerja, 21 hari kerja/bulan), pilot maksimum **3 lokasi layanan** (Jepara, Yogyakarta, Bali), dan tim inti maksimum **8 personel**.
2. **Populasi Pilot:** 3 lokasi pilot mencakup **±180 bengkel** (±60 bengkel per lokasi) dari total populasi ekosistem **1.200 bengkel**.
3. **Pemisahan Biaya Sistem vs Non-Sistem (Soal 2 vs Soal 6):** "Biaya awal" alternatif pada analisis *Business Case* dimaknai sebagai biaya pengadaan/pengembangan sistem & infrastruktur inti (**Rp900 juta** untuk alternatif terpilih). Biaya proyek non-sistem (manajemen proyek, studi lapangan/standar data, QA independen, pelatihan, pendampingan pilot, serah terima) bersifat identik lintas alternatif dan diintegrasikan penuh pada *Cost Baseline* proyek di Bagian IV.
4. **Musim Puncak Ekspor:** Jatuh pada bulan ke-6 s.d. ke-7 (**hari kerja ke-106 s.d. ke-147**). Seluruh pelatihan tatap muka dan migrasi data utama dijadwalkan **selesai sebelum hari ke-106**.

---

## 1.2 Team Charter (Marchewka Bab 1)

Sesuai Marchewka Bab 1 (hal. 15–16) dan Bab 4 (*Project Environment — Culture*), *Team Charter* disusun di awal proyek untuk menyepakati tata kelola internal tim.

- **Nama Tim Proyek:** Tim *KriyaSync Konsultan & Internal Konsorsium*
- **Tujuan Tim (*Team Goal*):** Menghasilkan perencanaan proyek, perancangan sistem *defensible*, dan aplikasi PWA *offline-first* yang operasional pada 3 lokasi pilot guna mewujudkan MOV KriyaEkspor Indonesia dalam batas anggaran Rp2.000 juta dan durasi 8 bulan.
- **Nilai Tim (*Team Values*):** (1) Transparansi data & kejujuran pelaporan (*no surprises*); (2) Empati terhadap pengguna lapangan (desain sederhana untuk literasi beragam); (3) Keamanan & keadilan bagi pihak rentan (perajin & pemasok kecil); (4) Disiplin kualitas (*working software over paperwork*).
- **Kode Etik (*Code of Ethics*):** Menjaga kerahasiaan data HPP dan Hak Kekayaan Intelektual (IP) desain perajin/desainer; tidak merekayasa laporan progres atau hasil uji; melaporkan risiko/kabar buruk sedini mungkin beserta alternatif solusi kepada *Project Board*.
- **Aturan Kerja & Resolusi Konflik Internal:**
  - *Daily Stand-up* 15 menit setiap pagi (daring/luring) dan *Sprint/Iteration Review* di setiap *stage-gate*.
  - Keputusan teknis harian diputuskan oleh *Tech Lead* dengan persetujuan *Project Manager*; perubahan ruang lingkup mengacu pada prioritas MoSCoW dan *Change Control*.
  - Eskalasi konflik internal tim: diskusi langsung (maks. 2 hari kerja) → mediasi PM → eskalasi ke *Project Board* bila menyangkut kebijakan atau pihak eksternal.

---

## 1.3 Measurable Organizational Value (MOV) & Project Objectives

### a. Kritik Klaim Sponsor & Prioritas Dimensi Dampak (Marchewka Bab 3 Fig. 3.3)
Klaim awal sponsor bahwa *"semua fitur selesai tepat waktu = keberhasilan proyek"* **keliru secara konseptual**. Menurut Marchewka Bab 1 & Bab 3 (hal. 10, 61–62), penyelesaian fitur tepat waktu hanyalah **output** (*project management success*), bukan **outcome** (*organizational value*). Suatu proyek TI dapat selesai tepat waktu, sesuai anggaran, dan bebas cacat secara teknis (*technical success*), tetapi tetap menjadi **kegagalan organisasi** (*organizational failure*) apabila perajin tidak aktif menggunakannya atau bukti legalitas bahan tidak dipercaya eksportir.

| Prioritas | Dimensi Dampak | Bobot | Nilai yang Dituju (Fig. 3.4) | Argumentasi Bisnis |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Strategic** | 25% | *Better* & *Do More* | Bukti asal bahan valid (*baseline* 65%) adalah syarat mutlak akses pasar ekspor. Tanpa kepatuhan legalitas, nilai bisnis lain tidak dapat terealisasi. |
| **1** | **Financial** | 25% | *Better* & *Cheaper* | Peningkatan margin bersih perajin per pesanan (*baseline* 12%) merupakan tujuan utama pembentukan konsorsium. |
| **3** | **Operational** | 20% | *Faster* & *Better* | Peningkatan lolos inspeksi pertama (68%) dan percepatan waktu pemenuhan (45 hari) menjadi penggerak efisiensi (*rework* turun) dan kepercayaan eksportir. |
| **4** | **Customer** | 15% | *Do More* | Persentase perajin mendapat pembeli baru (15%) menandakan pertumbuhan pasar, namun sangat dipengaruhi faktor eksternal (permintaan global). |
| **4** | **Social** | 15% | *Better* & *Do More* | Inklusi perajin dan pemasok kecil (*perajin aktif* 30%). Berfungsi juga sebagai syarat batas (*guardrail*): efisiensi tidak boleh menyingkirkan pelaku kecil. |

### b. Rumusan MOV Statement
Sesuai **Marchewka Bab 3 (hal. 61–66)**, MOV hanya menyatakan **nilai bisnis terukur dan rentang waktu pencapaian manfaatnya** (bukan teknologi implementasi dan bukan batas jadwal/anggaran proyek yang termasuk *Project Objectives*):

> **MOV Statement:**
> *"Proyek KriyaEkspor Indonesia dinyatakan berhasil apabila dalam **6 bulan setelah implementasi di 3 lokasi pilot** (Jepara, Yogyakarta, dan Bali), ekosistem konsorsium mencapai: (1) peningkatan pesanan lolos inspeksi pertama dari **68% menjadi ≥90%**; (2) pengurangan waktu pemenuhan pesanan dari **45 hari menjadi ≤30 hari**; (3) peningkatan batch dengan bukti asal bahan valid dari **65% menjadi ≥95%**; (4) peningkatan perajin aktif dari **30% menjadi ≥85%**; (5) peningkatan perajin yang memperoleh pembeli baru dari **15% menjadi ≥35%**; dan (6) peningkatan margin bersih perajin per pesanan dari **12% menjadi ≥18%**, dengan ambang keberhasilan minimum yang disepakati sebesar **penutupan ≥70% selisih baseline menuju target**."*

**Verifikasi 4 Kriteria MOV (Marchewka Bab 3 hal. 61):**
- **Measurable:** Seluruh 6 indikator berbentuk angka/persentase/hari dengan *baseline*, target penuh, ambang minimum 70%, dan jendela waktu 6 bulan pasca-*go-live*.
- **Provides Value:** Berfokus pada hasil bisnis (*better, faster, cheaper, do more*)—legalitas ekspor, keandalan pemenuhan, inklusi, dan margin perajin—tanpa mengikat pada merek teknologi tertentu.
- **Agreed Upon:** Disahkan secara formal dalam *Project Charter* oleh *Project Board* (konsorsium, dinas, eksportir, perwakilan perajin & pemasok kecil) sebelum eksekusi.
- **Verifiable:** Setiap indikator memiliki pemilik manfaat (*benefit owner*), sumber data objektif, serta mekanisme audit sampel independen.

### c. Measurement Matrix & Pemisahan Atribusi Dampak
Aturan ambang minimum: $\text{Ambang Min} = \text{Baseline} + 70\% \times (\text{Target} - \text{Baseline})$ (dibulatkan).

| Indikator MOV | Dimensi | Baseline | Target Penuh | Ambang Min (70%) | Waktu Evaluasi | Pemilik Manfaat (*Benefit Owner*) | Metode & Sumber Data |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| Pesanan lolos inspeksi pertama (%) | Operational | 68% | ≥90% | **84%** | 6 bln pasca *go-live* | Ketua Koperasi (QC) | Log hasil inspeksi sistem (dihitung dari inspeksi resmi), diaudit sampel 10% oleh inspektur independen. |
| Waktu pemenuhan pesanan (hari) | Operational | 45 hari | ≤30 hari | **35 hari** | 6 bln pasca *go-live* | Koordinator Operasi Koperasi | Rata-rata selisih *timestamp* pesanan dikonfirmasi hingga barang dikirim. |
| Perajin mendapat pembeli baru (%) | Customer | 15% | ≥35% | **29%** | 6 bln pasca *go-live* | Eksportir & Koperasi | Proporsi perajin dengan ≥1 pembeli baru (tidak bertransaksi 12 bln terakhir), terkonfirmasi pembeli. |
| Batch dengan bukti asal valid (%) | Strategic | 65% | ≥95% | **86%** | 6 bln pasca *go-live* | Dinas & Lembaga Verifikasi | Batch berstatus *Terverifikasi Sah* oleh lembaga berwenang dibagi total batch. |
| Perajin aktif (%) | Social | 30% | ≥85% | **69%** | 6 bln pasca *go-live* | Pengurus Koperasi | Bengkel dengan ≥1 transaksi/pembaruan status dalam 30 hari dibagi bengkel pilot terdaftar. |
| Margin bersih perajin/pesanan (%) | Financial | 12% | ≥18% | **16%** | 6 bln pasca *go-live* | Perajin (agregasi Koperasi) | Median margin dari catatan biaya privat perajin (terlindungi), divalidasi survei anonim. |

**Pemisahan Kontribusi TI, Intervensi Non-TI, dan Faktor Eksternal:**

| Indikator | Kontribusi Sistem TI | Intervensi Non-TI (Organisasi) | Faktor Eksternal (Di Luar Kendali) |
| :--- | :--- | :--- | :--- |
| Lolos inspeksi pertama | Spesifikasi terversi, *checklist* QC digital & bukti foto | SOP QC baku, pelatihan QC, standar mutu bahan | Kualitas kayu alam, kadar air/cuaca |
| Waktu pemenuhan | Visibilitas kapasitas bengkel, pembagian kerja, konsolidasi | Disiplin jadwal bengkel, kebijakan antrean | Musim puncak ekspor, jadwal inspeksi, logistik |
| Pembeli baru | Katalog desain terkurasi & profil kapasitas terverifikasi | Pemasaran konsorsium, kebijakan eksportir | Permintaan pasar global, kurs valas |
| Bukti asal valid | Pencatatan *batch*, validasi format, *SHA-256 hash* (integritas/duplikasi), *audit trail* | Klinik dokumen pemasok kecil oleh Dinas | Ketersediaan dokumen legal dari hulu |
| Perajin aktif | Aplikasi PWA *offline-first* sederhana & ringan | Insentif koperasi, *champion* lokal, *coaching* | Kualitas sinyal seluler, literasi dasar |
| Margin bersih | Pengurangan *rework*, transparansi kalkulasi HPP privat | Negosiasi harga adil, skema bagi hasil konsorsium | Fluktuasi harga kayu/rotan & kurs |

> **Metode Isolasi Atribusi:** Menggunakan desain evaluasi *difference-in-differences* dengan membandingkan 180 bengkel pilot terhadap sampel bengkel pembanding non-pilot pada periode dan musim yang sama.

### d. Project Objectives (Triple Constraint + Quality)
Sesuai **Marchewka Bab 3 Fig. 3.2**, *Project Objectives* merupakan pilar pendukung pencapaian MOV:

| Project Objective | Target Terukur |
| :--- | :--- |
| **Scope** | Seluruh kebutuhan prioritas **Must** (dan **Should** versi terukur) selesai dalam 3 iterasi dan beroperasi penuh di 3 lokasi pilot (Jepara, Yogyakarta, Bali), lengkap dengan pelatihan & serah terima. |
| **Schedule** | Pilot stabil dan serah terima selesai dalam **≤ 8 bulan** (**≤ 168 hari kerja**; rencana baseline **164 hari kerja**). |
| **Budget** | Total pengeluaran proyek **≤ Rp2.000 juta** (*Cost Baseline* Rp1.835 juta + *Contingency Reserve* Rp165 juta). |
| **Quality** | **0 cacat kritis** saat UAT; skor kegunaan **SUS ≥ 70**; keberhasilan sinkronisasi *offline* **≥ 98%**; kelengkapan data pilot **≥ 95%**; kepatuhan penuh privasi HPP & proteksi IP desain. |

**Mengapa Proyek Tepat Waktu Masih Dapat Gagal Mencapai MOV?**
1. **Kegagalan Adopsi Lapangan:** Seluruh modul rilis di bulan ke-8, tetapi antarmuka rumit atau sinkronisasi *offline* gagal di daerah sinyal lemah → perajin kembali memakai catatan manual (perajin aktif mandek di bawah 50%).
2. **Defisit Kepercayaan Keamanan:** Fitur katalog dan kapasitas lengkap, tetapi data HPP bocor atau desain mudah diunduh tanpa proteksi → perajin/desainer menarik diri dari ekosistem.
3. **Kualitas Data & Dokumen Hulu Rendah:** Modul pencatatan *batch* berjalan, tetapi pemasok kecil tidak didampingi sehingga persentase batch lolos verifikasi lembaga tetap rendah dan eksportir tidak mempercayai sistem.

---

## 1.4 Business Case Lengkap (Template Figure 3.6 Marchewka)

### a. Identifikasi 4 Alternatif Investasi & Screening Kelayakan (Step 3–4 Marchewka)

| Alternatif | Biaya Awal Sistem (Jt Rp) | Durasi Sistem (Bln) | Biaya Operasi/Thn (Jt Rp) | Kelayakan Ekonomi, Teknis & Organisasi |
| :--- | :---: | :---: | :---: | :--- |
| **1. Bangun Sendiri (*Custom*)** | 1.900 | 8 | 180 | **Risiko Tinggi.** Biaya sistem saja sudah menyerap 95% pagu proyek (Rp2.000 jt), tidak menyisakan ruang untuk biaya non-sistem (pelatihan/pendampingan) dan *slack* jadwal = 0. Butuh tim TI internal kuat yang belum dimiliki konsorsium. |
| **2. SaaS Komersial** | 600 | 3 | 290 | **Kurang Layak secara Fungsional & Keberlanjutan.** Cepat diluncurkan, tetapi sangat kaku untuk kebutuhan unik (*batch* legalitas kayu lokal, *offline-first* sinyal lemah, *data tiering* HPP & watermark desain), biaya langganan tertinggi, serta risiko *vendor lock-in*. |
| **3. Kustomisasi Open Source (OSS)** | 1.200 | 6 | 160 | **Layak dengan Catatan.** Fleksibel dan bebas biaya lisensi, tetapi belanja awal cukup besar (Rp1.200 jt) sehingga menyempitkan ruang dana intervensi non-TI serta butuh kapabilitas kustomisasi tinggi sekaligus di awal. |
| **4. Digitalisasi Bertahap (Berbasis Komponen OSS & Standar Terbuka)** | **900** | **5** | **130** | **Paling Layak (Direkomendasikan).** Biaya awal dan operasi terendah, selaras dengan kebutuhan yang masih perlu divalidasi lewat *Learning Cycles*, menyisakan ruang anggaran untuk pelatihan/adopsi/QA dalam batas Rp2.000 juta, dan bebas *vendor lock-in*. |

> **Catatan Rekonsiliasi Durasi (5 Bulan di Business Case vs 7,8 Bulan / 164 Hari Kerja di Jadwal Proyek):**
> Durasi **5 bulan** pada tabel alternatif *Business Case* merepresentasikan durasi inti pengadaan dan konstruksi perangkat lunak untuk perbandingan relatif antar-alternatif. Pada rencana proyek *end-to-end* (Bagian IV), durasi total menjadi **164 hari kerja (±7,8 bulan)** karena mencakup fase inisiasi, studi lapangan 3 lokasi, validasi *stage-gate* dan pilot lapangan (termasuk siklus pengeringan kayu 10–14 hari), stabilisasi pasca-musim puncak, serta serah terima operasional.

### b. Total Cost of Ownership (TCO) & Analisis Finansial 5 Tahun (Step 5–7 Marchewka)

**Asumsi Transparan Analisis Finansial:**
- **Tingkat Diskonto (*Discount Rate / Hurdle Rate*):** **12%/tahun**, biaya awal sistem pada $t = 0$, arus kas akhir tahun, horizon 5 tahun.
- **Fraksi Operasi Tahun ke-1:** $\frac{12 - \text{Durasi}}{12}$ → Bangun sendiri `0,33` (4/12), SaaS `0,75` (9/12), OSS `0,50` (6/12), Bertahap `0,58` (7/12).
- **Pertumbuhan Bengkel Pengguna Aktif (Thn 1 → Thn 5):** `180 → 300 → 420 → 540 → 600` bengkel (15% hingga 50% dari 1.200 bengkel).
- **Manfaat Finansial Dasar per Bengkel per Tahun:** **Rp3,0 juta/bengkel/tahun**, dihitung dari: kenaikan margin +2 poin persentase × 6 pesanan × Rp20 juta = Rp2,4 juta + hemat *rework*/penalti Rp0,9 juta + margin pesanan baru Rp0,7 juta = subtotal Rp4,0 juta × **75% atribusi TI** = **Rp3,0 juta**.
- **Faktor Kecocokan Manfaat (*Fit Factor*):** Bangun sendiri `1,0`; SaaS `0,6`; Kustomisasi OSS `0,9`; Digitalisasi Bertahap `0,8`.

#### Rincian Arus Kas 5 Tahun — Alternatif Terpilih (Digitalisasi Bertahap, dalam Juta Rp)

| Komponen Arus Kas | Thn 0 | Thn 1 (fraksi 7/12) | Thn 2 | Thn 3 | Thn 4 | Thn 5 | Total (Nominal) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Bengkel Aktif | 0 | 180 | 300 | 420 | 540 | 600 | — |
| **Arus Kas Masuk (Manfaat Finansial × 0,8)** | 0,0 | 252,0 | 720,0 | 1.008,0 | 1.296,0 | 1.440,0 | **4.716,0** |
| **Arus Kas Keluar (TCO: Awal + Operasi)** | (900,0) | (75,8) | (130,0) | (130,0) | (130,0) | (130,0) | **(1.495,8)** |
| **Net Cash Flow (NCF)** | **(900,0)** | **176,2** | **590,0** | **878,0** | **1.166,0** | **1.310,0** | **3.220,2** |
| **Discounted Cash Flow (r = 12%)** | (900,0) | 157,3 | 470,3 | 624,9 | 741,0 | 743,3 | **NPV = 1.836,9** |
| **Kumulatif NCF (Nominal, untuk Payback)** | (900,0) | (723,8) | (133,8) | 744,2 | 1.910,2 | 3.220,2 | **Payback = 2,15 thn** |

#### Ringkasan Perbandingan Finansial 4 Alternatif (Horizon 5 Tahun, r = 12%)

| Alternatif | Total Manfaat (Jt Rp) | TCO 5 Thn (Jt Rp) | NPV (Jt Rp) | ROI 5 Thn | Payback Period |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Bangun Sendiri | 5.760 | 2.680 | 1.384 | 115% | 2,98 tahun |
| SaaS | 3.591 | 1.978 | 835 | 82% | 2,70 tahun |
| Kustomisasi OSS | 5.265 | 1.920 | 1.810 | 174% | 2,40 tahun |
| **Digitalisasi Bertahap (Terpilih)** | **4.716** | **1.496** | **1.837** | **215%** | **2,15 tahun** |

**Manfaat Nonfinansial (*Intangible Benefits*, tidak dimonetisasi, masuk dalam *Scoring Model*):** Kepatuhan & reputasi legalitas ekspor nasional, perlindungan Hak Kekayaan Intelektual (IP) desain lokal, transparansi kapasitas ekosistem, inklusi pemasok kecil, dan terstandarnya data produksi untuk kebijakan Dinas Perindustrian.

### c. Weighted Scoring Model & Uji Sensitivitas (Step 7–8 Marchewka)
Skor Biaya (*reverse-scored* skala 1–5): $\text{Skor} = 1 + 4 \times \frac{\text{TCO}_{\max} - \text{TCO}}{\text{TCO}_{\max} - \text{TCO}_{\min}}$.

| Kriteria Evaluasi | Bobot | Bangun Sendiri | SaaS | Kustomisasi OSS | Digitalisasi Bertahap |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Kesesuaian MOV (batch, offline, akses desain) | 25% | 5 | 2 | 4 | 3 |
| Risiko (jadwal, teknis, adopsi) *(reverse-scored)* | 20% | 2 | 4 | 3 | 4 |
| Biaya (TCO 5 tahun) *(reverse-scored)* | 20% | 1,0 | 3,4 | 3,6 | 5,0 |
| Kesesuaian Geografi & Literasi (*offline-first*) | 15% | 5 | 2 | 4 | 4 |
| Kesesuaian Kapasitas Organisasi | 10% | 2 | 5 | 3 | 4 |
| Keberlanjutan & Anti *Lock-in* | 10% | 3 | 2 | 4 | 4 |
| **Total Skor Tertimbang** | **100%** | **3,10** | **2,98** | **3,62** | **3,95** |

**Hasil Uji Sensitivitas (NPV dalam Juta Rp & Perubahan Bobot):**

| Skenario Uji | Bangun Sendiri | SaaS | Kustomisasi OSS | Digitalisasi Bertahap |
| :--- | :---: | :---: | :---: | :---: |
| Skenario Dasar (r = 12%) | 1.384 | 835 | 1.810 | **1.837** |
| Manfaat Turun −30% | 236 | 111 | 756 | **890** |
| Biaya Naik +20% | 896 | 519 | 1.469 | **1.573** |
| Skenario Terburuk (Manfaat −30% & Biaya +20%) | −252 *(Rugi)* | −206 *(Rugi)* | 415 | **626** *(Tahan Banting)* |
| Diskonto 8% / 16% | 1.847 / 997 | 1.047 / 659 | 2.229 / 1.460 | **2.215 / 1.521** |

- **Ketahanan Bobot:** Digitalisasi Bertahap tetap peringkat #1 meski bobot MOV dinaikkan hingga 40% (`3,76` vs OSS `3,70`). Kustomisasi OSS baru menyalip jika bobot MOV **> 44%**.
- **Rekomendasi Final:** Pilih **Digitalisasi Bertahap dengan komponen *open-source* dan standar terbuka** karena memiliki skor tertinggi, NPV tertinggi, *payback* tercepat, paling tahan terhadap skenario terburuk, serta menyisakan ruang anggaran untuk pelatihan dan pendampingan non-TI.

---

# BAGIAN II — ANALISIS KEBUTUHAN BERBASIS USER STORY (Marchewka Bab 2 & Bab 5)

## 2.1 Pemetaan Aktor & Persona Pengguna

| Kode Aktor | Nama Aktor | Peran dalam Ekosistem | Profil Perangkat & Konektivitas | Kepentingan Utama yang Wajib Dijaga |
| :---: | :--- | :--- | :--- | :--- |
| **ACT-01** | **Perajin / Pemilik Bengkel** | Produsen kerajinan kayu/rotan/furnitur (1.200 bengkel; 180 pilot) | Smartphone Android kelas menengah/bawah; **sinyal tidak stabil (butuh offline)**; literasi digital dasar–menengah | Margin naik, input cepat & sederhana, **HPP tidak bocor**, desain tidak dicuri, mendapat pesanan adil |
| **ACT-02** | **Desainer** | Pembuat rancangan produk & spesifikasi teknis | Smartphone / Tablet / Laptop; konektivitas sedang–baik | **Perlindungan Hak Kekayaan Intelektual (IP)**, kontrol akses berkas penuh, atribusi royalti/hak cipta |
| **ACT-03** | **Pemasok Bahan (Kecil & Besar)** | Penyedia kayu/rotan dan dokumen asal bahan (40 pemasok) | Smartphone Android; sebagian pemasok kecil di area sinyal lemah & dokumen belum lengkap | **Tidak tersingkir secara sepihak**, kejelasan syarat dokumen, status transisi *Terverifikasi Bertahap* |
| **ACT-04** | **Eksportir / Pembeli** | Penerima produk & penghubung pasar global (60 pembeli) | Laptop / Smartphone; internet stabil | **Transparansi kapasitas riil, status mutu QC, dan validitas legalitas bahan** untuk kepastian pengiriman ekspor |
| **ACT-05** | **Lembaga Verifikasi** | Otoritas independen pemeriksa & pengesah dokumen legalitas bahan | Laptop / Smartphone; internet stabil | **Kewenangan verifikasi legalitas tetap penuh di lembaga**; sistem hanya membantu pencatatan & jejak audit |
| **ACT-06** | **Dinas Perindustrian** | Regulator daerah & fasilitator klinik dokumen | Laptop / Tablet; internet stabil | Kepastian layanan, pemantauan inklusi pemasok kecil & kepatuhan legalitas wilayah |
| **ACT-07** | **Admin / Operator Koperasi** | Koordinator operasi, konsolidasi pengiriman, dan *data steward* | Smartphone / Laptop; internet sedang–stabil | Kelancaran pembagian kerja, konsolidasi tepat waktu, kualitas data, dan pemantauan indikator MOV |
| **ACT-07a** | **Inspektur QC** *(sub-peran Admin/Operator Koperasi atau petugas yang ditunjuk; hak tambah-saja pada inspeksi resmi)* | Pemeriksa mutu resmi sebelum pengiriman dan penentu kelulusan QC (*First-Pass Yield*) | Smartphone / Tablet; dukungan *offline* | **Hasil inspeksi objektif dan tidak dapat diubah** (*append-only*, terpisah dari *self-check* perajin) |

---

## 2.2 Product Backlog & User Stories Lengkap

Estimasi kompleksitas menggunakan skala Fibonacci (*Poker Planning*, Marchewka Bab 5 hal. 136: `1, 2, 3, 5, 8, 13` *story points*).

| ID Story | FR | Aktor | User Story (*As a ... I want ... So that ...*) | Acceptance Criteria (*Given–When–Then*) | MoSCoW | Iterasi | SP | Kaitan MOV |
| :--- | :---: | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| **US-01** | FR-01 | Perajin | *Sebagai* Perajin, *saya ingin* mengisi dan memperbarui profil bengkel serta sisa kapasitas produksi mingguan lewat ponsel (maks. 10 menit), *sehingga* eksportir dan koperasi mengetahui kesanggupan bengkel saya tanpa salah jadwal. | **Given** Perajin login ke aplikasi (online/offline), **When** mengisi profil (lokasi, spesialisasi kayu/rotan, kapasitas mingguan, status aktif), **Then** data tersimpan lokal & tersinkronisasi; waktu pengisian ≤10 menit. | **Must** | It-1 | 5 | Waktu pemenuhan, Pembeli baru |
| **US-02** | FR-02 | Desainer | *Sebagai* Desainer, *saya ingin* mengunggah katalog desain dengan pemisahan antara metadata publik (*thumbnail* buram/ringkas) dan berkas desain penuh (*blueprint* CAD/PDF) yang hanya terbuka atas izin saya, *sehingga* karya saya dapat dipasarkan tanpa risiko pencurian IP. | **Given** Desainer mengunggah desain baru, **When** mengatur level akses = *Restricted*, **Then** pengguna umum hanya melihat metadata & *thumbnail* ber-watermark, sedangkan berkas penuh terkunci hingga izin disetujui (*Access Grant*). | **Must** | It-1 | 8 | Pembeli baru, Perajin aktif |
| **US-03** | FR-02 | Perajin / Eksportir | *Sebagai* Perajin atau Eksportir, *saya ingin* mengajukan izin akses berkas desain penuh yang otomatis dibubuhi *dynamic watermark* (nama pengunduh + waktu) dan tercatat di log, *sehingga* kolaborasi produksi berjalan legal dan akuntabel. | **Given** pengguna melihat katalog, **When** menekan "Ajukan Akses" lalu disetujui Desainer, **Then** sistem membuka pratinjau/unduhan dengan *watermark* dinamis identitas pengguna & mencatat entri permanen di `audit_logs`. | **Must** | It-2 | 5 | Pembeli baru, Kepercayaan |
| **US-04** | FR-03 | Eksportir | *Sebagai* Eksportir, *saya ingin* membuat permintaan penawaran (*RFQ*) dan pesanan ekspor dengan spesifikasi terversi (*v1, v2, ...*) yang mengacu pada kapasitas bengkel, *sehingga* tidak ada kesalahpahaman spesifikasi saat produksi. | **Given** Eksportir memilih produk & tenggat kirim, **When** membuat pesanan dan mengubah spesifikasi, **Then** sistem menyimpan riwayat versi spesifikasi secara eksplisit & meminta persetujuan ulang Perajin (*change log*). | **Must** | It-1 | 5 | Waktu pemenuhan, Lolos inspeksi |
| **US-05** | FR-03 | Perajin | *Sebagai* Perajin, *saya ingin* menerima, menegosiasikan, atau menolak pesanan sesuai kapasitas bengkel serta memperbarui progres produksi (*Diterima → Bahan Siap → Produksi → Pengeringan → Siap QC*), *sehingga* jadwal bengkel realistis dan transparan. | **Given** ada pesanan masuk, **When** Perajin menerima pesanan, **Then** kuota kapasitas bengkel berkurang otomatis dan *timestamp* penerimaan tercatat untuk perhitungan *lead time*. | **Must** | It-1 | 5 | Waktu pemenuhan |
| **US-06** | FR-05 | Pemasok / Perajin | *Sebagai* Pemasok atau Perajin, *saya ingin* mencatat *batch* asal bahan (jenis kayu/rotan, volume, pemasok, foto dokumen SVLK/nota) yang menghasilkan kode unik *batch* dan *hash* SHA-256 otomatis, *sehingga* asal bahan dapat ditelusuri, integritas berkas terjaga, dan duplikasi berkas identik terdeteksi; keaslian dokumen tetap diputuskan Lembaga Verifikasi. | **Given** bahan diterima di bengkel (online/offline), **When** menginput data *batch* & melampirkan foto dokumen, **Then** sistem memvalidasi kelengkapan format, menghitung *SHA-256 hash* dokumen, mendeteksi duplikasi *hash*, menghitung ulang hash di server, serta mengecek duplikasi metadata (nomor dokumen + pemasok + tanggal terbit), dan menghasilkan kode batch unik (`BCH-YYYY-XXX`). | **Must** | It-2 | 8 | Bukti asal valid |
| **US-07** | FR-05 | Pemasok Kecil & Dinas | *Sebagai* Pemasok Kecil yang dokumennya belum lengkap, *saya ingin* tetap dapat mendaftarkan *batch* dengan status **"Terverifikasi Bertahap (Masa Pembinaan)"** dan melihat jadwal klinik dokumen Dinas, *sehingga* saya tidak tersingkir dari pesanan sambil melengkapi legalitas. | **Given** Pemasok Kecil terdaftar dalam program pembinaan Dinas, **When** menginput *batch* dengan dokumen parsial, **Then** sistem memberi tag `PENDING_COACHING` (*Terverifikasi Bertahap*) dengan tenggat masa tenggang (mis. 90 hari) dan menampilkannya pada daftar pendampingan Dinas. | **Must** | It-2 | 5 | Bukti asal valid, Inklusi (Social) |
| **US-08** | FR-05 | Lembaga Verifikasi | *Sebagai* Petugas Lembaga Verifikasi, *saya ingin* meninjau antrean dokumen *batch* asal bahan dan menetapkan keputusan resmi (**Sah / Perlu Revisi / Ditolak**) beserta catatan resmi, *sehingga* kewenangan verifikasi legalitas tetap sepenuhnya berada di lembaga kami. | **Given** Petugas Lembaga Verifikasi login, **When** membuka *batch* berstatus `MENUNGGU_VERIFIKASI` dan menetapkan status `SAH` / `REVISI` / `DITOLAK`, **Then** status resmi tersimpan *immutable* dengan ID petugas & *timestamp*; aktor lain (termasuk Admin Koperasi) tidak dapat mengubah keputusan tersebut. | **Must** | It-2 | 5 | Bukti asal valid |
| **US-09** | FR-06 | Perajin / Inspektur QC | *Sebagai* Perajin atau Inspektur QC, *saya ingin* mengisi *checklist* inspeksi mutu digital (dimensi, kadar air kayu, *finishing*, kesesuaian spesifikasi + foto bukti) secara *offline* sebelum pengiriman, *sehingga* cacat ditemukan lebih awal dan tingkat lolos inspeksi pertama meningkat. Perajin melakukan *self-check* (non-resmi); inspeksi resmi dilakukan Inspektur QC dan menjadi dasar perhitungan *First-Pass Yield*. | **Given** pesanan berstatus `SIAP_QC`, **When** mengisi seluruh butir *checklist* mutu & foto bukti (bisa *offline*), **Then** sistem menghitung skor lulus/rework, menyimpan hasil ke pesanan, dan menandai apakah lulus pada inspeksi ke-1 (*First-Pass Yield*). Hasil inspeksi resmi bersifat *append-only* (koreksi hanya dengan rekaman baru, tidak menimpa) dan menyertakan foto bukti. | **Must** | It-2 | 5 | Lolos inspeksi pertama |
| **US-10a** | FR-09 | Perajin / Lapangan | *Sebagai* Perajin, *saya ingin* fitur inti (profil, progres pesanan) tetap bisa dipakai saat sinyal hilang dan tersimpan di perangkat dengan antrean sinkronisasi dasar, *sehingga* pekerjaan tidak terhenti di area sinyal lemah. | **Given** perangkat *offline*, **When** pengguna menyimpan perubahan, **Then** data tersimpan di IndexedDB dengan lencana "Menunggu Sinkronisasi (N)" dan terkirim otomatis saat aplikasi aktif dan koneksi tersedia (sinkronisasi dasar, tanpa penanganan konflik lanjut). | **Must** | It-1 | 5 | Perajin aktif |
| **US-10b** | FR-09 | Perajin / Lapangan | *Sebagai* Perajin di area sinyal lemah, *saya ingin* seluruh fitur inti (profil, progres pesanan, catat *batch*, *checklist* QC) berfungsi penuh *offline* ≥72 jam dengan penanganan konflik data yang aman, *sehingga* tidak ada data hilang atau tertimpa. | **Given** perangkat *offline* ≥72 jam, **When** koneksi kembali, **Then** *Sync Engine* mengirim antrean dengan tingkat sukses ≥98%, memakai *idempotency key*, menandai `CONFLICT_REVIEW` pada bentrokan versi, dan tanpa kehilangan data. | **Must** | It-2 | 8 | Perajin aktif |
| **US-11a** | FR-10 | Semua Aktor | *Sebagai* pengguna, *saya ingin* masuk dengan akun dan peran yang sesuai (autentikasi dan otorisasi dasar), *sehingga* setiap aktor hanya mengakses menu dan data perannya sejak iterasi pertama. | **Given** pengguna login, **When** membuka aplikasi, **Then** menu dan API dibatasi sesuai 7 peran (RBAC dasar) dan token sesi dikelola server. | **Must** | It-1 | 3 | Seluruh MOV (Kepercayaan) |
| **US-11b** | FR-10 | Admin / Semua Aktor | *Sebagai* Admin Koperasi dan Pemilik Data, *saya ingin* *Data Tiering* penuh (pemisahan data publik/status vs HPP), *audit log append-only*, dan enkripsi data Tier 3 di perangkat, *sehingga* setiap aktor hanya melihat data yang menjadi haknya. | **Given** pengguna login sebagai Eksportir, **When** mengakses pesanan atau profil bengkel, **Then** seluruh kolom HPP **tidak ditampilkan dan tidak dikirim oleh API**; setiap akses sensitif tercatat di `audit_logs` server. | **Must** | It-2 | 5 | Seluruh MOV (Kepercayaan) |
| **US-12** | FR-11 | Admin / Board / Dinas | *Sebagai* Pengurus Koperasi dan *Project Board*, *saya ingin* melihat Dashboard Pelaporan 6 Indikator MOV (*Baseline vs Realisasi vs Ambang Min 70% vs Target*) dan ekspor data CSV/JSON, *sehingga* capaian proyek dan evaluasi pasca-implementasi dapat diverifikasi secara objektif. | **Given** Admin/Board/Dinas membuka menu *Laporan MOV*, **When** memilih filter lokasi pilot (Jepara/Yogyakarta/Bali/Semua), **Then** sistem menampilkan 6 KPI MOV secara *real-time* dari data operasional serta tombol ekspor CSV/JSON. | **Must** | It-3 | 5 | Seluruh MOV (Verifikasi) |
| **US-13** | FR-04 | Admin Koperasi | *Sebagai* Koordinator Koperasi, *saya ingin* memecah pesanan ekspor bervolume besar menjadi sub-tugas (*work allocation*) ke beberapa bengkel sesuai sisa kapasitasnya, *sehingga* pesanan besar selesai lebih cepat dan merata ke bengkel kecil. | **Given** pesanan ekspor melebihi kapasitas 1 bengkel, **When** Koordinator membagi kuantitas ke 2–3 bengkel pilot, **Then** tiap bengkel menerima sub-tugas sesuai porsinya dan status pesanan induk teragregasi otomatis. | **Should** | It-3 | 5 | Waktu pemenuhan, Social |
| **US-14** | FR-07 | Admin Koperasi | *Sebagai* Koordinator Koperasi, *saya ingin* mengelompokkan beberapa pesanan yang telah lulus QC dan sah asal bahannya ke dalam satu jadwal konsolidasi kontainer/pengiriman, *sehingga* biaya logistik turun dan pengiriman ekspor tepat waktu. | **Given** beberapa pesanan di wilayah sama berstatus `LULUS_QC` & batch `SAH`, **When** Koordinator membuat *Konsolidasi Pengiriman*, **Then** sistem menerbitkan daftar muat (*manifest*) konsolidasi dan memperbarui status kirim semua pesanan terkait. | **Should** | It-3 | 5 | Waktu pemenuhan, Margin |
| **US-15** | FR-08 | Perajin | *Sebagai* Perajin, *saya ingin* mencatat biaya bahan baku, upah, dan *overhead* secara **privat** pada kalkulator & *Dashboard Margin* saya sendiri, *sehingga* saya mengetahui margin bersih riil per pesanan tanpa diketahui pesaing atau eksportir. | **Given** Perajin login ke bengkelnya sendiri, **When** mengisi rincian HPP pesanan, **Then** sistem menghitung margin bersih (%) hanya di tampilan privat Perajin; akun lain (termasuk Eksportir & bengkel lain) **dilarang keras** membaca rincian HPP tersebut. | **Should** | It-3 | 5 | Margin bersih perajin |
| **US-16** | FR-03/06 | Eksportir | *Sebagai* Eksportir, *saya ingin* mengakses Portal *Read-Only* status kapasitas bengkel, progres pesanan, hasil lulus QC, dan status verifikasi asal bahan, *sehingga* saya dapat menjamin ketepatan pasokan ke pembeli luar negeri tanpa melihat HPP perajin. | **Given** Eksportir login, **When** membuka *Portal Eksportir*, **Then** terlihat status kapasitas, status QC, dan lencana legalitas (`SAH`/`BERTAHAP`), namun tanpa data HPP/biaya produksi dan tanpa berkas desain penuh sebelum disetujui. | **Should** | It-3 | 3 | Pembeli baru, Waktu pemenuhan |
| **US-17** | NFR-07 | Tech Lead / Lembaga | *Sebagai* Pengelola Teknis, *saya ingin* sistem menyediakan *adapter* API REST terbuka untuk integrasi masa depan dengan sistem resmi Lembaga Verifikasi, *sehingga* integrasi otomatis dapat diaktifkan nanti tanpa merombak arsitektur inti. | **Given** skema *webhook/adapter* API tersedia, **When** data *batch* diekspor dalam format JSON standar, **Then** struktur payload valid sesuai skema OpenAPI yang terdokumentasi. | **Could** | It-3 | 3 | Bukti asal valid (Keberlanjutan) |
| **US-18** | Out-of-Scope | Sponsor | *Visualisasi furnitur 3D, Marketplace internasional terbuka, dan Integrasi pembiayaan pesanan (fintech/bank)*. | Ditunda ke Fase 2 setelah ambang minimum MOV tercapai, CPI/SPI ≥ 0,9, dan pendanaan baru disetujui *Project Board*. | **Won't** | Fase 2 | — | — |

---

## 2.3 Kebutuhan Non-Fungsional (NFR)

| ID | Kategori | Spesifikasi Target Terukur |
| :---: | :--- | :--- |
| **NFR-01** | **Offline-First & Sync** | Fitur inti (profil, progres pesanan, catat *batch*, *checklist* QC) beroperasi penuh secara *offline* minimal **72 jam**; sinkronisasi otomatis saat aplikasi aktif dan koneksi tersedia dengan tingkat keberhasilan **≥ 98%** dan deteksi konflik eksplisit. |
| **NFR-02** | **Kegunaan (*Usability*)** | Antarmuka *mobile-first* berbahasa Indonesia sederhana, tombol besar (*touch target* ≥ 44px), ikon intuitif; waktu *onboarding* pengguna baru **≤ 30 menit**; skor **System Usability Scale (SUS) ≥ 70**. |
| **NFR-03** | **Keamanan & Privasi HPP** | Otentikasi berbasis peran (**RBAC** 7 peran + sub-peran Inspektur QC), enkripsi data *in-transit* (HTTPS/TLS) & *at-rest*, pemisahan tegas data HPP (*Data Tiering* — *zero leakage* ke eksportir/pesaing), *dynamic watermark* desain, *SHA-256 hash* dokumen, dan *immutable audit log*. |
| **NFR-04** | **Performa** | Waktu muat halaman inti **≤ 3 detik** pada simulasi jaringan lambat (*Slow 3G*); transaksi *offline* tersimpan ke IndexedDB dalam **< 300 ms**. |
| **NFR-05** | **Ketersediaan (*Availability*)** | Ketersediaan layanan pusat **≥ 99%** pada jam kerja operasional (07.00–21.00 WIB/WITA), ditopang operasi *offline* lokal saat gangguan jaringan. |
| **NFR-06** | **Kualitas Data** | Validasi input otomatis pada formulir (mencegah format kosong/salah), kelengkapan data pilot **≥ 95%**, keunikan kode *batch* 100%, deteksi duplikasi dokumen via *hash*; hash dihitung ulang di server. |
| **NFR-07** | **Interoperabilitas & Portabilitas** | API REST berstandar terbuka (OpenAPI/JSON), ekspor data penuh ke **CSV/JSON** kapan saja, bebas *vendor lock-in*, kode sumber dan data sepenuhnya milik konsorsium. |
| **NFR-08** | **Skalabilitas** | Arsitektur mampu berkembang dari **180 bengkel pilot** (3 lokasi) hingga **1.200 bengkel penuh** tanpa perombakan skema basis data. |
| **NFR-09** | **Pelindungan Data Pribadi** | Persetujuan eksplisit (*consent*) saat *onboarding*, tujuan pemrosesan jelas, hak akses/penghapusan data, kebijakan retensi, dan enkripsi data Tier 3 di perangkat; selaras dengan prinsip UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi. |

---

## 2.4 Batasan Scope (In-Scope & Out-of-Scope)

- **In-Scope (Fase 1 / Pilot 8 Bulan):**
  1. Implementasi aplikasi PWA *mobile-first* & *offline-first* mencakup seluruh kebutuhan **Must** (`US-01` s.d. `US-12`, termasuk `US-10a/10b` dan `US-11a/11b`) dan **Should** versi terukur (`US-13` s.d. `US-16`), serta spesifikasi *adapter* API (`US-17`).
  2. Operasionalisasi pilot di **3 lokasi layanan** (Jepara, Yogyakarta, Bali — ±180 bengkel).
  3. Studi lapangan, penyusunan standar data, kebijakan akses data/IP, pelatihan berjenjang, *coaching* lapangan, *UAT*, uji keamanan, dokumentasi (*runbook*, panduan pengguna, ADR), dan serah terima ke operator koperasi.
- **Out-of-Scope (Di Luar Fase 1):**
  1. Perluasan ke luar 3 lokasi pilot sebelum seluruh syarat ekspansi terpenuhi.
  2. Pencatatan asal bahan **per unit individu** (fase ini menggunakan pencatatan **per batch**).
  3. Fitur **Won't**: visualisasi furnitur 3D, *marketplace* internasional terbuka, dan integrasi pembiayaan/perbankan.
  4. Perubahan regulasi/kebijakan hukum eksternal serta pengambilan alih kewenangan verifikasi legalitas dari Lembaga Verifikasi resmi.

---

# BAGIAN III — PERANCANGAN SISTEM / SYSTEM DESIGN (Defensible Multi-Actor Design)

## 3.1 Matriks Pertahanan Kepentingan Aktor (*Actor Interest Defense Matrix*)

Bagian ini dirancang secara khusus untuk **mempertahankan rancangan sistem (*system design defense*)** di hadapan *Project Board* maupun dosen penguji, dengan membuktikan bahwa setiap kekhawatiran dan konflik kepentingan antar-aktor diselesaikan melalui **mekanisme arsitektur dan kontrol sistem yang konkret**, bukan sekadar janji kebijakan.

| Aktor | Kepentingan / Kekhawatiran Utama | Risiko jika Tidak Dijaga | Mekanisme Teknis dalam Desain Sistem | Bukti yang Dapat Didemokan di Aplikasi |
| :--- | :--- | :--- | :--- | :--- |
| **Perajin (1.200 bengkel)** | Takut **HPP bocor** ke pesaing/eksportir; takut **desain ditiru**; sinyal lemah & literasi terbatas | Perajin menolak input data (adopsi gagal, MOV tidak tercapai) | 1. **Data Tiering & Field-Level Isolation:** Entitas `workshop_costs` (HPP & margin) terikat ketat pada `workshop_id` pemilik; API DTO untuk Eksportir/bengkel lain **tidak pernah menyertakan field HPP**.<br>2. **Offline-First PWA (IndexedDB + Outbox Queue)** & UI sederhana berbahasa Indonesia. | Login sebagai **Perajin** → isi kalkulator HPP & lihat margin (16,5%). Pindah akun ke **Eksportir** atau **Perajin Lain** → rincian HPP **sama sekali tidak terlihat** (hanya status produksi & harga kesepakatan). Matikan internet (*Airplane Mode*) → input tetap sukses. |
| **Desainer** | Takut **file desain penuh dicuri/disalin** tanpa izin dan tanpa atribusi | Desainer menarik aset kreatif; kolaborasi desain gagal | 1. **Two-Tier Design Catalog:** Metadata & *thumbnail* pratinjau terbuka untuk katalog, tetapi berkas penuh terkunci.<br>2. **Explicit Access Grant Workflow:** Harus diajukan & disetujui Desainer dengan batas waktu.<br>3. **Dynamic Canvas Watermark** (nama pengunduh + ID + *timestamp*) & **Immutable Audit Log**. | Login sebagai **Eksportir/Perajin** → berkas penuh terkunci → klik *Ajukan Akses*. Login sebagai **Desainer** → klik *Setujui*. Kembali ke pemohon → pratinjau terbuka dengan **watermark nama & waktu** dan tercatat di menu *Audit Log*. |
| **Eksportir & Pembeli (60)** | Menuntut **transparansi kapasitas, mutu QC, dan keabsahan asal bahan** agar pengiriman tepat waktu | Eksportir tidak percaya sistem & kembali menekan perajin secara informal | **Status-Level Transparency Dashboard (*Read-Only*):** Menyajikan sisa kapasitas bengkel riil, riwayat versi spesifikasi pesanan, skor *First-Pass QC* beserta bukti foto, dan status resmi asal bahan (`SAH` / `TERVERIFIKASI BERTAHAP`) **tanpa melanggar privasi HPP**. | Login sebagai **Eksportir** → buka *Portal Eksportir* → cek kapasitas 3 lokasi pilot, status QC pesanan, dan kode *batch* bahan berstatus `SAH` dengan tanda tangan digital waktu verifikasi. |
| **Pemasok Kecil (bagian dari 40)** | Khawatir **tersisih otomatis** karena kelengkapan dokumen administratif masih proses | Rantai pasok lokal terputus; tujuan inklusi sosial gagal | **Inclusive Verification State Machine:** Tidak menerapkan pemblokiran biner (*hard block*). Menyediakan status **`TERVERIFIKASI_BERTAHAP`** dengan *grace period* (masa pembinaan) yang terhubung ke modul **Klinik Dokumen Dinas**. | Login sebagai **Pemasok Kecil** → unggah *batch* dengan dokumen parsial → sistem tetap menerima dengan status kuning **`Terverifikasi Bertahap (Masa Pembinaan)`** dan tampil di daftar pendampingan Dinas. |
| **Lembaga Verifikasi** | **Kewenangan hukum verifikasi legalitas** harus tetap di lembaga (bukan digantikan aplikasi/koperasi) | Masalah hukum, dokumen palsu lolos, kredibilitas ekspor hancur | **Strict Role Separation + SHA-256 Document Hashing:** Hanya akun `VERIFIER` yang memiliki hak mengubah `verification_status` menjadi `SAH` / `DITOLAK`. Sistem hanya membantu cek format & deteksi duplikasi berkas lewat *SHA-256 hash* (hash menjamin integritas, bukan keaslian; keaslian tetap keputusan lembaga). Admin Koperasi **diblokir** mengubah status verifikasi. | Login sebagai **Admin Koperasi** → tombol verifikasi *batch* bersifat *disabled / read-only*. Login sebagai **Lembaga Verifikasi** → cek *SHA-256 hash* (alert otomatis jika duplikat) lalu klik **Sahkan Batch**. |
| **Dinas Perindustrian & Konsorsium** | Butuh **bukti keberhasilan terukur (MOV)**, kepastian layanan, dan keberlanjutan tanpa *vendor lock-in* | Proyek jadi "gajah putih" atau terjebak biaya vendor jangka panjang | **MOV Verification Dashboard** (*Baseline vs Realisasi vs Ambang 70% vs Target*), **Ekspor CSV/JSON terbuka**, arsitektur **Open-Source / Standar Terbuka**, dan *Audit Trail* menyeluruh. | Login sebagai **Dinas / Admin Koperasi** → buka *Dashboard MOV* → filter Jepara/Yogyakarta/Bali → klik *Ekspor JSON/CSV* untuk audit independen. |

---

## 3.2 Rekomendasi Bentuk Aplikasi & Tech Stack

### Rekomendasi Bentuk Aplikasi: **Progressive Web App (PWA) — *Mobile-First & Offline-First***

| Aspek Evaluasi | **PWA Mobile-First (Direkomendasikan)** | Native Mobile (Android/Kotlin/Flutter) | Web Biasa (Online-Only) |
| :--- | :--- | :--- | :--- |
| **Akses di Mobile Device** | Bisa dibuka di browser HP & di-*install* ke *Home Screen* layaknya aplikasi native (Android & iOS) | Sangat baik, tetapi harus kompilasi & distribusi APK/IPA | Bisa dibuka di HP, tapi tidak terasa native |
| **Kemampuan Offline (≥72 Jam)** | **Penuh** melalui *Service Worker (Workbox)* + **IndexedDB (Dexie.js)** + *Sync Queue* | Penuh melalui SQLite lokal | **Gagal** (tidak memenuhi NFR-01) |
| **Kesesuaian Kasus KriyaEkspor** | **100% cocok:** 1 *codebase* melayani HP Perajin/Pemasok (*mobile-first*) sekaligus Laptop Eksportir/Lembaga/Dinas (*responsive*); ringan untuk HP kelas bawah; **bebas *vendor lock-in*** (selaras ADR) | Perlu buat portal web terpisah untuk Eksportir & Lembaga Verifikasi; *build* berat | Tidak cocok untuk area sinyal lemah |
| **Pengembangan di VS Code & Demo 1-on-1** | **Paling cepat, stabil, dan mulus untuk demo:** langsung jalan di HP via HTTPS (Vercel/Netlify/localhost), tanpa drama *build* Android Studio, dan *Airplane Mode* bisa langsung diuji di depan dosen | Risiko kendala *build* SDK / koneksi USB / perangkat iOS saat demo | Tidak bisa mendemokan mode *offline* |

**Keterbatasan PWA pada iOS/Safari dan Mitigasinya (diakui secara terbuka dalam rancangan):**

| Keterbatasan | Dampak | Mitigasi dalam Rancangan |
| :--- | :--- | :--- |
| *Background Sync API* tidak didukung di iOS | Data tidak tersinkron saat aplikasi tertutup | Sinkronisasi dipicu saat aplikasi dibuka/*foreground*, saat event `online`, dan lewat tombol **"Sinkronkan sekarang"**. *Background Sync* hanya peningkatan opsional di Android Chrome. |
| Penyimpanan situs (IndexedDB/*cache*) dapat dibersihkan setelah ±7 hari tanpa penggunaan; semua browser iOS memakai mesin WebKit | Data *offline* yang belum tersinkron dapat hilang | Wajib *install* ke *Home Screen* saat *onboarding*; panggil `navigator.storage.persist()`; tampilkan indikator **"Terakhir sinkron"** dan peringatan bila > 5 hari; sinkronisasi dipaksa saat aplikasi dibuka. |
| Perilaku penyimpanan pada PWA yang di-*install* ke *Home Screen* tidak dijelaskan tegas oleh dokumentasi Apple | Jaminan retensi belum pasti | Diuji di perangkat nyata pada Iterasi 2 (uji lapangan *Airplane Mode* 72 jam). |

Perangkat utama target adalah **Android** (sesuai profil ACT-01); iOS didukung dengan mitigasi di atas.

### Rekomendasi Tech Stack (100% Open-Source, Ringan & Optimal di VS Code)

| Lapisan | Teknologi Direkomendasikan | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework Frontend** | **React 18 + TypeScript + Vite** | Cepat, *type-safe*, SPA murni sehingga 100% rute halaman dapat di-*precache* untuk mode *offline* (lebih andal untuk *Airplane Mode* dibanding SSR). |
| **PWA & Offline Caching** | **`vite-plugin-pwa` (Workbox)** | Otomatis menghasilkan *Web App Manifest* dan *Service Worker* (*App Shell precaching* & *runtime caching*). |
| **Database Lokal Offline** | **IndexedDB via `Dexie.js`** | Penyimpanan lokal terstruktur berkapasitas besar di browser mobile; mendukung indeks, query cepat, tabel `sync_queue` (*Outbox Pattern*), dan *seed data* otomatis pada kunjungan pertama. |
| **Styling & Komponen UI** | **Tailwind CSS + `lucide-react`** | Cepat membangun antarmuka *mobile-first* dengan *bottom navigation bar*, kontras tinggi, tombol besar ramah literasi dasar, dan responsif untuk desktop (Portal Eksportir/Dinas). |
| **Keamanan Sisi Klien** | **Web Crypto API (`SubtleCrypto` SHA-256)** & **HTML5 Canvas Watermark** | Menghitung *hash* SHA-256 dokumen asal bahan secara lokal meski sedang *offline*, dan merender *dynamic watermark* pada pratinjau desain tanpa layanan berbayar. |
| **Backend & Sync API (Wajib)** | **Node.js + Express (atau Fastify) + TypeScript, PostgreSQL (SQLite untuk lingkungan lokal), REST API OpenAPI, JWT access/refresh token, validasi skema Zod** | Seluruh kontrol keamanan (RBAC, *Data Tiering*, verifikasi ulang *hash* di server, *audit log append-only*, *watermark* sisi server) hanya dapat dijamin bila ditegakkan di server, karena kontrol di klien tidak dapat dipercaya. Arsitektur *Repository/Sync Adapter* tetap dipertahankan. Mode ***Local Sync Simulator*** hanya cadangan demo (dengan *feature flag*) agar demo tidak bergantung pada Wi-Fi kampus, dan **tidak dijadikan dasar klaim keamanan**. |
| **Visualisasi Grafik MOV** | **`recharts`** (atau SVG ringan) | Menampilkan progres 6 indikator MOV (*Baseline vs Realisasi vs Target*) dan grafik margin privat perajin secara bersih dan ringan. |

---

## 3.3 Use Case Diagram (Marchewka Bab 5 Fig. 5.5)

Diagram berikut mendefinisikan batas lingkup produk (*Product Scope Boundary*): fungsi di dalam kotak adalah **In-Scope Fase 1**, sedangkan fitur yang berada di luar batas adalah **Out-of-Scope (Won't)**.

```mermaid
flowchart LR
    subgraph Actors_Left["Aktor Hulu & Produksi"]
        A1(["Perajin / Bengkel"])
        A2(["Desainer"])
        A3(["Pemasok Bahan"])
    end

    subgraph System_Boundary["Batas Sistem: Aplikasi KriyaEkspor Indonesia (In-Scope Fase 1)"]
        UC1(("UC-01 Kelola Profil & Kapasitas Bengkel"))
        UC2(("UC-02 Kelola Katalog Desain & Izin IP"))
        UC3(("UC-03 Kelola Penawaran & Pesanan Terversi"))
        UC4(("UC-04 Catat Batch Asal Bahan & Hash SHA-256"))
        UC5(("UC-05 Verifikasi Resmi Legalitas Batch"))
        UC6(("UC-06 Isi Checklist Inspeksi Mutu QC"))
        UC7(("UC-07 Pembagian Kerja & Konsolidasi Kirim"))
        UC8(("UC-08 Kalkulator & Dashboard Margin Privat"))
        UC9(("UC-09 Sinkronisasi Offline & Antrean Sync"))
        UC10(("UC-10 Audit Log, RBAC & Laporan MOV"))
        UC11(("UC-11 Pantau Klinik Dokumen Pemasok Kecil"))
    end

    subgraph Actors_Right["Aktor Hilir, Tata Kelola & Otoritas"]
        A4(["Eksportir / Pembeli"])
        A5(["Lembaga Verifikasi"])
        A6(["Dinas Perindustrian"])
        A7(["Admin / Operator Koperasi"])
    end

    subgraph Out_Of_Scope["Out-of-Scope (Fase 2 / Won't)"]
        OOS1[/"Visualisasi 3D Furnitur"/]
        OOS2[/"Marketplace Internasional"/]
        OOS3[/"Integrasi Pembiayaan Bank"/]
    end

    A1 --- UC1
    A1 --- UC2
    A1 --- UC3
    A1 --- UC4
    A1 --- UC6
    A1 --- UC8
    A1 --- UC9

    A2 --- UC2

    A3 --- UC4
    A3 --- UC9
    A3 --- UC11

    UC1 --- A4
    UC2 --- A4
    UC3 --- A4
    UC6 --- A4

    UC5 --- A5

    UC10 --- A6
    UC11 --- A6

    UC1 --- A7
    UC3 --- A7
    UC6 --- A7
    UC7 --- A7
    UC10 --- A7
```

---

## 3.4 Arsitektur Sistem & Mekanisme *Offline-First Synchronization*

### a. Diagram Arsitektur Sistem (Layered Offline-First PWA)

```mermaid
flowchart TB
    subgraph Client_Device["Perangkat Mobile / Browser Pengguna (PWA Offline-First)"]
        UI["UI Layer (React + TypeScript + Tailwind)\nMobile-First Bottom Nav / Responsive Desktop"]
        RBAC_UI["Client Guard (UX saja) & Watermark Overlay (lapisan tambahan)"]
        Crypto["Web Crypto API (SHA-256 Hash Generator)"]
        AppLogic["Domain Service Layer\n(Order, Batch, QC, Design IP, Private HPP, MOV Calc)"]
        SW["Service Worker (Workbox)\nApp Shell & Static Asset Cache"]
        IDB[("IndexedDB (Dexie.js)\nLocal Store (per pengguna, Tier 3 terenkripsi) + sync_queue")]
    end

    subgraph Network_Layer["Koneksi Internet (Sering Terputus / Slow 3G)"]
        SyncEngine["Sync Manager (Auto-Detect Online/Offline)\nPush Outbox → Pull Delta → Conflict Resolver"]
    end

    subgraph Server_Layer["Backend & Data Layer (Standar Terbuka — REST API / OpenAPI)"]
        API["REST API Gateway + JWT Auth + Server RBAC Policy"]
        DataTier["Data Tiering Middleware\n(Strip HPP untuk Non-Pemilik & Cek Access Grant IP)\nServer-side Watermark & Audit Log Append-Only"]
        DB[("Database Relasional\nPostgreSQL / SQLite")]
        ObjStore[("Object Storage\nFoto QC, Dokumen Batch, Berkas Desain Terenkripsi")]
        ExtAdapter["Integration Adapter (Could / Fase 2)\nEkspor JSON/CSV & Webhook Lembaga Verifikasi"]
    end

    UI --> RBAC_UI
    RBAC_UI --> AppLogic
    AppLogic --> Crypto
    AppLogic --> IDB
    UI -.-> SW
    IDB <--> SyncEngine
    SyncEngine <-->|"HTTPS / JSON Delta\n(Saat Online)"| API
    API --> DataTier
    DataTier --> DB
    DataTier --> ObjStore
    API --> ExtAdapter
```

*Penegakan RBAC, Data Tiering, watermark, dan audit log dilakukan di server; lapisan klien hanya mendukung pengalaman pengguna.*

### b. Sequence Diagram: Transaksi Offline hingga Sinkronisasi Otomatis (*Outbox Pattern*)

```mermaid
sequenceDiagram
    actor Perajin as Perajin (Mode Offline)
    participant UI as PWA UI (Mobile)
    participant Crypto as Web Crypto (SHA-256)
    participant IDB as IndexedDB (Dexie.js)
    participant Sync as Sync Manager
    participant API as Backend REST API

    Note over Perajin,IDB: Perangkat tidak memiliki sinyal internet (Airplane Mode)
    Perajin->>UI: Input Batch Bahan + Foto Dokumen / Checklist QC
    UI->>Crypto: Hitung SHA-256 Hash dokumen secara lokal
    Crypto-->>UI: Kembalikan hash unik (cek duplikasi lokal)
    UI->>IDB: Simpan entitas (syncStatus = PENDING) + tambah entri ke sync_queue
    IDB-->>UI: Konfirmasi tersimpan lokal (<300ms)
    UI-->>Perajin: Tampilkan lencana "Tersimpan Offline (1 Menunggu Sync)"

    Note over Sync,API: Koneksi internet kembali tersedia (window 'online' event)
    Sync->>IDB: Baca seluruh antrean PENDING di sync_queue (FIFO)
    Sync->>API: POST /api/sync/push (idempotency_key + client_updated_at + payload)
    API->>API: Validasi RBAC, cek duplikasi hash & cek versi (conflict check)
    API-->>Sync: 200 OK (synced_ids + server_delta)
    Sync->>IDB: Tandai syncStatus = SYNCED & terapkan pembaruan delta dari server
    Sync-->>UI: Perbarui indikator menjadi "Tersinkronisasi (0 Pending)"
```

### c. Kebijakan Resolusi Konflik Data (*Conflict Resolution Policy*)
1. **Idempotency Key (`client_mutation_id`):** Setiap aksi *offline* membawa UUID unik agar pengiriman ulang saat sinyal putus-nyambung tidak pernah menggandakan data pesanan atau *batch*.
2. **Aturan Konflik Spesifik Domain:**
   - **Data *Append-Only*** (`qc_inspections`, `audit_logs`, `material_batches` baru): Tidak pernah menimpa, selalu digabungkan (*merge*).
   - **Keputusan Otoritas** (`verification_status` dari Lembaga Verifikasi): **Server/Authority Wins** — status resmi lembaga tidak pernah dapat ditimpa oleh perubahan klien lokal.
   - **Status Progres Pesanan & Kapasitas:** Menggunakan *optimistic locking* berbasis `version` + `updated_at`; jika terjadi bentrok suntingan bersamaan, sistem menandai status `CONFLICT_REVIEW` untuk konfirmasi cepat di layar pengguna tanpa kehilangan data (*zero data loss*).

---

## 3.5 Desain Keamanan, *Data Tiering* (Privasi HPP), Proteksi IP Desain & Integritas Dokumen

### a. Tiga Lapisan Klasifikasi Data (*Data Tiering*)
1. **Tier 1 — Data Ekosistem / Status (Terbuka Terkendali untuk Anggota Terotentikasi):** Profil bengkel, sisa kapasitas mingguan, metadata katalog desain (*thumbnail* ber-watermark), status progres pesanan, skor kelulusan QC, dan status legalitas *batch* (`SAH` / `TERVERIFIKASI_BERTAHAP` / `MENUNGGU`).
2. **Tier 2 — Data Aset Intelektual Terproteksi (*Controlled IP*):** Berkas desain penuh (*blueprint* ukuran, CAD/PDF, pola ukiran). Hanya dapat diakses oleh Desainer pemilik dan pihak yang memiliki record `design_access_grants` berstatus `APPROVED` dan belum kedaluwarsa, dengan **Dynamic Watermark** otomatis dan pencatatan di `audit_logs`.
3. **Tier 3 — Data Rahasia Komersial Privat (*Strictly Private*):** Rincian Harga Pokok Produksi (`cost_material`, `cost_labor`, `cost_overhead`, `net_margin_pct`) milik masing-masing bengkel. Hanya dapat dibaca/ditulis oleh pemilik bengkel (`user.workshop_id === record.workshop_id`). Untuk kepentingan evaluasi MOV konsorsium, sistem hanya mengeluarkan **angka agregat/median anonim** tanpa identitas bengkel.

### b. Matriks Hak Akses (RBAC & Field-Level Access Control)

| Sumber Daya / Data | Perajin | Desainer | Pemasok | Eksportir | Lembaga Verifikasi | Dinas | Admin Koperasi |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Profil & Kapasitas Bengkel | CRUD (Milik) | R | R (Ringkas) | **R** | R | R | R/U (Koordinasi) |
| Katalog Desain — Metadata | R | CRUD (Milik) | — | R | — | R | R |
| **Katalog Desain — Berkas Penuh (IP)** | **R (Jika Grant)** | **CRUD + Approve** | **DENY** | **R (Jika Grant)** | **DENY** | **DENY** | **DENY** *(kecuali Grant)* |
| Penawaran & Pesanan Terversi | R/U (Terima/Progres) | R (Terkait) | — | **CRU (Buat/Revisi)** | R (Terkait) | R (Agregat) | R/U (Bagi Kerja) |
| Batch Asal Bahan & Upload Dokumen | CR (Milik) | — | **CR (Milik)** | R (Status saja) | **R (Penuh)** | R | R |
| **Keputusan Verifikasi Legalitas** | R | — | R | R | **CRUD (Otoritas Penuh)** | R | **R ONLY (Diblokir ubah)** |
| Checklist Inspeksi Mutu (QC) | CR (self-check, non-resmi) | — | — | R | R | R | **CR Inspeksi Resmi (append-only, tanpa U/D)** |
| Pembagian Kerja & Konsolidasi | R (Sub-tugas) | — | — | R (Manifest) | R | R | **CRUD** |
| **Rincian HPP & Margin Bengkel (Tier 3)** | **CRUD (Milik Sendiri)** | **DENY** | **DENY** | **DENY (Stripped)** | **DENY** | **Agregat Anonim** | **Agregat Anonim** |
| Laporan 6 Indikator MOV & Ekspor | R (Ringkas) | — | — | R (Ringkas) | R | **R + Export** | **R + Export** |
| Log Audit (*Immutable*) | R (Terkait) | R (Akses Desain) | — | — | R | R | **R ONLY (No Delete)** |

### c. Keamanan Sisi Perangkat (Offline) dan Batasan yang Diakui

Karena data disimpan lokal di perangkat pengguna, rancangan menambahkan kontrol berikut. **Server adalah penegak keamanan yang otoritatif; kontrol klien hanya lapisan pendukung dan UX.**

1. **Basis data lokal per pengguna.** Satu database lokal per pengguna (mis. `kriya_{userId}`), ditutup/dihapus saat *logout*. Fitur *Quick Role Switcher* hanya tersedia pada *build* demo (*feature flag*) dan **dinonaktifkan pada produksi**.
2. **Enkripsi data Tier 3 di perangkat.** Field HPP (`material_cost`, `labor_cost`, `overhead_cost`, `net_margin_pct`) dienkripsi AES-GCM (Web Crypto API) dengan kunci turunan PIN pengguna (PBKDF2). Bila perangkat hilang atau dipakai bersama, HPP tidak dapat dibaca tanpa PIN.
3. **Berkas desain penuh (Tier 2) tidak pernah di-*cache* secara *offline*.** Hanya tersedia saat *online* melalui URL bertanda tangan berumur pendek, dengan ***watermark* dirender di server** (mis. `sharp`/`pdf-lib`) memuat nama pengguna, ID, dan *timestamp*. *Watermark* di klien hanya lapisan tambahan.
4. **Batasan yang diakui.** *Watermark* tidak mencegah pengambilan foto layar. Tujuannya adalah **deterensi dan keterlacakan** (nama, waktu, *audit log*), bukan pencegahan mutlak.
5. ***Audit log* resmi bersifat *append-only* di server** (hak basis data hanya `INSERT`, kolom `prev_hash` membentuk rantai *tamper-evident*). Salinan di perangkat hanya antrean sinkronisasi (`sync_queue`), bukan log resmi.
6. **Integritas dokumen.** *SHA-256 hash* dihitung di klien (agar berfungsi *offline*) dan **dihitung ulang di server**. *Hash* membuktikan integritas berkas dan mendeteksi berkas identik; **keaslian dokumen tetap diputuskan Lembaga Verifikasi**. Deteksi duplikasi ditambah kunci metadata (nomor dokumen + pemasok + tanggal terbit) karena foto ulang dokumen yang sama menghasilkan *hash* berbeda.
7. **Agregat HPP anonim** untuk laporan MOV hanya ditampilkan bila minimal **5 bengkel** per sel agregasi (k-anonymity, k ≥ 5).
8. **Kepatuhan pelindungan data pribadi.** Rancangan mengikuti prinsip UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi: persetujuan eksplisit (*consent*) saat *onboarding*, tujuan pemrosesan yang jelas, hak akses/penghapusan data, dan kebijakan retensi.

---

## 3.6 Desain Basis Data (ERD & Kamus Data Siap Implementasi)

### a. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ AUDIT_LOGS : generates
    WORKSHOPS ||--o{ USERS : employs
    WORKSHOPS ||--o{ WORK_ALLOCATIONS : executes
    WORKSHOPS ||--o{ WORKSHOP_PRIVATE_COSTS : owns_private_tier3
    SUPPLIERS ||--o{ MATERIAL_BATCHES : supplies
    WORKSHOPS ||--o{ MATERIAL_BATCHES : receives
    MATERIAL_BATCHES ||--o{ VERIFICATION_RECORDS : verified_by
    DESIGNS ||--o{ DESIGN_ACCESS_GRANTS : restricts_ip
    USERS ||--o{ DESIGN_ACCESS_GRANTS : requests_or_approves
    DESIGNS ||--o{ ORDERS : specifies
    ORDERS ||--o{ ORDER_BATCHES : uses
    MATERIAL_BATCHES ||--o{ ORDER_BATCHES : used_in
    ORDERS ||--o{ ORDER_SPEC_REVISIONS : tracks_versions
    ORDERS ||--o{ WORK_ALLOCATIONS : splits_into
    ORDERS ||--o{ QC_INSPECTIONS : inspected_by
    ORDERS ||--o{ WORKSHOP_PRIVATE_COSTS : calculates_margin
    SHIPMENT_CONSOLIDATIONS ||--o{ ORDERS : groups

    USERS {
        string id PK
        string name
        string role "PERAJIN|DESAINER|PEMASOK|EKSPORTIR|VERIFIER|DINAS|ADMIN"
        string password_hash
        string pin_hash
        string status "AKTIF|NONAKTIF"
        string workshop_id FK
        string supplier_id FK
        string location "Jepara|Yogyakarta|Bali"
    }

    WORKSHOPS {
        string id PK
        string name
        string location "Jepara|Yogyakarta|Bali"
        string specialty "Kayu Jati|Rotan|Furnitur"
        int weekly_capacity_units
        int used_capacity_units
        boolean is_active_30d
        int version
        int server_seq
        string updated_at
        string deleted_at
    }

    DESIGNS {
        string id PK
        string designer_id FK
        string title
        string category
        string public_summary
        string thumbnail_url
        string full_blueprint_ref "Tier-2 Protected"
        string access_level "RESTRICTED|OPEN"
        int version
        int server_seq
        string created_at
        string updated_at
        string deleted_at
    }

    DESIGN_ACCESS_GRANTS {
        string id PK
        string design_id FK
        string requester_id FK
        string status "REQUESTED|APPROVED|REJECTED|EXPIRED"
        string watermark_code
        string approved_by FK
        string expires_at
    }

    SUPPLIERS {
        string id PK
        string name
        string scale "KECIL|BESAR"
        string location
        string coaching_status "LENGKAP|PEMBINAAN_DINAS"
        string grace_period_until
    }

    MATERIAL_BATCHES {
        string id PK
        string batch_code "BCH-2026-XXX"
        string supplier_id FK
        string workshop_id FK
        string material_type
        float volume_m3
        string doc_file_ref
        string doc_number
        string doc_issue_date
        string coaching_deadline
        string doc_sha256_hash "Anti-duplikasi & integritas"
        string verification_status "MENUNGGU|TERVERIFIKASI_BERTAHAP|SAH|REVISI|DITOLAK"
        string sync_status "SYNCED|PENDING|CONFLICT_REVIEW"
        int version
        int server_seq
        string created_at
        string updated_at
        string deleted_at
    }

    ORDER_BATCHES {
        string id PK
        string order_id FK
        string batch_id FK
    }

    VERIFICATION_RECORDS {
        string id PK
        string batch_id FK
        string verifier_id FK
        string decision "SAH|REVISI|DITOLAK"
        string notes
        string verified_at
    }

    ORDERS {
        string id PK
        string order_code "ORD-2026-XXX"
        string exporter_id FK
        string buyer_name
        boolean is_new_buyer_12m
        string design_id FK
        string consolidation_id FK
        int quantity
        int spec_version
        numeric agreed_price_total
        string status "PENAWARAN|DITERIMA|PRODUKSI|PENGERINGAN|SIAP_QC|LULUS_QC|TERKIRIM|CONFLICT_REVIEW"
        string ordered_at
        string shipped_at
        string sync_status "SYNCED|PENDING|CONFLICT_REVIEW"
        int version
        int server_seq
        string updated_at
        string deleted_at
    }

    ORDER_SPEC_REVISIONS {
        string id PK
        string order_id FK
        int version_no
        string change_summary
        boolean artisan_approved
        string created_at
    }

    WORK_ALLOCATIONS {
        string id PK
        string order_id FK
        string workshop_id FK
        int allocated_qty
        string status "DITUGASKAN|PROSES|SELESAI"
        int version
        int server_seq
        string updated_at
        string deleted_at
    }

    QC_INSPECTIONS {
        string id PK
        string order_id FK
        string inspection_type "SELF_CHECK|OFFICIAL"
        int attempt_no "1 = First-Pass"
        boolean check_dimension
        boolean check_moisture_ok
        boolean check_finishing
        boolean check_spec_match
        boolean passed
        string photo_refs
        string notes
        string inspector_id FK
        string sync_status "SYNCED|PENDING|CONFLICT_REVIEW"
        int version
        int server_seq
        string inspected_at
        string updated_at
        string deleted_at
    }

    SHIPMENT_CONSOLIDATIONS {
        string id PK
        string consolidation_code "KSL-2026-XXX"
        string origin_hub "Jepara|Yogyakarta|Bali"
        string departure_date
        string status "TERJADWAL|MUAT|BERANGKAT"
    }

    WORKSHOP_PRIVATE_COSTS {
        string id PK
        string workshop_id FK "STRICT OWNER ONLY"
        string order_id FK
        numeric material_cost
        numeric labor_cost
        numeric overhead_cost
        numeric revenue_received
        float net_margin_pct
    }

    AUDIT_LOGS {
        string id PK
        string actor_id FK
        string actor_role
        string action "VIEW_DESIGN|DOWNLOAD_WATERMARK|VERIFY_BATCH|UPDATE_SPEC|SYNC_PUSH"
        string target_entity
        string target_id
        string metadata_json
        string prev_hash
        string created_at
    }
```

*Pada implementasi, uang memakai NUMERIC(14,2) atau integer rupiah; ID memakai UUID; waktu memakai timestamptz.*

### b. Tabel Tambahan Khusus *Offline-First* di IndexedDB (`sync_queue`) dan Server (`sync_mutations`)

**Tabel Klien (`sync_queue` — IndexedDB):**

| Kolom | Tipe | Fungsi |
| :--- | :--- | :--- |
| `id` | `string (UUID)` | *Idempotency key* untuk mencegah duplikasi saat retry sinkronisasi |
| `entity` | `string` | Nama tabel target (`workshops`, `material_batches`, `qc_inspections`, `orders`, dll.) |
| `entity_id` | `string` | ID rekaman yang dibuat/diubah secara *offline* |
| `operation` | `CREATE \| UPDATE \| DELETE (soft delete)` | Jenis mutasi |
| `base_version` | `int` | Versi rekaman saat terakhir dibaca klien (dasar *optimistic locking*) |
| `payload_json` | `string` | Salinan data yang akan dikirim ke server |
| `status` | `PENDING \| SYNCED \| CONFLICT \| FAILED` | Status antrean sinkronisasi |
| `retry_count` | `int` | Jumlah percobaan pengiriman ulang ke server |
| `last_error` | `string` | Pesan galat terakhir bila pengiriman gagal atau konflik |
| `created_at` | `ISO Timestamp` | Waktu mutasi dibuat di perangkat lokal |

**Tabel Server (`sync_mutations` — Idempotensi & Audit Sinkronisasi):**

| Kolom | Tipe | Fungsi |
| :--- | :--- | :--- |
| `mutation_id` | `UUID (PK)` | *Idempotency key* unik dari klien untuk mencegah penerapan ganda |
| `user_id` | `UUID (FK)` | Identitas pengguna yang mengirim mutasi |
| `entity` | `string` | Nama entitas target yang diperbarui |
| `entity_id` | `UUID` | ID rekaman target pada basis data server |
| `applied_at` | `timestamptz` | Waktu mutasi diterapkan di server |
| `result` | `string` | Hasil pemrosesan (`APPLIED`, `CONFLICT`, `REJECTED`) |

---

## 3.7 Architecture Decision Records (ADR-01 s.d. ADR-05)

| ID | Keputusan Arsitektur | Konteks & Pilihan yang Dipertimbangkan | Keputusan Dipilih | Konsekuensi & Mitigasi | Status |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **ADR-01** | **Aplikasi Bengkel *Offline-First* (PWA)** | Internet tidak merata di sentra bengkel Jepara/Yogyakarta/Bali vs kemudahan akses portal eksportir. Pilihan: Web online-only vs Native APK vs **PWA *Offline-First* (IndexedDB + Sync Queue)**. | **PWA *Mobile-First & Offline-First*** dengan tampilan responsif untuk Portal Eksportir/Admin. | Menambah kompleksitas *sync engine* pada Iterasi 2 (risiko R08), tetapi menekan biaya pengembangan & pendampingan, jalan lintas OS, serta memenuhi NFR-01 (≥72 jam *offline*). | **Disetujui Board** |
| **ADR-02** | **Katalog Desain Akses Berlapis & Dynamic Watermark** | Desainer & perajin menolak katalog terbuka karena takut desain ditiru. Pilihan: Katalog terbuka penuh vs **Akses terbatas berlapis + *Access Grant* + *Watermark* + *Audit Log***. | **Akses terbatas berlapis (*Two-Tier*)** dengan persetujuan eksplisit Desainer dan *Dynamic Watermark*. | Menambah 1 langkah persetujuan akses, tetapi membangun kepercayaan desainer/perajin dan menurunkan risiko pencurian IP (R02). | **Disetujui Board** |
| **ADR-03** | **Pencatatan Asal Bahan *Per Batch* + Hash SHA-256** | Pencatatan per unit terlalu berat bagi bengkel kecil dan mahal di fase pilot. Pilihan: Pencatatan per unit vs **Pencatatan per *batch* + *SHA-256 hash* dokumen**. | **Pencatatan per *batch*** (pencatatan per unit ditunda ke Fase 2) dilengkapi deteksi duplikasi berbasis *SHA-256 hash*. | Ringan dipakai di HP perajin, hemat biaya & jadwal, serta sudah mencukupi standar verifikasi legalitas lembaga. | **Disetujui Board** |
| **ADR-04** | **Verifikasi Manual oleh Lembaga + *Adapter* Terbuka** | Verifikasi legalitas adalah kewenangan hukum lembaga independen; integrasi API resmi berisiko tinggi pada jadwal pilot (R06). Pilihan: Integrasi API resmi penuh sejak awal vs **Verifikasi manual pada sistem oleh petugas lembaga + *Adapter* terbuka**. | **Verifikasi resmi oleh peran `VERIFIER` di dalam sistem** (disertai status *Terverifikasi Bertahap* bagi pemasok kecil), plus *adapter* JSON/OpenAPI untuk integrasi masa depan. | Menghilangkan ketergantungan jadwal pihak eksternal (R06), menjaga legitimasi hukum lembaga, dan menjaga inklusi pemasok kecil. | **Disetujui Board** |
| **ADR-05** | **Backend Wajib dan Keamanan Sisi Perangkat** | Klaim keamanan (RBAC, *Data Tiering*, *audit log*, *watermark*) tidak dapat dijamin di klien. Pilihan: PWA murni tanpa server vs **PWA + backend wajib dengan enkripsi data Tier 3 di perangkat**. | **PWA + backend wajib** (server sebagai penegak keamanan); data Tier 3 terenkripsi di perangkat; desain penuh tidak di-*cache offline*; *watermark* dirender di server. | Menambah komponen server dan biaya pengelolaan, tetapi membuat klaim keamanan dapat dipertahankan; batasan *watermark* (tidak mencegah foto layar) diakui secara terbuka. | **Disetujui Board** |

---

## 3.8 Requirements Traceability Matrix (RTM)

| Indikator MOV | Project Objective Terkait | User Story / FR | Modul / Deliverable Sistem | Kriteria Penerimaan (*Acceptance Criteria*) |
| :--- | :--- | :--- | :--- | :--- |
| Lolos inspeksi pertama (`68% → ≥90%`) | Scope, Quality | US-04, US-09 (FR-03, FR-06) | Modul Pesanan Terversi & Checklist QC Digital | Checklist QC terisi pada ≥90% pesanan pilot; 0 cacat kritis; hasil sesuai audit sampel 10% |
| Waktu pemenuhan (`45 → ≤30 hari`) | Scope, Schedule, Quality | US-01, US-04, US-05, US-13, US-14, US-16 (FR-01, 03, 04, 07) | Modul Profil/Kapasitas, Pesanan, Pembagian Kerja & Konsolidasi | Profil terisi ≤10 menit; kuota kapasitas berkurang otomatis; *lead time* pilot terukur dari *timestamp* |
| Perajin dapat pembeli baru (`15% → ≥35%`) | Scope, Quality | US-01, US-02, US-03, US-16 (FR-01, FR-02) | Katalog Desain Berlapis IP & Portal Eksportir | ≥90% bengkel pilot berprofil lengkap; katalog ber-watermark & izin akses dipakai eksportir |
| Batch bukti asal valid (`65% → ≥95%`) | Scope, Quality | US-06, US-07, US-08, US-17 (FR-05, FR-10) | Modul Batch Asal Bahan (SHA-256), Pembinaan Pemasok & Verifikasi Lembaga | ≥85% batch pilot lengkap; duplikasi *hash* terdeteksi otomatis; hanya `VERIFIER` dapat mengesahkan |
| Perajin aktif (`30% → ≥85%`) | Scope, Quality | US-10a, US-10b, US-11a, US-11b (FR-09, FR-10, NFR-09) | PWA *Offline-First* (IndexedDB + Sync Queue) & Onboarding | Aplikasi bekerja penuh saat *Airplane Mode*; sukses sinkronisasi ≥98%; skor kegunaan SUS ≥70 |
| Margin bersih perajin (`12% → ≥18%`) | Scope, Quality | US-12, US-14, US-15 (FR-08, FR-11) | Kalkulator/Dashboard Margin Privat (Tier 3) & Laporan MOV | Rincian HPP 100% terisolasi dari Eksportir/bengkel lain; agregasi & ekspor laporan MOV akurat |

---

## 3.9 Perancangan UI/UX Mobile-First, Data Awal (*Seed Data*) & Skenario Demo

### a. Sitemap & Navigasi Mobile-First
- **Header Ringkas (Selalu Tampil):** Nama Aplikasi (*KriyaEkspor*), Lencana Status Jaringan (**Online — Tersinkron** / **Offline — N Antrean** + tombol *Simulasi Offline* untuk uji lapangan/demo), dan **Role & Akun Aktif** (*Quick Role Switcher* untuk memudahkan demonstrasi lintas aktor di depan penguji).
- **Bottom Navigation Bar (5 Tab Utama, Menyesuaikan Peran/RBAC):**
  1. **Beranda (`/`):** Ringkasan tugas hari ini, status kapasitas/pesanan, lencana antrean *offline*, dan ringkasan MOV (untuk Admin/Dinas) atau Margin Privat (khusus Perajin).
  2. **Pesanan & QC (`/orders`):** Daftar pesanan terversi, pembagian kerja antar-bengkel, *checklist* inspeksi mutu digital, dan jadwal konsolidasi pengiriman.
  3. **Bahan & Legalitas (`/batches`):** Pencatatan *batch* kayu/rotan + *SHA-256 hash*, status *Terverifikasi Bertahap* (Pemasok Kecil), dan panel pengesahan resmi khusus **Lembaga Verifikasi**.
  4. **Katalog Desain (`/designs`):** Katalog desain ber-akses berlapis, pengajuan/persetujuan *Access Grant*, pratinjau *Dynamic Watermark*, dan tombol cek *Audit Log*.
  5. **Lainnya / Tata Kelola (`/more`):** Profil & Kapasitas Bengkel, Kalkulator HPP Privat (khusus Perajin), Dashboard 6 Indikator MOV + Ekspor CSV/JSON (Admin/Dinas), Klinik Dokumen (Dinas/Pemasok Kecil), dan Audit Trail lengkap.

### b. Rancangan Data Awal (*Seed Data* Realistis untuk Demo Deliverable 2)
Saat aplikasi pertama kali dijalankan di perangkat mobile, `Dexie.js` secara otomatis mengisi *seed data* realistis dari **3 lokasi pilot** agar aplikasi langsung hidup dan dapat diuji tanpa input kosong:
1. **8 Akun Demo Siap Pakai (2 Perajin + 1 akun untuk tiap aktor lain):**
   - `Perajin`: **Pak Bambang** — *Bengkel Jati Lestari* (Jepara) & **Ibu Sari** — *Sanggar Rotan Kreasi* (Yogyakarta)
   - `Desainer`: **Raka Pratama** — *Studio Desain Nusantara* (Yogyakarta)
   - `Pemasok Kecil`: **Pak Hadi** — *Pemasok Kayu Rakyat Muria* (Jepara, status: *Masa Pembinaan Dinas*)
   - `Eksportir`: **PT IndoCraft Global Export** (Pembeli: *Nordic Home Living, Denmark*)
   - `Lembaga Verifikasi`: **Ibu Ratna (Auditor SVLK — PT Mutu Legalitas Kayu)**
   - `Dinas Perindustrian`: **Bapak Arif (Disperindag Jateng/DIY/Bali)**
   - `Admin Koperasi`: **Mbak Nisa (Koordinator Konsorsium KriyaEkspor)**
2. **Data Operasional Awal:**
   - **6 Bengkel Pilot** tersebar di **Jepara (2), Yogyakarta (2), dan Bali (2)** lengkap dengan kapasitas mingguan & status aktif.
   - **4 Desain Produk Ekspor** (Kursi Jati Minimalis *Jepara Teak Chair*, Lampu Anyaman Rotan *Yogya Rattan Pendant*, Meja Kopi Ukiran *Bali Suar Table*, Set Ruang Makan *Nusantara Dining*) dengan 3 desain berstatus `RESTRICTED` dan 1 `OPEN`.
   - **5 Batch Bahan Baku** (3 `SAH` dengan *SHA-256 hash* valid, 1 `MENUNGGU_VERIFIKASI` siap diuji oleh Lembaga Verifikasi saat demo, dan 1 `TERVERIFIKASI_BERTAHAP` milik Pemasok Kecil Pak Hadi).
   - **6 Pesanan Ekspor** dalam berbagai tahap siklus (`DITERIMA`, `PRODUKSI`, `PENGERINGAN`, `SIAP_QC`, `LULUS_QC`, `TERKIRIM`) lengkap dengan riwayat versi spesifikasi, 1 paket pembagian kerja antar-bengkel, 1 jadwal konsolidasi kontainer, data HPP privat milik *Bengkel Jati Lestari* (margin ~16,5%), serta 8 entri awal `audit_logs`.

### c. Alur Skenario Demo End-to-End di Depan Dosen (±7–10 Menit)
1. **Skenario 1 — Pembuktian *Offline-First* di Mobile Device (Kepentingan Perajin):**
   - Login sebagai **Pak Bambang (Perajin Jepara)** → aktifkan *Airplane Mode* (atau *toggle* Mode Offline) → perbarui kapasitas bengkel & isi **Checklist Inspeksi Mutu QC** untuk pesanan `ORD-2026-004` (`SIAP_QC` → `LULUS_QC`). Tunjukkan data langsung tersimpan dengan lencana **"Offline — 2 Antrean Sync"**. Nyalakan internet kembali → tunjukkan *auto-sync* berhasil (0 antrean).
2. **Skenario 2 — Pembuktian Privasi HPP / *Data Tiering* (Konflik Perajin vs Eksportir):**
   - Tetap di akun **Pak Bambang** → buka **Dashboard Margin Privat** → tunjukkan rincian HPP (bahan, upah, *overhead*) dan margin bersih 16,5%.
   - Ganti peran ke **PT IndoCraft (Eksportir)** → buka pesanan yang sama (`ORD-2026-004`) → buktikan bahwa **kapasitas bengkel, status lulus QC, dan status legalitas bahan terlihat jelas**, tetapi **rincian HPP 100% tersembunyi/diblokir**.
3. **Skenario 3 — Pembuktian Proteksi IP Desain (Kepentingan Desainer):**
   - Sebagai **Eksportir**, buka katalog desain *Jepara Teak Chair* → berkas penuh terkunci → klik **"Ajukan Akses Desain"**.
   - Ganti peran ke **Raka Pratama (Desainer)** → setujui permintaan akses.
   - Kembali ke **Eksportir** → buka berkas penuh → tunjukkan **Dynamic Watermark** (nama pengunduh + waktu) yang menempel di pratinjau desain dan langsung tercatat di **Audit Log**.
4. **Skenario 4 — Pembuktian Inklusi Pemasok Kecil (Kepentingan Sosial):**
   - Login sebagai **Pak Hadi (Pemasok Kecil)** → catat *batch* kayu baru dengan dokumen parsial → sistem menghasilkan *SHA-256 hash* otomatis dan menetapkan status **`TERVERIFIKASI_BERTAHAP (Masa Pembinaan)`** (tidak memblokir pemasok kecil) serta memunculkannya di daftar **Klinik Dokumen Dinas**.
5. **Skenario 5 — Pembuktian Kewenangan Hukum Lembaga Verifikasi:**
   - Tunjukkan saat login sebagai **Admin Koperasi**, tombol verifikasi sah/tolak **diblokir (*read-only*)**.
   - Ganti peran ke **Ibu Ratna (Lembaga Verifikasi)** → tinjau *batch* menunggu verifikasi, uji deteksi duplikasi *hash*, lalu klik **Sahkan Batch (`SAH`)** → tercatat *immutable* di `verification_records` & `audit_logs`.
6. **Skenario 6 — Pembuktian Nilai Organisasi / MOV (Kepentingan Konsorsium & Dinas):**
   - Login sebagai **Admin Koperasi / Dinas** → lakukan **Konsolidasi Pengiriman** untuk pesanan yang sudah `LULUS_QC` & `SAH` → buka **Dashboard 6 Indikator MOV** (*Baseline vs Realisasi vs Ambang 70% vs Target*) dan klik **Ekspor JSON/CSV**.


---

# BAGIAN IV — RENCANA PROYEK LENGKAP SESUAI MARCHEWKA (2015) EDISI KE-5

## 4.1 Metodologi Proyek: Integrasi PLC, SDLC & Learning Cycles (Marchewka Bab 2)

### a. Arsitektur Tiga Siklus Hidup (*PLC + SDLC + LLC*)
Sesuai **Marchewka Bab 2 (Fig. 2.1, Fig. 2.6, Fig. 2.10–2.13)**, proyek KriyaEkspor Indonesia memadukan tiga siklus yang saling mengunci:
1. **Project Life Cycle (PLC — 5 Fase):** *(1) Conceptualize & Initialize → (2) Develop Project Charter & Plan → (3) Execute & Control → (4) Close Project → (5) Evaluate Project Success*. PLC mengatur tata kelola investasi, *baseline*, dan keputusan *stage-gate* oleh *Project Board*.
2. **Systems Development Life Cycle (SDLC — Hibrid Agile Iteratif-Inkremental dengan *Strict Stage-Gate*):** Dipilih dibanding *Waterfall* murni karena kebutuhan lapangan dan kapabilitas literasi pengguna belum sepenuhnya dipahami di awal (risiko tinggi membangun sistem lengkap yang tidak dipakai). Namun, elemen *stage-gate* dan dokumentasi audit tetap dipertahankan demi kendali pagu Rp2.000 juta dan kepatuhan legalitas ekspor.
3. **Learning Cycles (LLC — John Redding, Marchewka Bab 2 hal. 42–46):** Berjalan di dalam setiap iterasi melalui 4 tahap (*Understand & Frame → Plan → Act → Reflect & Learn*) untuk menguji hipotesis adopsi dan menghasilkan bukti empiris bagi keputusan *gate*.

```mermaid
flowchart TB
    subgraph PLC["Project Life Cycle (PLC — Tata Kelola & Investasi)"]
        P1["1. Conceptualize & Initialize\n(MOV & Business Case)"] --> G0{"Gate 0\nGo / No-Go"}
        G0 --> P2["2. Develop Project Charter\n& Baseline Plan"]
        P2 --> P3["3. Execute & Control Project\n(Diisi oleh 3 Iterasi SDLC + LLC)"]
        P3 --> P4["4. Close Project\n(Serah Terima & Kontrak)"]
        P4 --> P5["5. Evaluate Project Success\n(PIR 3 & 6 Bulan — Verifikasi MOV)"]
    end

    subgraph SDLC_LLC["Di Dalam Fase 3: Integrasi SDLC (3 Iterasi) & Learning Cycles (LLC)"]
        direction LR
        IT1["Iterasi 1: Kapasitas, Katalog & Pesanan\n(Analisis→Desain→Bangun→Uji→Pilot 1 Lokasi)\nLLC 1: Uji H1 & H2"] --> G1{"Gate 1\nHari 72"}
        G1 -->|"Lanjut / Ubah Scope\n(via Change Control)"| IT2["Iterasi 2: Batch Legalitas, QC, Offline & RBAC\n(Analisis→Desain→Bangun→Uji→Pilot 3 Lokasi)\nLLC 2: Uji H3 & H4"]
        IT2 --> G2{"Gate 2\nHari 128"}
        G2 -->|"Lanjut / Revisi Baseline\n(via Change Control)"| IT3["Iterasi 3: Bagi Kerja, Konsolidasi, Margin & MOV\n(Analisis→Desain→Bangun→Uji→Stabilisasi)\nLLC 3: Uji H5 & H6"]
        IT3 --> G3{"Gate 3\nSerah Terima"}
    end

    P3 -.-> IT1
    G3 -.-> P4
```

### b. Rencana 3 Iterasi SDLC

| Dimensi | Iterasi 1 (Fondasi Kapasitas & Pesanan) | Iterasi 2 (Legalitas, Mutu, Offline & Keamanan) | Iterasi 3 (Konsolidasi, Margin Privat & Serah Terima) |
| :--- | :--- | :--- | :--- |
| **Tujuan Bisnis** | Mewujudkan visibilitas kapasitas bengkel & penawaran/pesanan terversi dan fondasi autentikasi serta sinkronisasi offline dasar (*walking skeleton*) | Mewujudkan bukti asal bahan per *batch*, inspeksi QC, *offline-first*, dan proteksi IP/HPP | Mewujudkan pembagian kerja, konsolidasi kirim, *dashboard* margin privat & pelaporan MOV |
| **Hipotesis Utama** | **H1:** Transparansi kapasitas menurunkan keterlambatan.<br>**H2:** Perajin mampu mengisi profil via ponsel ≤10 menit. | **H3:** Pencatatan per *batch* + *hash* diterima lembaga verifikasi.<br>**H4:** Sinkronisasi *offline* andal (≥98%) di lokasi sinyal lemah. | **H5:** Konsolidasi & bagi kerja mempercepat waktu pemenuhan.<br>**H6:** *Dashboard* margin privat dipakai rutin oleh perajin. |
| **Cakupan User Story** | US-01, US-02, US-04, US-05, US-10a, US-11a (31 SP) | US-03, US-06, US-07, US-08, US-09, US-10b, US-11b (41 SP) | US-12, US-13, US-14, US-15, US-16, US-17 (26 SP) |
| **Analisis & Desain** | Studi lapangan 3 lokasi, kamus data, *wireframe* mobile diuji bersama perajin | Peta dokumen asal bahan, alur QC, penanganan konflik *offline* dan *Data Tiering*/*watermark* server | Alur logistik konsolidasi, formulasi margin privat, *dashboard* KPI MOV |
| **Konstruksi & Uji** | 18 hari bangun + 5 hari uji fungsi, kegunaan & UAT | 22 hari bangun + 6 hari uji *offline sync*, keamanan (RBAC/HPP) & UAT | 14 hari bangun + 5 hari uji *end-to-end*, performa & UAT |
| **Acceptance Criteria** | ≥70% bengkel pilot (1 lokasi) mengisi profil dalam 2 minggu; SUS ≥68; 0 cacat kritis; sinkronisasi dasar berhasil di lokasi sinyal lemah | ≥85% *batch* pilot lengkap; sukses sinkronisasi ≥98%; 0 kebocoran HPP/IP; 0 cacat kritis | Waktu pemenuhan pilot ≤38 hari; ≥50% perajin mengakses margin mingguan; kesiapan operasi terpenuhi |

*Beban iterasi diseimbangkan: kecepatan rencana ±1,72, 1,86, dan 1,86 SP/hari kerja konstruksi (31/18, 41/22, 26/14), dan risiko terbesar (offline) diuji sejak iterasi pertama.*

### c. Team Learning Record & Action Plan per Iterasi (Marchewka Bab 2 Fig. 2.11–2.12)

| Iterasi | Fakta (*What We Know*) | Asumsi (*What We Think We Know*) | Pertanyaan (*What We Don't Know*) | Action Plan (*Who — Does What — By When*) | Bukti Penguji Hipotesis (*Reflect & Learn*) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **LLC 1 (Iterasi 1)** | Waktu pemenuhan 45 hari; perajin aktif 30%; akses internet tidak merata di 3 wilayah. | Perajin bersedia memperbarui kapasitas mingguan lewat HP jika formulir sederhana (≤10 menit). | Format satuan kapasitas apa yang paling dipahami bengkel kayu vs rotan? | **Analis & Koordinator Lapangan:** Wawancara & uji *wireframe* ke 15 bengkel di 3 lokasi sebelum Hari ke-13. | Log durasi pengisian profil, skor SUS, rasio penolakan pesanan karena kapasitas. |
| **LLC 2 (Iterasi 2)** | Bukti asal valid 65%; lolos inspeksi 68%; pemasok kecil takut tersisih; desainer takut IP dicuri. | *Offline-first* IndexedDB + *batch hash* + status *Terverifikasi Bertahap* cukup untuk adopsi & lembaga verifikasi. | Seberapa sering konflik data terjadi saat sinyal putus >48 jam? Apakah *watermark* sudah menenangkan desainer? | **Tech Lead & QA:** Uji lapangan *Airplane Mode* 72 jam & *workshop* uji dengan Lembaga Verifikasi & Desainer pada Hari ke-95–125. | Persentase *batch* lolos verifikasi lembaga, rasio sukses *sync* (%), log keluhan & audit akses IP. |
| **LLC 3 (Iterasi 3)** | Margin bersih 12%; pembeli baru 15%; operator koperasi terbatas. | Pemisahan HPP (Tier 3) membuat perajin percaya menginput biaya dan memanfaatkan *dashboard* margin. | Apakah 2 admin + 1 *data steward* koperasi sanggup mengelola 180 bengkel secara mandiri pasca-proyek? | **Fasilitator & PM:** Simulasi operasi mandiri & evaluasi kesiapan serah terima pada Hari ke-147–161. | *Lead time* pesanan terkonsolidasi vs non-konsolidasi, frekuensi buka *dashboard* margin, skor *operational readiness*. |

### d. Phase Exit / Stage-Gate Criteria

| Gate | Kriteria Keluar (*Exit Criteria*) | Keputusan: **Lanjut** | Keputusan: **Ubah** | Keputusan: **Tunda** | Keputusan: **Hentikan** |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **Gate 0 (Pasca Inisiasi)** | MOV, *Business Case*, *Project Board* & pagu Rp2.000 jt disetujui; kebijakan *schedule reserve* disepakati | Semua terpenuhi | Revisi target MOV bila tidak dapat diverifikasi | Dukungan sponsor/dinas belum lengkap | Tidak ada pemilik manfaat (*benefit owner*) |
| **Gate 1 (Hari 72)** | Acceptance It-1 lulus; H1–H2 teruji; 0 cacat kritis | ≥80% kriteria utama terpenuhi | Hipotesis ditolak sebagian, tetapi ada alternatif UI/alur | Ketergantungan eksternal belum siap | Hipotesis inti gagal total & CPI/SPI < 0,70 |
| **Gate 2 (Hari 128)** | H3–H4 teruji; 0 cacat kritis; bukti asal diterima lembaga; *sync* ≥98% | ≥80% kriteria utama terpenuhi | Ubah model pencatatan/alur *offline* & revisi scope It-3 via *Change Control* | Bentrok slot inspeksi atau puncak ekspor ekstrem | Model verifikasi ditolak hukum oleh lembaga |
| **Gate 3 (Hari 161)** | Ambang minimum MOV pilot tercapai/terarah; *operational readiness* & transfer pengetahuan selesai | Serah terima penuh & siapkan syarat perluasan | Ubah ruang lingkup perluasan | Perbaikan adopsi/stabilisasi dahulu sebelum perluasan | Tidak ada jalur realistis menuju MOV |

---

## 4.2 Project Charter & Project Infrastructure (Marchewka Bab 4 Fig. 4.5)

Mengikuti **Template Project Charter Figure 4.5 Marchewka (hal. 109)**:

### a. Identifikasi & Deskripsi Singkat Proyek
- **Nama Proyek:** Pengembangan dan Pilot Ekosistem Digital *KriyaEkspor Indonesia* (Kode: `PRJ-KRIYA-2026`).
- **Sponsor Proyek:** Konsorsium Koperasi Perajin Kerajinan & Furnitur Ekspor (Jepara, Yogyakarta, Bali).
- **Project Manager:** Mohammad Akbar H. B (NRP: 5053241023).
- **Ringkasan Proyek:** Membangun ekosistem informasi digital berbasis PWA *offline-first* secara bertahap (3 iterasi) untuk meningkatkan transparansi kapasitas bengkel, perlindungan IP desain, validitas legalitas asal bahan per *batch*, inspeksi mutu QC, konsolidasi pengiriman, dan margin bersih perajin pada 3 lokasi pilot (±180 bengkel) dalam durasi 164 hari kerja (≤8 bulan) dan pagu Rp2.000 juta.
- **MOV, Scope, Schedule & Budget Summary:** Mengacu pada Bagian I (1.3), Bagian II (2.4), dan Bagian IV (4.4).

### b. Project Governance: Project Board, Kewenangan & RACI Matrix

**Komposisi Project Board (Mengadopsi prinsip PRINCE2 & Marchewka Bab 2 & Bab 4):**

| Anggota Project Board | Peran Tata Kelola | Hak Suara |
| :--- | :--- | :---: |
| Ketua Konsorsium Koperasi | Executive Sponsor & Ketua Board (*Customer*) | **Ya** |
| Perwakilan Dinas Perindustrian | Anggota — Regulator & Pembina Pemasok | **Ya** |
| Perwakilan Eksportir | Anggota — Representasi Pasar/Pembeli (*Senior User Hilir*) | **Ya** |
| 2 Perwakilan Perajin (min. 1 bengkel kecil) | Anggota — Representasi Produsen (*Senior User Hulu*) | **Ya** |
| Perwakilan Pemasok Kecil | Anggota — Penjaga Inklusi Rantai Pasok | **Ya** |
| Perwakilan Lembaga Verifikasi | Penasihat Tetap (*Ex-Officio*) | Tidak *(wajib dikonsultasikan untuk isu legalitas)* |
| Project Manager | Sekretaris & Pelapor Progres | Tidak |

**Batas Kewenangan Keputusan (PM vs Eskalasi Board):**
- **Diputuskan PM:** Penjadwalan ulang di dalam *float*; perubahan biaya ≤ Rp20 juta dan dampak jalur kritis ≤ 3 hari kerja; pencairan *contingency* ≤ Rp20 juta/kejadian (kumulatif ≤ 50% cadangan); penugasan ulang anggota tim & triase cacat; eksekusi respons risiko sesuai *Risk Plan*.
- **Wajib Dieskalasikan ke Project Board:** Perubahan MOV, *scope Must*, *baseline* biaya/jadwal, atau perubahan > Rp20 juta / > 3 hari kritis; pencairan *contingency* > Rp20 juta/kejadian atau kumulatif > 50%; pemilihan/penggantian vendor; kebijakan akses data HPP & IP desain; konflik antar-stakeholder tak terselesaikan; serta keputusan *stage-gate* (lanjut/ubah/tunda/hentikan).

**RACI Matrix:**
*(R = Responsible / Pelaksana, A = Accountable / Penanggung Jawab Akhir, C = Consulted, I = Informed)*

| Keputusan / Deliverable | Board | PM | Analis | Tech Lead | QA | Fasilitator | Dinas | Lembaga Verif. |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Piagam Proyek (Charter) & MOV | **A** | R | C | C | I | C | C | I |
| Rencana Proyek & Baseline | **A** | R | C | C | C | C | I | I |
| Kebijakan Akses Data (HPP) & IP Desain | **A** | R | C | C | I | C | C | C |
| Pemilihan Vendor / Komponen OSS | **A** | R | C | C | C | I | C | I |
| Kebutuhan (User Story) & Standar Data | I | **A** | R | C | C | C | C | C |
| Konstruksi Sistem & Uji Teknis | I | **A** | C | R | R | I | I | I |
| **UAT & Penerimaan Formal Iterasi** | **A** | **R** | C | C | R | R | I | I |
| Keputusan Stage-Gate (G0–G3) | **A** | R | C | C | C | C | C | C |
| **Verifikasi Resmi Dokumen Asal Bahan** | I | I | C | C | I | C | C | **A/R** |

### c. Struktur Organisasi Proyek & Komposisi Tim Inti (Maks. 8 Personel)

Proyek dijalankan menggunakan **Struktur Berbasis Proyek (*Project Organization*) dengan SME bermatriks** (Marchewka Bab 4 Fig. 4.3): tim inti (8 personel penuh waktu) melapor langsung kepada Project Manager demi kesatuan komando (*unity of command*) dan kecepatan koordinasi lintas 3 lokasi pilot, sementara *Subject Matter Experts* (SME: desainer, eksportir, lembaga verifikasi, dinas, perwakilan perajin) terlibat paruh waktu dari unit/instansi masing-masing.

```mermaid
flowchart TB
    PB["Project Board\n(Konsorsium, Dinas, Eksportir, 2 Perajin, Pemasok Kecil + Ex-Officio Lembaga Verifikasi)"]
    PM["1. Project Manager\n(Internal — Full-Time)"]
    SME["Subject Matter Experts (SME — Paruh Waktu)\nDesainer, Eksportir, Lembaga Verifikasi, Dinas, Champion Perajin"]

    BA["2. Analis Bisnis & Data\n(Internal — Full-Time)"]
    TL["3. Tech Lead / Arsitek\n(Eksternal — Full-Time)"]
    QA["6. QA & Keamanan Independen\n(Eksternal — Full-Time)"]
    FAS["7. Fasilitator Pelatihan & Perubahan\n(Internal — Full-Time)"]
    KOOR["8. Koordinator Lapangan & Data Steward\n(Internal — Full-Time)"]

    DEV1["4. Developer 1 — Full-Stack/PWA\n(Eksternal — Full-Time)"]
    DEV2["5. Developer 2 — Full-Stack Junior\n(Internal — Full-Time, Pair Transfer)"]

    PB --> PM
    SME -.->|"Konsultasi Domain & Validasi"| PM
    PM --> BA
    PM --> TL
    PM --> QA
    PM --> FAS
    PM --> KOOR
    TL --> DEV1
    TL --> DEV2
```

**Strategi Sumber Daya (*Selective Outsourcing*, Marchewka Bab 4 Fig. 4.4) & Transfer Pengetahuan:**
- **Internal (5 orang):** PM, Analis Bisnis/Data, Developer 2 (Junior), Fasilitator Perubahan, Koordinator Lapangan/Data Steward — menjaga pengetahuan domain, relasi perajin, dan keberlanjutan operasi.
- **Eksternal (3 orang):** Tech Lead/Arsitek, Developer 1 (Senior PWA/Offline), QA & Keamanan Independen — mengisi kesenjangan keahlian teknis *offline-first* dan keamanan.
- **Transfer Pengetahuan:** *Pair programming* Developer Eksternal–Internal selama konstruksi, pelatihan 2 Admin + 1 *Data Steward* koperasi, dokumentasi lengkap (*runbook*, ADR, kamus data), *hypercare* 30/60/90 hari, dan *champion* perajin di tiap lokasi pilot.

### d. Strategi Pengadaan & Jenis Kontrak (Marchewka Bab 4 hal. 103–104)
- **Kriteria Seleksi Vendor/Tenaga Eksternal:** Pengalaman *offline/mobile* & proyek serupa (25%), komitmen standar terbuka & portabilitas data (20%), keamanan & privasi (15%), harga & TCO (15%), dukungan lokal & transfer pengetahuan (15%), stabilitas keuangan (10%).
- **Jenis Kontrak:** **Fixed-Price per Iterasi** berbasis *time-box* dan *acceptance criteria* (menghindari risiko *scope* belum jelas di awal namun tetap mengendalikan pagu biaya). Pekerjaan penyesuaian minor di luar *scope* menggunakan **Time & Materials (T&M) dengan batas atas (*Not-to-Exceed / NTE*)**. Kontrak *Cost-Plus* (CPPC/CPFF) dihindari agar biaya tidak membengkak tak terkendali.
- **Termin Pembayaran:** Per iterasi — 30% di awal iterasi, 50% setelah UAT & *acceptance criteria* disetujui Board, 20% setelah stabilisasi pilot.
- **Strategi Anti *Vendor Lock-in*:** Stack 100% *open-source* & API REST terbuka, kepemilikan penuh kode sumber & data di tangan konsorsium, fitur ekspor penuh CSV/JSON kapan saja, *source code escrow*, arsitektur modular, dan klausul keluar (*exit clause*) dengan kewajiban transfer pengetahuan.

---

## 4.3 Scope Management Plan, DSC, WBS & Scope Change Control (Marchewka Bab 5)

### a. Deliverable Structure Chart (DSC — Marchewka Bab 5 Fig. 5.4)

```mermaid
flowchart TB
    ROOT["Proyek KriyaEkspor Indonesia"]
    P1["1. Inisiasi & Konseptualisasi\n• Business Case\n• MOV Statement"]
    P2["2. Piagam & Perencanaan\n• Project Charter & RACI\n• Project Plan & Baseline\n• Standar Data & Kebijakan IP/HPP\n• ADR & Kontrak Pengadaan"]
    P3["3. Eksekusi & Kendali\n(3 Iterasi SDLC + Pilot)"]
    P4["4. Penutupan Proyek\n• Berita Acara Serah Terima\n• Runbook & Transfer Pengetahuan\n• Final Closure Report"]
    P5["5. Evaluasi Keberhasilan\n• Post-Implementation Review\n  (3 & 6 Bulan)\n• Verifikasi 6 Indikator MOV"]

    ROOT --> P1
    ROOT --> P2
    ROOT --> P3
    ROOT --> P4
    ROOT --> P5

    P3 --> IT1["Iterasi 1\n• Aplikasi Profil, Katalog & Pesanan\n• Laporan UAT & LLC Gate 1"]
    P3 --> IT2["Iterasi 2\n• Modul Batch SHA-256, QC,\n  Offline Sync & RBAC/Watermark\n• Laporan Uji Keamanan & Gate 2"]
    P3 --> IT3["Iterasi 3 & Stabilisasi\n• Modul Bagi Kerja, Konsolidasi,\n  Margin Privat & Dashboard MOV\n• Modul Pelatihan & Pilot 3 Lokasi"]
```

### b. Work Breakdown Structure (WBS — *100% Rule*) & WBS Dictionary Lengkap

| Kode WBS | Elemen / Work Package | Deskripsi Pekerjaan | Deliverable Utama | Kriteria Penerimaan | Biaya (Jt Rp) |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **1.0** | **Manajemen Proyek** | 1.1 Piagam & MOV; 1.2 Rencana & *Baseline*; 1.3 Pemantauan EVM, pelaporan & risiko (*Level of Effort*); 1.4 Penutupan & PIR | *Project Charter*, *Baseline Plan*, Laporan EVM bulanan, *Closure Report* | Disetujui formal oleh *Project Board* | **155** |
| **2.0** | **Pemahaman & Fondasi** | 2.1 Studi lapangan 3 lokasi; 2.2 Standar & kamus data; 2.3 Kebijakan akses HPP & proteksi IP desain | Laporan studi lapangan, Kamus Data, Kebijakan *Data Tiering* & IP | Divalidasi perwakilan perajin, desainer & lembaga | **180** |
| **3.0** | **Arsitektur, Pengadaan & Infrastruktur** | 3.1 Keputusan arsitektur (ADR 1–5); 3.2 Pengadaan vendor/komponen OSS; 3.3 Setup infrastruktur *cloud*, CI/CD & *escrow* | Dokumen ADR, Kontrak Vendor, Lingkungan *Staging/Production* & *Escrow* | Infrastruktur siap pakai, lolos cek keamanan awal | **120** |
| **4.0** | **Pengembangan Sistem (3 Iterasi)** | 4.1 Konstruksi Iterasi 1; 4.2 Konstruksi Iterasi 2 (*Offline Sync*, *Batch*, QC, RBAC); 4.3 Konstruksi Iterasi 3 (Konsolidasi, Margin Privat, MOV) | Aplikasi PWA *Offline-First* (kode sumber + API terbuka + *seed data*) | Seluruh *User Story Must* & *Should* lulus *Definition of Done* | **780** |
| **5.0** | **Kualitas & Keamanan Independen** | 5.1 Uji fungsi, kegunaan & UAT per iterasi; 5.2 Uji keamanan (RBAC, isolasi HPP, *watermark*, duplikasi *hash*) & uji beban | Laporan UAT, Laporan *Security/Pen-Test*, Laporan Uji *Offline Sync* | **0 cacat kritis**, *sync* ≥98%, *zero HPP leakage* | **160** |
| **6.0** | **Adopsi, Pelatihan & Pilot** | 6.1 Pelatihan berjenjang (sebelum musim puncak); 6.2 *Coaching* lapangan & *champion*; 6.3 Pilot 3 lokasi (Jepara, Yogyakarta, Bali) | Modul pelatihan lokal, Laporan Pilot 1–3 & Evaluasi LLC | SUS ≥70; pilot berjalan di 3 lokasi tanpa ganggu operasi rutin | **380** |
| **7.0** | **Serah Terima & Kesiapan Operasi** | 7.1 Kesiapan operasi (2 admin + 1 *data steward*, *runbook*, *backup*); 7.2 Transfer pengetahuan & *hypercare* awal | *Runbook*, Panduan Pengguna, Berita Acara Serah Terima & SLA | Checklist *Operational Readiness* 100% terpenuhi | **60** |
| — | **Total Cost Baseline (100% WBS)** | *(Sub-total Sistem 3.0 + 4.0 = Rp900 jt; Non-Sistem = Rp935 jt)* | — | — | **1.835** |
| — | **Contingency Reserve (Berbasis Risiko)** | Cadangan terukur ≈ Total EMV 16 risiko (Rp164,50 jt, dibulatkan) | Dana kontingensi terkelola sesuai ambang eskalasi | Pencairan terdokumentasi di *Risk & Change Log* | **165** |
| — | **Budget at Completion (BAC)** | **Total Anggaran Proyek Maksimum** | — | **Sesuai pagu kasus ≤ Rp2.000 juta** | **2.000** |

### c. Prosedur Kendali Perubahan Ruang Lingkup (*Scope Change Control*, Marchewka Bab 5 Fig. 5.6–5.7)
Untuk mencegah *scope grope*, *scope creep*, dan *scope leap* (seperti usulan fitur 3D/marketplace/pembiayaan di luar *scope*), setiap permintaan perubahan wajib melalui:
1. **Scope Change Request Form (Fig. 5.6):** Mencatat Nama Pemohon, Nomor CR, Deskripsi, Justifikasi (*Must-have vs Would-like*), Analisis Dampak pada **Scope, Schedule, Resources, Cost, Risk, dan MOV**, Alternatif *trade-off*, Rekomendasi PM, serta tanda tangan otorisasi.
2. **Scope Change Request Log (Fig. 5.7):** Mencatat seluruh CR secara transparan (`Request No.`, `Title`, `Date`, `Requested By`, `Priority L/M/H`, `Approval Authority`, `Expected Response Date`, `Status Y/N`) sehingga tidak ada permintaan yang terabaikan.

---

## 4.4 Schedule, Critical Path, PERT, Gantt Chart & Cost Baseline (Marchewka Bab 6)

*(Jadwal baseline memakai **Strict Stage-Gate Dependencies**: konstruksi Iterasi 2 dimulai setelah Gate 1, dan Iterasi 3 setelah Gate 2; target baseline 164 hari kerja dengan estimasi PERT 168,0 hari kerja.)*

### a. Daftar Aktivitas, Dependensi, CPM (ES, EF, LS, LF, Float) & Estimasi PERT 3-Titik

| Kode | WBS | Aktivitas | Pred. | Durasi (m) | PERT (o, m, p) | Te (hari) | ES | EF | LS | LF | Float | Kritis? | Peran Utama |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **A** | 1.1 | Piagam Proyek & Pengesahan MOV | — | 5 | (4, 5, 6) | 5,00 | 0 | 5 | 0 | 5 | **0** | **Ya** | PM, Board |
| **C** | 2.1 | Studi Lapangan 3 Lokasi Pilot | A | 8 | (6, 8, 12) | 8,33 | 5 | 13 | 5 | 13 | **0** | **Ya** | Analis, Koord. |
| **D** | 2.2 | Penyusunan Standar & Kamus Data | C | 8 | (6, 8, 10) | 8,00 | 13 | 21 | 24 | 32 | 11 | Tidak | Analis, Steward |
| **E** | 2.3 | Kebijakan Akses HPP & Proteksi IP | C | 6 | (5, 6, 9) | 6,33 | 13 | 19 | 26 | 32 | 13 | Tidak | PM, Analis, Board |
| **F** | 3.1 | Arsitektur Sistem & ADR (ADR-01..05) | C | 6 | (5, 6, 9) | 6,33 | 13 | 19 | 13 | 19 | **0** | **Ya** | Tech Lead |
| **B** | 1.2 | Rencana Proyek Detail & Baseline | F | 5 | (4, 5, 6) | 5,00 | 19 | 24 | 27 | 32 | 8 | Tidak | PM, Analis |
| **G** | 3.2 | Pengadaan Komponen OSS & Vendor | F | 8 | (6, 8, 12) | 8,33 | 19 | 27 | 19 | 27 | **0** | **Ya** | PM, Tech Lead |
| **H** | 3.3 | Setup Infrastruktur, CI/CD & Escrow | G | 5 | (4, 5, 8) | 5,33 | 27 | 32 | 27 | 32 | **0** | **Ya** | Tech Lead, Dev1 |
| **I** | 4.1 | **Iterasi 1 — Konstruksi** (Profil, Katalog, Pesanan) | D, E, B, H | 18 | (15, 18, 23) | 18,33 | 32 | 50 | 32 | 50 | **0** | **Ya** | Tech Lead, Dev1–2 |
| **J** | 5.1 | Iterasi 1 — Uji Fungsi, Kegunaan & UAT | I | 5 | (4, 5, 8) | 5,33 | 50 | 55 | 50 | 55 | **0** | **Ya** | QA, Analis |
| **K** | 6.1 | Pelatihan Iterasi 1 (1 Lokasi Pilot) | J | 4 | (3, 4, 5) | 4,00 | 55 | 59 | 55 | 59 | **0** | **Ya** | Fasilitator, Koord. |
| **L** | 6.3 | Pilot Iterasi 1 (Uji Hipotesis H1–H2) | K | 10 | (8, 10, 12) | 10,00 | 59 | 69 | 59 | 69 | **0** | **Ya** | Koord., Fasilitator |
| **M** | 1.3 | Review LLC 1 & Keputusan **Gate 1** | L | 3 | (2, 3, 4) | 3,00 | 69 | 72 | 69 | 72 | **0** | **Ya** | PM, Board |
| **P** | 6.3 | Penjadwalan Slot Inspeksi Lembaga *(Paralel)* | M | 10 | (8, 10, 14) | 10,33 | 72 | 82 | 95 | 105 | 23 | Tidak | Koord., Lembaga |
| **N** | 4.2 | **Iterasi 2 — Konstruksi** (Batch, QC, Offline, RBAC) | M | 22 | (18, 22, 28) | 22,33 | 72 | 94 | 72 | 94 | **0** | **Ya** | Tech Lead, Dev1–2 |
| **O** | 5.2 | Iterasi 2 — Uji Sync Offline, Keamanan & UAT | N | 6 | (5, 6, 9) | 6,33 | 94 | 100 | 94 | 100 | **0** | **Ya** | QA, Tech Lead |
| **Q** | 6.1 | Pelatihan Iterasi 2 (3 Lokasi — Pra-Musim Puncak) | O | 5 | (4, 5, 6) | 5,00 | 100 | 105 | 100 | 105 | **0** | **Ya** | Fasilitator, Koord. |
| **R** | 6.3 | Pilot Iterasi 2 (3 Lokasi, 1 Siklus + Pengeringan) | Q, P | 20 | (18, 20, 24) | 20,33 | 105 | 125 | 105 | 125 | **0** | **Ya** | Koord., Fasilitator |
| **S** | 1.3 | Review LLC 2 & Keputusan **Gate 2** | R | 3 | (2, 3, 4) | 3,00 | 125 | 128 | 125 | 128 | **0** | **Ya** | PM, Board |
| **T** | 4.3 | **Iterasi 3 — Konstruksi** (Konsolidasi, Margin, MOV) | S | 14 | (12, 14, 18) | 14,33 | 128 | 142 | 128 | 142 | **0** | **Ya** | Tech Lead, Dev1–2 |
| **U** | 5.1 | Iterasi 3 — Uji End-to-End, Performa & UAT | T | 5 | (4, 5, 8) | 5,33 | 142 | 147 | 142 | 147 | **0** | **Ya** | QA, Analis |
| **W** | 6.2 | Pilot Stabilisasi & Coaching Lapangan | U | 10 | (8, 10, 14) | 10,33 | 147 | 157 | 147 | 157 | **0** | **Ya** | Fasilitator, Koord. |
| **X** | 7.1 | Serah Terima, Kesiapan Operasi & Transfer | W | 4 | (3, 4, 5) | 4,00 | 157 | 161 | 157 | 161 | **0** | **Ya** | PM, Tech Lead, Admin |
| **Y** | 1.4 | Penutupan Proyek & Rencana PIR | X | 3 | (2, 3, 4) | 3,00 | 161 | 164 | 161 | 164 | **0** | **Ya** | PM, Board |

**Ringkasan Analisis CPM & PERT:**
- **Jalur Kritis (*Critical Path*):** `A → C → F → G → H → I → J → K → L → M → N → O → Q → R → S → T → U → W → X → Y`
- **Durasi Deterministik (CPM):** **164 hari kerja** (±7,8 bulan) sebagai **target baseline**, dengan *buffer* 4 hari kerja terhadap batas 168 hari kerja.
- **Durasi Ekspektasi PERT ($T_e$):** **168,0 hari kerja** dengan Varians $\sum \sigma^2 = 13,00$ dan Standar Deviasi $\sigma_{\text{CP}} = \mathbf{3,61}$ hari kerja (rentang kepercayaan 68%: `164,4–171,6` hari; 95%: `160,8–175,2` hari). Artinya peluang selesai ≤ 164 hari ±13%, ≤ 168 hari ±50%, dan ≤ 175 hari ±97%. Karena itu 164 hari adalah target, bukan jaminan; risiko jadwal dikelola dengan (a) usulan *schedule reserve* kepada Project Board pada Gate 0, (b) penyederhanaan fitur *Should* (US-14/US-16) bila SPI < 0,90, dan (c) pemantauan ketat aktivitas dengan variabilitas tertinggi: **N (Konstruksi It-2, $\sigma = 1,67$)** dan **I (Konstruksi It-1, $\sigma = 1,33$)**.
- **Milestones Utama:** **M1** Piagam & MOV Disetujui (Hari 5); **M2** Baseline Proyek Disetujui (Hari 24); **M3** Gate 1 (Hari 72); **M4** Gate 2 (Hari 128); **M5** Serah Terima & Kesiapan Operasi (Hari 161); **M6** Penutupan Proyek (Hari 164).

### b. Activity on the Node (AON) Network Diagram (Marchewka Bab 6 Fig. 6.4)

```mermaid
flowchart LR
    A["A: Piagam & MOV\n5d | CP"] --> C["C: Studi Lapangan\n8d | CP"]
    C --> D["D: Standar Data\n8d | F=11"]
    C --> E["E: Kebijakan IP/HPP\n6d | F=13"]
    C --> F["F: Arsitektur & ADR\n6d | CP"]
    F --> B["B: Baseline Plan\n5d | F=8"]
    F --> G["G: Pengadaan\n8d | CP"]
    G --> H["H: Infrastruktur\n5d | CP"]
    D --> I["I: It-1 Konstruksi\n18d | CP"]
    E --> I
    B --> I
    H --> I
    I --> J["J: It-1 Uji/UAT\n5d | CP"]
    J --> K["K: Latih It-1\n4d | CP"]
    K --> L["L: Pilot It-1\n10d | CP"]
    L --> M["M: Gate 1\n3d | CP"]
    M --> N["N: It-2 Konstruksi\n22d | CP"]
    M --> P["P: Slot Inspeksi\n10d | F=23"]
    N --> O["O: It-2 Uji/Sec\n6d | CP"]
    O --> Q["Q: Latih It-2\n5d | CP"]
    Q --> R["R: Pilot It-2\n20d | CP"]
    P --> R
    R --> S["S: Gate 2\n3d | CP"]
    S --> T["T: It-3 Konstruksi\n14d | CP"]
    T --> U["U: It-3 Uji/UAT\n5d | CP"]
    U --> W["W: Stabilisasi\n10d | CP"]
    W --> X["X: Serah Terima\n4d | CP"]
    X --> Y["Y: Penutupan\n3d | CP"]
```

### c. Gantt Chart & Penanganan Kendala Kasus (Marchewka Bab 6 Fig. 6.2)

```mermaid
gantt
    title Jadwal Baseline Proyek KriyaEkspor Indonesia (164 Hari Kerja / 8 Bulan)
    dateFormat YYYY-MM-DD
    axisFormat %b %d
    excludes weekends

    section 1-3. Inisiasi, Fondasi & Pengadaan
    A Piagam & MOV (M1)                :crit, a, 2027-01-04, 5d
    C Studi Lapangan 3 Lokasi          :crit, c, after a, 8d
    D Standar & Kamus Data             :d, after c, 8d
    E Kebijakan HPP & IP               :e, after c, 6d
    F Arsitektur & ADR                 :crit, f, after c, 6d
    B Rencana & Baseline (M2)          :b, after f, 5d
    G Pengadaan Komponen/Vendor        :crit, g, after f, 8d
    H Setup Infrastruktur & CI/CD      :crit, h, after g, 5d

    section 4. Iterasi 1 (Kapasitas & Pesanan)
    I Konstruksi Iterasi 1             :crit, i, after h, 18d
    J Uji Fungsi & UAT It-1            :crit, j, after i, 5d
    K Pelatihan It-1 (1 Lokasi)        :crit, k, after j, 4d
    L Pilot It-1 (H1-H2)               :crit, l, after k, 10d
    M Review LLC & Gate 1 (M3)         :crit, m, after l, 3d

    section 5. Iterasi 2 (Batch, QC, Offline & RBAC)
    P Penjadwalan Slot Inspeksi        :p, after m, 10d
    N Konstruksi Iterasi 2             :crit, n, after m, 22d
    O Uji Sync, Keamanan & UAT It-2    :crit, o, after n, 6d
    Q Pelatihan It-2 (Pra-Puncak!)     :crit, q, after o, 5d
    R Pilot It-2 (3 Lokasi + Kering)   :crit, r, after q, 20d
    S Review LLC & Gate 2 (M4)         :crit, s, after r, 3d

    section 6. Iterasi 3, Stabilisasi & Tutup
    T Konstruksi Iterasi 3             :crit, t, after s, 14d
    U Uji E2E, Performa & UAT It-3     :crit, u, after t, 5d
    W Pilot Stabilisasi & Coaching     :crit, w, after u, 10d
    X Serah Terima & Operasi (M5)      :crit, x, after w, 4d
    Y Penutupan & PIR (M6)             :crit, y, after x, 3d
```

**Penanganan 4 Kendala Lapangan Kasus & *Resource Leveling*:**
1. **Musim Puncak Ekspor (Hari 106–147):** Pelatihan tatap muka Iterasi 1 (`K`: hari 55–59) dan Iterasi 2 (`Q`: hari 100–105) **100% rampung sebelum hari ke-106**. Pilot Iterasi 2 (`R`: hari 105–125) memanfaatkan pesanan nyata dengan beban input minimal, sedangkan stabilisasi (`W`: hari 147–157) dimulai tepat saat puncak mereda.
2. **Waktu Pengeringan Kayu (±10–14 hari):** Aktivitas `R` berdurasi 20 hari kerja agar mencakup 1 siklus pesanan utuh termasuk jeda pengeringan alami sehingga tidak boleh dikompres (*non-compressible*).
3. **Jadwal Inspeksi Lembaga:** Aktivitas `P` (10 hari) berjalan paralel sejak Gate 1 dengan *float* besar (**23 hari kerja**) sehingga aman dari keterlambatan antrean slot.
4. **Literasi Digital & *Resource Leveling*:** Karena *Strict Stage-Gate* memisahkan konstruksi (`I, N, T`) dari pilot (`L, R, W`), tim pengembang tidak mengalami *overallocation* (beban puncak ≤ 100% per peran); saat fase pilot berlangsung, developer berfokus pada perbaikan *bug* pilot dan dokumentasi *runbook* secara terukur.

### d. Cost Baseline, Distribusi Planned Value (Kurva-S) & Trade-Off Plan
- **Cost Baseline:** Rp1.835 juta + **Contingency Reserve:** Rp165 juta = **BAC Rp2.000 juta**.
- **Distribusi Planned Value (PV) Kumulatif Bulanan (Juta Rp):**

| Bulan | B1 | B2 | B3 | **B4 (Titik Uji EVM)** | B5 | B6 | B7 | B8 (BAC) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **PV Bulanan (Jt Rp)** | 180 | 240 | 280 | **300** | 300 | 300 | 250 | 150 |
| **PV Kumulatif (Jt Rp)** | 180 | 420 | 700 | **1.000** | 1.300 | 1.600 | 1.850 | **2.000** |

- **Rencana *Trade-Off* (Jika Estimasi/Biaya Melampaui Pagu Rp150–250 Juta):** Prioritaskan penyederhanaan fitur **Should** (*dashboard* margin lanjutan ±Rp60 jt, portal eksportir menjadi laporan statis ±Rp50 jt, skema *training-of-trainers* ±Rp40 jt → hemat ±Rp150 jt) dan **hindari** pengurangan lokasi pilot dari 3 ke 2 lokasi karena melemahkan validitas bukti MOV serta keadilan akses antar wilayah.
- **Kick-Off Meeting (praktik standar peluncuran proyek):** Dilaksanakan pada Hari ke-24 tepat setelah *M2 Baseline Disetujui* bersama *Project Board*, tim inti, dan perwakilan 3 lokasi pilot untuk menyatukan pemahaman MOV, aturan main *Change Control*, dan komitmen adopsi.

---

## 4.5 Risk Management Plan & Quality Plan (Marchewka Bab 7)

### a. Risk Register (16 Risiko dengan Estimasi Dampak Biaya & EMV Transparan)
Mengacu pada **Marchewka Bab 7 (Fig. 7.1–7.2 & Table 7.3)**: Skor Risiko = $P \times I$ (skala $I$: 0–10); $\text{EMV} = P \times \text{Dampak Biaya (Jt Rp)}$.

| ID | Risiko (Ancaman) | Tipe & Sumber | P | I (0–10) | Skor ($P \cdot I$) | Dampak Biaya (Jt) | EMV (Jt) | Risk Owner | Strategi & Respons | Trigger / Early Warning |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- | :--- |
| **R07** | Manfaat tidak tercapai (adopsi perajin rendah) | Non-teknis (People/Org) | 50% | 9 | **4,50** | 40 | **20,00** | PM + Sponsor | **Mitigasi:** *champion* lokal, insentif koperasi, *coaching*, *gate* adopsi | Perajin aktif < 40% di pilot |
| **R01** | Dokumen asal bahan palsu/dimanipulasi | Non-teknis (Legal/Ext) | 40% | 9 | **3,60** | 30 | **12,00** | Analis + Lembaga | **Mitigasi + Transfer:** validasi format, *SHA-256 hash*, verifikasi eksklusif lembaga | *Hash* dokumen duplikat / tak konsisten |
| **R03** | Perubahan spesifikasi berulang (*scope creep*) | Non-teknis (Process) | 60% | 6 | **3,60** | 40 | **24,00** | PM | **Mitigasi:** *Change Control Form/Log*, MoSCoW, *time-box* | > 2 CR per iterasi |
| **R09** | Data historis bengkel/pemasok tidak standar | Teknis (Product/Data) | 60% | 6 | **3,60** | 25 | **15,00** | Analis / Steward | **Mitigasi:** kamus data, validasi input otomatis, pembersihan terjadwal | Kelengkapan data < 90% |
| **R04** | Mutu produk tidak konsisten antar bengkel | Non-teknis (Process) | 50% | 7 | **3,50** | 20 | **10,00** | QA | **Mitigasi:** *checklist* QC digital + foto, SOP QC, pelatihan inspektor | Lolos inspeksi pertama < 80% |
| **R06** | Ketergantungan integrasi sistem eksternal | Teknis (Tech/Ext) | 50% | 7 | **3,50** | 30 | **15,00** | Tech Lead | **Avoid/Mitigasi:** verifikasi manual oleh lembaga di Fase 1 + *adapter* terbuka (ADR-04) | Pihak eksternal belum siap > 2 minggu |
| **R08** | Literasi digital rendah & koneksi lemah | Teknis & Non-teknis | 60% | 5 | **3,00** | 15 | **9,00** | Fasilitator | **Mitigasi:** PWA *offline-first* (ADR-01), UI sederhana, *coaching* lapangan | Gagal sinkronisasi > 5% |
| **R02** | Pencurian / penyalinan desain (pelanggaran IP) | Teknis (Legal/Sec) | 30% | 9 | **2,70** | 40 | **12,00** | Tech Lead | **Mitigasi:** katalog berlapis, *Access Grant*, *dynamic watermark*, *audit log* (ADR-02) | Pola unduhan tidak wajar di *audit log* |
| **R05** | Keterlambatan konsolidasi pengiriman | Non-teknis (Process) | 40% | 6 | **2,40** | 15 | **6,00** | Koord. Lapangan | **Mitigasi:** jadwal konsolidasi rutin, *buffer* muat, aturan prioritas | Antrean konsolidasi > 3 hari |
| **R12** | Kebocoran data HPP bengkel ke eksportir/pesaing | Teknis (Security) | 25% | 9 | **2,25** | 25 | **6,25** | Tech Lead | **Mitigasi:** *Data Tiering* Tier 3, isolasi API DTO, enkripsi, RBAC ketat | Anomali akses / gagal uji *pen-test* RBAC |
| **R10** | Anggota kunci keluar / keterbatasan TI internal | Non-teknis (People) | 30% | 7 | **2,10** | 30 | **9,00** | PM | **Mitigasi:** *pair programming* Eksternal–Internal, dokumentasi *runbook* | Pemberitahuan *resign* anggota kunci |
| **R15** | Data *offline* hilang (penyimpanan perangkat iOS dibersihkan sistem) | Teknis (Product/Platform) | 30% | 7 | **2,10** | 15 | **4,50** | Tech Lead | **Mitigasi:** wajib *install* ke *Home Screen*, `storage.persist()`, sinkronisasi saat aplikasi dibuka, peringatan "Terakhir sinkron" | Pengguna iOS tidak sinkron > 5 hari |
| **R16** | Perangkat hilang atau dipakai bersama sehingga data HPP terpapar | Teknis (Security) | 25% | 8 | **2,00** | 15 | **3,75** | Tech Lead | **Mitigasi:** basis data per pengguna, enkripsi HPP lokal berbasis PIN, *remote logout*, *Role Switcher* hanya di *build* demo | Laporan kehilangan perangkat / login dari perangkat baru |
| **R13** | Musim puncak ekspor mengganggu pelatihan/pilot | Non-teknis (Env) | 40% | 5 | **2,00** | 10 | **4,00** | PM | **Avoid:** seluruh pelatihan tuntas sebelum Hari ke-106 | Kehadiran pelatihan < 60% |
| **R14** | Keterlambatan slot inspeksi / jeda pengeringan | Non-teknis (Env/Ext) | 40% | 5 | **2,00** | 10 | **4,00** | Koord. Lapangan | **Mitigasi:** pemesanan slot awal (Aktivitas P, *float* 23 hari) | Slot belum terkonfirmasi H−15 |
| **R11** | Vendor gagal kirim / *vendor lock-in* | Non-teknis (Ext) | 20% | 8 | **1,60** | 50 | **10,00** | PM | **Transfer + Mitigasi:** kontrak *fixed-price* per iterasi, *escrow*, OSS & standar terbuka | Keterlambatan *sprint* vendor berulang |
| — | **Total EMV (Dasar Contingency Reserve)** | — | — | — | — | — | **164,50** | — | **Dibulatkan menjadi Contingency Reserve = Rp165 juta** | — |

### b. Probability–Impact Matrix & Pengelompokan Penanganan

| Probabilitas | Dampak Rendah ($I \le 4$) | Dampak Sedang ($I = 5\text{–}6$) | Dampak Tinggi ($I \ge 7$) |
| :--- | :---: | :---: | :---: |
| **Tinggi ($P \ge 50\%$)** | — | R03, R08, R09 | **R04, R06, R07** *(Zona Kritis)* |
| **Sedang ($30\text{–}49\%$)** | — | R05, R13, R14 | **R01, R02, R10, R15** *(Prioritas Tinggi)* |
| **Rendah ($< 30\%$)** | — | — | **R11, R12, R16** *(Dampak Katastrofik — Wajib Mitigasi)* |

- **Dikurangi via Pembelajaran (LLC):** R03, R05, R07, R08, R09.
- **Mitigasi Teknis:** R01 (validasi & *hash*), R02 (*watermark* & *grant*), R04 (*checklist*), R06 (*adapter*), R11 (OSS), R12 (*Data Tiering* & RBAC), R15 (retensi PWA iOS & `storage.persist()`), R16 (enkripsi HPP lokal berbasis PIN & *remote logout*).
- **Intervensi Organisasi:** R01 (otoritas lembaga), R04 (SOP QC), R07 (insentif & *champion*), R10 (*pairing*), R11 (kontrak & *escrow*), R13–R14 (penjadwalan).
- **Risk Monitoring & Control (Marchewka Bab 7 hal. 193):** *Risk Reviews* mingguan internal tim (bagian dari LLC), *Risk Status Report* bulanan ke *Project Board*, dan *Risk Audit* independen pada setiap *stage-gate*.

### c. Quality Plan (Software, Data & Proses)

| Objek Kualitas | Metrik / Standar Target | Metode Uji & Penerimaan |
| :--- | :--- | :--- |
| **Software** | 0 cacat kritis; SUS ≥ 70; sukses *sync offline* ≥ 98%; waktu muat ≤ 3 detik (*Slow 3G*); cakupan *unit test* modul kritis ≥ 70%; *zero HPP/IP leak* | UAT per iterasi, uji *Airplane Mode* 72 jam, uji keamanan RBAC & *watermark*, uji beban |
| **Data** | Kelengkapan data pilot ≥ 95%; validitas format ≥ 98%; keunikan kode *batch* & *SHA-256 hash* 100%; ketepatan waktu input ≤ 24 jam | Audit sampel 10% oleh inspektur, uji deteksi duplikasi *hash*, skrip validasi skema |
| **Proses** | Kepatuhan *Definition of Done* setiap iterasi; *peer code review* 100% PR; lolos inspeksi pertama ≥ 90% sebagai ukuran proses bisnis | *Stage-gate review* (G1–G3), retrospektif LLC, audit kepatuhan SOP QC |

---

## 4.6 Stakeholder Analysis, Communications Plan & EVM Control Framework (Marchewka Bab 8)

### a. Stakeholder Analysis Table (Mengikuti Figure 8.1 Marchewka Bab 8 hal. 208)

*(Skala Kepentingan: `+1` mendukung, `0` netral, `-1` menentang, `?` belum jelas; Pengaruh: `0–5`)*

| Stakeholder | Int/Eks | Interest | Influence | Potential Conflicts | Role | Objective | Strategy |
| :--- | :---: | :---: | :---: | :--- | :--- | :--- | :--- |
| Konsorsium Koperasi | Int | +1 | 5 | Menuntut banyak fitur (*scope creep*) vs batas dana/waktu | Sponsor & Champion | Dana, persetujuan, dukungan publik | Laporan bulanan MOV & EVM; edukasi *outcome vs output* |
| Dinas Perindustrian | Eks | +1 | 4 | Pergeseran prioritas kebijakan daerah | Pendukung Kebijakan | Dukungan regulasi & klinik dokumen | Rapat triwulanan & pelibatan langsung klinik pemasok |
| Perajin (1.200; 180 pilot) | Int | +1 / ? | 3 *(kolektif)* | Takut HPP bocor & desain ditiru vs tuntutan transparansi eksportir | Pengguna Utama | Adopsi aktif & umpan balik jujur | *Data Tiering* HPP, *champion* lokal, pelatihan kontekstual, 2 kursi Board |
| Desainer | Int | +1 / ? | 2 | Menarik karya jika proteksi IP lemah | Penyedia Aset Kreatif | Kepercayaan & kontribusi katalog | Akses berlapis, *Access Grant*, *dynamic watermark*, *audit log* |
| Pemasok Kecil | Eks | ? | 2 | Khawatir tersisih akibat dokumen belum lengkap | Penyedia Bahan Lokal | Tetap inklusif & naik kelas legalitas | Status *Terverifikasi Bertahap*, klinik dokumen Dinas, 1 kursi Board |
| Pemasok Besar | Eks | 0 | 2 | Cenderung pasif jika alur input dianggap merepotkan | Penyedia Bahan | Kepatuhan input *batch* cepat | Antarmuka unggah dokumen ringan; pantau berkala |
| Eksportir | Eks | +1 | 4 | Menuntut transparansi penuh; berpotensi menekan harga perajin | Pengguna Data & Pasar | Transparansi kapasitas/mutu/asal tanpa HPP | Portal *read-only* status-level (tanpa HPP); 1 kursi Board |
| Pembeli (60) | Eks | +1 | 3 | Menuntut konsistensi mutu & ketepatan kirim ketat | Pelanggan Akhir | Kepercayaan pada produk ekspor | Pembaruan status mutu & sertifikasi legalitas via eksportir |
| Lembaga Verifikasi | Eks | 0 | 4 | Tidak dapat diintervensi; jadwal inspeksi eksternal | Otoritas Legalitas | Kewenangan verifikasi tetap di lembaga | Peran eksklusif `VERIFIER`, *ex-officio* Board, rapat teknis awal iterasi |
| Tim Proyek & Vendor | Int/Eks | +1 | 3 | Beban kerja puncak & ketergantungan keahlian vendor | Pelaksana | Kualitas teknis & transfer pengetahuan | *Strict stage-gate*, *pair programming*, kontrak per iterasi |
| Operator Koperasi | Int | +1 | 2 | Kapasitas SDM pasca-proyek terbatas | Pemilik Operasi | Kemandirian operasional pasca serah terima | Pelatihan dini (2 admin + 1 *steward*), *runbook*, *hypercare* 90 hari |
| Perantara / Tengkulak & Penyalin Desain | Eks | **−1** | 2 | Diuntungkan oleh opasitas; berpotensi menyebar isu/menghambat | **Foe / Rival** | Netralisasi resistensi | Ajak bermitra bila memenuhi standar; blokir akses data sensitif; pantau |

**Mekanisme Penyelesaian Konflik & Perlindungan Pihak Lemah:**
1. **Perajin vs Eksportir:** *Data Tiering* teknis (HPP terisolasi di Tier 3) + NDA.
2. **Desainer vs Pengguna Katalog:** Berkas penuh terkunci, *Access Grant* eksplisit, *Dynamic Watermark*, dan *Audit Log*.
3. **Pemasok Kecil vs Legalitas Ketat:** Tidak ada pemutusan akses sepihak selama masa pembinaan Dinas (*status Terverifikasi Bertahap*).
4. **Jenjang Eskalasi Konflik:** Negosiasi langsung → Mediasi PM (≤5 hari kerja) → Keputusan *Project Board* (perwakilan perajin & pemasok kecil memiliki **hak keberatan formal** yang menunda keputusan akses data/desain hingga mediasi tuntas).

### b. Project Communications Plan & Collaboration Matrix (Marchewka Bab 8 Fig. 8.2 & Fig. 8.7)

| Stakeholder | Kebutuhan Informasi | Laporan / Metrik | Frekuensi | Media & Kuadran Fig. 8.7 | Pemilik |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Project Board** | Status MOV, biaya, jadwal, risiko, CR | *Project Summary*, EVM, *Top Risks*, *Gate Deck* | Bulanan (+ *ad hoc* bila melewati ambang) | Tatap muka (*Same Time–Same Place*) + Laporan PDF | PM |
| **Tim Inti** | Progres harian, hambatan, prioritas | *Burn-down Chart*, *To-Do / Who Does What When* | Harian & Mingguan | *Stand-up* daring (*Same Time–Diff. Place*) + Kanal Grup/Wiki (*Diff. Time–Diff. Place*) | PM |
| **Dinas Perindustrian** | Progres pilot, klinik dokumen, inklusi | Ringkasan Triwulanan & KPI Legalitas | Triwulanan | Rapat (*Same Time–Same Place/Diff. Place*) + Surel | PM |
| **Perajin & Champion** | Jadwal pelatihan, perubahan UI, manfaat | Buletin ringkas bahasa sederhana, sesi lapangan | Dua mingguan | Tatap muka lokasi (*Same Time–Same Place*) + Grup Pesan (*Diff. Time*) | Fasilitator |
| **Desainer** | Status IP, log akses desain | Ringkasan Kebijakan & Laporan Akses IP | Per iterasi | *Workshop* (*Same Time–Same Place/Diff. Place*) | PM / Analis |
| **Pemasok Kecil/Besar** | Syarat dokumen, jadwal klinik | Panduan dokumen & jadwal klinik | Bulanan | Klinik lapangan & Telepon/Pesan | Koord. Lapangan |
| **Eksportir & Pembeli** | Kapasitas, status QC & legalitas | *Portal Read-Only* Status-Level | Mingguan / *Real-time* | Portal Web (*Diff. Time–Diff. Place*) | Analis |
| **Lembaga Verifikasi** | Format data *batch*, jadwal inspeksi | Ringkasan Teknis & Antrean Verifikasi | Awal tiap iterasi | Rapat teknis (*Same Time–Diff. Place*) | PM |
| **Vendor Eksternal** | Spesifikasi *backlog*, *acceptance* | *Sprint Backlog*, hasil UAT & cacat | Mingguan | Rapat daring & *Issue Tracker* | Tech Lead |

> **Prinsip Komunikasi (Marchewka Bab 8 hal. 206 & 232):** *"No surprises"* — kabar buruk (keterlambatan/deviasi biaya) disampaikan sejak dini beserta alternatif tindakan korektif; isu sensitif disampaikan secara tatap muka (*face-to-face*).

### c. Kerangka Pemantauan Metrik, EVM & Evaluasi Pasca-Implementasi (Marchewka Bab 8)
Sistem pengukuran mengikuti **5 kualitas metrik Marchewka (hal. 211–212)**: *Understandable, Quantifiable, Cost-Effective, Proven, High-Impact*, dipantau melalui:
1. **Burn-Down Chart** (Fig. 8.4) untuk memantau kecepatan penyelesaian *story points* pada tiap iterasi.
2. **Earned Value Management (EVM)** (Table 8.4) bulanan:
   - $\text{CV} = \text{EV} - \text{AC}$, $\text{SV} = \text{EV} - \text{PV}$, $\text{CPI} = \text{EV}/\text{AC}$, $\text{SPI} = \text{EV}/\text{PV}$
   - Proyeksi: $\text{EAC}_{\text{CPI}} = \text{BAC}/\text{CPI}$, $\text{EAC}_{\text{CPI}\times\text{SPI}} = \text{AC} + \frac{\text{BAC}-\text{EV}}{\text{CPI}\times\text{SPI}}$, $\text{VAC} = \text{BAC} - \text{EAC}$, $\text{ETC} = \text{EAC} - \text{AC}$, $\text{TCPI}_{\text{BAC}} = \frac{\text{BAC}-\text{EV}}{\text{BAC}-\text{AC}}$.
   - **Ambang Eskalasi:** Apabila $\text{CPI} < 0,90$ atau $\text{SPI} < 0,90$, PM wajib memicu *Learning Cycle* tindakan korektif dan mengajukan opsi *rebaseline/descoping* ke *Project Board*.
3. **Rencana Serah Terima & Post-Implementation Review (PIR):**
   - *Operational Readiness Checklist*: 2 admin + 1 *data steward* terlatih, anggaran operasi ±Rp130 juta/tahun tersedia, prosedur *backup* & keamanan teruji, *hypercare* 90 hari aktif, pemilik 6 indikator MOV resmi ditetapkan.
   - *PIR 3 Bulan & 6 Bulan*: Evaluasi objektif capaian 6 indikator MOV terhadap *baseline* dan ambang minimum 70%, pemisahan *Project Management Success*, *Product Success*, dan *Organizational Value*, serta validasi syarat perluasan wilayah (seluruh indikator melewati ambang minimum, khususnya perajin aktif ≥69% dan bukti asal valid ≥90% sebagai *stretch gate* ekspansi).

---

## 4.7 Referensi & Glosarium Terminologi

### Referensi
1. Marchewka, J. T. (2015). *Information Technology Project Management: Providing Measurable Organizational Value* (5th ed.). Hoboken, NJ: John Wiley & Sons.
2. Project Management Institute (PMI). (2013). *A Guide to the Project Management Body of Knowledge (PMBOK® Guide)* (5th ed.). Newtown Square, PA: PMI Publishing.
3. Beck, K., et al. (2001). *Manifesto for Agile Software Development*. http://agilemanifesto.org.
4. Redding, J. C. (2000). *The Radical Team Handbook*. San Francisco, CA: Jossey-Bass.
5. Dokumen Studi Kasus *Varian P — KriyaEkspor Indonesia* (MPPL, Departemen Teknik Informatika ITS).

### Glosarium Terminologi
- **ADR (*Architecture Decision Record*):** Catatan formal keputusan arsitektur beserta konteks, alternatif, dan konsekuensinya.
- **BAC (*Budget at Completion*):** Total anggaran terencana untuk menyelesaikan seluruh proyek (Rp2.000 juta).
- **Data Tiering:** Pemisahan data menjadi beberapa tingkat akses/kerahasiaan (Tier 1 status publik terkendali, Tier 2 IP berizin, Tier 3 HPP privat bengkel).
- **EVM (*Earned Value Management*):** Metode pengukuran kinerja terintegrasi yang membandingkan lingkup, jadwal, dan biaya (PV, EV, AC, CPI, SPI, EAC, VAC, TCPI).
- **LLC (*Learning Cycle*):** Siklus pembelajaran tim 4 tahap (*Understand, Plan, Act, Reflect*) untuk menguji asumsi secara empiris.
- **MOV (*Measurable Organizational Value*):** Tujuan utama dan ukuran keberhasilan bisnis proyek yang terukur, bernilai, disepakati, dan dapat diverifikasi.
- **PWA (*Progressive Web App*):** Aplikasi berbasis standar web terbuka yang dapat di-*install* di perangkat mobile dan bekerja penuh secara *offline* melalui *Service Worker* & *IndexedDB*.
- **RBAC (*Role-Based Access Control*):** Pengendalian hak akses sistem berdasarkan peran pengguna.
- **SVLK / Bukti Asal Bahan:** Dokumen resmi legalitas asal bahan kayu/rotan yang verifikasinya menjadi kewenangan lembaga verifikasi independen.
- **WBS (*Work Breakdown Structure*):** Dekomposisi hierarkis berorientasi *deliverable* atas 100% ruang lingkup kerja proyek.
