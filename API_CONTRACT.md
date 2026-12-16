# API Contract & RBAC Specification — KriyaEkspor Indonesia

Dokumen ini merupakan **Single Source of Truth** untuk seluruh kontrak REST API, matriks otorisasi 7 peran (RBAC), isolasi data 3-lapis (*Data Tiering*), *state machine* bisnis, dan protokol sinkronisasi *offline-first* pada aplikasi **KriyaEkspor Indonesia**.

---

## 1. Konvensi Umum API

- **Base URL:** `/api` (diproxy otomatis oleh Vite `:5173` ke Express `:4000`).
- **Format Payload:** `application/json` (kecuali unggah berkas `multipart/form-data` dan ekspor `text/csv`).
- **Autentikasi:** Seluruh endpoint (kecuali `GET /api/health`, `POST /api/auth/login`, dan `GET /api/v1/openapi.json`) wajib menyertakan header:
  ```http
  Authorization: Bearer <session_token>
  ```
- **Format Error Standar:**
  ```json
  {
    "error": "Pesan kesalahan berbahasa Indonesia yang jelas untuk pengguna."
  }
  ```
- **Kode Status HTTP:**
  - `200 OK` — Permintaan/pembaruan berhasil.
  - `201 Created` — Entitas baru berhasil dibuat.
  - `400 Bad Request` — Validasi input gagal atau transisi status tidak valid.
  - `401 Unauthorized` — Token tidak ada, tidak valid, atau sesi berakhir.
  - `403 Forbidden` — Peran atau kepemilikan entitas tidak berwenang.
  - `404 Not Found` — Entitas tidak ditemukan.
  - `409 Conflict` — Konflik versi sinkronisasi, duplikasi hash SHA-256, atau pelanggaran immutabilitas.
- **Konvensi Waktu & Konkurensi:**
  - Timestamp menggunakan ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ss.sssZ`), tanggal kalender `YYYY-MM-DD`.
  - Entitas yang dapat diubah secara *offline* membawa `version` (integer) dan menerima `base_version` untuk deteksi konflik optimistik.

---

## 2. Matriks Otorisasi RBAC & Pemisahan Ruang Kerja (7 Peran)

### 2.1 Hak Akses Menu & Modul UI per Peran

Setiap peran **hanya** boleh melihat dan mengakses modul yang relevan dengan pekerjaannya. Tidak boleh ada modul/tab yang tercampur antar peran.

| Modul / Fitur | `PERAJIN` | `DESAINER` | `PEMASOK` | `EKSPORTIR` | `VERIFIER` | `DINAS` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Beranda (Ringkasan Peran)** | Ya | Ya | Ya | Ya | Ya | Ya | Ya |
| **Bengkel & Kapasitas (`US-01`)** | Edit milik sendiri + lihat lainnya | Tidak | Tidak | Read-only | Tidak | Read-only | Full CRUD (Tambah & Edit semua) |
| **Katalog Desain (`US-02`, `US-03`)** | Lihat + Ajukan Izin + Buka Watermark | **Unggah, Edit, Kelola & Cabut Izin** | Tidak | Lihat + Ajukan Izin + Buka Watermark | Tidak | Tidak | Read-only katalog |
| **Pesanan & Spesifikasi (`US-04`, `US-05`, `US-16`)** | Scope bengkel sendiri: Terima/Negosiasi/Tolak, Setujui Spec, Update Progres | Tidak | Tidak | Buat RFQ, Negosiasi, Revisi Spec, Tracking Read-only | Tidak | Tidak | Monitor semua + Buat/Update |
| **Alokasi Kerja Multi-Bengkel (`US-13`)** | Hanya lihat & update sub-tugas bengkel sendiri | Tidak | Tidak | Read-only | Tidak | Tidak | Buat alokasi & update semua |
| **Checklist QC Digital (`US-09`)** | Submit QC bengkel sendiri + lihat riwayat bengkel | Tidak | Tidak | Read-only status QC di kartu pesanan | Tidak | Tidak | Submit QC Koperasi + lihat semua |
| **Konsolidasi Kontainer (`US-14`)** | Tidak | Tidak | Tidak | Read-only kode konsolidasi di pesanan | Tidak | Tidak | Buat, Muat, Berangkatkan, Manifest CSV |
| **Batch Asal Bahan (`US-06`)** | Catat & revisi batch bengkel sendiri | Tidak | Catat & revisi batch pemasok sendiri | Read-only status legalitas | Lihat semua + **Verifikasi Eksklusif** | Read-only monitoring | Read-only monitoring |
| **Klinik Dokumen Pemasok Kecil (`US-07`)** | Tidak | Tidak | Read-only status pembinaan sendiri | Tidak | Tidak | **Kelola Penuh** (Daftar, Jadwal, Centang) | Kelola bersama Dinas |
| **Verifikasi Resmi `SAH/REVISI/DITOLAK` (`US-08`)** | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | **Eksklusif** | Tidak (`403`) | Tidak (`403`) |
| **Brankas HPP & Margin Privat (`US-15`)** | **Eksklusif bengkel sendiri** | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) |
| **Dashboard 6 KPI MOV & Ekspor (`US-12`, `US-17`)** | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | Tidak (`403`) | Read + Ekspor + Adapter | Read + Ekspor + Adapter | Read + Ekspor + Adapter |
| **Antrean Sinkronisasi Offline (`US-10`)** | **Ya** (Peran lapangan) | Tidak | **Ya** (Peran lapangan) | Tidak | Tidak | Tidak | **Ya** (Koordinator lapangan) |
| **Log Audit Sistem (`US-11`)** | Tidak (`403`) | Hanya log akses desain miliknya | Tidak (`403`) | Tidak (`403`) | **Ya** (Audit legalitas & sistem) | **Ya** (Audit tata kelola) | **Ya** (Audit penuh) |

### 2.2 Aturan Data Tiering 3-Lapis (Wajib Ditegakkan di Server)

1. **Tier 1 (Operasional Transparan):** Kapasitas bengkel, metadata katalog publik, status pesanan, status QC, status legalitas batch.
2. **Tier 2 (IP Desain Terbatas):**
   - File asli blueprint (`server/uploads/blueprints/*`) **dilarang** dilayani via static middleware publik; wajib melalui `GET /api/designs/:id/blueprint-file`.
   - Untuk desain `RESTRICTED`, server wajib menyamarkan `blueprint_specs` & mengosongkan `blueprint_url` kecuali peminta adalah Desainer pemilik atau memiliki `DesignAccessGrant` berstatus `APPROVED`.
3. **Tier 3 (HPP Privat Perajin):**
   - `workshop_private_costs` **hanya** dikirim ke `PERAJIN` dengan `workshop_id` yang cocok.
   - Seluruh endpoint publik/ekspor/audit dilarang keras menyertakan nominal `material_cost`, `labor_cost`, `overhead_cost`, maupun nama bengkel pada metrik margin.
   - Saat *logout*, tabel lokal `workshop_private_costs` di IndexedDB wajib dikosongkan.

---

## 3. Spesifikasi Endpoint REST API

### A. Kesehatan Sistem & Unggah Berkas

| Method | Endpoint | Akses | Deskripsi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publik | Cek status server & koneksi SQLite. |
| `POST` | `/api/uploads?category=docs\|qc\|thumbnails\|blueprints` | Terautentikasi | Unggah berkas multipart (`field: file`, maks. 15 MB). Mengembalikan `{ url, filename, stored_filename, mime_type, size_bytes, sha256 }`. |

---

### B. Autentikasi & Sesi (`US-11`)

#### `POST /api/auth/login`
- **Akses:** Publik
- **Request Body:** `{ "email": "string", "password": "string" }`
- **Response `200`:**
  ```json
  {
    "token": "64-char-hex-session-token",
    "expires_at": "2027-01-16T08:00:00.000Z",
    "user": {
      "id": "usr-perajin-1",
      "email": "bambang@kriyaekspor.id",
      "name": "Pak Bambang",
      "title": "Pemilik Bengkel",
      "organization": "CV Jati Indah Jepara",
      "role": "PERAJIN",
      "location": "Jepara",
      "workshop_id": "ws-jepara-1",
      "supplier_id": null,
      "avatar_initials": "PB"
    }
  }
  ```
- **Errors:** `400` (field kosong), `401` (kredensial salah).

#### `GET /api/auth/me`
- **Akses:** Terautentikasi (`Bearer`)
- **Response `200`:** `{ "user": UserAccount }`

#### `POST /api/auth/logout`
- **Akses:** Terautentikasi (`Bearer`)
- **Efek:** Menghapus token dari tabel `sessions`.
- **Response `200`:** `{ "ok": true }`

---

### C. Bengkel & Kapasitas (`US-01`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/workshops?location=` | `PERAJIN`, `EKSPORTIR`, `DINAS`, `ADMIN` | Daftar bengkel pilot (filter lokasi opsional). |
| `POST` | `/api/workshops` | `ADMIN` | Daftarkan bengkel baru (`name`, `owner_name`, `location`, `specialty`, `weekly_capacity_units >= 1`). Audit: `CREATE_WORKSHOP`. |
| `PATCH` | `/api/workshops/:id` | `ADMIN`, `PERAJIN` (hanya `workshop_id === :id`) | Ubah profil & kapasitas mingguan. Cek `base_version` (`409` jika usang). Audit: `UPDATE_WORKSHOP_CAPACITY`. |

---

### D. Katalog Desain & Akses IP (`US-02`, `US-03`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/designs` | `DESAINER`, `PERAJIN`, `EKSPORTIR`, `ADMIN` | Daftar desain (otomatis masking Tier-2 jika `RESTRICTED` tanpa grant `APPROVED`). |
| `POST` | `/api/designs` | `DESAINER` | Unggah desain baru (`title`, `category`, `location_origin`, `public_summary`, `dimensions_public`, `access_level`, `thumbnail_url`, `blueprint_url`, `blueprint_specs`). Audit: `CREATE_DESIGN`. |
| `PATCH` | `/api/designs/:id` | `DESAINER` (pemilik `designer_id === user.id`) | Ubah metadata, spesifikasi teknis, level akses, atau berkas desain. Audit: `UPDATE_DESIGN`. |
| `GET` | `/api/designs/:id/blueprint-file` | Pemilik `DESAINER`, desain `OPEN`, atau pemegang grant `APPROVED` | Mengirim berkas fisik blueprint. Mengembalikan `403` jika belum memiliki izin sah. |
| `POST` | `/api/designs/:id/access-requests` | `PERAJIN`, `EKSPORTIR` | Ajukan izin akses berkas penuh (`purpose` wajib). Cegah duplikasi (`409`). Generate `watermark_code`. Audit: `REQUEST_DESIGN_ACCESS`. |
| `PATCH` | `/api/designs/grants/:grantId` | `DESAINER` (pemilik desain terkait) | Putuskan izin: `{ "status": "APPROVED" \| "REJECTED" \| "REVOKED", "expires_at?": "YYYY-MM-DD" }`. Audit: `APPROVE/REJECT/REVOKE_DESIGN_GRANT`. |
| `POST` | `/api/designs/:id/audit-access` | Pihak berwenang membuka blueprint | Catat akses `{ "mode": "VIEW" \| "DOWNLOAD", "watermark_code": "string" }` ke `audit_logs`. |

---

### E. Pesanan, Negosiasi, Revisi, Alokasi & Konsolidasi (`US-04`, `US-05`, `US-13`, `US-14`, `US-16`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orders` | `PERAJIN` (scoped bengkel sendiri/alokasi), `EKSPORTIR` (scoped sendiri), `ADMIN` | Daftar pesanan terversi. |
| `POST` | `/api/orders` | `EKSPORTIR`, `ADMIN` | Buat RFQ/Pesanan baru berstatus awal `PENAWARAN`, `spec_version: 1`, `lead_time_days` terhitung dari `ordered_at → target_ship_date`. Batch `DITOLAK` ditolak (`400`). |
| `POST` | `/api/orders/:id/revisions` | `EKSPORTIR` (pemilik), `ADMIN` | Tambah revisi spesifikasi (`spec_version + 1`, `artisan_approved: false`). Audit: `UPDATE_SPEC`. |
| `PATCH` | `/api/orders/:id/decision` | `PERAJIN` (bengkel pelaksana), `EKSPORTIR` (saat `NEGOSIASI`), `ADMIN` | `{ "decision": "ACCEPT" \| "NEGOTIATE" \| "REJECT", "agreed_price_total?", "negotiation_notes?" }`. Saat `ACCEPT`, kapasitas bengkel terpakai otomatis bertambah. |
| `POST` | `/api/orders/:id/approve-spec` | `PERAJIN` (bengkel pelaksana), `ADMIN` | Menyetujui revisi spesifikasi terakhir (`artisan_approved = true`). Audit: `APPROVE_SPEC`. |
| `PATCH` | `/api/orders/:id/status` | `PERAJIN` (bengkel pelaksana), `ADMIN` | Progres tahap produksi sesuai state machine (`DITERIMA → BAHAN_SIAP → PRODUKSI → PENGERINGAN → SIAP_QC`, `REWORK → PRODUKSI / SIAP_QC`). |
| `POST` | `/api/orders/:id/allocations` | `ADMIN` | Bagi pesanan besar ke bengkel (`workshop_id`, `allocated_qty <= sisa_belum_dialokasikan`). Audit: `WORK_ALLOCATION`. |
| `PATCH` | `/api/orders/allocations/:allocationId` | `PERAJIN` (bengkel tertugas), `ADMIN` | Update status sub-tugas (`DITUGASKAN → PROSES → SELESAI`). Jika semua sub-tugas `SELESAI`, pesanan induk otomatis naik ke `SIAP_QC`. |
| `POST` | `/api/orders/consolidations` | `ADMIN` | Gabungkan pesanan `LULUS_QC` dengan batch `SAH`/`TERVERIFIKASI_BERTAHAP` ke jadwal kontainer (`TERJADWAL`). |
| `PATCH` | `/api/orders/consolidations/:id/status` | `ADMIN` | Progres `TERJADWAL → MUAT → BERANGKAT`. Saat `BERANGKAT`: pesanan terkait menjadi `TERKIRIM`, `shipped_at` & `lead_time_days` aktual dihitung, kapasitas bengkel dilepas. |

---

### F. Batch Legalitas, Klinik Dinas & Verifikasi Eksklusif (`US-06`, `US-07`, `US-08`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/batches` | `PERAJIN` (bengkel sendiri), `PEMASOK` (pemasok sendiri), `EKSPORTIR`, `VERIFIER`, `DINAS`, `ADMIN` | Daftar batch asal bahan beserta `doc_sha256_hash` dan `doc_file_url`. |
| `POST` | `/api/batches` | `PEMASOK`, `PERAJIN` | Catat batch baru + SHA-256. Duplikasi hash lintas batch mengembalikan `409` & mencatat `DUPLICATE_HASH_BLOCKED`. Pemasok `KECIL` dengan `is_partial_doc=true` mendapat status inklusif `TERVERIFIKASI_BERTAHAP`. |
| `PATCH` | `/api/batches/:id/revise` | `PEMASOK`, `PERAJIN` | Unggah dokumen revisi/lengkap untuk batch `REVISI` atau `TERVERIFIKASI_BERTAHAP` (validasi anti-duplikasi SHA-256), mengembalikan status ke `MENUNGGU_VERIFIKASI`. |
| `POST` | `/api/batches/suppliers` | `DINAS`, `ADMIN` | Daftarkan pemasok kecil baru ke program pembinaan Klinik Dokumen Dinas. |
| `PATCH` | `/api/batches/suppliers/:supplierId/clinic` | `DINAS`, `ADMIN` | Tandai dokumen selesai (`complete_doc`), ubah `next_clinic_date` / `grace_period_until`. Bila `docs_missing` kosong, batch `TERVERIFIKASI_BERTAHAP` pemasok tersebut otomatis naik ke `MENUNGGU_VERIFIKASI`. |
| `POST` | `/api/batches/:id/verify` | **`VERIFIER` (Eksklusif)** | Tetapkan keputusan resmi `{ "decision": "SAH" \| "REVISI" \| "DITOLAK", "notes" }`. Catatan wajib untuk `REVISI`/`DITOLAK`. Keputusan final `SAH`/`DITOLAK` bersifat permanen (`409` jika coba diubah). |

---

### G. Inspeksi Mutu QC Digital (`US-09`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/qc` | `PERAJIN` (bengkel sendiri), `EKSPORTIR`, `ADMIN` | Riwayat inspeksi QC lengkap dengan `attempt_no` dan `photo_url`. |
| `POST` | `/api/qc` | `PERAJIN` (bengkel pelaksana), `ADMIN` | Simpan checklist 4-poin + pembacaan kadar air + foto bukti. Validasi batas kadar air dari spesifikasi desain. Jika lulus → pesanan menjadi `LULUS_QC`; jika gagal → pesanan menjadi `REWORK` (mempertahankan `attempt_no: 1` untuk metrik *First-Pass Yield*). |

---

### H. Brankas HPP Privat Perajin (`US-15` — Tier 3)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/private-costs` | **`PERAJIN` (Eksklusif bengkel sendiri)** | Mengembalikan daftar HPP milik `user.workshop_id` + ringkasan total pendapatan, HPP, laba bersih, rata-rata margin. Peran lain: `403`. |
| `PUT` | `/api/private-costs/:orderId` | **`PERAJIN` (Eksklusif pemilik pesanan bengkel)** | Simpan/perbarui biaya bahan, tenaga kerja, overhead, pendapatan, catatan. Hitung `net_margin_pct` di server. Nominal biaya **tidak pernah** ditulis ke `audit_logs`. |
| `DELETE` | `/api/private-costs/:id` | **`PERAJIN` (Eksklusif pemilik catatan)** | Hapus catatan HPP milik bengkel sendiri. |

---

### I. Sinkronisasi Offline & Deteksi Konflik (`US-10`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sync/snapshot` | Terautentikasi | Menarik snapshot data dari SQLite yang sudah difilter sesuai RBAC & Data Tiering peran aktif ke IndexedDB lokal. |
| `POST` | `/api/sync/push` | `PERAJIN`, `PEMASOK`, `ADMIN` (serta mutasi tervalidasi RBAC) | Menerima array `mutations` dari Outbox IndexedDB. Mengecek RBAC per mutasi, anti-duplikasi SHA-256, dan `base_version` (mengembalikan status `SYNCED`, `CONFLICT`, atau `ERROR` per item + snapshot terbaru). |

---

### J. Tata Kelola MOV, Audit Log & OpenAPI Adapter (`US-11`, `US-12`, `US-17`)

| Method | Endpoint | Peran Diizinkan | Deskripsi & Validasi |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/governance/mov?location=ALL\|Jepara\|Yogyakarta\|Bali` | `ADMIN`, `DINAS`, `VERIFIER` | Menghitung 6 indikator MOV *real-time* dari SQLite (Baseline, Ambang 70%, Target Penuh, Realisasi) dengan median margin anonim. |
| `GET` | `/api/governance/export?format=json\|csv&location=` | `ADMIN`, `DINAS`, `VERIFIER` | Ekspor standar terbuka JSON/CSV (mengecualikan baris HPP Tier-3) + mencatat `EXPORT_MOV_DATA`. |
| `GET` | `/api/audit-logs` | `ADMIN`, `DINAS`, `VERIFIER` (penuh); `DESAINER` (khusus log akses desain miliknya) | Daftar jejak audit immutable. Peran `PERAJIN`, `PEMASOK`, `EKSPORTIR` mendapat `403`. |
| `GET` | `/api/v1/openapi.json` | Publik | Dokumen spesifikasi standar terbuka **OpenAPI 3.0.3**. |
| `GET` | `/api/v1/adapter/batches?status=` | `VERIFIER`, `DINAS`, `ADMIN` | Feed JSON standar `kriyaekspor-lvlk-adapter/1.0` untuk integrasi eksternal Lembaga Verifikasi. |

---

## 4. State Machines Resmi

1. **Pesanan (`OrderStatus`):**
   `PENAWARAN` → (`NEGOSIASI` ↔ `PENAWARAN`) → `DITOLAK` *(final)* | `DITERIMA` → `BAHAN_SIAP` → `PRODUKSI` → `PENGERINGAN` → `SIAP_QC` → (`REWORK` → `PRODUKSI` / `SIAP_QC`) → `LULUS_QC` → `TERKIRIM` *(final via Konsolidasi `BERANGKAT`)*.
2. **Legalitas Batch (`VerificationStatus`):**
   - Pemasok Kecil parsial: `TERVERIFIKASI_BERTAHAP` → *(dokumen lengkap via revisi atau Klinik Dinas)* → `MENUNGGU_VERIFIKASI`.
   - Verifikasi Resmi (`VERIFIER` saja): `MENUNGGU_VERIFIKASI` / `TERVERIFIKASI_BERTAHAP` → `REVISI` *(dapat diunggah ulang)* | `SAH` *(final, immutable)* | `DITOLAK` *(final, immutable)*.
3. **Izin Desain (`DesignAccessGrant.status`):**
   `REQUESTED` → `APPROVED` | `REJECTED`; `APPROVED` → `REVOKED`.
4. **Konsolidasi (`ShipmentConsolidation.status`):**
   `TERJADWAL` → `MUAT` → `BERANGKAT` *(final)*.

---

## 5. Kontrak IndexedDB Lokal (Dexie)

Setiap field yang digunakan di `.orderBy(...)` **wajib** terdaftar sebagai indeks di `src/db/database.ts`:
- `workshops`: `id, location, is_active_30d, sync_status, updated_at`
- `designs`: `id, designer_id, access_level, location_origin, created_at`
- `design_access_grants`: `id, design_id, requester_id, status, created_at`
- `suppliers`: `id, scale, location, coaching_status`
- `material_batches`: `id, batch_code, supplier_id, workshop_id, location, verification_status, doc_sha256_hash, sync_status, created_at`
- `verification_records`: `id, batch_id, verifier_id, verified_at`
- `orders`: `id, order_code, exporter_id, primary_workshop_id, location, status, batch_id, consolidation_id, sync_status, updated_at`
- `work_allocations`: `id, order_id, workshop_id, status, updated_at`
- `qc_inspections`: `id, order_id, workshop_id, location, attempt_no, passed, sync_status, inspected_at`
- `shipment_consolidations`: `id, consolidation_code, origin_hub, status, created_at`
- `workshop_private_costs`: `id, workshop_id, order_id, sync_status, updated_at`
- `anonymized_margins`: `++id, location`
- `audit_logs`: `id, actor_id, actor_role, action, target_entity, created_at`
- `sync_queue`: `id, entity, status, created_at`
