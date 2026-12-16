import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';

export const privateCostsRouter = Router();

// Strictly PERAJIN only — all other roles physically get HTTP 403 Forbidden
privateCostsRouter.use(requireAuth, requireRole('PERAJIN'));

function formatCost(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    workshop_id: String(row.workshop_id),
    order_id: String(row.order_id),
    order_code: String(row.order_code),
    material_cost: Number(row.material_cost),
    labor_cost: Number(row.labor_cost),
    overhead_cost: Number(row.overhead_cost),
    revenue_received: Number(row.revenue_received),
    net_margin_pct: Number(row.net_margin_pct),
    notes: row.notes ? String(row.notes) : undefined,
    version: Number(row.version || 1),
    sync_status: 'SYNCED' as const,
    updated_at: String(row.updated_at),
  };
}

privateCostsRouter.get('/', (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  if (!user.workshop_id) {
    res.status(403).json({ error: 'Akun perajin tidak terhubung dengan bengkel.' });
    return;
  }

  const rows = (
    sqlite
      .prepare('SELECT * FROM workshop_private_costs WHERE workshop_id = ? ORDER BY updated_at DESC')
      .all(user.workshop_id) as Record<string, unknown>[]
  ).map(formatCost);

  const totalRevenue = rows.reduce((s, c) => s + c.revenue_received, 0);
  const totalCost = rows.reduce((s, c) => s + c.material_cost + c.labor_cost + c.overhead_cost, 0);
  const totalProfit = totalRevenue - totalCost;
  const avgMarginPct =
    rows.length > 0
      ? Number((rows.reduce((s, c) => s + c.net_margin_pct, 0) / rows.length).toFixed(1))
      : 0;

  res.json({
    items: rows,
    summary: {
      total_revenue: totalRevenue,
      total_cost: totalCost,
      total_profit: totalProfit,
      avg_margin_pct: avgMarginPct,
    },
  });
});

privateCostsRouter.put('/:orderId', (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  if (!user.workshop_id) {
    res.status(403).json({ error: 'Akun perajin tidak terhubung dengan bengkel.' });
    return;
  }

  const orderId = String(req.params.orderId);
  const order = sqlite
    .prepare('SELECT id, order_code, primary_workshop_id FROM orders WHERE id = ?')
    .get(orderId) as { id: string; order_code: string; primary_workshop_id: string } | undefined;

  if (!order) {
    res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    return;
  }
  if (order.primary_workshop_id !== user.workshop_id) {
    res.status(403).json({ error: 'Anda hanya dapat mencatat HPP untuk pesanan bengkel sendiri.' });
    return;
  }

  const material_cost = Math.max(0, Number(req.body?.material_cost || 0));
  const labor_cost = Math.max(0, Number(req.body?.labor_cost || 0));
  const overhead_cost = Math.max(0, Number(req.body?.overhead_cost || 0));
  const revenue_received = Math.max(0, Number(req.body?.revenue_received || 0));
  const notes = req.body?.notes ? String(req.body.notes).trim() : null;

  const totalCost = material_cost + labor_cost + overhead_cost;
  const netProfit = revenue_received - totalCost;
  const net_margin_pct =
    revenue_received > 0 ? Number(((netProfit / revenue_received) * 100).toFixed(1)) : 0;

  const existing = sqlite
    .prepare('SELECT id FROM workshop_private_costs WHERE workshop_id = ? AND order_id = ?')
    .get(user.workshop_id, orderId) as { id: string } | undefined;

  const now = new Date().toISOString();
  const id = existing ? existing.id : `hpp-${crypto.randomBytes(4).toString('hex')}`;

  if (existing) {
    sqlite
      .prepare(
        `UPDATE workshop_private_costs SET
          material_cost = ?, labor_cost = ?, overhead_cost = ?, revenue_received = ?,
          net_margin_pct = ?, notes = ?, version = version + 1, updated_at = ?
         WHERE id = ? AND workshop_id = ?`
      )
      .run(
        material_cost,
        labor_cost,
        overhead_cost,
        revenue_received,
        net_margin_pct,
        notes,
        now,
        id,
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
        id,
        user.workshop_id,
        orderId,
        order.order_code,
        material_cost,
        labor_cost,
        overhead_cost,
        revenue_received,
        net_margin_pct,
        notes,
        now
      );
  }

  // Never log confidential HPP figures in audit log summary
  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: 'UPDATE_PRIVATE_HPP',
    target_entity: 'workshop_private_costs',
    target_id: order.order_code,
    summary: `Pemilik bengkel memperbarui catatan HPP privat untuk ${order.order_code}.`,
  });

  const saved = sqlite
    .prepare('SELECT * FROM workshop_private_costs WHERE id = ?')
    .get(id) as Record<string, unknown>;
  res.json({ item: formatCost(saved) });
});

privateCostsRouter.delete('/:id', (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  if (!user.workshop_id) {
    res.status(403).json({ error: 'Akun perajin tidak terhubung dengan bengkel.' });
    return;
  }

  const id = String(req.params.id);
  const existing = sqlite
    .prepare('SELECT id, order_code, workshop_id FROM workshop_private_costs WHERE id = ?')
    .get(id) as { id: string; order_code: string; workshop_id: string } | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Catatan HPP tidak ditemukan.' });
    return;
  }
  if (existing.workshop_id !== user.workshop_id) {
    res.status(403).json({ error: 'Tidak berwenang menghapus catatan HPP bengkel lain.' });
    return;
  }

  sqlite
    .prepare('DELETE FROM workshop_private_costs WHERE id = ? AND workshop_id = ?')
    .run(id, user.workshop_id);

  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: 'DELETE_PRIVATE_HPP',
    target_entity: 'workshop_private_costs',
    target_id: existing.order_code,
    summary: `Pemilik bengkel menghapus catatan HPP privat untuk ${existing.order_code}.`,
  });

  res.json({ ok: true });
});
