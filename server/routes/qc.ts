import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';

export const qcRouter = Router();

function formatQc(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    order_id: String(row.order_id),
    order_code: String(row.order_code),
    workshop_id: String(row.workshop_id),
    location: String(row.location),
    attempt_no: Number(row.attempt_no),
    check_dimension: Boolean(row.check_dimension),
    check_moisture_ok: Boolean(row.check_moisture_ok),
    moisture_reading_pct: Number(row.moisture_reading_pct),
    check_finishing: Boolean(row.check_finishing),
    check_spec_match: Boolean(row.check_spec_match),
    passed: Boolean(row.passed),
    notes: String(row.notes || ''),
    photo_url: row.photo_url ? String(row.photo_url) : undefined,
    inspector_id: String(row.inspector_id),
    inspector_name: String(row.inspector_name),
    sync_status: 'SYNCED' as const,
    inspected_at: String(row.inspected_at),
  };
}

qcRouter.get(
  '/',
  requireAuth,
  requireRole('PERAJIN', 'EKSPORTIR', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const rows = (
      user.role === 'PERAJIN' && user.workshop_id
        ? sqlite
            .prepare('SELECT * FROM qc_inspections WHERE workshop_id = ? ORDER BY inspected_at DESC')
            .all(user.workshop_id)
        : sqlite.prepare('SELECT * FROM qc_inspections ORDER BY inspected_at DESC').all()
    ) as Record<string, unknown>[];
    res.json({ items: rows.map(formatQc) });
  }
);

// US-09: Submit Digital QC inspection with real moisture check, photo evidence, and REWORK loop
qcRouter.post(
  '/',
  requireAuth,
  requireRole('PERAJIN', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const orderId = String(req.body?.order_id || '').trim();
    const check_dimension = Boolean(req.body?.check_dimension);
    const check_moisture_ok = Boolean(req.body?.check_moisture_ok);
    const moisture_reading_pct = Number(req.body?.moisture_reading_pct);
    const check_finishing = Boolean(req.body?.check_finishing);
    const check_spec_match = Boolean(req.body?.check_spec_match);
    const notes = String(req.body?.notes || '').trim();
    const photo_url = req.body?.photo_url ? String(req.body.photo_url) : null;

    if (!orderId || !Number.isFinite(moisture_reading_pct)) {
      res.status(400).json({ error: 'Pesanan dan pembacaan kadar air wajib diisi.' });
      return;
    }

    const order = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(orderId) as Record<string, unknown> | undefined;
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    if (user.role === 'PERAJIN' && user.workshop_id !== order.primary_workshop_id) {
      res.status(403).json({
        error: 'Hanya perajin bengkel pelaksana atau QC Koperasi yang dapat mengisi inspeksi pesanan ini.',
      });
      return;
    }

    // Lookup design max moisture limit (fallback 12.5%)
    const design = sqlite
      .prepare('SELECT blueprint_specs_json FROM designs WHERE id = ?')
      .get(String(order.design_id)) as { blueprint_specs_json: string } | undefined;
    let maxMoisture = 12.5;
    if (design) {
      try {
        const specs = JSON.parse(design.blueprint_specs_json || '{}');
        if (Number.isFinite(Number(specs.moisture_max_pct))) {
          maxMoisture = Number(specs.moisture_max_pct) + 0.5;
        }
      } catch {
        // fallback 12.5
      }
    }

    const prevCountRow = sqlite
      .prepare('SELECT COUNT(*) as cnt FROM qc_inspections WHERE order_id = ?')
      .get(orderId) as { cnt: number };
    const attempt_no = Number(prevCountRow?.cnt || 0) + 1;

    const moisturePassed = check_moisture_ok && moisture_reading_pct <= maxMoisture;
    const passed = check_dimension && moisturePassed && check_finishing && check_spec_match;

    const id = `qc-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    const finalNotes =
      notes ||
      (passed
        ? `Lulus inspeksi mutu #${attempt_no} (kadar air ${moisture_reading_pct}%).`
        : `Perlu rework pada inspeksi #${attempt_no} (kadar air ${moisture_reading_pct}%, batas maks ${maxMoisture}%).`);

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
        id,
        orderId,
        String(order.order_code),
        String(order.primary_workshop_id),
        String(order.location),
        attempt_no,
        check_dimension ? 1 : 0,
        moisturePassed ? 1 : 0,
        moisture_reading_pct,
        check_finishing ? 1 : 0,
        check_spec_match ? 1 : 0,
        passed ? 1 : 0,
        finalNotes,
        photo_url,
        user.id,
        user.name,
        now
      );

    // Update parent order status: LULUS_QC or REWORK
    const nextOrderStatus = passed ? 'LULUS_QC' : 'REWORK';
    sqlite
      .prepare('UPDATE orders SET status = ?, version = version + 1, updated_at = ? WHERE id = ?')
      .run(nextOrderStatus, now, orderId);
    sqlite
      .prepare('UPDATE workshops SET is_active_30d = 1, updated_at = ? WHERE id = ?')
      .run(now, String(order.primary_workshop_id));

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'QC_SUBMIT',
      target_entity: 'orders',
      target_id: String(order.order_code),
      summary: `Inspeksi QC #${attempt_no} untuk ${order.order_code}: ${
        passed ? 'LULUS QC' : 'REWORK'
      } (kadar air ${moisture_reading_pct}%).`,
    });

    const created = sqlite
      .prepare('SELECT * FROM qc_inspections WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.status(201).json({ item: formatQc(created), next_order_status: nextOrderStatus });
  }
);
