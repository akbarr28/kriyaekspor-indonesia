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
    if (user.role === 'PERAJIN' && user.workshop_id) {
      return [...list].sort((a, b) =>
        a.id === user.workshop_id
          ? -1
          : b.id === user.workshop_id
          ? 1
          : a.name.localeCompare(b.name)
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
      <div className="grid grid-cols-3 gap-3">
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
            Bengkel Aktif
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#454436]">
            {activeCount}/{filteredWorkshops.length}
          </p>
        </div>
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
            Kapasitas / Mgg
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#454436]">
            {totalWeeklyCap} <span className="text-xs font-medium text-[#7B7865]">unit</span>
          </p>
        </div>
        <div className="sketch-card p-3.5">
          <p className="font-mono text-[10px] font-bold tracking-wider text-[#7B7865] uppercase">
            Sisa Slot
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[#C47457]">
            {Math.max(0, totalWeeklyCap - totalUsedCap)}{' '}
            <span className="text-xs font-medium text-[#7B7865]">unit</span>
          </p>
        </div>
      </div>

      {/* Filter, Search & Admin Add Button */}
      <div className="sketch-card-flat flex flex-wrap items-center justify-between gap-2.5 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', ...LOCATIONS] as const).map((loc) => (
            <button
              key={loc}
              onClick={() => setLocFilter(loc)}
              className={`rounded-full border-[1.5px] px-3 py-1 text-xs font-bold transition ${
                locFilter === loc
                  ? 'border-[#605F4B] bg-[#605F4B] text-[#F9F4EA]'
                  : 'border-[#605F4B]/25 bg-[#FFFDF9] text-[#605F4B] hover:border-[#605F4B]'
              }`}
            >
              {loc === 'ALL' ? 'Semua Sentra' : loc}
            </button>
          ))}
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-initial">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7B7865]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari bengkel / keahlian..."
              className="sketch-input py-1.5 pr-3 pl-8 text-xs"
            />
          </div>
          {user.role === 'ADMIN' && (
            <button
              onClick={() => {
                setShowCreateForm((v) => !v);
                setFormError(null);
              }}
              className="btn-coral shrink-0 px-3.5 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Bengkel
            </button>
          )}
        </div>
      </div>

      {formError && (
        <div className="rounded-xl border-[1.5px] border-[#C47457] bg-[#F6E6DF] px-3.5 py-2.5 text-xs font-semibold text-[#454436]">
          {formError}
        </div>
      )}

      {/* Admin Create Workshop Form */}
      {showCreateForm && user.role === 'ADMIN' && (
        <form onSubmit={handleCreate} className="sketch-card space-y-4 p-5">
          <div>
            <p className="editorial-kicker">REGISTRASI BENGKEL SENTRA</p>
            <h3 className="font-display text-base font-bold text-[#454436]">
              Daftarkan Bengkel Baru
            </h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                Nama Bengkel
              </label>
              <input
                required
                value={newForm.name}
                onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                placeholder="Contoh: Sanggar Jati Mulyo"
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                Nama Pemilik
              </label>
              <input
                required
                value={newForm.owner_name}
                onChange={(e) => setNewForm({ ...newForm, owner_name: e.target.value })}
                placeholder="Contoh: Pak Sutrisno"
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                Wilayah Sentra
              </label>
              <select
                value={newForm.location}
                onChange={(e) =>
                  setNewForm({ ...newForm, location: e.target.value as PilotLocation })
                }
                className="sketch-input mt-1 px-3 py-2 text-xs"
              >
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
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
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                Spesialisasi Produk &amp; Bahan
              </label>
              <input
                required
                value={newForm.specialty}
                onChange={(e) => setNewForm({ ...newForm, specialty: e.target.value })}
                placeholder="Contoh: Kursi & Meja Kayu Jati Solid"
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="btn-outline px-4 py-2 text-xs"
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className="btn-coral px-5 py-2 text-xs">
              {saving ? 'Menyimpan...' : 'Simpan Bengkel'}
            </button>
          </div>
        </form>
      )}

      {/* Workshop Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2">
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
              o.primary_workshop_id === w.id && !['TERKIRIM', 'DITOLAK'].includes(o.status)
          ).length;

          return (
            <div
              key={w.id}
              className={`rounded-[14px] border-[1.5px] border-[#605F4B] bg-[#FFFDF9] p-4 ${
                isMine ? 'shadow-[4px_4px_0_#C47457]' : 'shadow-[3px_3px_0_#CDAD85]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isMine && (
                      <span className="rounded-full border border-[#605F4B] bg-[#C47457] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#F9F4EA] uppercase">
                        Bengkel Anda
                      </span>
                    )}
                    <span className="rounded-full border border-[#605F4B]/30 bg-[#F3ECDF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#454436] uppercase">
                      {w.location}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        w.is_active_30d
                          ? 'border-[#5B634B] bg-[#ECEDE5] text-[#454436]'
                          : 'border-[#605F4B]/30 bg-[#F3ECDF] text-[#7B7865]'
                      }`}
                    >
                      {w.is_active_30d ? 'Aktif' : 'Non-Aktif'}
                    </span>
                    {w.sync_status === 'PENDING' && (
                      <span className="inline-flex items-center gap-0.5 rounded-full border border-[#605F4B] bg-[#F6E6DF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#454436]">
                        <CloudOff className="h-2.5 w-2.5 text-[#C47457]" /> Offline
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 flex items-center gap-1.5 font-display text-base font-bold text-[#454436]">
                    <Building2 className="h-4 w-4 text-[#C47457]" />
                    {w.name}
                  </h3>
                  <p className="text-xs text-[#605F4B]">
                    Pemilik: <strong className="text-[#454436]">{w.owner_name}</strong> ·{' '}
                    {w.specialty}
                  </p>
                </div>
                {editable && !isEditing && (
                  <button
                    onClick={() => startEdit(w)}
                    className="btn-outline shrink-0 px-3 py-1 text-[11px]"
                  >
                    Ubah Profil
                  </button>
                )}
              </div>

              {!isEditing ? (
                <div className="mt-3.5 border-t border-dashed border-[#605F4B]/20 pt-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#605F4B]">Utilisasi Mingguan</span>
                    <span className="font-mono font-bold text-[#454436]">
                      {w.used_capacity_units}/{w.weekly_capacity_units} unit ({utilPct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full border border-[#605F4B] bg-[#F3ECDF]">
                    <div
                      className={`h-full transition-all ${
                        utilPct >= 90
                          ? 'bg-[#C47457]'
                          : utilPct >= 75
                          ? 'bg-[#B68036]'
                          : 'bg-[#605F4B]'
                      }`}
                      style={{ width: `${Math.min(100, utilPct)}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#605F4B]">
                    <span>
                      Sisa slot:{' '}
                      <strong className="font-mono text-[#454436]">
                        {Math.max(0, w.weekly_capacity_units - w.used_capacity_units)} unit/mgg
                      </strong>
                    </span>
                    <span className="font-mono">{activeOrderCount} pesanan berjalan</span>
                  </div>
                </div>
              ) : (
                <div className="sketch-card-paper mt-3 space-y-2.5 p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
                        Nama Bengkel
                      </label>
                      <input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
                        Pemilik
                      </label>
                      <input
                        value={editForm.owner_name}
                        onChange={(e) => setEditForm({ ...editForm, owner_name: e.target.value })}
                        className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
                        Spesialisasi
                      </label>
                      <input
                        value={editForm.specialty}
                        onChange={(e) => setEditForm({ ...editForm, specialty: e.target.value })}
                        className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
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
                        className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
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
                        className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#454436]">
                    <input
                      type="checkbox"
                      checked={editForm.is_active_30d}
                      onChange={(e) =>
                        setEditForm({ ...editForm, is_active_30d: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#C47457]"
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
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSaveEdit(w)}
                      className="btn-coral px-4 py-1.5 text-xs"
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
