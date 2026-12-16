import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  BarChart3,
  Building2,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { db } from '../db/database';
import { apiRequest, getAuthToken } from '../services/apiClient';
import {
  getAllowedMoreSubtabs,
  type MoreSubtabId,
  ROLE_COLORS,
  ROLE_LABELS,
} from '../services/rbacService';
import {
  clearSyncedQueueHistory,
  pullSnapshotFromServer,
  recordAuditLog,
  resolveConflictForceRetry,
  resolveConflictUseServer,
  triggerFileDownload,
} from '../services/syncService';
import type { PilotLocation, UserAccount } from '../types';
import { PrivateHppSection } from './PrivateHppSection';
import { WorkshopsSection } from './WorkshopsSection';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  initialSubtab?: string;
  onSyncNow: () => void;
  onNotify: (msg: string) => void;
}

type SubtabKey = 'workshops' | 'margin' | 'mov' | 'audit';

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
}

export const GovernanceAndMoreView: React.FC<Props> = ({
  user,
  isOffline,
  initialSubtab,
  onSyncNow,
  onNotify,
}) => {
  const allowedSubtabs = getAllowedMoreSubtabs(user.role);
  const validInitial: MoreSubtabId =
    initialSubtab && allowedSubtabs.includes(initialSubtab as MoreSubtabId)
      ? (initialSubtab as MoreSubtabId)
      : allowedSubtabs[0];

  const [subtab, setSubtab] = useState<MoreSubtabId>(validInitial);

  // Live IndexedDB queries
  const workshops = useLiveQuery(() => db.workshops.toArray(), []) ?? [];
  const orders = useLiveQuery(() => db.orders.toArray(), []) ?? [];
  const qcInspections = useLiveQuery(() => db.qc_inspections.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.material_batches.toArray(), []) ?? [];
  const allPrivateCosts = useLiveQuery(() => db.workshop_private_costs.toArray(), []) ?? [];
  const anonymizedMargins = useLiveQuery(() => db.anonymized_margins.toArray(), []) ?? [];
  const auditLogs =
    useLiveQuery(() => db.audit_logs.orderBy('created_at').reverse().toArray(), []) ?? [];
  const syncQueue =
    useLiveQuery(() => db.sync_queue.orderBy('created_at').reverse().toArray(), []) ?? [];

  // MOV location filter
  const [movLocation, setMovLocation] = useState<'ALL' | PilotLocation>('ALL');

  // Audit filter & search
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'IP' | 'VERIF' | 'OPS' | 'SYNC'>('ALL');
  const [auditSearch, setAuditSearch] = useState('');

  // --- MOV Live Computation ---
  const movMetrics = useMemo(() => {
    const fWorkshops =
      movLocation === 'ALL' ? workshops : workshops.filter((w) => w.location === movLocation);
    const fOrders = movLocation === 'ALL' ? orders : orders.filter((o) => o.location === movLocation);
    const fQc =
      movLocation === 'ALL'
        ? qcInspections
        : qcInspections.filter((q) => q.location === movLocation);
    const fBatches =
      movLocation === 'ALL' ? batches : batches.filter((b) => b.location === movLocation);
    const allowedWorkshopIds = new Set(fWorkshops.map((w) => w.id));
    const fCosts = allPrivateCosts.filter((c) => allowedWorkshopIds.has(c.workshop_id));
    const fAnonMargins =
      movLocation === 'ALL'
        ? anonymizedMargins
        : anonymizedMargins.filter((m) => m.location === movLocation);

    // 1. First-pass QC (%)
    const firstAttemptQc = fQc.filter((q) => q.attempt_no === 1);
    const qcPassPct =
      firstAttemptQc.length > 0
        ? Number(
            ((firstAttemptQc.filter((q) => q.passed).length / firstAttemptQc.length) * 100).toFixed(1)
          )
        : 0;

    // 2. Average lead time (days, lower is better)
    const avgLeadTime =
      fOrders.length > 0
        ? Number(
            (fOrders.reduce((acc, o) => acc + o.lead_time_days, 0) / fOrders.length).toFixed(1)
          )
        : 0;

    // 3. Workshops with new buyer (%)
    const newBuyerPct =
      fWorkshops.length > 0
        ? Number(
            (
              (fWorkshops.filter((w) => w.has_new_buyer_12m).length / fWorkshops.length) *
              100
            ).toFixed(1)
          )
        : 0;

    // 4. Valid origin batches SAH (%)
    const validBatchPct =
      fBatches.length > 0
        ? Number(
            (
              (fBatches.filter((b) => b.verification_status === 'SAH').length / fBatches.length) *
              100
            ).toFixed(1)
          )
        : 0;
    const partialBatchCount = fBatches.filter(
      (b) => b.verification_status === 'TERVERIFIKASI_BERTAHAP'
    ).length;

    // 5. Active workshops 30d (%)
    const activeWorkshopPct =
      fWorkshops.length > 0
        ? Number(
            ((fWorkshops.filter((w) => w.is_active_30d).length / fWorkshops.length) * 100).toFixed(1)
          )
        : 0;

    // 6. Anonymized median net margin (%)
    const marginSource =
      fAnonMargins.length > 0
        ? fAnonMargins.map((m) => m.net_margin_pct)
        : fCosts.map((c) => c.net_margin_pct);
    const medianMarginPct = computeMedian(marginSource);

    const items = [
      {
        id: 'MOV-1',
        name: 'Lolos Inspeksi Pertama (First-Pass QC)',
        dimension: 'Kualitas (Quality)',
        unit: '%',
        baseline: 68,
        threshold70: 84,
        target100: 90,
        actual: qcPassPct,
        lowerIsBetter: false,
        note: `${firstAttemptQc.filter((q) => q.passed).length} dari ${firstAttemptQc.length} inspeksi percobaan ke-1 lulus`,
      },
      {
        id: 'MOV-2',
        name: 'Waktu Pemenuhan Pesanan (Lead Time)',
        dimension: 'Operasional (Time)',
        unit: ' hari',
        baseline: 45,
        threshold70: 35,
        target100: 30,
        actual: avgLeadTime,
        lowerIsBetter: true,
        note: `Rata-rata dari ${fOrders.length} pesanan ekspor (lebih rendah lebih baik)`,
      },
      {
        id: 'MOV-3',
        name: 'Perajin Mendapat Pembeli Baru (12 bln)',
        dimension: 'Pasar (Growth)',
        unit: '%',
        baseline: 15,
        threshold70: 29,
        target100: 35,
        actual: newBuyerPct,
        lowerIsBetter: false,
        note: `${fWorkshops.filter((w) => w.has_new_buyer_12m).length} dari ${fWorkshops.length} bengkel pilot`,
      },
      {
        id: 'MOV-4',
        name: 'Batch Bukti Asal Bahan Valid (SAH)',
        dimension: 'Kepatuhan (Compliance)',
        unit: '%',
        baseline: 65,
        threshold70: 86,
        target100: 95,
        actual: validBatchPct,
        lowerIsBetter: false,
        note: `${fBatches.filter((b) => b.verification_status === 'SAH').length}/${fBatches.length} SAH · ${partialBatchCount} Terverifikasi Bertahap (Klinik Dinas)`,
      },
      {
        id: 'MOV-5',
        name: 'Perajin Aktif Rutin (30 Hari Terakhir)',
        dimension: 'Adopsi (Social)',
        unit: '%',
        baseline: 30,
        threshold70: 69,
        target100: 85,
        actual: activeWorkshopPct,
        lowerIsBetter: false,
        note: `${fWorkshops.filter((w) => w.is_active_30d).length} dari ${fWorkshops.length} bengkel aktif mencatat`,
      },
      {
        id: 'MOV-6',
        name: 'Margin Bersih Perajin (Median Anonim)',
        dimension: 'Ekonomi (Financial · Tier-3 Safe)',
        unit: '%',
        baseline: 12,
        threshold70: 16,
        target100: 18,
        actual: medianMarginPct,
        lowerIsBetter: false,
        note: `Agregat anonim dari ${marginSource.length} catatan margin bengkel`,
      },
    ];

    const passedThreshold = items.filter((m) =>
      m.lowerIsBetter ? m.actual > 0 && m.actual <= m.threshold70 : m.actual >= m.threshold70
    ).length;

    return { items, passedThreshold };
  }, [workshops, orders, qcInspections, batches, allPrivateCosts, anonymizedMargins, movLocation]);

  // --- Handlers: Open Data Export (US-12) ---
  const handleExportJson = async () => {
    const filename = `KriyaEkspor_MOV_OpenData_${movLocation}_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;

    if (!isOffline) {
      try {
        const data = await apiRequest<unknown>(
          `/api/governance/export?format=json&location=${encodeURIComponent(movLocation)}`
        );
        triggerFileDownload(filename, JSON.stringify(data, null, 2), 'application/json');
        await pullSnapshotFromServer();
        onNotify(`Berhasil mengunduh ${filename}.`);
        return;
      } catch {
        // Fallback to local export when server unreachable
      }
    }

    const exportPayload = {
      schema_version: 'kriyaekspor-open-export-v1.0',
      exported_at: new Date().toISOString(),
      exported_by: { name: user.name, role: user.role },
      location_filter: movLocation,
      privacy_notice: 'TIER_3_PRIVATE_HPP_EXCLUDED',
      mov_indicators: movMetrics.items,
      workshops,
      orders,
      material_batches: batches,
      qc_inspections: qcInspections,
    };
    triggerFileDownload(filename, JSON.stringify(exportPayload, null, 2), 'application/json');
    await recordAuditLog({
      user,
      action: 'EXPORT_MOV_DATA',
      target_entity: 'mov_dashboard',
      target_id: filename,
      summary: `Ekspor standar terbuka JSON (${movLocation}) dari cache lokal.`,
    });
    onNotify(`Berhasil mengunduh ${filename}.`);
  };

  const handleExportCsv = async () => {
    const filename = `KriyaEkspor_MOV_KPI_${movLocation}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    if (!isOffline) {
      try {
        const token = getAuthToken();
        const res = await fetch(
          `/api/governance/export?format=csv&location=${encodeURIComponent(movLocation)}`,
          { headers: token ? { Authorization: `Bearer ${token}` } : undefined }
        );
        if (res.ok) {
          const csvText = await res.text();
          triggerFileDownload(filename, csvText, 'text/csv;charset=utf-8;');
          await pullSnapshotFromServer();
          onNotify(`Berhasil mengunduh ${filename}.`);
          return;
        }
      } catch {
        // Fallback to local CSV
      }
    }

    const header = 'Kode,Indikator,Dimensi,Baseline,Ambang_70pct,Target_100pct,Realisasi,Satuan,Catatan';
    const rows = movMetrics.items.map(
      (m) =>
        `${m.id},"${m.name}","${m.dimension}",${m.baseline},${m.threshold70},${m.target100},${m.actual},"${m.unit.trim()}","${m.note}"`
    );
    triggerFileDownload(filename, [header, ...rows].join('\n'), 'text/csv;charset=utf-8;');
    await recordAuditLog({
      user,
      action: 'EXPORT_MOV_DATA',
      target_entity: 'mov_dashboard',
      target_id: filename,
      summary: `Ekspor ringkasan 6 indikator MOV ke CSV (${movLocation}).`,
    });
    onNotify(`Berhasil mengunduh ${filename}.`);
  };

  // Filtered audit logs
  const filteredAudits = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((a) => {
      if (auditFilter === 'IP') {
        if (
          ![
            'VIEW_DESIGN_FULL',
            'DOWNLOAD_WATERMARK',
            'CREATE_DESIGN',
            'UPDATE_DESIGN',
            'REQUEST_DESIGN_ACCESS',
            'APPROVE_DESIGN_GRANT',
            'REJECT_DESIGN_GRANT',
            'REVOKE_DESIGN_GRANT',
          ].includes(a.action)
        )
          return false;
      } else if (auditFilter === 'VERIF') {
        if (
          ![
            'CREATE_BATCH_HASH',
            'REVISE_BATCH_DOC',
            'DUPLICATE_HASH_BLOCKED',
            'VERIFY_BATCH',
            'UPDATE_CLINIC',
          ].includes(a.action)
        )
          return false;
      } else if (auditFilter === 'OPS') {
        if (
          ![
            'CREATE_ORDER',
            'DECIDE_ORDER',
            'UPDATE_SPEC',
            'APPROVE_SPEC',
            'QC_SUBMIT',
            'WORK_ALLOCATION',
            'CONSOLIDATION_CREATED',
            'CONSOLIDATION_UPDATED',
            'UPDATE_WORKSHOP_CAPACITY',
            'CREATE_WORKSHOP',
          ].includes(a.action)
        )
          return false;
      } else if (auditFilter === 'SYNC') {
        if (
          !['UPDATE_PRIVATE_HPP', 'DELETE_PRIVATE_HPP', 'SYNC_PUSH', 'EXPORT_MOV_DATA', 'LOGIN'].includes(
            a.action
          )
        )
          return false;
      }

      if (!q) return true;
      return (
        a.actor_name.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.target_id.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, auditFilter, auditSearch]);

  const pendingSyncItems = syncQueue.filter((i) => i.status === 'PENDING');
  const conflictSyncItems = syncQueue.filter((i) => i.status === 'CONFLICT');
  const syncedCount = syncQueue.filter((i) => i.status === 'SYNCED').length;

  return (
    <div className="space-y-4">
      {/* Sub-navigation pills filtered strictly by API_CONTRACT.md Table 2.1 */}
      {allowedSubtabs.length > 1 && (
        <div
          className="grid gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xs"
          style={{ gridTemplateColumns: `repeat(${allowedSubtabs.length}, minmax(0, 1fr))` }}
        >
          {(
            [
              { key: 'mov' as const, label: 'Dashboard MOV', icon: BarChart3 },
              { key: 'margin' as const, label: 'HPP Privat', icon: Lock },
              { key: 'workshops' as const, label: 'Bengkel', icon: Building2 },
              { key: 'sync' as const, label: 'Sync Offline', icon: RefreshCw },
              {
                key: 'audit' as const,
                label: user.role === 'DESAINER' ? 'Log Akses IP' : 'Audit Log',
                icon: Activity,
              },
            ] as const
          )
            .filter((tab) => allowedSubtabs.includes(tab.key))
            .map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setSubtab(key)}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  subtab === key
                    ? 'bg-emerald-900 text-white shadow-2xs'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
        </div>
      )}

      {/* ================= SUBTAB 1: DASHBOARD 6 KPI MOV ================= */}
      {subtab === 'mov' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-950 via-emerald-950 to-stone-900 p-4 text-white shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                  <TrendingUp className="h-3 w-3" />
                  Evaluasi Indikator Kinerja (MOV)
                </span>
                <h2 className="mt-1.5 text-lg font-bold">
                  Dashboard 6 Indikator Operasional KriyaEkspor
                </h2>
                <p className="mt-0.5 text-xs text-emerald-100/90">
                  Realisasi dihitung langsung dari data operasional lintas sentra terhadap ambang
                  kelayakan 70% dan target penuh.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-center">
                <p className="text-[10px] uppercase tracking-wider text-emerald-200">
                  Indikator &ge; Ambang 70%
                </p>
                <p className="text-2xl font-extrabold text-amber-300">
                  {movMetrics.passedThreshold} / 6
                </p>
              </div>
            </div>

            {/* Filter Wilayah & Export Open Standard */}
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'Jepara', 'Yogyakarta', 'Bali'] as const).map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setMovLocation(loc)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      movLocation === loc
                        ? 'bg-amber-400 text-stone-950'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {loc === 'ALL' ? 'Semua Wilayah (3 Pilot)' : loc}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  Ekspor JSON Terbuka
                </button>
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Ekspor CSV
                </button>
              </div>
            </div>
          </div>

          {/* 6 KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            {movMetrics.items.map((m) => {
              const reachedTarget = m.lowerIsBetter
                ? m.actual > 0 && m.actual <= m.target100
                : m.actual >= m.target100;
              const reachedThreshold = m.lowerIsBetter
                ? m.actual > 0 && m.actual <= m.threshold70
                : m.actual >= m.threshold70;

              // Progress calculation from baseline -> target100
              let progressPct = 0;
              if (m.lowerIsBetter) {
                const totalGain = m.baseline - m.target100;
                const currentGain = m.baseline - m.actual;
                progressPct = totalGain > 0 ? Math.max(0, Math.min(100, (currentGain / totalGain) * 100)) : 0;
              } else {
                const totalGain = m.target100 - m.baseline;
                const currentGain = m.actual - m.baseline;
                progressPct = totalGain > 0 ? Math.max(0, Math.min(100, (currentGain / totalGain) * 100)) : 0;
              }

              return (
                <div
                  key={m.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold text-stone-400">
                        {m.id} · {m.dimension}
                      </span>
                      <h3 className="text-sm font-bold text-stone-900">{m.name}</h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        reachedTarget
                          ? 'bg-emerald-100 text-emerald-900'
                          : reachedThreshold
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {reachedTarget
                        ? 'Target Tercapai'
                        : reachedThreshold
                        ? 'Lolos Ambang 70%'
                        : 'Perlu Akselerasi'}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div className="text-2xl font-extrabold text-emerald-950">
                      {m.actual}
                      <span className="text-sm font-semibold text-stone-500">{m.unit}</span>
                    </div>
                    <div className="text-right text-[11px] text-stone-500">
                      <div>
                        Baseline: <strong className="text-stone-700">{m.baseline}{m.unit}</strong>
                      </div>
                      <div>
                        Ambang 70%: <strong className="text-amber-700">{m.threshold70}{m.unit}</strong> · Target:{' '}
                        <strong className="text-emerald-700">{m.target100}{m.unit}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar with 70% marker */}
                  <div className="relative mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        reachedTarget
                          ? 'bg-emerald-600'
                          : reachedThreshold
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.round(progressPct)}%` }}
                    />
                    <div
                      title="Ambang Kelayakan 70%"
                      className="absolute top-0 bottom-0 left-[70%] w-0.5 bg-stone-900/60"
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-stone-600">{m.note}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3 text-xs text-stone-700">
            <div className="flex items-start gap-2.5">
              <Download className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div>
                Ekspor data menggunakan format standar terbuka <strong>JSON</strong>,{' '}
                <strong>CSV</strong>, dan skema <strong>OpenAPI 3.0</strong> untuk integrasi
                Lembaga Verifikasi. Rincian HPP privat bengkel otomatis dikecualikan.
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={async () => {
                  try {
                    const spec = await apiRequest<unknown>('/api/v1/openapi.json');
                    triggerFileDownload(
                      'kriyaekspor-openapi-v1.json',
                      JSON.stringify(spec, null, 2),
                      'application/json'
                    );
                    onNotify('Spesifikasi OpenAPI 3.0 diunduh.');
                  } catch {
                    onNotify('Gagal mengunduh OpenAPI (pastikan terhubung ke server).');
                  }
                }}
                className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-[11px] font-semibold text-stone-800 hover:bg-stone-100"
              >
                Unduh OpenAPI 3.0
              </button>
              <button
                onClick={async () => {
                  try {
                    const feed = await apiRequest<unknown>('/api/v1/adapter/batches');
                    triggerFileDownload(
                      `KriyaEkspor_LVLK_Adapter_${new Date().toISOString().slice(0, 10)}.json`,
                      JSON.stringify(feed, null, 2),
                      'application/json'
                    );
                    onNotify('Feed Adapter Verifikasi (JSON standar) berhasil diunduh.');
                  } catch {
                    onNotify('Gagal mengunduh feed adapter (pastikan terhubung ke server).');
                  }
                }}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                Ekspor Adapter Verifikasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= SUBTAB 2: HPP PRIVAT ================= */}
      {subtab === 'margin' && (
        <PrivateHppSection user={user} isOffline={isOffline} onNotify={onNotify} />
      )}

      {/* ================= SUBTAB 3: BENGKEL & KAPASITAS ================= */}
      {subtab === 'workshops' && (
        <WorkshopsSection user={user} isOffline={isOffline} onNotify={onNotify} />
      )}

      {/* ================= SUBTAB 4: ANTREAN SINKRONISASI OFFLINE (PERAJIN / PEMASOK / ADMIN) ================= */}
      {subtab === 'sync' && allowedSubtabs.includes('sync') && (
        <div className="space-y-4">
          {/* Sync Queue & Conflict Resolution Inspector (US-10) */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Antrean Sinkronisasi Offline
                </h3>
                <p className="text-xs text-stone-500">
                  {pendingSyncItems.length} tertunda · {conflictSyncItems.length} konflik ·{' '}
                  {syncedCount} tersinkron
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {syncedCount > 0 && (
                  <button
                    onClick={async () => {
                      await clearSyncedQueueHistory();
                      onNotify('Riwayat antrean yang sudah tersinkron dibersihkan.');
                    }}
                    className="rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                  >
                    Bersihkan Riwayat
                  </button>
                )}
                {pendingSyncItems.length > 0 && !isOffline && (
                  <button
                    onClick={onSyncNow}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Sinkronkan Sekarang ({pendingSyncItems.length})
                  </button>
                )}
              </div>
            </div>

            {syncQueue.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-xs text-stone-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Seluruh transaksi sudah tersinkron dengan server. Perubahan yang dibuat saat
                offline akan muncul di daftar ini.
              </div>
            ) : (
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                {syncQueue.map((item) => (
                  <div
                    key={item.id}
                    className={`space-y-2 rounded-xl border px-3 py-2.5 text-xs ${
                      item.status === 'CONFLICT'
                        ? 'border-rose-300 bg-rose-50/70'
                        : 'border-stone-100 bg-stone-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-stone-500">
                          {item.operation} · {item.entity}
                        </span>
                        <p className="font-medium text-stone-800">{item.summary}</p>
                        {item.conflict_message && (
                          <p className="mt-1 text-[11px] font-semibold text-rose-800">
                            Konflik: {item.conflict_message}
                          </p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.status === 'CONFLICT'
                            ? 'bg-rose-200 text-rose-900'
                            : item.status === 'PENDING'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    {item.status === 'CONFLICT' && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={async () => {
                            await resolveConflictUseServer(item.id);
                            onNotify('Konflik diselesaikan dengan mengambil versi server terbaru.');
                          }}
                          className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                        >
                          Gunakan Versi Server
                        </button>
                        <button
                          disabled={isOffline}
                          onClick={async () => {
                            const res = await resolveConflictForceRetry(item.id, user);
                            onNotify(
                              res.synced > 0
                                ? 'Perubahan lokal berhasil dikirim ulang ke server.'
                                : 'Gagal mengirim ulang perubahan.'
                            );
                          }}
                          className="rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900 disabled:opacity-50"
                        >
                          Kirim Ulang (Timpa Server)
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SUBTAB 5: AUDIT LOG (ADMIN / DINAS / VERIFIER / DESAINER IP ONLY) ================= */}
      {subtab === 'audit' && allowedSubtabs.includes('audit') && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-800" />
                <h3 className="text-sm font-bold text-stone-900">
                  {user.role === 'DESAINER'
                    ? `Log Akses IP Desain Anda (${filteredAudits.length})`
                    : `Jejak Audit Sistem (${filteredAudits.length})`}
                </h3>
              </div>
              {user.role !== 'DESAINER' && (
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ['ALL', 'Semua'],
                      ['IP', 'IP Desain'],
                      ['VERIF', 'Legalitas'],
                      ['OPS', 'Operasional'],
                      ['SYNC', 'Privasi/Sync'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      onClick={() => setAuditFilter(k)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                        auditFilter === k
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <input
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Cari berdasarkan nama aktor, kode pesanan/batch, atau aktivitas..."
              className="mt-2.5 w-full rounded-xl border border-stone-300 px-3 py-1.5 text-xs focus:border-emerald-700 focus:outline-none"
            />

            <div className="mt-3 space-y-2">
              {filteredAudits.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-stone-100 bg-stone-50/70 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                          ROLE_COLORS[log.actor_role]
                        }`}
                      >
                        {ROLE_LABELS[log.actor_role]}
                      </span>
                      <span className="font-semibold text-stone-900">{log.actor_name}</span>
                      <span className="rounded bg-stone-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-stone-700">
                        {log.action}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-stone-500">
                      {new Date(log.created_at).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-stone-700">{log.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
