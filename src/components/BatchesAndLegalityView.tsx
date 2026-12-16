import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  ExternalLink,
  Eye,
  FileCheck2,
  Fingerprint,
  HeartHandshake,
  Lock,
  PlusCircle,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  createBatchRecord,
  createSupplierRecord,
  reviseBatchDocumentRecord,
  submitOfficialVerificationRecord,
  updateSupplierClinicRecord,
} from '../services/batchService';
import { computeSha256Hex } from '../services/cryptoService';
import {
  type BatchSubtabId,
  canCreateMaterialBatch,
  canVerifyMaterialBatch,
  getAllowedBatchSubtabs,
} from '../services/rbacService';
import type { MaterialBatch, PilotLocation, UserAccount, VerificationStatus } from '../types';

interface Props {
  user: UserAccount;
  isOffline: boolean;
  initialSubtab?: string;
  onNotify: (msg: string) => void;
}

const VERIF_BADGE: Record<VerificationStatus, string> = {
  SAH: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300',
  TERVERIFIKASI_BERTAHAP: 'bg-amber-100 text-amber-950 ring-1 ring-amber-300',
  MENUNGGU_VERIFIKASI: 'bg-sky-100 text-sky-900 ring-1 ring-sky-200',
  REVISI: 'bg-orange-100 text-orange-900 ring-1 ring-orange-300',
  DITOLAK: 'bg-rose-100 text-rose-900 ring-1 ring-rose-300',
};

export const BatchesAndLegalityView: React.FC<Props> = ({
  user,
  isOffline,
  initialSubtab,
  onNotify,
}) => {
  const allowedBatchSubtabs = getAllowedBatchSubtabs(user.role);
  const resolvedBatchInitial: BatchSubtabId =
    initialSubtab && allowedBatchSubtabs.includes(initialSubtab as BatchSubtabId)
      ? (initialSubtab as BatchSubtabId)
      : allowedBatchSubtabs[0];

  const [subtab, setSubtab] = useState<BatchSubtabId>(resolvedBatchInitial);
  const [showNewForm, setShowNewForm] = useState(false);

  // Batch form state
  const [supplierId, setSupplierId] = useState(user.supplier_id || 'sup-kecil-1');
  const [workshopId, setWorkshopId] = useState(user.workshop_id || 'ws-jepara-1');
  const [materialType, setMaterialType] = useState('');
  const [volume, setVolume] = useState('1.5');
  const [isPartialDoc, setIsPartialDoc] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docRefName, setDocRefName] = useState('');
  const [previewHash, setPreviewHash] = useState<string>('');
  const [submittingBatch, setSubmittingBatch] = useState(false);
  const [duplicateAlert, setDuplicateAlert] = useState<string | null>(null);

  // Verifier notes map & Dinas clinic state
  const [verifierNoteMap, setVerifierNoteMap] = useState<Record<string, string>>({});
  const [showNewSupplierForm, setShowNewSupplierForm] = useState(false);
  const [supName, setSupName] = useState('');
  const [supLocation, setSupLocation] = useState<PilotLocation>(user.location);
  const [supFocus, setSupFocus] = useState('');
  const [supGrace, setSupGrace] = useState('2027-04-30');
  const [supClinicDate, setSupClinicDate] = useState('2027-01-10');
  const [editingClinicId, setEditingClinicId] = useState<string | null>(null);
  const [editClinicDate, setEditClinicDate] = useState('');
  const [editGraceDate, setEditGraceDate] = useState('');
  const [previewDocBatch, setPreviewDocBatch] = useState<MaterialBatch | null>(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);

  const batches =
    useLiveQuery(() => db.material_batches.orderBy('created_at').reverse().toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const workshops = useLiveQuery(() => db.workshops.toArray(), []) ?? [];
  const verifications =
    useLiveQuery(() => db.verification_records.orderBy('verified_at').reverse().toArray(), []) ??
    [];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setDocRefName(file.name);
    const buffer = await file.arrayBuffer();
    const hex = await computeSha256Hex(buffer);
    setPreviewHash(hex);
    setDuplicateAlert(null);
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setDuplicateAlert(null);
    setSubmittingBatch(true);
    try {
      const res = await createBatchRecord(
        {
          supplier_id: user.supplier_id || supplierId || suppliers[0]?.id || '',
          workshop_id: user.workshop_id || workshopId || workshops[0]?.id || '',
          material_type: materialType,
          volume_m3: parseFloat(volume) || 1.0,
          is_partial_doc: isPartialDoc,
          file: selectedFile,
          doc_reference_name: docRefName,
        },
        user,
        isOffline
      );
      setShowNewForm(false);
      setMaterialType('');
      setSelectedFile(null);
      setDocRefName('');
      setPreviewHash('');
      onNotify(
        res.item.verification_status === 'TERVERIFIKASI_BERTAHAP'
          ? `Batch ${res.item.batch_code} dicatat dengan status TERVERIFIKASI BERTAHAP (${
              res.synced ? 'tersinkron' : 'offline'
            }).`
          : `Batch ${res.item.batch_code} tersimpan dengan SHA-256 unik & masuk antrean Lembaga Verifikasi.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan batch bahan.';
      if (msg.toLowerCase().includes('sha-256') || msg.toLowerCase().includes('duplikat')) {
        setDuplicateAlert(msg);
      }
      onNotify(msg);
    } finally {
      setSubmittingBatch(false);
    }
  };

  const handleReviseDocUpload = async (
    batch: MaterialBatch,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await reviseBatchDocumentRecord(batch, file, user, isOffline);
      onNotify(
        res.synced
          ? `Dokumen revisi (${file.name}) untuk ${batch.batch_code} berhasil diunggah & dikirim ulang ke Lembaga Verifikasi.`
          : `Dokumen revisi untuk ${batch.batch_code} disimpan lokal (menunggu sinkronisasi).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunggah dokumen revisi.');
    }
  };

  const handleOfficialVerify = async (
    batch: MaterialBatch,
    decision: 'SAH' | 'REVISI' | 'DITOLAK'
  ) => {
    if (!canVerifyMaterialBatch(user)) return;
    const notes = verifierNoteMap[batch.id]?.trim() || '';
    if ((decision === 'REVISI' || decision === 'DITOLAK') && !notes) {
      onNotify(`Tuliskan catatan alasan terlebih dahulu sebelum menetapkan ${decision}.`);
      return;
    }
    setVerifyingId(batch.id);
    try {
      const res = await submitOfficialVerificationRecord(batch.id, decision, notes);
      setVerifierNoteMap((prev) => ({ ...prev, [batch.id]: '' }));
      onNotify(`Keputusan resmi Lembaga Verifikasi tersimpan: ${res.item.batch_code} → ${decision}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan keputusan verifikasi.');
    } finally {
      setVerifyingId(null);
    }
  };

  const handleCompleteClinicDoc = async (supplierIdTarget: string, docName: string) => {
    try {
      const res = await updateSupplierClinicRecord(supplierIdTarget, { complete_doc: docName });
      onNotify(
        res.promoted_batches > 0
          ? `"${docName}" selesai. Seluruh dokumen ${res.item.name} lengkap — ${res.promoted_batches} batch diteruskan ke Lembaga Verifikasi.`
          : `Klinik Dokumen: "${docName}" ditandai selesai untuk ${res.item.name}.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui status klinik dokumen.');
    }
  };

  const handleSaveClinicSchedule = async (supplierIdTarget: string) => {
    try {
      const res = await updateSupplierClinicRecord(supplierIdTarget, {
        next_clinic_date: editClinicDate,
        grace_period_until: editGraceDate,
      });
      setEditingClinicId(null);
      onNotify(`Jadwal klinik & masa tenggang untuk ${res.item.name} diperbarui.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui jadwal klinik.');
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await createSupplierRecord({
        name: supName,
        scale: 'KECIL',
        location: supLocation,
        material_focus: supFocus,
        grace_period_until: supGrace,
        next_clinic_date: supClinicDate,
        docs_completed: ['KTP & Surat Keterangan Desa'],
        docs_missing: ['Nota Angkutan Kayu Rakyat (NAKR)', 'Deklarasi Kesesuaian Pemasok (DKP)'],
      });
      setShowNewSupplierForm(false);
      setSupName('');
      setSupFocus('');
      onNotify(`Pemasok kecil "${created.name}" terdaftar dalam pembinaan Klinik Dokumen Dinas.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mendaftarkan pemasok.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation strictly scoped per API_CONTRACT.md Table 2.1 */}
      {allowedBatchSubtabs.length > 1 && (
        <div className="flex gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xs">
          {allowedBatchSubtabs.map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setSubtab(tabKey)}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                subtab === tabKey
                  ? 'bg-emerald-900 text-white'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              {tabKey === 'list'
                ? `Batch Asal Bahan (${batches.length})`
                : user.role === 'PEMASOK'
                ? 'Status Pembinaan Klinik'
                : 'Klinik Dokumen Pemasok Kecil'}
            </button>
          ))}
        </div>
      )}

      {subtab === 'list' && (
        <div className="space-y-3">
          {/* Authority Defense Banner */}
          <div
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
              canVerifyMaterialBatch(user)
                ? 'border-teal-300 bg-teal-50 text-teal-950'
                : 'border-stone-200 bg-white text-stone-700'
            }`}
          >
            {canVerifyMaterialBatch(user) ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            ) : (
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" />
            )}
            <div>
              {canVerifyMaterialBatch(user) ? (
                <>
                  <strong>Panel Verifikasi Resmi ({user.name}):</strong> Anda berwenang meninjau dokumen asal bahan dan menetapkan status <strong>SAH</strong>, <strong>REVISI</strong>, atau <strong>DITOLAK</strong>.
                </>
              ) : (
                <>
                  <strong>Status Legalitas Bahan:</strong> Pengesahan status <strong>SAH</strong> hanya dilakukan oleh Lembaga Verifikasi resmi.
                </>
              )}
            </div>
          </div>

          {canCreateMaterialBatch(user) && (
            <div className="flex justify-end">
              <button
                onClick={() => {
                  setShowNewForm((v) => !v);
                  setDuplicateAlert(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-emerald-900"
              >
                <PlusCircle className="h-4 w-4" />
                Catat Batch Asal Bahan Baru
              </button>
            </div>
          )}

          {/* Create Batch Form */}
          {showNewForm && (
            <form
              onSubmit={(e) => handleCreateBatch(e)}
              className="space-y-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-stone-900">
                  Catat Batch Bahan Baku Baru
                </h3>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                    <CloudOff className="h-3 w-3" /> Hash Offline Aktif
                  </span>
                )}
              </div>

              {duplicateAlert && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>{duplicateAlert}</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-semibold text-stone-700">Pemasok Bahan</span>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.scale} — {s.coaching_status})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-semibold text-stone-700">Bengkel Penerima</span>
                  <select
                    value={workshopId}
                    onChange={(e) => setWorkshopId(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                  >
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.location})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-semibold text-stone-700">Jenis Bahan Kayu / Rotan</span>
                  <input
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    required
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-semibold text-stone-700">Volume Batch (m³)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm"
                    required
                  />
                </label>
              </div>

              <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-stone-700">
                    Unggah Foto / PDF Dokumen SVLK atau Nota Angkutan
                  </span>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-emerald-800 ring-1 ring-stone-300 hover:bg-stone-100">
                    <Upload className="h-3.5 w-3.5" /> Pilih / Ambil Foto
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      capture="environment"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  value={docRefName}
                  onChange={(e) => setDocRefName(e.target.value)}
                  placeholder="Atau ketik nomor/nama dokumen referensi (mis. NAKR-2026-014.pdf)"
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
                />
                {previewHash && (
                  <p className="truncate font-mono text-[10px] text-emerald-800">
                    SHA-256 terhitung: {previewHash}
                  </p>
                )}
              </div>

              <label className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                <input
                  type="checkbox"
                  checked={isPartialDoc}
                  onChange={(e) => setIsPartialDoc(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-amber-700"
                />
                <span>
                  <strong>Dokumen Parsial (Pemasok Kecil dalam Pembinaan Dinas):</strong> Sistem tidak akan memblokir batch ini, melainkan memberi status inklusif <strong>TERVERIFIKASI BERTAHAP</strong> dengan masa tenggang klinik dokumen.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewForm(false)}
                    className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    Hitung SHA-256 & Simpan Batch
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Batch List */}
          <div className="space-y-3">
            {batches.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold text-stone-900">{b.batch_code}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          VERIF_BADGE[b.verification_status]
                        }`}
                      >
                        {b.verification_status.replace('_', ' ')}
                      </span>
                      {b.supplier_scale === 'KECIL' && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200">
                          Pemasok Kecil
                        </span>
                      )}
                      {b.sync_status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          <CloudOff className="h-3 w-3" /> Pending Sync
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-stone-800">
                      {b.material_type} ({b.volume_m3} m³)
                    </p>
                    <p className="text-xs text-stone-500">
                      Pemasok: <strong>{b.supplier_name}</strong> → {b.workshop_name} ({b.location})
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-stone-500">
                    <p className="font-medium text-stone-700">{b.doc_filename}</p>
                    <p>{b.created_at.slice(0, 10)}</p>
                    {b.doc_file_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewDocBatch(b)}
                        className="mt-1 inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                      >
                        <Eye className="h-3 w-3" /> Lihat Dokumen
                      </button>
                    )}
                  </div>
                </div>

                {/* SHA-256 Hash Fingerprint */}
                <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-stone-50 px-3 py-2 font-mono text-[11px] text-stone-600">
                  <Fingerprint className="h-4 w-4 shrink-0 text-emerald-700" />
                  <span className="truncate">SHA-256: {b.doc_sha256_hash}</span>
                </div>

                {b.verifier_notes && (
                  <p className="mt-2 text-xs text-stone-600">
                    <strong>Catatan:</strong> {b.verifier_notes}
                    {b.verified_by && (
                      <span className="text-stone-400"> — {b.verified_by}</span>
                    )}
                  </p>
                )}

                {/* Document Revision Upload for REVISI or TERVERIFIKASI_BERTAHAP (US-06) */}
                {canCreateMaterialBatch(user) &&
                  (b.verification_status === 'REVISI' ||
                    b.verification_status === 'TERVERIFIKASI_BERTAHAP') && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs">
                      <span className="text-amber-950">
                        {b.verification_status === 'REVISI'
                          ? 'Lembaga Verifikasi meminta perbaikan dokumen:'
                          : 'Lengkapi dokumen agar masuk antrean pengesahan SAH:'}
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900">
                        <Upload className="h-3.5 w-3.5" /> Unggah Dokumen Revisi
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => handleReviseDocUpload(b, e)}
                        />
                      </label>
                    </div>
                  )}

                {/* Exclusive Verification Actions for VERIFIER (locked once SAH or DITOLAK) */}
                {canVerifyMaterialBatch(user) &&
                  b.verification_status !== 'SAH' &&
                  b.verification_status !== 'DITOLAK' && (
                    <div className="mt-3 border-t border-stone-100 pt-3">
                      <div className="space-y-2">
                        <input
                          value={verifierNoteMap[b.id] ?? ''}
                          onChange={(e) =>
                            setVerifierNoteMap((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          placeholder="Catatan audit resmi (wajib untuk REVISI / DITOLAK)..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={verifyingId === b.id}
                            onClick={() => handleOfficialVerify(b, 'SAH')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sahkan Batch (SAH)
                          </button>
                          <button
                            disabled={verifyingId === b.id}
                            onClick={() => handleOfficialVerify(b, 'REVISI')}
                            className="rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
                          >
                            Minta Revisi
                          </button>
                          <button
                            disabled={verifyingId === b.id}
                            onClick={() => handleOfficialVerify(b, 'DITOLAK')}
                            className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-60"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
              </div>
            ))}
          </div>

          {/* Immutable Verification History */}
          {verifications.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                <FileCheck2 className="h-4 w-4 text-teal-700" />
                Catatan Keputusan Resmi Lembaga Verifikasi ({verifications.length})
              </h3>
              <div className="mt-2.5 space-y-2 text-xs">
                {verifications.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-start justify-between gap-2 rounded-xl bg-stone-50 p-2.5"
                  >
                    <div>
                      <p className="font-bold text-stone-900">
                        {v.batch_code} → {v.decision}
                      </p>
                      <p className="text-stone-600">{v.notes}</p>
                      <p className="text-[11px] text-stone-400">{v.verifier_name}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-stone-400">
                      {v.verified_at.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: KLINIK DOKUMEN PEMASOK KECIL */}
      {subtab === 'clinic' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white p-3.5 text-xs text-stone-700">
            <div className="flex items-start gap-2.5">
              <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                Pemasok kecil yang sedang melengkapi dokumen legalitas tetap dapat memasok selama
                masa tenggang melalui pendampingan <strong>Klinik Dokumen Dinas</strong>.
              </div>
            </div>
            {(user.role === 'DINAS' || user.role === 'ADMIN') && (
              <button
                onClick={() => setShowNewSupplierForm((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-950"
              >
                <PlusCircle className="h-3.5 w-3.5" /> Daftarkan Pemasok Kecil
              </button>
            )}
          </div>

          {showNewSupplierForm && (user.role === 'DINAS' || user.role === 'ADMIN') && (
            <form
              onSubmit={handleCreateSupplier}
              className="space-y-3 rounded-2xl border border-emerald-300 bg-white p-4 shadow-xs"
            >
              <h3 className="text-sm font-bold text-stone-900">
                Pendaftaran Pemasok Kecil ke Program Pembinaan Dinas
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Nama Pemasok / Kelompok Tani</label>
                  <input
                    required
                    value={supName}
                    onChange={(e) => setSupName(e.target.value)}
                    placeholder="Contoh: Koperasi Kayu Rakyat Kudus"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Wilayah Sentra</label>
                  <select
                    value={supLocation}
                    onChange={(e) => setSupLocation(e.target.value as PilotLocation)}
                    className="mt-1 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs"
                  >
                    <option value="Jepara">Jepara</option>
                    <option value="Yogyakarta">Yogyakarta</option>
                    <option value="Bali">Bali</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700">Fokus Bahan Baku</label>
                  <input
                    required
                    value={supFocus}
                    onChange={(e) => setSupFocus(e.target.value)}
                    placeholder="Contoh: Kayu Jati Rakyat & Mahoni Hutan Desa"
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Masa Tenggang Hingga</label>
                  <input
                    type="date"
                    value={supGrace}
                    onChange={(e) => setSupGrace(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700">Jadwal Klinik Berikutnya</label>
                  <input
                    type="date"
                    value={supClinicDate}
                    onChange={(e) => setSupClinicDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewSupplierForm(false)}
                  className="rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-950"
                >
                  Daftarkan Pemasok
                </button>
              </div>
            </form>
          )}

          {suppliers.map((sup) => (
            <div
              key={sup.id}
              className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-stone-900">{sup.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        sup.scale === 'KECIL'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      Pemasok {sup.scale}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {sup.location} • {sup.material_focus}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    sup.coaching_status === 'LENGKAP'
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {sup.coaching_status === 'LENGKAP' ? 'Dokumen Lengkap' : 'Masa Pembinaan Dinas'}
                </span>
              </div>

              {sup.grace_period_until && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800">
                  <p>
                    Masa tenggang hingga: <strong>{sup.grace_period_until}</strong> • Jadwal Klinik:{' '}
                    <strong>{sup.next_clinic_date ?? '-'}</strong>
                  </p>
                  {(user.role === 'DINAS' || user.role === 'ADMIN') && (
                    <button
                      onClick={() => {
                        setEditingClinicId(editingClinicId === sup.id ? null : sup.id);
                        setEditClinicDate(sup.next_clinic_date ?? '');
                        setEditGraceDate(sup.grace_period_until ?? '');
                      }}
                      className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-50"
                    >
                      Atur Jadwal
                    </button>
                  )}
                </div>
              )}

              {editingClinicId === sup.id && (
                <div className="mt-2 grid gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs sm:grid-cols-3">
                  <div>
                    <label className="text-[11px] font-semibold text-stone-700">Masa Tenggang</label>
                    <input
                      type="date"
                      value={editGraceDate}
                      onChange={(e) => setEditGraceDate(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-stone-700">Jadwal Klinik</label>
                    <input
                      type="date"
                      value={editClinicDate}
                      onChange={(e) => setEditClinicDate(e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-stone-300 bg-white px-2 py-1"
                    />
                  </div>
                  <div className="flex items-end justify-end gap-1.5">
                    <button
                      onClick={() => setEditingClinicId(null)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-stone-700"
                    >
                      Batal
                    </button>
                    <button
                      onClick={() => handleSaveClinicSchedule(sup.id)}
                      className="rounded-lg bg-emerald-900 px-3 py-1.5 font-semibold text-white"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-emerald-50/70 p-3 text-xs">
                  <p className="font-bold text-emerald-900">Dokumen Terpenuhi ({sup.docs_completed.length})</p>
                  <ul className="mt-1.5 space-y-1 text-emerald-800">
                    {sup.docs_completed.map((d) => (
                      <li key={d} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {d}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl bg-amber-50/70 p-3 text-xs">
                  <p className="font-bold text-amber-950">
                    Pendampingan Dokumen Tersisa ({sup.docs_missing.length})
                  </p>
                  {sup.docs_missing.length === 0 ? (
                    <p className="mt-1.5 text-emerald-700">Seluruh dokumen legalitas sudah lengkap!</p>
                  ) : (
                    <ul className="mt-1.5 space-y-1.5 text-amber-900">
                      {sup.docs_missing.map((d) => (
                        <li key={d} className="flex items-center justify-between gap-2">
                          <span>• {d}</span>
                          {(user.role === 'DINAS' || user.role === 'ADMIN') && (
                            <button
                              onClick={() => handleCompleteClinicDoc(sup.id, d)}
                              className="shrink-0 rounded-lg bg-emerald-800 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-900"
                            >
                              Tandai Selesai
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {/* Document Preview Modal (US-08) */}
      {previewDocBatch && previewDocBatch.doc_file_url && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Dokumen Legalitas — {previewDocBatch.batch_code}
                </h3>
                <p className="text-[11px] text-stone-500">{previewDocBatch.doc_filename}</p>
              </div>
              <button
                onClick={() => setPreviewDocBatch(null)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-stone-100 p-4 text-center">
              {previewDocBatch.doc_file_url.toLowerCase().endsWith('.pdf') ? (
                <div className="space-y-3 py-6">
                  <p className="text-xs text-stone-600">
                    Berkas berformat PDF siap diperiksa pada tab baru.
                  </p>
                  <a
                    href={previewDocBatch.doc_file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-950"
                  >
                    <ExternalLink className="h-4 w-4" /> Buka Dokumen PDF
                  </a>
                </div>
              ) : (
                <img
                  src={previewDocBatch.doc_file_url}
                  alt={previewDocBatch.doc_filename}
                  className="mx-auto max-h-[60vh] rounded-xl object-contain"
                />
              )}
            </div>
            <div className="border-t border-stone-200 bg-stone-50 px-4 py-2.5 font-mono text-[10px] text-stone-600">
              SHA-256: {previewDocBatch.doc_sha256_hash}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
