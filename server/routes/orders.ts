import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';

export const ordersRouter = Router();

export function formatOrder(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    order_code: String(row.order_code),
    exporter_id: String(row.exporter_id),
    exporter_name: String(row.exporter_name),
    buyer_name: String(row.buyer_name),
    buyer_country: String(row.buyer_country),
    is_new_buyer_12m: Boolean(row.is_new_buyer_12m),
    design_id: String(row.design_id),
    design_title: String(row.design_title),
    primary_workshop_id: String(row.primary_workshop_id),
    primary_workshop_name: String(row.primary_workshop_name),
    location: String(row.location),
    batch_id: String(row.batch_id),
    batch_code: String(row.batch_code),
    consolidation_id: row.consolidation_id ? String(row.consolidation_id) : undefined,
    quantity: Number(row.quantity),
    spec_version: Number(row.spec_version),
    spec_revisions: JSON.parse(String(row.spec_revisions_json || '[]')),
    agreed_price_total: Number(row.agreed_price_total),
    negotiation_notes: row.negotiation_notes ? String(row.negotiation_notes) : undefined,
    status: String(row.status),
    drying_days_required: Number(row.drying_days_required),
    lead_time_days: Number(row.lead_time_days),
    ordered_at: String(row.ordered_at),
    target_ship_date: String(row.target_ship_date),
    shipped_at: row.shipped_at ? String(row.shipped_at) : undefined,
    version: Number(row.version || 1),
    sync_status: 'SYNCED' as const,
    updated_at: String(row.updated_at),
  };
}

function nextOrderCode(): string {
  const rows = sqlite
    .prepare('SELECT order_code FROM orders ORDER BY order_code DESC')
    .all() as { order_code: string }[];
  let maxNum = 0;
  for (const r of rows) {
    const m = r.order_code.match(/ORD-\d{4}-(\d+)/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  const year = new Date().getFullYear();
  return `ORD-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

function diffDays(startIsoDate: string, endIsoDate: string): number {
  const s = new Date(startIsoDate).getTime();
  const e = new Date(endIsoDate).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e)) return 30;
  return Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)));
}

// List orders (authenticated)
ordersRouter.get('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const rows =
    user.role === 'PERAJIN' && user.workshop_id
      ? (sqlite
          .prepare(
            `SELECT DISTINCT o.* FROM orders o
             LEFT JOIN work_allocations a ON a.order_id = o.id
             WHERE o.primary_workshop_id = ? OR a.workshop_id = ?
             ORDER BY o.order_code DESC`
          )
          .all(user.workshop_id, user.workshop_id) as Record<string, unknown>[])
      : (sqlite.prepare('SELECT * FROM orders ORDER BY order_code DESC').all() as Record<
          string,
          unknown
        >[]);
  res.json({ items: rows.map(formatOrder) });
});

// US-04: Create new RFQ / Order with v1 specification
ordersRouter.post(
  '/',
  requireAuth,
  requireRole('EKSPORTIR', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const buyer_name = String(req.body?.buyer_name || '').trim();
    const buyer_country = String(req.body?.buyer_country || '').trim();
    const is_new_buyer_12m = Boolean(req.body?.is_new_buyer_12m);
    const design_id = String(req.body?.design_id || '').trim();
    const primary_workshop_id = String(req.body?.primary_workshop_id || '').trim();
    const batch_id = String(req.body?.batch_id || '').trim();
    const quantity = Number(req.body?.quantity);
    const agreed_price_total = Number(req.body?.agreed_price_total);
    const drying_days_required = Math.max(1, Number(req.body?.drying_days_required || 12));
    const initial_spec_notes = String(req.body?.initial_spec_notes || '').trim();
    const target_ship_date = String(req.body?.target_ship_date || '').trim();

    if (!buyer_name || !buyer_country || !target_ship_date) {
      res.status(400).json({ error: 'Nama pembeli, negara tujuan, dan target tanggal kirim wajib diisi.' });
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 1) {
      res.status(400).json({ error: 'Kuantitas pesanan minimal 1 unit.' });
      return;
    }
    if (!Number.isFinite(agreed_price_total) || agreed_price_total < 100000) {
      res.status(400).json({ error: 'Nilai penawaran kontrak tidak valid.' });
      return;
    }

    const design = sqlite
      .prepare('SELECT id, title FROM designs WHERE id = ?')
      .get(design_id) as { id: string; title: string } | undefined;
    const workshop = sqlite
      .prepare('SELECT id, name, location FROM workshops WHERE id = ?')
      .get(primary_workshop_id) as { id: string; name: string; location: string } | undefined;
    const batch = sqlite
      .prepare('SELECT id, batch_code, verification_status FROM material_batches WHERE id = ?')
      .get(batch_id) as { id: string; batch_code: string; verification_status: string } | undefined;

    if (!design || !workshop || !batch) {
      res.status(400).json({ error: 'Desain, bengkel tujuan, dan batch bahan harus valid.' });
      return;
    }
    if (batch.verification_status === 'DITOLAK') {
      res.status(400).json({ error: 'Batch bahan berstatus DITOLAK tidak dapat digunakan untuk pesanan.' });
      return;
    }

    const id = `ord-${crypto.randomBytes(4).toString('hex')}`;
    const order_code = nextOrderCode();
    const now = new Date().toISOString();
    const ordered_at = now.slice(0, 10);
    const lead_time_days = diffDays(ordered_at, target_ship_date);

    const spec_revisions = [
      {
        version_no: 1,
        change_summary:
          initial_spec_notes ||
          `Permintaan penawaran ${quantity} unit ${design.title} dengan batch ${batch.batch_code}.`,
        changed_by: `${user.name} (${user.role})`,
        artisan_approved: false,
        created_at: now,
      },
    ];

    sqlite
      .prepare(
        `INSERT INTO orders (
          id, order_code, exporter_id, exporter_name, buyer_name, buyer_country, is_new_buyer_12m,
          design_id, design_title, primary_workshop_id, primary_workshop_name, location,
          batch_id, batch_code, consolidation_id, quantity, spec_version, spec_revisions_json,
          agreed_price_total, negotiation_notes, status, drying_days_required, lead_time_days,
          ordered_at, target_ship_date, shipped_at, version, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?, NULL, 'PENAWARAN', ?, ?, ?, ?, NULL, 1, ?)`
      )
      .run(
        id,
        order_code,
        user.id,
        user.organization,
        buyer_name,
        buyer_country,
        is_new_buyer_12m ? 1 : 0,
        design.id,
        design.title,
        workshop.id,
        workshop.name,
        workshop.location,
        batch.id,
        batch.batch_code,
        quantity,
        JSON.stringify(spec_revisions),
        agreed_price_total,
        drying_days_required,
        lead_time_days,
        ordered_at,
        target_ship_date,
        now
      );

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'CREATE_ORDER',
      target_entity: 'orders',
      target_id: order_code,
      summary: `Membuat RFQ/Pesanan ${order_code} (${buyer_name}, ${quantity} unit) ke ${workshop.name}.`,
    });

    const created = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.status(201).json({ item: formatOrder(created) });
  }
);

// US-04: Issue new specification revision (v1 -> v2 -> ...) requiring artisan approval
ordersRouter.post(
  '/:id/revisions',
  requireAuth,
  requireRole('EKSPORTIR', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const id = String(req.params.id);
    const change_summary = String(req.body?.change_summary || '').trim();

    if (!change_summary) {
      res.status(400).json({ error: 'Ringkasan perubahan spesifikasi wajib diisi.' });
      return;
    }

    const existing = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (user.role === 'EKSPORTIR' && existing.exporter_id !== user.id) {
      res.status(403).json({ error: 'Hanya eksportir pemilik pesanan yang dapat menerbitkan revisi.' });
      return;
    }
    if (['TERKIRIM', 'DITOLAK'].includes(String(existing.status))) {
      res.status(400).json({ error: 'Pesanan yang sudah terkirim atau ditolak tidak dapat direvisi.' });
      return;
    }

    const prevRevs = JSON.parse(String(existing.spec_revisions_json || '[]'));
    const nextVer = Number(existing.spec_version || 1) + 1;
    const now = new Date().toISOString();
    const updatedRevs = [
      ...prevRevs,
      {
        version_no: nextVer,
        change_summary,
        changed_by: `${user.name} (${user.role})`,
        artisan_approved: false,
        created_at: now,
      },
    ];

    sqlite
      .prepare(
        `UPDATE orders
         SET spec_version = ?, spec_revisions_json = ?, version = version + 1, updated_at = ?
         WHERE id = ?`
      )
      .run(nextVer, JSON.stringify(updatedRevs), now, id);

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'UPDATE_SPEC',
      target_entity: 'orders',
      target_id: String(existing.order_code),
      summary: `Menerbitkan revisi spesifikasi v${nextVer} untuk ${existing.order_code}: ${change_summary}`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ item: formatOrder(updated) });
  }
);
