import { db } from '../db/database';
import type {
  MaterialBatch,
  PilotLocation,
  Supplier,
  UserAccount,
  VerificationRecord,
  VerificationStatus,
} from '../types';
import { ApiError, apiRequest, uploadFileToServer } from './apiClient';
import { computeSha256Hex, generateUuid } from './cryptoService';
import { enqueueOfflineMutation, pullSnapshotFromServer, recordAuditLog } from './syncService';

export interface CreateBatchInput {
  supplier_id: string;
  workshop_id: string;
  material_type: string;
  volume_m3: number;
  is_partial_doc: boolean;
  file?: File | null;
  doc_reference_name?: string;
}

export async function createBatchRecord(
  input: CreateBatchInput,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: MaterialBatch; synced: boolean }> {
  let doc_filename = input.doc_reference_name?.trim() || '';
  let doc_file_url: string | undefined;
  let doc_sha256_hash = '';

  if (input.file) {
    doc_filename = input.file.name;
    if (!isOffline) {
      try {
        const uploaded = await uploadFileToServer(input.file, 'docs');
        doc_file_url = uploaded.url;
        doc_sha256_hash = uploaded.sha256;
      } catch (err) {
        if (err instanceof ApiError) throw err;
        // Offline fallback: compute SHA-256 directly on local file bytes
        const buf = await input.file.arrayBuffer();
        doc_sha256_hash = await computeSha256Hex(buf);
      }
    } else {
      const buf = await input.file.arrayBuffer();
      doc_sha256_hash = await computeSha256Hex(buf);
    }
  } else {
    if (!doc_filename) {
      throw new Error('Pilih file dokumen legalitas (JPG/PNG/PDF) atau masukkan nomor dokumen.');
    }
    doc_sha256_hash = await computeSha256Hex(
      `${doc_filename}|${input.supplier_id}|${input.material_type}|${input.volume_m3}`
    );
  }

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: MaterialBatch }>('/api/batches', {
        method: 'POST',
        body: {
          supplier_id: input.supplier_id,
          workshop_id: input.workshop_id,
          material_type: input.material_type.trim(),
          volume_m3: input.volume_m3,
          doc_filename,
          doc_file_url,
          doc_sha256_hash,
          is_partial_doc: input.is_partial_doc,
        },
      });
      await db.material_batches.put(resp.item);
      await pullSnapshotFromServer();
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  // Offline duplicate check against local IndexedDB
  const existingDup = await db.material_batches
    .where('doc_sha256_hash')
    .equals(doc_sha256_hash)
    .first();
  if (existingDup) {
    await recordAuditLog({
      user,
      action: 'DUPLICATE_HASH_BLOCKED',
      target_entity: 'material_batches',
      target_id: existingDup.batch_code,
      summary: `Blokir offline dokumen duplikat (SHA-256 cocok dengan ${existingDup.batch_code}).`,
    });
    throw new Error(
      `Dokumen ditolak otomatis: sidik jari SHA-256 identik dengan batch ${existingDup.batch_code}.`
    );
  }

  const supplier = await db.suppliers.get(input.supplier_id);
  const workshop = await db.workshops.get(input.workshop_id);
  if (!supplier || !workshop) throw new Error('Pemasok atau bengkel tidak ditemukan.');

  const allBatches = await db.material_batches.toArray();
  const batchCode = `BCH-${new Date().getFullYear()}-${String(allBatches.length + 1).padStart(3, '0')}`;
  const id = `bch-${generateUuid().slice(0, 8)}`;
  const now = new Date().toISOString();

  const initialStatus: VerificationStatus =
    supplier.scale === 'KECIL' && input.is_partial_doc
      ? 'TERVERIFIKASI_BERTAHAP'
      : 'MENUNGGU_VERIFIKASI';

  const localBatch: MaterialBatch = {
    id,
    batch_code: batchCode,
    supplier_id: supplier.id,
    supplier_name: supplier.name,
    supplier_scale: supplier.scale,
    workshop_id: workshop.id,
    workshop_name: workshop.name,
    location: workshop.location,
    material_type: input.material_type.trim(),
    volume_m3: input.volume_m3,
    doc_filename,
    doc_file_url,
    doc_sha256_hash,
    is_partial_doc: input.is_partial_doc,
    verification_status: initialStatus,
    verifier_notes:
      initialStatus === 'TERVERIFIKASI_BERTAHAP'
        ? `Diterima inklusif dalam Masa Pembinaan Klinik Dokumen Dinas.`
        : undefined,
    version: 1,
    sync_status: 'PENDING',
    created_at: now,
    updated_at: now,
  };

  localBatch.sync_status = await enqueueOfflineMutation({
    entity: 'material_batches',
    entity_id: id,
    operation: 'CREATE',
    summary: `Catat Batch ${batchCode} (${supplier.name})`,
    payload: localBatch,
    isOffline: true,
  });

  await db.material_batches.put(localBatch);
  await recordAuditLog({
    user,
    action: 'CREATE_BATCH_HASH',
    target_entity: 'material_batches',
    target_id: batchCode,
    summary: `Mencatat batch ${batchCode} secara offline (SHA-256: ${doc_sha256_hash.slice(0, 12)}...).`,
  });

  return { item: localBatch, synced: false };
}

export async function reviseBatchDocumentRecord(
  batch: MaterialBatch,
  file: File,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: MaterialBatch; synced: boolean }> {
  let doc_file_url: string | undefined;
  let doc_sha256_hash = '';

  if (!isOffline) {
    try {
      const uploaded = await uploadFileToServer(file, 'docs');
      doc_file_url = uploaded.url;
      doc_sha256_hash = uploaded.sha256;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      doc_sha256_hash = await computeSha256Hex(await file.arrayBuffer());
    }
  } else {
    doc_sha256_hash = await computeSha256Hex(await file.arrayBuffer());
  }

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: MaterialBatch }>(`/api/batches/${batch.id}/revise`, {
        method: 'PATCH',
        body: {
          doc_filename: file.name,
          doc_file_url,
          doc_sha256_hash,
        },
      });
      await db.material_batches.put(resp.item);
      await pullSnapshotFromServer();
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  const now = new Date().toISOString();
  const updated: MaterialBatch = {
    ...batch,
    doc_filename: file.name,
    doc_file_url: doc_file_url ?? batch.doc_file_url,
    doc_sha256_hash,
    is_partial_doc: false,
    verification_status: 'MENUNGGU_VERIFIKASI',
    verifier_notes: 'Dokumen revisi diunggah secara offline, menunggu sinkronisasi & verifikasi.',
    sync_status: 'PENDING',
    updated_at: now,
  };

  updated.sync_status = await enqueueOfflineMutation({
    entity: 'material_batches',
    entity_id: batch.id,
    operation: 'UPDATE',
    base_version: batch.version ?? 1,
    summary: `Unggah revisi dokumen ${batch.batch_code} (${file.name})`,
    payload: {
      doc_filename: file.name,
      doc_file_url,
      doc_sha256_hash,
      is_partial_doc: false,
      verification_status: 'MENUNGGU_VERIFIKASI',
      verifier_notes: updated.verifier_notes,
    },
    isOffline: true,
  });

  await db.material_batches.put(updated);
  await recordAuditLog({
    user,
    action: 'REVISE_BATCH_DOC',
    target_entity: 'material_batches',
    target_id: batch.batch_code,
    summary: `Mengunggah revisi dokumen ${file.name} secara offline.`,
  });

  return { item: updated, synced: false };
}

export async function createSupplierRecord(input: {
  name: string;
  scale: 'KECIL' | 'BESAR';
  location: PilotLocation;
  material_focus: string;
  grace_period_until?: string;
  next_clinic_date?: string;
  docs_completed: string[];
  docs_missing: string[];
}): Promise<Supplier> {
  const resp = await apiRequest<{ item: Supplier }>('/api/batches/suppliers', {
    method: 'POST',
    body: input,
  });
  await db.suppliers.put(resp.item);
  await pullSnapshotFromServer();
  return resp.item;
}

export async function updateSupplierClinicRecord(
  supplierId: string,
  payload: {
    complete_doc?: string;
    next_clinic_date?: string;
    grace_period_until?: string;
  }
): Promise<{ item: Supplier; promoted_batches: number }> {
  const resp = await apiRequest<{ item: Supplier; promoted_batches: number }>(
    `/api/batches/suppliers/${supplierId}/clinic`,
    {
      method: 'PATCH',
      body: payload,
    }
  );
  await db.suppliers.put(resp.item);
  await pullSnapshotFromServer();
  return resp;
}

export async function submitOfficialVerificationRecord(
  batchId: string,
  decision: 'SAH' | 'REVISI' | 'DITOLAK',
  notes: string
): Promise<{ item: MaterialBatch; record: VerificationRecord }> {
  const resp = await apiRequest<{ item: MaterialBatch; record: VerificationRecord }>(
    `/api/batches/${batchId}/verify`,
    {
      method: 'POST',
      body: { decision, notes },
    }
  );
  await db.material_batches.put(resp.item);
  await db.verification_records.put(resp.record);
  await pullSnapshotFromServer();
  return resp;
}
