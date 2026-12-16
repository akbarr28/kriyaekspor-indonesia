import { db } from '../db/database';
import type { Order, UserAccount, WorkshopPrivateCost } from '../types';
import { ApiError, apiRequest } from './apiClient';
import { generateUuid } from './cryptoService';
import { enqueueOfflineMutation, pullSnapshotFromServer, recordAuditLog } from './syncService';

export interface SavePrivateCostInput {
  order: Order;
  material_cost: number;
  labor_cost: number;
  overhead_cost: number;
  revenue_received: number;
  notes?: string;
}

export async function savePrivateCostRecord(
  input: SavePrivateCostInput,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: WorkshopPrivateCost; synced: boolean }> {
  if (user.role !== 'PERAJIN' || !user.workshop_id) {
    throw new Error('Hanya pemilik bengkel yang dapat menyimpan catatan HPP privat.');
  }

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: WorkshopPrivateCost }>(
        `/api/private-costs/${input.order.id}`,
        {
          method: 'PUT',
          body: {
            material_cost: input.material_cost,
            labor_cost: input.labor_cost,
            overhead_cost: input.overhead_cost,
            revenue_received: input.revenue_received,
            notes: input.notes,
          },
        }
      );
      await db.workshop_private_costs.put(resp.item);
      await pullSnapshotFromServer();
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  const totalCost = input.material_cost + input.labor_cost + input.overhead_cost;
  const netProfit = input.revenue_received - totalCost;
  const net_margin_pct =
    input.revenue_received > 0
      ? Number(((netProfit / input.revenue_received) * 100).toFixed(1))
      : 0;

  const existing = await db.workshop_private_costs
    .where('order_id')
    .equals(input.order.id)
    .first();

  const id = existing ? existing.id : `hpp-${generateUuid().slice(0, 8)}`;
  const now = new Date().toISOString();

  const localCost: WorkshopPrivateCost = {
    id,
    workshop_id: user.workshop_id,
    order_id: input.order.id,
    order_code: input.order.order_code,
    material_cost: input.material_cost,
    labor_cost: input.labor_cost,
    overhead_cost: input.overhead_cost,
    revenue_received: input.revenue_received,
    net_margin_pct,
    notes: input.notes?.trim() || undefined,
    version: existing?.version ?? 1,
    sync_status: 'PENDING',
    updated_at: now,
  };

  localCost.sync_status = await enqueueOfflineMutation({
    entity: 'workshop_private_costs',
    entity_id: id,
    operation: existing ? 'UPDATE' : 'CREATE',
    base_version: existing?.version ?? 1,
    summary: `Simpan HPP Privat ${input.order.order_code}`,
    payload: localCost,
    isOffline: true,
  });

  await db.workshop_private_costs.put(localCost);
  await recordAuditLog({
    user,
    action: 'UPDATE_PRIVATE_HPP',
    target_entity: 'workshop_private_costs',
    target_id: input.order.order_code,
    summary: `Memperbarui catatan HPP privat untuk ${input.order.order_code} secara offline.`,
  });

  return { item: localCost, synced: false };
}

export async function deletePrivateCostRecord(id: string): Promise<void> {
  await apiRequest(`/api/private-costs/${id}`, { method: 'DELETE' });
  await db.workshop_private_costs.delete(id);
  await pullSnapshotFromServer();
}
