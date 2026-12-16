import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { initSchema, recordServerAudit, sqlite } from './db';
import { seedServerDatabaseIfEmpty } from './seed';
import { computeFileSha256, uploadMiddleware, UPLOADS_ROOT } from './upload';
import {
  type AuthenticatedRequest,
  type AuthUser,
  handleGetMe,
  handleLogin,
  handleLogout,
  requireAuth,
  requireRole,
} from './auth';
import { workshopsRouter } from './routes/workshops';
import { designsRouter } from './routes/designs';
import { ordersRouter } from './routes/orders';
import { batchesRouter } from './routes/batches';
import { qcRouter } from './routes/qc';
import { privateCostsRouter } from './routes/privateCosts';
import { governanceRouter, openAdapterRouter } from './routes/governance';

initSchema();
seedServerDatabaseIfEmpty();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Public non-restricted uploads (docs, qc photos, thumbnails).
// Blueprints directory is NOT served statically here so Tier-2 IP remains protected.
app.use('/uploads/docs', express.static(path.join(UPLOADS_ROOT, 'docs')));
app.use('/uploads/qc', express.static(path.join(UPLOADS_ROOT, 'qc')));
app.use('/uploads/thumbnails', express.static(path.join(UPLOADS_ROOT, 'thumbnails')));

export function mapSnapshotForUser(user: AuthUser) {
  const workshops = (
    sqlite.prepare('SELECT * FROM workshops ORDER BY name ASC').all() as Record<string, unknown>[]
  ).map((w) => ({
    ...w,
    is_active_30d: Boolean(w.is_active_30d),
    has_new_buyer_12m: Boolean(w.has_new_buyer_12m),
    sync_status: 'SYNCED',
  }));

  const rawGrants = sqlite
    .prepare('SELECT * FROM design_access_grants ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];

  const designs = ['DESAINER', 'PERAJIN', 'EKSPORTIR', 'ADMIN'].includes(user.role)
    ? (
        sqlite.prepare('SELECT * FROM designs ORDER BY created_at DESC').all() as Record<
          string,
          unknown
        >[]
      ).map((d) => {
        const isOwner = user.role === 'DESAINER' && d.designer_id === user.id;
        const isOpen = d.access_level === 'OPEN';
        const hasApprovedGrant = rawGrants.some(
          (g) => g.design_id === d.id && g.requester_id === user.id && g.status === 'APPROVED'
        );
        const fullSpecs = JSON.parse(String(d.blueprint_specs_json || '{}'));

        return {
          id: d.id,
          designer_id: d.designer_id,
          designer_name: d.designer_name,
          title: d.title,
          category: d.category,
          location_origin: d.location_origin,
          public_summary: d.public_summary,
          dimensions_public: d.dimensions_public,
          access_level: d.access_level,
          thumbnail_url: d.thumbnail_url ?? undefined,
          blueprint_url:
            isOwner || isOpen || hasApprovedGrant ? (d.blueprint_url ?? undefined) : undefined,
          blueprint_specs:
            isOwner || isOpen || hasApprovedGrant
              ? fullSpecs
              : {
                  wood_grade: 'Terkunci (Perlu Izin Desainer)',
                  moisture_max_pct: fullSpecs.moisture_max_pct ?? 12,
                  joinery_detail: 'Terkunci',
                  finish_coat: 'Terkunci',
                  tolerance_mm: fullSpecs.tolerance_mm ?? 1,
                  cad_filename: 'Terkunci',
                  secret_notes: '',
                },
          version: Number(d.version || 1),
          created_at: d.created_at,
          updated_at: d.updated_at,
        };
      })
    : [];

  const ownedDesignIds = new Set(
    designs.filter((d) => d.designer_id === user.id).map((d) => String(d.id))
  );

  const design_access_grants =
    user.role === 'DESAINER'
      ? rawGrants.filter((g) => ownedDesignIds.has(String(g.design_id)))
      : user.role === 'ADMIN'
      ? rawGrants
      : ['PERAJIN', 'EKSPORTIR'].includes(user.role)
      ? rawGrants.filter((g) => g.requester_id === user.id)
      : [];

  const suppliers =
    user.role === 'DESAINER'
      ? []
      : (
          (user.role === 'PEMASOK' && user.supplier_id
            ? sqlite.prepare('SELECT * FROM suppliers WHERE id = ?').all(user.supplier_id)
            : sqlite.prepare('SELECT * FROM suppliers ORDER BY name ASC').all()) as Record<
            string,
            unknown
          >[]
        ).map((s) => ({
          id: s.id,
          name: s.name,
          scale: s.scale,
          location: s.location,
          material_focus: s.material_focus,
          coaching_status: s.coaching_status,
          grace_period_until: s.grace_period_until ?? undefined,
          next_clinic_date: s.next_clinic_date ?? undefined,
          docs_completed: JSON.parse(String(s.docs_completed_json || '[]')),
          docs_missing: JSON.parse(String(s.docs_missing_json || '[]')),
          version: Number(s.version || 1),
          updated_at: s.updated_at,
        }));

  const material_batches =
    user.role === 'DESAINER'
      ? []
      : (
          (user.role === 'PEMASOK' && user.supplier_id
            ? sqlite
                .prepare('SELECT * FROM material_batches WHERE supplier_id = ? ORDER BY created_at DESC')
                .all(user.supplier_id)
            : user.role === 'PERAJIN' && user.workshop_id
            ? sqlite
                .prepare('SELECT * FROM material_batches WHERE workshop_id = ? ORDER BY created_at DESC')
                .all(user.workshop_id)
            : sqlite
                .prepare('SELECT * FROM material_batches ORDER BY created_at DESC')
                .all()) as Record<string, unknown>[]
        ).map((b) => ({
          ...b,
          doc_file_url: b.doc_file_url ?? undefined,
          verifier_notes: b.verifier_notes ?? undefined,
          verified_by: b.verified_by ?? undefined,
          verified_at: b.verified_at ?? undefined,
          is_partial_doc: Boolean(b.is_partial_doc),
          sync_status: 'SYNCED',
        }));

  const verification_records =
    user.role === 'DESAINER'
      ? []
      : sqlite.prepare('SELECT * FROM verification_records ORDER BY verified_at DESC').all();

  const orders = ['DESAINER', 'PEMASOK'].includes(user.role)
    ? []
    : (
        (user.role === 'PERAJIN' && user.workshop_id
          ? sqlite
              .prepare(
                `SELECT DISTINCT o.* FROM orders o
                 LEFT JOIN work_allocations a ON a.order_id = o.id
                 WHERE o.primary_workshop_id = ? OR a.workshop_id = ?
                 ORDER BY o.order_code DESC`
              )
              .all(user.workshop_id, user.workshop_id)
          : user.role === 'EKSPORTIR'
          ? sqlite
              .prepare('SELECT * FROM orders WHERE exporter_id = ? ORDER BY order_code DESC')
              .all(user.id)
          : sqlite.prepare('SELECT * FROM orders ORDER BY order_code DESC').all()) as Record<
          string,
          unknown
        >[]
      ).map((o) => ({
        id: o.id,
        order_code: o.order_code,
        exporter_id: o.exporter_id,
        exporter_name: o.exporter_name,
        buyer_name: o.buyer_name,
        buyer_country: o.buyer_country,
        is_new_buyer_12m: Boolean(o.is_new_buyer_12m),
        design_id: o.design_id,
        design_title: o.design_title,
        primary_workshop_id: o.primary_workshop_id,
        primary_workshop_name: o.primary_workshop_name,
        location: o.location,
        batch_id: o.batch_id,
        batch_code: o.batch_code,
        consolidation_id: o.consolidation_id ?? undefined,
        quantity: Number(o.quantity),
        spec_version: Number(o.spec_version),
        spec_revisions: JSON.parse(String(o.spec_revisions_json || '[]')),
        agreed_price_total: Number(o.agreed_price_total),
        negotiation_notes: o.negotiation_notes ?? undefined,
        status: o.status,
        drying_days_required: Number(o.drying_days_required),
        lead_time_days: Number(o.lead_time_days),
        ordered_at: o.ordered_at,
        target_ship_date: o.target_ship_date,
        shipped_at: o.shipped_at ?? undefined,
        version: Number(o.version || 1),
        sync_status: 'SYNCED',
        updated_at: o.updated_at,
      }));

  const work_allocations =
    user.role === 'PERAJIN' && user.workshop_id
      ? sqlite
          .prepare('SELECT * FROM work_allocations WHERE workshop_id = ? ORDER BY updated_at DESC')
          .all(user.workshop_id)
      : ['EKSPORTIR', 'ADMIN'].includes(user.role)
      ? sqlite.prepare('SELECT * FROM work_allocations ORDER BY updated_at DESC').all()
      : [];

  const qc_inspections = ['DESAINER', 'PEMASOK'].includes(user.role)
    ? []
    : (
        (user.role === 'PERAJIN' && user.workshop_id
          ? sqlite
              .prepare('SELECT * FROM qc_inspections WHERE workshop_id = ? ORDER BY inspected_at DESC')
              .all(user.workshop_id)
          : sqlite
              .prepare('SELECT * FROM qc_inspections ORDER BY inspected_at DESC')
              .all()) as Record<string, unknown>[]
      ).map((q) => ({
        ...q,
        check_dimension: Boolean(q.check_dimension),
        check_moisture_ok: Boolean(q.check_moisture_ok),
        check_finishing: Boolean(q.check_finishing),
        check_spec_match: Boolean(q.check_spec_match),
        passed: Boolean(q.passed),
        photo_url: q.photo_url ?? undefined,
        sync_status: 'SYNCED',
      }));

  const shipment_consolidations = ['EKSPORTIR', 'ADMIN'].includes(user.role)
    ? (
        sqlite
          .prepare('SELECT * FROM shipment_consolidations ORDER BY created_at DESC')
          .all() as Record<string, unknown>[]
      ).map((c) => ({
        id: c.id,
        consolidation_code: c.consolidation_code,
        origin_hub: c.origin_hub,
        container_type: c.container_type,
        order_ids: JSON.parse(String(c.order_ids_json || '[]')),
        total_units: Number(c.total_units),
        departure_date: c.departure_date,
        status: c.status,
        created_by: c.created_by,
        created_at: c.created_at,
        updated_at: c.updated_at,
      }))
    : [];

  // TIER 3 DATA ISOLATION AT SERVER LEVEL:
  // Only the owning PERAJIN receives their workshop_private_costs rows.
  const workshop_private_costs =
    user.role === 'PERAJIN' && user.workshop_id
      ? (
          sqlite
            .prepare('SELECT * FROM workshop_private_costs WHERE workshop_id = ? ORDER BY updated_at DESC')
            .all(user.workshop_id) as Record<string, unknown>[]
        ).map((c) => ({
          ...c,
          notes: c.notes ?? undefined,
          sync_status: 'SYNCED',
        }))
      : [];

  // Anonymized margin aggregates for MOV dashboard (zero workshop identity / zero HPP exposure)
  const anonymized_margins = sqlite
    .prepare(
      `SELECT w.location, c.net_margin_pct
       FROM workshop_private_costs c
       JOIN workshops w ON w.id = c.workshop_id`
    )
    .all() as { location: string; net_margin_pct: number }[];

  // Audit logs strictly restricted per API_CONTRACT.md Table 2.1:
  // ADMIN, DINAS, VERIFIER -> full audit logs
  // DESAINER -> ONLY IP access logs on designs owned by this designer
  // PERAJIN, PEMASOK, EKSPORTIR -> [] (no audit log access)
  const audit_logs =
    user.role === 'ADMIN' || user.role === 'DINAS' || user.role === 'VERIFIER'
      ? sqlite.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200').all()
      : user.role === 'DESAINER'
      ? sqlite
          .prepare(
            `SELECT a.* FROM audit_logs a
             JOIN designs d ON d.id = a.target_id
             WHERE a.target_entity = 'designs' AND d.designer_id = ?
             ORDER BY a.created_at DESC LIMIT 100`
          )
          .all(user.id)
      : [];

  return {
    server_time: new Date().toISOString(),
    workshops,
    designs,
    design_access_grants,
    suppliers,
    material_batches,
    verification_records,
    orders,
    work_allocations,
    qc_inspections,
    shipment_consolidations,
    workshop_private_costs,
    anonymized_margins,
    audit_logs,
  };
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, database: 'sqlite', timestamp: new Date().toISOString() });
});

// ================= AUTH ENDPOINTS (US-11) =================
app.post('/api/auth/login', handleLogin);
app.post('/api/auth/logout', requireAuth, handleLogout);
app.get('/api/auth/me', requireAuth, handleGetMe);

// ================= WORKSHOPS ENDPOINTS (US-01) =================
app.use('/api/workshops', workshopsRouter);

// ================= DESIGNS ENDPOINTS (US-02 & US-03) =================
app.use('/api/designs', designsRouter);

// ================= ORDERS ENDPOINTS (US-04, US-05, US-13, US-14) =================
app.use('/api/orders', ordersRouter);

// ================= BATCHES & LEGALITY ENDPOINTS (US-06, US-07, US-08) =================
app.use('/api/batches', batchesRouter);

// ================= QC INSPECTIONS ENDPOINTS (US-09) =================
app.use('/api/qc', qcRouter);

// Tier-3 Private Costs Router (strictly PERAJIN only — US-15)
app.use('/api/private-costs', privateCostsRouter);

// Governance, MOV & Open Export Router (US-12 & US-17)
app.use('/api/governance', governanceRouter);
app.use('/api/v1', openAdapterRouter);

// Immutable Audit Log Endpoint (strictly ADMIN, DINAS, VERIFIER, or DESAINER for own design IP logs)
app.get(
  '/api/audit-logs',
  requireAuth,
  requireRole('ADMIN', 'DINAS', 'VERIFIER', 'DESAINER'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const rows =
      user.role === 'DESAINER'
        ? sqlite
            .prepare(
              `SELECT a.* FROM audit_logs a
               JOIN designs d ON d.id = a.target_id
               WHERE a.target_entity = 'designs' AND d.designer_id = ?
               ORDER BY a.created_at DESC LIMIT 100`
            )
            .all(user.id)
        : sqlite.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200').all();
    res.json({ items: rows });
  }
);

// Authenticated File Upload Endpoint
app.post(
  '/api/uploads',
  requireAuth,
  uploadMiddleware.single('file'),
  (req: AuthenticatedRequest, res: Response) => {
    if (!req.file) {
      res.status(400).json({ error: 'Berkas tidak ditemukan pada permintaan unggahan.' });
      return;
    }
    const relPath = path.relative(UPLOADS_ROOT, req.file.path).replace(/\\/g, '/');
    const sha256 = computeFileSha256(req.file.path);
    res.status(201).json({
      url: `/uploads/${relPath}`,
      filename: req.file.originalname,
      stored_filename: req.file.filename,
      mime_type: req.file.mimetype,
      size_bytes: req.file.size,
      sha256,
    });
  }
);

// Authenticated Sync Snapshot Pull
app.get('/api/sync/snapshot', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json(mapSnapshotForUser(req.user!));
});

// Authenticated Offline Outbox Push with Server-Side RBAC & Optimistic Concurrency Check
interface SyncMutationItem {
  id: string;
  entity: string;
  entity_id: string;
  operation: 'CREATE' | 'UPDATE';
  base_version?: number;
  payload: Record<string, unknown>;
  summary?: string;
}

const strOrNull = (v: unknown): string | null =>
  v === undefined || v === null ? null : String(v);
const numOrNull = (v: unknown): number | null =>
  v === undefined || v === null ? null : Number(v);

app.post('/api/sync/push', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const mutations = Array.isArray(req.body?.mutations)
    ? (req.body.mutations as SyncMutationItem[])
    : [];

  const results: { id: string; status: 'SYNCED' | 'CONFLICT' | 'ERROR'; message?: string }[] = [];
  const now = new Date().toISOString();

  for (const m of mutations) {
    try {
      const p = m.payload || {};
      if (m.entity === 'workshops') {
        if (user.role !== 'ADMIN' && !(user.role === 'PERAJIN' && user.workshop_id === m.entity_id)) {
          results.push({ id: m.id, status: 'ERROR', message: 'Akses ditolak untuk mengubah bengkel ini.' });
          continue;
        }
        const existing = sqlite
          .prepare('SELECT version FROM workshops WHERE id = ?')
          .get(m.entity_id) as { version: number } | undefined;
        if (existing && m.base_version && existing.version > m.base_version) {
          results.push({
            id: m.id,
            status: 'CONFLICT',
            message: `Konflik versi bengkel (server v${existing.version} > lokal v${m.base_version}).`,
          });
          continue;
        }
        if (existing) {
          sqlite
            .prepare(
              `UPDATE workshops SET
                name = COALESCE(?, name),
                owner_name = COALESCE(?, owner_name),
                location = COALESCE(?, location),
                specialty = COALESCE(?, specialty),
                weekly_capacity_units = COALESCE(?, weekly_capacity_units),
                used_capacity_units = COALESCE(?, used_capacity_units),
                is_active_30d = COALESCE(?, is_active_30d),
                has_new_buyer_12m = COALESCE(?, has_new_buyer_12m),
                version = version + 1,
                updated_at = ?
               WHERE id = ?`
            )
            .run(
              strOrNull(p.name),
              strOrNull(p.owner_name),
              strOrNull(p.location),
              strOrNull(p.specialty),
              numOrNull(p.weekly_capacity_units),
              numOrNull(p.used_capacity_units),
              p.is_active_30d !== undefined ? (p.is_active_30d ? 1 : 0) : null,
              p.has_new_buyer_12m !== undefined ? (p.has_new_buyer_12m ? 1 : 0) : null,
              now,
              m.entity_id
            );
        } else if (m.operation === 'CREATE' && user.role === 'ADMIN') {
          sqlite
            .prepare(
              `INSERT INTO workshops (
                id, name, owner_name, location, specialty,
                weekly_capacity_units, used_capacity_units, is_active_30d, has_new_buyer_12m, version, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)`
            )
            .run(
              m.entity_id,
              String(p.name),
              String(p.owner_name),
              String(p.location),
              String(p.specialty),
              Number(p.weekly_capacity_units),
              Number(p.used_capacity_units || 0),
              p.is_active_30d !== false ? 1 : 0,
              now
            );
        }
        results.push({ id: m.id, status: 'SYNCED' });
      } else if (m.entity === 'orders') {
        const existing = sqlite
          .prepare('SELECT version, primary_workshop_id, exporter_id FROM orders WHERE id = ?')
          .get(m.entity_id) as { version: number; primary_workshop_id: string; exporter_id: string } | undefined;
        if (m.operation === 'CREATE' && !existing) {
          if (user.role !== 'EKSPORTIR' && user.role !== 'ADMIN') {
            results.push({ id: m.id, status: 'ERROR', message: 'Hanya Eksportir atau Admin yang dapat membuat pesanan.' });
            continue;
          }
          sqlite
            .prepare(
              `INSERT INTO orders (
                id, order_code, exporter_id, exporter_name, buyer_name, buyer_country, is_new_buyer_12m,
                design_id, design_title, primary_workshop_id, primary_workshop_name, location,
                batch_id, batch_code, consolidation_id, quantity, spec_version, spec_revisions_json,
                agreed_price_total, negotiation_notes, status, drying_days_required, lead_time_days,
                ordered_at, target_ship_date, shipped_at, version, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
            )
            .run(
              String(p.id || m.entity_id),
              String(p.order_code),
              String(p.exporter_id),
              String(p.exporter_name),
              String(p.buyer_name),
              String(p.buyer_country),
              p.is_new_buyer_12m ? 1 : 0,
              String(p.design_id),
              String(p.design_title),
              String(p.primary_workshop_id),
              String(p.primary_workshop_name),
              String(p.location),
              String(p.batch_id),
              String(p.batch_code),
              p.consolidation_id ? String(p.consolidation_id) : null,
              Number(p.quantity),
              Number(p.spec_version || 1),
              JSON.stringify(p.spec_revisions || []),
              Number(p.agreed_price_total),
              p.negotiation_notes ? String(p.negotiation_notes) : null,
              String(p.status || 'PENAWARAN'),
              Number(p.drying_days_required || 12),
              Number(p.lead_time_days || 30),
              String(p.ordered_at || now.slice(0, 10)),
              String(p.target_ship_date || now.slice(0, 10)),
              p.shipped_at ? String(p.shipped_at) : null,
              now
            );
          results.push({ id: m.id, status: 'SYNCED' });
        } else if (existing) {
          const canUpdate =
            user.role === 'ADMIN' ||
            (user.role === 'EKSPORTIR' && existing.exporter_id === user.id) ||
            (user.role === 'PERAJIN' && existing.primary_workshop_id === user.workshop_id);
          if (!canUpdate) {
            results.push({ id: m.id, status: 'ERROR', message: 'Akses ditolak untuk mengubah pesanan ini.' });
            continue;
          }
          if (m.base_version && existing.version > m.base_version) {
            results.push({
              id: m.id,
              status: 'CONFLICT',
              message: `Konflik versi pesanan (server v${existing.version} > lokal v${m.base_version}).`,
            });
            continue;
          }
          sqlite
            .prepare(
              `UPDATE orders SET
                status = COALESCE(?, status),
                spec_version = COALESCE(?, spec_version),
                spec_revisions_json = COALESCE(?, spec_revisions_json),
                agreed_price_total = COALESCE(?, agreed_price_total),
                negotiation_notes = COALESCE(?, negotiation_notes),
                consolidation_id = COALESCE(?, consolidation_id),
                shipped_at = COALESCE(?, shipped_at),
                lead_time_days = COALESCE(?, lead_time_days),
                version = version + 1,
                updated_at = ?
               WHERE id = ?`
            )
            .run(
              strOrNull(p.status),
              numOrNull(p.spec_version),
              p.spec_revisions ? JSON.stringify(p.spec_revisions) : null,
              numOrNull(p.agreed_price_total),
              strOrNull(p.negotiation_notes),
              strOrNull(p.consolidation_id),
              strOrNull(p.shipped_at),
              numOrNull(p.lead_time_days),
              now,
              m.entity_id
            );
          results.push({ id: m.id, status: 'SYNCED' });
        } else {
          results.push({ id: m.id, status: 'ERROR', message: 'Pesanan tidak ditemukan di server.' });
        }
      } else if (m.entity === 'material_batches') {
        if (user.role !== 'PEMASOK' && user.role !== 'PERAJIN') {
          results.push({ id: m.id, status: 'ERROR', message: 'Hanya Pemasok atau Perajin yang dapat mencatat batch.' });
          continue;
        }
        // Never allow non-verifier to self-approve SAH/DITOLAK via sync payload
        const requestedStatus = String(p.verification_status || 'MENUNGGU_VERIFIKASI');
        const safeStatus =
          requestedStatus === 'TERVERIFIKASI_BERTAHAP'
            ? 'TERVERIFIKASI_BERTAHAP'
            : 'MENUNGGU_VERIFIKASI';

        const existing = sqlite
          .prepare('SELECT id, version FROM material_batches WHERE id = ?')
          .get(m.entity_id) as { id: string; version: number } | undefined;

        if (m.operation === 'CREATE' && !existing) {
          const dupHash = sqlite
            .prepare('SELECT batch_code FROM material_batches WHERE doc_sha256_hash = ?')
            .get(String(p.doc_sha256_hash || '')) as { batch_code: string } | undefined;
          if (dupHash) {
            results.push({
              id: m.id,
              status: 'CONFLICT',
              message: `Hash SHA-256 duplikat dengan batch ${dupHash.batch_code} di server.`,
            });
            continue;
          }
          sqlite
            .prepare(
              `INSERT INTO material_batches (
                id, batch_code, supplier_id, supplier_name, supplier_scale, workshop_id, workshop_name,
                location, material_type, volume_m3, doc_filename, doc_file_url, doc_sha256_hash,
                is_partial_doc, verification_status, verifier_notes, verified_by, verified_at, version, created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, 1, ?, ?)`
            )
            .run(
              String(p.id || m.entity_id),
              String(p.batch_code),
              String(p.supplier_id),
              String(p.supplier_name),
              String(p.supplier_scale),
              String(p.workshop_id),
              String(p.workshop_name),
              String(p.location),
              String(p.material_type),
              Number(p.volume_m3),
              String(p.doc_filename),
              p.doc_file_url ? String(p.doc_file_url) : null,
              String(p.doc_sha256_hash),
              p.is_partial_doc ? 1 : 0,
              safeStatus,
              p.verifier_notes ? String(p.verifier_notes) : null,
              String(p.created_at || now),
              now
            );
          results.push({ id: m.id, status: 'SYNCED' });
        } else if (existing) {
          sqlite
            .prepare(
              `UPDATE material_batches SET
                doc_filename = COALESCE(?, doc_filename),
                doc_file_url = COALESCE(?, doc_file_url),
                doc_sha256_hash = COALESCE(?, doc_sha256_hash),
                is_partial_doc = COALESCE(?, is_partial_doc),
                verification_status = ?,
                verifier_notes = COALESCE(?, verifier_notes),
                version = version + 1,
                updated_at = ?
               WHERE id = ?`
            )
            .run(
              strOrNull(p.doc_filename),
              strOrNull(p.doc_file_url),
              strOrNull(p.doc_sha256_hash),
              p.is_partial_doc !== undefined ? (p.is_partial_doc ? 1 : 0) : null,
              safeStatus,
              strOrNull(p.verifier_notes),
              now,
              m.entity_id
            );
          results.push({ id: m.id, status: 'SYNCED' });
        }
      } else if (m.entity === 'qc_inspections') {
        if (user.role !== 'PERAJIN' && user.role !== 'ADMIN') {
          results.push({ id: m.id, status: 'ERROR', message: 'Hanya Perajin atau QC Koperasi yang dapat mencatat inspeksi QC.' });
          continue;
        }
        const exists = sqlite
          .prepare('SELECT id FROM qc_inspections WHERE id = ?')
          .get(m.entity_id);
        if (!exists) {
          sqlite
            .prepare(
              `INSERT INTO qc_inspections (
                id, order_id, order_code, workshop_id, location, attempt_no,
                check_dimension, check_moisture_ok, moisture_reading_pct,
                check_finishing, check_spec_match, passed, notes, photo_url,
                inspector_id, inspector_name, inspected_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              String(p.id || m.entity_id),
              String(p.order_id),
              String(p.order_code),
              String(p.workshop_id),
              String(p.location),
              Number(p.attempt_no || 1),
              p.check_dimension ? 1 : 0,
              p.check_moisture_ok ? 1 : 0,
              Number(p.moisture_reading_pct || 12),
              p.check_finishing ? 1 : 0,
              p.check_spec_match ? 1 : 0,
              p.passed ? 1 : 0,
              String(p.notes || ''),
              p.photo_url ? String(p.photo_url) : null,
              user.id,
              user.name,
              String(p.inspected_at || now)
            );
        }
        results.push({ id: m.id, status: 'SYNCED' });
      } else if (m.entity === 'workshop_private_costs') {
        if (user.role !== 'PERAJIN' || !user.workshop_id) {
          results.push({
            id: m.id,
            status: 'ERROR',
            message: 'Akses ditolak: hanya pemilik bengkel yang dapat menyimpan HPP privat.',
          });
          continue;
        }
        const exists = sqlite
          .prepare('SELECT id FROM workshop_private_costs WHERE id = ? AND workshop_id = ?')
          .get(m.entity_id, user.workshop_id);
        if (exists) {
          sqlite
            .prepare(
              `UPDATE workshop_private_costs SET
                material_cost = ?, labor_cost = ?, overhead_cost = ?, revenue_received = ?,
                net_margin_pct = ?, notes = ?, version = version + 1, updated_at = ?
               WHERE id = ? AND workshop_id = ?`
            )
            .run(
              Number(p.material_cost),
              Number(p.labor_cost),
              Number(p.overhead_cost),
              Number(p.revenue_received),
              Number(p.net_margin_pct),
              p.notes ? String(p.notes) : null,
              now,
              m.entity_id,
              user.workshop_id
            );
        } else {
          sqlite
            .prepare(
              `INSERT INTO workshop_private_costs (
                id, workshop_id, order_id, order_code, material_cost, labor_cost, overhead_cost,
                revenue_received, net_margin_pct, notes, version, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
            )
            .run(
              String(p.id || m.entity_id),
              user.workshop_id,
              String(p.order_id),
              String(p.order_code),
              Number(p.material_cost),
              Number(p.labor_cost),
              Number(p.overhead_cost),
              Number(p.revenue_received),
              Number(p.net_margin_pct),
              p.notes ? String(p.notes) : null,
              now
            );
        }
        results.push({ id: m.id, status: 'SYNCED' });
      } else {
        results.push({ id: m.id, status: 'SYNCED' });
      }
    } catch (err) {
      results.push({
        id: m.id,
        status: 'ERROR',
        message: err instanceof Error ? err.message : 'Gagal menyinkronkan mutasi.',
      });
    }
  }

  const syncedCount = results.filter((r) => r.status === 'SYNCED').length;
  const conflictCount = results.filter((r) => r.status === 'CONFLICT').length;

  if (syncedCount > 0) {
    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'SYNC_PUSH',
      target_entity: 'sync_queue',
      target_id: `SYNC-${syncedCount}`,
      summary: `Sinkronisasi offline ke server selesai: ${syncedCount} berhasil, ${conflictCount} konflik.`,
    });
  }

  res.json({
    results,
    synced_count: syncedCount,
    conflict_count: conflictCount,
    snapshot: mapSnapshotForUser(user),
  });
});

// Serve built Vite PWA bundle in production (unified single-service deploy)
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(
    express.static(DIST_DIR, {
      setHeaders: (res, filePath) => {
        if (
          filePath.endsWith('sw.js') ||
          filePath.endsWith('index.html') ||
          filePath.endsWith('manifest.webmanifest')
        ) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      },
    })
  );

  app.use((req: Request, res: Response, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[KriyaEkspor] Listening on http://0.0.0.0:${PORT} (SQLite & PWA ready)`);
});
