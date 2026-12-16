import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Ban,
  Check,
  Edit3,
  Eye,
  KeyRound,
  Lock,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  createDesignRecord,
  decideDesignGrant,
  type DesignFormInput,
  logDesignBlueprintAccess,
  requestDesignAccess,
  updateDesignRecord,
} from '../services/designService';
import { canRequestDesignAccess, canViewFullDesignBlueprint } from '../services/rbacService';
import type { Design, DesignAccessGrant, PilotLocation, UserAccount } from '../types';
import { WatermarkBlueprintCanvas } from './WatermarkBlueprintCanvas';

interface Props {
  user: UserAccount;
  onNotify: (msg: string) => void;
}

const CATEGORIES: Design['category'][] = [
  'Kursi Jati',
  'Lampu Rotan',
  'Meja Suar',
  'Set Ruang Makan',
];
const LOCATIONS: PilotLocation[] = ['Jepara', 'Yogyakarta', 'Bali'];

const EMPTY_FORM: DesignFormInput = {
  title: '',
  category: 'Kursi Jati',
  location_origin: 'Jepara',
  public_summary: '',
  dimensions_public: '',
  access_level: 'RESTRICTED',
  thumbnailFile: null,
  blueprintFile: null,
  blueprint_specs: {
    wood_grade: '',
    moisture_max_pct: 12,
    joinery_detail: '',
    finish_coat: '',
    tolerance_mm: 1.5,
    cad_filename: '',
    secret_notes: '',
  },
};

export const DesignCatalogView: React.FC<Props> = ({ user, onNotify }) => {
  const designs = useLiveQuery(() => db.designs.orderBy('created_at').reverse().toArray(), []) ?? [];
  const grants =
    useLiveQuery(() => db.design_access_grants.orderBy('created_at').reverse().toArray(), []) ?? [];

  const [requestingDesignId, setRequestingDesignId] = useState<string | null>(null);
  const [purposeInput, setPurposeInput] = useState('');
  const [activeBlueprint, setActiveBlueprint] = useState<{
    design: Design;
    watermarkCode: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | Design['category']>('ALL');
  const [locFilter, setLocFilter] = useState<'ALL' | PilotLocation>('ALL');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Designer Create / Edit Form state (US-02)
  const [showDesignForm, setShowDesignForm] = useState(false);
  const [editingDesignId, setEditingDesignId] = useState<string | null>(null);
  const [formState, setFormState] = useState<DesignFormInput>(EMPTY_FORM);
  const [savingDesign, setSavingDesign] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const ownedDesignIds = useMemo(
    () => new Set(designs.filter((d) => d.designer_id === user.id).map((d) => d.id)),
    [designs, user.id]
  );

  const pendingForDesigner = grants.filter(
    (g) => g.status === 'REQUESTED' && ownedDesignIds.has(g.design_id)
  );
  const activeGrantsForDesigner = grants.filter(
    (g) => g.status === 'APPROVED' && ownedDesignIds.has(g.design_id)
  );

  const filteredDesigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return designs.filter((d) => {
      if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;
      if (locFilter !== 'ALL' && d.location_origin !== locFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.designer_name.toLowerCase().includes(q) ||
        d.public_summary.toLowerCase().includes(q)
      );
    });
  }, [designs, searchQuery, categoryFilter, locFilter]);

  const openCreateForm = () => {
    setFormError(null);
    setEditingDesignId(null);
    setFormState({
      ...EMPTY_FORM,
      location_origin: user.location,
    });
    setShowDesignForm(true);
  };

  const openEditForm = (d: Design) => {
    setFormError(null);
    setEditingDesignId(d.id);
    setFormState({
      title: d.title,
      category: d.category,
      location_origin: d.location_origin,
      public_summary: d.public_summary,
      dimensions_public: d.dimensions_public,
      access_level: d.access_level,
      thumbnail_url: d.thumbnail_url,
      blueprint_url: d.blueprint_url,
      thumbnailFile: null,
      blueprintFile: null,
      blueprint_specs: { ...d.blueprint_specs },
    });
    setShowDesignForm(true);
  };

  const handleSaveDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavingDesign(true);
    try {
      if (editingDesignId) {
        const updated = await updateDesignRecord(editingDesignId, formState);
        onNotify(`Desain "${updated.title}" berhasil diperbarui.`);
      } else {
        const created = await createDesignRecord(formState);
        onNotify(`Desain baru "${created.title}" berhasil diunggah ke katalog.`);
      }
      setShowDesignForm(false);
      setEditingDesignId(null);
      setFormState(EMPTY_FORM);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan desain.');
    } finally {
      setSavingDesign(false);
    }
  };

  const handleRequestAccess = async (design: Design) => {
    if (!purposeInput.trim()) {
      onNotify('Tuliskan tujuan penggunaan desain terlebih dahulu.');
      return;
    }
    setActionBusyId(design.id);
    try {
      const grant = await requestDesignAccess(design.id, purposeInput.trim());
      setRequestingDesignId(null);
      setPurposeInput('');
      onNotify(`Permintaan izin (${grant.watermark_code}) dikirim ke ${design.designer_name}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengirim permintaan izin.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDecideGrant = async (
    grant: DesignAccessGrant,
    decision: 'APPROVED' | 'REJECTED' | 'REVOKED'
  ) => {
    setActionBusyId(grant.id);
    try {
      await decideDesignGrant(grant.id, decision);
      if (decision === 'APPROVED') {
        onNotify(`Izin akses disetujui (${grant.watermark_code}).`);
      } else if (decision === 'REJECTED') {
        onNotify(`Permintaan akses dari ${grant.requester_name} ditolak.`);
      } else {
        onNotify(`Izin akses ${grant.requester_name} (${grant.watermark_code}) telah dicabut.`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses keputusan izin.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOpenBlueprint = async (design: Design, wmCode: string) => {
    await logDesignBlueprintAccess(design.id, 'VIEW', wmCode);
    setActiveBlueprint({ design, watermarkCode: wmCode });
  };

  return (
    <div className="space-y-5">
      {/* Header & Designer Upload Action */}
      <div className="sketch-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-start gap-3 text-xs text-[#605F4B]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="editorial-kicker">PERLINDUNGAN HAK CIPTA DESAIN</p>
            <p className="mt-0.5 leading-relaxed text-[#605F4B]">
              Metadata katalog dapat dilihat seluruh mitra. Berkas blueprint penuh berstatus{' '}
              <strong className="text-[#454436]">Terbatas</strong> memerlukan persetujuan Desainer
              dan dibubuhi watermark identitas pengunduh.
            </p>
          </div>
        </div>
        {user.role === 'DESAINER' && (
          <button onClick={openCreateForm} className="btn-coral shrink-0 px-4 py-2 text-xs">
            <Plus className="h-4 w-4" />
            Unggah Desain Baru
          </button>
        )}
      </div>

      {/* Designer Upload / Edit Form (US-02) */}
      {showDesignForm && user.role === 'DESAINER' && (
        <form onSubmit={handleSaveDesign} className="sketch-card space-y-4 p-5">
          <div className="flex items-center justify-between border-b border-dashed border-[#605F4B]/25 pb-3">
            <div>
              <p className="editorial-kicker">KATALOG 2-TINGKAT</p>
              <h3 className="font-display text-base font-bold text-[#454436]">
                {editingDesignId ? 'Ubah Desain Katalog' : 'Unggah Desain Baru'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowDesignForm(false)}
              className="btn-outline px-3 py-1 text-xs"
            >
              Tutup
            </button>
          </div>

          {formError && (
            <div className="rounded-xl border-[1.5px] border-[#C47457] bg-[#F6E6DF] px-3.5 py-2.5 text-xs font-semibold text-[#454436]">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Judul Desain
              </label>
              <input
                required
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder="Contoh: Kursi Lounge Jati Minimalis"
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Kategori
              </label>
              <select
                value={formState.category}
                onChange={(e) =>
                  setFormState({ ...formState, category: e.target.value as Design['category'] })
                }
                className="sketch-input mt-1 px-3 py-2 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Sentra Asal
              </label>
              <select
                value={formState.location_origin}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    location_origin: e.target.value as PilotLocation,
                  })
                }
                className="sketch-input mt-1 px-3 py-2 text-xs"
              >
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Dimensi Publik (P × L × T)
              </label>
              <input
                required
                value={formState.dimensions_public}
                onChange={(e) => setFormState({ ...formState, dimensions_public: e.target.value })}
                placeholder="Contoh: 60 × 58 × 82 cm"
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Level Akses Berkas
              </label>
              <select
                value={formState.access_level}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    access_level: e.target.value as 'RESTRICTED' | 'OPEN',
                  })
                }
                className="sketch-input mt-1 px-3 py-2 text-xs"
              >
                <option value="RESTRICTED">Terbatas — Perlu Izin Desainer</option>
                <option value="OPEN">Terbuka — Dapat Diakses Seluruh Mitra</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Ringkasan Publik (Terlihat di Katalog)
              </label>
              <textarea
                required
                rows={2}
                value={formState.public_summary}
                onChange={(e) => setFormState({ ...formState, public_summary: e.target.value })}
                placeholder="Deskripsi singkat produk untuk pembeli & perajin..."
                className="sketch-input mt-1 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* File Uploads: Public Thumbnail + Restricted Blueprint */}
          <div className="sketch-card-paper grid gap-3 p-3.5 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                Foto Thumbnail Publik (JPG/PNG)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-[#605F4B] bg-[#FFFDF9] px-3 py-2.5 text-xs font-bold text-[#454436] transition hover:border-[#C47457] hover:text-[#C47457]">
                <Upload className="h-3.5 w-3.5 text-[#C47457]" />
                <span className="truncate">
                  {formState.thumbnailFile
                    ? formState.thumbnailFile.name
                    : formState.thumbnail_url
                    ? 'Ganti Foto Thumbnail'
                    : 'Pilih Foto Thumbnail'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    setFormState({ ...formState, thumbnailFile: e.target.files?.[0] ?? null })
                  }
                />
              </label>
            </div>

            <div>
              <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                Berkas Blueprint Penuh (Terproteksi)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-[#605F4B] bg-[#FFFDF9] px-3 py-2.5 text-xs font-bold text-[#454436] transition hover:border-[#C47457] hover:text-[#C47457]">
                <Upload className="h-3.5 w-3.5 text-[#C47457]" />
                <span className="truncate">
                  {formState.blueprintFile
                    ? formState.blueprintFile.name
                    : formState.blueprint_url
                    ? 'Ganti Berkas Blueprint'
                    : 'Pilih Gambar / PDF Blueprint'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) =>
                    setFormState({ ...formState, blueprintFile: e.target.files?.[0] ?? null })
                  }
                />
              </label>
            </div>
          </div>

          {/* Technical Blueprint Specs (Tier 2) */}
          <div className="sketch-card-flat space-y-3 p-3.5">
            <p className="font-display text-xs font-bold text-[#454436]">
              Spesifikasi Teknis Blueprint (Hanya Terbuka Setelah Izin Disetujui)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="font-mono text-[10px] font-bold text-[#605F4B] uppercase">
                  Mutu Bahan
                </label>
                <input
                  value={formState.blueprint_specs.wood_grade}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: { ...formState.blueprint_specs, wood_grade: e.target.value },
                    })
                  }
                  placeholder="Contoh: Jati Grade A Kiln-Dried"
                  className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] font-bold text-[#605F4B] uppercase">
                  Batas Kadar Air Maks (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={formState.blueprint_specs.moisture_max_pct}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: {
                        ...formState.blueprint_specs,
                        moisture_max_pct: Number(e.target.value),
                      },
                    })
                  }
                  className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] font-bold text-[#605F4B] uppercase">
                  Detail Sambungan
                </label>
                <input
                  value={formState.blueprint_specs.joinery_detail}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: {
                        ...formState.blueprint_specs,
                        joinery_detail: e.target.value,
                      },
                    })
                  }
                  placeholder="Contoh: Mortise & Tenon 18mm"
                  className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] font-bold text-[#605F4B] uppercase">
                  Finishing
                </label>
                <input
                  value={formState.blueprint_specs.finish_coat}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: {
                        ...formState.blueprint_specs,
                        finish_coat: e.target.value,
                      },
                    })
                  }
                  placeholder="Contoh: Water-based Matte Teak Oil"
                  className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] font-bold text-[#605F4B] uppercase">
                  Toleransi (mm)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={formState.blueprint_specs.tolerance_mm}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: {
                        ...formState.blueprint_specs,
                        tolerance_mm: Number(e.target.value),
                      },
                    })
                  }
                  className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="font-mono text-[10px] font-bold text-[#605F4B] uppercase">
                  Catatan Produksi
                </label>
                <input
                  value={formState.blueprint_specs.secret_notes}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: {
                        ...formState.blueprint_specs,
                        secret_notes: e.target.value,
                      },
                    })
                  }
                  placeholder="Catatan jig, sudut lengkung, dll."
                  className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDesignForm(false)}
              className="btn-outline px-4 py-2 text-xs"
            >
              Batal
            </button>
            <button type="submit" disabled={savingDesign} className="btn-coral px-5 py-2 text-xs">
              {savingDesign
                ? 'Mengunggah...'
                : editingDesignId
                ? 'Simpan Perubahan'
                : 'Publikasikan Desain'}
            </button>
          </div>
        </form>
      )}

      {/* Designer Approval Queue */}
      {user.role === 'DESAINER' && (
        <div className="sketch-card-flat p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-[#454436]">
            <KeyRound className="h-4 w-4 text-[#C47457]" />
            Permintaan Izin Akses Berkas ({pendingForDesigner.length})
          </h3>
          {pendingForDesigner.length === 0 ? (
            <p className="mt-1.5 text-xs text-[#7B7865]">
              Belum ada permintaan akses berkas desain yang menunggu persetujuan.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {pendingForDesigner.map((g) => {
                const d = designs.find((x) => x.id === g.design_id);
                return (
                  <div
                    key={g.id}
                    className="flex flex-col gap-2.5 rounded-xl border-[1.5px] border-[#605F4B] bg-[#F3ECDF] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="text-xs">
                      <p className="font-bold text-[#454436]">
                        {g.requester_name}{' '}
                        <span className="rounded-full border border-[#605F4B] bg-[#FFFDF9] px-2 py-0.5 font-mono text-[10px] font-bold">
                          {g.requester_role}
                        </span>
                      </p>
                      <p className="mt-1 text-[#605F4B]">
                        Desain: <strong>{d?.title}</strong> · Watermark:{' '}
                        <code className="font-mono text-[#C47457]">{g.watermark_code}</code>
                      </p>
                      <p className="text-[#7B7865]">Tujuan: {g.purpose}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        disabled={actionBusyId === g.id}
                        onClick={() => handleDecideGrant(g, 'APPROVED')}
                        className="btn-coral px-3.5 py-2 text-xs"
                      >
                        <Check className="h-3.5 w-3.5" /> Setujui
                      </button>
                      <button
                        disabled={actionBusyId === g.id}
                        onClick={() => handleDecideGrant(g, 'REJECTED')}
                        className="btn-outline px-3.5 py-2 text-xs"
                      >
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeGrantsForDesigner.length > 0 && (
            <div className="mt-4 border-t border-dashed border-[#605F4B]/25 pt-3.5">
              <h4 className="font-mono text-[11px] font-bold tracking-wider text-[#454436] uppercase">
                Izin Akses Aktif ({activeGrantsForDesigner.length})
              </h4>
              <div className="mt-2 space-y-2">
                {activeGrantsForDesigner.map((g) => {
                  const d = designs.find((x) => x.id === g.design_id);
                  return (
                    <div
                      key={g.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#605F4B]/20 bg-[#FFFDF9] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#454436]">{g.requester_name}</span>
                        <span className="text-[#7B7865]">
                          {' '}
                          · {d?.title} · <code className="text-[#C47457]">{g.watermark_code}</code>
                        </span>
                      </div>
                      <button
                        disabled={actionBusyId === g.id}
                        onClick={() => handleDecideGrant(g, 'REVOKED')}
                        className="btn-outline px-3 py-1 text-[11px]"
                      >
                        <Ban className="h-3 w-3" /> Cabut Izin
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="sketch-card-flat flex flex-wrap items-center justify-between gap-2.5 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7B7865]" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul desain atau desainer..."
            className="sketch-input py-2 pr-3 pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | Design['category'])}
            className="sketch-input w-auto px-3 py-2 text-xs font-semibold"
          >
            <option value="ALL">Semua Kategori</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={locFilter}
            onChange={(e) => setLocFilter(e.target.value as 'ALL' | PilotLocation)}
            className="sketch-input w-auto px-3 py-2 text-xs font-semibold"
          >
            <option value="ALL">Semua Sentra</option>
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Design Catalog Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {filteredDesigns.map((design) => {
          const access = canViewFullDesignBlueprint(user, design, grants);
          const isOwner = user.role === 'DESAINER' && design.designer_id === user.id;
          const myPending = grants.find(
            (g) => g.design_id === design.id && g.requester_id === user.id && g.status === 'REQUESTED'
          );
          const myRejected = grants.find(
            (g) => g.design_id === design.id && g.requester_id === user.id && g.status === 'REJECTED'
          );

          return (
            <div
              key={design.id}
              className="sketch-card sketch-interactive flex flex-col justify-between overflow-hidden p-4"
            >
              <div>
                <div className="sketch-dot-bg relative mb-3.5 flex h-40 flex-col items-center justify-center overflow-hidden rounded-xl border-[1.5px] border-[#605F4B] bg-[#F3ECDF] text-center">
                  {design.thumbnail_url ? (
                    <img
                      src={design.thumbnail_url}
                      alt={design.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="p-3 text-[#605F4B]">
                      <Palette className="mx-auto h-7 w-7 text-[#C47457]" />
                      <p className="mt-1.5 font-display text-xs font-bold text-[#454436]">
                        {design.category}
                      </p>
                      <p className="font-mono text-[10px] text-[#7B7865]">
                        {design.dimensions_public}
                      </p>
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-[#605F4B] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      design.access_level === 'RESTRICTED'
                        ? 'bg-[#605F4B] text-[#C47457]'
                        : 'bg-[#FFFDF9] text-[#454436]'
                    }`}
                  >
                    {design.access_level === 'RESTRICTED' ? (
                      <>
                        <Lock className="h-3 w-3" /> Terbatas
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3 w-3" /> Terbuka
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-bold tracking-wider text-[#C47457] uppercase">
                      {design.category} · {design.location_origin}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-bold text-[#454436]">
                      {design.title}
                    </h3>
                    <p className="text-[11px] text-[#7B7865]">
                      {design.designer_name} · {design.dimensions_public}
                    </p>
                  </div>
                  {isOwner && (
                    <button
                      onClick={() => openEditForm(design)}
                      className="btn-outline shrink-0 px-2.5 py-1 text-[11px]"
                    >
                      <Edit3 className="h-3 w-3" /> Ubah
                    </button>
                  )}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#605F4B]">
                  {design.public_summary}
                </p>
              </div>

              <div className="mt-4 border-t border-dashed border-[#605F4B]/25 pt-3.5">
                {access.allowed ? (
                  <div className="space-y-2.5">
                    <p className="font-mono text-[11px] font-bold text-[#5B634B]">
                      ✓ {access.reason}
                    </p>
                    <button
                      onClick={() =>
                        handleOpenBlueprint(
                          design,
                          access.grant?.watermark_code ?? `WM-OWNER-${design.id.toUpperCase()}`
                        )
                      }
                      className="btn-coral w-full py-2.5 text-xs"
                    >
                      <Eye className="h-4 w-4" />
                      Buka Blueprint Ber-Watermark
                    </button>
                  </div>
                ) : myPending ? (
                  <div className="rounded-xl border-[1.5px] border-[#605F4B] bg-[#F7EFE1] px-3 py-2.5 text-xs text-[#454436]">
                    Menunggu persetujuan Desainer ({design.designer_name}) · Kode:{' '}
                    <code className="font-mono font-bold text-[#C47457]">
                      {myPending.watermark_code}
                    </code>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-medium text-[#605F4B]">
                      <Lock className="mr-1 inline h-3 w-3 text-[#C47457]" />
                      Berkas teknis penuh terkunci.
                      {myRejected && ' (Permintaan sebelumnya ditolak)'}
                    </p>
                    {canRequestDesignAccess(user) ? (
                      requestingDesignId === design.id ? (
                        <div className="space-y-2">
                          <input
                            value={purposeInput}
                            onChange={(e) => setPurposeInput(e.target.value)}
                            placeholder="Tuliskan tujuan penggunaan desain..."
                            className="sketch-input px-3 py-2 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              disabled={actionBusyId === design.id}
                              onClick={() => handleRequestAccess(design)}
                              className="btn-coral flex-1 py-2 text-xs"
                            >
                              Kirim Permintaan
                            </button>
                            <button
                              onClick={() => setRequestingDesignId(null)}
                              className="btn-outline px-3.5 py-2 text-xs"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setRequestingDesignId(design.id)}
                          className="btn-outline w-full py-2.5 text-xs"
                        >
                          <KeyRound className="h-4 w-4" />
                          Ajukan Izin Akses Berkas Penuh
                        </button>
                      )
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {activeBlueprint && (
        <WatermarkBlueprintCanvas
          design={activeBlueprint.design}
          user={user}
          watermarkCode={activeBlueprint.watermarkCode}
          onClose={() => setActiveBlueprint(null)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
