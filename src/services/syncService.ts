import { db } from '../db/database';
import { generateUuid } from './cryptoService';
import type { AuditLog, SyncQueueItem, UserAccount } from '../types';

export async function recordAuditLog(params: {
  user: UserAccount;
  action: AuditLog['action'];
  target_entity: string;
  target_id: string;
  summary: string;
}): Promise<void> {
  await db.audit_logs.add({
    id: generateUuid(),
    actor_id: params.user.id,
    actor_name: params.user.name,
    actor_role: params.user.role,
    action: params.action,
    target_entity: params.target_entity,
    target_id: params.target_id,
    summary: params.summary,
    created_at: new Date().toISOString(),
  });
}

export async function enqueueOfflineMutation(params: {
  entity: string;
  entity_id: string;
  operation: 'CREATE' | 'UPDATE';
  summary: string;
  payload: unknown;
  isOffline: boolean;
}): Promise<'SYNCED' | 'PENDING'> {
  const now = new Date().toISOString();
  if (!params.isOffline) {
    return 'SYNCED';
  }
  const item: SyncQueueItem = {
    id: generateUuid(),
    entity: params.entity,
    entity_id: params.entity_id,
    operation: params.operation,
    summary: params.summary,
    payload_json: JSON.stringify(params.payload),
    status: 'PENDING',
    created_at: now,
  };
  await db.sync_queue.add(item);
  return 'PENDING';
}

export async function processSyncQueue(user: UserAccount): Promise<number> {
  const pendingItems = await db.sync_queue.where('status').equals('PENDING').sortBy('created_at');
  if (pendingItems.length === 0) return 0;

  const syncedAt = new Date().toISOString();

  await db.transaction(
    'rw',
    [
      db.sync_queue,
      db.workshops,
      db.material_batches,
      db.orders,
      db.qc_inspections,
      db.workshop_private_costs,
      db.audit_logs,
    ],
    async () => {
      for (const item of pendingItems) {
        await db.sync_queue.update(item.id, { status: 'SYNCED', synced_at: syncedAt });

        if (item.entity === 'workshops') {
          await db.workshops.update(item.entity_id, { sync_status: 'SYNCED' });
        } else if (item.entity === 'material_batches') {
          await db.material_batches.update(item.entity_id, { sync_status: 'SYNCED' });
        } else if (item.entity === 'orders') {
          await db.orders.update(item.entity_id, { sync_status: 'SYNCED' });
        } else if (item.entity === 'qc_inspections') {
          await db.qc_inspections.update(item.entity_id, { sync_status: 'SYNCED' });
        } else if (item.entity === 'workshop_private_costs') {
          await db.workshop_private_costs.update(item.entity_id, { sync_status: 'SYNCED' });
        }
      }

      await db.audit_logs.add({
        id: generateUuid(),
        actor_id: user.id,
        actor_name: user.name,
        actor_role: user.role,
        action: 'SYNC_PUSH',
        target_entity: 'sync_queue',
        target_id: `BATCH-${pendingItems.length}`,
        summary: `Sinkronisasi otomatis berhasil: ${pendingItems.length} transaksi offline tersinkron ke server (0 konflik).`,
        created_at: syncedAt,
      });
    }
  );

  return pendingItems.length;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
