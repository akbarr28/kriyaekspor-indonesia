import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';

export const workshopsRouter = Router();

const VALID_LOCATIONS = new Set(['Jepara', 'Yogyakarta', 'Bali']);

function formatWorkshop(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    owner_name: String(row.owner_name),
    location: String(row.location),
    specialty: String(row.specialty),
    weekly_capacity_units: Number(row.weekly_capacity_units),
    used_capacity_units: Number(row.used_capacity_units),
    is_active_30d: Boolean(row.is_active_30d),
    has_new_buyer_12m: Boolean(row.has_new_buyer_12m),
    version: Number(row.version || 1),
    sync_status: 'SYNCED' as const,
    updated_at: String(row.updated_at),
  };
}

workshopsRouter.get(
  '/',
  requireAuth,
  requireRole('PERAJIN', 'PEMASOK', 'EKSPORTIR', 'DINAS', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
  const loc = typeof req.query.location === 'string' ? req.query.location : '';
  const rows =
    loc && VALID_LOCATIONS.has(loc)
      ? (sqlite
          .prepare('SELECT * FROM workshops WHERE location = ? ORDER BY name ASC')
          .all(loc) as Record<string, unknown>[])
      : (sqlite.prepare('SELECT * FROM workshops ORDER BY name ASC').all() as Record<
          string,
          unknown
        >[]);

  res.json({ items: rows.map(formatWorkshop) });
});

workshopsRouter.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const name = String(req.body?.name || '').trim();
    const owner_name = String(req.body?.owner_name || '').trim();
    const location = String(req.body?.location || '').trim();
    const specialty = String(req.body?.specialty || '').trim();
    const weekly_capacity_units = Number(req.body?.weekly_capacity_units);
    const used_capacity_units = Math.max(0, Number(req.body?.used_capacity_units || 0));
    const is_active_30d = req.body?.is_active_30d !== false;

    if (!name || !owner_name || !specialty) {
      res.status(400).json({ error: 'Nama bengkel, pemilik, dan spesialisasi wajib diisi.' });
      return;
    }
    if (!VALID_LOCATIONS.has(location)) {
      res.status(400).json({ error: 'Lokasi harus salah satu dari Jepara, Yogyakarta, atau Bali.' });
      return;
    }
    if (!Number.isFinite(weekly_capacity_units) || weekly_capacity_units < 1) {
      res.status(400).json({ error: 'Kapasitas mingguan minimal 1 unit.' });
      return;
    }

    const id = `ws-${location.toLowerCase()}-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const safeUsed = Math.min(used_capacity_units, weekly_capacity_units);

    sqlite
      .prepare(
        `INSERT INTO workshops (
          id, name, owner_name, location, specialty,
          weekly_capacity_units, used_capacity_units, is_active_30d, has_new_buyer_12m, version, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?)`
      )
      .run(
        id,
        name,
        owner_name,
        location,
        specialty,
        weekly_capacity_units,
        safeUsed,
        is_active_30d ? 1 : 0,
        now
      );

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'CREATE_WORKSHOP',
      target_entity: 'workshops',
      target_id: id,
      summary: `Mendaftarkan bengkel baru ${name} (${location}) dengan kapasitas ${weekly_capacity_units} unit/minggu.`,
    });

    const created = sqlite
      .prepare('SELECT * FROM workshops WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.status(201).json({ item: formatWorkshop(created) });
  }
);

workshopsRouter.patch('/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const id = String(req.params.id);

  const existing = sqlite
    .prepare('SELECT * FROM workshops WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Bengkel tidak ditemukan.' });
    return;
  }

  const isOwnerPerajin = user.role === 'PERAJIN' && user.workshop_id === id;
  if (user.role !== 'ADMIN' && !isOwnerPerajin) {
    res.status(403).json({
      error: 'Hanya pemilik bengkel terkait atau Admin Koperasi yang dapat mengubah profil bengkel.',
    });
    return;
  }

  const baseVersion = req.body?.base_version ? Number(req.body.base_version) : undefined;
  const currentVersion = Number(existing.version || 1);
  if (baseVersion && currentVersion > baseVersion) {
    res.status(409).json({
      error: `Data bengkel telah diubah pihak lain (server v${currentVersion} > lokal v${baseVersion}). Silakan sinkronkan ulang.`,
    });
    return;
  }

  const name = req.body?.name !== undefined ? String(req.body.name).trim() : String(existing.name);
  const owner_name =
    req.body?.owner_name !== undefined
      ? String(req.body.owner_name).trim()
      : String(existing.owner_name);
  const location =
    req.body?.location !== undefined ? String(req.body.location).trim() : String(existing.location);
  const specialty =
    req.body?.specialty !== undefined
      ? String(req.body.specialty).trim()
      : String(existing.specialty);
  const weekly_capacity_units =
    req.body?.weekly_capacity_units !== undefined
      ? Number(req.body.weekly_capacity_units)
      : Number(existing.weekly_capacity_units);
  const used_capacity_units =
    req.body?.used_capacity_units !== undefined
      ? Number(req.body.used_capacity_units)
      : Number(existing.used_capacity_units);
  const is_active_30d =
    req.body?.is_active_30d !== undefined
      ? Boolean(req.body.is_active_30d)
      : Boolean(existing.is_active_30d);

  if (!name || !owner_name || !specialty) {
    res.status(400).json({ error: 'Nama bengkel, pemilik, dan spesialisasi tidak boleh kosong.' });
    return;
  }
  if (!VALID_LOCATIONS.has(location)) {
    res.status(400).json({ error: 'Lokasi tidak valid.' });
    return;
  }
  if (!Number.isFinite(weekly_capacity_units) || weekly_capacity_units < 1) {
    res.status(400).json({ error: 'Kapasitas mingguan minimal 1 unit.' });
    return;
  }

  const safeUsed = Math.min(Math.max(0, used_capacity_units), weekly_capacity_units);
  const now = new Date().toISOString();

  sqlite
    .prepare(
      `UPDATE workshops SET
        name = ?, owner_name = ?, location = ?, specialty = ?,
        weekly_capacity_units = ?, used_capacity_units = ?, is_active_30d = ?,
        version = version + 1, updated_at = ?
       WHERE id = ?`
    )
    .run(
      name,
      owner_name,
      location,
      specialty,
      weekly_capacity_units,
      safeUsed,
      is_active_30d ? 1 : 0,
      now,
      id
    );

  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: 'UPDATE_WORKSHOP_CAPACITY',
    target_entity: 'workshops',
    target_id: id,
    summary: `Memperbarui profil & kapasitas ${name}: ${safeUsed}/${weekly_capacity_units} unit/minggu.`,
  });

  const updated = sqlite
    .prepare('SELECT * FROM workshops WHERE id = ?')
    .get(id) as Record<string, unknown>;
  res.json({ item: formatWorkshop(updated) });
});
