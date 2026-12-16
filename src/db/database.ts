import Dexie, { type Table } from 'dexie';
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
  VerificationRecord,
  WorkAllocation,
  Workshop,
  WorkshopPrivateCost,
} from '../types';

export class KriyaEksporDB extends Dexie {
  workshops!: Table<Workshop, string>;
  designs!: Table<Design, string>;
  design_access_grants!: Table<DesignAccessGrant, string>;
  suppliers!: Table<Supplier, string>;
  material_batches!: Table<MaterialBatch, string>;
  verification_records!: Table<VerificationRecord, string>;
  orders!: Table<Order, string>;
  work_allocations!: Table<WorkAllocation, string>;
  qc_inspections!: Table<QcInspection, string>;
  shipment_consolidations!: Table<ShipmentConsolidation, string>;
  workshop_private_costs!: Table<WorkshopPrivateCost, string>;
  anonymized_margins!: Table<AnonymizedMarginRow, number>;
  audit_logs!: Table<AuditLog, string>;
  sync_queue!: Table<SyncQueueItem, string>;

  constructor() {
    super('KriyaEksporOfflineDB');
    this.version(1).stores({
      workshops: 'id, location, is_active_30d, sync_status',
      designs: 'id, designer_id, access_level, location_origin',
      design_access_grants: 'id, design_id, requester_id, status',
      suppliers: 'id, scale, location, coaching_status',
      material_batches:
        'id, batch_code, supplier_id, workshop_id, location, verification_status, doc_sha256_hash, sync_status',
      verification_records: 'id, batch_id, verifier_id, verified_at',
      orders:
        'id, order_code, exporter_id, primary_workshop_id, location, status, batch_id, consolidation_id, sync_status',
      work_allocations: 'id, order_id, workshop_id, status',
      qc_inspections: 'id, order_id, workshop_id, location, attempt_no, passed, sync_status',
      shipment_consolidations: 'id, consolidation_code, origin_hub, status',
      workshop_private_costs: 'id, workshop_id, order_id, sync_status',
      audit_logs: 'id, actor_id, actor_role, action, target_entity, created_at',
      sync_queue: 'id, entity, status, created_at',
    });

    this.version(2).stores({
      workshops: 'id, location, is_active_30d, sync_status',
      designs: 'id, designer_id, access_level, location_origin',
      design_access_grants: 'id, design_id, requester_id, status',
      suppliers: 'id, scale, location, coaching_status',
      material_batches:
        'id, batch_code, supplier_id, workshop_id, location, verification_status, doc_sha256_hash, sync_status',
      verification_records: 'id, batch_id, verifier_id, verified_at',
      orders:
        'id, order_code, exporter_id, primary_workshop_id, location, status, batch_id, consolidation_id, sync_status',
      work_allocations: 'id, order_id, workshop_id, status',
      qc_inspections: 'id, order_id, workshop_id, location, attempt_no, passed, sync_status',
      shipment_consolidations: 'id, consolidation_code, origin_hub, status',
      workshop_private_costs: 'id, workshop_id, order_id, sync_status',
      anonymized_margins: '++id, location',
      audit_logs: 'id, actor_id, actor_role, action, target_entity, created_at',
      sync_queue: 'id, entity, status, created_at',
    });

    // Version 3: Full index alignment with API_CONTRACT.md Section 5
    // Prevents Dexie SchemaError on orderBy('created_at' | 'inspected_at' | 'updated_at')
    this.version(3).stores({
      workshops: 'id, location, is_active_30d, sync_status, updated_at',
      designs: 'id, designer_id, access_level, location_origin, created_at',
      design_access_grants: 'id, design_id, requester_id, status, created_at',
      suppliers: 'id, scale, location, coaching_status',
      material_batches:
        'id, batch_code, supplier_id, workshop_id, location, verification_status, doc_sha256_hash, sync_status, created_at',
      verification_records: 'id, batch_id, verifier_id, verified_at',
      orders:
        'id, order_code, exporter_id, primary_workshop_id, location, status, batch_id, consolidation_id, sync_status, updated_at',
      work_allocations: 'id, order_id, workshop_id, status, updated_at',
      qc_inspections:
        'id, order_id, workshop_id, location, attempt_no, passed, sync_status, inspected_at',
      shipment_consolidations: 'id, consolidation_code, origin_hub, status, created_at',
      workshop_private_costs: 'id, workshop_id, order_id, sync_status, updated_at',
      anonymized_margins: '++id, location',
      audit_logs: 'id, actor_id, actor_role, action, target_entity, created_at',
      sync_queue: 'id, entity, status, created_at',
    });
  }
}

export const db = new KriyaEksporDB();

export async function clearUserScopedCache(preservePending: boolean): Promise<void> {
  const pendingCount = preservePending
    ? await db.sync_queue.where('status').equals('PENDING').count()
    : 0;

  await db.transaction(
    'rw',
    [
      db.workshop_private_costs,
      db.audit_logs,
      db.designs,
      db.design_access_grants,
      db.orders,
      db.material_batches,
      db.qc_inspections,
      db.work_allocations,
      db.shipment_consolidations,
      db.verification_records,
      db.suppliers,
      db.workshops,
      db.anonymized_margins,
    ],
    async () => {
      // Tier-3 HPP & Audit logs are ALWAYS cleared on logout
      await db.workshop_private_costs.clear();
      await db.audit_logs.clear();

      if (pendingCount === 0) {
        await db.designs.clear();
        await db.design_access_grants.clear();
        await db.orders.clear();
        await db.material_batches.clear();
        await db.qc_inspections.clear();
        await db.work_allocations.clear();
        await db.shipment_consolidations.clear();
        await db.verification_records.clear();
        await db.suppliers.clear();
        await db.workshops.clear();
        await db.anonymized_margins.clear();
      }
    }
  );
}
