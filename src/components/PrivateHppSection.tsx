import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CloudOff, Edit3, Lock, Plus, Save, Trash2 } from 'lucide-react';
import { db } from '../db/database';
import { deletePrivateCostRecord, savePrivateCostRecord } from '../services/privateCostService';
import { filterPrivateCostsForUser, formatRupiah } from '../services/rbacService';
import type { UserAccount } from '../types';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  onNotify: (msg: string) => void;
}

export const PrivateHppSection: React.FC<Props> = ({ user, isOffline, onNotify }) => {
  const allCosts = useLiveQuery(() => db.workshop_private_costs.toArray(), []) ?? [];
  const orders = useLiveQuery(() => db.orders.toArray(), []) ?? [];

  const myCosts = useMemo(() => filterPrivateCostsForUser(user, allCosts), [user, allCosts]);
  const myOrders = useMemo(
    () =>
      user.role === 'PERAJIN' && user.workshop_id
        ? orders.filter((o) => o.primary_workshop_id === user.workshop_id && o.status !== 'DITOLAK')
        : [],
    [user, orders]
  );

  const [showForm, setShowForm] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [materialCost, setMaterialCost] = useState(0);
  const [laborCost, setLaborCost] = useState(0);
  const [overheadCost, setOverheadCost] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => {
    const totalRevenue = myCosts.reduce((s, c) => s + c.revenue_received, 0);
    const totalHpp = myCosts.reduce(
      (s, c) => s + c.material_cost + c.labor_cost + c.overhead_cost,
      0
    );
    const totalProfit = totalRevenue - totalHpp;
    const avgMargin =
      myCosts.length > 0
        ? Number((myCosts.reduce((s, c) => s + c.net_margin_pct, 0) / myCosts.length).toFixed(1))
        : 0;
    return { totalRevenue, totalHpp, totalProfit, avgMargin };
  }, [myCosts]);

  const openEditorForOrder = (orderId: string) => {
    const ord = myOrders.find((o) => o.id === orderId) ?? myOrders[0];
    if (!ord) return;
    const existing = myCosts.find((c) => c.order_id === ord.id);
    setSelectedOrderId(ord.id);
    if (existing) {
      setMaterialCost(existing.material_cost);
      setLaborCost(existing.labor_cost);
      setOverheadCost(existing.overhead_cost);
      setRevenue(existing.revenue_received);
      setNotes(existing.notes ?? '');
    } else {
      setRevenue(ord.agreed_price_total);
      setMaterialCost(0);
      setLaborCost(0);
      setOverheadCost(0);
      setNotes('');
    }
    setShowForm(true);
  };

  const liveTotalCost = materialCost + laborCost + overheadCost;
  const liveProfit = revenue - liveTotalCost;
  const liveMarginPct = revenue > 0 ? Number(((liveProfit / revenue) * 100).toFixed(1)) : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ord = myOrders.find((o) => o.id === selectedOrderId);
    if (!ord) return;
    setSaving(true);
    try {
      const res = await savePrivateCostRecord(
        {
          order: ord,
          material_cost: materialCost,
          labor_cost: laborCost,
          overhead_cost: overheadCost,
          revenue_received: revenue,
          notes,
        },
        user,
        isOffline
      );
      setShowForm(false);
      onNotify(
        res.synced
          ? `Catatan HPP privat ${ord.order_code} tersimpan (Margin: ${res.item.net_margin_pct}%).`
          : `Catatan HPP privat ${ord.order_code} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan catatan HPP.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, orderCode: string) => {
    if (isOffline) {
      onNotify('Penghapusan catatan HPP memerlukan koneksi ke server.');
      return;
    }
    try {
      await deletePrivateCostRecord(id);
      onNotify(`Catatan HPP untuk ${orderCode} dihapus.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus catatan HPP.');
    }
  };

  if (user.role !== 'PERAJIN' || !user.workshop_id) {
    return (
      <div className="sketch-card p-6 text-center text-xs text-[#5a5a5a]">
        <Lock className="mx-auto h-6 w-6 text-[#ff5b46]" />
        <p className="mt-2 font-display font-bold text-[#1a1a1a]">
          Modul HPP &amp; Margin Privat hanya tersedia untuk pemilik bengkel.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Dark Vault Banner */}
      <div className="sketch-card-dark relative overflow-hidden p-5">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-2 -bottom-6 font-display text-[96px] leading-none font-bold text-white/[0.05] select-none"
        >
          HPP
        </span>
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#ff5b46] uppercase">
              BRANKAS PRIVAT TIER-3 · HANYA BENGKEL ANDA
            </p>
            <h3 className="mt-1 flex items-center gap-2 font-display text-lg font-bold text-white">
              <Lock className="h-4 w-4 text-[#ff5b46]" />
              {user.organization} ({myCosts.length} Catatan)
            </h3>
          </div>
          {myOrders.length > 0 && (
            <button
              onClick={() => openEditorForOrder(myOrders[0].id)}
              className="btn-coral-on-dark px-4 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Catat / Hitung HPP
            </button>
          )}
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#6b6b6b] uppercase">
            Pendapatan
          </p>
          <p className="mt-1.5 font-display text-sm font-bold text-[#1a1a1a]">
            {formatRupiah(summary.totalRevenue)}
          </p>
        </div>
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#6b6b6b] uppercase">
            Total HPP
          </p>
          <p className="mt-1.5 font-display text-sm font-bold text-[#1a1a1a]">
            {formatRupiah(summary.totalHpp)}
          </p>
        </div>
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#6b6b6b] uppercase">
            Laba Bersih
          </p>
          <p
            className={`mt-1.5 font-display text-sm font-bold ${
              summary.totalProfit >= 0 ? 'text-[#059669]' : 'text-[#ff5b46]'
            }`}
          >
            {formatRupiah(summary.totalProfit)}
          </p>
        </div>
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#6b6b6b] uppercase">
            Rata-rata Margin
          </p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#ff5b46]">
            {summary.avgMargin}%
          </p>
        </div>
      </div>

      {/* Calculator Form */}
      {showForm && (
        <form onSubmit={handleSave} className="sketch-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-dashed border-[#1a1a1a]/25 pb-3">
            <div>
              <p className="editorial-kicker">KALKULATOR HPP INTERNAL</p>
              <h4 className="font-display text-base font-bold text-[#1a1a1a]">
                Kalkulator HPP &amp; Margin Privat
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="btn-outline px-3 py-1 text-xs"
            >
              Tutup
            </button>
          </div>

          <div>
            <label className="block font-mono text-[10px] font-bold tracking-wider text-[#1a1a1a] uppercase">
              Pilih Pesanan
            </label>
            <select
              value={selectedOrderId}
              onChange={(e) => openEditorForOrder(e.target.value)}
              className="sketch-input mt-1 px-3 py-2 text-xs font-semibold"
            >
              {myOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.order_code} — {o.design_title} ({o.quantity} unit ·{' '}
                  {formatRupiah(o.agreed_price_total)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#1a1a1a] uppercase">
                Biaya Bahan Baku (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={materialCost}
                onChange={(e) => setMaterialCost(Number(e.target.value))}
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#1a1a1a] uppercase">
                Biaya Tenaga Kerja / Tukang (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={laborCost}
                onChange={(e) => setLaborCost(Number(e.target.value))}
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#1a1a1a] uppercase">
                Overhead, Pengeringan &amp; Kemasan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={overheadCost}
                onChange={(e) => setOverheadCost(Number(e.target.value))}
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#1a1a1a] uppercase">
                Nilai Kontrak / Pendapatan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={revenue}
                onChange={(e) => setRevenue(Number(e.target.value))}
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#1a1a1a] uppercase">
                Catatan Biaya Internal (Opsional)
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mis. biaya kiln-dry tambahan, lembur tukang..."
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl border-[1.5px] border-[#1a1a1a] bg-[#1a1a1a] p-3.5 text-center text-white">
            <div>
              <p className="font-mono text-[10px] text-white/60 uppercase">Total HPP</p>
              <p className="mt-0.5 font-display text-xs font-bold">{formatRupiah(liveTotalCost)}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-white/60 uppercase">Laba Bersih</p>
              <p
                className={`mt-0.5 font-display text-xs font-bold ${
                  liveProfit >= 0 ? 'text-[#34d399]' : 'text-[#ff5b46]'
                }`}
              >
                {formatRupiah(liveProfit)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-white/60 uppercase">Margin Bersih</p>
              <p className="mt-0.5 font-display text-base font-bold text-[#ff5b46]">
                {liveMarginPct}%
              </p>
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-coral w-full py-2.5 text-xs">
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Catatan HPP Privat'}
          </button>
        </form>
      )}

      {/* List of Private HPP Entries */}
      <div className="space-y-3.5">
        {myCosts.map((c) => {
          const totalHpp = c.material_cost + c.labor_cost + c.overhead_cost;
          const netProfit = c.revenue_received - totalHpp;
          return (
            <div key={c.id} className="sketch-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#1a1a1a]">
                      {c.order_code}
                    </span>
                    {c.sync_status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#1a1a1a] bg-[#fff2ef] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1a1a1a]">
                        <CloudOff className="h-3 w-3 text-[#ff5b46]" /> Offline
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#5a5a5a]">
                    Pendapatan: <strong className="text-[#1a1a1a]">{formatRupiah(c.revenue_received)}</strong>
                  </p>
                </div>
                <span
                  className={`rounded-full border-[1.5px] px-3 py-1 font-mono text-xs font-bold ${
                    c.net_margin_pct >= 18
                      ? 'border-[#059669] bg-[#ecfdf5] text-[#065f46]'
                      : c.net_margin_pct >= 16
                      ? 'border-[#d97706] bg-[#fef7e6] text-[#1a1a1a]'
                      : 'border-[#ff5b46] bg-[#fff2ef] text-[#1a1a1a]'
                  }`}
                >
                  Margin {c.net_margin_pct}%
                </span>
              </div>

              <div className="sketch-card-paper mt-3 grid grid-cols-2 gap-2.5 p-3 text-xs sm:grid-cols-4">
                <div>
                  <span className="font-mono text-[10px] text-[#6b6b6b] uppercase">Bahan Baku</span>
                  <p className="mt-0.5 font-bold text-[#1a1a1a]">{formatRupiah(c.material_cost)}</p>
                </div>
                <div>
                  <span className="font-mono text-[10px] text-[#6b6b6b] uppercase">Tenaga Kerja</span>
                  <p className="mt-0.5 font-bold text-[#1a1a1a]">{formatRupiah(c.labor_cost)}</p>
                </div>
                <div>
                  <span className="font-mono text-[10px] text-[#6b6b6b] uppercase">Overhead</span>
                  <p className="mt-0.5 font-bold text-[#1a1a1a]">{formatRupiah(c.overhead_cost)}</p>
                </div>
                <div>
                  <span className="font-mono text-[10px] text-[#6b6b6b] uppercase">Laba Bersih</span>
                  <p className="mt-0.5 font-bold text-[#059669]">{formatRupiah(netProfit)}</p>
                </div>
              </div>

              {c.notes && <p className="mt-2.5 text-xs text-[#5a5a5a]">Catatan: {c.notes}</p>}

              <div className="mt-3 flex justify-end gap-2 border-t border-dashed border-[#1a1a1a]/20 pt-2.5">
                <button
                  onClick={() => openEditorForOrder(c.order_id)}
                  className="btn-outline px-3 py-1 text-[11px]"
                >
                  <Edit3 className="h-3 w-3" /> Ubah
                </button>
                <button
                  onClick={() => handleDelete(c.id, c.order_code)}
                  className="btn-ink px-3 py-1 text-[11px]"
                >
                  <Trash2 className="h-3 w-3" /> Hapus
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
