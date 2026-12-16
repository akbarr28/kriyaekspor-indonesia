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

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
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
    const fOrders =
      movLocation === 'ALL' ? orders : orders.filter((o) => o.location === movLocation);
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

    const firstAttemptQc = fQc.filter((q) => q.attempt_no === 1);
    const qcPassPct =
      firstAttemptQc.length > 0
        ? Number(
            (
              (firstAttemptQc.filter((q) => q.passed).length / firstAttemptQc.length) *
              100
            ).toFixed(1)
          )
        : 0;

    const avgLeadTime =
      fOrders.length > 0
        ? Number(
            (fOrders.reduce((acc, o) => acc + o.lead_time_days, 0) / fOrders.length).toFixed(1)
          )
        : 0;

    const newBuyerPct =
      fWorkshops.length > 0
        ? Number(
            (
              (fWorkshops.filter((w) => w.has_new_buyer_12m).length / fWorkshops.length) *
              100
            ).toFixed(1)
          )
        : 0;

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

    const activeWorkshopPct =
      fWorkshops.length > 0
        ? Number(
            ((fWorkshops.filter((w) => w.is_active_30d).length / fWorkshops.length) * 100).toFixed(
              1
            )
          )
        : 0;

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

    const header =
      'Kode,Indikator,Dimensi,Baseline,Ambang_70pct,Target_100pct,Realisasi,Satuan,Catatan';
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
          ![
            'UPDATE_PRIVATE_HPP',
            'DELETE_PRIVATE_HPP',
            'SYNC_PUSH',
            'EXPORT_MOV_DATA',
            'LOGIN',
          ].includes(a.action)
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
    <div className="space-y-5">
      {/* Sub-navigation pills filtered strictly by API_CONTRACT.md Table 2.1 */}
      {allowedSubtabs.length > 1 && (
        <div
          className="sketch-card-flat grid gap-1.5 p-1.5"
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
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                  subtab === key
                    ? 'bg-[#605F4B] text-[#F9F4EA] shadow-[2px_2px_0_#C47457]'
                    : 'text-[#605F4B] hover:bg-[#F6E6DF] hover:text-[#454436]'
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
        <div className="space-y-5">
          {/* Dark Editorial Band inspired by Reference Awards Section */}
          <div className="sketch-card-dark relative overflow-hidden p-5 sm:p-6">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-2 -bottom-6 font-display text-[110px] leading-none font-bold text-[#F9F4EA]/[0.06] select-none sm:text-[150px]"
            >
              MOV
            </span>

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#CDAD85] uppercase">
                  <TrendingUp className="h-3.5 w-3.5" />
                  EVALUASI INDIKATOR KINERJA (MOV)
                </span>
                <h2 className="mt-1.5 font-display text-xl font-bold tracking-tight text-[#F9F4EA] sm:text-2xl">
                  Dashboard <span className="text-[#CDAD85]">6 Indikator</span> Operasional
                </h2>
                <p className="mt-1 max-w-lg text-xs leading-relaxed text-[#F9F4EA]/80">
                  Realisasi dihitung langsung dari data operasional lintas sentra terhadap ambang
                  kelayakan 70% dan target penuh.
                </p>
              </div>
              <div className="rounded-xl border border-[#CDAD85]/40 bg-[#F9F4EA]/10 px-4 py-2.5 text-center">
                <p className="font-mono text-[9px] font-bold tracking-widest text-[#F9F4EA]/75 uppercase">
                  LOLOS AMBANG 70%
                </p>
                <p className="mt-0.5 font-display text-3xl font-bold text-[#CDAD85]">
                  {movMetrics.passedThreshold}
                  <span className="text-lg text-[#F9F4EA]/60"> / 6</span>
                </p>
              </div>
            </div>

            {/* Filter Wilayah & Export Open Standard */}
            <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#CDAD85]/15 pt-4">
              <div className="flex flex-wrap gap-1.5">
                {(['ALL', 'Jepara', 'Yogyakarta', 'Bali'] as const).map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setMovLocation(loc)}
                    className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                      movLocation === loc
                        ? 'border-[#C47457] bg-[#C47457] text-[#F9F4EA]'
                        : 'border-[#CDAD85]/25 bg-transparent text-[#F9F4EA]/80 hover:border-[#F9F4EA] hover:text-[#F9F4EA]'
                    }`}
                  >
                    {loc === 'ALL' ? 'Semua Wilayah' : loc}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleExportJson}
                  className="btn-coral-on-dark px-3.5 py-1.5 text-xs"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  Ekspor JSON
                </button>
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#CDAD85]/35 px-3.5 py-1.5 text-xs font-bold text-[#F9F4EA] transition hover:bg-[#FFFDF9] hover:text-[#454436]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Ekspor CSV
                </button>
              </div>
            </div>
          </div>

          {/* 6 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2">
            {movMetrics.items.map((m) => {
              const reachedTarget = m.lowerIsBetter
                ? m.actual > 0 && m.actual <= m.target100
                : m.actual >= m.target100;
              const reachedThreshold = m.lowerIsBetter
                ? m.actual > 0 && m.actual <= m.threshold70
                : m.actual >= m.threshold70;

              let progressPct = 0;
              if (m.lowerIsBetter) {
                const totalGain = m.baseline - m.target100;
                const currentGain = m.baseline - m.actual;
                progressPct =
                  totalGain > 0 ? Math.max(0, Math.min(100, (currentGain / totalGain) * 100)) : 0;
              } else {
                const totalGain = m.target100 - m.baseline;
                const currentGain = m.actual - m.baseline;
                progressPct =
                  totalGain > 0 ? Math.max(0, Math.min(100, (currentGain / totalGain) * 100)) : 0;
              }

              return (
                <div key={m.id} className="sketch-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] font-bold tracking-wider text-[#C47457] uppercase">
                        {m.id} · {m.dimension}
                      </span>
                      <h3 className="mt-0.5 font-display text-sm font-bold text-[#454436]">
                        {m.name}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border-[1.5px] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        reachedTarget
                          ? 'border-[#5B634B] bg-[#ECEDE5] text-[#454436]'
                          : reachedThreshold
                          ? 'border-[#B68036] bg-[#F7EFE1] text-[#454436]'
                          : 'border-[#C47457] bg-[#F6E6DF] text-[#454436]'
                      }`}
                    >
                      {reachedTarget
                        ? 'Target Tercapai'
                        : reachedThreshold
                        ? 'Lolos 70%'
                        : 'Perlu Akselerasi'}
                    </span>
                  </div>

                  <div className="mt-3.5 flex items-baseline justify-between">
                    <div className="font-display text-3xl font-bold text-[#454436]">
                      {m.actual}
                      <span className="text-sm font-semibold text-[#7B7865]">{m.unit}</span>
                    </div>
                    <div className="text-right font-mono text-[10px] text-[#7B7865]">
                      <div>
                        Base: <strong className="text-[#454436]">{m.baseline}{m.unit}</strong>
                      </div>
                      <div>
                        70%: <strong className="text-[#C47457]">{m.threshold70}{m.unit}</strong> ·
                        Target: <strong className="text-[#5B634B]">{m.target100}{m.unit}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar with 70% marker */}
                  <div className="relative mt-3 h-3 w-full overflow-hidden rounded-full border-[1.5px] border-[#605F4B] bg-[#F3ECDF]">
                    <div
                      className={`h-full transition-all ${
                        reachedTarget
                          ? 'bg-[#5B634B]'
                          : reachedThreshold
                          ? 'bg-[#605F4B]'
                          : 'bg-[#C47457]'
                      }`}
                      style={{ width: `${Math.round(progressPct)}%` }}
                    />
                    <div
                      title="Ambang Kelayakan 70%"
                      className="absolute top-0 bottom-0 left-[70%] w-0.5 bg-[#C47457]"
                    />
                  </div>
                  <p className="mt-2.5 border-t border-dashed border-[#605F4B]/20 pt-2 text-[11px] text-[#605F4B]">
                    {m.note}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="sketch-card-flat flex flex-wrap items-center justify-between gap-3 p-4 text-xs text-[#605F4B]">
            <div className="flex items-start gap-2.5">
              <Download className="mt-0.5 h-4 w-4 shrink-0 text-[#C47457]" />
              <div>
                Ekspor data menggunakan format standar terbuka <strong>JSON</strong>,{' '}
                <strong>CSV</strong>, dan skema <strong>OpenAPI 3.0</strong> untuk integrasi
                Lembaga Verifikasi. Rincian HPP privat bengkel otomatis dikecualikan.
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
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
                className="btn-outline px-3.5 py-1.5 text-[11px]"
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
                className="btn-coral px-3.5 py-1.5 text-[11px]"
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

      {/* ================= SUBTAB 4: ANTREAN SINKRONISASI OFFLINE ================= */}
      {subtab === 'sync' && allowedSubtabs.includes('sync') && (
        <div className="space-y-4">
          <div className="sketch-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#605F4B]/25 pb-3.5">
              <div>
                <p className="editorial-kicker">OFFLINE-FIRST SYNC QUEUE</p>
                <h3 className="font-display text-base font-bold text-[#454436]">
                  Antrean Sinkronisasi Offline
                </h3>
                <p className="mt-0.5 font-mono text-[11px] text-[#7B7865]">
                  {pendingSyncItems.length} tertunda · {conflictSyncItems.length} konflik ·{' '}
                  {syncedCount} tersinkron
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {syncedCount > 0 && (
                  <button
                    onClick={async () => {
                      await clearSyncedQueueHistory();
                      onNotify('Riwayat antrean yang sudah tersinkron dibersihkan.');
                    }}
                    className="btn-outline px-3.5 py-1.5 text-xs"
                  >
                    Bersihkan Riwayat
                  </button>
                )}
                {pendingSyncItems.length > 0 && !isOffline && (
                  <button onClick={onSyncNow} className="btn-coral px-4 py-1.5 text-xs">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Sinkronkan Sekarang ({pendingSyncItems.length})
                  </button>
                )}
              </div>
            </div>

            {syncQueue.length === 0 ? (
              <div className="sketch-card-paper mt-4 flex items-center gap-2.5 p-3.5 text-xs text-[#605F4B]">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#5B634B]" />
                Seluruh transaksi sudah tersinkron dengan server. Perubahan yang dibuat saat
                offline akan muncul di daftar ini.
              </div>
            ) : (
              <div className="mt-4 max-h-80 space-y-2.5 overflow-y-auto">
                {syncQueue.map((item) => (
                  <div
                    key={item.id}
                    className={`space-y-2 rounded-xl border-[1.5px] px-3.5 py-3 text-xs ${
                      item.status === 'CONFLICT'
                        ? 'border-[#C47457] bg-[#F6E6DF]'
                        : 'border-[#605F4B]/25 bg-[#F3ECDF]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] font-bold text-[#7B7865] uppercase">
                          {item.operation} · {item.entity}
                        </span>
                        <p className="mt-0.5 font-bold text-[#454436]">{item.summary}</p>
                        {item.conflict_message && (
                          <p className="mt-1 text-[11px] font-bold text-[#C47457]">
                            Konflik: {item.conflict_message}
                          </p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          item.status === 'CONFLICT'
                            ? 'border-[#605F4B] bg-[#C47457] text-[#F9F4EA]'
                            : item.status === 'PENDING'
                            ? 'border-[#B68036] bg-[#F7EFE1] text-[#454436]'
                            : 'border-[#5B634B] bg-[#ECEDE5] text-[#454436]'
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
                          className="btn-outline px-3 py-1 text-[11px]"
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
                          className="btn-coral px-3 py-1 text-[11px]"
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

      {/* ================= SUBTAB 5: AUDIT LOG ================= */}
      {subtab === 'audit' && allowedSubtabs.includes('audit') && (
        <div className="space-y-4">
          <div className="sketch-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#C47457]" />
                <h3 className="font-display text-base font-bold text-[#454436]">
                  {user.role === 'DESAINER'
                    ? `Log Akses IP Desain Anda (${filteredAudits.length})`
                    : `Jejak Audit Sistem (${filteredAudits.length})`}
                </h3>
              </div>
              {user.role !== 'DESAINER' && (
                <div className="flex flex-wrap gap-1.5">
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
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        auditFilter === k
                          ? 'border-[#605F4B] bg-[#605F4B] text-[#F9F4EA]'
                          : 'border-[#605F4B]/25 bg-[#FFFDF9] text-[#605F4B] hover:border-[#605F4B]'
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
              className="sketch-input mt-3 px-3.5 py-2 text-xs"
            />

            <div className="mt-4 space-y-2.5">
              {filteredAudits.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-[#605F4B]/20 bg-[#F3ECDF] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          ROLE_COLORS[log.actor_role]
                        }`}
                      >
                        {ROLE_LABELS[log.actor_role]}
                      </span>
                      <span className="font-bold text-[#454436]">{log.actor_name}</span>
                      <span className="rounded-md border border-[#605F4B]/20 bg-[#FFFDF9] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C47457]">
                        {log.action}
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#7B7865]">
                      {new Date(log.created_at).toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-[#605F4B]">{log.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
