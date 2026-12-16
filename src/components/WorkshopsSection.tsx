import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Building2, CloudOff, Plus, Search } from 'lucide-react';
import { db } from '../db/database';
import { canEditWorkshop } from '../services/rbacService';
import {
  createWorkshopRecord,
  updateWorkshopRecord,
  type WorkshopPayload,
} from '../services/workshopService';
import type { PilotLocation, UserAccount, Workshop } from '../types';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  onNotify: (msg: string) => void;
}

const LOCATIONS: PilotLocation[] = ['Jepara', 'Yogyakarta', 'Bali'];

export const WorkshopsSection: React.FC<Props> = ({ user, isOffline, onNotify }) => {
  const workshops = useLiveQuery(() => db.workshops.orderBy('id').toArray(), []) ?? [];
  const orders = useLiveQuery(() => db.orders.toArray(), []) ?? [];

  const [locFilter, setLocFilter] = useState<'ALL' | PilotLocation>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Create form (Admin only)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newForm, setNewForm] = useState<WorkshopPayload>({
    name: '',
    owner_name: '',
    location: 'Jepara',
    specialty: '',
    weekly_capacity_units: 30,
    used_capacity_units: 0,
    is_active_30d: true,
  });

  // Edit form (Admin or owning Perajin)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<WorkshopPayload | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredWorkshops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = workshops.filter((w) => {
      if (locFilter !== 'ALL' && w.location !== locFilter) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.owner_name.toLowerCase().includes(q) ||
        w.specialty.toLowerCase().includes(q)
      );
    });
    // Put owning artisan's workshop first
    if (user.role === 'PERAJIN' && user.workshop_id) {
      return [...list].sort((a, b) =>
        a.id === user.workshop_id ? -1 : b.id === user.workshop_id ? 1 : a.name.localeCompare(b.name)
      );
    }
    return [...list].sort((a, b) => a.name.localeCompare(b.name));
  }, [workshops, locFilter, searchQuery, user.role, user.workshop_id]);

  const totalWeeklyCap = filteredWorkshops.reduce((s, w) => s + w.weekly_capacity_units, 0);
  const totalUsedCap = filteredWorkshops.reduce((s, w) => s + w.used_capacity_units, 0);
  const activeCount = filteredWorkshops.filter((w) => w.is_active_30d).length;

  const startEdit = (w: Workshop) => {
    setFormError(null);
    setEditingId(w.id);
    setEditForm({
      name: w.name,
      owner_name: w.owner_name,
      location: w.location,
      specialty: w.specialty,
      weekly_capacity_units: w.weekly_capacity_units,
      used_capacity_units: w.used_capacity_units,
      is_active_30d: w.is_active_30d,
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const res = await createWorkshopRecord(newForm, user, isOffline);
      setShowCreateForm(false);
      setNewForm({
        name: '',
        owner_name: '',
        location: 'Jepara',
        specialty: '',
        weekly_capacity_units: 30,
        used_capacity_units: 0,
        is_active_30d: true,
      });
      onNotify(
        res.synced
          ? `Bengkel ${res.item.name} berhasil didaftarkan.`
          : `Bengkel ${res.item.name} disimpan di perangkat (menunggu sinkronisasi).`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mendaftarkan bengkel.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (w: Workshop) => {
    if (!editForm) return;
    setFormError(null);
    setSaving(true);
    try {
      const res = await updateWorkshopRecord(w, editForm, user, isOffline);
      setEditingId(null);
      setEditForm(null);
      onNotify(
        res.synced
          ? `Profil & kapasitas ${res.item.name} diperbarui.`
          : `Perubahan ${res.item.name} disimpan di perangkat (menunggu sinkronisasi).`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan bengkel.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-stone-200 bg-white p-3">
          <p className="text-[11px] text-stone-500">Bengkel Aktif</p>
          <p className="mt-0.5 text-lg font-bold text-stone-900">
            {activeCount}/{filteredWorkshops.length}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-3">
          <p className="text-[11px] text-stone-500">Total Kapasitas</p>
          <p className="mt-0.5 text-lg font-bold text-stone-900">{totalWeeklyCap} unit/mgg</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-3">
          <p className="text-[11px] text-stone-500">Sisa Slot Tersedia</p>
          <p className="mt-0.5 text-lg font-bold text-emerald-800">
            {Math.max(0, totalWeeklyCap - totalUsedCap)} unit/mgg
          </p>
        </div>
      </div>

      {/* Filter, Search & Admin Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', ...LOCATIONS] as const).map((loc) => (
            <button
              key={loc}
              onClick={() => setLocFilter(loc)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                locFilter === loc
                  ? 'bg-emerald-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {loc === 'ALL' ? 'Semua Sentra' : loc}
            </button>
          ))}
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bengkel / keahlian..."
              className="w-full rounded-lg border border-stone-300 py-1.5 pr-2.5 pl-8 text-xs focus:border-emerald-700 focus:outline-none"
            />
          </div>
          {user.role === 'ADMIN' && (
            <button
              onClick={() => {
                setShowCreateForm((v) => !v);
                setFormError(null);
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-950"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Bengkel
            </button>
          )}
        </div>
      </div>

      {formError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
          {formError}
        </div>
      )}

      {/* Admin Create Workshop Form */}
      {showCreateForm && user.role === 'ADMIN' && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-2xl border border-emerald-300 bg-white p-4 shadow-xs"
        >
          <h3 className="text-sm font-bold text-stone-900">Daftarkan Bengkel Baru</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-stone-700">Nama Bengkel</label>
              <input
                required
                value={newForm.name}
                onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                placeholder="Contoh: Sanggar Jati Mulyo"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Nama Pemilik</label>
              <input
                required
                value={newForm.owner_name}
                onChange={(e) => setNewForm({ ...newForm, owner_name: e.target.value })}
                placeholder="Contoh: Pak Sutrisno"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">Wilayah Sentra</label>
              <select
                value={newForm.location}
                onChange={(e) =>
                  setNewForm({ ...newForm, location: e.target.value as PilotLocation })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Kapasitas Mingguan (Unit)
              </label>
              <input
                type="number"
                min={1}
                required
                value={newForm.weekly_capacity_units}
                onChange={(e) =>
                  setNewForm({ ...newForm, weekly_capacity_units: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                Spesialisasi Produk &amp; Bahan
              </label>
              <input
                required
                value={newForm.specialty}
                onChange={(e) => setNewForm({ ...newForm, specialty: e.target.value })}
                placeholder="Contoh: Kursi & Meja Kayu Jati Solid"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-semibold text-stone-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Bengkel'}
            </button>
          </div>
        </form>
      )}

      {/* Workshop Cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        {filteredWorkshops.map((w) => {
          const isMine = user.role === 'PERAJIN' && user.workshop_id === w.id;
          const editable = canEditWorkshop(user, w);
          const isEditing = editingId === w.id && editForm !== null;
          const utilPct =
            w.weekly_capacity_units > 0
              ? Math.round((w.used_capacity_units / w.weekly_capacity_units) * 100)
              : 0;
          const activeOrderCount = orders.filter(
            (o) =>
              o.primary_workshop_id === w.id &&
              !['TERKIRIM', 'DITOLAK'].includes(o.status)
          ).length;

          return (
            <div
              key={w.id}
              className={`rounded-2xl border bg-white p-4 shadow-2xs ${
                isMine ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-stone-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isMine && (
                      <span className="rounded-md bg-emerald-900 px-2 py-0.5 text-[10px] font-bold text-white">
                        Bengkel Anda
                      </span>
                    )}
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                      {w.location}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        w.is_active_30d
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      {w.is_active_30d ? 'Aktif' : 'Non-Aktif'}
                    </span>
                    {w.sync_status === 'PENDING' && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                        <CloudOff className="h-2.5 w-2.5" /> Offline
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-stone-900">
                    <Building2 className="h-4 w-4 text-emerald-800" />
                    {w.name}
                  </h3>
                  <p className="text-xs text-stone-500">
                    Pemilik: {w.owner_name} · {w.specialty}
                  </p>
                </div>
                {editable && !isEditing && (
                  <button
                    onClick={() => startEdit(w)}
                    className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50"
                  >
                    Ubah Profil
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
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-stone-500">
                    <span>
                      Sisa slot:{' '}
                      <strong className="text-stone-800">
                        {Math.max(0, w.weekly_capacity_units - w.used_capacity_units)} unit/mgg
                      </strong>
                    </span>
                    <span>{activeOrderCount} pesanan berjalan</span>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="text-[11px] font-semibold text-stone-700">
                        Nama Bengkel
                      </label>
                      <input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-stone-700">Pemilik</label>
                      <input
                        value={editForm.owner_name}
                        onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })}
                        className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-semibold text-stone-700">
                        Spesialisasi
                      </label>
                      <input
                        value={editForm.specialty}
                        onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value })}
                        className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-stone-700">
                        Kapasitas/Minggu
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={editForm.weekly_capacity_units}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            weekly_capacity_units: Number(e.target.value),
                          })
                        }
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
                        value={editForm.used_capacity_units}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            used_capacity_units: Number(e.target.value),
                          })
                        }
                        className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-stone-700">
                    <input
                      type="checkbox"
                      checked={editForm.is_active_30d}
                      onChange={(e) =>
                        setEditForm({ ...editForm, is_active_30d: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-emerald-700"
                    />
                    Status Bengkel Aktif
                  </label>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditForm(null);
                      }}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveEdit(w)}
                      className="rounded-lg bg-emerald-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-950 disabled:opacity-60"
                    >
                      {saving ? 'Menyimpan...' : 'Simpan'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
