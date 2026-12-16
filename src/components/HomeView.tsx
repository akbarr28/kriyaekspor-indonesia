import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  FileCheck2,
  Lock,
  Palette,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { db } from '../db/database';
import {
  filterPrivateCostsForUser,
  formatRupiah,
  ROLE_LABELS,
} from '../services/rbacService';
import type { UserAccount } from '../types';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  onNavigate: (tab: string, subtab?: string) => void;
  onOpenDemoGuide: () => void;
}

const ACTOR_PROTECTION_SUMMARY: Record<UserAccount['role'], { title: string; desc: string }> = {
  PERAJIN: {
    title: 'Kepentingan Anda Terjaga (Tier 3 Privasi HPP & Mode Offline)',
    desc: 'Rincian HPP & margin bengkel Anda terisolasi penuh dan tidak pernah terlihat oleh Eksportir maupun bengkel lain. Seluruh input QC, kapasitas & batch tetap berjalan saat offline.',
  },
  DESAINER: {
    title: 'Kepentingan Anda Terjaga (Tier 2 Proteksi IP & Dynamic Watermark)',
    desc: 'Berkas desain penuh terkunci secara default. Pengunduhan memerlukan izin eksplisit Anda, otomatis diberi watermark identitas pengunduh, dan tercatat di Audit Log.',
  },
  PEMASOK: {
    title: 'Kepentingan Anda Terjaga (Inklusi Pemasok Kecil — Tidak Tersisih)',
    desc: 'Dokumen legalitas parsial tetap diterima dengan status "Terverifikasi Bertahap" selama masa pembinaan Klinik Dokumen Dinas, disertai hash SHA-256 anti-manipulasi.',
  },
  EKSPORTIR: {
    title: 'Kepentingan Anda Terjaga (Transparansi Kapasitas, Mutu & Legalitas)',
    desc: 'Anda memperoleh visibilitas kapasitas 3 lokasi pilot, riwayat versi spesifikasi, hasil QC, dan status sah asal bahan tanpa melanggar privasi HPP perajin.',
  },
  VERIFIER: {
    title: 'Kepentingan Anda Terjaga (Otoritas Eksklusif Verifikasi Legalitas)',
    desc: 'Hanya akun Lembaga Verifikasi yang dapat menetapkan status SAH/REVISI/DITOLAK. Sistem membantu cek format & deteksi duplikasi hash SHA-256.',
  },
  DINAS: {
    title: 'Kepentingan Anda Terjaga (Pemantauan Inklusi & Verifikasi MOV)',
    desc: 'Anda dapat memantau progres Klinik Dokumen pemasok kecil, kepatuhan legalitas wilayah, dan 6 indikator MOV dengan ekspor terbuka CSV/JSON.',
  },
  ADMIN: {
    title: 'Kepentingan Konsorsium Terjaga (Tata Kelola & Kesiapan Operasi)',
    desc: 'Anda mengelola pembagian kerja antar-bengkel, konsolidasi kontainer, audit QC, dan laporan MOV, sambil menghormati batas privasi HPP dan kewenangan Lembaga Verifikasi.',
  },
};

export const HomeView: React.FC<Props> = ({
  user,
  isOffline,
  pendingSyncCount,
  onSyncNow,
  onNavigate,
  onOpenDemoGuide,
}) => {
  const workshops = useLiveQuery(() => db.workshops.toArray(), []) ?? [];
  const orders = useLiveQuery(() => db.orders.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.material_batches.toArray(), []) ?? [];
  const grants = useLiveQuery(() => db.design_access_grants.toArray(), []) ?? [];
  const allCosts = useLiveQuery(() => db.workshop_private_costs.toArray(), []) ?? [];
  const pendingQueue =
    useLiveQuery(() => db.sync_queue.where('status').equals('PENDING').toArray(), []) ?? [];

  const myWorkshop = workshops.find((w) => w.id === user.workshop_id);
  const myPrivateCosts = filterPrivateCostsForUser(user, allCosts);
  const avgMyMargin =
    myPrivateCosts.length > 0
      ? (
          myPrivateCosts.reduce((sum, c) => sum + c.net_margin_pct, 0) / myPrivateCosts.length
        ).toFixed(1)
      : '—';

  const readyQcOrders = orders.filter((o) => o.status === 'SIAP_QC');
  const pendingVerifyBatches = batches.filter((b) => b.verification_status === 'MENUNGGU_VERIFIKASI');
  const phasedBatches = batches.filter((b) => b.verification_status === 'TERVERIFIKASI_BERTAHAP');
  const pendingDesignGrants = grants.filter((g) => g.status === 'REQUESTED');
  const readyConsolidationOrders = orders.filter(
    (o) => o.status === 'LULUS_QC' && !o.consolidation_id
  );

  const protection = ACTOR_PROTECTION_SUMMARY[user.role];

  return (
    <div className="space-y-4">
      {/* Greeting & Role Defense Card */}
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-4 text-white shadow-md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40">
              {ROLE_LABELS[user.role]} • {user.location}
            </span>
            <h1 className="mt-2 text-lg font-bold tracking-tight sm:text-xl">
              Halo, {user.name}
            </h1>
            <p className="text-xs text-emerald-100/90">{user.organization}</p>
          </div>
          <button
            onClick={onOpenDemoGuide}
            className="rounded-xl bg-white/15 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/25"
          >
            Panduan Demo (6 Skenario)
          </button>
        </div>

        <div className="mt-3.5 flex items-start gap-2.5 rounded-xl bg-black/20 p-3 text-xs leading-relaxed text-emerald-50">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div>
            <p className="font-semibold text-amber-200">{protection.title}</p>
            <p className="mt-0.5 text-emerald-100/90">{protection.desc}</p>
          </div>
        </div>
      </div>

      {/* Offline / Pending Sync Alert Banner */}
      {(isOffline || pendingSyncCount > 0) && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
            isOffline
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-emerald-300 bg-emerald-50 text-emerald-950'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {isOffline ? (
              <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            ) : (
              <RefreshCw className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            )}
            <div className="text-xs">
              <p className="font-bold">
                {isOffline
                  ? `Mode Offline Aktif — ${pendingSyncCount} Transaksi Tersimpan Lokal (IndexedDB)`
                  : `Koneksi Kembali — ${pendingSyncCount} Antrean Siap Disinkronkan`}
              </p>
              <p className="mt-0.5 opacity-85">
                {isOffline
                  ? 'Anda tetap dapat mengisi Checklist QC, memperbarui kapasitas bengkel, mencatat batch SHA-256, dan menghitung HPP. Data akan tersinkronisasi otomatis saat sinyal kembali.'
                  : 'Tekan tombol sinkronisasi untuk mendorong antrean offline ke server pusat tanpa kehilangan data.'}
              </p>
              {pendingQueue.length > 0 && (
                <ul className="mt-1.5 list-inside list-disc space-y-0.5 text-[11px] opacity-90">
                  {pendingQueue.slice(0, 3).map((q) => (
                    <li key={q.id}>{q.summary}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          {!isOffline && pendingSyncCount > 0 && (
            <button
              onClick={onSyncNow}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sinkronkan ({pendingSyncCount})
            </button>
          )}
        </div>
      )}

      {/* Quick KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-medium text-stone-500">Bengkel Pilot Aktif</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {workshops.filter((w) => w.is_active_30d).length}
            <span className="text-sm font-normal text-stone-400"> / {workshops.length}</span>
          </p>
          <p className="mt-1 text-[11px] text-emerald-700">Jepara • Yogyakarta • Bali</p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-medium text-stone-500">Pesanan Ekspor Aktif</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{orders.length}</p>
          <p className="mt-1 text-[11px] text-amber-700">
            {readyQcOrders.length} Siap QC • {readyConsolidationOrders.length} Siap Konsolidasi
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs">
          <p className="text-[11px] font-medium text-stone-500">Batch Legalitas Bahan</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">
            {batches.filter((b) => b.verification_status === 'SAH').length}
            <span className="text-sm font-normal text-stone-400"> Sah</span>
          </p>
          <p className="mt-1 text-[11px] text-stone-600">
            {pendingVerifyBatches.length} Menunggu • {phasedBatches.length} Bertahap
          </p>
        </div>

        {user.role === 'PERAJIN' ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-emerald-900">Margin Privat Anda</p>
              <Lock className="h-3.5 w-3.5 text-emerald-700" />
            </div>
            <p className="mt-1 text-2xl font-bold text-emerald-950">{avgMyMargin}%</p>
            <p className="mt-1 text-[11px] text-emerald-800">Tier 3 • Hanya terlihat oleh Anda</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">Permintaan Akses IP</p>
            <p className="mt-1 text-2xl font-bold text-stone-900">{pendingDesignGrants.length}</p>
            <p className="mt-1 text-[11px] text-purple-700">Menunggu persetujuan Desainer</p>
          </div>
        )}
      </div>

      {/* Role-Specific Priority Action Cards */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-bold text-stone-800">Aksi Cepat Sesuai Peran Anda</h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {user.role === 'PERAJIN' && myWorkshop && (
            <>
              <button
                onClick={() => onNavigate('orders', 'qc')}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition hover:border-emerald-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      Isi Checklist QC Digital ({readyQcOrders.length} Siap QC)
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Dapat diisi 100% offline sebelum pengiriman untuk meningkatkan lolos inspeksi pertama.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>

              <button
                onClick={() => onNavigate('more', 'margin')}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition hover:border-emerald-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-100 p-2.5 text-amber-800">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      Kalkulator HPP & Margin Privat (Tier 3)
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Kapasitas {myWorkshop.name}: {myWorkshop.used_capacity_units}/
                      {myWorkshop.weekly_capacity_units} unit/minggu.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'DESAINER' && (
            <button
              onClick={() => onNavigate('designs')}
              className="flex items-center justify-between rounded-2xl border border-purple-200 bg-white p-4 text-left shadow-2xs transition hover:border-purple-400 sm:col-span-2"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-purple-100 p-2.5 text-purple-800">
                  <Palette className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    Kelola Katalog Desain & Persetujuan Izin IP ({pendingDesignGrants.length} Permintaan Baru)
                  </p>
                  <p className="mt-0.5 text-xs text-stone-600">
                    Setujui atau tolak permintaan berkas penuh; setiap akses otomatis dibubuhi Dynamic Watermark.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
            </button>
          )}

          {user.role === 'PEMASOK' && (
            <>
              <button
                onClick={() => onNavigate('batches', 'list')}
                className="flex items-center justify-between rounded-2xl border border-amber-200 bg-white p-4 text-left shadow-2xs transition hover:border-amber-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-100 p-2.5 text-amber-800">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">Catat Batch Kayu & Hash SHA-256</p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Dokumen parsial tetap diterima sebagai "Terverifikasi Bertahap" (bisa offline).
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>

              <button
                onClick={() => onNavigate('batches', 'clinic')}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition hover:border-emerald-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">Jadwal Klinik Dokumen Dinas</p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Pantau dokumen yang perlu dilengkapi sebelum batas masa tenggang.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'EKSPORTIR' && (
            <>
              <button
                onClick={() => onNavigate('orders', 'list')}
                className="flex items-center justify-between rounded-2xl border border-sky-200 bg-white p-4 text-left shadow-2xs transition hover:border-sky-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-sky-100 p-2.5 text-sky-800">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      Portal Eksportir: Pesanan, QC & Status Legalitas
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Buat pesanan/revisi spesifikasi terversi dan pantau status lulus QC (tanpa data HPP).
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>

              <button
                onClick={() => onNavigate('designs')}
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition hover:border-purple-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-purple-100 p-2.5 text-purple-800">
                    <Palette className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">Katalog Desain & Pengajuan Akses IP</p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Telusuri metadata desain & ajukan izin berkas penuh ber-watermark ke Desainer.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'VERIFIER' && (
            <button
              onClick={() => onNavigate('batches', 'list')}
              className="flex items-center justify-between rounded-2xl border border-teal-200 bg-white p-4 text-left shadow-2xs transition hover:border-teal-400 sm:col-span-2"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-teal-100 p-2.5 text-teal-800">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    Antrean Verifikasi Legalitas Resmi ({pendingVerifyBatches.length} Menunggu Keputusan)
                  </p>
                  <p className="mt-0.5 text-xs text-stone-600">
                    Tinjau SHA-256 hash dokumen dan tetapkan keputusan resmi SAH / REVISI / DITOLAK.
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
            </button>
          )}

          {(user.role === 'ADMIN' || user.role === 'DINAS') && (
            <>
              <button
                onClick={() => onNavigate('more', 'mov')}
                className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-white p-4 text-left shadow-2xs transition hover:border-emerald-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-emerald-100 p-2.5 text-emerald-800">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      Dashboard 6 Indikator MOV & Ekspor Terbuka
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      Pantau realisasi vs ambang 70% & target penuh, serta unduh data JSON/CSV.
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>

              <button
                onClick={() =>
                  user.role === 'ADMIN'
                    ? onNavigate('orders', 'consolidation')
                    : onNavigate('batches', 'clinic')
                }
                className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition hover:border-amber-400"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-amber-100 p-2.5 text-amber-800">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-stone-900">
                      {user.role === 'ADMIN'
                        ? `Pembagian Kerja & Konsolidasi (${readyConsolidationOrders.length} Siap Muat)`
                        : `Klinik Dokumen Pemasok Kecil (${phasedBatches.length} Batch Pembinaan)`}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-600">
                      {user.role === 'ADMIN'
                        ? 'Kelola distribusi pesanan besar antar-bengkel & jadwal kontainer ekspor.'
                        : 'Dampingi pemasok kecil agar lulus verifikasi penuh tanpa kehilangan akses pasar.'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-stone-400" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Snapshot Nilai Pesanan & Transparansi */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-stone-900">Pesanan Terbaru di 3 Lokasi Pilot</h3>
          <button
            onClick={() => onNavigate('orders', 'list')}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            Lihat Semua
          </button>
        </div>
        <div className="mt-3 divide-y divide-stone-100">
          {orders.slice(0, 4).map((o) => (
            <div key={o.id} className="flex items-center justify-between py-2.5 text-xs">
              <div>
                <p className="font-semibold text-stone-900">
                  {o.order_code} • {o.design_title}
                </p>
                <p className="text-stone-500">
                  {o.primary_workshop_name} ({o.location}) • {o.quantity} unit • Spec v{o.spec_version}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-block rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-700">
                  {o.status.replace('_', ' ')}
                </span>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  {formatRupiah(o.agreed_price_total)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
