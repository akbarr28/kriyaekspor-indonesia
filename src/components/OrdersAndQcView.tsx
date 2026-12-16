import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudOff,
  Download,
  FilePlus2,
  GitBranch,
  PackageCheck,
  Plus,
  Split,
  Truck,
  XCircle,
} from 'lucide-react';
import { db } from '../db/database';
import {
  canCreateOrder,
  canManageWorkAllocationAndConsolidation,
  canSubmitQc,
  formatRupiah,
  getAllowedOrderSubtabs,
  type OrderSubtabId,
} from '../services/rbacService';
import {
  addOrderSpecRevision,
  advanceConsolidationStatusRecord,
  advanceOrderStatusRecord,
  approveOrderSpecRecord,
  createConsolidationRecord,
  createOrderRecord,
  createWorkAllocationRecord,
  decideOrderRecord,
  downloadConsolidationManifestCsv,
  updateWorkAllocationStatusRecord,
} from '../services/orderService';
import { submitQcInspectionRecord } from '../services/qcService';
import type { Order, OrderStatus, PilotLocation, UserAccount } from '../types';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  initialSubtab?: string;
  onNotify: (msg: string) => void;
}

const ORDER_STATUS_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  DITERIMA: 'BAHAN_SIAP',
  BAHAN_SIAP: 'PRODUKSI',
  PRODUKSI: 'PENGERINGAN',
  PENGERINGAN: 'SIAP_QC',
  REWORK: 'SIAP_QC',
};

const STATUS_BADGE: Record<OrderStatus, string> = {
  PENAWARAN: 'bg-stone-100 text-stone-700',
  NEGOSIASI: 'bg-amber-100 text-amber-900',
  DITOLAK: 'bg-rose-100 text-rose-800',
  DITERIMA: 'bg-sky-100 text-sky-800',
  BAHAN_SIAP: 'bg-cyan-100 text-cyan-900',
  PRODUKSI: 'bg-indigo-100 text-indigo-800',
  PENGERINGAN: 'bg-amber-100 text-amber-900',
  SIAP_QC: 'bg-orange-100 text-orange-900 ring-1 ring-orange-300',
  REWORK: 'bg-rose-100 text-rose-900 ring-1 ring-rose-300',
  LULUS_QC: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300',
  TERKIRIM: 'bg-emerald-800 text-white',
};

export const OrdersAndQcView: React.FC<Props> = ({
  user,
  isOffline,
  initialSubtab,
  onNotify,
}) => {
  const allowedOrderSubtabs = getAllowedOrderSubtabs(user.role);
  const resolvedInitialSubtab: OrderSubtabId =
    initialSubtab && allowedOrderSubtabs.includes(initialSubtab as OrderSubtabId)
      ? (initialSubtab as OrderSubtabId)
      : allowedOrderSubtabs[0];

  const [subtab, setSubtab] = useState<OrderSubtabId>(resolvedInitialSubtab);
  const [locFilter, setLocFilter] = useState<'ALL' | PilotLocation>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'ACTIVE' | 'QC' | 'SHIPPED'>('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [showNewOrderForm, setShowNewOrderForm] = useState(false);

  // Spec revision & negotiation state
  const [revisionOrderId, setRevisionOrderId] = useState<string | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [negotiateOrderId, setNegotiateOrderId] = useState<string | null>(null);
  const [negotiatePrice, setNegotiatePrice] = useState<number>(0);
  const [negotiateNote, setNegotiateNote] = useState('');

  // New Order (RFQ) form state
  const [buyerName, setBuyerName] = useState('');
  const [buyerCountry, setBuyerCountry] = useState('');
  const [isNewBuyer, setIsNewBuyer] = useState(false);
  const [designId, setDesignId] = useState('dsn-001');
  const [workshopId, setWorkshopId] = useState('ws-jepara-1');
  const [batchId, setBatchId] = useState('bch-001');
  const [quantity, setQuantity] = useState(10);
  const [agreedPrice, setAgreedPrice] = useState(15000000);
  const [dryingDays, setDryingDays] = useState(12);
  const [targetShipDate, setTargetShipDate] = useState(() => {
    const d = new Date(Date.now() + 30 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [initialSpecNotes, setInitialSpecNotes] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // QC Checklist form state
  const [qcOrderId, setQcOrderId] = useState<string>('');
  const [chkDim, setChkDim] = useState(true);
  const [chkMoist, setChkMoist] = useState(true);
  const [moistureVal, setMoistureVal] = useState('11.5');
  const [chkFinish, setChkFinish] = useState(true);
  const [chkSpec, setChkSpec] = useState(true);
  const [qcNotes, setQcNotes] = useState('');
  const [qcPhotoFile, setQcPhotoFile] = useState<File | null>(null);
  const [qcPhotoPreview, setQcPhotoPreview] = useState<string | null>(null);
  const [submittingQc, setSubmittingQc] = useState(false);

  // Consolidation form state
  const [consolHub, setConsolHub] = useState<PilotLocation>('Jepara');
  const [consolContainer, setConsolContainer] = useState('Kontainer 20ft FCL (Konsolidasi Koperasi)');
  const [consolDate, setConsolDate] = useState(() =>
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [selectedConsolOrders, setSelectedConsolOrders] = useState<string[]>([]);

  // Work allocation state
  const [allocOrderId, setAllocOrderId] = useState('ord-005');
  const [allocWorkshopId, setAllocWorkshopId] = useState('ws-jepara-2');
  const [allocQty, setAllocQty] = useState(10);

  const orders = useLiveQuery(() => db.orders.orderBy('order_code').reverse().toArray(), []) ?? [];
  const workshops = useLiveQuery(() => db.workshops.toArray(), []) ?? [];
  const designs = useLiveQuery(() => db.designs.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.material_batches.toArray(), []) ?? [];
  const inspections =
    useLiveQuery(() => db.qc_inspections.orderBy('inspected_at').reverse().toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.work_allocations.toArray(), []) ?? [];
  const consolidations =
    useLiveQuery(() => db.shipment_consolidations.orderBy('created_at').reverse().toArray(), []) ??
    [];

  const scopedOrders =
    user.role === 'PERAJIN' && user.workshop_id
      ? orders.filter(
          (o) =>
            o.primary_workshop_id === user.workshop_id ||
            allocations.some((a) => a.order_id === o.id && a.workshop_id === user.workshop_id)
        )
      : orders;

  const filteredOrders = scopedOrders.filter((o) => {
    if (locFilter !== 'ALL' && o.location !== locFilter) return false;
    if (statusFilter === 'OPEN' && !['PENAWARAN', 'NEGOSIASI'].includes(o.status)) return false;
    if (
      statusFilter === 'ACTIVE' &&
      !['DITERIMA', 'BAHAN_SIAP', 'PRODUKSI', 'PENGERINGAN', 'REWORK'].includes(o.status)
    )
      return false;
    if (statusFilter === 'QC' && !['SIAP_QC', 'LULUS_QC'].includes(o.status)) return false;
    if (statusFilter === 'SHIPPED' && o.status !== 'TERKIRIM') return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.order_code.toLowerCase().includes(q) ||
      o.buyer_name.toLowerCase().includes(q) ||
      o.design_title.toLowerCase().includes(q) ||
      o.primary_workshop_name.toLowerCase().includes(q)
    );
  });

  const qcCandidateOrders = scopedOrders.filter(
    (o) => o.status === 'SIAP_QC' || o.status === 'REWORK' || o.status === 'PENGERINGAN'
  );

  const eligibleForConsolidation = orders.filter((o) => {
    if (o.status !== 'LULUS_QC' || o.consolidation_id) return false;
    const b = batches.find((bt) => bt.id === o.batch_id);
    return b && (b.verification_status === 'SAH' || b.verification_status === 'TERVERIFIKASI_BERTAHAP');
  });

  const handleAdvanceStatus = async (order: Order) => {
    const next = ORDER_STATUS_NEXT[order.status];
    if (!next) return;
    try {
      const res = await advanceOrderStatusRecord(order, next, user, isOffline);
      onNotify(
        res.synced
          ? `Status ${order.order_code} diperbarui menjadi ${next.replace('_', ' ')}.`
          : `Status ${order.order_code} → ${next} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui status produksi.');
    }
  };

  const handleDecision = async (
    order: Order,
    decision: 'ACCEPT' | 'NEGOTIATE' | 'REJECT',
    priceOverride?: number,
    notesOverride?: string
  ) => {
    try {
      const res = await decideOrderRecord(
        order,
        decision,
        { agreed_price_total: priceOverride, negotiation_notes: notesOverride },
        user,
        isOffline
      );
      setNegotiateOrderId(null);
      setNegotiateNote('');
      onNotify(
        res.synced
          ? `Pesanan ${order.order_code} diperbarui menjadi ${res.item.status}.`
          : `Keputusan untuk ${order.order_code} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses keputusan pesanan.');
    }
  };

  const handleAddSpecRevision = async (order: Order) => {
    if (!revisionNote.trim()) return;
    try {
      const res = await addOrderSpecRevision(order, revisionNote.trim(), user, isOffline);
      setRevisionOrderId(null);
      setRevisionNote('');
      onNotify(
        res.synced
          ? `Spesifikasi ${order.order_code} diperbarui ke v${res.item.spec_version} (menunggu persetujuan perajin).`
          : `Revisi v${res.item.spec_version} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menerbitkan revisi spesifikasi.');
    }
  };

  const handleApproveSpec = async (order: Order) => {
    try {
      const res = await approveOrderSpecRecord(order, user, isOffline);
      onNotify(
        res.synced
          ? `Spesifikasi v${order.spec_version} untuk ${order.order_code} resmi disetujui.`
          : `Persetujuan spesifikasi ${order.order_code} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyetujui spesifikasi.');
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const eligibleBatches = batches.filter((b) => b.verification_status !== 'DITOLAK');
    setSubmittingOrder(true);
    try {
      const res = await createOrderRecord(
        {
          buyer_name: buyerName,
          buyer_country: buyerCountry,
          is_new_buyer_12m: isNewBuyer,
          design_id: designId || designs[0]?.id || '',
          primary_workshop_id: workshopId || workshops[0]?.id || '',
          batch_id: batchId || eligibleBatches[0]?.id || '',
          quantity,
          agreed_price_total: agreedPrice,
          drying_days_required: dryingDays,
          target_ship_date: targetShipDate,
          initial_spec_notes: initialSpecNotes,
        },
        user,
        isOffline
      );
      setShowNewOrderForm(false);
      setBuyerName('');
      setBuyerCountry('');
      setInitialSpecNotes('');
      onNotify(
        res.synced
          ? `RFQ ${res.item.order_code} terkirim ke ${res.item.primary_workshop_name} (menunggu konfirmasi perajin).`
          : `RFQ ${res.item.order_code} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat pesanan baru.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleSubmitQc = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveOrderId = qcOrderId || qcCandidateOrders[0]?.id || '';
    const targetOrder = orders.find((o) => o.id === effectiveOrderId);
    if (!targetOrder) {
      onNotify('Pilih pesanan yang akan diinspeksi terlebih dahulu.');
      return;
    }
    setSubmittingQc(true);
    try {
      const res = await submitQcInspectionRecord(
        {
          order: targetOrder,
          check_dimension: chkDim,
          check_moisture_ok: chkMoist,
          moisture_reading_pct: parseFloat(moistureVal) || 12.0,
          check_finishing: chkFinish,
          check_spec_match: chkSpec,
          notes: qcNotes,
          photoFile: qcPhotoFile,
        },
        user,
        isOffline
      );
      setQcNotes('');
      setQcPhotoFile(null);
      if (qcPhotoPreview) {
        URL.revokeObjectURL(qcPhotoPreview);
        setQcPhotoPreview(null);
      }
      onNotify(
        res.synced
          ? `Hasil QC #${res.item.attempt_no} untuk ${targetOrder.order_code}: ${
              res.item.passed ? 'LULUS QC' : 'REWORK (perlu perbaikan & inspeksi ulang)'
            }.`
          : `Hasil QC #${res.item.attempt_no} tersimpan offline (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan hasil QC.');
    } finally {
      setSubmittingQc(false);
    }
  };

  const handleAddAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const allocatable = orders.filter(
      (o) => !['TERKIRIM', 'DITOLAK', 'LULUS_QC'].includes(o.status)
    );
    const targetOrderId = allocOrderId || allocatable[0]?.id || '';
    const targetWsId = allocWorkshopId || workshops[0]?.id || '';
    if (!targetOrderId || !targetWsId) return;
    try {
      const created = await createWorkAllocationRecord(targetOrderId, targetWsId, allocQty);
      onNotify(`Sub-tugas ${created.allocated_qty} unit dialokasikan ke ${created.workshop_name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengalokasikan pekerjaan.');
    }
  };

  const handleAdvanceAllocation = async (
    allocId: string,
    nextStatus: 'PROSES' | 'SELESAI'
  ) => {
    try {
      const res = await updateWorkAllocationStatusRecord(allocId, nextStatus);
      onNotify(
        res.parent_auto_siap_qc
          ? `Seluruh sub-tugas selesai! Pesanan induk otomatis berstatus SIAP QC.`
          : `Status sub-tugas ${res.item.workshop_name} diperbarui ke ${nextStatus}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui status sub-tugas.');
    }
  };

  const handleCreateConsolidation = async () => {
    if (selectedConsolOrders.length === 0) return;
    try {
      const created = await createConsolidationRecord({
        order_ids: selectedConsolOrders,
        origin_hub: consolHub,
        container_type: consolContainer,
        departure_date: consolDate,
      });
      setSelectedConsolOrders([]);
      onNotify(
        `Konsolidasi ${created.consolidation_code} (${created.total_units} unit) berhasil dijadwalkan.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat konsolidasi pengiriman.');
    }
  };

  const handleAdvanceConsolidation = async (id: string, nextStatus: 'MUAT' | 'BERANGKAT') => {
    try {
      const updated = await advanceConsolidationStatusRecord(id, nextStatus);
      onNotify(
        nextStatus === 'BERANGKAT'
          ? `Kontainer ${updated.consolidation_code} berangkat! Seluruh pesanan terkait berstatus TERKIRIM.`
          : `Status kontainer ${updated.consolidation_code} diperbarui menjadi MUAT.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui status konsolidasi.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation strictly scoped by API_CONTRACT.md Table 2.1 */}
      {allowedOrderSubtabs.length > 1 && (
        <div
          className="grid gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xs"
          style={{ gridTemplateColumns: `repeat(${allowedOrderSubtabs.length}, minmax(0, 1fr))` }}
        >
          {(
            [
              { key: 'list' as const, label: `Pesanan (${scopedOrders.length})` },
              { key: 'qc' as const, label: 'Checklist QC' },
              {
                key: 'allocations' as const,
                label: user.role === 'PERAJIN' ? 'Sub-Tugas Saya' : 'Bagi Kerja',
              },
              { key: 'consolidation' as const, label: 'Konsolidasi' },
            ] as const
          )
            .filter((t) => allowedOrderSubtabs.includes(t.key))
            .map((t) => (
              <button
                key={t.key}
                onClick={() => setSubtab(t.key)}
                className={`rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                  subtab === t.key
                    ? 'bg-emerald-900 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                {t.label}
              </button>
            ))}
        </div>
      )}

      {/* TAB 1: PESANAN TERVERSI */}
      {subtab === 'list' && (
        <div className="space-y-3">
          {/* Search, Status Filter & Create Order */}
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <input
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Cari kode pesanan, pembeli, produk, atau bengkel..."
                className="min-w-[200px] flex-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs focus:border-emerald-700 focus:outline-none"
              />
              {canCreateOrder(user) && (
                <button
                  onClick={() => setShowNewOrderForm((v) => !v)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-950"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Buat Pesanan (RFQ)
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['ALL', 'Semua'],
                    ['OPEN', 'Penawaran'],
                    ['ACTIVE', 'Produksi'],
                    ['QC', 'QC'],
                    ['SHIPPED', 'Terkirim'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    onClick={() => setStatusFilter(k)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      statusFilter === k
                        ? 'bg-emerald-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'Jepara', 'Yogyakarta', 'Bali'] as const).map((loc) => (
                  <button
                    key={loc}
                    onClick={() => setLocFilter(loc)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-medium ${
                      locFilter === loc
                        ? 'bg-stone-900 text-white'
                        : 'border border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    {loc === 'ALL' ? 'Semua Sentra' : loc}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {showNewOrderForm && (
            <form
              onSubmit={handleCreateOrder}
              className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm"
            >
              <h3 className="text-sm font-bold text-stone-900">Buat Permintaan Penawaran (RFQ) &amp; Pesanan Baru</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Nama Pembeli Luar Negeri</span>
                  <input
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Contoh: Nordic Living GmbH"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    required
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Negara Tujuan</span>
                  <input
                    value={buyerCountry}
                    onChange={(e) => setBuyerCountry(e.target.value)}
                    placeholder="Contoh: Jerman"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    required
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Desain Produk</span>
                  <select
                    value={designId}
                    onChange={(e) => setDesignId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    {designs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Bengkel Pelaksana</span>
                  <select
                    value={workshopId}
                    onChange={(e) => setWorkshopId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.location} — Sisa {Math.max(0, w.weekly_capacity_units - w.used_capacity_units)} unit)
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Batch Asal Bahan</span>
                  <select
                    value={batchId}
                    onChange={(e) => setBatchId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    {batches
                      .filter((b) => b.verification_status !== 'DITOLAK')
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.batch_code} — {b.material_type} ({b.verification_status})
                        </option>
                      ))}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs">
                    <span className="font-medium text-stone-700">Kuantitas (unit)</span>
                    <input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                      required
                    />
                  </label>
                  <label className="block text-xs">
                    <span className="font-medium text-stone-700">Penawaran Harga (Rp)</span>
                    <input
                      type="number"
                      min={100000}
                      step={100000}
                      value={agreedPrice}
                      onChange={(e) => setAgreedPrice(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                      required
                    />
                  </label>
                </div>
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Target Tanggal Kirim</span>
                  <input
                    type="date"
                    value={targetShipDate}
                    onChange={(e) => setTargetShipDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    required
                  />
                </label>
                <label className="block text-xs">
                  <span className="font-medium text-stone-700">Estimasi Pengeringan (hari)</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={dryingDays}
                    onChange={(e) => setDryingDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs sm:col-span-2">
                  <span className="font-medium text-stone-700">Catatan Spesifikasi Awal (v1)</span>
                  <input
                    value={initialSpecNotes}
                    onChange={(e) => setInitialSpecNotes(e.target.value)}
                    placeholder="Contoh: Finishing matte oil VOC rendah, kemasan karton ekspor..."
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-700">
                <input
                  type="checkbox"
                  checked={isNewBuyer}
                  onChange={(e) => setIsNewBuyer(e.target.checked)}
                />
                Pembeli baru dalam 12 bulan terakhir
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewOrderForm(false)}
                  className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                >
                  {submittingOrder ? 'Mengirim...' : 'Kirim Penawaran (RFQ)'}
                </button>
              </div>
            </form>
          )}

          {/* Order Cards */}
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const linkedBatch = batches.find((b) => b.id === order.batch_id);
              const linkedWorkshop = workshops.find((w) => w.id === order.primary_workshop_id);
              const linkedConsol = order.consolidation_id
                ? consolidations.find((c) => c.id === order.consolidation_id)
                : undefined;
              const orderQcs = inspections.filter((q) => q.order_id === order.id);
              const latestQc = orderQcs[0];
              const latestRev = order.spec_revisions[order.spec_revisions.length - 1];
              const needsSpecApproval = latestRev && !latestRev.artisan_approved;
              const nextStatus = ORDER_STATUS_NEXT[order.status];
              const isExpanded = selectedOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-stone-900">{order.order_code}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE[order.status]
                          }`}
                        >
                          {order.status.replace('_', ' ')}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                          <GitBranch className="h-3 w-3" /> Spec v{order.spec_version}
                        </span>
                        {order.sync_status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                            <CloudOff className="h-3 w-3" /> Pending Sync
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm font-semibold text-stone-800">
                        {order.design_title} ({order.quantity} unit)
                      </h3>
                      <p className="text-xs text-stone-500">
                        {order.primary_workshop_name} ({order.location}) • Pembeli:{' '}
                        <strong>
                          {order.buyer_name} ({order.buyer_country})
                        </strong>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-emerald-900">
                        {formatRupiah(order.agreed_price_total)}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        Target Kirim: {order.target_ship_date}
                      </p>
                    </div>
                  </div>

                  {/* Metadata Badges */}
                  <div className="mt-2.5 flex flex-wrap gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-stone-700">
                      <Clock className="h-3 w-3 text-amber-700" />
                      Jeda Pengeringan: {order.drying_days_required} hari
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium ${
                        linkedBatch?.verification_status === 'SAH'
                          ? 'bg-emerald-50 text-emerald-800'
                          : linkedBatch?.verification_status === 'TERVERIFIKASI_BERTAHAP'
                          ? 'bg-amber-50 text-amber-900'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      <PackageCheck className="h-3 w-3" />
                      Batch {order.batch_code}: {linkedBatch?.verification_status.replace('_', ' ')}
                    </span>
                    {latestQc && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium ${
                          latestQc.passed
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-rose-50 text-rose-800'
                        }`}
                      >
                        <ClipboardCheck className="h-3 w-3" />
                        QC #{latestQc.attempt_no}: {latestQc.passed ? 'Lulus' : 'Rework'} (KA{' '}
                        {latestQc.moisture_reading_pct}%)
                      </span>
                    )}
                    {linkedConsol && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-1 font-medium text-sky-900">
                        <Truck className="h-3 w-3" />
                        {linkedConsol.consolidation_code} ({linkedConsol.status})
                      </span>
                    )}
                    {user.role === 'EKSPORTIR' && linkedWorkshop && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1 text-stone-700">
                        Sisa kapasitas bengkel:{' '}
                        <strong>
                          {Math.max(
                            0,
                            linkedWorkshop.weekly_capacity_units - linkedWorkshop.used_capacity_units
                          )}
                          /{linkedWorkshop.weekly_capacity_units} unit
                        </strong>
                      </span>
                    )}
                  </div>

                  {order.negotiation_notes && (
                    <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                      <strong>Catatan Negosiasi / Keputusan:</strong> {order.negotiation_notes}
                    </div>
                  )}

                  {needsSpecApproval && order.status !== 'PENAWARAN' && order.status !== 'DITOLAK' && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
                      <span>
                        <strong>Revisi v{latestRev.version_no}:</strong> {latestRev.change_summary}
                      </span>
                      {user.role === 'PERAJIN' && user.workshop_id === order.primary_workshop_id && (
                        <button
                          onClick={() => handleApproveSpec(order)}
                          className="rounded-lg bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-800"
                        >
                          Setujui Revisi
                        </button>
                      )}
                    </div>
                  )}

                  {/* Actions Row */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-2.5">
                    <button
                      onClick={() => setSelectedOrderId(isExpanded ? '' : order.id)}
                      className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      {isExpanded ? 'Tutup Riwayat Spec' : `Riwayat Spec (${order.spec_revisions.length})`}
                    </button>

                    {/* RFQ Accept / Negotiate / Reject controls (US-05) */}
                    {((user.role === 'PERAJIN' &&
                      user.workshop_id === order.primary_workshop_id &&
                      (order.status === 'PENAWARAN' || order.status === 'NEGOSIASI')) ||
                      (user.role === 'EKSPORTIR' && order.status === 'NEGOSIASI')) && (
                      <>
                        <button
                          onClick={() => handleDecision(order, 'ACCEPT')}
                          className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                        >
                          Terima Pesanan
                        </button>
                        <button
                          onClick={() => {
                            setNegotiateOrderId(negotiateOrderId === order.id ? null : order.id);
                            setNegotiatePrice(order.agreed_price_total);
                            setNegotiateNote('');
                          }}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          Negosiasi
                        </button>
                        <button
                          onClick={() =>
                            handleDecision(
                              order,
                              'REJECT',
                              undefined,
                              'Kapasitas bengkel penuh atau jadwal tidak sesuai.'
                            )
                          }
                          className="rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                        >
                          Tolak
                        </button>
                      </>
                    )}

                    {((user.role === 'PERAJIN' && user.workshop_id === order.primary_workshop_id) ||
                      user.role === 'ADMIN') &&
                      nextStatus && (
                        <button
                          onClick={() => handleAdvanceStatus(order)}
                          className="rounded-lg bg-emerald-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900"
                        >
                          Lanjut ke {nextStatus.replace('_', ' ')}
                        </button>
                      )}

                    {canSubmitQc(user) && order.status === 'SIAP_QC' && (
                      <button
                        onClick={() => {
                          setQcOrderId(order.id);
                          setSubtab('qc');
                        }}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        Isi Checklist QC
                      </button>
                    )}

                    {user.role === 'EKSPORTIR' &&
                      !['TERKIRIM', 'DITOLAK'].includes(order.status) && (
                        <button
                          onClick={() =>
                            setRevisionOrderId(revisionOrderId === order.id ? null : order.id)
                          }
                          className="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100"
                        >
                          Ajukan Revisi Spec
                        </button>
                      )}
                  </div>

                  {/* Negotiation inline panel */}
                  {negotiateOrderId === order.id && (
                    <div className="mt-2.5 space-y-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                      <p className="text-xs font-bold text-stone-800">Ajukan Negosiasi Harga / Jadwal</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <input
                          type="number"
                          min={100000}
                          step={100000}
                          value={negotiatePrice}
                          onChange={(e) => setNegotiatePrice(Number(e.target.value))}
                          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
                          placeholder="Usulan harga total (Rp)"
                        />
                        <input
                          value={negotiateNote}
                          onChange={(e) => setNegotiateNote(e.target.value)}
                          placeholder="Alasan / syarat negosiasi..."
                          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setNegotiateOrderId(null)}
                          className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs text-stone-600"
                        >
                          Batal
                        </button>
                        <button
                          onClick={() =>
                            handleDecision(order, 'NEGOTIATE', negotiatePrice, negotiateNote)
                          }
                          className="rounded-lg bg-amber-700 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-800"
                        >
                          Kirim Negosiasi
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Spec revision input */}
                  {revisionOrderId === order.id && (
                    <div className="mt-2.5 flex gap-2">
                      <input
                        value={revisionNote}
                        onChange={(e) => setRevisionNote(e.target.value)}
                        placeholder="Tuliskan perubahan spesifikasi (mis. ganti warna finishing matte)..."
                        className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs"
                      />
                      <button
                        onClick={() => handleAddSpecRevision(order)}
                        className="rounded-xl bg-sky-700 px-3 py-2 text-xs font-semibold text-white"
                      >
                        Simpan v{order.spec_version + 1}
                      </button>
                    </div>
                  )}

                  {/* Spec history drawer */}
                  {isExpanded && (
                    <div className="mt-2.5 rounded-xl bg-stone-50 p-3 text-xs">
                      <p className="font-bold text-stone-800">Log Versi Spesifikasi (Anti-Miskomunikasi):</p>
                      <ul className="mt-1.5 space-y-1.5">
                        {order.spec_revisions.map((rev) => (
                          <li key={rev.version_no} className="flex items-start justify-between gap-2">
                            <span>
                              <strong>v{rev.version_no}:</strong> {rev.change_summary}{' '}
                              <span className="text-stone-400">({rev.changed_by})</span>
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                rev.artisan_approved
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {rev.artisan_approved ? 'Disetujui' : 'Menunggu'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CHECKLIST QC DIGITAL (OFFLINE-FIRST) */}
      {subtab === 'qc' && (
        <div className="space-y-4">
          {canSubmitQc(user) ? (
            <form
              onSubmit={handleSubmitQc}
              className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                    <ClipboardCheck className="h-4 w-4 text-emerald-700" />
                    Checklist Inspeksi Mutu Digital
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    Bekerja online maupun offline. Jika ada butir yang tidak lolos, pesanan otomatis
                    masuk tahap <strong>REWORK</strong> untuk inspeksi ulang.
                  </p>
                </div>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                    <CloudOff className="h-3.5 w-3.5" /> Mode Offline Siap
                  </span>
                )}
              </div>

              <label className="block text-xs">
                <span className="font-semibold text-stone-700">Pilih Pesanan untuk Diinspeksi</span>
                <select
                  value={qcOrderId || qcCandidateOrders[0]?.id || ''}
                  onChange={(e) => setQcOrderId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm"
                >
                  {qcCandidateOrders.length === 0 ? (
                    <option value="">Semua pesanan sudah lulus QC</option>
                  ) : (
                    qcCandidateOrders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.order_code} — {o.design_title} ({o.status.replace('_', ' ')})
                      </option>
                    ))
                  )}
                </select>
              </label>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={chkDim}
                    onChange={(e) => setChkDim(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  1. Dimensi & sambungan sesuai toleransi (±1,5–3 mm)
                </label>

                <label className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={chkMoist}
                    onChange={(e) => setChkMoist(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  2. Kadar air kayu/rotan lolos batas ekspor (≤ 12,5%)
                </label>

                <label className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={chkFinish}
                    onChange={(e) => setChkFinish(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  3. Finishing bebas cacat retak, gores, & jamur
                </label>

                <label className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={chkSpec}
                    onChange={(e) => setChkSpec(e.target.checked)}
                    className="h-4 w-4 accent-emerald-700"
                  />
                  4. Sesuai versi spesifikasi terbaru & label batch
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block text-xs">
                  <span className="font-semibold text-stone-700">Pembacaan Kadar Air (%)</span>
                  <input
                    type="number"
                    step="0.1"
                    value={moistureVal}
                    onChange={(e) => setMoistureVal(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs sm:col-span-2">
                  <span className="font-semibold text-stone-700">Catatan Inspeksi</span>
                  <input
                    value={qcNotes}
                    onChange={(e) => setQcNotes(e.target.value)}
                    placeholder="Catat hasil pengecekan dimensi, finishing, atau perbaikan yang diperlukan..."
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>

              {/* Photo Evidence Capture / Upload (US-09) */}
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-stone-700">
                    Foto Bukti Inspeksi Mutu (Kamera / Galeri)
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 font-semibold text-emerald-800 ring-1 ring-stone-300 hover:bg-stone-100">
                    <Camera className="h-3.5 w-3.5" />
                    {qcPhotoFile ? 'Ganti Foto' : 'Ambil / Pilih Foto'}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        setQcPhotoFile(f);
                        if (qcPhotoPreview) URL.revokeObjectURL(qcPhotoPreview);
                        setQcPhotoPreview(f ? URL.createObjectURL(f) : null);
                      }}
                    />
                  </label>
                </div>
                {qcPhotoPreview && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={qcPhotoPreview}
                      alt="Pratinjau foto QC"
                      className="h-16 w-16 rounded-lg border border-stone-200 object-cover"
                    />
                    <span className="truncate text-[11px] text-stone-600">{qcPhotoFile?.name}</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={qcCandidateOrders.length === 0 || submittingQc}
                className="w-full rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-50"
              >
                {submittingQc
                  ? 'Menyimpan...'
                  : isOffline
                  ? 'Simpan Hasil QC (Mode Offline)'
                  : 'Simpan & Sahkan Hasil Checklist QC'}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs text-stone-600">
              Mode <strong>Read-Only</strong> untuk peran {user.role}. Pengisian checklist QC dilakukan oleh Perajin atau Inspektur QC Koperasi.
            </div>
          )}

          {/* Riwayat QC */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <h3 className="text-sm font-bold text-stone-900">Riwayat Inspeksi Mutu ({inspections.length})</h3>
            <div className="mt-3 space-y-2.5">
              {inspections.map((qc) => (
                <div
                  key={qc.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-stone-100 bg-stone-50 p-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    {qc.passed ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <div>
                      <p className="font-bold text-stone-900">
                        {qc.order_code} • Inspeksi #{qc.attempt_no}{' '}
                        <span className={qc.passed ? 'text-emerald-700' : 'text-rose-700'}>
                          ({qc.passed ? 'LULUS' : 'REWORK'})
                        </span>
                      </p>
                      <p className="mt-0.5 text-stone-600">{qc.notes}</p>
                      <p className="mt-0.5 text-[11px] text-stone-400">
                        Kadar air: {qc.moisture_reading_pct}% • Oleh: {qc.inspector_name}
                      </p>
                      {qc.photo_url && (
                        <a
                          href={qc.photo_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block"
                        >
                          <img
                            src={qc.photo_url}
                            alt={`Foto QC ${qc.order_code}`}
                            className="h-16 w-24 rounded-lg border border-stone-200 object-cover"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                  {qc.sync_status === 'PENDING' && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                      Pending Sync
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PEMBAGIAN KERJA (ADMIN & PERAJIN SUB-TUGAS) */}
      {subtab === 'allocations' && allowedOrderSubtabs.includes('allocations') && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
              <Split className="h-4 w-4 text-emerald-700" />
              Pembagian Kerja Antar-Bengkel
            </h3>
            <p className="mt-0.5 text-xs text-stone-500">
              Pecah pesanan ekspor bervolume besar ke beberapa bengkel sesuai sisa kapasitasnya.
            </p>

            <div className="mt-3 space-y-2">
              {allocations
                .filter((al) =>
                  user.role === 'PERAJIN' && user.workshop_id
                    ? al.workshop_id === user.workshop_id
                    : true
                )
                .map((al) => {
                  const ord = orders.find((o) => o.id === al.order_id);
                  const canUpdateSubtask =
                    user.role === 'ADMIN' ||
                    (user.role === 'PERAJIN' && user.workshop_id === al.workshop_id);
                  return (
                    <div
                      key={al.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-100 bg-stone-50 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-bold text-stone-900">
                          {ord?.order_code ?? al.order_id}
                        </span>{' '}
                        → <strong>{al.workshop_name}</strong> ({al.location})
                        <span className="ml-2 text-stone-500">· {al.allocated_qty} unit</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            al.status === 'SELESAI'
                              ? 'bg-emerald-100 text-emerald-900'
                              : al.status === 'PROSES'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-stone-200 text-stone-700'
                          }`}
                        >
                          {al.status}
                        </span>
                        {canUpdateSubtask && al.status === 'DITUGASKAN' && (
                          <button
                            onClick={() => handleAdvanceAllocation(al.id, 'PROSES')}
                            className="rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900"
                          >
                            Mulai Kerjakan
                          </button>
                        )}
                        {canUpdateSubtask && al.status === 'PROSES' && (
                          <button
                            onClick={() => handleAdvanceAllocation(al.id, 'SELESAI')}
                            className="rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900"
                          >
                            Tandai Selesai
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>

            {canManageWorkAllocationAndConsolidation(user) && (
              <form
                onSubmit={handleAddAllocation}
                className="mt-3 grid gap-2 border-t border-stone-100 pt-3 sm:grid-cols-4"
              >
                <select
                  value={allocOrderId}
                  onChange={(e) => setAllocOrderId(e.target.value)}
                  className="rounded-xl border border-stone-300 px-2.5 py-2 text-xs"
                >
                  {orders
                    .filter((o) => !['TERKIRIM', 'DITOLAK', 'LULUS_QC'].includes(o.status))
                    .map((o) => {
                      const allocated = allocations
                        .filter((a) => a.order_id === o.id)
                        .reduce((s, a) => s + a.allocated_qty, 0);
                      const rem = Math.max(0, o.quantity - allocated);
                      return (
                        <option key={o.id} value={o.id}>
                          {o.order_code} (sisa {rem}/{o.quantity}u)
                        </option>
                      );
                    })}
                </select>
                <select
                  value={allocWorkshopId}
                  onChange={(e) => setAllocWorkshopId(e.target.value)}
                  className="rounded-xl border border-stone-300 px-2.5 py-2 text-xs"
                >
                  {workshops.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (slot {Math.max(0, w.weekly_capacity_units - w.used_capacity_units)}u)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={allocQty}
                  onChange={(e) => setAllocQty(Number(e.target.value))}
                  className="rounded-xl border border-stone-300 px-2.5 py-2 text-xs"
                  placeholder="Qty"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                >
                  <Plus className="h-3.5 w-3.5" /> Alokasikan
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: KONSOLIDASI PENGIRIMAN (ADMIN ONLY) */}
      {subtab === 'consolidation' && allowedOrderSubtabs.includes('consolidation') && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
              <Truck className="h-4 w-4 text-amber-700" />
              Konsolidasi Pengiriman Kontainer
            </h3>
            <p className="mt-0.5 text-xs text-stone-500">
              Pesanan berstatus <strong>LULUS QC</strong> dengan batch{' '}
              <strong>SAH / Terverifikasi Bertahap</strong> dapat digabungkan ke jadwal kontainer.
            </p>

            {canManageWorkAllocationAndConsolidation(user) && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <p className="text-xs font-bold text-emerald-950">
                  Pesanan Siap Konsolidasi ({eligibleForConsolidation.length}):
                </p>
                {eligibleForConsolidation.length === 0 ? (
                  <p className="mt-1 text-xs text-stone-500">
                    Belum ada pesanan LULUS QC baru yang menunggu konsolidasi.
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {eligibleForConsolidation.map((o) => (
                      <label
                        key={o.id}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs shadow-2xs"
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedConsolOrders.includes(o.id)}
                            onChange={(e) =>
                              setSelectedConsolOrders((prev) =>
                                e.target.checked
                                  ? [...prev, o.id]
                                  : prev.filter((id) => id !== o.id)
                              )
                            }
                          />
                          <strong>{o.order_code}</strong> — {o.design_title} ({o.quantity} unit,{' '}
                          {o.location})
                        </span>
                        <span className="font-semibold text-emerald-700">
                          LULUS QC • {o.batch_code}
                        </span>
                      </label>
                    ))}
                    <div className="grid gap-2 pt-1 sm:grid-cols-3">
                      <select
                        value={consolHub}
                        onChange={(e) => setConsolHub(e.target.value as PilotLocation)}
                        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                      >
                        <option value="Jepara">Hub Tanjung Emas (Jepara)</option>
                        <option value="Yogyakarta">Hub Yogyakarta</option>
                        <option value="Bali">Hub Benoa (Bali)</option>
                      </select>
                      <input
                        value={consolContainer}
                        onChange={(e) => setConsolContainer(e.target.value)}
                        placeholder="Jenis kontainer..."
                        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                      <input
                        type="date"
                        value={consolDate}
                        onChange={(e) => setConsolDate(e.target.value)}
                        className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        onClick={handleCreateConsolidation}
                        disabled={selectedConsolOrders.length === 0}
                        className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-40"
                      >
                        Jadwalkan Konsolidasi ({selectedConsolOrders.length} Pesanan)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-3 space-y-2">
              {consolidations.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-stone-900">
                      {c.consolidation_code} • {c.container_type}
                    </p>
                    <p className="text-stone-500">
                      Hub {c.origin_hub} • {c.order_ids.length} pesanan • {c.total_units} unit •
                      Berangkat: {c.departure_date}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-emerald-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      {c.status}
                    </span>
                    {canManageWorkAllocationAndConsolidation(user) && c.status === 'TERJADWAL' && (
                      <button
                        onClick={() => handleAdvanceConsolidation(c.id, 'MUAT')}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                      >
                        Mulai Muat
                      </button>
                    )}
                    {canManageWorkAllocationAndConsolidation(user) && c.status === 'MUAT' && (
                      <button
                        onClick={() => handleAdvanceConsolidation(c.id, 'BERANGKAT')}
                        className="rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-900"
                      >
                        Berangkatkan
                      </button>
                    )}
                    <button
                      onClick={() => {
                        downloadConsolidationManifestCsv(c, orders);
                        onNotify(`Manifest ${c.consolidation_code}.csv diunduh.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      <Download className="h-3 w-3" /> Manifest CSV
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
