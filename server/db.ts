import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = process.env.KRIYA_DATA_DIR
  ? path.resolve(process.env.KRIYA_DATA_DIR, 'data')
  : path.resolve(process.cwd(), 'server', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const DB_PATH = path.join(DATA_DIR, 'kriyaekspor.sqlite');
export const sqlite = new DatabaseSync(DB_PATH);

sqlite.exec('PRAGMA journal_mode = WAL;');
sqlite.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(`kriyaekspor-salt-v1:${password}`).digest('hex');
}

export function initSchema(): void {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      title TEXT NOT NULL,
      organization TEXT NOT NULL,
      role TEXT NOT NULL,
      location TEXT NOT NULL,
      workshop_id TEXT,
      supplier_id TEXT,
      avatar_initials TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS workshops (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_name TEXT NOT NULL,
      location TEXT NOT NULL,
      specialty TEXT NOT NULL,
      weekly_capacity_units INTEGER NOT NULL,
      used_capacity_units INTEGER NOT NULL DEFAULT 0,
      is_active_30d INTEGER NOT NULL DEFAULT 1,
      has_new_buyer_12m INTEGER NOT NULL DEFAULT 0,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY,
      designer_id TEXT NOT NULL,
      designer_name TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      location_origin TEXT NOT NULL,
      public_summary TEXT NOT NULL,
      dimensions_public TEXT NOT NULL,
      access_level TEXT NOT NULL,
      thumbnail_url TEXT,
      blueprint_url TEXT,
      blueprint_specs_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS design_access_grants (
      id TEXT PRIMARY KEY,
      design_id TEXT NOT NULL,
      requester_id TEXT NOT NULL,
      requester_name TEXT NOT NULL,
      requester_role TEXT NOT NULL,
      purpose TEXT NOT NULL,
      status TEXT NOT NULL,
      watermark_code TEXT NOT NULL,
      approved_by TEXT,
      expires_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      scale TEXT NOT NULL,
      location TEXT NOT NULL,
      material_focus TEXT NOT NULL,
      coaching_status TEXT NOT NULL,
      grace_period_until TEXT,
      next_clinic_date TEXT,
      docs_completed_json TEXT NOT NULL,
      docs_missing_json TEXT NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS material_batches (
      id TEXT PRIMARY KEY,
      batch_code TEXT UNIQUE NOT NULL,
      supplier_id TEXT NOT NULL,
      supplier_name TEXT NOT NULL,
      supplier_scale TEXT NOT NULL,
      workshop_id TEXT NOT NULL,
      workshop_name TEXT NOT NULL,
      location TEXT NOT NULL,
      material_type TEXT NOT NULL,
      volume_m3 REAL NOT NULL,
      doc_filename TEXT NOT NULL,
      doc_file_url TEXT,
      doc_sha256_hash TEXT NOT NULL,
      is_partial_doc INTEGER NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL,
      verifier_notes TEXT,
      verified_by TEXT,
      verified_at TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS verification_records (
      id TEXT PRIMARY KEY,
      batch_id TEXT NOT NULL,
      batch_code TEXT NOT NULL,
      verifier_id TEXT NOT NULL,
      verifier_name TEXT NOT NULL,
      decision TEXT NOT NULL,
      notes TEXT NOT NULL,
      verified_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_code TEXT UNIQUE NOT NULL,
      exporter_id TEXT NOT NULL,
      exporter_name TEXT NOT NULL,
      buyer_name TEXT NOT NULL,
      buyer_country TEXT NOT NULL,
      is_new_buyer_12m INTEGER NOT NULL DEFAULT 0,
      design_id TEXT NOT NULL,
      design_title TEXT NOT NULL,
      primary_workshop_id TEXT NOT NULL,
      primary_workshop_name TEXT NOT NULL,
      location TEXT NOT NULL,
      batch_id TEXT NOT NULL,
      batch_code TEXT NOT NULL,
      consolidation_id TEXT,
      quantity INTEGER NOT NULL,
      spec_version INTEGER NOT NULL DEFAULT 1,
      spec_revisions_json TEXT NOT NULL,
      agreed_price_total REAL NOT NULL,
      negotiation_notes TEXT,
      status TEXT NOT NULL,
      drying_days_required INTEGER NOT NULL DEFAULT 12,
      lead_time_days INTEGER NOT NULL DEFAULT 30,
      ordered_at TEXT NOT NULL,
      target_ship_date TEXT NOT NULL,
      shipped_at TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS work_allocations (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      workshop_id TEXT NOT NULL,
      workshop_name TEXT NOT NULL,
      location TEXT NOT NULL,
      allocated_qty INTEGER NOT NULL,
      status TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS qc_inspections (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      order_code TEXT NOT NULL,
      workshop_id TEXT NOT NULL,
      location TEXT NOT NULL,
      attempt_no INTEGER NOT NULL,
      check_dimension INTEGER NOT NULL,
      check_moisture_ok INTEGER NOT NULL,
      moisture_reading_pct REAL NOT NULL,
      check_finishing INTEGER NOT NULL,
      check_spec_match INTEGER NOT NULL,
      passed INTEGER NOT NULL,
      notes TEXT NOT NULL,
      photo_url TEXT,
      inspector_id TEXT NOT NULL,
      inspector_name TEXT NOT NULL,
      inspected_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipment_consolidations (
      id TEXT PRIMARY KEY,
      consolidation_code TEXT UNIQUE NOT NULL,
      origin_hub TEXT NOT NULL,
      container_type TEXT NOT NULL,
      order_ids_json TEXT NOT NULL,
      total_units INTEGER NOT NULL,
      departure_date TEXT NOT NULL,
      status TEXT NOT NULL,
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS workshop_private_costs (
      id TEXT PRIMARY KEY,
      workshop_id TEXT NOT NULL,
      order_id TEXT NOT NULL,
      order_code TEXT NOT NULL,
      material_cost REAL NOT NULL,
      labor_cost REAL NOT NULL,
      overhead_cost REAL NOT NULL,
      revenue_received REAL NOT NULL,
      net_margin_pct REAL NOT NULL,
      notes TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target_entity TEXT NOT NULL,
      target_id TEXT NOT NULL,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export function recordServerAudit(params: {
  actor_id: string;
  actor_name: string;
  actor_role: string;
  action: string;
  target_entity: string;
  target_id: string;
  summary: string;
}): void {
  sqlite
    .prepare(
      `INSERT INTO audit_logs (id, actor_id, actor_name, actor_role, action, target_entity, target_id, summary, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      crypto.randomUUID(),
      params.actor_id,
      params.actor_name,
      params.actor_role,
      params.action,
      params.target_entity,
      params.target_id,
      params.summary,
      new Date().toISOString()
    );
}
