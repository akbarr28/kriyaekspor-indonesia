import React from 'react';
import { PlayCircle, RotateCcw, Shield, WifiOff, X } from 'lucide-react';
import type { UserAccount } from '../types';
import { DEMO_ACCOUNTS } from '../db/seedData';

interface Props {
  onClose: () => void;
  onJumpScenario: (user: UserAccount, tab: string, subtab?: string) => void;
  onResetSeed: () => void;
}

const SCENARIOS = [
  {
    step: 1,
    title: 'Mode Offline-First di Mobile (Perajin)',
    actorId: 'usr-perajin-1',
    tab: 'orders',
    subtab: 'qc',
    defense: 'Menjaga adopsi perajin di daerah sinyal lemah (ADR-01, NFR-01).',
    steps:
      'Aktifkan Mode Pesawat atau tombol "Simulasi Offline" → isi Checklist QC untuk ORD-2026-004 → lihat antrean Pending Sync → nyalakan koneksi kembali untuk auto-sync.',
  },
  {
    step: 2,
    title: 'Isolasi Privasi HPP / Data Tiering (Perajin vs Eksportir)',
    actorId: 'usr-perajin-1',
    tab: 'more',
    subtab: 'margin',
    defense: 'Menjaga HPP perajin tidak bocor ke eksportir/pesaing (Tier 3).',
    steps:
      'Buka Kalkulator Margin Privat sebagai Pak Bambang (margin 16,8%) → ganti peran ke Dian Kusuma (Eksportir) atau Ibu Sari (Perajin lain) → buktikan HPP 100% terisolasi.',
  },
  {
    step: 3,
    title: 'Proteksi IP Desain & Dynamic Watermark (Desainer)',
    actorId: 'usr-eksportir-1',
    tab: 'designs',
    defense: 'Melindungi file desain penuh dari penyalinan ilegal (ADR-02).',
    steps:
      'Sebagai Eksportir, klik "Ajukan Akses" pada Jepara Teak Chair → ganti ke Raka Pratama (Desainer) → klik Setujui → kembali ke Eksportir & buka Blueprint ber-Watermark + cek Audit Log.',
  },
  {
    step: 4,
    title: 'Inklusi Pemasok Kecil (Status Terverifikasi Bertahap)',
    actorId: 'usr-pemasok-1',
    tab: 'batches',
    subtab: 'list',
    defense: 'Pemasok kecil tidak tersisih meski dokumen parsial (Dimensi Social).',
    steps:
      'Login Pak Hadi (Pemasok Kecil) → catat batch kayu baru dengan dokumen parsial → sistem menghitung SHA-256 hash & memberi status kuning "TERVERIFIKASI BERTAHAP" (masuk Klinik Dokumen Dinas).',
  },
  {
    step: 5,
    title: 'Otoritas Eksklusif Lembaga Verifikasi & Anti-Duplikasi Hash',
    actorId: 'usr-verifier-1',
    tab: 'batches',
    subtab: 'list',
    defense: 'Kewenangan legalitas tetap di Lembaga Verifikasi (ADR-03 & ADR-04).',
    steps:
      'Tunjukkan Admin Koperasi tidak bisa mengesahkan batch → ganti ke Ibu Ratna (Lembaga Verifikasi) → sahkan batch BCH-2026-004 (SAH) → tercatat immutable di Audit Log.',
  },
  {
    step: 6,
    title: 'Konsolidasi Pengiriman, Dashboard 6 KPI MOV & Ekspor Terbuka',
    actorId: 'usr-admin-1',
    tab: 'more',
    subtab: 'mov',
    defense: 'Verifikasi nilai organisasi (MOV) & anti vendor lock-in (JSON/CSV).',
    steps:
      'Sebagai Mbak Nisa (Admin Koperasi), buat Konsolidasi Pengiriman di tab Pesanan → lalu buka Dashboard MOV untuk melihat 6 indikator real-time vs ambang 70% & ekspor JSON/CSV.',
  },
];

export const DemoGuideModal: React.FC<Props> = ({ onClose, onJumpScenario, onResetSeed }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/70 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-emerald-950 px-4 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold">Panduan Demo 1-on-1 (6 Skenario)</h2>
              <p className="text-xs text-emerald-200">
                Pembuktian System Design menjaga kepentingan seluruh aktor KriyaEkspor
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <strong>Tips Demo Offline:</strong> Aplikasi ini adalah PWA aktif (Service Worker + IndexedDB). Anda bisa menyalakan <em>Airplane Mode</em> di HP sungguhan atau menekan tombol <strong>Simulasi Offline</strong> di pojok kanan atas.
            </div>
          </div>

          {SCENARIOS.map((sc) => {
            const actor = DEMO_ACCOUNTS.find((a) => a.id === sc.actorId)!;
            return (
              <div
                key={sc.step}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5 transition hover:border-emerald-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-full bg-emerald-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                      Skenario {sc.step}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-stone-900">{sc.title}</h3>
                  </div>
                  <button
                    onClick={() => {
                      onJumpScenario(actor, sc.tab, sc.subtab);
                      onClose();
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-900"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    Buka
                  </button>
                </div>
                <p className="mt-1.5 text-xs font-medium text-emerald-900">
                  Pertahanan Desain: {sc.defense}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-600">{sc.steps}</p>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-4 py-3">
          <button
            onClick={() => {
              onResetSeed();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset ke Data Awal (Seed)
          </button>
          <button
            onClick={onClose}
            className="rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800"
          >
            Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
};
