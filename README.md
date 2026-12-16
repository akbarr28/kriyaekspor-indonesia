# KriyaEkspor Indonesia — Offline-First Export PWA

Aplikasi **Progressive Web App (PWA) Offline-First** untuk manajemen rantai pasok, verifikasi legalitas bahan, proteksi hak cipta desain, isolasi privasi HPP perajin, dan evaluasi 6 indikator **MOV (Measurable Organizational Value)** bagi ekosistem kriya & furnitur ekspor di 3 wilayah pilot: **Jepara, Yogyakarta, dan Bali**.

> **Mata Kuliah:** Manajemen Proyek Perangkat Lunak (MPPL) — ITS  
> **Studi Kasus:** Varian P — KriyaEkspor Indonesia  
> **Deliverable 1:** [Deliverable1_Perencanaan_Proyek_dan_Perancangan_Sistem_KriyaEkspor.md](./Deliverable1_Perencanaan_Proyek_dan_Perancangan_Sistem_KriyaEkspor.md)

---

## Arsitektur & Perlindungan Kepentingan Aktor

1. **Perajin / Bengkel (`PERAJIN`):**
   - **Offline-First (ADR-01):** Menggunakan Service Worker (Workbox) + IndexedDB (`Dexie.js`) + Outbox Sync Queue agar input QC, kapasitas bengkel, batch, dan HPP tetap bekerja saat sinyal lemah atau *Airplane Mode*.
   - **Isolasi Privasi HPP (Tier 3):** Rincian biaya bahan, tenaga kerja, overhead, dan margin bersih perajin hanya dapat dilihat pemilik bengkel terkait (`0% leakage` ke Eksportir, Admin, maupun bengkel pesaing).
2. **Desainer (`DESAINER`):**
   - **Katalog 2-Tingkat & Dynamic Watermark (ADR-02):** Metadata publik terbuka, namun berkas teknis penuh terkunci hingga Desainer menyetujui permintaan akses (*Access Grant*). Tampilan & unduhan blueprint otomatis diberi watermark dinamis identitas pengunduh dan tercatat di Audit Log.
3. **Pemasok Bahan Kecil (`PEMASOK`):**
   - **Inklusi Pemasok Kecil:** Dokumen legalitas parsial tidak ditolak mentah-mentah; sistem menerimanya dengan status kuning **`TERVERIFIKASI_BERTAHAP`** dan memasukkannya ke **Klinik Dokumen Dinas** dalam masa tenggang.
4. **Lembaga Verifikasi (`VERIFIER`):**
   - **Otoritas Eksklusif & Anti-Duplikasi (ADR-03 & ADR-04):** Hanya peran `VERIFIER` yang dapat menetapkan status `SAH`, `REVISI`, atau `DITOLAK`. Dokumen dihitung sidik jari kriptografi **SHA-256** untuk memblokir duplikasi/pemalsuan dokumen lintas batch.
5. **Eksportir / Pembeli (`EKSPORTIR`):**
   - Transparansi kapasitas bengkel, versi spesifikasi pesanan (`v1 → v2` dengan persetujuan perajin), status QC, dan legalitas batch tanpa melihat HPP internal bengkel.
6. **Dinas & Konsorsium (`DINAS` / `ADMIN`):**
   - **Dashboard 6 Indikator MOV** *real-time* (Baseline vs Realisasi vs Ambang 70% vs Target Penuh) dengan median margin anonim, serta **Ekspor JSON & CSV Standar Terbuka** (anti *vendor lock-in*).

---

## Cara Menjalankan di Lokal (VS Code)

```bash
npm install
npm run dev
```

Aplikasi berjalan pada `http://localhost:5173` dan terbuka pada jaringan lokal (`--host`) agar dapat diakses dari HP dalam satu Wi-Fi.

### Build Produksi & Uji PWA Offline

```bash
npm run build
npm run preview
```

---

## Cara Demo di Mobile Device (HP) dengan Mode Pesawat (Offline Nyata)

Agar browser HP (Chrome Android / Safari iOS) mengizinkan instalasi **PWA ("Add to Home Screen")** dan mengaktifkan **Service Worker** secara penuh untuk *Airplane Mode*:

1. Push repository ini ke GitHub (`akbarr28`).
2. Hubungkan repository ke **Vercel** (gratis, otomatis mendapat HTTPS):
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Buka URL HTTPS Vercel di HP, lalu pilih **Install App / Tambahkan ke Layar Utama**.
4. Saat demo di depan dosen:
   - Buka aplikasi dari ikon Home Screen HP.
   - Nyalakan **Mode Pesawat (Airplane Mode)** di HP (atau gunakan tombol **Simulasi Offline** di kanan atas aplikasi).
   - Klik tombol **Demo** (ikon kuning) untuk mengikuti 6 skenario demo secara berurutan atau tekan **Reset ke Data Awal (Seed)** untuk mengulang demo dari kondisi bersih.

---

## 6 Skenario Demo Cepat

1. **Mode Offline-First (Perajin):** Aktifkan Offline → isi Checklist QC `ORD-2026-004` → lihat antrean *Pending Sync* → kembali Online untuk *auto-sync*.
2. **Isolasi Privasi HPP Tier 3 (Perajin vs Eksportir):** Lihat HPP & margin Pak Bambang → ganti peran ke Dian Kusuma (Eksportir) atau Ibu Sari (Perajin Yogyakarta) → buktikan 0 data bocor.
3. **Proteksi IP & Dynamic Watermark (Desainer):** Eksportir ajukan akses blueprint → Desainer setujui → Eksportir buka & unduh Blueprint ber-watermark → cek Audit Log.
4. **Inklusi Pemasok Kecil:** Pak Hadi catat batch baru dengan dokumen parsial → sistem hitung SHA-256 & beri status `TERVERIFIKASI_BERTAHAP` + Klinik Dokumen Dinas.
5. **Otoritas Eksklusif Lembaga Verifikasi & Anti-Duplikasi Hash:** Uji tombol *Tolak Dokumen Duplikat*, buktikan Admin tidak bisa mengesahkan batch, lalu ganti ke Ibu Ratna (`VERIFIER`) untuk menetapkan status `SAH`.
6. **Konsolidasi Pengiriman, Dashboard 6 KPI MOV & Ekspor Terbuka:** Admin Koperasi kelola konsolidasi kontainer & buka Dashboard MOV untuk melihat realisasi vs ambang 70% serta ekspor JSON/CSV terbuka.
