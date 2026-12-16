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
    <div className="space-y-6">
      {/* Warm Truffle Editorial Hero Band (zero black) */}
      <section className="sketch-card-dark relative overflow-hidden p-5 sm:p-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-3 -bottom-6 font-display text-[110px] leading-none font-bold text-[#F9F4EA]/[0.08] select-none sm:text-[148px]"
        >
          KE
        </span>
        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#CDAD85] uppercase">
              {ROLE_LABELS[user.role]} · {user.organization}
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[#F9F4EA] sm:text-3xl">
              Halo, <span className="text-[#CDAD85]">{user.name}</span>.
            </h2>
            <p className="mt-1 text-xs text-[#F9F4EA]/75">{user.title}</p>
          </div>
          <span className="rounded-full border border-[#CDAD85]/50 bg-[#F9F4EA]/10 px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#F9F4EA] uppercase">
            Sentra {user.location}
          </span>
        </div>

        {isOfflineFieldRole(user.role) && (isOffline || pendingSyncCount > 0) && (
          <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CDAD85] bg-[#C47457]/25 px-3.5 py-2.5 text-xs text-[#F9F4EA]">
            <div className="flex items-center gap-2">
              <CloudOff className="h-4 w-4 text-[#CDAD85]" />
              <span>
                {isOffline
                  ? `Bekerja offline — ${pendingSyncCount} transaksi menunggu sinkronisasi.`
                  : `${pendingSyncCount} transaksi offline siap disinkronkan ke server.`}
              </span>
            </div>
            {!isOffline && pendingSyncCount > 0 && (
              <button
                onClick={onSyncNow}
                className="btn-coral-on-dark px-3 py-1 text-[11px]"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Sinkronkan
              </button>
            )}
          </div>
        )}
      </section>

      {/* Role-Specific Editorial Summary Cards */}
      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {user.role === 'PERAJIN' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Pesanan Bengkel
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{orders.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {incomingRfqCount} penawaran · {readyQcCount} siap QC
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Batch Bahan
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{batches.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {sahBatchCount} SAH · {partialBatchCount} bertahap
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Kapasitas / Mgg
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">
                {myWorkshop ? `${myWorkshop.used_capacity_units}/${myWorkshop.weekly_capacity_units}` : '-'}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {myWorkshop
                  ? `Sisa ${Math.max(0, myWorkshop.weekly_capacity_units - myWorkshop.used_capacity_units)} unit`
                  : '-'}
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Rata-rata Margin
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {myAvgMargin !== null ? `${myAvgMargin}%` : '-'}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Catatan privat bengkel
              </p>
            </div>
          </>
        )}

        {user.role === 'DESAINER' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Karya Desain
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{myDesigns.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {myDesigns.filter((d) => d.access_level === 'RESTRICTED').length} terbatas
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Permintaan Izin
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {pendingDesignRequests}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Menunggu persetujuan
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Izin Aktif
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#5B634B]">
                {activeDesignGrants}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Ber-watermark aktif
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Log Akses IP
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{auditLogs.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Riwayat akses karya
              </p>
            </div>
          </>
        )}

        {user.role === 'PEMASOK' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Total Batch
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{batches.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {sahBatchCount} sudah SAH
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Tahap Bertahap
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {partialBatchCount}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Masa pembinaan Dinas
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Status Klinik
              </p>
              <p className="mt-2 font-display text-lg font-bold text-[#454436]">
                {mySupplier?.coaching_status === 'LENGKAP' ? 'Lengkap' : 'Pembinaan'}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {mySupplier?.docs_missing.length ?? 0} dokumen tersisa
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Jadwal Klinik
              </p>
              <p className="mt-2 font-mono text-base font-bold text-[#5B634B]">
                {mySupplier?.next_clinic_date ?? '-'}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Pendampingan Dinas
              </p>
            </div>
          </>
        )}

        {user.role === 'EKSPORTIR' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Pesanan Ekspor
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{orders.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {incomingRfqCount} penawaran/negosiasi
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Lulus QC / Kirim
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {orders.filter((o) => o.status === 'LULUS_QC' || o.status === 'TERKIRIM').length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Siap / sudah ekspor
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Bengkel Aktif
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                3 wilayah sentra
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Batch Legal SAH
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#5B634B]">
                {sahBatchCount}/{batches.length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Terverifikasi LVLK
              </p>
            </div>
          </>
        )}

        {user.role === 'VERIFIER' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Antrean Tinjau
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {pendingVerifyCount}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Menunggu keputusan
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Batch SAH
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#5B634B]">{sahBatchCount}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Dari {batches.length} total batch
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Tahap Bertahap
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">
                {partialBatchCount}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Dalam pembinaan Dinas
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Keputusan Resmi
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">
                {verifications.length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Riwayat audit tercatat
              </p>
            </div>
          </>
        )}

        {user.role === 'DINAS' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Pemasok Binaan
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {coachingSuppliersCount}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Dari {suppliers.length} pemasok
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Batch Bertahap
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">
                {partialBatchCount}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Masa tenggang klinik
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Batch SAH
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#5B634B]">
                {sahBatchCount}/{batches.length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Kepatuhan legalitas
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Bengkel Aktif
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                3 wilayah sentra
              </p>
            </div>
          </>
        )}

        {user.role === 'ADMIN' && (
          <>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Total Pesanan
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{orders.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {readyQcCount} siap QC
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Batch Bahan
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{batches.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                {sahBatchCount} SAH
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Bengkel Aktif
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#C47457]">
                {workshops.filter((w) => w.is_active_30d).length}/{workshops.length}
              </p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                3 wilayah sentra
              </p>
            </div>
            <div className="sketch-card p-4">
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
                Log Audit
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-[#454436]">{auditLogs.length}</p>
              <p className="mt-2 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                Aktivitas tercatat
              </p>
            </div>
          </>
        )}
      </section>

      {/* Role-Specific Quick Actions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="editorial-kicker">AKSES LANGSUNG</p>
            <h3 className="font-display text-lg font-bold text-[#454436]">Tindakan Cepat</h3>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {user.role === 'PERAJIN' && (
            <>
              <button
                onClick={() => onNavigate('orders', 'qc')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                    <ClipboardCheck className="h-4 w-4" />
                  </span>
                  <span>Isi Checklist Inspeksi QC ({readyQcCount} siap)</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
              <button
                onClick={() => onNavigate('more', 'margin')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] text-[#CDAD85]">
                    <Lock className="h-4 w-4" />
                  </span>
                  <span>Catat HPP &amp; Margin Privat Bengkel</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
            </>
          )}

          {user.role === 'DESAINER' && (
            <>
              <button
                onClick={() => onNavigate('designs')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                    <Palette className="h-4 w-4" />
                  </span>
                  <span>Kelola Katalog &amp; Permintaan Izin ({pendingDesignRequests})</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
              <button
                onClick={() => onNavigate('more', 'audit')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] text-[#CDAD85]">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <span>Lihat Log Akses IP Karya Anda</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
            </>
          )}

          {user.role === 'PEMASOK' && (
            <>
              <button
                onClick={() => onNavigate('batches', 'list')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <span>Catat &amp; Kelola Batch Bahan Anda</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
              <button
                onClick={() => onNavigate('batches', 'clinic')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] text-[#CDAD85]">
                    <HeartHandshake className="h-4 w-4" />
                  </span>
                  <span>Lihat Status Pembinaan Klinik Dinas</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
            </>
          )}

          {user.role === 'VERIFIER' && (
            <>
              <button
                onClick={() => onNavigate('batches', 'list')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <span>Tinjau Antrean Verifikasi ({pendingVerifyCount})</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
              <button
                onClick={() => onNavigate('more', 'mov')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] text-[#CDAD85]">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <span>Dashboard Kepatuhan &amp; Adapter OpenAPI</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
            </>
          )}

          {user.role === 'EKSPORTIR' && (
            <>
              <button
                onClick={() => onNavigate('orders', 'list')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>Pantau &amp; Buat Pesanan Ekspor (RFQ)</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
              <button
                onClick={() => onNavigate('designs')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] text-[#CDAD85]">
                    <Palette className="h-4 w-4" />
                  </span>
                  <span>Jelajahi Katalog Desain</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
            </>
          )}

          {(user.role === 'ADMIN' || user.role === 'DINAS') && (
            <>
              <button
                onClick={() => onNavigate('more', 'mov')}
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <span>Buka Dashboard Evaluasi MOV</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
              <button
                onClick={() =>
                  onNavigate(
                    user.role === 'DINAS' ? 'batches' : 'orders',
                    user.role === 'DINAS' ? 'clinic' : 'consolidation'
                  )
                }
                className="sketch-card-flat sketch-interactive group flex items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-3 text-xs font-bold text-[#454436]">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#605F4B] text-[#CDAD85]">
                    <FileCheck2 className="h-4 w-4" />
                  </span>
                  <span>
                    {user.role === 'DINAS'
                      ? 'Kelola Klinik Dokumen Pemasok Kecil'
                      : 'Konsolidasi Pengiriman Kontainer'}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#454436] transition-transform group-hover:translate-x-1 group-hover:text-[#C47457]" />
              </button>
            </>
          )}
        </div>
      </section>

      {/* Role-Scoped Recent Activity */}
      {['PERAJIN', 'EKSPORTIR', 'ADMIN'].includes(user.role) && orders.length > 0 && (
        <section className="sketch-card-flat overflow-hidden">
          <div className="flex items-center justify-between border-b-[1.5px] border-[#605F4B] bg-[#F3ECDF] px-4 py-3">
            <h3 className="font-display text-sm font-bold text-[#454436]">Pesanan Terbaru</h3>
            <button
              onClick={() => onNavigate('orders', 'list')}
              className="btn-outline px-3 py-1 text-[11px]"
            >
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-dashed divide-[#605F4B]/20 px-4">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#454436]">
                    <span className="font-mono text-[#C47457]">{o.order_code}</span> ·{' '}
                    {o.design_title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#7B7865]">
                    {o.primary_workshop_name} · {o.quantity} unit · Target {o.target_ship_date}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border-[1.5px] border-[#605F4B] bg-[#FFFDF9] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#454436] uppercase">
                  {o.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {['PEMASOK', 'VERIFIER', 'DINAS'].includes(user.role) && batches.length > 0 && (
        <section className="sketch-card-flat overflow-hidden">
          <div className="flex items-center justify-between border-b-[1.5px] border-[#605F4B] bg-[#F3ECDF] px-4 py-3">
            <h3 className="font-display text-sm font-bold text-[#454436]">Batch Bahan Terbaru</h3>
            <button
              onClick={() => onNavigate('batches', 'list')}
              className="btn-outline px-3 py-1 text-[11px]"
            >
              Lihat Semua
            </button>
          </div>
          <div className="divide-y divide-dashed divide-[#605F4B]/20 px-4">
            {batches.slice(0, 4).map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#454436]">
                    <span className="font-mono text-[#C47457]">{b.batch_code}</span> ·{' '}
                    {b.material_type}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#7B7865]">
                    {b.supplier_name} → {b.workshop_name} ({b.location})
                  </p>
                </div>
                <span className="shrink-0 rounded-full border-[1.5px] border-[#605F4B] bg-[#FFFDF9] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#454436] uppercase">
                  {b.verification_status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
