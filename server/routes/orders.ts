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

// List orders (authenticated, strictly role-scoped)
ordersRouter.get(
  '/',
  requireAuth,
  requireRole('PERAJIN', 'EKSPORTIR', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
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
        : user.role === 'EKSPORTIR'
        ? (sqlite
            .prepare('SELECT * FROM orders WHERE exporter_id = ? ORDER BY order_code DESC')
            .all(user.id) as Record<string, unknown>[])
        : (sqlite.prepare('SELECT * FROM orders ORDER BY order_code DESC').all() as Record<
            string,
            unknown
          >[]);
    res.json({ items: rows.map(formatOrder) });
  }
);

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

// US-05: Artisan (or Exporter on counter-offer) Accept / Negotiate / Reject RFQ
ordersRouter.patch('/:id/decision', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const id = String(req.params.id);
  const decision = String(req.body?.decision || '').toUpperCase();
  const proposedPrice =
    req.body?.agreed_price_total !== undefined ? Number(req.body.agreed_price_total) : undefined;
  const notes = req.body?.negotiation_notes ? String(req.body.negotiation_notes).trim() : '';

  if (!['ACCEPT', 'NEGOTIATE', 'REJECT'].includes(decision)) {
    res.status(400).json({ error: 'Keputusan harus ACCEPT, NEGOTIATE, atau REJECT.' });
    return;
  }

  const order = sqlite
    .prepare('SELECT * FROM orders WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  if (!order) {
    res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    return;
  }

  if (!['PENAWARAN', 'NEGOSIASI'].includes(String(order.status))) {
    res.status(400).json({ error: 'Pesanan ini sudah diproses dan tidak dalam tahap penawaran.' });
    return;
  }

  const isOwningPerajin = user.role === 'PERAJIN' && user.workshop_id === order.primary_workshop_id;
  const isOwningExporter = user.role === 'EKSPORTIR' && user.id === order.exporter_id;
  if (!isOwningPerajin && !(isOwningExporter && order.status === 'NEGOSIASI') && user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Anda tidak berwenang memproses penawaran pesanan ini.' });
    return;
  }

  const now = new Date().toISOString();
  const finalPrice =
    proposedPrice && Number.isFinite(proposedPrice) && proposedPrice >= 100000
      ? proposedPrice
      : Number(order.agreed_price_total);

  let nextStatus = 'DITERIMA';
  if (decision === 'NEGOTIATE') {
    if (!notes) {
      res.status(400).json({ error: 'Tuliskan catatan negosiasi harga atau jadwal.' });
      return;
    }
    nextStatus = 'NEGOSIASI';
  } else if (decision === 'REJECT') {
    nextStatus = 'DITOLAK';
  }

  const revs = JSON.parse(String(order.spec_revisions_json || '[]'));
  const updatedRevs =
    decision === 'ACCEPT'
      ? revs.map((r: Record<string, unknown>) => ({ ...r, artisan_approved: true }))
      : revs;

  sqlite
    .prepare(
      `UPDATE orders SET
        status = ?, agreed_price_total = ?, negotiation_notes = ?, spec_revisions_json = ?,
        version = version + 1, updated_at = ?
       WHERE id = ?`
    )
    .run(
      nextStatus,
      finalPrice,
      notes || (order.negotiation_notes as string | null) || null,
      JSON.stringify(updatedRevs),
      now,
      id
    );

  // When order is accepted, reserve capacity on the primary workshop & mark active
  if (decision === 'ACCEPT') {
    const ws = sqlite
      .prepare('SELECT id, weekly_capacity_units, used_capacity_units, has_new_buyer_12m FROM workshops WHERE id = ?')
      .get(String(order.primary_workshop_id)) as
      | { id: string; weekly_capacity_units: number; used_capacity_units: number; has_new_buyer_12m: number }
      | undefined;

    if (ws) {
      const nextUsed = Math.min(ws.weekly_capacity_units, ws.used_capacity_units + Number(order.quantity));
      sqlite
        .prepare(
          `UPDATE workshops
           SET used_capacity_units = ?, is_active_30d = 1, has_new_buyer_12m = ?, version = version + 1, updated_at = ?
           WHERE id = ?`
        )
        .run(nextUsed, ws.has_new_buyer_12m || Number(order.is_new_buyer_12m) ? 1 : 0, now, ws.id);
    }
  }

  const labelMap: Record<string, string> = {
    ACCEPT: 'Menerima pesanan',
    NEGOTIATE: 'Mengajukan negosiasi untuk',
    REJECT: 'Menolak penawaran',
  };

  recordServerAudit({
    actor_id: user.id,
    actor_name: user.name,
    actor_role: user.role,
    action: 'DECIDE_ORDER',
    target_entity: 'orders',
    target_id: String(order.order_code),
    summary: `${labelMap[decision]} ${order.order_code} (status: ${nextStatus})${notes ? `. Catatan: ${notes}` : ''}.`,
  });

  const updated = sqlite
    .prepare('SELECT * FROM orders WHERE id = ?')
    .get(id) as Record<string, unknown>;
  res.json({ item: formatOrder(updated) });
});

// US-05: Artisan approves latest specification revision
ordersRouter.post(
  '/:id/approve-spec',
  requireAuth,
  requireRole('PERAJIN', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const id = String(req.params.id);
    const order = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;

    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (user.role === 'PERAJIN' && user.workshop_id !== order.primary_workshop_id) {
      res.status(403).json({ error: 'Hanya perajin bengkel pelaksana yang dapat menyetujui spesifikasi.' });
      return;
    }

    const now = new Date().toISOString();
    const revs = JSON.parse(String(order.spec_revisions_json || '[]'));
    const approvedRevs = revs.map((r: Record<string, unknown>) => ({ ...r, artisan_approved: true }));

    sqlite
      .prepare(
        `UPDATE orders SET spec_revisions_json = ?, version = version + 1, updated_at = ? WHERE id = ?`
      )
      .run(JSON.stringify(approvedRevs), now, id);

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'APPROVE_SPEC',
      target_entity: 'orders',
      target_id: String(order.order_code),
      summary: `Menyetujui revisi spesifikasi v${order.spec_version} untuk pesanan ${order.order_code}.`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ item: formatOrder(updated) });
  }
);

// US-05: Advance production stage (DITERIMA -> BAHAN_SIAP -> PRODUKSI -> PENGERINGAN -> SIAP_QC)
const ALLOWED_STAGE_NEXT: Record<string, string[]> = {
  DITERIMA: ['BAHAN_SIAP'],
  BAHAN_SIAP: ['PRODUKSI'],
  PRODUKSI: ['PENGERINGAN'],
  PENGERINGAN: ['SIAP_QC'],
  REWORK: ['PRODUKSI', 'SIAP_QC'],
};

ordersRouter.patch(
  '/:id/status',
  requireAuth,
  requireRole('PERAJIN', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const id = String(req.params.id);
    const nextStatus = String(req.body?.status || '').toUpperCase();

    const order = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (user.role === 'PERAJIN' && user.workshop_id !== order.primary_workshop_id) {
      res.status(403).json({ error: 'Hanya perajin bengkel pelaksana yang dapat memperbarui progres.' });
      return;
    }

    const allowedNext = ALLOWED_STAGE_NEXT[String(order.status)] ?? [];
    if (!allowedNext.includes(nextStatus)) {
      res.status(400).json({
        error: `Transisi status tidak valid dari ${order.status} ke ${nextStatus}.`,
      });
      return;
    }

    const now = new Date().toISOString();
    sqlite
      .prepare('UPDATE orders SET status = ?, version = version + 1, updated_at = ? WHERE id = ?')
      .run(nextStatus, now, id);
    sqlite
      .prepare('UPDATE workshops SET is_active_30d = 1, updated_at = ? WHERE id = ?')
      .run(now, String(order.primary_workshop_id));

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'DECIDE_ORDER',
      target_entity: 'orders',
      target_id: String(order.order_code),
      summary: `Memperbarui tahap produksi ${order.order_code}: ${order.status} → ${nextStatus}.`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ item: formatOrder(updated) });
  }
);

// US-13: Split large order into multi-workshop work allocations (ADMIN only)
ordersRouter.post(
  '/:id/allocations',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const orderId = String(req.params.id);
    const workshopId = String(req.body?.workshop_id || '').trim();
    const allocatedQty = Number(req.body?.allocated_qty);

    if (!Number.isFinite(allocatedQty) || allocatedQty < 1) {
      res.status(400).json({ error: 'Kuantitas alokasi minimal 1 unit.' });
      return;
    }

    const order = sqlite
      .prepare('SELECT * FROM orders WHERE id = ?')
      .get(orderId) as Record<string, unknown> | undefined;
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }
    if (['TERKIRIM', 'DITOLAK', 'LULUS_QC'].includes(String(order.status))) {
      res.status(400).json({ error: 'Pesanan dengan status saat ini tidak dapat dibagi kerjanya.' });
      return;
    }

    const workshop = sqlite
      .prepare('SELECT * FROM workshops WHERE id = ?')
      .get(workshopId) as Record<string, unknown> | undefined;
    if (!workshop) {
      res.status(404).json({ error: 'Bengkel tujuan tidak ditemukan.' });
      return;
    }

    const existingSumRow = sqlite
      .prepare('SELECT COALESCE(SUM(allocated_qty), 0) as total FROM work_allocations WHERE order_id = ?')
      .get(orderId) as { total: number };
    const remainingToAllocate = Number(order.quantity) - Number(existingSumRow.total || 0);
    if (allocatedQty > remainingToAllocate) {
      res.status(400).json({
        error: `Kuantitas melebihi sisa yang belum dialokasikan (${remainingToAllocate} unit tersisa dari ${order.quantity} unit).`,
      });
      return;
    }

    const id = `alc-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    sqlite
      .prepare(
        `INSERT INTO work_allocations (id, order_id, workshop_id, workshop_name, location, allocated_qty, status, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'DITUGASKAN', ?)`
      )
      .run(
        id,
        orderId,
        workshopId,
        String(workshop.name),
        String(workshop.location),
        allocatedQty,
        now
      );

    const nextUsed = Math.min(
      Number(workshop.weekly_capacity_units),
      Number(workshop.used_capacity_units) + allocatedQty
    );
    sqlite
      .prepare(
        'UPDATE workshops SET used_capacity_units = ?, is_active_30d = 1, version = version + 1, updated_at = ? WHERE id = ?'
      )
      .run(nextUsed, now, workshopId);

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'WORK_ALLOCATION',
      target_entity: 'orders',
      target_id: String(order.order_code),
      summary: `Membagi ${allocatedQty} unit dari ${order.order_code} ke ${workshop.name} (${workshop.location}).`,
    });

    const created = sqlite.prepare('SELECT * FROM work_allocations WHERE id = ?').get(id);
    res.status(201).json({ item: created });
  }
);

// US-13: Update sub-task allocation progress (owning PERAJIN or ADMIN) + auto-aggregate parent order
ordersRouter.patch(
  '/allocations/:allocationId',
  requireAuth,
  requireRole('PERAJIN', 'ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const allocId = String(req.params.allocationId);
    const nextStatus = String(req.body?.status || '').toUpperCase();

    if (!['DITUGASKAN', 'PROSES', 'SELESAI'].includes(nextStatus)) {
      res.status(400).json({ error: 'Status alokasi harus DITUGASKAN, PROSES, atau SELESAI.' });
      return;
    }

    const alloc = sqlite
      .prepare('SELECT * FROM work_allocations WHERE id = ?')
      .get(allocId) as Record<string, unknown> | undefined;
    if (!alloc) {
      res.status(404).json({ error: 'Sub-tugas alokasi tidak ditemukan.' });
      return;
    }

    if (user.role === 'PERAJIN' && user.workshop_id !== alloc.workshop_id) {
      res.status(403).json({ error: 'Hanya bengkel yang ditugaskan yang dapat memperbarui sub-tugas ini.' });
      return;
    }

    const now = new Date().toISOString();
    sqlite
      .prepare('UPDATE work_allocations SET status = ?, updated_at = ? WHERE id = ?')
      .run(nextStatus, now, allocId);

    const allForOrder = sqlite
      .prepare('SELECT status FROM work_allocations WHERE order_id = ?')
      .all(String(alloc.order_id)) as { status: string }[];
    const parentOrder = sqlite
      .prepare('SELECT id, order_code, status FROM orders WHERE id = ?')
      .get(String(alloc.order_id)) as { id: string; order_code: string; status: string } | undefined;

    let parentAutoAdvanced = false;
    if (
      parentOrder &&
      allForOrder.length > 0 &&
      allForOrder.every((a) => a.status === 'SELESAI') &&
      ['DITERIMA', 'BAHAN_SIAP', 'PRODUKSI', 'PENGERINGAN'].includes(parentOrder.status)
    ) {
      sqlite
        .prepare("UPDATE orders SET status = 'SIAP_QC', version = version + 1, updated_at = ? WHERE id = ?")
        .run(now, parentOrder.id);
      parentAutoAdvanced = true;
    }

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'WORK_ALLOCATION',
      target_entity: 'work_allocations',
      target_id: parentOrder?.order_code ?? allocId,
      summary: `Sub-tugas ${alloc.workshop_name} (${alloc.allocated_qty} unit) diperbarui ke ${nextStatus}${
        parentAutoAdvanced ? ' — seluruh sub-tugas selesai, pesanan induk siap QC.' : '.'
      }`,
    });

    const updated = sqlite.prepare('SELECT * FROM work_allocations WHERE id = ?').get(allocId);
    res.json({ item: updated, parent_auto_siap_qc: parentAutoAdvanced });
  }
);

function nextConsolidationCode(): string {
  const rows = sqlite
    .prepare('SELECT consolidation_code FROM shipment_consolidations ORDER BY consolidation_code DESC')
    .all() as { consolidation_code: string }[];
  let maxNum = 0;
  for (const r of rows) {
    const m = r.consolidation_code.match(/KSL-\d{4}-(\d+)/);
    if (m) maxNum = Math.max(maxNum, Number(m[1]));
  }
  const year = new Date().getFullYear();
  return `KSL-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

function formatConsolidation(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    consolidation_code: String(row.consolidation_code),
    origin_hub: String(row.origin_hub),
    container_type: String(row.container_type),
    order_ids: JSON.parse(String(row.order_ids_json || '[]')),
    total_units: Number(row.total_units),
    departure_date: String(row.departure_date),
    status: String(row.status),
    created_by: String(row.created_by),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

// US-14: Create container shipment consolidation (ADMIN only)
ordersRouter.post(
  '/consolidations',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const orderIds = Array.isArray(req.body?.order_ids)
      ? (req.body.order_ids as string[]).filter(Boolean)
      : [];
    const originHub = String(req.body?.origin_hub || 'Jepara').trim();
    const containerType = String(
      req.body?.container_type || 'Kontainer 20ft FCL (Konsolidasi Koperasi)'
    ).trim();
    const departureDate = String(
      req.body?.departure_date || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
    ).trim();

    if (orderIds.length === 0) {
      res.status(400).json({ error: 'Pilih minimal satu pesanan yang lulus QC untuk dikonsolidasikan.' });
      return;
    }

    let totalUnits = 0;
    const validOrders: Record<string, unknown>[] = [];
    for (const oid of orderIds) {
      const ord = sqlite
        .prepare('SELECT * FROM orders WHERE id = ?')
        .get(oid) as Record<string, unknown> | undefined;
      if (!ord) {
        res.status(404).json({ error: `Pesanan ${oid} tidak ditemukan.` });
        return;
      }
      if (ord.status !== 'LULUS_QC') {
        res.status(400).json({
          error: `Pesanan ${ord.order_code} belum berstatus LULUS_QC sehingga belum boleh dikonsolidasikan.`,
        });
        return;
      }
      if (ord.consolidation_id) {
        res.status(400).json({ error: `Pesanan ${ord.order_code} sudah masuk konsolidasi lain.` });
        return;
      }
      const batch = sqlite
        .prepare('SELECT verification_status FROM material_batches WHERE id = ?')
        .get(String(ord.batch_id)) as { verification_status: string } | undefined;
      if (!batch || !['SAH', 'TERVERIFIKASI_BERTAHAP'].includes(batch.verification_status)) {
        res.status(400).json({
          error: `Batch bahan untuk ${ord.order_code} belum berstatus SAH atau TERVERIFIKASI_BERTAHAP.`,
        });
        return;
      }
      totalUnits += Number(ord.quantity);
      validOrders.push(ord);
    }

    const id = `ksl-${crypto.randomBytes(4).toString('hex')}`;
    const code = nextConsolidationCode();
    const now = new Date().toISOString();

    sqlite
      .prepare(
        `INSERT INTO shipment_consolidations (
          id, consolidation_code, origin_hub, container_type, order_ids_json,
          total_units, departure_date, status, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'TERJADWAL', ?, ?, ?)`
      )
      .run(
        id,
        code,
        originHub,
        containerType,
        JSON.stringify(orderIds),
        totalUnits,
        departureDate,
        `${user.name} (${user.role})`,
        now,
        now
      );

    for (const ord of validOrders) {
      sqlite
        .prepare('UPDATE orders SET consolidation_id = ?, version = version + 1, updated_at = ? WHERE id = ?')
        .run(id, now, String(ord.id));
    }

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'CONSOLIDATION_CREATED',
      target_entity: 'shipment_consolidations',
      target_id: code,
      summary: `Membuat konsolidasi ${code} (${validOrders.length} pesanan, ${totalUnits} unit) via Hub ${originHub}.`,
    });

    const created = sqlite
      .prepare('SELECT * FROM shipment_consolidations WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.status(201).json({ item: formatConsolidation(created) });
  }
);

// US-14: Advance consolidation status (TERJADWAL -> MUAT -> BERANGKAT)
ordersRouter.patch(
  '/consolidations/:id/status',
  requireAuth,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const id = String(req.params.id);
    const nextStatus = String(req.body?.status || '').toUpperCase();

    if (!['MUAT', 'BERANGKAT'].includes(nextStatus)) {
      res.status(400).json({ error: 'Status konsolidasi berikutnya harus MUAT atau BERANGKAT.' });
      return;
    }

    const cons = sqlite
      .prepare('SELECT * FROM shipment_consolidations WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    if (!cons) {
      res.status(404).json({ error: 'Konsolidasi tidak ditemukan.' });
      return;
    }

    const now = new Date().toISOString();
    const today = now.slice(0, 10);

    sqlite
      .prepare('UPDATE shipment_consolidations SET status = ?, updated_at = ? WHERE id = ?')
      .run(nextStatus, now, id);

    if (nextStatus === 'BERANGKAT') {
      const orderIds = JSON.parse(String(cons.order_ids_json || '[]')) as string[];
      for (const oid of orderIds) {
        const ord = sqlite
          .prepare('SELECT id, ordered_at, primary_workshop_id, quantity FROM orders WHERE id = ?')
          .get(oid) as
          | { id: string; ordered_at: string; primary_workshop_id: string; quantity: number }
          | undefined;
        if (!ord) continue;
        const actualLeadDays = diffDays(ord.ordered_at, today);
        sqlite
          .prepare(
            `UPDATE orders
             SET status = 'TERKIRIM', shipped_at = ?, lead_time_days = ?, version = version + 1, updated_at = ?
             WHERE id = ?`
          )
          .run(today, actualLeadDays, now, ord.id);

        // Free capacity on workshop upon dispatch
        sqlite
          .prepare(
            `UPDATE workshops
             SET used_capacity_units = MAX(0, used_capacity_units - ?), version = version + 1, updated_at = ?
             WHERE id = ?`
          )
          .run(ord.quantity, now, ord.primary_workshop_id);
      }
    }

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'CONSOLIDATION_UPDATED',
      target_entity: 'shipment_consolidations',
      target_id: String(cons.consolidation_code),
      summary: `Konsolidasi ${cons.consolidation_code} diperbarui ke status ${nextStatus}${
        nextStatus === 'BERANGKAT' ? ' (seluruh pesanan terkait ditandai TERKIRIM).' : '.'
      }`,
    });

    const updated = sqlite
      .prepare('SELECT * FROM shipment_consolidations WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ item: formatConsolidation(updated) });
  }
);
