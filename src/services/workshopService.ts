import { db } from '../db/database';
import type { PilotLocation, UserAccount, Workshop } from '../types';
import { ApiError, apiRequest } from './apiClient';
import { generateUuid } from './cryptoService';
import { enqueueOfflineMutation, recordAuditLog } from './syncService';

export interface WorkshopPayload {
  name: string;
  owner_name: string;
  location: PilotLocation;
  specialty: string;
  weekly_capacity_units: number;
  used_capacity_units: number;
  is_active_30d: boolean;
}

export async function createWorkshopRecord(
  payload: WorkshopPayload,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: Workshop; synced: boolean }> {
  const safeUsed = Math.min(
    Math.max(0, payload.used_capacity_units),
    Math.max(1, payload.weekly_capacity_units)
  );
  const cleanPayload: WorkshopPayload = {
    ...payload,
    name: payload.name.trim(),
    owner_name: payload.owner_name.trim(),
    specialty: payload.specialty.trim(),
    used_capacity_units: safeUsed,
  };

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: Workshop }>('/api/workshops', {
        method: 'POST',
        body: cleanPayload,
      });
      await db.workshops.put(resp.item);
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  const now = new Date().toISOString();
  const id = `ws-${cleanPayload.location.toLowerCase()}-${generateUuid().slice(0, 6)}`;
  const localItem: Workshop = {
    id,
    ...cleanPayload,
    has_new_buyer_12m: false,
    version: 1,
    sync_status: 'PENDING',
    updated_at: now,
  };

  const status = await enqueueOfflineMutation({
    entity: 'workshops',
    entity_id: id,
    operation: 'CREATE',
    summary: `Tambah bengkel baru ${cleanPayload.name} (${cleanPayload.location})`,
    payload: localItem,
    isOffline: true,
  });
  localItem.sync_status = status;
  await db.workshops.put(localItem);
  await recordAuditLog({
    user,
    action: 'CREATE_WORKSHOP',
    target_entity: 'workshops',
    target_id: id,
    summary: `Mendaftarkan bengkel ${cleanPayload.name} secara offline.`,
  });

  return { item: localItem, synced: false };
}

export async function updateWorkshopRecord(
  workshop: Workshop,
  updates: WorkshopPayload,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: Workshop; synced: boolean }> {
  const safeUsed = Math.min(
    Math.max(0, updates.used_capacity_units),
    Math.max(1, updates.weekly_capacity_units)
  );
  const cleanUpdates = {
    ...updates,
    name: updates.name.trim(),
    owner_name: updates.owner_name.trim(),
    specialty: updates.specialty.trim(),
    used_capacity_units: safeUsed,
  };

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: Workshop }>(`/api/workshops/${workshop.id}`, {
        method: 'PATCH',
        body: { ...cleanUpdates, base_version: workshop.version ?? 1 },
      });
      await db.workshops.put(resp.item);
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  const now = new Date().toISOString();
  const localUpdated: Workshop = {
    ...workshop,
    ...cleanUpdates,
    sync_status: 'PENDING',
    updated_at: now,
  };

  const status = await enqueueOfflineMutation({
    entity: 'workshops',
    entity_id: workshop.id,
    operation: 'UPDATE',
    base_version: workshop.version ?? 1,
    summary: `Perbarui profil & kapasitas ${cleanUpdates.name}: ${safeUsed}/${cleanUpdates.weekly_capacity_units} unit/mgg`,
    payload: cleanUpdates,
    isOffline: true,
  });
  localUpdated.sync_status = status;
  await db.workshops.put(localUpdated);
  await recordAuditLog({
    user,
    action: 'UPDATE_WORKSHOP_CAPACITY',
    target_entity: 'workshops',
    target_id: workshop.id,
    summary: `Memperbarui ${cleanUpdates.name} secara offline (${safeUsed}/${cleanUpdates.weekly_capacity_units} unit/minggu).`,
  });

  return { item: localUpdated, synced: false };
}
