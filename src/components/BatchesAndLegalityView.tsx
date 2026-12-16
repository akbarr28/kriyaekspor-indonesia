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
  SAH: 'bg-[#ECEDE5] text-[#454436] border-[#5B634B]',
  TERVERIFIKASI_BERTAHAP: 'bg-[#F7EFE1] text-[#454436] border-[#B68036]',
  MENUNGGU_VERIFIKASI: 'bg-[#F3ECDF] text-[#454436] border-[#605F4B]',
  REVISI: 'bg-[#F6E6DF] text-[#454436] border-[#C47457]',
  DITOLAK: 'bg-[#605F4B] text-[#C47457] border-[#605F4B]',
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
      onNotify(
        `Keputusan resmi Lembaga Verifikasi tersimpan: ${res.item.batch_code} → ${decision}.`
      );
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
        docs_missing: [
          'Nota Angkutan Kayu Rakyat (NAKR)',
          'Deklarasi Kesesuaian Pemasok (DKP)',
        ],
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
    <div className="space-y-5">
      {/* Sub-navigation strictly scoped per API_CONTRACT.md Table 2.1 */}
      {allowedBatchSubtabs.length > 1 && (
        <div className="sketch-card-flat flex gap-1.5 p-1.5">
          {allowedBatchSubtabs.map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setSubtab(tabKey)}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-bold transition ${
                subtab === tabKey
                  ? 'bg-[#605F4B] text-[#F9F4EA] shadow-[2px_2px_0_#C47457]'
                  : 'text-[#605F4B] hover:bg-[#F6E6DF] hover:text-[#454436]'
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
        <div className="space-y-4">
          {/* Authority Defense Banner */}
          <div
            className={
              canVerifyMaterialBatch(user)
                ? 'sketch-card-dark flex items-start gap-3 p-4 text-xs'
                : 'sketch-card-flat flex items-start gap-3 p-4 text-xs text-[#605F4B]'
            }
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-[1.5px] ${
                canVerifyMaterialBatch(user)
                  ? 'border-[#C47457] bg-[#C47457] text-[#F9F4EA]'
                  : 'border-[#605F4B] bg-[#F3ECDF] text-[#454436]'
              }`}
            >
              {canVerifyMaterialBatch(user) ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
            </span>
            <div className="leading-relaxed">
              {canVerifyMaterialBatch(user) ? (
                <>
                  <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-[#C47457] uppercase">
                    OTORITAS VERIFIKASI RESMI
                  </p>
                  <p className="mt-0.5 text-[#F9F4EA]/90">
                    <strong>{user.name}</strong> berwenang meninjau dokumen asal bahan dan
                    menetapkan status <strong className="text-[#C47457]">SAH</strong>,{' '}
                    <strong>REVISI</strong>, atau <strong>DITOLAK</strong>.
                  </p>
                </>
              ) : (
                <>
                  <strong className="text-[#454436]">Status Legalitas Bahan:</strong> Pengesahan
                  status <strong>SAH</strong> hanya dilakukan oleh Lembaga Verifikasi resmi.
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
                className="btn-coral px-4 py-2.5 text-xs"
              >
                <PlusCircle className="h-4 w-4" />
                Catat Batch Asal Bahan Baru
              </button>
            </div>
          )}

          {/* Create Batch Form */}
          {showNewForm && (
            <form onSubmit={(e) => handleCreateBatch(e)} className="sketch-card space-y-4 p-5">
              <div className="flex items-center justify-between border-b border-dashed border-[#605F4B]/25 pb-3">
                <div>
                  <p className="editorial-kicker">REGISTRASI BATCH &amp; HASH SHA-256</p>
                  <h3 className="font-display text-base font-bold text-[#454436]">
                    Catat Batch Bahan Baku Baru
                  </h3>
                </div>
                {isOffline && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#605F4B] bg-[#F6E6DF] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#454436]">
                    <CloudOff className="h-3 w-3 text-[#C47457]" /> Hash Offline Aktif
                  </span>
                )}
              </div>

              {duplicateAlert && (
                <div className="flex items-start gap-2 rounded-xl border-[1.5px] border-[#C47457] bg-[#F6E6DF] p-3 text-xs font-semibold text-[#454436]">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C47457]" />
                  <span>{duplicateAlert}</span>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Pemasok Bahan
                  </span>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.scale} — {s.coaching_status})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Bengkel Penerima
                  </span>
                  <select
                    value={workshopId}
                    onChange={(e) => setWorkshopId(e.target.value)}
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  >
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.location})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Jenis Bahan Kayu / Rotan
                  </span>
                  <input
                    value={materialType}
                    onChange={(e) => setMaterialType(e.target.value)}
                    placeholder="Contoh: Kayu Jati Rakyat Grade A"
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                    required
                  />
                </label>

                <label className="block text-xs">
                  <span className="font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Volume Batch (m³)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                    required
                  />
                </label>
              </div>

              <div className="sketch-card-paper space-y-2.5 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#454436]">
                    Unggah Foto / PDF Dokumen SVLK atau Nota Angkutan
                  </span>
                  <label className="btn-outline cursor-pointer px-3 py-1.5 text-[11px]">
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
                  className="sketch-input px-3 py-2 text-xs"
                />
                {previewHash && (
                  <p className="truncate font-mono text-[10px] font-bold text-[#5B634B]">
                    SHA-256 terhitung: {previewHash}
                  </p>
                )}
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border-[1.5px] border-[#605F4B] bg-[#F7EFE1] p-3 text-xs text-[#454436]">
                <input
                  type="checkbox"
                  checked={isPartialDoc}
                  onChange={(e) => setIsPartialDoc(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#C47457]"
                />
                <span>
                  <strong>Dokumen Parsial (Pemasok Kecil dalam Pembinaan Dinas):</strong> Sistem
                  tidak akan memblokir batch ini, melainkan memberi status inklusif{' '}
                  <strong>TERVERIFIKASI BERTAHAP</strong> dengan masa tenggang klinik dokumen.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewForm(false)}
                  className="btn-outline px-4 py-2 text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingBatch}
                  className="btn-coral px-5 py-2 text-xs"
                >
                  {submittingBatch ? 'Menyimpan...' : 'Hitung SHA-256 & Simpan Batch'}
                </button>
              </div>
            </form>
          )}

          {/* Batch List */}
          <div className="space-y-3.5">
            {batches.map((b) => (
              <div key={b.id} className="sketch-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-sm font-bold text-[#454436]">
                        {b.batch_code}
                      </span>
                      <span
                        className={`rounded-full border-[1.5px] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          VERIF_BADGE[b.verification_status]
                        }`}
                      >
                        {b.verification_status.replace('_', ' ')}
                      </span>
                      {b.supplier_scale === 'KECIL' && (
                        <span className="rounded-full border border-[#B68036] bg-[#F7EFE1] px-2 py-0.5 font-mono text-[10px] font-bold text-[#454436]">
                          Pemasok Kecil
                        </span>
                      )}
                      {b.sync_status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#605F4B] bg-[#F6E6DF] px-2 py-0.5 font-mono text-[10px] font-bold text-[#454436]">
                          <CloudOff className="h-3 w-3 text-[#C47457]" /> Pending Sync
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 font-display text-sm font-bold text-[#454436]">
                      {b.material_type} ({b.volume_m3} m³)
                    </p>
                    <p className="text-xs text-[#605F4B]">
                      Pemasok: <strong className="text-[#454436]">{b.supplier_name}</strong> →{' '}
                      {b.workshop_name} ({b.location})
                    </p>
                  </div>
                  <div className="text-right text-[11px] text-[#7B7865]">
                    <p className="font-mono font-bold text-[#454436]">{b.doc_filename}</p>
                    <p>{b.created_at.slice(0, 10)}</p>
                    {b.doc_file_url && (
                      <button
                        type="button"
                        onClick={() => setPreviewDocBatch(b)}
                        className="btn-outline mt-1.5 px-2.5 py-1 text-[11px]"
                      >
                        <Eye className="h-3 w-3" /> Lihat Dokumen
                      </button>
                    )}
                  </div>
                </div>

                {/* SHA-256 Hash Fingerprint */}
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-[#605F4B]/30 bg-[#F3ECDF] px-3 py-2 font-mono text-[11px] text-[#605F4B]">
                  <Fingerprint className="h-4 w-4 shrink-0 text-[#C47457]" />
                  <span className="truncate">SHA-256: {b.doc_sha256_hash}</span>
                </div>

                {b.verifier_notes && (
                  <p className="mt-2.5 text-xs text-[#605F4B]">
                    <strong>Catatan:</strong> {b.verifier_notes}
                    {b.verified_by && <span className="text-[#7B7865]"> — {b.verified_by}</span>}
                  </p>
                )}

                {/* Document Revision Upload for REVISI or TERVERIFIKASI_BERTAHAP (US-06) */}
                {canCreateMaterialBatch(user) &&
                  (b.verification_status === 'REVISI' ||
                    b.verification_status === 'TERVERIFIKASI_BERTAHAP') && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-[1.5px] border-[#605F4B] bg-[#F7EFE1] px-3 py-2.5 text-xs">
                      <span className="font-medium text-[#454436]">
                        {b.verification_status === 'REVISI'
                          ? 'Lembaga Verifikasi meminta perbaikan dokumen:'
                          : 'Lengkapi dokumen agar masuk antrean pengesahan SAH:'}
                      </span>
                      <label className="btn-coral cursor-pointer px-3.5 py-1.5 text-[11px]">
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
                    <div className="mt-3 border-t border-dashed border-[#605F4B]/25 pt-3">
                      <div className="space-y-2.5">
                        <input
                          value={verifierNoteMap[b.id] ?? ''}
                          onChange={(e) =>
                            setVerifierNoteMap((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          placeholder="Catatan audit resmi (wajib untuk REVISI / DITOLAK)..."
                          className="sketch-input px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={verifyingId === b.id}
                            onClick={() => handleOfficialVerify(b, 'SAH')}
                            className="btn-coral px-4 py-2 text-xs"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sahkan Batch (SAH)
                          </button>
                          <button
                            disabled={verifyingId === b.id}
                            onClick={() => handleOfficialVerify(b, 'REVISI')}
                            className="btn-outline px-3.5 py-2 text-xs"
                          >
                            Minta Revisi
                          </button>
                          <button
                            disabled={verifyingId === b.id}
                            onClick={() => handleOfficialVerify(b, 'DITOLAK')}
                            className="btn-ink px-3.5 py-2 text-xs"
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
            <div className="sketch-card-flat overflow-hidden">
              <div className="flex items-center gap-2 border-b-[1.5px] border-[#605F4B] bg-[#F3ECDF] px-4 py-3">
                <FileCheck2 className="h-4 w-4 text-[#C47457]" />
                <h3 className="font-display text-sm font-bold text-[#454436]">
                  Catatan Keputusan Resmi Lembaga Verifikasi ({verifications.length})
                </h3>
              </div>
              <div className="divide-y divide-dashed divide-[#605F4B]/20 px-4 text-xs">
                {verifications.map((v) => (
                  <div key={v.id} className="flex items-start justify-between gap-2 py-3">
                    <div>
                      <p className="font-bold text-[#454436]">
                        <span className="font-mono text-[#C47457]">{v.batch_code}</span> →{' '}
                        {v.decision}
                      </p>
                      <p className="mt-0.5 text-[#605F4B]">{v.notes}</p>
                      <p className="font-mono text-[10px] text-[#7B7865]">{v.verifier_name}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-[#7B7865]">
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
        <div className="space-y-4">
          <div className="sketch-card flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#605F4B] bg-[#F6E6DF] text-[#C47457]">
                <HeartHandshake className="h-5 w-5" />
              </span>
              <div>
                <p className="editorial-kicker">PENDAMPINGAN INKLUSIF PEMASOK KECIL</p>
                <p className="mt-0.5 leading-relaxed text-[#605F4B]">
                  Pemasok kecil yang sedang melengkapi dokumen legalitas tetap dapat memasok selama
                  masa tenggang melalui pendampingan{' '}
                  <strong className="text-[#454436]">Klinik Dokumen Dinas</strong>.
                </p>
              </div>
            </div>
            {(user.role === 'DINAS' || user.role === 'ADMIN') && (
              <button
                onClick={() => setShowNewSupplierForm((v) => !v)}
                className="btn-coral shrink-0 px-4 py-2 text-xs"
              >
                <PlusCircle className="h-3.5 w-3.5" /> Daftarkan Pemasok Kecil
              </button>
            )}
          </div>

          {showNewSupplierForm && (user.role === 'DINAS' || user.role === 'ADMIN') && (
            <form onSubmit={handleCreateSupplier} className="sketch-card space-y-4 p-5">
              <h3 className="font-display text-base font-bold text-[#454436]">
                Pendaftaran Pemasok Kecil ke Program Pembinaan Dinas
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Nama Pemasok / Kelompok Tani
                  </label>
                  <input
                    required
                    value={supName}
                    onChange={(e) => setSupName(e.target.value)}
                    placeholder="Contoh: Koperasi Kayu Rakyat Kudus"
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Wilayah Sentra
                  </label>
                  <select
                    value={supLocation}
                    onChange={(e) => setSupLocation(e.target.value as PilotLocation)}
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  >
                    <option value="Jepara">Jepara</option>
                    <option value="Yogyakarta">Yogyakarta</option>
                    <option value="Bali">Bali</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Fokus Bahan Baku
                  </label>
                  <input
                    required
                    value={supFocus}
                    onChange={(e) => setSupFocus(e.target.value)}
                    placeholder="Contoh: Kayu Jati Rakyat & Mahoni Hutan Desa"
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Masa Tenggang Hingga
                  </label>
                  <input
                    type="date"
                    value={supGrace}
                    onChange={(e) => setSupGrace(e.target.value)}
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold tracking-wider text-[#454436] uppercase">
                    Jadwal Klinik Berikutnya
                  </label>
                  <input
                    type="date"
                    value={supClinicDate}
                    onChange={(e) => setSupClinicDate(e.target.value)}
                    className="sketch-input mt-1 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewSupplierForm(false)}
                  className="btn-outline px-4 py-2 text-xs"
                >
                  Batal
                </button>
                <button type="submit" className="btn-coral px-5 py-2 text-xs">
                  Daftarkan Pemasok
                </button>
              </div>
            </form>
          )}

          {suppliers.map((sup) => (
            <div key={sup.id} className="sketch-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#454436]">{sup.name}</h3>
                    <span className="rounded-full border border-[#605F4B] bg-[#F3ECDF] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      Pemasok {sup.scale}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#7B7865]">
                    {sup.location} · {sup.material_focus}
                  </p>
                </div>
                <span
                  className={`rounded-full border-[1.5px] px-3 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    sup.coaching_status === 'LENGKAP'
                      ? 'border-[#5B634B] bg-[#ECEDE5] text-[#454436]'
                      : 'border-[#C47457] bg-[#F6E6DF] text-[#454436]'
                  }`}
                >
                  {sup.coaching_status === 'LENGKAP' ? 'Dokumen Lengkap' : 'Masa Pembinaan Dinas'}
                </span>
              </div>

              {sup.grace_period_until && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#605F4B]/30 bg-[#F7EFE1] px-3 py-2 text-xs text-[#454436]">
                  <p>
                    Masa tenggang hingga: <strong className="font-mono">{sup.grace_period_until}</strong>{' '}
                    · Jadwal Klinik:{' '}
                    <strong className="font-mono text-[#C47457]">{sup.next_clinic_date ?? '-'}</strong>
                  </p>
                  {(user.role === 'DINAS' || user.role === 'ADMIN') && (
                    <button
                      onClick={() => {
                        setEditingClinicId(editingClinicId === sup.id ? null : sup.id);
                        setEditClinicDate(sup.next_clinic_date ?? '');
                        setEditGraceDate(sup.grace_period_until ?? '');
                      }}
                      className="btn-outline px-3 py-1 text-[11px]"
                    >
                      Atur Jadwal
                    </button>
                  )}
                </div>
              )}

              {editingClinicId === sup.id && (
                <div className="sketch-card-paper mt-2.5 grid gap-2.5 p-3 text-xs sm:grid-cols-3">
                  <div>
                    <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
                      Masa Tenggang
                    </label>
                    <input
                      type="date"
                      value={editGraceDate}
                      onChange={(e) => setEditGraceDate(e.target.value)}
                      className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold text-[#454436] uppercase">
                      Jadwal Klinik
                    </label>
                    <input
                      type="date"
                      value={editClinicDate}
                      onChange={(e) => setEditClinicDate(e.target.value)}
                      className="sketch-input mt-0.5 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-end justify-end gap-2">
                    <button
                      onClick={() => setEditingClinicId(null)}
                      className="btn-outline px-3 py-1.5 text-xs"
                    >
                      Batal
                    </button>
                    <button
                      onClick={() => handleSaveClinicSchedule(sup.id)}
                      className="btn-coral px-3.5 py-1.5 text-xs"
                    >
                      Simpan
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border-[1.5px] border-[#5B634B] bg-[#ECEDE5] p-3 text-xs">
                  <p className="font-display font-bold text-[#454436]">
                    Dokumen Terpenuhi ({sup.docs_completed.length})
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[#454436]">
                    {sup.docs_completed.map((d) => (
                      <li key={d} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> {d}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border-[1.5px] border-[#605F4B] bg-[#F3ECDF] p-3 text-xs">
                  <p className="font-display font-bold text-[#454436]">
                    Pendampingan Dokumen Tersisa ({sup.docs_missing.length})
                  </p>
                  {sup.docs_missing.length === 0 ? (
                    <p className="mt-1.5 font-semibold text-[#5B634B]">
                      Seluruh dokumen legalitas sudah lengkap!
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2 text-[#605F4B]">
                      {sup.docs_missing.map((d) => (
                        <li key={d} className="flex items-center justify-between gap-2">
                          <span>• {d}</span>
                          {(user.role === 'DINAS' || user.role === 'ADMIN') && (
                            <button
                              onClick={() => handleCompleteClinicDoc(sup.id, d)}
                              className="btn-coral shrink-0 px-2.5 py-1 text-[10px]"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#454436]/65 p-4 backdrop-blur-xs">
          <div className="sketch-card w-full max-w-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b-[1.5px] border-[#605F4B] bg-[#605F4B] px-4 py-3.5 text-[#F9F4EA]">
              <div>
                <h3 className="font-display text-sm font-bold">
                  Dokumen Legalitas —{' '}
                  <span className="text-[#C47457]">{previewDocBatch.batch_code}</span>
                </h3>
                <p className="font-mono text-[11px] text-[#F9F4EA]/70">
                  {previewDocBatch.doc_filename}
                </p>
              </div>
              <button
                onClick={() => setPreviewDocBatch(null)}
                className="rounded-full border border-[#CDAD85]/25 p-1 text-[#F9F4EA] transition hover:border-[#C47457] hover:bg-[#C47457]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-auto bg-[#F3ECDF] p-4 text-center">
              {previewDocBatch.doc_file_url.toLowerCase().endsWith('.pdf') ? (
                <div className="space-y-3 py-6">
                  <p className="text-xs text-[#605F4B]">
                    Berkas berformat PDF siap diperiksa pada tab baru.
                  </p>
                  <a
                    href={previewDocBatch.doc_file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-coral px-5 py-2.5 text-xs"
                  >
                    <ExternalLink className="h-4 w-4" /> Buka Dokumen PDF
                  </a>
                </div>
              ) : (
                <img
                  src={previewDocBatch.doc_file_url}
                  alt={previewDocBatch.doc_filename}
                  className="mx-auto max-h-[60vh] rounded-xl border-[1.5px] border-[#605F4B] object-contain"
                />
              )}
            </div>
            <div className="border-t-[1.5px] border-[#605F4B] bg-[#FFFDF9] px-4 py-2.5 font-mono text-[10px] text-[#605F4B]">
              SHA-256: {previewDocBatch.doc_sha256_hash}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
