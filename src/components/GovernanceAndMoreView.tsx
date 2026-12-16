import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  BarChart3,
  Building2,
  CheckCircle2,
  CloudOff,
  Download,
  Edit3,
  FileJson,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  Save,
  ShieldCheck,
  ShieldOff,
  TrendingUp,
} from 'lucide-react';
import { db } from '../db/database';
import { generateUuid } from '../services/cryptoService';
import {
  canEditWorkshop,
  filterPrivateCostsForUser,
  formatRupiah,
  getAllowedMoreSubtabs,
  type MoreSubtabId,
  ROLE_COLORS,
  ROLE_LABELS,
} from '../services/rbacService';
import {
  enqueueOfflineMutation,
  recordAuditLog,
  triggerFileDownload,
} from '../services/syncService';
import type { PilotLocation, UserAccount, Workshop } from '../types';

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

  // Workshop edit state
  const [editingWorkshopId, setEditingWorkshopId] = useState<string | null>(null);
  const [editWeeklyCap, setEditWeeklyCap] = useState(40);
  const [editUsedCap, setEditUsedCap] = useState(20);
  const [editActive, setEditActive] = useState(true);

  // Private HPP calculator state
  const myPrivateCosts = useMemo(
    () => filterPrivateCostsForUser(user, allPrivateCosts),
    [user, allPrivateCosts]
  );
  const myOrders = useMemo(
    () =>
      user.role === 'PERAJIN' && user.workshop_id
        ? orders.filter((o) => o.primary_workshop_id === user.workshop_id)
        : [],
    [user, orders]
  );

  const [hppOrderId, setHppOrderId] = useState<string>('');
  const [hppMaterial, setHppMaterial] = useState<number>(28000000);
  const [hppLabor, setHppLabor] = useState<number>(17500000);
  const [hppOverhead, setHppOverhead] = useState<number>(4800000);
  const [hppRevenue, setHppRevenue] = useState<number>(61200000);
  const [showHppForm, setShowHppForm] = useState(false);

  // MOV location filter
  const [movLocation, setMovLocation] = useState<'ALL' | PilotLocation>('ALL');

  // Audit filter
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'IP' | 'VERIF' | 'OPS' | 'SYNC'>('ALL');

  // --- Handlers: Workshops ---
  const startEditWorkshop = (w: Workshop) => {
    setEditingWorkshopId(w.id);
    setEditWeeklyCap(w.weekly_capacity_units);
    setEditUsedCap(w.used_capacity_units);
    setEditActive(w.is_active_30d);
  };

  const handleSaveWorkshop = async (w: Workshop) => {
    const safeUsed = Math.min(Math.max(0, editUsedCap), Math.max(1, editWeeklyCap));
    const now = new Date().toISOString();
    const syncStatus = await enqueueOfflineMutation({
      entity: 'workshops',
      entity_id: w.id,
      operation: 'UPDATE',
      summary: `Update kapasitas ${w.name}: ${safeUsed}/${editWeeklyCap} unit/minggu`,
      payload: {
        weekly_capacity_units: editWeeklyCap,
        used_capacity_units: safeUsed,
        is_active_30d: editActive,
      },
      isOffline,
    });

    await db.workshops.update(w.id, {
      weekly_capacity_units: editWeeklyCap,
      used_capacity_units: safeUsed,
      is_active_30d: editActive,
      sync_status: syncStatus,
      updated_at: now,
    });

    await recordAuditLog({
      user,
      action: 'UPDATE_WORKSHOP_CAPACITY',
      target_entity: 'workshops',
      target_id: w.id,
      summary: `${w.name} diperbarui: kapasitas terpakai ${safeUsed}/${editWeeklyCap} unit/minggu (${
        isOffline ? 'Antre Offline' : 'Tersinkron'
      }).`,
    });

    setEditingWorkshopId(null);
    onNotify(
      isOffline
        ? `Kapasitas ${w.name} disimpan di perangkat (Pending Sync).`
        : `Kapasitas ${w.name} berhasil diperbarui.`
    );
  };

  // --- Handlers: Tier-3 Private HPP ---
  const openHppEditorForOrder = (orderId: string) => {
    const existing = myPrivateCosts.find((c) => c.order_id === orderId);
    const ord = myOrders.find((o) => o.id === orderId);
    setHppOrderId(orderId);
    if (existing) {
      setHppMaterial(existing.material_cost);
      setHppLabor(existing.labor_cost);
      setHppOverhead(existing.overhead_cost);
      setHppRevenue(existing.revenue_received);
    } else if (ord) {
      const rev = ord.agreed_price_total;
      setHppRevenue(rev);
      setHppMaterial(Math.round(rev * 0.46));
      setHppLabor(Math.round(rev * 0.28));
      setHppOverhead(Math.round(rev * 0.08));
    }
    setShowHppForm(true);
  };

  const liveTotalCost = hppMaterial + hppLabor + hppOverhead;
  const liveNetProfit = hppRevenue - liveTotalCost;
  const liveMarginPct = hppRevenue > 0 ? Number(((liveNetProfit / hppRevenue) * 100).toFixed(1)) : 0;

  const handleSavePrivateHpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.role !== 'PERAJIN' || !user.workshop_id) return;
    const ord = myOrders.find((o) => o.id === hppOrderId) ?? myOrders[0];
    if (!ord) return;

    const existing = myPrivateCosts.find((c) => c.order_id === ord.id);
    const recordId = existing ? existing.id : generateUuid();
    const now = new Date().toISOString();

    const payload = {
      id: recordId,
      workshop_id: user.workshop_id,
      order_id: ord.id,
      order_code: ord.order_code,
      material_cost: hppMaterial,
      labor_cost: hppLabor,
      overhead_cost: hppOverhead,
      revenue_received: hppRevenue,
      net_margin_pct: liveMarginPct,
      updated_at: now,
    };

    const syncStatus = await enqueueOfflineMutation({
      entity: 'workshop_private_costs',
      entity_id: recordId,
      operation: existing ? 'UPDATE' : 'CREATE',
      summary: `Simpan HPP Privat ${ord.order_code} (Tier 3 terenkripsi lokal)`,
      payload: { order_code: ord.order_code, net_margin_pct: liveMarginPct },
      isOffline,
    });

    await db.workshop_private_costs.put({
      ...payload,
      sync_status: syncStatus,
    });

    await recordAuditLog({
      user,
      action: 'UPDATE_PRIVATE_HPP',
      target_entity: 'workshop_private_costs',
      target_id: ord.order_code,
      summary: `Pemilik bengkel memperbarui catatan HPP privat untuk ${ord.order_code} (nominal biaya disembunyikan dari audit log publik).`,
    });

    setShowHppForm(false);
    onNotify(
      isOffline
        ? `HPP Privat ${ord.order_code} disimpan lokal (Tier 3, Pending Sync).`
        : `HPP Privat ${ord.order_code} tersimpan aman (Margin: ${liveMarginPct}%).`
    );
  };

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

  // --- Handlers: Open Data Export (Anti Vendor Lock-in) ---
  const handleExportJson = async () => {
    const exportPayload = {
      schema_version: 'kriyaekspor-open-export-v1.0',
      exported_at: new Date().toISOString(),
      exported_by: { name: user.name, role: user.role },
      location_filter: movLocation,
      privacy_guarantee:
        'TIER_3_WORKSHOP_PRIVATE_COSTS_EXCLUDED — hanya agregat median anonim yang disertakan.',
      mov_indicators: movMetrics.items,
      workshops,
      orders,
      material_batches: batches,
      qc_inspections: qcInspections,
    };

    const filename = `KriyaEkspor_MOV_OpenData_${movLocation}_${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    triggerFileDownload(filename, JSON.stringify(exportPayload, null, 2), 'application/json');

    await recordAuditLog({
      user,
      action: 'EXPORT_MOV_DATA',
      target_entity: 'mov_dashboard',
      target_id: filename,
      summary: `Ekspor standar terbuka JSON (${movLocation}) tanpa data HPP Tier-3.`,
    });
    onNotify(`Berhasil mengunduh ${filename} (Standar Terbuka JSON).`);
  };

  const handleExportCsv = async () => {
    const header = 'Kode,Indikator,Dimensi,Baseline,Ambang_70pct,Target_100pct,Realisasi,Satuan,Catatan';
    const rows = movMetrics.items.map(
      (m) =>
        `${m.id},"${m.name}","${m.dimension}",${m.baseline},${m.threshold70},${m.target100},${m.actual},"${m.unit.trim()}","${m.note}"`
    );
    const csv = [header, ...rows].join('\n');
    const filename = `KriyaEkspor_MOV_KPI_${movLocation}_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    triggerFileDownload(filename, csv, 'text/csv;charset=utf-8;');

    await recordAuditLog({
      user,
      action: 'EXPORT_MOV_DATA',
      target_entity: 'mov_dashboard',
      target_id: filename,
      summary: `Ekspor ringkasan 6 indikator MOV ke CSV (${movLocation}).`,
    });
    onNotify(`Berhasil mengunduh ${filename} (CSV siap laporan Dinas).`);
  };

  // Filtered audit logs
  const filteredAudits = useMemo(() => {
    if (auditFilter === 'ALL') return auditLogs;
    if (auditFilter === 'IP') {
      return auditLogs.filter((a) =>
        [
          'VIEW_DESIGN_FULL',
          'DOWNLOAD_WATERMARK',
          'REQUEST_DESIGN_ACCESS',
          'APPROVE_DESIGN_GRANT',
          'REJECT_DESIGN_GRANT',
        ].includes(a.action)
      );
    }
    if (auditFilter === 'VERIF') {
      return auditLogs.filter((a) =>
        ['CREATE_BATCH_HASH', 'DUPLICATE_HASH_BLOCKED', 'VERIFY_BATCH'].includes(a.action)
      );
    }
    if (auditFilter === 'OPS') {
      return auditLogs.filter((a) =>
        [
          'CREATE_ORDER',
          'UPDATE_SPEC',
          'APPROVE_SPEC',
          'QC_SUBMIT',
          'WORK_ALLOCATION',
          'CONSOLIDATION_CREATED',
          'UPDATE_WORKSHOP_CAPACITY',
        ].includes(a.action)
      );
    }
    return auditLogs.filter((a) =>
      ['UPDATE_PRIVATE_HPP', 'SYNC_PUSH', 'EXPORT_MOV_DATA'].includes(a.action)
    );
  }, [auditLogs, auditFilter]);

  const pendingSyncItems = syncQueue.filter((i) => i.status === 'PENDING');

  return (
    <div className="space-y-4">
      {/* Sub-navigation pills filtered by RBAC */}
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
              { key: 'audit' as const, label: 'Audit & Sync', icon: Activity },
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
                  Measurable Organizational Value (MOV · Marchewka Ch. 2)
                </span>
                <h2 className="mt-1.5 text-lg font-bold">
                  Dashboard Evaluasi 6 Indikator Pilot KriyaEkspor
                </h2>
                <p className="mt-0.5 text-xs text-emerald-100/90">
                  Realisasi dihitung <em>real-time</em> dari IndexedDB lokal. Ambang kelayakan
                  proyek adalah minimal 70% dari target penuh per indikator.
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

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
            <Download className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <div>
              <strong>Anti Vendor Lock-In (US-17):</strong> Konsorsium &amp; Dinas dapat mengekspor
              seluruh metrik dan data operasional kapan saja dalam format <strong>JSON</strong>{' '}
              maupun <strong>CSV</strong> terbuka. Data HPP Tier-3 otomatis dikecualikan dari ekspor
              untuk menjaga privasi perajin.
            </div>
          </div>
        </div>
      )}

      {/* ================= SUBTAB 2: HPP PRIVAT (TIER 3 ISOLATION) ================= */}
      {subtab === 'margin' && (
        <div className="space-y-4">
          {user.role === 'PERAJIN' && user.workshop_id ? (
            <>
              <div className="rounded-2xl border border-emerald-300 bg-emerald-950 p-4 text-white shadow-sm">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-emerald-800/80 p-2.5">
                    <Lock className="h-5 w-5 text-amber-300" />
                  </div>
                  <div className="flex-1">
                    <span className="rounded-full bg-emerald-800 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-100 uppercase">
                      Isolasi Data Tier 3 · Pemilik Bengkel Saja
                    </span>
                    <h2 className="mt-1 text-base font-bold">
                      Kalkulator HPP &amp; Margin Privat — {user.organization}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-emerald-100/90">
                      Hanya <strong>{user.name}</strong> yang dapat melihat dan mengubah rincian
                      biaya bahan, tenaga kerja, serta margin bersih di bawah ini. Eksportir, Admin
                      Koperasi, Dinas, maupun bengkel lain menerima <strong>0 data</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-stone-900">
                  Catatan Margin Pesanan ({myPrivateCosts.length})
                </h3>
                {myOrders.length > 0 && (
                  <button
                    onClick={() => openHppEditorForOrder(myOrders[0].id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Hitung / Ubah HPP
                  </button>
                )}
              </div>

              {/* Form Kalkulator HPP */}
              {showHppForm && (
                <form
                  onSubmit={handleSavePrivateHpp}
                  className="space-y-3 rounded-2xl border-2 border-emerald-700 bg-white p-4 shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-emerald-950">
                      Kalkulator HPP Privat (Offline-Ready)
                    </h4>
                    <button
                      type="button"
                      onClick={() => setShowHppForm(false)}
                      className="text-xs font-semibold text-stone-500 hover:text-stone-800"
                    >
                      Batal
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700">
                      Pilih Pesanan Bengkel Anda
                    </label>
                    <select
                      value={hppOrderId}
                      onChange={(e) => openHppEditorForOrder(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                    >
                      {myOrders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.order_code} — {o.design_title} ({o.quantity} unit · Nilai{' '}
                          {formatRupiah(o.agreed_price_total)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Biaya Bahan Baku (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={hppMaterial}
                        onChange={(e) => setHppMaterial(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Biaya Tenaga Kerja / Tukang (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={hppLabor}
                        onChange={(e) => setHppLabor(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Biaya Overhead &amp; Pengeringan (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={hppOverhead}
                        onChange={(e) => setHppOverhead(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700">
                        Nilai Kontrak / Pendapatan (Rp)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={hppRevenue}
                        onChange={(e) => setHppRevenue(Number(e.target.value))}
                        className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-3 text-center">
                    <div>
                      <p className="text-[10px] text-stone-500">Total HPP</p>
                      <p className="text-xs font-bold text-stone-900">
                        {formatRupiah(liveTotalCost)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-stone-500">Laba Bersih</p>
                      <p
                        className={`text-xs font-bold ${
                          liveNetProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatRupiah(liveNetProfit)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-stone-500">Margin Bersih</p>
                      <p
                        className={`text-sm font-extrabold ${
                          liveMarginPct >= 18
                            ? 'text-emerald-700'
                            : liveMarginPct >= 16
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {liveMarginPct}%
                      </p>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 py-2.5 text-xs font-bold text-white hover:bg-emerald-900"
                  >
                    <Save className="h-4 w-4" />
                    Simpan ke Brankas Privat Tier 3
                  </button>
                </form>
              )}

              {/* Existing Private Cost Cards */}
              <div className="space-y-3">
                {myPrivateCosts.map((c) => {
                  const totalHpp = c.material_cost + c.labor_cost + c.overhead_cost;
                  const netProfit = c.revenue_received - totalHpp;
                  return (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-emerald-900">
                              {c.order_code}
                            </span>
                            {c.sync_status === 'PENDING' && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                                <CloudOff className="h-3 w-3" /> Pending Sync
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500">
                            Pendapatan Kontrak: <strong>{formatRupiah(c.revenue_received)}</strong>
                          </p>
                        </div>
                        <div className="text-right">
                          <span
                            className={`inline-block rounded-xl px-2.5 py-1 text-sm font-extrabold ${
                              c.net_margin_pct >= 18
                                ? 'bg-emerald-100 text-emerald-900'
                                : c.net_margin_pct >= 16
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            Margin {c.net_margin_pct}%
                          </span>
                          <p className="mt-0.5 text-[10px] text-stone-500">Target MOV: 18%</p>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-stone-50 p-2.5 text-xs sm:grid-cols-4">
                        <div>
                          <span className="text-[10px] text-stone-500">Bahan Baku</span>
                          <p className="font-semibold text-stone-800">
                            {formatRupiah(c.material_cost)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-500">Tenaga Kerja</span>
                          <p className="font-semibold text-stone-800">
                            {formatRupiah(c.labor_cost)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-500">Overhead</span>
                          <p className="font-semibold text-stone-800">
                            {formatRupiah(c.overhead_cost)}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-500">Laba Bersih</span>
                          <p className="font-bold text-emerald-800">{formatRupiah(netProfit)}</p>
                        </div>
                      </div>

                      <div className="mt-2.5 flex justify-end">
                        <button
                          onClick={() => openHppEditorForOrder(c.order_id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                        >
                          <Edit3 className="h-3 w-3" /> Edit Rincian HPP
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs text-stone-600">
                Data HPP dan margin di halaman ini hanya dapat diakses oleh akun pemilik <strong>{user.organization}</strong>.
              </div>
            </>
          ) : (
            /* TIER 3 PRIVACY SHIELD FOR NON-PERAJIN ROLES */
            <div className="rounded-2xl border-2 border-rose-200 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
                <ShieldOff className="h-7 w-7" />
              </div>
              <span className="mt-3 inline-block rounded-full bg-rose-100 px-3 py-0.5 text-[11px] font-bold text-rose-800">
                PERISAI ISOLASI DATA TIER 3 — AKSES DITOLAK
              </span>
              <h2 className="mt-2 text-lg font-bold text-stone-900">
                Rincian HPP &amp; Margin Bengkel Terkunci untuk {ROLE_LABELS[user.role]}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-stone-600">
                Anda saat ini login sebagai <strong>{user.name}</strong> ({user.organization}).
                Sesuai arsitektur <strong>Data Tiering 3-Lapis</strong> pada System Design
                KriyaEkspor, data biaya bahan baku, upah tukang, dan margin bersih perajin hanya
                dapat diakses oleh <strong>pemilik bengkel terkait</strong>.
              </p>

              <div className="mx-auto mt-4 max-w-md rounded-xl border border-stone-200 bg-stone-50 p-3 text-left font-mono text-[11px] text-stone-700">
                <div>rbacService.filterPrivateCostsForUser(user, allCosts)</div>
                <div className="mt-1 text-emerald-800">
                  &rarr; Result: <strong>0 records returned (0% leakage)</strong>
                </div>
                <div className="text-stone-500">
                  Total catatan terenkripsi di DB: {allPrivateCosts.length} (terisolasi dari peran{' '}
                  {user.role})
                </div>
              </div>

              <div className="mx-auto mt-4 max-w-lg rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                <strong>Catatan Tata Kelola:</strong> Untuk evaluasi KPI proyek, Dinas &amp;
                Konsorsium hanya menerima angka <strong>Median Margin Anonim</strong> pada tab{' '}
                <button
                  onClick={() => setSubtab('mov')}
                  className="font-bold underline hover:text-emerald-700"
                >
                  Dashboard MOV
                </button>{' '}
                tanpa pernah menampilkan nama bengkel atau rincian biayanya.
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= SUBTAB 3: BENGKEL & KAPASITAS ================= */}
      {subtab === 'workshops' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-stone-200 bg-white p-3.5 text-xs text-stone-700">
            <div className="flex items-center gap-2 font-bold text-stone-900">
              <Building2 className="h-4 w-4 text-emerald-700" />
              Direktori &amp; Kapasitas Bengkel Pilot (Tier 1 Transparan)
            </div>
            <p className="mt-1 text-stone-600">
              Eksportir dan Admin Koperasi dapat memantau kapasitas produksi real-time untuk
              perencanaan pesanan, tanpa melihat HPP internal bengkel. Pemilik bengkel &amp; Admin
              dapat memperbarui kapasitas (mendukung mode offline).
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {workshops.map((w) => {
              const utilPct =
                w.weekly_capacity_units > 0
                  ? Math.round((w.used_capacity_units / w.weekly_capacity_units) * 100)
                  : 0;
              const editable = canEditWorkshop(user, w);
              const isEditing = editingWorkshopId === w.id;

              return (
                <div
                  key={w.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                          {w.location}
                        </span>
                        {w.is_active_30d ? (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Aktif 30h
                          </span>
                        ) : (
                          <span className="rounded-md bg-stone-200 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                            Non-Aktif
                          </span>
                        )}
                        {w.sync_status === 'PENDING' && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            <CloudOff className="h-2.5 w-2.5" /> Pending
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-stone-900">{w.name}</h3>
                      <p className="text-xs text-stone-500">
                        Pemilik: {w.owner_name} · {w.specialty}
                      </p>
                    </div>
                    {editable && !isEditing && (
                      <button
                        onClick={() => startEditWorkshop(w)}
                        className="rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50"
                      >
                        Ubah
                      </button>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs">
                        <span className="text-stone-600">Utilisasi Mingguan</span>
                        <span className="font-bold text-stone-900">
                          {w.used_capacity_units} / {w.weekly_capacity_units} unit ({utilPct}%)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                        <div
                          className={`h-full rounded-full ${
                            utilPct >= 90
                              ? 'bg-rose-500'
                              : utilPct >= 75
                              ? 'bg-amber-500'
                              : 'bg-emerald-600'
                          }`}
                          style={{ width: `${Math.min(100, utilPct)}%` }}
                        />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500">
                        <span>
                          Sisa slot: <strong>{Math.max(0, w.weekly_capacity_units - w.used_capacity_units)} unit/mgg</strong>
                        </span>
                        {w.has_new_buyer_12m && (
                          <span className="font-medium text-emerald-700">
                            &#10003; Pembeli Ekspor Baru
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-semibold text-stone-700">
                            Kapasitas/Minggu
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={editWeeklyCap}
                            onChange={(e) => setEditWeeklyCap(Number(e.target.value))}
                            className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-stone-700">
                            Terpakai (Unit)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={editUsedCap}
                            onChange={(e) => setEditUsedCap(Number(e.target.value))}
                            className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-stone-700">
                        <input
                          type="checkbox"
                          checked={editActive}
                          onChange={(e) => setEditActive(e.target.checked)}
                          className="h-4 w-4 rounded accent-emerald-700"
                        />
                        Status Aktif 30 Hari Terakhir
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingWorkshopId(null)}
                          className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700"
                        >
                          Batal
                        </button>
                        <button
                          onClick={() => handleSaveWorkshop(w)}
                          className="rounded-lg bg-emerald-800 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-900"
                        >
                          Simpan
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= SUBTAB 4: AUDIT LOG & SYNC QUEUE ================= */}
      {subtab === 'audit' && (
        <div className="space-y-4">
          {/* Sync Queue Inspector */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Antrean Sinkronisasi Offline (Outbox IndexedDB)
                </h3>
                <p className="text-xs text-stone-500">
                  {pendingSyncItems.length} tertunda · {syncQueue.length - pendingSyncItems.length}{' '}
                  sudah tersinkron
                </p>
              </div>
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

            {syncQueue.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-stone-50 p-3 text-xs text-stone-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Seluruh transaksi sudah tersinkron dengan server. Perubahan yang dibuat saat offline akan muncul di daftar ini.
              </div>
            ) : (
              <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                {syncQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono text-[10px] font-bold text-stone-500">
                        {item.operation} · {item.entity}
                      </span>
                      <p className="font-medium text-stone-800">{item.summary}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.status === 'PENDING'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Immutable Audit Log */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-800" />
                <h3 className="text-sm font-bold text-stone-900">
                  Jejak Audit Immutable ({filteredAudits.length})
                </h3>
              </div>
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
            </div>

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
