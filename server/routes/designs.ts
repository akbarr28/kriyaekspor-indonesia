import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type Response } from 'express';
import { type AuthenticatedRequest, type AuthUser, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';
import { UPLOADS_ROOT } from '../upload';

export const designsRouter = Router();

const VALID_CATEGORIES = new Set(['Kursi Jati', 'Lampu Rotan', 'Meja Suar', 'Set Ruang Makan']);
const VALID_LOCATIONS = new Set(['Jepara', 'Yogyakarta', 'Bali']);

function hasDesignBlueprintAccess(user: AuthUser, designRow: Record<string, unknown>): {
  allowed: boolean;
  grant?: Record<string, unknown>;
} {
  if (designRow.access_level === 'OPEN') {
    return { allowed: true };
  }
  if (user.role === 'DESAINER' && designRow.designer_id === user.id) {
    return { allowed: true };
  }
  const grant = sqlite
    .prepare(
      `SELECT * FROM design_access_grants
       WHERE design_id = ? AND requester_id = ? AND status = 'APPROVED'
       ORDER BY updated_at DESC LIMIT 1`
    )
    .get(String(designRow.id), user.id) as Record<string, unknown> | undefined;

  if (grant) {
    return { allowed: true, grant };
  }
  return { allowed: false };
}

function formatDesignForUser(row: Record<string, unknown>, user: AuthUser) {
  const { allowed } = hasDesignBlueprintAccess(user, row);
  const fullSpecs = JSON.parse(String(row.blueprint_specs_json || '{}'));
  return {
    id: String(row.id),
    designer_id: String(row.designer_id),
    designer_name: String(row.designer_name),
    title: String(row.title),
    category: String(row.category),
    location_origin: String(row.location_origin),
    public_summary: String(row.public_summary),
    dimensions_public: String(row.dimensions_public),
    access_level: String(row.access_level),
    thumbnail_url: row.thumbnail_url ? String(row.thumbnail_url) : undefined,
    blueprint_url: allowed && row.blueprint_url ? String(row.blueprint_url) : undefined,
    blueprint_specs: allowed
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
    version: Number(row.version || 1),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

// List designs (Tier-2 masked for unauthorized viewers)
designsRouter.get(
  '/',
  requireAuth,
  requireRole('DESAINER', 'PERAJIN', 'EKSPORTIR', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const rows = sqlite
    .prepare('SELECT * FROM designs ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  res.json({ items: rows.map((r) => formatDesignForUser(r, user)) });
});

// Create new design (US-02 — DESAINER only)
designsRouter.post(
  '/',
  requireAuth,
  requireRole('DESAINER'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || 'Kursi Jati').trim();
    const location_origin = String(req.body?.location_origin || user.location).trim();
    const public_summary = String(req.body?.public_summary || '').trim();
    const dimensions_public = String(req.body?.dimensions_public || '').trim();
    const access_level = req.body?.access_level === 'OPEN' ? 'OPEN' : 'RESTRICTED';
    const thumbnail_url = req.body?.thumbnail_url ? String(req.body.thumbnail_url) : null;
    const blueprint_url = req.body?.blueprint_url ? String(req.body.blueprint_url) : null;
    const specs = req.body?.blueprint_specs || {};

    if (!title || !public_summary || !dimensions_public) {
      res.status(400).json({ error: 'Judul desain, ringkasan publik, dan dimensi wajib diisi.' });
      return;
    }
    if (!VALID_CATEGORIES.has(category)) {
      res.status(400).json({ error: 'Kategori desain tidak valid.' });
      return;
    }
    if (!VALID_LOCATIONS.has(location_origin)) {
      res.status(400).json({ error: 'Sentra asal desain tidak valid.' });
      return;
    }

    const blueprintSpecs = {
      wood_grade: String(specs.wood_grade || 'Grade Ekspor').trim(),
      moisture_max_pct: Number(specs.moisture_max_pct || 12),
      joinery_detail: String(specs.joinery_detail || '-').trim(),
      finish_coat: String(specs.finish_coat || '-').trim(),
      tolerance_mm: Number(specs.tolerance_mm || 1.5),
      cad_filename: String(specs.cad_filename || `${title.replace(/\s+/g, '-')}.pdf`).trim(),
      secret_notes: String(specs.secret_notes || '').trim(),
    };

    const id = `dsn-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    sqlite
      .prepare(
        `INSERT INTO designs (
          id, designer_id, designer_name, title, category, location_origin,
          public_summary, dimensions_public, access_level, thumbnail_url, blueprint_url,
          blueprint_specs_json, version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        id,
        user.id,
        user.name,
        title,
        category,
        location_origin,
        public_summary,
        dimensions_public,
        access_level,
        thumbnail_url,
        blueprint_url,
        JSON.stringify(blueprintSpecs),
        now,
        now
      );

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'CREATE_DESIGN',
      target_entity: 'designs',
      target_id: id,
      summary: `Mengunggah desain baru "${title}" (${access_level}) untuk sentra ${location_origin}.`,
    });

    const created = sqlite
      .prepare('SELECT * FROM designs WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.status(201).json({ item: formatDesignForUser(created, user) });
  }
);

// Edit existing design (US-02 — owning DESAINER only)
designsRouter.patch(
  '/:id',
  requireAuth,
  requireRole('DESAINER'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const id = String(req.params.id);
    const existing = sqlite
      .prepare('SELECT * FROM designs WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Desain tidak ditemukan.' });
      return;
    }
    if (existing.designer_id !== user.id) {
      res.status(403).json({ error: 'Hanya desainer pemilik karya yang dapat mengubah desain ini.' });
      return;
    }

    const title = req.body?.title !== undefined ? String(req.body.title).trim() : String(existing.title);
    const category =
      req.body?.category !== undefined ? String(req.body.category).trim() : String(existing.category);
    const location_origin =
      req.body?.location_origin !== undefined
        ? String(req.body.location_origin).trim()
        : String(existing.location_origin);
    const public_summary =
      req.body?.public_summary !== undefined
        ? String(req.body.public_summary).trim()
        : String(existing.public_summary);
    const dimensions_public =
      req.body?.dimensions_public !== undefined
        ? String(req.body.dimensions_public).trim()
        : String(existing.dimensions_public);
    const access_level =
      req.body?.access_level !== undefined
        ? req.body.access_level === 'OPEN'
          ? 'OPEN'
          : 'RESTRICTED'
        : String(existing.access_level);

    const thumbnail_url =
      req.body?.thumbnail_url !== undefined
        ? req.body.thumbnail_url
          ? String(req.body.thumbnail_url)
          : null
        : (existing.thumbnail_url as string | null);
    const blueprint_url =
      req.body?.blueprint_url !== undefined
        ? req.body.blueprint_url
          ? String(req.body.blueprint_url)
          : null
        : (existing.blueprint_url as string | null);

    const prevSpecs = JSON.parse(String(existing.blueprint_specs_json || '{}'));
    const nextSpecs = req.body?.blueprint_specs
      ? { ...prevSpecs, ...req.body.blueprint_specs }
      : prevSpecs;

    const now = new Date().toISOString();
    sqlite
      .prepare(
        `UPDATE designs SET
          title = ?, category = ?, location_origin = ?, public_summary = ?, dimensions_public = ?,
          access_level = ?, thumbnail_url = ?, blueprint_url = ?, blueprint_specs_json = ?,
          version = version + 1, updated_at = ?
         WHERE id = ?`
      )
      .run(
        title,
        category,
        location_origin,
        public_summary,
        dimensions_public,
        access_level,
        thumbnail_url,
        blueprint_url,
        JSON.stringify(nextSpecs),
        now,
        id
      );

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'UPDATE_DESIGN',
      target_entity: 'designs',
      target_id: id,
      summary: `Memperbarui katalog desain "${title}" (akses: ${access_level}).`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM designs WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ item: formatDesignForUser(updated, user) });
  }
);

// Gated Tier-2 Blueprint file delivery (strictly checks ownership or APPROVED grant)
designsRouter.get('/:id/blueprint-file', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const id = String(req.params.id);
  const design = sqlite
    .prepare('SELECT * FROM designs WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;

  if (!design) {
    res.status(404).json({ error: 'Desain tidak ditemukan.' });
    return;
  }

  const { allowed } = hasDesignBlueprintAccess(user, design);
  if (!allowed) {
    res.status(403).json({
      error: 'Berkas blueprint terkunci. Ajukan dan tunggu persetujuan izin akses dari Desainer.',
    });
    return;
  }

  const relUrl = design.blueprint_url ? String(design.blueprint_url) : '';
  if (!relUrl.startsWith('/uploads/')) {
    res.status(404).json({ error: 'Desain ini belum memiliki berkas blueprint unggahan.' });
    return;
  }

  const absPath = path.resolve(UPLOADS_ROOT, relUrl.replace(/^\/uploads\//, ''));
  if (!absPath.startsWith(UPLOADS_ROOT) || !fs.existsSync(absPath)) {
    res.status(404).json({ error: 'Berkas blueprint tidak ditemukan di penyimpanan server.' });
    return;
  }

  res.sendFile(absPath);
});

// Request access to a restricted design (US-03 — PERAJIN & EKSPORTIR only)
designsRouter.post(
  '/:id/access-requests',
  requireAuth,
  requireRole('PERAJIN', 'EKSPORTIR'),
  (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const designId = String(req.params.id);
  const purpose = String(req.body?.purpose || '').trim();

  const design = sqlite
    .prepare('SELECT * FROM designs WHERE id = ?')
    .get(designId) as Record<string, unknown> | undefined;

  if (!design) {
    res.status(404).json({ error: 'Desain tidak ditemukan.' });
    return;
  }
  if (!purpose) {
    res.status(400).json({ error: 'Tujuan penggunaan desain wajib diisi.' });
    return;
  }

  const existingPending = sqlite
    .prepare(
      `SELECT id FROM design_access_grants
       WHERE design_id = ? AND requester_id = ? AND status IN ('REQUESTED', 'APPROVED')`
    )
    .get(designId, user.id) as { id: string } | undefined;

  if (existingPending) {
    res.status(409).json({
      error: 'Anda sudah memiliki permintaan yang sedang diproses atau izin aktif untuk desain ini.',
    });
    return;
  }

  const id = `grt-${crypto.randomBytes(4).toString('hex')}`;
  const locCode = String(design.location_origin || 'KRY').slice(0, 3).toUpperCase();
  const wmCode = `WM-${locCode}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const now = new Date().toISOString();

  sqlite
    .prepare(
      `INSERT INTO design_access_grants (
        id, design_id, requester_id, requester_name, requester_role, purpose,
        status, watermark_code, approved_by, expires_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'REQUESTED', ?, NULL, NULL, ?, ?)`
    )
    .run(
      id,
      designId,
      user.id,
      `${user.name} (${user.organization})`,
      user.role,
      purpose,
      wmCode,
      now,
      now
    );

  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: 'REQUEST_DESIGN_ACCESS',
    target_entity: 'designs',
    target_id: designId,
    summary: `Mengajukan izin akses berkas penuh untuk "${design.title}" (${wmCode}). Tujuan: ${purpose}`,
  });

  const created = sqlite
    .prepare('SELECT * FROM design_access_grants WHERE id = ?')
    .get(id);
  res.status(201).json({ item: created });
});

// Approve, Reject, or Revoke an access grant (US-03 — owning DESAINER only)
designsRouter.patch(
  '/grants/:grantId',
  requireAuth,
  requireRole('DESAINER'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const grantId = String(req.params.grantId);
    const decision = String(req.body?.status || '').toUpperCase();
    const expires_at = req.body?.expires_at ? String(req.body.expires_at) : '2027-06-30';

    if (!['APPROVED', 'REJECTED', 'REVOKED'].includes(decision)) {
      res.status(400).json({ error: 'Keputusan izin harus APPROVED, REJECTED, atau REVOKED.' });
      return;
    }

    const grant = sqlite
      .prepare('SELECT * FROM design_access_grants WHERE id = ?')
      .get(grantId) as Record<string, unknown> | undefined;

    if (!grant) {
      res.status(404).json({ error: 'Permintaan izin tidak ditemukan.' });
      return;
    }

    const design = sqlite
      .prepare('SELECT * FROM designs WHERE id = ?')
      .get(String(grant.design_id)) as Record<string, unknown> | undefined;

    if (!design || design.designer_id !== user.id) {
      res.status(403).json({
        error: 'Hanya desainer pemilik desain yang berwenang memutuskan izin akses ini.',
      });
      return;
    }

    const now = new Date().toISOString();
    sqlite
      .prepare(
        `UPDATE design_access_grants
         SET status = ?, approved_by = ?, expires_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        decision,
        user.name,
        decision === 'APPROVED' ? expires_at : null,
        now,
        grantId
      );

    const actionMap: Record<string, string> = {
      APPROVED: 'APPROVE_DESIGN_GRANT',
      REJECTED: 'REJECT_DESIGN_GRANT',
      REVOKED: 'REVOKE_DESIGN_GRANT',
    };
    const verbMap: Record<string, string> = {
      APPROVED: 'Menyetujui',
      REJECTED: 'Menolak',
      REVOKED: 'Mencabut',
    };

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: actionMap[decision],
      target_entity: 'designs',
      target_id: String(grant.design_id),
      summary: `${verbMap[decision]} izin akses "${design.title}" untuk ${grant.requester_name} (${grant.watermark_code}).`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM design_access_grants WHERE id = ?')
      .get(grantId);
    res.json({ item: updated });
  }
);

// Record immutable audit event when viewing or downloading a watermarked blueprint (US-03)
designsRouter.post('/:id/audit-access', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const designId = String(req.params.id);
  const mode = req.body?.mode === 'DOWNLOAD' ? 'DOWNLOAD_WATERMARK' : 'VIEW_DESIGN_FULL';
  const watermarkCode = String(req.body?.watermark_code || '-');

  const design = sqlite
    .prepare('SELECT * FROM designs WHERE id = ?')
    .get(designId) as Record<string, unknown> | undefined;

  if (!design) {
    res.status(404).json({ error: 'Desain tidak ditemukan.' });
    return;
  }

  const { allowed } = hasDesignBlueprintAccess(user, design);
  if (!allowed) {
    res.status(403).json({ error: 'Tidak memiliki izin untuk mengakses blueprint ini.' });
    return;
  }

  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: mode,
    target_entity: 'designs',
    target_id: designId,
    summary:
      mode === 'DOWNLOAD_WATERMARK'
        ? `Mengunduh blueprint ber-watermark (${watermarkCode}) untuk "${design.title}".`
        : `Membuka pratinjau blueprint penuh "${design.title}" (${watermarkCode}).`,
  });

  res.json({ ok: true });
});
