import { db } from '../db/database';
import { apiRequest } from './apiClient';
import { generateUuid } from './cryptoService';
import type {
  AnonymizedMarginRow,
  AuditLog,
  Design,
  DesignAccessGrant,
  MaterialBatch,
  Order,
  QcInspection,
  ShipmentConsolidation,
  Supplier,
  SyncQueueItem,
  UserAccount,
  VerificationRecord,
  WorkAllocation,
  Workshop,
  WorkshopPrivateCost,
} from '../types';

export interface ServerSnapshot {
  server_time: string;
  workshops: Workshop[];
  designs: Design[];
  design_access_grants: DesignAccessGrant[];
  suppliers: Supplier[];
  material_batches: MaterialBatch[];
  verification_records: VerificationRecord[];
  orders: Order[];
  work_allocations: WorkAllocation[];
  qc_inspections: QcInspection[];
  shipment_consolidations: ShipmentConsolidation[];
  workshop_private_costs: WorkshopPrivateCost[];
  anonymized_margins: AnonymizedMarginRow[];
  audit_logs: AuditLog[];
}

export async function applySnapshotToIndexedDB(snapshot: ServerSnapshot): Promise<void> {
  // Preserve any pending local offline mutations from being overwritten prematurely
  const pendingItems = await db.sync_queue.where('status').equals('PENDING').toArray();
  const pendingIdsByEntity = new Map<string, Set<string>>();
  for (const item of pendingItems) {
    if (!pendingIdsByEntity.has(item.entity)) pendingIdsByEntity.set(item.entity, new Set());
    pendingIdsByEntity.get(item.entity)!.add(item.entity_id);
  }

  await db.transaction(
    'rw',
    [
      db.workshops,
      db.designs,
      db.design_access_grants,
      db.suppliers,
      db.material_batches,
      db.verification_records,
      db.orders,
      db.work_allocations,
      db.qc_inspections,
      db.shipment_consolidations,
      db.workshop_private_costs,
      db.anonymized_margins,
      db.audit_logs,
    ],
    async () => {
      const syncEntityTable = async <T extends { id: string }>(
        table: {
          toArray: () => Promise<T[]>;
          clear: () => Promise<void>;
          bulkPut: (items: T[]) => Promise<unknown>;
        },
        serverItems: T[],
        pendingIds: Set<string>
      ) => {
        if (pendingIds.size === 0) {
          await table.clear();
          if (serverItems.length > 0) await table.bulkPut(serverItems);
          return;
        }
        const existingLocal = await table.toArray();
        const preservedPending = existingLocal.filter((row) => pendingIds.has(row.id));
        const serverWithoutPending = serverItems.filter((row) => !pendingIds.has(row.id));
        await table.clear();
        await table.bulkPut([...serverWithoutPending, ...preservedPending]);
      };

      await syncEntityTable(
        db.workshops,
        snapshot.workshops,
        pendingIdsByEntity.get('workshops') ?? new Set()
      );

      await db.designs.clear();
      if (snapshot.designs.length > 0) await db.designs.bulkPut(snapshot.designs);

      await db.design_access_grants.clear();
      if (snapshot.design_access_grants.length > 0) {
        await db.design_access_grants.bulkPut(snapshot.design_access_grants);
      }

      await db.suppliers.clear();
      if (snapshot.suppliers.length > 0) await db.suppliers.bulkPut(snapshot.suppliers);

      await syncEntityTable(
        db.material_batches,
        snapshot.material_batches,
        pendingIdsByEntity.get('material_batches') ?? new Set()
      );

      await db.verification_records.clear();
      if (snapshot.verification_records.length > 0) {
        await db.verification_records.bulkPut(snapshot.verification_records);
      }

      await syncEntityTable(
        db.orders,
        snapshot.orders,
        pendingIdsByEntity.get('orders') ?? new Set()
      );

      await db.work_allocations.clear();
      if (snapshot.work_allocations.length > 0) {
        await db.work_allocations.bulkPut(snapshot.work_allocations);
      }

      await syncEntityTable(
        db.qc_inspections,
        snapshot.qc_inspections,
        pendingIdsByEntity.get('qc_inspections') ?? new Set()
      );

      await db.shipment_consolidations.clear();
      if (snapshot.shipment_consolidations.length > 0) {
        await db.shipment_consolidations.bulkPut(snapshot.shipment_consolidations);
      }

      await syncEntityTable(
        db.workshop_private_costs,
        snapshot.workshop_private_costs,
        pendingIdsByEntity.get('workshop_private_costs') ?? new Set()
      );

      await db.anonymized_margins.clear();
      if (snapshot.anonymized_margins?.length) {
        await db.anonymized_margins.bulkAdd(snapshot.anonymized_margins);
      }

      await db.audit_logs.clear();
      if (snapshot.audit_logs.length > 0) await db.audit_logs.bulkPut(snapshot.audit_logs);
    }
  );
}

export async function pullSnapshotFromServer(): Promise<{ online: boolean; serverTime?: string }> {
  try {
    const snapshot = await apiRequest<ServerSnapshot>('/api/sync/snapshot');
    await applySnapshotToIndexedDB(snapshot);
    return { online: true, serverTime: snapshot.server_time };
  } catch {
    return { online: false };
  }
}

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
  base_version?: number;
  summary: string;
  payload: unknown;
  isOffline: boolean;
}): Promise<'SYNCED' | 'PENDING'> {
  const now = new Date().toISOString();
  const item: SyncQueueItem = {
    id: generateUuid(),
    entity: params.entity,
    entity_id: params.entity_id,
    operation: params.operation,
    base_version: params.base_version,
    summary: params.summary,
    payload_json: JSON.stringify(params.payload),
    status: 'PENDING',
    created_at: now,
  };

  if (params.isOffline) {
    await db.sync_queue.add(item);
    return 'PENDING';
  }

  // Try immediate push to Express + SQLite server; fall back to offline queue if unreachable
  try {
    const resp = await apiRequest<{
      results: { id: string; status: 'SYNCED' | 'CONFLICT' | 'ERROR'; message?: string }[];
      snapshot?: ServerSnapshot;
    }>('/api/sync/push', {
      method: 'POST',
      body: {
        mutations: [
          {
            id: item.id,
            entity: item.entity,
            entity_id: item.entity_id,
            operation: item.operation,
            base_version: item.base_version,
            summary: item.summary,
            payload: params.payload,
          },
        ],
      },
    });
    const r = resp.results?.[0];
    if (r?.status === 'CONFLICT') {
      item.status = 'CONFLICT';
      item.conflict_message = r.message;
      await db.sync_queue.add(item);
      return 'PENDING';
    }
    if (resp.snapshot) {
      await applySnapshotToIndexedDB(resp.snapshot);
    }
    return 'SYNCED';
  } catch {
    await db.sync_queue.add(item);
    return 'PENDING';
  }
}

export async function processSyncQueue(
  _user: UserAccount
): Promise<{ synced: number; conflicts: number; reachable: boolean }> {
  const pendingItems = await db.sync_queue.where('status').equals('PENDING').sortBy('created_at');
  if (pendingItems.length === 0) {
    const pull = await pullSnapshotFromServer();
    return { synced: 0, conflicts: 0, reachable: pull.online };
  }

  try {
    const payloadMutations = pendingItems.map((item) => ({
      id: item.id,
      entity: item.entity,
      entity_id: item.entity_id,
      operation: item.operation,
      base_version: item.base_version,
      summary: item.summary,
      payload: JSON.parse(item.payload_json),
    }));

    const resp = await apiRequest<{
      results: { id: string; status: 'SYNCED' | 'CONFLICT' | 'ERROR'; message?: string }[];
      synced_count: number;
      conflict_count: number;
      snapshot?: ServerSnapshot;
    }>('/api/sync/push', {
      method: 'POST',
      body: { mutations: payloadMutations },
    });

    const syncedAt = new Date().toISOString();
    for (const r of resp.results) {
      if (r.status === 'SYNCED') {
        await db.sync_queue.update(r.id, { status: 'SYNCED', synced_at: syncedAt });
      } else if (r.status === 'CONFLICT') {
        await db.sync_queue.update(r.id, {
          status: 'CONFLICT',
          conflict_message: r.message ?? 'Terjadi konflik versi dengan data server.',
        });
      }
    }

    if (resp.snapshot) {
      await applySnapshotToIndexedDB(resp.snapshot);
    }

    return {
      synced: resp.synced_count,
      conflicts: resp.conflict_count,
      reachable: true,
    };
  } catch {
    return { synced: 0, conflicts: 0, reachable: false };
  }
}

export async function resolveConflictUseServer(queueItemId: string): Promise<void> {
  await db.sync_queue.delete(queueItemId);
  await pullSnapshotFromServer();
}

export async function resolveConflictForceRetry(
  queueItemId: string,
  user: UserAccount
): Promise<{ synced: number; conflicts: number; reachable: boolean }> {
  // Remove stale base_version so server accepts the retried local revision
  await db.sync_queue.update(queueItemId, {
    status: 'PENDING',
    base_version: undefined,
    conflict_message: undefined,
  });
  return processSyncQueue(user);
}

export async function clearSyncedQueueHistory(): Promise<void> {
  const syncedIds = (await db.sync_queue.where('status').equals('SYNCED').toArray()).map(
    (i) => i.id
  );
  if (syncedIds.length > 0) {
    await db.sync_queue.bulkDelete(syncedIds);
  }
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
