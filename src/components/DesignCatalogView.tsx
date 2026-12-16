import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  Edit3,
  Eye,
  KeyRound,
  Lock,
  Palette,
  Plus,
  ShieldCheck,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { generateUuid } from '../services/cryptoService';
import {
  createDesignRecord,
  type DesignFormInput,
  updateDesignRecord,
} from '../services/designService';
import { canViewFullDesignBlueprint } from '../services/rbacService';
import { recordAuditLog } from '../services/syncService';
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

  // Designer Create / Edit Form state (US-02)
  const [showDesignForm, setShowDesignForm] = useState(false);
  const [editingDesignId, setEditingDesignId] = useState<string | null>(null);
  const [formState, setFormState] = useState<DesignFormInput>(EMPTY_FORM);
  const [savingDesign, setSavingDesign] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const pendingForDesigner = grants.filter((g) => g.status === 'REQUESTED');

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
    const id = generateUuid();
    const now = new Date().toISOString();
    const wmCode = `WM-${design.location_origin.slice(0, 3).toUpperCase()}-${Math.floor(
      100 + Math.random() * 899
    )}`;

    await db.design_access_grants.add({
      id,
      design_id: design.id,
      requester_id: user.id,
      requester_name: `${user.name} (${user.organization})`,
      requester_role: user.role,
      purpose: purposeInput.trim() || 'Evaluasi produksi pesanan ekspor',
      status: 'REQUESTED',
      watermark_code: wmCode,
      created_at: now,
      updated_at: now,
    });

    await recordAuditLog({
      user,
      action: 'REQUEST_DESIGN_ACCESS',
      target_entity: 'designs',
      target_id: design.id,
      summary: `Mengajukan izin akses berkas penuh untuk ${design.title}.`,
    });

    setRequestingDesignId(null);
    setPurposeInput('');
    onNotify(`Permintaan akses dikirim ke Desainer (${design.designer_name}).`);
  };

  const handleDecideGrant = async (grant: DesignAccessGrant, decision: 'APPROVED' | 'REJECTED') => {
    const now = new Date().toISOString();
    await db.design_access_grants.update(grant.id, {
      status: decision,
      approved_by: user.name,
      expires_at: decision === 'APPROVED' ? '2027-06-30' : undefined,
      updated_at: now,
    });

    await recordAuditLog({
      user,
      action: decision === 'APPROVED' ? 'APPROVE_DESIGN_GRANT' : 'REJECT_DESIGN_GRANT',
      target_entity: 'designs',
      target_id: grant.design_id,
      summary: `${
        decision === 'APPROVED' ? 'Menyetujui' : 'Menolak'
      } akses berkas penuh untuk ${grant.requester_name} (${grant.watermark_code}).`,
    });

    onNotify(
      decision === 'APPROVED'
        ? `Izin akses disetujui (${grant.watermark_code}).`
        : `Permintaan akses dari ${grant.requester_name} ditolak.`
    );
  };

  const handleOpenBlueprint = async (design: Design, wmCode: string) => {
    await recordAuditLog({
      user,
      action: 'VIEW_DESIGN_FULL',
      target_entity: 'designs',
      target_id: design.id,
      summary: `Membuka blueprint penuh ${design.title} dengan Dynamic Watermark (${wmCode}).`,
    });
    setActiveBlueprint({ design, watermarkCode: wmCode });
  };

  return (
    <div className="space-y-4">
      {/* Header & Designer Upload Action */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-3.5">
        <div className="flex items-start gap-2.5 text-xs text-stone-700">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
          <div>
            Metadata katalog dapat dilihat seluruh mitra. Berkas blueprint penuh berstatus{' '}
            <strong>Terbatas</strong> memerlukan persetujuan Desainer dan dibubuhi watermark
            identitas pengunduh.
          </div>
        </div>
        {user.role === 'DESAINER' && (
          <button
            onClick={openCreateForm}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-950"
          >
            <Plus className="h-4 w-4" />
            Unggah Desain Baru
          </button>
        )}
      </div>

      {/* Designer Upload / Edit Form (US-02) */}
      {showDesignForm && user.role === 'DESAINER' && (
        <form
          onSubmit={handleSaveDesign}
          className="space-y-3 rounded-2xl border border-emerald-300 bg-white p-4 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-stone-900">
              {editingDesignId ? 'Ubah Desain Katalog' : 'Unggah Desain Baru (Katalog 2-Tingkat)'}
            </h3>
            <button
              type="button"
              onClick={() => setShowDesignForm(false)}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800"
            >
              Tutup
            </button>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {formError}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">Judul Desain</label>
              <input
                required
                value={formState.title}
                onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                placeholder="Contoh: Kursi Lounge Jati Minimalis"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Kategori</label>
              <select
                value={formState.category}
                onChange={(e) =>
                  setFormState({ ...formState, category: e.target.value as Design['category'] })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Sentra Asal</label>
              <select
                value={formState.location_origin}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    location_origin: e.target.value as PilotLocation,
                  })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                {LOCATIONS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Dimensi Publik (P × L × T)
              </label>
              <input
                required
                value={formState.dimensions_public}
                onChange={(e) => setFormState({ ...formState, dimensions_public: e.target.value })}
                placeholder="Contoh: 60 × 58 × 82 cm"
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">Level Akses Berkas</label>
              <select
                value={formState.access_level}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    access_level: e.target.value as 'RESTRICTED' | 'OPEN',
                  })
                }
                className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
              >
                <option value="RESTRICTED">Terbatas — Perlu Izin Desainer</option>
                <option value="OPEN">Terbuka — Dapat Diakses Seluruh Mitra</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                Ringkasan Publik (Terlihat di Katalog)
              </label>
              <textarea
                required
                rows={2}
                value={formState.public_summary}
                onChange={(e) => setFormState({ ...formState, public_summary: e.target.value })}
                placeholder="Deskripsi singkat produk untuk pembeli & perajin..."
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* File Uploads: Public Thumbnail + Restricted Blueprint */}
          <div className="grid gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-stone-700">
                Foto Thumbnail Publik (JPG/PNG)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:border-emerald-500">
                <Upload className="h-3.5 w-3.5 text-emerald-700" />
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
              <label className="block text-xs font-semibold text-stone-700">
                Berkas Blueprint Penuh (Terproteksi)
              </label>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:border-emerald-500">
                <Upload className="h-3.5 w-3.5 text-emerald-700" />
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
          <div className="space-y-2.5 rounded-xl border border-stone-200 p-3">
            <p className="text-xs font-bold text-stone-800">
              Spesifikasi Teknis Blueprint (Hanya Terbuka Setelah Izin Disetujui)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold text-stone-700">Mutu Bahan</label>
                <input
                  value={formState.blueprint_specs.wood_grade}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      blueprint_specs: { ...formState.blueprint_specs, wood_grade: e.target.value },
                    })
                  }
                  placeholder="Contoh: Jati Grade A Kiln-Dried"
                  className="mt-0.5 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-700">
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
                  className="mt-0.5 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-700">Detail Sambungan</label>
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
                  className="mt-0.5 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-700">Finishing</label>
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
                  className="mt-0.5 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-700">Toleransi (mm)</label>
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
                  className="mt-0.5 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-stone-700">Catatan Produksi</label>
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
                  className="mt-0.5 w-full rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowDesignForm(false)}
              className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingDesign}
              className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-950 disabled:opacity-60"
            >
              {savingDesign ? 'Mengunggah...' : editingDesignId ? 'Simpan Perubahan' : 'Publikasikan Desain'}
            </button>
          </div>
        </form>
      )}

      {/* Designer Approval Queue */}
      {user.role === 'DESAINER' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
            <KeyRound className="h-4 w-4 text-emerald-700" />
            Permintaan Izin Akses Berkas ({pendingForDesigner.length})
          </h3>
          {pendingForDesigner.length === 0 ? (
            <p className="mt-1.5 text-xs text-stone-500">
              Belum ada permintaan akses berkas desain yang menunggu persetujuan.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {pendingForDesigner.map((g) => {
                const d = designs.find((x) => x.id === g.design_id);
                return (
                  <div
                    key={g.id}
                    className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="text-xs">
                      <p className="font-bold text-stone-900">
                        {g.requester_name}{' '}
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-stone-700 ring-1 ring-stone-200">
                          {g.requester_role}
                        </span>
                      </p>
                      <p className="mt-0.5 text-stone-700">
                        Desain: <strong>{d?.title}</strong> • Kode Watermark:{' '}
                        <code>{g.watermark_code}</code>
                      </p>
                      <p className="text-stone-500">Tujuan: {g.purpose}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => handleDecideGrant(g, 'APPROVED')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                      >
                        <Check className="h-3.5 w-3.5" /> Setujui
                      </button>
                      <button
                        onClick={() => handleDecideGrant(g, 'REJECTED')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Design Catalog Cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        {designs.map((design) => {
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
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="relative mb-3 flex h-36 flex-col items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-100 text-center">
                  {design.thumbnail_url ? (
                    <img
                      src={design.thumbnail_url}
                      alt={design.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="p-3 text-stone-600">
                      <Palette className="mx-auto h-7 w-7 text-stone-400" />
                      <p className="mt-1.5 text-xs font-bold text-stone-800">{design.category}</p>
                      <p className="text-[11px] text-stone-500">Dimensi: {design.dimensions_public}</p>
                    </div>
                  )}

                  <span
                    className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-2xs ${
                      design.access_level === 'RESTRICTED'
                        ? 'bg-stone-900/85 text-amber-300'
                        : 'bg-emerald-900/85 text-emerald-100'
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
                    <h3 className="text-sm font-bold text-stone-900">{design.title}</h3>
                    <p className="text-[11px] text-stone-500">
                      {design.designer_name} · Sentra {design.location_origin} · {design.dimensions_public}
                    </p>
                  </div>
                  {isOwner && (
                    <button
                      onClick={() => openEditForm(design)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      <Edit3 className="h-3 w-3" /> Ubah
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">{design.public_summary}</p>
              </div>

              <div className="mt-3.5 border-t border-stone-100 pt-3">
                {access.allowed ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-emerald-700">✓ {access.reason}</p>
                    <button
                      onClick={() =>
                        handleOpenBlueprint(
                          design,
                          access.grant?.watermark_code ?? `WM-OWNER-${design.id.toUpperCase()}`
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-900"
                    >
                      <Eye className="h-4 w-4" />
                      Buka Blueprint Ber-Watermark
                    </button>
                  </div>
                ) : myPending ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Menunggu persetujuan Desainer ({design.designer_name}) • Kode:{' '}
                    <code>{myPending.watermark_code}</code>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-stone-500">
                      <Lock className="mr-1 inline h-3 w-3 text-amber-700" />
                      Berkas teknis penuh terkunci.
                      {myRejected && ' (Permintaan sebelumnya ditolak)'}
                    </p>
                    {requestingDesignId === design.id ? (
                      <div className="space-y-2">
                        <input
                          value={purposeInput}
                          onChange={(e) => setPurposeInput(e.target.value)}
                          placeholder="Tuliskan tujuan penggunaan desain..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRequestAccess(design)}
                            className="flex-1 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-950"
                          >
                            Kirim Permintaan
                          </button>
                          <button
                            onClick={() => setRequestingDesignId(null)}
                            className="rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-600"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setRequestingDesignId(design.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2.5 text-xs font-bold text-stone-800 hover:bg-stone-100"
                      >
                        <KeyRound className="h-4 w-4" />
                        Ajukan Izin Akses Berkas Penuh
                      </button>
                    )}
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
