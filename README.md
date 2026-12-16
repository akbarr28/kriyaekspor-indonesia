# KriyaEkspor Indonesia — Offline-First Export PWA

Aplikasi **Progressive Web App (PWA) Offline-First** dengan backend **Node.js + Express + SQLite** untuk manajemen rantai pasok, verifikasi legalitas bahan, proteksi hak cipta desain, isolasi privasi HPP perajin, dan evaluasi 6 indikator **MOV** bagi ekosistem kriya & furnitur ekspor di 3 wilayah pilot: **Jepara, Yogyakarta, dan Bali**.

> **Mata Kuliah:** Manajemen Proyek Perangkat Lunak (MPPL) — ITS  
> **Studi Kasus:** Varian P — KriyaEkspor Indonesia  
> **Deliverable 1:** [Deliverable1_Perencanaan_Proyek_dan_Perancangan_Sistem_KriyaEkspor.md](./Deliverable1_Perencanaan_Proyek_dan_Perancangan_Sistem_KriyaEkspor.md)

---

## Menjalankan Aplikasi di Lokal

```bash
npm install
npm run dev
```

Perintah `npm run dev` menjalankan dua layanan sekaligus:
- **Backend API (Express + SQLite):** `http://localhost:4000`
- **Frontend PWA (Vite):** `http://localhost:5173` (otomatis mem-proxy `/api` dan `/uploads` ke `:4000`, serta dapat dibuka dari HP dalam satu jaringan Wi-Fi)

---

## Akun Awal Pilot (Seed)

Kata sandi default seluruh akun awal: **`kriya123`**

| Peran | Nama | Organisasi | Wilayah | Email |
| :--- | :--- | :--- | :--- | :--- |
| **Perajin** | Pak Bambang | CV Jati Indah Jepara | Jepara | `bambang@kriyaekspor.id` |
| **Perajin** | Ibu Sari | Sanggar Rotan Krebet | Yogyakarta | `sari@kriyaekspor.id` |
| **Desainer** | Raka Pratama | Studio Desain Kriya Nusantara | Yogyakarta | `raka@kriyaekspor.id` |
| **Pemasok** | Pak Hadi | Kelompok Tani Kayu Muria (Kecil) | Jepara | `hadi@kriyaekspor.id` |
| **Eksportir** | Dian Kusuma | PT Nusantara Exportindo | Jepara | `dian@kriyaekspor.id` |
| **Lembaga Verifikasi** | Ibu Ratna | LVLK | Jepara | `ratna@kriyaekspor.id` |
| **Dinas** | Pak Hendra | Dinas Perindustrian Jateng–DIY | Yogyakarta | `hendra@kriyaekspor.id` |
| **Admin Koperasi** | Mbak Nisa | Koperasi KriyaEkspor Indonesia | Jepara | `nisa@kriyaekspor.id` |
