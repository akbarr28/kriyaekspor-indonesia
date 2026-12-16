import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  FileCheck2,
  Fingerprint,
  HeartHandshake,
  Lock,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { db } from '../db/database';
import { computeSha256Hex, generateUuid } from '../services/cryptoService';
import { canCreateMaterialBatch, canVerifyMaterialBatch } from '../services/rbacService';
import { enqueueOfflineMutation, recordAuditLog } from '../services/syncService';
import type { MaterialBatch, UserAccount, VerificationStatus } from '../types';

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
  const [subtab, setSubtab] = useState<'list' | 'clinic'>(
    initialSubtab === 'clinic' ? 'clinic' : 'list'
  );
  const [showNewForm, setShowNewForm] = useState(false);

  // Batch form state
  const [supplierId, setSupplierId] = useState(user.supplier_id || 'sup-kecil-1');
  const [workshopId, setWorkshopId] = useState(user.workshop_id || 'ws-jepara-1');
  const [materialType, setMaterialType] = useState('Kayu Jati Rakyat Kering Udara');
  const [volume, setVolume] = useState('2.4');
  const [isPartialDoc, setIsPartialDoc] = useState(true);
  const [docFilename, setDocFilename] = useState('NAKR-MURIA-DES-2026.jpg');
  const [docContentForHash, setDocContentForHash] = useState(
    `DOC-${Date.now()}-KAYU-RAKYAT-MURIA`
  );
  const [duplicateAlert, setDuplicateAlert] = useState<string | null>(null);

  // Verifier notes map
  const [verifierNoteMap, setVerifierNoteMap] = useState<Record<string, string>>({});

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
    setDocFilename(file.name);
    const buffer = await file.arrayBuffer();
    const hex = await computeSha256Hex(buffer);
    setDocContentForHash(`RAW_HEX:${hex}`);
    setDuplicateAlert(null);
  };

  const handleCreateBatch = async (e: React.FormEvent, forceDuplicateHash?: string) => {
    e.preventDefault();
    setDuplicateAlert(null);

    const supplier = suppliers.find((s) => s.id === supplierId);
    const workshop = workshops.find((w) => w.id === workshopId);
    if (!supplier || !workshop) return;

    const computedHash = forceDuplicateHash
      ? forceDuplicateHash
      : docContentForHash.startsWith('RAW_HEX:')
      ? docContentForHash.replace('RAW_HEX:', '')
      : await computeSha256Hex(
          `${docFilename}|${supplier.id}|${materialType}|${volume}|${docContentForHash}`
        );

    // ANTI-MANIPULATION CHECK (R01): Deteksi duplikasi SHA-256 hash!
    const existingDuplicate = batches.find((b) => b.doc_sha256_hash === computedHash);
    if (existingDuplicate) {
      const msg = `DITOLAK OTOMATIS (R01): Hash SHA-256 dokumen ini identik dengan batch ${existingDuplicate.batch_code}! Potensi duplikasi/manipulasi dokumen terdeteksi.`;
      setDuplicateAlert(msg);
      await recordAuditLog({
        user,
        action: 'DUPLICATE_HASH_BLOCKED',
        target_entity: 'material_batches',
        target_id: existingDuplicate.batch_code,
        summary: `Sistem memblokir unggahan dokumen duplikat (SHA-256 cocok dengan ${existingDuplicate.batch_code}).`,
      });
      onNotify('Dokumen duplikat terdeteksi oleh SHA-256 dan diblokir otomatis!');
      return;
    }

    const id = generateUuid();
    const batchCode = `BCH-2026-00${batches.length + 1}`;
    const now = new Date().toISOString();

    // INCLUSIVE STATE MACHINE: Pemasok kecil dengan dokumen parsial tetap diterima sebagai TERVERIFIKASI_BERTAHAP
    const initialStatus: VerificationStatus =
      supplier.scale === 'KECIL' && isPartialDoc
        ? 'TERVERIFIKASI_BERTAHAP'
        : 'MENUNGGU_VERIFIKASI';

    const newBatch: MaterialBatch = {
      id,
      batch_code: batchCode,
      supplier_id: supplier.id,
      supplier_name: supplier.name,
      supplier_scale: supplier.scale,
      workshop_id: workshop.id,
      workshop_name: workshop.name,
      location: workshop.location,
      material_type: materialType,
      volume_m3: parseFloat(volume) || 1.0,
      doc_filename: docFilename,
      doc_sha256_hash: computedHash,
      is_partial_doc: isPartialDoc,
      verification_status: initialStatus,
      verifier_notes:
        initialStatus === 'TERVERIFIKASI_BERTAHAP'
          ? `Diterima inklusif dalam Masa Pembinaan Klinik Dokumen Dinas (hingga ${
              supplier.grace_period_until ?? '2027-03-15'
            }).`
          : undefined,
      sync_status: isOffline ? 'PENDING' : 'SYNCED',
      created_at: now,
    };

    const syncStatus = await enqueueOfflineMutation({
      entity: 'material_batches',
      entity_id: id,
      operation: 'CREATE',
      summary: `Catat Batch ${batchCode} (${supplier.name}) — SHA-256 unik`,
      payload: newBatch,
      isOffline,
    });
    newBatch.sync_status = syncStatus;

    await db.material_batches.add(newBatch);
    await recordAuditLog({
      user,
      action: 'CREATE_BATCH_HASH',
      target_entity: 'material_batches',
      target_id: batchCode,
      summary: `Mencatat batch ${batchCode} (status: ${initialStatus}, SHA-256: ${computedHash.slice(
        0,
        12
      )}...) ${isOffline ? '[OFFLINE]' : '[ONLINE]'}.`,
    });

    setShowNewForm(false);
    setDocContentForHash(`DOC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    onNotify(
      initialStatus === 'TERVERIFIKASI_BERTAHAP'
        ? `Batch ${batchCode} diterima dengan status TERVERIFIKASI BERTAHAP (Pemasok Kecil tetap inklusif!).`
        : `Batch ${batchCode} tersimpan dengan SHA-256 unik & masuk antrean Lembaga Verifikasi.`
    );
  };

  const handleOfficialVerify = async (
    batch: MaterialBatch,
    decision: 'SAH' | 'REVISI' | 'DITOLAK'
  ) => {
    if (!canVerifyMaterialBatch(user)) return;
    const now = new Date().toISOString();
    const notes =
      verifierNoteMap[batch.id]?.trim() ||
      (decision === 'SAH'
        ? 'Dokumen legalitas asal bahan & SHA-256 tervalidasi sah oleh Lembaga Verifikasi.'
        : decision === 'REVISI'
        ? 'Mohon lengkapi lampiran nota angkutan pada Klinik Dokumen.'
        : 'Dokumen tidak memenuhi persyaratan legalitas.');

    await db.material_batches.update(batch.id, {
      verification_status: decision,
      verifier_notes: notes,
      verified_by: `${user.name} (${user.organization})`,
      verified_at: now,
    });

    await db.verification_records.add({
      id: generateUuid(),
      batch_id: batch.id,
      batch_code: batch.batch_code,
      verifier_id: user.id,
      verifier_name: `${user.name} (${user.organization})`,
      decision,
      notes,
      verified_at: now,
    });

    await recordAuditLog({
      user,
      action: 'VERIFY_BATCH',
      target_entity: 'material_batches',
      target_id: batch.batch_code,
      summary: `Keputusan resmi Lembaga Verifikasi untuk ${batch.batch_code}: ${decision}. Catatan: ${notes}`,
    });

    onNotify(`Keputusan resmi Lembaga Verifikasi tersimpan: ${batch.batch_code} → ${decision}.`);
  };

  const handleCompleteClinicDoc = async (supplierIdTarget: string, docName: string) => {
    const sup = suppliers.find((s) => s.id === supplierIdTarget);
    if (!sup) return;
    const nextCompleted = [...sup.docs_completed, docName];
    const nextMissing = sup.docs_missing.filter((d) => d !== docName);
    await db.suppliers.update(sup.id, {
      docs_completed: nextCompleted,
      docs_missing: nextMissing,
      coaching_status: nextMissing.length === 0 ? 'LENGKAP' : 'PEMBINAAN_DINAS',
    });
    onNotify(`Klinik Dokumen Dinas: "${docName}" ditandai lengkap untuk ${sup.name}.`);
  };

  return (
    <div className="space-y-4">
      {/* Sub-navigation */}
      <div className="flex gap-1.5 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xs">
        <button
          onClick={() => setSubtab('list')}
          className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
            subtab === 'list' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Batch Asal Bahan & Verifikasi ({batches.length})
        </button>
        <button
          onClick={() => setSubtab('clinic')}
          className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
            subtab === 'clinic' ? 'bg-emerald-900 text-white' : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          Klinik Dokumen Pemasok Kecil
        </button>
      </div>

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
                  <strong>Otoritas Lembaga Verifikasi Aktif ({user.name}):</strong> Anda memiliki kewenangan eksklusif menetapkan status resmi <strong>SAH / REVISI / DITOLAK</strong> (ADR-04).
                </>
              ) : (
                <>
                  <strong>Pemisahan Kewenangan Hukum (ADR-04):</strong> Aplikasi hanya mencatat batch & memvalidasi <em>SHA-256 hash</em>. Pengesahan status <strong>SAH</strong> mutlak menjadi kewenangan <strong>Lembaga Verifikasi</strong> (Admin Koperasi & Eksportir tidak dapat mengubah status legalitas).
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
                  Input Batch Bahan Baku & Hash SHA-256 (FR-05)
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

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs">
                <label className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-stone-700">
                    Unggah Dokumen SVLK / Nota Angkutan (Opsional — hitung SHA-256 nyata)
                  </span>
                  <span className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-emerald-800 ring-1 ring-stone-300 hover:bg-stone-100">
                    <Upload className="h-3.5 w-3.5" /> Pilih File
                    <input type="file" onChange={handleFileChange} className="hidden" />
                  </span>
                </label>
                <p className="mt-1 text-[11px] text-stone-500">
                  Dokumen aktif: <strong>{docFilename}</strong>
                </p>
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) =>
                    handleCreateBatch(e, batches[0]?.doc_sha256_hash)
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Uji Tolak Dokumen Duplikat (Demo R01)
                </button>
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

                {/* Exclusive Verification Actions for VERIFIER */}
                {b.verification_status !== 'SAH' && (
                  <div className="mt-3 border-t border-stone-100 pt-3">
                    {canVerifyMaterialBatch(user) ? (
                      <div className="space-y-2">
                        <input
                          value={verifierNoteMap[b.id] ?? ''}
                          onChange={(e) =>
                            setVerifierNoteMap((prev) => ({ ...prev, [b.id]: e.target.value }))
                          }
                          placeholder="Catatan audit resmi Lembaga Verifikasi (opsional)..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleOfficialVerify(b, 'SAH')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Sahkan Batch (SAH)
                          </button>
                          <button
                            onClick={() => handleOfficialVerify(b, 'REVISI')}
                            className="rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                          >
                            Minta Revisi
                          </button>
                          <button
                            onClick={() => handleOfficialVerify(b, 'DITOLAK')}
                            className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1.5 text-[11px] font-medium text-stone-500">
                        <Lock className="h-3.5 w-3.5" />
                        Tombol pengesahan terkunci — hanya dapat dilakukan oleh akun Lembaga Verifikasi (Ibu Ratna).
                      </div>
                    )}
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
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <strong>Perlindungan Pihak Lemah (Dimensi Social):</strong> Pemasok kecil yang belum memiliki dokumen SVLK lengkap tidak diputus aksesnya dari ekosistem. Dinas Perindustrian mendampingi melalui <strong>Klinik Dokumen</strong> selama masa tenggang pembinaan.
            </div>
          </div>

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
                <p className="mt-2 text-xs text-amber-800">
                  Masa tenggang akses pasar hingga: <strong>{sup.grace_period_until}</strong> • Jadwal Klinik Berikutnya: <strong>{sup.next_clinic_date}</strong>
                </p>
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
    </div>
  );
};
