# AGENT.md — Panduan Pengembangan KriyaEkspor Indonesia

Dokumen ini menjadi pedoman wajib bagi setiap agen AI maupun pengembang yang bekerja pada repository **KriyaEkspor Indonesia**.

---

## 1. Sumber Kebenaran (Source of Truth)

Sebelum mengubah atau menambah fitur apa pun, selalu rujuk dua dokumen utama di root repository:
1. **`API_CONTRACT.md`** — Matriks otorisasi 7 peran (RBAC), aturan Data Tiering 3-lapis, seluruh spesifikasi endpoint REST API, state machine, dan kontrak indeks IndexedDB.
2. **`Deliverable1_Perencanaan_Proyek_dan_Perancangan_Sistem_KriyaEkspor.md`** — Konteks bisnis (3 sentra pilot: Jepara, Yogyakarta, Bali), 18 User Stories (`US-01` s.d. `US-18`), NFR, dan indikator MOV.

Jika ditemukan ketidaksesuaian antara kode dan `API_CONTRACT.md`, **perbaiki kode agar 100% selaras dengan kontrak** (atau perbarui kontrak terlebih dahulu jika memang ada perubahan kebutuhan dari pemilik proyek).

---

## 2. Arsitektur & Stack Teknis

- **Frontend PWA:** React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + `vite-plugin-pwa` (Workbox) + `dexie` (IndexedDB).
- **Backend API:** Node.js 24 (`node:sqlite` `DatabaseSync`) + Express 5 + `multer` (unggah file fisik ke `server/uploads/`).
- **Perintah Utama:**
  - `npm run dev` — Menjalankan API (`:4000`) dan PWA (`:5173` dengan proxy `/api` & `/uploads`) secara bersamaan.
  - `npm run typecheck` — Mengecek TypeScript client (`tsconfig.json`) dan server (`tsconfig.server.json`).
  - `npm run build` — Menjalankan typecheck penuh + build produksi PWA (`dist/`).

### Pemisahan Tanggung Jawab Kode (Wajib Dijaga agar Siap Redesign UI)
- **`server/routes/` & `server/auth.ts`:** Seluruh validasi input, aturan bisnis, RBAC, Data Tiering, query SQLite, dan pencatatan Audit Log.
- **`src/services/`:** Komunikasi HTTP (`apiClient.ts`), autentikasi (`authService.ts`), logika *offline fallback* + sinkronisasi (`syncService.ts`), serta fungsi domain (`workshopService.ts`, `designService.ts`, `orderService.ts`, `batchService.ts`, `qcService.ts`, `privateCostService.ts`).
- **`src/components/`:** Layer tampilan dan interaksi pengguna **saja**. Dilarang menempatkan `fetch('/api/...')` langsung, logika query kompleks, atau manipulasi SQL/sync mentah di dalam komponen UI.

---

## 3. Aturan Ketat RBAC & Pemisahan Ruang Kerja (Anti Fitur Campur Aduk)

1. **Zero Mixed-Up Roles:** Setiap peran (`PERAJIN`, `DESAINER`, `PEMASOK`, `EKSPORTIR`, `VERIFIER`, `DINAS`, `ADMIN`) hanya boleh melihat menu navigasi, sub-tab, tombol aksi, dan data yang tercantum pada **Tabel 2.1 di `API_CONTRACT.md`**.
   - **Audit Log** dan **Antrean Sync Offline** adalah dua fitur terpisah — jangan pernah menggabungkannya untuk semua peran:
     - **Audit Log** hanya untuk `ADMIN`, `DINAS`, `VERIFIER` (dan `DESAINER` khusus log akses desain miliknya). `PERAJIN`, `PEMASOK`, dan `EKSPORTIR` **dilarang** mengakses Audit Log global.
     - **Sync Offline** hanya ditampilkan bagi peran lapangan yang bekerja offline (`PERAJIN`, `PEMASOK`, `ADMIN`).
   - **Sub-tab Pesanan:** `EKSPORTIR` tidak boleh melihat form input QC atau form konsolidasi; `PERAJIN` tidak boleh melihat form pembuatan konsolidasi Admin.
   - **Sub-tab Bahan:** `VERIFIER` fokus pada antrean verifikasi & riwayat keputusan; `DINAS` fokus pada Klinik Dokumen & monitoring; `PEMASOK` & `PERAJIN` fokus pada batch & dokumen milik mereka.
2. **Backend Enforcement First:** Menyembunyikan tombol di UI bukan kontrol keamanan. Setiap endpoint wajib menegakkan `requireAuth`, `requireRole(...)`, dan validasi kepemilikan (`workshop_id`, `designer_id`, `exporter_id`, `supplier_id`).

---

## 4. Invarian Keamanan & Data Tiering (Tidak Boleh Dilanggar)

1. **Tier 3 — HPP Privat Perajin (`workshop_private_costs`):**
   - Hanya `PERAJIN` pemilik `workshop_id` yang boleh `GET/PUT/DELETE`.
   - Dilarang bocor ke `/api/sync/snapshot` peran lain, `/api/governance/export`, maupun `audit_logs`.
   - Wajib dibersihkan dari IndexedDB saat `logoutSession()`.
2. **Tier 2 — Proteksi IP Desain (`designs` & `design_access_grants`):**
   - Direktori `server/uploads/blueprints/` tidak boleh disajikan via `express.static`.
   - Untuk desain `RESTRICTED`, server wajib menyamarkan spesifikasi teknis & mengosongkan `blueprint_url` bagi pengguna tanpa grant `APPROVED`.
   - Pratinjau & unduhan blueprint wajib menyematkan *Dynamic Watermark* identitas pengguna dan mencatat log audit.
3. **Otoritas Eksklusif Verifikasi (`material_batches`):**
   - Hanya peran `VERIFIER` yang boleh menetapkan `SAH`, `REVISI`, atau `DITOLAK`.
   - Keputusan `SAH` dan `DITOLAK` bersifat *immutable* (mengembalikan `409 Conflict` bila coba diubah).
   - Hash `SHA-256` dokumen wajib unik lintas seluruh batch (`409 Conflict` bila duplikat).

---

## 5. Aturan Teknis IndexedDB / Dexie (Wajib Diikuti!)

1. **DILARANG memanggil `.orderBy('<field>')` pada field yang tidak diindeks di `src/db/database.ts`!**
   - Kesalahan ini melempar `SchemaError` di runtime dan menyebabkan `useLiveQuery` mengembalikan `undefined` / array kosong (`[]`) secara diam-diam sehingga fitur tidak bisa digunakan.
   - Setiap kali menambah atau mengubah indeks di `src/db/database.ts`, naikkan nomor `this.version(N)` dan cocokkan seluruh indeks dengan Bagian 5 di `API_CONTRACT.md`.
2. **Fallback aman:** Jika mengurutkan berdasarkan field non-indeks, gunakan `.toArray()` lalu `.sort(...)` di JavaScript.
3. **Sync Snapshot Scoped:** Saat `applySnapshotToIndexedDB` berjalan, seluruh tabel cache (termasuk `workshop_private_costs`, `audit_logs`, `orders`, `material_batches`, `designs`) harus benar-benar mencerminkan hak akses akun yang sedang login — jangan biarkan sisa data akun sebelumnya tertinggal di IndexedDB setelah ganti akun/logout!

---

## 6. Standar Kualitas Produk (Anti "AI Slop")

1. **Dilarang ada teks/elemen meta-demo di dalam UI aplikasi:**
   - Tidak boleh ada modal "Panduan Demo", tombol "Demo", "Tip Demo", "Uji Pembuktian", atau istilah akademis internal (`ADR-01`, `FR-03`, `US-17`, `Marchewka`, `R01`) di antarmuka pengguna.
   - Tidak boleh ada input form yang terisi data fiktif *hardcoded* sebagai nilai awal (gunakan `placeholder` yang sopan dan informatif).
2. **Setiap tombol & interaksi harus bekerja 100%:**
   - Tidak boleh ada tombol mati, form yang diam saat diklik, atau error yang ditelan tanpa *feedback* ke pengguna.
   - Seluruh aksi asinkron wajib menampilkan *loading/disabled state* dan notifikasi hasil (sukses atau pesan error dari API).
3. **Bahasa Antarmuka:** Seluruh label, tombol, pesan validasi, dan notifikasi menggunakan Bahasa Indonesia yang ringkas, alami, dan mudah dipahami perajin lapangan.

---

## 7. Alur Kerja Git & Checklist Verifikasi Sebelum Commit

1. **Struktur Commit:**
   - Gunakan format konvensional yang tertaut ke User Story: `feat(US-XX): ...`, `fix(US-XX): ...`, `docs: ...`, `refactor: ...`, `style: ...`.
   - Hindari menggabungkan beberapa User Story yang tidak terkait dalam satu commit.
   - Jangan pernah meng-commit berkas runtime/build: `server/data/*.sqlite*`, `server/uploads/`, `dist/`, `dev-dist/`.
2. **Checklist Verifikasi Wajib Sebelum Commit:**
   - [ ] `npm run typecheck` dan `npm run build` lulus tanpa error.
   - [ ] Endpoint API yang disentuh telah diuji secara langsung (status `200`/`201`, serta uji penolakan `401`/`403`/`409`).
   - [ ] Setiap peran yang terdampak telah diuji alurnya di browser nyata (tidak ada Console Error / Dexie `SchemaError`, semua daftar terisi, semua tombol berfungsi, dan tidak ada tab/menu yang bocor ke peran lain).
