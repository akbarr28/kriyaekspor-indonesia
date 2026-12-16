export type UserRole =
  | 'PERAJIN'
  | 'DESAINER'
  | 'PEMASOK'
  | 'EKSPORTIR'
  | 'VERIFIER'
  | 'DINAS'
  | 'ADMIN';

export type PilotLocation = 'Jepara' | 'Yogyakarta' | 'Bali';

export type SyncStatus = 'SYNCED' | 'PENDING' | 'CONFLICT';

export type VerificationStatus =
  | 'MENUNGGU_VERIFIKASI'
  | 'TERVERIFIKASI_BERTAHAP'
  | 'SAH'
  | 'REVISI'
  | 'DITOLAK';

export type OrderStatus =
  | 'PENAWARAN'
  | 'DITERIMA'
  | 'PRODUKSI'
  | 'PENGERINGAN'
  | 'SIAP_QC'
  | 'LULUS_QC'
  | 'TERKIRIM';

export interface UserAccount {
  id: string;
  name: string;
  title: string;
  organization: string;
  role: UserRole;
  location: PilotLocation;
  workshop_id?: string;
  supplier_id?: string;
  avatar_initials: string;
}

export interface Workshop {
  id: string;
  name: string;
  owner_name: string;
  location: PilotLocation;
  specialty: string;
  weekly_capacity_units: number;
  used_capacity_units: number;
  is_active_30d: boolean;
  has_new_buyer_12m: boolean;
  sync_status: SyncStatus;
  updated_at: string;
}

export interface Design {
  id: string;
  designer_id: string;
  designer_name: string;
  title: string;
  category: 'Kursi Jati' | 'Lampu Rotan' | 'Meja Suar' | 'Set Ruang Makan';
  location_origin: PilotLocation;
  public_summary: string;
  dimensions_public: string;
  access_level: 'RESTRICTED' | 'OPEN';
  blueprint_specs: {
    wood_grade: string;
    moisture_max_pct: number;
    joinery_detail: string;
    finish_coat: string;
    tolerance_mm: number;
    cad_filename: string;
    secret_notes: string;
  };
  created_at: string;
}

export interface DesignAccessGrant {
  id: string;
  design_id: string;
  requester_id: string;
  requester_name: string;
  requester_role: UserRole;
  purpose: string;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED';
  watermark_code: string;
  approved_by?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  scale: 'KECIL' | 'BESAR';
  location: PilotLocation;
  material_focus: string;
  coaching_status: 'LENGKAP' | 'PEMBINAAN_DINAS';
  grace_period_until?: string;
  next_clinic_date?: string;
  docs_completed: string[];
  docs_missing: string[];
}

export interface MaterialBatch {
  id: string;
  batch_code: string;
  supplier_id: string;
  supplier_name: string;
  supplier_scale: 'KECIL' | 'BESAR';
  workshop_id: string;
  workshop_name: string;
  location: PilotLocation;
  material_type: string;
  volume_m3: number;
  doc_filename: string;
  doc_sha256_hash: string;
  is_partial_doc: boolean;
  verification_status: VerificationStatus;
  verifier_notes?: string;
  verified_by?: string;
  verified_at?: string;
  sync_status: SyncStatus;
  created_at: string;
}

export interface VerificationRecord {
  id: string;
  batch_id: string;
  batch_code: string;
  verifier_id: string;
  verifier_name: string;
  decision: 'SAH' | 'REVISI' | 'DITOLAK';
  notes: string;
  verified_at: string;
}

export interface OrderSpecRevision {
  version_no: number;
  change_summary: string;
  changed_by: string;
  artisan_approved: boolean;
  created_at: string;
}

export interface WorkAllocation {
  id: string;
  order_id: string;
  workshop_id: string;
  workshop_name: string;
  location: PilotLocation;
  allocated_qty: number;
  status: 'DITUGASKAN' | 'PROSES' | 'SELESAI';
}

export interface Order {
  id: string;
  order_code: string;
  exporter_id: string;
  exporter_name: string;
  buyer_name: string;
  buyer_country: string;
  is_new_buyer_12m: boolean;
  design_id: string;
  design_title: string;
  primary_workshop_id: string;
  primary_workshop_name: string;
  location: PilotLocation;
  batch_id: string;
  batch_code: string;
  consolidation_id?: string;
  quantity: number;
  spec_version: number;
  spec_revisions: OrderSpecRevision[];
  agreed_price_total: number;
  status: OrderStatus;
  drying_days_required: number;
  lead_time_days: number;
  ordered_at: string;
  target_ship_date: string;
  shipped_at?: string;
  sync_status: SyncStatus;
  updated_at: string;
}

export interface QcInspection {
  id: string;
  order_id: string;
  order_code: string;
  workshop_id: string;
  location: PilotLocation;
  attempt_no: number;
  check_dimension: boolean;
  check_moisture_ok: boolean;
  moisture_reading_pct: number;
  check_finishing: boolean;
  check_spec_match: boolean;
  passed: boolean;
  notes: string;
  inspector_id: string;
  inspector_name: string;
  sync_status: SyncStatus;
  inspected_at: string;
}

export interface ShipmentConsolidation {
  id: string;
  consolidation_code: string;
  origin_hub: PilotLocation;
  container_type: string;
  order_ids: string[];
  total_units: number;
  departure_date: string;
  status: 'TERJADWAL' | 'MUAT' | 'BERANGKAT';
  created_by: string;
  created_at: string;
}

/**
 * TIER 3 — STRICTLY PRIVATE TO OWNER WORKSHOP
 * Eksportir, Pemasok, Desainer, dan bengkel pesaing DILARANG mengakses entitas ini.
 */
export interface WorkshopPrivateCost {
  id: string;
  workshop_id: string;
  order_id: string;
  order_code: string;
  material_cost: number;
  labor_cost: number;
  overhead_cost: number;
  revenue_received: number;
  net_margin_pct: number;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  actor_role: UserRole;
  action:
    | 'VIEW_DESIGN_FULL'
    | 'DOWNLOAD_WATERMARK'
    | 'REQUEST_DESIGN_ACCESS'
    | 'APPROVE_DESIGN_GRANT'
    | 'REJECT_DESIGN_GRANT'
    | 'CREATE_BATCH_HASH'
    | 'DUPLICATE_HASH_BLOCKED'
    | 'VERIFY_BATCH'
    | 'CREATE_ORDER'
    | 'UPDATE_SPEC'
    | 'APPROVE_SPEC'
    | 'QC_SUBMIT'
    | 'WORK_ALLOCATION'
    | 'CONSOLIDATION_CREATED'
    | 'UPDATE_WORKSHOP_CAPACITY'
    | 'UPDATE_PRIVATE_HPP'
    | 'SYNC_PUSH'
    | 'EXPORT_MOV_DATA';
  target_entity: string;
  target_id: string;
  summary: string;
  created_at: string;
}

export interface SyncQueueItem {
  id: string;
  entity: string;
  entity_id: string;
  operation: 'CREATE' | 'UPDATE';
  summary: string;
  payload_json: string;
  status: 'PENDING' | 'SYNCED';
  created_at: string;
  synced_at?: string;
}
