# DOKUMEN PERENCANAAN PROYEK & PERANCANGAN SISTEM
## Ekosistem Digital Kerajinan dan Furnitur Berorientasi Ekspor - **KriyaEkspor Indonesia**

| Informasi Dokumen | Keterangan |
| :--- | :--- |
| **Nama Proyek / Kasus** | KriyaEkspor Indonesia - Studi Kasus Varian P (Sentra Pilot: Jepara, Yogyakarta, Bali) |
| **Penyusun (PM)** | Mohammad Akbar H. B - NRP `5053241023` |
| **Dosen Pengampu** | Ir. Suhadi Lili, M.T.I. |
| **Acuan Metodologi** | Jack T. Marchewka (2015), *Information Technology Project Management*, 5th Ed. (Bab 1–8) & *PMBOK® Guide* 5th Ed. |
| **Status Deliverable** | Dokumen Perencanaan & Perancangan Sistem + Aplikasi PWA *Offline-First* Terimplementasi & Ter-deploy (HTTPS) |

---

## Ringkasan Eksekutif

**KriyaEkspor Indonesia** adalah inisiatif transformasi digital konsorsium koperasi perajin, Dinas Perindustrian, dan eksportir yang mencakup **1.200 bengkel** (±180 bengkel pilot di Jepara, Yogyakarta, dan Bali), **40 pemasok bahan**, serta **60 pembeli**. Permasalahan utama bersifat **sosio-teknis** (Marchewka Bab 1): *lead time* ekspor masih **45 hari**, lolos inspeksi pertama **68%**, bukti asal bahan valid **65%**, perajin aktif **30%**, pembeli baru **15%**, dan margin bersih perajin **12%** — diperberat oleh ketegangan kepercayaan (perajin takut HPP bocor & desain ditiru, pemasok kecil khawatir tersisih, eksportir menuntut transparansi, lembaga verifikasi memegang kewenangan hukum) serta sinyal internet bengkel yang lemah.

Dokumen ringkas ini merangkum 4 fondasi utama yang telah direalisasikan pada aplikasi PWA KriyaEkspor:
1. **Business Case & MOV:** Alternatif terpilih **Digitalisasi Bertahap berbasis komponen *open-source*** (Skor **3,95/5,00**, NPV 5 tahun **Rp1.837 juta**, ROI **215%**, Payback **2,15 tahun**).
2. **Kebutuhan Sistem:** **17 *user story* aktif + 1 *Won't*** (total **98 *story points***; US-10 & US-11 dipecah menjadi 10a/10b dan 11a/11b) dan **9 NFR** (termasuk UU PDP No. 27/2022).
3. **System Design yang Dapat Dipertahankan (*Defensible*):** **PWA *Mobile-First & Offline-First*** dengan **Backend Wajib** (Node.js/Express + SQLite/PostgreSQL + IndexedDB) yang menegakkan *Data Tiering* 3-Tier, RBAC 7 peran + sub-peran Inspektur QC, *Dynamic Watermark* & *Access Grant*, *SHA-256 Document Hash*, status inklusif *Terverifikasi Bertahap*, dan *Immutable Audit Log*.
4. **Rencana Proyek (Marchewka Bab 1–8):** 3 iterasi *strict stage-gate* (31/41/26 SP), jadwal baseline CPM **164 hari kerja** (PERT **168,0 hari**, σ = 3,61 hari; pelatihan tuntas sebelum musim puncak hari ke-106), *Cost Baseline* **Rp1.835 juta** + *Contingency Reserve* **Rp165 juta** (16 risiko, EMV Rp164,50 juta) = **BAC Rp2.000 juta**.

---

# BAGIAN I — MOV, PROJECT OBJECTIVES & BUSINESS CASE (Marchewka Bab 1 & 3)

## 1.1 Measurable Organizational Value (MOV) & Project Objectives

Sesuai Marchewka Bab 3, penyelesaian fitur tepat waktu hanyalah *output*, bukan keberhasilan organisasi (*outcome*). Keberhasilan proyek diukur melalui 6 indikator MOV dalam **6 bulan pasca-*go-live* di 3 lokasi pilot**, dengan ambang keberhasilan minimum **≥70% penutupan selisih baseline menuju target**:

| Indikator MOV | Dimensi (Bobot) | Baseline | Ambang Min (70%) | Target Penuh | Pemilik Manfaat & Verifikasi |
| :--- | :--- | :---: | :---: | :---: | :--- |
| Batch bukti asal bahan valid (%) | Strategic (25%) | 65% | **86%** | ≥95% | Dinas & Lembaga Verifikasi (status `SAH` resmi lembaga) |
| Margin bersih perajin/pesanan (%) | Financial (25%) | 12% | **16%** | ≥18% | Perajin / agregat anonim Koperasi (*k* ≥ 5 bengkel) |
| Pesanan lolos inspeksi pertama (%) | Operational (20%) | 68% | **84%** | ≥90% | Ketua Koperasi (inspeksi resmi Inspektur QC + audit sampel 10%) |
| Waktu pemenuhan pesanan (hari) | Operational (20%) | 45 hari | **35 hari** | ≤30 hari | Koordinator Operasi (*timestamp* konfirmasi → kirim) |
| Perajin mendapat pembeli baru (%) | Customer (15%) | 15% | **29%** | ≥35% | Eksportir & Koperasi (pembeli baru dalam 12 bln terakhir) |
| Perajin aktif rutin 30 hari (%) | Social (15%) | 30% | **69%** | ≥85% | Pengurus Koperasi (≥1 transaksi/update dalam 30 hari) |

**Project Objectives (*Triple Constraint + Quality*):**
- **Scope:** Seluruh kebutuhan **Must** (`US-01` s.d. `US-12`, termasuk `10a/10b` & `11a/11b`) dan **Should** (`US-13` s.d. `US-16`) + *adapter* OpenAPI (`US-17`) beroperasi pada **3 lokasi pilot** (±180 bengkel).
- **Schedule:** Selesai **≤ 8 bulan (168 hari kerja)**; target baseline CPM **164 hari kerja**; pelatihan tuntas sebelum musim puncak ekspor (Hari 106–147).
- **Budget:** Total **≤ Rp2.000 juta** (*Cost Baseline* **Rp1.835 juta** + *Contingency Reserve* **Rp165 juta**).
- **Quality:** **0 cacat kritis** saat UAT; **SUS ≥ 70**; sukses sinkronisasi *offline* **≥ 98%**; kelengkapan data pilot **≥ 95%**; *zero leakage* HPP/IP.

## 1.2 Ringkasan Business Case & Pemilihan Alternatif (Marchewka Bab 3 Fig. 3.6)

Analisis finansial 5 tahun menggunakan tingkat diskonto **12%/tahun**, pertumbuhan bengkel aktif `180 → 600` bengkel, dan manfaat finansial dasar **Rp3,0 juta/bengkel/tahun** (75% atribusi TI). Biaya awal merepresentasikan biaya sistem inti (WBS 3.0 + 4.0); biaya non-sistem (pelatihan, pilot, QA, manajemen) identik lintas alternatif dan diintegrasikan pada *Cost Baseline*.

| Alternatif Investasi | Biaya Awal Sistem (Jt) | Operasi / Thn (Jt) | TCO 5 Thn (Jt) | NPV 5 Thn (Jt) | ROI 5 Thn | Payback | Skor Tertimbang | Kesimpulan |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| 1. Bangun Sendiri (*Custom*) | 1.900 | 180 | 2.680 | 1.384 | 115% | 2,98 thn | 3,10 | Tidak layak (menyerap 95% pagu, rugi di skenario terburuk) |
| 2. SaaS Komersial | 600 | 290 | 1.978 | 835 | 82% | 2,70 thn | 2,98 | Kurang cocok (*vendor lock-in*, kaku untuk *offline* & SVLK) |
| 3. Kustomisasi OSS | 1.200 | 160 | 1.920 | 1.810 | 174% | 2,40 thn | 3,62 | Layak bersyarat (biaya awal tinggi, ruang non-TI sempit) |
| **4. Digitalisasi Bertahap (OSS)** | **900** | **130** | **1.496** | **1.837** | **215%** | **2,15 thn** | **3,95** | **Terpilih:** NPV & skor tertinggi, tetap positif (NPV Rp626 jt) saat manfaat −30% & biaya +20% |

---

# BAGIAN II — ANALISIS KEBUTUHAN & USER STORIES (Marchewka Bab 2 & 5)

## 2.1 Pemetaan Aktor & Kepentingan Utama

| Aktor | Peran & Profil Perangkat | Kepentingan Utama yang Dijaga |
| :--- | :--- | :--- |
| **Perajin / Bengkel** | Produsen (180 pilot); Android kelas menengah, **sinyal tidak stabil** | Margin naik, input mudah & *offline*, **HPP privat tidak bocor** |
| **Desainer** | Pembuat rancangan produk & spesifikasi teknis | **Proteksi IP desain**, izin akses eksplisit, atribusi watermark |
| **Pemasok Bahan** | 40 pemasok kayu/rotan (sebagian kecil dokumen belum lengkap) | **Inklusif (tidak diblokir sepihak)**, status *Terverifikasi Bertahap* |
| **Eksportir / Pembeli** | 60 pembeli global; akses web/mobile stabil | **Transparansi kapasitas, mutu QC, & legalitas bahan** |
| **Lembaga Verifikasi** | Otoritas independen pengesah legalitas (SVLK/VLK) | **Kewenangan penuh verifikasi tetap di lembaga** (tidak diambil alih sistem) |
| **Dinas Perindustrian** | Regulator daerah & fasilitator Klinik Dokumen | Pemantauan inklusi pemasok kecil, kepatuhan legalitas, & MOV |
| **Admin Koperasi** *(+ Sub-peran **Inspektur QC**)* | Koordinator bagi kerja, konsolidasi kontainer, & pemeriksaan QC resmi (*append-only*) | Kelancaran operasi, **hasil inspeksi QC objektif**, & evaluasi 6 indikator MOV |

## 2.2 Product Backlog Ringkas (17 Aktif + 1 *Won't* = 98 Story Points)

| ID | Aktor | Ringkasan User Story & Kriteria Penerimaan Inti | MoSCoW | Iterasi (SP) |
| :--- | :--- | :--- | :---: | :---: |
| **US-01** | Perajin | Kelola profil bengkel & sisa kapasitas mingguan lewat HP (≤10 menit, bisa *offline*). | **Must** | It-1 (5) |
| **US-02** | Desainer | Unggah katalog desain 2-tingkat: metadata publik terbuka, berkas *blueprint* penuh berstatus `RESTRICTED`. | **Must** | It-1 (8) |
| **US-04** | Eksportir | Buat penawaran (RFQ) & pesanan dengan spesifikasi terversi (`v1, v2...`) dan *change log* persetujuan. | **Must** | It-1 (5) |
| **US-05** | Perajin | Terima/negosiasi/tolak pesanan & perbarui 5 tahap progres produksi (*Diterima → Siap QC*). | **Must** | It-1 (5) |
| **US-10a** | Perajin | Fondasi *offline* dasar (IndexedDB + antrean sinkronisasi saat aplikasi aktif & koneksi tersedia). | **Must** | It-1 (5) |
| **US-11a** | Semua | Autentikasi sesi server & RBAC dasar 7 peran sejak iterasi pertama (*walking skeleton*). | **Must** | It-1 (3) |
| **US-03** | Perajin / Eksportir | Ajukan izin akses berkas desain penuh → disetujui Desainer → pratinjau ber-**Dynamic Watermark** & tercatat di `audit_logs`. | **Must** | It-2 (5) |
| **US-06** | Pemasok / Perajin | Catat *batch* asal bahan + unggah dokumen + **SHA-256 hash** (hitung di klien & ulang di server, deteksi duplikasi hash & metadata; keaslian tetap keputusan lembaga). | **Must** | It-2 (8) |
| **US-07** | Pemasok Kecil & Dinas | Status inklusif **`TERVERIFIKASI_BERTAHAP`** dengan masa tenggang & pendampingan **Klinik Dokumen Dinas**. | **Must** | It-2 (5) |
| **US-08** | Lembaga Verifikasi | Otoritas eksklusif `VERIFIER` menetapkan status resmi `SAH` / `REVISI` / `DITOLAK` (*immutable*). | **Must** | It-2 (5) |
| **US-09** | Perajin / Inspektur QC | *Checklist* QC digital + foto bukti (*offline*); *self-check* Perajin (non-resmi) dipisah dari inspeksi resmi Inspektur QC (*append-only*, dasar *First-Pass Yield*). | **Must** | It-2 (5) |
| **US-10b** | Perajin / Lapangan | Operasi *offline* penuh ≥72 jam, sukses *sync* ≥98%, *idempotency key*, & resolusi konflik `CONFLICT_REVIEW`. | **Must** | It-2 (8) |
| **US-11b** | Admin / Semua | *Data Tiering* penuh (isolasi HPP Tier 3), *audit log append-only* server, & enkripsi HPP lokal perangkat. | **Must** | It-2 (5) |
| **US-12** | Admin / Dinas / Verifier | Dashboard 6 Indikator MOV (*Baseline vs Ambang 70% vs Target*) lintas sentra + ekspor CSV/JSON terbuka. | **Must** | It-3 (5) |
| **US-13** | Admin Koperasi | Pembagian kerja (*work allocation*) pesanan besar ke beberapa bengkel sesuai sisa kapasitas. | **Should** | It-3 (5) |
| **US-14** | Admin Koperasi | Konsolidasi pengiriman kontainer untuk pesanan `LULUS_QC` & batch legal + unduh *Manifest CSV*. | **Should** | It-3 (5) |
| **US-15** | Perajin | Kalkulator & Brankas HPP/Margin Privat (Tier 3) eksklusif milik bengkel sendiri. | **Should** | It-3 (5) |
| **US-16** | Eksportir | Portal *read-only* pelacakan kapasitas, progres, QC, & status legalitas tanpa eksposur HPP. | **Should** | It-3 (3) |
| **US-17** | Tech Lead / Lembaga | Spesifikasi **OpenAPI 3.0** & *adapter* JSON standar (`/api/v1/adapter/batches`) untuk integrasi masa depan. | **Could** | It-3 (3) |
| **US-18** | Sponsor | *Visualisasi 3D furnitur, Marketplace global terbuka, & integrasi pembiayaan bank* (ditunda ke Fase 2). | **Won't** | Fase 2 |

**Kebutuhan Non-Fungsional Inti (NFR-01 s.d. NFR-09):**
- **NFR-01 (*Offline & Sync*):** Operasi *offline* ≥72 jam; sinkronisasi otomatis saat aplikasi aktif & koneksi tersedia (sukses ≥98%).
- **NFR-02 (*Usability*):** *Mobile-first* Bahasa Indonesia, *touch target* ≥44px, *onboarding* ≤30 menit, skor **SUS ≥ 70**.
- **NFR-03 (*Keamanan*):** RBAC 7 peran + sub-peran Inspektur QC, HTTPS/TLS, *Data Tiering* (*zero HPP leak*), *watermark*, *immutable audit log*.
- **NFR-04–06 (*Performa, Ketersediaan & Kualitas Data*):** Muat ≤3 dtk (*Slow 3G*), simpan lokal <300 ms, *uptime* ≥99%, kelengkapan data ≥95%, *hash* dihitung ulang di server.
- **NFR-07–09 (*Portabilitas, Skalabilitas & PDP*):** Standar terbuka (OpenAPI/CSV/JSON), bebas *vendor lock-in*, skalabel 180 → 1.200 bengkel, serta kepatuhan **UU No. 27/2022 tentang Pelindungan Data Pribadi** (*consent*, hak hapus, retensi, enkripsi Tier 3).

---

# BAGIAN III — PERANCANGAN SISTEM

## 3.1 Matriks Pertahanan Kepentingan Aktor (*System Design Defense*)

| Aktor | Kekhawatiran Utama | Mekanisme Arsitektur & Kontrol Teknis | Bukti yang Didemokan pada Aplikasi |
| :--- | :--- | :--- | :--- |
| **Perajin** | HPP bocor ke eksportir/pesaing; sinyal lemah | **Data Tiering Tier 3:** endpoint `/api/private-costs` & snapshot server hanya mengirim HPP milik `workshop_id` sendiri (`403` untuk pihak lain) + **PWA Offline IndexedDB**. | Login **Pak Bambang** → lihat margin privat (16,5%) & input QC saat *offline*. Login **Eksportir** → rincian HPP 100% tersembunyi. |
| **Desainer** | File desain asli dicuri tanpa izin | **Two-Tier Catalog + Access Grant + Watermark + Audit Log:** *blueprint* terkunci di balik endpoint terotorisasi `/api/designs/:id/blueprint-file` & dibubuhi identitas pengunduh. | **Eksportir** ajukan izin → **Desainer (Raka)** setujui → *blueprint* terbuka ber-watermark nama & waktu, terekam di *Log Akses IP*. |
| **Eksportir** | Kapasitas, mutu, & legalitas tidak jelas | **Status-Level Transparency (*Read-Only*):** menampilkan sisa kapasitas bengkel, riwayat versi spesifikasi, status QC, & lencana legalitas `SAH`/`BERTAHAP`. | Login **Eksportir (Dian)** → pantau semua pesanan, filter sentra, cek badge QC & legalitas tanpa melihat HPP. |
| **Pemasok Kecil** | Tersisih otomatis karena dokumen parsial | **Inclusive State Machine:** tidak memblokir biner; menyediakan status `TERVERIFIKASI_BERTAHAP` + masa tenggang terhubung ke **Klinik Dokumen Dinas**. | Login **Pak Hadi** → catat batch dokumen parsial → diterima sebagai `TERVERIFIKASI_BERTAHAP`; saat Dinas melengkapi dokumen, batch otomatis naik ke antrean verifikasi. |
| **Lembaga Verifikasi** | Kewenangan hukum diambil alih aplikasi | **Otoritas Eksklusif `VERIFIER` + SHA-256:** hanya peran `VERIFIER` yang dapat mengesahkan `SAH`/`DITOLAK` (`403` untuk Admin, `409` bila sudah final). *Hash* menjamin integritas/anti-duplikasi; keaslian tetap keputusan lembaga. | Login **Admin** → tombol verifikasi tidak tersedia. Login **Ibu Ratna (`VERIFIER`)** → tinjau dokumen, deteksi duplikasi *hash*, lalu sahkan `SAH`. |
| **Dinas & Konsorsium** | Tidak ada bukti nilai bisnis (MOV) & *lock-in* | **Dashboard 6 KPI MOV + Ekspor Terbuka (JSON/CSV/OpenAPI)** berbasiskan stack 100% *open-source* tanpa eksposur HPP privat. | Login **Dinas / Admin** → filter 3 sentra pilot di Dashboard MOV → unduh laporan CSV/JSON & skema OpenAPI 3.0. |

## 3.2 Arsitektur, Tech Stack & Batasan Perangkat

- **Bentuk Aplikasi:** **Progressive Web App (PWA) *Mobile-First & Offline-First*** — satu *codebase* ringan yang dapat di-*install* ke *Home Screen* HP perajin (Android utama) sekaligus responsif di laptop Eksportir/Dinas/Lembaga Verifikasi.
- **Tech Stack Terimplementasi (100% Open-Source):** Frontend **React + TypeScript + Vite + Tailwind CSS + `vite-plugin-pwa` (Workbox)** + **IndexedDB (`Dexie.js`)** + **Web Crypto API (SHA-256)**; **Backend Wajib** menggunakan **Node.js + Express + TypeScript + SQLite (lokal/pilot) / PostgreSQL (skala penuh)** dengan REST API OpenAPI & validasi server-side.
- **Mitigasi Keterbatasan PWA pada iOS/Safari (diakui terbuka):** Karena iOS tidak mendukung *Background Sync API* dan dapat membersihkan *cache* setelah ±7 hari tidak dibuka, sinkronisasi dipicu saat aplikasi dibuka (*foreground*), event `online`, dan tombol manual **"Sinkronkan"**, disertai kewajiban *install* ke *Home Screen*, pemanggilan `navigator.storage.persist()`, serta uji lapangan *Airplane Mode* 72 jam.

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

*Penegakan RBAC, Data Tiering, watermark, dan audit log dilakukan di server; lapisan klien mendukung UX dan ketahanan offline.*

## 3.3 Keamanan Data (3-Tier, RBAC, Offline Security) & Basis Data (ERD)

- **Data Tiering:** **Tier 1** (status publik terkendali: kapasitas, progres pesanan, status QC/legalitas), **Tier 2** (*Controlled IP*: berkas *blueprint* penuh hanya via `APPROVED` grant + *watermark*, tidak di-*cache offline*), **Tier 3** (*Strictly Private*: HPP & margin bengkel eksklusif pemilik; agregat MOV hanya tampil jika *k* ≥ 5 bengkel).
- **Keamanan Sisi Perangkat & Batasan yang Diakui:** Cache lokal terpisah per pengguna dan dibersihkan saat *logout*; HPP lokal dirancang terenkripsi AES-GCM berbasis PIN; *audit log* resmi bersifat *append-only* (`prev_hash`) di server; *watermark* ditujukan untuk deterensi & keterlacakan (diakui tidak mencegah foto layar); resolusi konflik *offline* menggunakan *idempotency key* (`sync_mutations`), *optimistic locking* (`version`/`CONFLICT_REVIEW`), dan aturan *Authority Wins* untuk keputusan Lembaga Verifikasi.

| Sumber Daya | Perajin | Desainer | Pemasok | Eksportir | Verifier | Dinas | Admin Koperasi |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Profil & Kapasitas Bengkel | CRUD (Milik) | — | — | R | — | R | CRUD |
| Katalog Desain — Berkas Penuh (Tier 2) | R (Grant) | CRUD + Approve | — | R (Grant) | — | — | R (Ringkas) |
| Pesanan Terversi & Bagi Kerja | R/U | — | — | CRU | — | — | R/U + Konsolidasi |
| Batch Bahan & Klinik Dokumen | CR (Batch) | — | CR + Klinik | R | **Verifikasi Resmi (`SAH`/`DITOLAK`)** | Klinik + R | R + Klinik |
| Checklist QC | CR (*self-check*) | — | — | R | — | — | CR Inspeksi Resmi (*append-only*) |
| **HPP & Margin Privat (Tier 3)** | **CRUD (Milik)** | **DENY** | **DENY** | **DENY** | **DENY** | **Agregat** | **Agregat** |
| Dashboard MOV & Audit Log | Sync Offline | Log Akses IP | Sync Offline | — | MOV + Audit | MOV + Audit | MOV + Sync + Audit |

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
        string role "7 Peran + Inspektur QC"
        string password_hash
        string status "AKTIF|NONAKTIF"
        string workshop_id FK
        string supplier_id FK
    }
    WORKSHOPS {
        string id PK
        string name
        string location "Jepara|Yogyakarta|Bali"
        int weekly_capacity_units
        int used_capacity_units
        int version
        string updated_at
    }
    DESIGNS {
        string id PK
        string designer_id FK
        string title
        string access_level "RESTRICTED|OPEN"
        string full_blueprint_ref "Tier-2"
        int version
    }
    DESIGN_ACCESS_GRANTS {
        string id PK
        string design_id FK
        string requester_id FK
        string status "REQUESTED|APPROVED|REJECTED|REVOKED"
        string watermark_code
    }
    SUPPLIERS {
        string id PK
        string name
        string scale "KECIL|BESAR"
        string coaching_status "LENGKAP|PEMBINAAN_DINAS"
        string grace_period_until
    }
    MATERIAL_BATCHES {
        string id PK
        string batch_code
        string supplier_id FK
        string workshop_id FK
        string doc_file_ref
        string doc_sha256_hash
        string verification_status "MENUNGGU|BERTAHAP|SAH|REVISI|DITOLAK"
        int version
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
        string verified_at
    }
    ORDERS {
        string id PK
        string order_code
        string exporter_id FK
        string design_id FK
        string consolidation_id FK
        int quantity
        int spec_version
        numeric agreed_price_total
        string status "PENAWARAN..TERKIRIM|CONFLICT_REVIEW"
        int version
    }
    ORDER_SPEC_REVISIONS {
        string id PK
        string order_id FK
        int version_no
        boolean artisan_approved
    }
    WORK_ALLOCATIONS {
        string id PK
        string order_id FK
        string workshop_id FK
        int allocated_qty
        string status
    }
    QC_INSPECTIONS {
        string id PK
        string order_id FK
        string inspection_type "SELF_CHECK|OFFICIAL"
        int attempt_no
        boolean passed
        string photo_refs
    }
    SHIPMENT_CONSOLIDATIONS {
        string id PK
        string consolidation_code
        string origin_hub
        string status "TERJADWAL|MUAT|BERANGKAT"
    }
    WORKSHOP_PRIVATE_COSTS {
        string id PK
        string workshop_id FK "Tier-3 Owner Only"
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
        string action
        string target_entity
        string prev_hash
        string created_at
    }
```

## 3.4 Architecture Decision Records (ADR-01 s.d. ADR-05)

| ID | Keputusan Arsitektur | Alasan & Konsekuensi Utama |
| :---: | :--- | :--- |
| **ADR-01** | **PWA *Mobile-First & Offline-First*** | Satu *codebase* untuk HP perajin (sinyal lemah ≥72 jam via IndexedDB + Workbox) & portal desktop eksportir/dinas; bebas *lock-in*. |
| **ADR-02** | **Katalog Berlapis + *Access Grant* & *Watermark*** | Melindungi hak cipta desainer tanpa menghambat promosi katalog; setiap pratinjau/unduhan tercatat di `audit_logs`. |
| **ADR-03** | **Pencatatan Asal Bahan *Per Batch* + SHA-256** | Ringan dipakai bengkel kecil (pencatatan per unit ditunda ke Fase 2) dengan verifikasi integritas & deteksi duplikasi hash/metadata. |
| **ADR-04** | **Verifikasi Resmi `VERIFIER` + *Adapter* OpenAPI** | Menjaga kewenangan hukum lembaga & menghindari risiko jadwal integrasi eksternal (R06), sambil menyiapkan *adapter* standar `/api/v1`. |
| **ADR-05** | **Backend Wajib & Keamanan Sisi Perangkat** | Seluruh kontrol keamanan (RBAC, *Data Tiering*, *watermark*, *audit log append-only*) ditegakkan di server; klien hanya pendukung UX & *offline*. |

## 3.5 Panduan Demo Aplikasi (Data Awal 8 Akun & 6 Skenario Inti)

Aplikasi telah ter-deploy di HTTPS dengan data awal realistis 3 sentra (6 bengkel, 4 desain, 5 batch, 6 pesanan, 1 alokasi kerja, 1 konsolidasi, HPP privat, dan audit log). **Kata sandi seluruh akun pilot: `kriya123`.**

| Peran | Email Akun Pilot | Fokus Demonstrasi ke Dosen |
| :--- | :--- | :--- |
| **Perajin (Jepara & Yogya)** | `bambang@kriyaekspor.id` / `sari@kriyaekspor.id` | **1) Offline-First:** matikan internet HP → isi QC / update kapasitas → nyalakan internet → *sync* otomatis.<br>**2) Privasi Tier 3:** buka Brankas HPP Privat (margin ~16,5%). |
| **Eksportir** | `dian@kriyaekspor.id` | **3) Transparansi tanpa HPP:** buat RFQ terversi, pantau kapasitas/QC/legalitas → buktikan HPP perajin 100% tersembunyi. Ajukan izin desain `RESTRICTED`. |
| **Desainer** | `raka@kriyaekspor.id` | **4) Proteksi IP:** setujui izin akses Eksportir → cek pratinjau ber-watermark & **Log Akses IP**. |
| **Pemasok Kecil & Dinas** | `hadi@kriyaekspor.id` / `hendra@kriyaekspor.id` | **5) Inklusi Pemasok Kecil:** catat batch dokumen parsial → status `TERVERIFIKASI_BERTAHAP`; Dinas selesaikan dokumen di Klinik → otomatis naik ke antrean verifikasi. |
| **Lembaga Verifikasi** | `ratna@kriyaekspor.id` | **6a) Otoritas Eksklusif:** tinjau dokumen, uji anti-duplikasi SHA-256, & sahkan batch (`SAH`). |
| **Admin Koperasi** | `nisa@kriyaekspor.id` | **6b) Operasi & MOV:** bagi kerja antar-bengkel, konsolidasi kontainer + Manifest CSV, & buka **Dashboard 6 Indikator MOV** + ekspor JSON/CSV/OpenAPI. |

---

# BAGIAN IV — RENCANA PROYEK LENGKAP (MARCHEWKA EDISI KE-5, BAB 2 & 4–8)

## 4.1 Metodologi Hibrid (PLC + SDLC 3 Iterasi + Learning Cycles)

Proyek memadukan **PLC 5 Fase** (tata kelola investasi & *Stage-Gate* G0–G3), **SDLC Agile Iteratif-Inkremental** (3 iterasi berimbang **31 / 41 / 26 SP = 98 SP**; kecepatan ±1,72–1,86 SP/hari kerja konstruksi), dan **Learning Cycles (LLC)** di setiap iterasi untuk menguji hipotesis adopsi lapangan:

| Dimensi | Iterasi 1 (Hari 32–72) | Iterasi 2 (Hari 72–128) | Iterasi 3 (Hari 128–164) |
| :--- | :--- | :--- | :--- |
| **Fokus & User Story** | Fondasi kapasitas, katalog, RFQ & *walking skeleton* auth/*offline* (`US-01, 02, 04, 05, 10a, 11a` — **31 SP**) | Legalitas *batch* SHA-256, Klinik Dinas, QC, *offline* penuh & Tiering/IP (`US-03, 06, 07, 08, 09, 10b, 11b` — **41 SP**) | Bagi kerja, konsolidasi, HPP privat, portal eksportir, MOV & OpenAPI (`US-12 s.d. US-17` — **26 SP**) |
| **Hipotesis LLC** | H1–H2: Profil bengkel terisi via HP ≤10 mnt & visibilitas kapasitas kurangi salah jadwal. | H3–H4: Pencatatan *batch* + *hash* diterima lembaga & *sync offline* ≥98% di sinyal lemah. | H5–H6: Konsolidasi percepat *lead time* & brankas margin privat dipakai rutin perajin. |
| **Acceptance & Gate** | **Gate 1 (Hari 72):** ≥70% bengkel pilot isi profil dalam 2 minggu; SUS ≥68; *sync* dasar jalan; 0 cacat kritis. | **Gate 2 (Hari 128):** ≥85% batch lengkap; *sync* ≥98%; 0 kebocoran HPP/IP; 0 cacat kritis. | **Gate 3 (Hari 161):** *Lead time* pilot ≤38 hari; kesiapan operasi & serah terima 100% lulus. |

## 4.2 Tata Kelola, Tim Inti (8 Personel) & Pengadaan (Marchewka Bab 4)

- **Project Board:** Ketua Konsorsium (Sponsor/Ketua), Dinas Perindustrian, Eksportir, **2 Perwakilan Perajin**, **1 Perwakilan Pemasok Kecil** (ketiganya memiliki hak suara & hak keberatan formal pada isu akses data/IP), serta **Lembaga Verifikasi (*Ex-Officio*)**.
- **Struktur Organisasi:** **Struktur Berbasis Proyek (*Project Organization*) dengan SME bermatriks** (8 personel penuh waktu melapor ke PM: **5 Internal** — PM, Analis Bisnis/Data, Dev Junior, Fasilitator Perubahan, Koordinator Lapangan/Data Steward; **3 Eksternal** — Tech Lead, Dev Senior PWA, QA & Keamanan Independen) dengan *pair programming* untuk transfer pengetahuan.
- **Batas Kewenangan & RACI Inti:** PM berwenang atas perubahan ≤Rp20 juta / ≤3 hari jalur kritis & pencairan *contingency* ≤Rp20 juta/kejadian (maks. 50% kumulatif); perubahan MOV, *scope Must*, *baseline*, *Stage-Gate*, serta **akuntabilitas UAT & penerimaan iterasi** berada di **Project Board**; **Verifikasi Legalitas** mutlak *Accountable/Responsible* pada **Lembaga Verifikasi**.
- **Pengadaan:** Kontrak **Fixed-Price per Iterasi** (termin 30% awal / 50% lulus UAT / 20% pasca-pilot) + T&M berbatas atas (*NTE*) untuk penyesuaian minor; anti *vendor lock-in* melalui 100% *open-source*, *source code escrow*, dan kepemilikan penuh data oleh konsorsium.

## 4.3 WBS (*100% Rule*), Anggaran & Kurva-S (Marchewka Bab 5 & 6)

| Kode | Elemen WBS Level-1 | Deliverable Utama & Kriteria Penerimaan | Biaya (Jt Rp) |
| :---: | :--- | :--- | :---: |
| **1.0** | **Manajemen Proyek** | Charter, Baseline Plan, Laporan EVM bulanan, Closure & PIR (disetujui Board) | **155** |
| **2.0** | **Pemahaman & Fondasi** | Studi lapangan 3 lokasi, Kamus Data, Kebijakan Data Tiering HPP & IP | **180** |
| **3.0** | **Arsitektur, Pengadaan & Infrastruktur** | ADR 1–5, Kontrak Vendor, Staging/Production Cloud & Escrow | **120** |
| **4.0** | **Pengembangan Sistem (3 Iterasi)** | Aplikasi PWA Offline-First + Backend API OpenAPI + Seed Data (98 SP lulus DoD) | **780** |
| **5.0** | **Kualitas & Keamanan Independen** | Laporan UAT, Pen-Test RBAC/HPP/Watermark, & Uji Offline Sync ≥98% (0 cacat kritis) | **160** |
| **6.0** | **Adopsi, Pelatihan & Pilot** | Pelatihan pra-musim puncak, *coaching* lokal, Pilot 3 lokasi (SUS ≥70) | **380** |
| **7.0** | **Serah Terima & Kesiapan Operasi** | Pelatihan 2 Admin + 1 Data Steward, Runbook, Backup, & Hypercare 90 hari | **60** |
| — | **Total Cost Baseline (100% WBS)** | *(Sub-total Sistem 3.0 + 4.0 = Rp900 jt; Non-Sistem = Rp935 jt)* | **1.835** |
| — | **Contingency Reserve (Berbasis Risiko)** | Cadangan terukur ≈ Total EMV 16 risiko (**Rp164,50 jt**, dibulatkan) | **165** |
| — | **Budget at Completion (BAC)** | **Total Pagu Anggaran Proyek Maksimum (≤ Rp2.000 juta)** | **2.000** |

**Distribusi Planned Value (PV) Kumulatif Bulanan (Jt Rp):** B1 `180` → B2 `420` → B3 `700` → **B4 `1.000`** *(Titik Uji EVM)* → B5 `1.300` → B6 `1.600` → B7 `1.850` → **B8 `2.000` (BAC)**.

## 4.4 Jadwal CPM/PERT, Gantt Chart & Penanganan Kendala Lapangan (Marchewka Bab 6)

- **Durasi Deterministik (CPM):** **164 hari kerja** (±7,8 bulan) sebagai **target baseline** (*buffer* 4 hari terhadap batas 168 hari).
- **Durasi Ekspektasi PERT (*Tₑ*):** **168,0 hari kerja** (∑σ² = 13,00; σ_CP = **3,61 hari**; peluang selesai ≤164 hari ±13%, ≤168 hari ±50%, ≤175 hari ±97%). Risiko jadwal dikelola melalui kebijakan *schedule reserve* di Gate 0, opsi penyederhanaan *Should* (`US-14/16`) bila SPI < 0,90, serta pengawalan ketat aktivitas paling variabel (**Konstruksi It-2** σ = 1,67 & **Konstruksi It-1** σ = 1,33).
- **Milestones Utama:** **M1** Charter & MOV (Hari 5) → **M2** Baseline & *Kick-Off Meeting* (Hari 24) → **M3** Gate 1 (Hari 72) → **M4** Gate 2 (Hari 128) → **M5** Serah Terima (Hari 161) → **M6** Penutupan Proyek (Hari 164).
- **Penanganan 4 Kendala Lapangan:** (1) **Musim Puncak (Hari 106–147):** seluruh pelatihan tatap muka It-1 (Hari 55–59) & It-2 (Hari 100–105) selesai sebelum Hari 106; (2) **Pengeringan Kayu (±10–14 hari):** Pilot It-2 berdurasi 20 hari kerja (*non-compressible*); (3) **Slot Inspeksi Lembaga:** dipesan paralel sejak Gate 1 (*float* 23 hari); (4) **Kendali Perubahan (*Change Control*):** setiap CR di luar *scope* wajib lewat *Change Request Form & Log* (Marchewka Fig. 5.6–5.7).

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

## 4.5 Risk Register (16 Risiko & EMV) & Rencana Kualitas (Marchewka Bab 7)

| ID | Risiko Utama | P | I | Skor | Dampak (Jt) | EMV (Jt) | Strategi & Mitigasi Inti |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **R07** | Adopsi perajin rendah (MOV tidak tercapai) | 50% | 9 | 4,50 | 40 | **20,00** | *Champion* lokal, insentif koperasi, *coaching*, *gate* adopsi |
| **R01** | Dokumen asal bahan palsu/dimanipulasi | 40% | 9 | 3,60 | 30 | **12,00** | Validasi format, SHA-256 (integritas/duplikasi), verifikasi eksklusif lembaga |
| **R03** | Perubahan spesifikasi berulang (*scope creep*) | 60% | 6 | 3,60 | 40 | **24,00** | *Change Control Form/Log*, MoSCoW, *time-box* |
| **R09** | Data historis bengkel/pemasok tidak standar | 60% | 6 | 3,60 | 25 | **15,00** | Kamus data, validasi input otomatis, pembersihan terjadwal |
| **R04** | Mutu produk tidak konsisten antar bengkel | 50% | 7 | 3,50 | 20 | **10,00** | *Checklist* QC digital + foto, inspeksi resmi Inspektur QC, SOP QC |
| **R06** | Ketergantungan integrasi sistem eksternal | 50% | 7 | 3,50 | 30 | **15,00** | Verifikasi manual peran `VERIFIER` + *adapter* OpenAPI (ADR-04) |
| **R08** | Literasi digital rendah & koneksi lemah | 60% | 5 | 3,00 | 15 | **9,00** | PWA *offline-first* (ADR-01), UI sederhana, *coaching* lapangan |
| **R02** | Pencurian / penyalinan desain (IP) | 30% | 9 | 2,70 | 40 | **12,00** | Katalog 2-tingkat, *Access Grant*, *watermark*, *audit log* (ADR-02) |
| **R05** | Keterlambatan konsolidasi pengiriman | 40% | 6 | 2,40 | 15 | **6,00** | Jadwal konsolidasi rutin, *buffer* muat, aturan prioritas |
| **R12** | Kebocoran data HPP bengkel | 25% | 9 | 2,25 | 25 | **6,25** | *Data Tiering* Tier 3, isolasi API DTO, RBAC ketat (ADR-05) |
| **R10** | Anggota kunci keluar / keterbatasan TI internal | 30% | 7 | 2,10 | 30 | **9,00** | *Pair programming* Eksternal–Internal, dokumentasi *runbook* |
| **R15** | Data *offline* hilang di iOS (eviksi sistem) | 30% | 7 | 2,10 | 15 | **4,50** | Wajib *Home Screen*, `storage.persist()`, *sync* saat dibuka, peringatan >5 hari |
| **R16** | Perangkat hilang/dipakai bersama (paparan HPP) | 25% | 8 | 2,00 | 15 | **3,75** | DB per pengguna, enkripsi HPP berbasis PIN, *remote logout* |
| **R13** | Musim puncak ganggu pelatihan/pilot | 40% | 5 | 2,00 | 10 | **4,00** | Seluruh pelatihan tatap muka selesai sebelum Hari ke-106 |
| **R14** | Keterlambatan slot inspeksi / jeda pengeringan | 40% | 5 | 2,00 | 10 | **4,00** | Pemesanan slot paralel sejak Gate 1 (*float* 23 hari) |
| **R11** | Vendor gagal kirim / *vendor lock-in* | 20% | 8 | 1,60 | 50 | **10,00** | *Fixed-price* per iterasi, *source code escrow*, OSS & standar terbuka |
| — | **Total EMV (Dasar Contingency Reserve)** | — | — | — | — | **164,50** | **Dibulatkan menjadi Contingency Reserve = Rp165 juta** |

**Standar Kualitas (*Quality Plan*):** (1) *Software:* 0 cacat kritis, SUS ≥70, *sync offline* ≥98%, muat ≤3 dtk, *zero HPP/IP leak*; (2) *Data:* kelengkapan ≥95%, keunikan *batch* & *hash* 100%, audit sampel 10%; (3) *Proses:* *Definition of Done*, *peer review*, dan *stage-gate* G1–G3.

## 4.6 Stakeholder, Komunikasi, EVM & Evaluasi Pasca-Implementasi (Marchewka Bab 8)

- **Strategi Stakeholder & Resolusi Konflik:** Kelompok inti pendukung (*Konsorsium, Dinas, Eksportir, Perajin, Desainer*) dikelola lewat pelibatan langsung di *Project Board*, transparansi status tanpa HPP, proteksi IP, dan Klinik Dokumen inklusif bagi pemasok kecil; kelompok resisten (*perantara/tengkulak & penyalin desain*, *Interest* −1) dinetralisasi melalui pembatasan akses data sensitif dan ajakan kemitraan berstandar. Eskalasi konflik berjenjang: negosiasi → mediasi PM (≤5 hari) → keputusan Board.
- **Komunikasi (*No Surprises*):** Laporan EVM & *Gate Deck* bulanan tatap muka ke *Project Board*; *daily stand-up* tim inti; buletin & sesi lapangan dua mingguan untuk perajin; rapat teknis awal iterasi bersama Lembaga Verifikasi; rapat triwulanan bersama Dinas.
- **Kendali EVM & PIR (3 & 6 Bulan):** Kinerja dipantau bulanan melalui `CPI = EV / AC` dan `SPI = EV / PV` (ambang eskalasi < **0,90** memicu *Learning Cycle* korektif / *rebaseline* ke Board). Pasca serah terima (*hypercare* 90 hari, anggaran operasi ±Rp130 jt/thn, 2 admin + 1 *data steward* terlatih), dilakukan **Post-Implementation Review (PIR) bulan ke-3 & ke-6** untuk memverifikasi pencapaian 6 indikator MOV terhadap ambang minimum 70% sebelum ekspansi ke 1.200 bengkel.

---

### Referensi Utama
1. Marchewka, J. T. (2015). *Information Technology Project Management: Providing Measurable Organizational Value* (5th ed.). Wiley.
2. Project Management Institute (PMI). (2013). *PMBOK® Guide* (5th ed.).
3. Undang-Undang Republik Indonesia Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.
4. Dokumen Studi Kasus *Varian P — KriyaEkspor Indonesia* (MPPL, Departemen Teknik Informatika ITS).
