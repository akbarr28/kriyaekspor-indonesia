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
      <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-600">
        <Lock className="mx-auto h-6 w-6 text-stone-400" />
        <p className="mt-2 font-semibold text-stone-800">
          Modul HPP &amp; Margin Privat hanya tersedia untuk pemilik bengkel.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <p className="text-[11px] text-stone-500">Total Pendapatan</p>
          <p className="mt-1 text-sm font-bold text-stone-900">
            {formatRupiah(summary.totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <p className="text-[11px] text-stone-500">Total HPP</p>
          <p className="mt-1 text-sm font-bold text-stone-900">{formatRupiah(summary.totalHpp)}</p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <p className="text-[11px] text-stone-500">Total Laba Bersih</p>
          <p
            className={`mt-1 text-sm font-bold ${
              summary.totalProfit >= 0 ? 'text-emerald-800' : 'text-rose-700'
            }`}
          >
            {formatRupiah(summary.totalProfit)}
          </p>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
          <p className="text-[11px] text-stone-500">Rata-rata Margin</p>
          <p className="mt-1 text-lg font-extrabold text-emerald-800">{summary.avgMargin}%</p>
        </div>
      </div>

      {/* Header & Add Action */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-emerald-700" />
          <h3 className="text-sm font-bold text-stone-900">
            Catatan HPP Privat — {user.organization} ({myCosts.length})
          </h3>
        </div>
        {myOrders.length > 0 && (
          <button
            onClick={() => openEditorForOrder(myOrders[0].id)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-950"
          >
            <Plus className="h-3.5 w-3.5" />
            Catat / Hitung HPP
          </button>
        )}
      </div>

      {/* Calculator Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-2xl border border-emerald-300 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-stone-900">Kalkulator HPP &amp; Margin Privat</h4>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800"
            >
              Tutup
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">Pilih Pesanan</label>
            <select
              value={selectedOrderId}
              onChange={(e) => openEditorForOrder(e.target.value)}
              className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
            >
              {myOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.order_code} — {o.design_title} ({o.quantity} unit ·{' '}
                  {formatRupiah(o.agreed_price_total)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Biaya Bahan Baku (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={materialCost}
                onChange={(e) => setMaterialCost(Number(e.target.value))}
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
                step={50000}
                value={laborCost}
                onChange={(e) => setLaborCost(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Overhead, Pengeringan &amp; Kemasan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={50000}
                value={overheadCost}
                onChange={(e) => setOverheadCost(Number(e.target.value))}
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
                step={50000}
                value={revenue}
                onChange={(e) => setRevenue(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                Catatan Biaya Internal (Opsional)
              </label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Mis. biaya kiln-dry tambahan, lembur tukang..."
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-stone-50 p-3 text-center">
            <div>
              <p className="text-[10px] text-stone-500">Total HPP</p>
              <p className="text-xs font-bold text-stone-900">{formatRupiah(liveTotalCost)}</p>
            </div>
            <div>
              <p className="text-[10px] text-stone-500">Laba Bersih</p>
              <p
                className={`text-xs font-bold ${
                  liveProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatRupiah(liveProfit)}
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
            disabled={saving}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-900 py-2.5 text-xs font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Menyimpan...' : 'Simpan Catatan HPP Privat'}
          </button>
        </form>
      )}

      {/* List of Private HPP Entries */}
      <div className="space-y-3">
        {myCosts.map((c) => {
          const totalHpp = c.material_cost + c.labor_cost + c.overhead_cost;
          const netProfit = c.revenue_received - totalHpp;
          return (
            <div key={c.id} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-900">
                      {c.order_code}
                    </span>
                    {c.sync_status === 'PENDING' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                        <CloudOff className="h-3 w-3" /> Offline
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500">
                    Pendapatan: <strong>{formatRupiah(c.revenue_received)}</strong>
                  </p>
                </div>
                <span
                  className={`rounded-xl px-2.5 py-1 text-sm font-extrabold ${
                    c.net_margin_pct >= 18
                      ? 'bg-emerald-100 text-emerald-900'
                      : c.net_margin_pct >= 16
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  Margin {c.net_margin_pct}%
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-stone-50 p-2.5 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-[10px] text-stone-500">Bahan Baku</span>
                  <p className="font-semibold text-stone-800">{formatRupiah(c.material_cost)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500">Tenaga Kerja</span>
                  <p className="font-semibold text-stone-800">{formatRupiah(c.labor_cost)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500">Overhead</span>
                  <p className="font-semibold text-stone-800">{formatRupiah(c.overhead_cost)}</p>
                </div>
                <div>
                  <span className="text-[10px] text-stone-500">Laba Bersih</span>
                  <p className="font-bold text-emerald-800">{formatRupiah(netProfit)}</p>
                </div>
              </div>

              {c.notes && <p className="mt-2 text-xs text-stone-600">Catatan: {c.notes}</p>}

              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  onClick={() => openEditorForOrder(c.order_id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                >
                  <Edit3 className="h-3 w-3" /> Ubah
                </button>
                <button
                  onClick={() => handleDelete(c.id, c.order_code)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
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
