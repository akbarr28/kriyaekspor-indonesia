import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';

export const batchesRouter = Router();

function formatBatch(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    batch_code: String(row.batch_code),
    supplier_id: String(row.supplier_id),
    supplier_name: String(row.supplier_name),
    supplier_scale: String(row.supplier_scale),
    workshop_id: String(row.workshop_id),
    workshop_name: String(row.workshop_name),
    location: String(row.location),
    material_type: String(row.material_type),
    volume_m3: Number(row.volume_m3),
    doc_filename: String(row.doc_filename),
    doc_file_url: row.doc_file_url ? String(row.doc_file_url) : undefined,
    doc_sha256_hash: String(row.doc_sha256_hash),
    is_partial_doc: Boolean(row.is_partial_doc),
    verification_status: String(row.verification_status),
    verifier_notes: row.verifier_notes ? String(row.verifier_notes) : undefined,
    verified_by: row.verified_by ? String(row.verified_by) : undefined,
    verified_at: row.verified_at ? String(row.verified_at) : undefined,
    version: Number(row.version || 1),
    sync_status: 'SYNCED' as const,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function nextBatchCode(): string {
  const rows = sqlite
    .prepare('SELECT batch_code FROM material_batches ORDER BY batch_code DESC')
    .all() as { batch_code: string }[];
  let maxNum = 0;
  for (const r of rows) {
    const m = r.batch_code.match(/BCH-\d{4}-(\d+)/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  const year = new Date().getFullYear();
  return `BCH-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

batchesRouter.get('/', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const rows = sqlite
    .prepare('SELECT * FROM material_batches ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  res.json({ items: rows.map(formatBatch) });
});

// US-06: Create new material batch with SHA-256 anti-duplication & inclusive small-supplier status
batchesRouter.post(
  '/',
  requireAuth,
  requireRole('PEMASOK', 'PERAJIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const supplier_id = String(req.body?.supplier_id || user.supplier_id || '').trim();
    const workshop_id = String(req.body?.workshop_id || user.workshop_id || '').trim();
    const material_type = String(req.body?.material_type || '').trim();
    const volume_m3 = Number(req.body?.volume_m3);
    const doc_filename = String(req.body?.doc_filename || '').trim();
    const doc_file_url = req.body?.doc_file_url ? String(req.body.doc_file_url) : null;
    const doc_sha256_hash = String(req.body?.doc_sha256_hash || '').trim().toLowerCase();
    const is_partial_doc = Boolean(req.body?.is_partial_doc);

    if (!material_type || !doc_filename || !doc_sha256_hash) {
      res.status(400).json({ error: 'Jenis bahan, berkas dokumen, dan hash SHA-256 wajib diisi.' });
      return;
    }
    if (!Number.isFinite(volume_m3) || volume_m3 <= 0) {
      res.status(400).json({ error: 'Volume batch harus lebih besar dari 0 m³.' });
      return;
    }

    const supplier = sqlite
      .prepare('SELECT * FROM suppliers WHERE id = ?')
      .get(supplier_id) as Record<string, unknown> | undefined;
    const workshop = sqlite
      .prepare('SELECT * FROM workshops WHERE id = ?')
      .get(workshop_id) as Record<string, unknown> | undefined;

    if (!supplier || !workshop) {
      res.status(400).json({ error: 'Pemasok dan bengkel penerima harus valid.' });
      return;
    }

    // Anti-duplication check across all batches
    const duplicate = sqlite
      .prepare('SELECT batch_code FROM material_batches WHERE doc_sha256_hash = ?')
      .get(doc_sha256_hash) as { batch_code: string } | undefined;

    if (duplicate) {
      recordServerAudit({
        actor_id: user.id,
        actor_name: user.name,
        actor_role: user.role,
        action: 'DUPLICATE_HASH_BLOCKED',
        target_entity: 'material_batches',
        target_id: duplicate.batch_code,
        summary: `Sistem memblokir unggahan dokumen duplikat (SHA-256 identik dengan batch ${duplicate.batch_code}).`,
      });
      res.status(409).json({
        error: `Dokumen ditolak otomatis: sidik jari SHA-256 identik dengan batch ${duplicate.batch_code}.`,
      });
      return;
    }

    const id = `bch-${crypto.randomBytes(4).toString('hex')}`;
    const batch_code = nextBatchCode();
    const now = new Date().toISOString();

    const initialStatus =
      supplier.scale === 'KECIL' && is_partial_doc
        ? 'TERVERIFIKASI_BERTAHAP'
        : 'MENUNGGU_VERIFIKASI';

    const initialNotes =
      initialStatus === 'TERVERIFIKASI_BERTAHAP'
        ? `Diterima inklusif dalam Masa Pembinaan Klinik Dokumen Dinas (tenggat ${
            supplier.grace_period_until || '90 hari'
          }).`
        : null;

    sqlite
      .prepare(
        `INSERT INTO material_batches (
          id, batch_code, supplier_id, supplier_name, supplier_scale, workshop_id, workshop_name,
          location, material_type, volume_m3, doc_filename, doc_file_url, doc_sha256_hash,
          is_partial_doc, verification_status, verifier_notes, verified_by, verified_at, version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 1, ?, ?)`
      )
      .run(
        id,
        batch_code,
        String(supplier.id),
        String(supplier.name),
        String(supplier.scale),
        String(workshop.id),
        String(workshop.name),
        String(workshop.location),
        material_type,
        volume_m3,
        doc_filename,
        doc_file_url,
        doc_sha256_hash,
        is_partial_doc ? 1 : 0,
        initialStatus,
        initialNotes,
        now,
        now
      );

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'CREATE_BATCH_HASH',
      target_entity: 'material_batches',
      target_id: batch_code,
      summary: `Mencatat batch ${batch_code} (${material_type}, ${volume_m3} m³) — status ${initialStatus}, SHA-256 ${doc_sha256_hash.slice(0, 12)}...`,
    });

    const created = sqlite
      .prepare('SELECT * FROM material_batches WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.status(201).json({ item: formatBatch(created) });
  }
);

// US-06: Upload revised / completed document for a batch in REVISI or TERVERIFIKASI_BERTAHAP
batchesRouter.patch(
  '/:id/revise',
  requireAuth,
  requireRole('PEMASOK', 'PERAJIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const id = String(req.params.id);
    const doc_filename = String(req.body?.doc_filename || '').trim();
    const doc_file_url = req.body?.doc_file_url ? String(req.body.doc_file_url) : null;
    const doc_sha256_hash = String(req.body?.doc_sha256_hash || '').trim().toLowerCase();

    if (!doc_filename || !doc_sha256_hash) {
      res.status(400).json({ error: 'Berkas dokumen revisi dan hash SHA-256 wajib disediakan.' });
      return;
    }

    const existing = sqlite
      .prepare('SELECT * FROM material_batches WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Batch tidak ditemukan.' });
      return;
    }
    if (!['REVISI', 'TERVERIFIKASI_BERTAHAP'].includes(String(existing.verification_status))) {
      res.status(400).json({
        error: 'Hanya batch berstatus REVISI atau TERVERIFIKASI_BERTAHAP yang dapat diunggah ulang dokumennya.',
      });
      return;
    }

    const duplicate = sqlite
      .prepare('SELECT batch_code FROM material_batches WHERE doc_sha256_hash = ? AND id != ?')
      .get(doc_sha256_hash, id) as { batch_code: string } | undefined;
    if (duplicate) {
      recordServerAudit({
        actor_id: user.id,
        actor_name: user.name,
        actor_role: user.role,
        action: 'DUPLICATE_HASH_BLOCKED',
        target_entity: 'material_batches',
        target_id: duplicate.batch_code,
        summary: `Dokumen revisi untuk ${existing.batch_code} ditolak karena SHA-256 duplikat dengan ${duplicate.batch_code}.`,
      });
      res.status(409).json({
        error: `Dokumen revisi ditolak: SHA-256 identik dengan batch ${duplicate.batch_code}.`,
      });
      return;
    }

    const now = new Date().toISOString();
    sqlite
      .prepare(
        `UPDATE material_batches SET
          doc_filename = ?, doc_file_url = COALESCE(?, doc_file_url), doc_sha256_hash = ?,
          is_partial_doc = 0, verification_status = 'MENUNGGU_VERIFIKASI',
          verifier_notes = 'Dokumen revisi/lengkap telah diunggah, menunggu pemeriksaan Lembaga Verifikasi.',
          version = version + 1, updated_at = ?
         WHERE id = ?`
      )
      .run(doc_filename, doc_file_url, doc_sha256_hash, now, id);

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'REVISE_BATCH_DOC',
      target_entity: 'material_batches',
      target_id: String(existing.batch_code),
      summary: `Mengunggah dokumen revisi (${doc_filename}) untuk ${existing.batch_code}; status kembali ke MENUNGGU_VERIFIKASI.`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM material_batches WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ item: formatBatch(updated) });
  }
);
