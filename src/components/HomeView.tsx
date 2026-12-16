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
} from 'lucide-react';
import { db } from '../db/database';
import { filterPrivateCostsForUser, ROLE_LABELS } from '../services/rbacService';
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
  const grants = useLiveQuery(() => db.design_access_grants.toArray(), []) ?? [];
  const allCosts = useLiveQuery(() => db.workshop_private_costs.toArray(), []) ?? [];

  const myWorkshop = workshops.find((w) => w.id === user.workshop_id);
  const myPrivateCosts = filterPrivateCostsForUser(user, allCosts);

  const visibleOrders =
    user.role === 'PERAJIN' && user.workshop_id
      ? orders.filter((o) => o.primary_workshop_id === user.workshop_id)
      : orders;

  const readyQcCount = visibleOrders.filter((o) => o.status === 'SIAP_QC').length;
  const incomingRfqCount = visibleOrders.filter((o) => o.status === 'PENAWARAN').length;
  const pendingVerifyCount = batches.filter(
    (b) => b.verification_status === 'MENUNGGU_VERIFIKASI'
  ).length;
  const partialBatchCount = batches.filter(
    (b) => b.verification_status === 'TERVERIFIKASI_BERTAHAP'
  ).length;
  const pendingDesignRequests = grants.filter((g) => g.status === 'REQUESTED').length;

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
      {/* Operational Welcome Header */}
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

        {(isOffline || pendingSyncCount > 0) && (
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

      {/* Role-Focused Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <p className="text-[11px] font-medium text-stone-500">
            {user.role === 'PERAJIN' ? 'Pesanan Bengkel' : 'Total Pesanan'}
          </p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{visibleOrders.length}</p>
          <p className="mt-0.5 text-[11px] text-stone-500">
            {incomingRfqCount > 0 ? `${incomingRfqCount} penawaran baru` : `${readyQcCount} siap QC`}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <p className="text-[11px] font-medium text-stone-500">Batch Bahan</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">{batches.length}</p>
          <p className="mt-0.5 text-[11px] text-stone-500">
            {pendingVerifyCount} antre verifikasi · {partialBatchCount} bertahap
          </p>
        </div>

        {user.role === 'PERAJIN' && myWorkshop ? (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Kapasitas Mingguan</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {myWorkshop.used_capacity_units}/{myWorkshop.weekly_capacity_units}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">
                Sisa {Math.max(0, myWorkshop.weekly_capacity_units - myWorkshop.used_capacity_units)} unit/mgg
              </p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Rata-rata Margin</p>
              <p className="mt-1 text-2xl font-bold text-emerald-800">
                {myAvgMargin !== null ? `${myAvgMargin}%` : '-'}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">Data privat bengkel</p>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Bengkel Aktif</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-0.5 text-[11px] text-stone-500">3 wilayah sentra</p>
            </div>
            <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
              <p className="text-[11px] font-medium text-stone-500">Permintaan Desain</p>
              <p className="mt-1 text-2xl font-bold text-stone-900">{pendingDesignRequests}</p>
              <p className="mt-0.5 text-[11px] text-stone-500">Menunggu persetujuan</p>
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
            <button
              onClick={() => onNavigate('designs')}
              className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
            >
              <span className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-emerald-700" />
                Kelola Katalog &amp; Permintaan Akses ({pendingDesignRequests})
              </span>
              <ArrowRight className="h-4 w-4 text-stone-400" />
            </button>
          )}

          {(user.role === 'PEMASOK' || user.role === 'VERIFIER') && (
            <button
              onClick={() => onNavigate('batches', 'list')}
              className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
            >
              <span className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-emerald-700" />
                {user.role === 'VERIFIER'
                  ? `Tinjau Antrean Verifikasi (${pendingVerifyCount})`
                  : 'Catat Batch Asal Bahan Baru'}
              </span>
              <ArrowRight className="h-4 w-4 text-stone-400" />
            </button>
          )}

          {user.role === 'EKSPORTIR' && (
            <>
              <button
                onClick={() => onNavigate('orders', 'list')}
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Pantau &amp; Buat Pesanan Ekspor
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
                  onNavigate(user.role === 'DINAS' ? 'batches' : 'orders', user.role === 'DINAS' ? 'clinic' : 'consolidation')
                }
                className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-left text-xs font-semibold text-stone-800 hover:border-emerald-400 hover:bg-emerald-50/50"
              >
                <span className="flex items-center gap-2">
                  <FileCheck2 className="h-4 w-4 text-emerald-700" />
                  {user.role === 'DINAS'
                    ? 'Kelola Klinik Dokumen Pemasok Kecil'
                    : 'Alokasi Kerja & Konsolidasi Kontainer'}
                </span>
                <ArrowRight className="h-4 w-4 text-stone-400" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Recent Orders List */}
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
          {visibleOrders.slice(0, 4).map((o) => (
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
    </div>
  );
};
