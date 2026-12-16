import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  CloudOff,
  FileCheck2,
  HeartHandshake,
  Lock,
  Palette,
  RefreshCw,
} from 'lucide-react';
import { db } from '../db/database';
import { filterPrivateCostsForUser, isOfflineFieldRole, ROLE_LABELS } from '../services/rbacService';
import type { UserAccount } from '../types';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  pendingSyncCount: number;
  onSyncNow: () => void;
  onNavigate: (tab: string, subtab?: string) => void;
}

export const HomeView: React.FC<Props> = ({
  user,
  isOffline,
  pendingSyncCount,
  onSyncNow,
  onNavigate,
}) => {
  const workshops = useLiveQuery(() => db.workshops.toArray(), []) ?? [];
  const orders = useLiveQuery(() => db.orders.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.material_batches.toArray(), []) ?? [];
  const designs = useLiveQuery(() => db.designs.toArray(), []) ?? [];
  const grants = useLiveQuery(() => db.design_access_grants.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const verifications = useLiveQuery(() => db.verification_records.toArray(), []) ?? [];
  const allCosts = useLiveQuery(() => db.workshop_private_costs.toArray(), []) ?? [];
  const auditLogs = useLiveQuery(() => db.audit_logs.toArray(), []) ?? [];

  const myWorkshop = workshops.find((w) => w.id === user.workshop_id);
  const mySupplier = suppliers.find((s) => s.id === user.supplier_id);
  const myPrivateCosts = filterPrivateCostsForUser(user, allCosts);

  const myDesigns = designs.filter((d) => d.designer_id === user.id);
  const pendingDesignRequests = grants.filter((g) => g.status === 'REQUESTED').length;
  const activeDesignGrants = grants.filter((g) => g.status === 'APPROVED').length;

  const readyQcCount = orders.filter((o) => o.status === 'SIAP_QC' || o.status === 'REWORK').length;
  const incomingRfqCount = orders.filter(
    (o) => o.status === 'PENAWARAN' || o.status === 'NEGOSIASI'
  ).length;
  const pendingVerifyCount = batches.filter(
    (b) => b.verification_status === 'MENUNGGU_VERIFIKASI'
  ).length;
  const partialBatchCount = batches.filter(
    (b) => b.verification_status === 'TERVERIFIKASI_BERTAHAP'
  ).length;
  const sahBatchCount = batches.filter((b) => b.verification_status === 'SAH').length;
  const coachingSuppliersCount = suppliers.filter(
    (s) => s.coaching_status === 'PEMBINAAN_DINAS'
  ).length;

  const myAvgMargin =
    myPrivateCosts.length > 0
      ? Number(
          (
            myPrivateCosts.reduce((sum, c) => sum + c.net_margin_pct, 0) / myPrivateCosts.length
          ).toFixed(1)
        )
      : null;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-stone-500">
              {ROLE_LABELS[user.role]} · {user.organization}
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-stone-900">Halo, {user.name}</h2>
          </div>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
            Sentra {user.location}
          </span>
        </div>

        {isOfflineFieldRole(user.role) && (isOffline || pendingSyncCount > 0) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <CloudOff className="h-4 w-4 text-amber-700" />
              <span>
                {isOffline
                  ? `Bekerja offline — ${pendingSyncCount} transaksi menunggu sinkronisasi.`
                  : `${pendingSyncCount} transaksi offline siap disinkronkan ke server.`}
              </span>
            </div>
            {!isOffline && pendingSyncCount > 0 && (
              <button
                onClick={onSyncNow}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Sinkronkan
              </button>
            )}
          </div>
        )}
      </div>

      {/* Role-Specific Summary Cards (zero irrelevant metrics) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {user.role === 'PERAJIN' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Pesanan Bengkel</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{orders.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {incomingRfqCount} penawaran · {readyQcCount} siap QC
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Batch Bahan</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{batches.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {sahBatchCount} SAH · {partialBatchCount} bertahap
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Kapasitas Mingguan</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {myWorkshop ? `${myWorkshop.used_capacity_units}/${myWorkshop.weekly_capacity_units}` : '-'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {myWorkshop
                  ? `Sisa ${Math.max(0, myWorkshop.weekly_capacity_units - myWorkshop.used_capacity_units)} unit/mgg`
                  : '-'}
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Rata-rata Margin</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {myAvgMargin !== null ? `${myAvgMargin}%` : '-'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">Catatan privat bengkel</p>
            </div>
          </>
        )}

        {user.role === 'DESAINER' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Karya Desain Anda</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{myDesigns.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {myDesigns.filter((d) => d.access_level === 'RESTRICTED').length} terbatas
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Permintaan Masuk</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{pendingDesignRequests}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Menunggu persetujuan</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Izin Akses Aktif</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">{activeDesignGrants}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Ber-watermark aktif</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Log Akses IP</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{auditLogs.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Riwayat akses karya Anda</p>
            </div>
          </>
        )}

        {user.role === 'PEMASOK' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Total Batch Anda</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{batches.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">{sahBatchCount} sudah SAH</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Terverifikasi Bertahap</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{partialBatchCount}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Masa pembinaan Dinas</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Status Pembinaan</p>
              <p className="mt-1 text-sm font-bold text-stone-900">
                {mySupplier?.coaching_status === 'LENGKAP' ? 'Dokumen Lengkap' : 'Pembinaan Dinas'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {mySupplier?.docs_missing.length ?? 0} dokumen tersisa
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Jadwal Klinik</p>
              <p className="mt-1 text-sm font-bold text-emerald-800">
                {mySupplier?.next_clinic_date ?? '-'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">Pendampingan Dinas</p>
            </div>
          </>
        )}

        {user.role === 'EKSPORTIR' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Pesanan Ekspor</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{orders.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">{incomingRfqCount} penawaran/negosiasi</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Lulus QC / Terkirim</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {orders.filter((o) => o.status === 'LULUS_QC' || o.status === 'TERKIRIM').length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">Siap / sudah ekspor</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Bengkel Aktif</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">3 wilayah sentra</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Batch Legal (SAH)</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {sahBatchCount}/{batches.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">Terverifikasi LVLK</p>
            </div>
          </>
        )}

        {user.role === 'VERIFIER' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Antrean Verifikasi</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{pendingVerifyCount}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Menunggu keputusan</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Batch Disahkan (SAH)</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">{sahBatchCount}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Dari {batches.length} total batch</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Verifikasi Bertahap</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{partialBatchCount}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Dalam pembinaan Dinas</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Keputusan Tercatat</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{verifications.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Riwayat audit resmi</p>
            </div>
          </>
        )}

        {user.role === 'DINAS' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Pemasok Binaan</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{coachingSuppliersCount}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Dari {suppliers.length} pemasok</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Batch Bertahap</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{partialBatchCount}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Masa tenggang klinik</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Batch SAH</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {sahBatchCount}/{batches.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">Kepatuhan legalitas</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Bengkel Aktif</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">3 wilayah sentra</p>
            </div>
          </>
        )}

        {user.role === 'ADMIN' && (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Total Pesanan</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{orders.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">{readyQcCount} siap QC</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Batch Bahan</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{batches.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">{sahBatchCount} SAH</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Bengkel Aktif</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">3 wilayah sentra</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Log Audit</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{auditLogs.length}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Aktivitas tercatat</p>
            </div>
          </>
        )}
      </div>

      {/* Role-Specific Quick Actions */}
      <div className="rounded-2xl border border-stone-200 bg-white p-4">
        <h3 className="text-sm font-bold text-stone-900">Tindakan Cepat</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {user.role === 'PERAJIN' && (
            <>
              <button
                onClick={() => onNavigate('orders', 'qc')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <ClipboardCheck className="h-4 w-4 text-emerald-700" />
                  Isi Checklist Inspeksi QC ({readyQcCount} siap)
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
              <button
                onClick={() => onNavigate('more', 'margin')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-emerald-700" />
                  Catat HPP &amp; Margin Privat Bengkel
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'DESAINER' && (
            <>
              <button
                onClick={() => onNavigate('designs')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-emerald-700" />
                  Kelola Katalog &amp; Permintaan Izin ({pendingDesignRequests})
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
              <button
                onClick={() => onNavigate('more', 'audit')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  Lihat Log Akses IP Karya Anda
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'PEMASOK' && (
            <>
              <button
                onClick={() => onNavigate('batches', 'list')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  Catat &amp; Kelola Batch Bahan Anda
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
              <button
                onClick={() => onNavigate('batches', 'clinic')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <HeartHandshake className="h-4 w-4 text-emerald-700" />
                  Lihat Status Pembinaan Klinik Dinas
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'VERIFIER' && (
            <>
              <button
                onClick={() => onNavigate('batches', 'list')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  Tinjau Antrean Verifikasi ({pendingVerifyCount})
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
              <button
                onClick={() => onNavigate('more', 'mov')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-700" />
                  Dashboard Kepatuhan &amp; Adapter OpenAPI
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}

          {user.role === 'EKSPORTIR' && (
            <>
              <button
                onClick={() => onNavigate('orders', 'list')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Pantau &amp; Buat Pesanan Ekspor (RFQ)
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
              <button
                onClick={() => onNavigate('designs')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-emerald-700" />
                  Jelajahi Katalog Desain
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}

          {(user.role === 'ADMIN' || user.role === 'DINAS') && (
            <>
              <button
                onClick={() => onNavigate('more', 'mov')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-emerald-700" />
                  Buka Dashboard Evaluasi MOV
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
              <button
                onClick={() =>
                  onNavigate(
                    user.role === 'DINAS' ? 'batches' : 'orders',
                    user.role === 'DINAS' ? 'clinic' : 'consolidation'
                  )
                }
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  {user.role === 'DINAS'
                    ? 'Kelola Klinik Dokumen Pemasok Kecil'
                    : 'Konsolidasi Pengiriman Kontainer'}
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Role-Scoped Recent Activity */}
      {['PERAJIN', 'EKSPORTIR', 'ADMIN'].includes(user.role) && orders.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900">Pesanan Terbaru</h3>
            <button
              onClick={() => onNavigate('orders', 'list')}
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Lihat Semua
            </button>
          </div>
          <div className="mt-3 divide-y divide-stone-100">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-stone-900">
                    {o.order_code} · {o.design_title}
                  </p>
                  <p className="truncate text-[11px] text-stone-500">
                    {o.primary_workshop_name} · {o.quantity} unit · Target {o.target_ship_date}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-stone-700">
                  {o.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {['PEMASOK', 'VERIFIER', 'DINAS'].includes(user.role) && batches.length > 0 && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900">Batch Bahan Terbaru</h3>
            <button
              onClick={() => onNavigate('batches', 'list')}
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Lihat Semua
            </button>
          </div>
          <div className="mt-3 divide-y divide-stone-100">
            {batches.slice(0, 4).map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-stone-900">
                    {b.batch_code} · {b.material_type}
                  </p>
                  <p className="truncate text-[11px] text-stone-500">
                    {b.supplier_name} → {b.workshop_name} ({b.location})
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-stone-700">
                  {b.verification_status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
