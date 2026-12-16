import { db } from '../db/database';
import type { Order, UserAccount } from '../types';
import { ApiError, apiRequest } from './apiClient';
import { generateUuid } from './cryptoService';
import { enqueueOfflineMutation, pullSnapshotFromServer, recordAuditLog } from './syncService';

export interface CreateOrderInput {
  buyer_name: string;
  buyer_country: string;
  is_new_buyer_12m: boolean;
  design_id: string;
  primary_workshop_id: string;
  batch_id: string;
  quantity: number;
  agreed_price_total: number;
  drying_days_required: number;
  target_ship_date: string;
  initial_spec_notes?: string;
}

export async function createOrderRecord(
  input: CreateOrderInput,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: Order; synced: boolean }> {
  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: Order }>('/api/orders', {
        method: 'POST',
        body: input,
      });
      await db.orders.put(resp.item);
      await pullSnapshotFromServer();
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  // Offline fallback
  const ws = await db.workshops.get(input.primary_workshop_id);
  const dsn = await db.designs.get(input.design_id);
  const bch = await db.material_batches.get(input.batch_id);
  if (!ws || !dsn || !bch) throw new Error('Desain, bengkel, atau batch tidak ditemukan.');

  const allOrders = await db.orders.toArray();
  const nextNum = allOrders.length + 1;
  const orderCode = `ORD-${new Date().getFullYear()}-${String(nextNum).padStart(3, '0')}`;
  const id = `ord-${generateUuid().slice(0, 8)}`;
  const now = new Date().toISOString();
  const orderedAt = now.slice(0, 10);
  const leadDays = Math.max(
    1,
    Math.round(
      (new Date(input.target_ship_date).getTime() - new Date(orderedAt).getTime()) / 86400000
    ) || 30
  );

  const localOrder: Order = {
    id,
    order_code: orderCode,
    exporter_id: user.id,
    exporter_name: user.organization,
    buyer_name: input.buyer_name.trim(),
    buyer_country: input.buyer_country.trim(),
    is_new_buyer_12m: input.is_new_buyer_12m,
    design_id: dsn.id,
    design_title: dsn.title,
    primary_workshop_id: ws.id,
    primary_workshop_name: ws.name,
    location: ws.location,
    batch_id: bch.id,
    batch_code: bch.batch_code,
    quantity: input.quantity,
    spec_version: 1,
    spec_revisions: [
      {
        version_no: 1,
        change_summary:
          input.initial_spec_notes?.trim() ||
          `Permintaan penawaran ${input.quantity} unit ${dsn.title} dengan batch ${bch.batch_code}.`,
        changed_by: `${user.name} (${user.role})`,
        artisan_approved: false,
        created_at: now,
      },
    ],
    agreed_price_total: input.agreed_price_total,
    status: 'PENAWARAN',
    drying_days_required: input.drying_days_required,
    lead_time_days: leadDays,
    ordered_at: orderedAt,
    target_ship_date: input.target_ship_date,
    version: 1,
    sync_status: 'PENDING',
    updated_at: now,
  };

  localOrder.sync_status = await enqueueOfflineMutation({
    entity: 'orders',
    entity_id: id,
    operation: 'CREATE',
    summary: `Buat RFQ ${orderCode} (${input.quantity} unit, ${ws.name})`,
    payload: localOrder,
    isOffline: true,
  });

  await db.orders.put(localOrder);
  await recordAuditLog({
    user,
    action: 'CREATE_ORDER',
    target_entity: 'orders',
    target_id: orderCode,
    summary: `Membuat RFQ ${orderCode} secara offline.`,
  });

  return { item: localOrder, synced: false };
}

export async function addOrderSpecRevision(
  order: Order,
  changeSummary: string,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: Order; synced: boolean }> {
  const cleanSummary = changeSummary.trim();
  if (!cleanSummary) throw new Error('Ringkasan perubahan spesifikasi wajib diisi.');

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: Order }>(`/api/orders/${order.id}/revisions`, {
        method: 'POST',
        body: { change_summary: cleanSummary },
      });
      await db.orders.put(resp.item);
      await pullSnapshotFromServer();
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  const nextVer = order.spec_version + 1;
  const now = new Date().toISOString();
  const updatedRevs = [
    ...order.spec_revisions,
    {
      version_no: nextVer,
      change_summary: cleanSummary,
      changed_by: `${user.name} (${user.role})`,
      artisan_approved: false,
      created_at: now,
    },
  ];

  const syncStatus = await enqueueOfflineMutation({
    entity: 'orders',
    entity_id: order.id,
    operation: 'UPDATE',
    base_version: order.version ?? 1,
    summary: `Revisi spesifikasi ${order.order_code} ke v${nextVer}`,
    payload: { spec_version: nextVer, spec_revisions: updatedRevs },
    isOffline: true,
  });

  const updated: Order = {
    ...order,
    spec_version: nextVer,
    spec_revisions: updatedRevs,
    sync_status: syncStatus,
    updated_at: now,
  };
  await db.orders.put(updated);
  await recordAuditLog({
    user,
    action: 'UPDATE_SPEC',
    target_entity: 'orders',
    target_id: order.order_code,
    summary: `Menerbitkan revisi spesifikasi v${nextVer} untuk ${order.order_code} (offline).`,
  });

  return { item: updated, synced: false };
}
