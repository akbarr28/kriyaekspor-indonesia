import { db } from '../db/database';
import type { Order, QcInspection, UserAccount } from '../types';
import { ApiError, apiRequest, uploadFileToServer } from './apiClient';
import { generateUuid } from './cryptoService';
import { enqueueOfflineMutation, pullSnapshotFromServer, recordAuditLog } from './syncService';

export interface SubmitQcInput {
  order: Order;
  check_dimension: boolean;
  check_moisture_ok: boolean;
  moisture_reading_pct: number;
  check_finishing: boolean;
  check_spec_match: boolean;
  notes: string;
  photoFile?: File | null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function submitQcInspectionRecord(
  input: SubmitQcInput,
  user: UserAccount,
  isOffline: boolean
): Promise<{ item: QcInspection; synced: boolean }> {
  let photo_url: string | undefined;

  if (input.photoFile) {
    if (!isOffline) {
      try {
        const up = await uploadFileToServer(input.photoFile, 'qc');
        photo_url = up.url;
      } catch (err) {
        if (err instanceof ApiError) throw err;
        photo_url = await readFileAsDataUrl(input.photoFile);
      }
    } else {
      photo_url = await readFileAsDataUrl(input.photoFile);
    }
  }

  if (!isOffline) {
    try {
      const resp = await apiRequest<{ item: QcInspection }>('/api/qc', {
        method: 'POST',
        body: {
          order_id: input.order.id,
          check_dimension: input.check_dimension,
          check_moisture_ok: input.check_moisture_ok,
          moisture_reading_pct: input.moisture_reading_pct,
          check_finishing: input.check_finishing,
          check_spec_match: input.check_spec_match,
          notes: input.notes,
          photo_url,
        },
      });
      await db.qc_inspections.put(resp.item);
      await pullSnapshotFromServer();
      return { item: resp.item, synced: true };
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  // Offline-first fallback
  const prevAttempts = await db.qc_inspections.where('order_id').equals(input.order.id).count();
  const design = await db.designs.get(input.order.design_id);
  const maxMoisture = (design?.blueprint_specs?.moisture_max_pct ?? 12) + 0.5;
  const moisturePass = input.check_moisture_ok && input.moisture_reading_pct <= maxMoisture;
  const passed = input.check_dimension && moisturePass && input.check_finishing && input.check_spec_match;

  const id = `qc-${generateUuid().slice(0, 8)}`;
  const now = new Date().toISOString();
  const localRecord: QcInspection = {
    id,
    order_id: input.order.id,
    order_code: input.order.order_code,
    workshop_id: input.order.primary_workshop_id,
    location: input.order.location,
    attempt_no: prevAttempts + 1,
    check_dimension: input.check_dimension,
    check_moisture_ok: moisturePass,
    moisture_reading_pct: input.moisture_reading_pct,
    check_finishing: input.check_finishing,
    check_spec_match: input.check_spec_match,
    passed,
    notes:
      input.notes.trim() ||
      (passed ? 'Lulus inspeksi mutu (offline).' : 'Perlu perbaikan/rework (offline).'),
    photo_url,
    inspector_id: user.id,
    inspector_name: user.name,
    sync_status: 'PENDING',
    inspected_at: now,
  };

  localRecord.sync_status = await enqueueOfflineMutation({
    entity: 'qc_inspections',
    entity_id: id,
    operation: 'CREATE',
    summary: `Checklist QC #${localRecord.attempt_no} ${input.order.order_code} (${
      passed ? 'LULUS' : 'REWORK'
    })`,
    payload: localRecord,
    isOffline: true,
  });

  await db.qc_inspections.put(localRecord);
  const nextStatus = passed ? 'LULUS_QC' : 'REWORK';
  await enqueueOfflineMutation({
    entity: 'orders',
    entity_id: input.order.id,
    operation: 'UPDATE',
    base_version: input.order.version ?? 1,
    summary: `Update status ${input.order.order_code} → ${nextStatus} dari QC offline`,
    payload: { status: nextStatus },
    isOffline: true,
  });
  await db.orders.update(input.order.id, {
    status: nextStatus,
    sync_status: 'PENDING',
    updated_at: now,
  });
  await recordAuditLog({
    user,
    action: 'QC_SUBMIT',
    target_entity: 'orders',
    target_id: input.order.order_code,
    summary: `Inspeksi QC #${localRecord.attempt_no} ${passed ? 'LULUS' : 'REWORK'} (offline).`,
  });

  return { item: localRecord, synced: false };
}
