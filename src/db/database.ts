import Dexie, { type EntityTable } from 'dexie';
import type {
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
import {
  SEED_AUDIT_LOGS,
  SEED_BATCHES,
  SEED_CONSOLIDATIONS,
  SEED_DESIGNS,
  SEED_DESIGN_GRANTS,
  SEED_ORDERS,
  SEED_PRIVATE_COSTS,
  SEED_QC_INSPECTIONS,
  SEED_SUPPLIERS,
  SEED_VERIFICATIONS,
  SEED_WORKSHOPS,
  SEED_WORK_ALLOCATIONS,
} from './seedData';

export class KriyaEksporDB extends Dexie {
  workshops!: EntityTable<Workshop, 'id'>;
  designs!: EntityTable<Design, 'id'>;
  design_access_grants!: EntityTable<DesignAccessGrant, 'id'>;
  suppliers!: EntityTable<Supplier, 'id'>;
  material_batches!: EntityTable<MaterialBatch, 'id'>;
  verification_records!: EntityTable<VerificationRecord, 'id'>;
  orders!: EntityTable<Order, 'id'>;
  work_allocations!: EntityTable<WorkAllocation, 'id'>;
  qc_inspections!: EntityTable<QcInspection, 'id'>;
  shipment_consolidations!: EntityTable<ShipmentConsolidation, 'id'>;
  workshop_private_costs!: EntityTable<WorkshopPrivateCost, 'id'>;
  audit_logs!: EntityTable<AuditLog, 'id'>;
  sync_queue!: EntityTable<SyncQueueItem, 'id'>;

  constructor() {
    super('KriyaEksporIndonesiaDB_v1');
    this.version(1).stores({
      workshops: 'id, location, is_active_30d, sync_status',
      designs: 'id, designer_id, category, access_level',
      design_access_grants: 'id, design_id, requester_id, status',
      suppliers: 'id, scale, location, coaching_status',
      material_batches: 'id, batch_code, supplier_id, workshop_id, doc_sha256_hash, verification_status, sync_status',
      verification_records: 'id, batch_id, verifier_id, decision',
      orders: 'id, order_code, exporter_id, primary_workshop_id, batch_id, status, location, sync_status',
      work_allocations: 'id, order_id, workshop_id, status',
      qc_inspections: 'id, order_id, workshop_id, passed, attempt_no, sync_status',
      shipment_consolidations: 'id, consolidation_code, origin_hub, status',
      workshop_private_costs: 'id, workshop_id, order_id, sync_status',
      audit_logs: 'id, actor_id, actor_role, action, created_at',
      sync_queue: 'id, entity, entity_id, status, created_at',
    });
  }
}

export const db = new KriyaEksporDB();

let seedingPromise: Promise<void> | null = null;

export async function seedDatabaseIfNeeded(): Promise<void> {
  if (seedingPromise) return seedingPromise;

  seedingPromise = (async () => {
    const count = await db.workshops.count();
    if (count > 0) return;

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
        db.audit_logs,
      ],
      async () => {
        await db.workshops.bulkPut(SEED_WORKSHOPS);
        await db.designs.bulkPut(SEED_DESIGNS);
        await db.design_access_grants.bulkPut(SEED_DESIGN_GRANTS);
        await db.suppliers.bulkPut(SEED_SUPPLIERS);
        await db.material_batches.bulkPut(SEED_BATCHES);
        await db.verification_records.bulkPut(SEED_VERIFICATIONS);
        await db.orders.bulkPut(SEED_ORDERS);
        await db.work_allocations.bulkPut(SEED_WORK_ALLOCATIONS);
        await db.qc_inspections.bulkPut(SEED_QC_INSPECTIONS);
        await db.shipment_consolidations.bulkPut(SEED_CONSOLIDATIONS);
        await db.workshop_private_costs.bulkPut(SEED_PRIVATE_COSTS);
        await db.audit_logs.bulkPut(SEED_AUDIT_LOGS);
      }
    );
  })();

  try {
    await seedingPromise;
  } finally {
    seedingPromise = null;
  }
}

export async function resetDatabaseToSeed(): Promise<void> {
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
      db.audit_logs,
      db.sync_queue,
    ],
    async () => {
      await Promise.all([
        db.workshops.clear(),
        db.designs.clear(),
        db.design_access_grants.clear(),
        db.suppliers.clear(),
        db.material_batches.clear(),
        db.verification_records.clear(),
        db.orders.clear(),
        db.work_allocations.clear(),
        db.qc_inspections.clear(),
        db.shipment_consolidations.clear(),
        db.workshop_private_costs.clear(),
        db.audit_logs.clear(),
        db.sync_queue.clear(),
      ]);
      await db.workshops.bulkPut(SEED_WORKSHOPS);
      await db.designs.bulkPut(SEED_DESIGNS);
      await db.design_access_grants.bulkPut(SEED_DESIGN_GRANTS);
      await db.suppliers.bulkPut(SEED_SUPPLIERS);
      await db.material_batches.bulkPut(SEED_BATCHES);
      await db.verification_records.bulkPut(SEED_VERIFICATIONS);
      await db.orders.bulkPut(SEED_ORDERS);
      await db.work_allocations.bulkPut(SEED_WORK_ALLOCATIONS);
      await db.qc_inspections.bulkPut(SEED_QC_INSPECTIONS);
      await db.shipment_consolidations.bulkPut(SEED_CONSOLIDATIONS);
      await db.workshop_private_costs.bulkPut(SEED_PRIVATE_COSTS);
      await db.audit_logs.bulkPut(SEED_AUDIT_LOGS);
    }
  );
}
