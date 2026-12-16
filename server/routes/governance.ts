import { Router, type Response } from 'express';
import { type AuthenticatedRequest, requireAuth, requireRole } from '../auth';
import { recordServerAudit, sqlite } from '../db';

export const governanceRouter = Router();

const VALID_LOCATIONS = new Set(['Jepara', 'Yogyakarta', 'Bali']);

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
}

export function computeMovSummary(locationParam: string) {
  const filterLoc = VALID_LOCATIONS.has(locationParam) ? locationParam : 'ALL';

  const workshops = (
    filterLoc === 'ALL'
      ? sqlite.prepare('SELECT * FROM workshops').all()
      : sqlite.prepare('SELECT * FROM workshops WHERE location = ?').all(filterLoc)
  ) as Record<string, unknown>[];

  const orders = (
    filterLoc === 'ALL'
      ? sqlite.prepare('SELECT * FROM orders').all()
      : sqlite.prepare('SELECT * FROM orders WHERE location = ?').all(filterLoc)
  ) as Record<string, unknown>[];

  const qcAttempt1 = (
    filterLoc === 'ALL'
      ? sqlite.prepare('SELECT * FROM qc_inspections WHERE attempt_no = 1').all()
      : sqlite
          .prepare('SELECT * FROM qc_inspections WHERE attempt_no = 1 AND location = ?')
          .all(filterLoc)
  ) as Record<string, unknown>[];

  const batches = (
    filterLoc === 'ALL'
      ? sqlite.prepare('SELECT * FROM material_batches').all()
      : sqlite.prepare('SELECT * FROM material_batches WHERE location = ?').all(filterLoc)
  ) as Record<string, unknown>[];

  const marginRows = (
    filterLoc === 'ALL'
      ? sqlite.prepare('SELECT net_margin_pct FROM workshop_private_costs').all()
      : sqlite
          .prepare(
            `SELECT c.net_margin_pct
             FROM workshop_private_costs c
             JOIN workshops w ON w.id = c.workshop_id
             WHERE w.location = ?`
          )
          .all(filterLoc)
  ) as { net_margin_pct: number }[];

  const qcPassPct =
    qcAttempt1.length > 0
      ? Number(
          ((qcAttempt1.filter((q) => Boolean(q.passed)).length / qcAttempt1.length) * 100).toFixed(1)
        )
      : 0;

  const avgLeadTime =
    orders.length > 0
      ? Number(
          (
            orders.reduce((acc, o) => acc + Number(o.lead_time_days || 0), 0) / orders.length
          ).toFixed(1)
        )
      : 0;

  const newBuyerPct =
    workshops.length > 0
      ? Number(
          (
            (workshops.filter((w) => Boolean(w.has_new_buyer_12m)).length / workshops.length) *
            100
          ).toFixed(1)
        )
      : 0;

  const validBatchCount = batches.filter((b) => b.verification_status === 'SAH').length;
  const partialBatchCount = batches.filter(
    (b) => b.verification_status === 'TERVERIFIKASI_BERTAHAP'
  ).length;
  const validBatchPct =
    batches.length > 0 ? Number(((validBatchCount / batches.length) * 100).toFixed(1)) : 0;

  const activeWorkshopPct =
    workshops.length > 0
      ? Number(
          (
            (workshops.filter((w) => Boolean(w.is_active_30d)).length / workshops.length) *
            100
          ).toFixed(1)
        )
      : 0;

  const medianMarginPct = computeMedian(marginRows.map((m) => Number(m.net_margin_pct)));

  const items = [
    {
      id: 'MOV-1',
      name: 'Lolos Inspeksi Pertama (First-Pass QC)',
      dimension: 'Kualitas',
      unit: '%',
      baseline: 68,
      threshold70: 84,
      target100: 90,
      actual: qcPassPct,
      lowerIsBetter: false,
      note: `${qcAttempt1.filter((q) => Boolean(q.passed)).length} dari ${qcAttempt1.length} inspeksi percobaan ke-1 lulus`,
    },
    {
      id: 'MOV-2',
      name: 'Waktu Pemenuhan Pesanan (Lead Time)',
      dimension: 'Operasional',
      unit: ' hari',
      baseline: 45,
      threshold70: 35,
      target100: 30,
      actual: avgLeadTime,
      lowerIsBetter: true,
      note: `Rata-rata dari ${orders.length} pesanan ekspor`,
    },
    {
      id: 'MOV-3',
      name: 'Perajin Mendapat Pembeli Baru (12 bln)',
      dimension: 'Pasar',
      unit: '%',
      baseline: 15,
      threshold70: 29,
      target100: 35,
      actual: newBuyerPct,
      lowerIsBetter: false,
      note: `${workshops.filter((w) => Boolean(w.has_new_buyer_12m)).length} dari ${workshops.length} bengkel`,
    },
    {
      id: 'MOV-4',
      name: 'Batch Bukti Asal Bahan Valid (SAH)',
      dimension: 'Kepatuhan',
      unit: '%',
      baseline: 65,
      threshold70: 86,
      target100: 95,
      actual: validBatchPct,
      lowerIsBetter: false,
      note: `${validBatchCount}/${batches.length} SAH · ${partialBatchCount} Terverifikasi Bertahap`,
    },
    {
      id: 'MOV-5',
      name: 'Perajin Aktif Rutin (30 Hari Terakhir)',
      dimension: 'Adopsi',
      unit: '%',
      baseline: 30,
      threshold70: 69,
      target100: 85,
      actual: activeWorkshopPct,
      lowerIsBetter: false,
      note: `${workshops.filter((w) => Boolean(w.is_active_30d)).length} dari ${workshops.length} bengkel aktif`,
    },
    {
      id: 'MOV-6',
      name: 'Margin Bersih Perajin (Median Anonim)',
      dimension: 'Ekonomi',
      unit: '%',
      baseline: 12,
      threshold70: 16,
      target100: 18,
      actual: medianMarginPct,
      lowerIsBetter: false,
      note: `Agregat anonim dari ${marginRows.length} catatan margin bengkel`,
    },
  ];

  const passedThreshold = items.filter((m) =>
    m.lowerIsBetter ? m.actual > 0 && m.actual <= m.threshold70 : m.actual >= m.threshold70
  ).length;

  return { location: filterLoc, items, passed_threshold: passedThreshold, total_indicators: 6 };
}

// US-12: Live MOV 6-KPI Evaluation Endpoint
governanceRouter.get(
  '/mov',
  requireAuth,
  requireRole('ADMIN', 'DINAS', 'VERIFIER'),
  (req: AuthenticatedRequest, res: Response) => {
    const loc = typeof req.query.location === 'string' ? req.query.location : 'ALL';
    res.json({
      generated_at: new Date().toISOString(),
      ...computeMovSummary(loc),
    });
  }
);

// US-12: Audited Open-Standard JSON/CSV Export (excludes Tier-3 raw HPP rows)
governanceRouter.get(
  '/export',
  requireAuth,
  requireRole('ADMIN', 'DINAS', 'VERIFIER'),
  (req: AuthenticatedRequest, res: Response) => {
    const user = req.user!;
    const loc = typeof req.query.location === 'string' ? req.query.location : 'ALL';
    const format = String(req.query.format || 'json').toLowerCase();
    const mov = computeMovSummary(loc);
    const today = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const header =
        'Kode,Indikator,Dimensi,Baseline,Ambang_70pct,Target_100pct,Realisasi,Satuan,Catatan';
      const rows = mov.items.map(
        (m) =>
          `${m.id},"${m.name}","${m.dimension}",${m.baseline},${m.threshold70},${m.target100},${m.actual},"${m.unit.trim()}","${m.note}"`
      );
      const csv = [header, ...rows].join('\n');

      recordServerAudit({
        actor_id: user.id,
        actor_name: user.name,
        actor_role: user.role,
        action: 'EXPORT_MOV_DATA',
        target_entity: 'mov_dashboard',
        target_id: `MOV-CSV-${mov.location}`,
        summary: `Mengekspor ringkasan 6 indikator MOV format CSV (${mov.location}).`,
      });

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="KriyaEkspor_MOV_${mov.location}_${today}.csv"`
      );
      res.send(csv);
      return;
    }

    const workshops = sqlite.prepare('SELECT * FROM workshops').all();
    const orders = sqlite.prepare('SELECT * FROM orders').all();
    const material_batches = sqlite.prepare('SELECT * FROM material_batches').all();
    const qc_inspections = sqlite.prepare('SELECT * FROM qc_inspections').all();

    recordServerAudit({
      actor_id: user.id,
      actor_name: user.name,
      actor_role: user.role,
      action: 'EXPORT_MOV_DATA',
      target_entity: 'mov_dashboard',
      target_id: `MOV-JSON-${mov.location}`,
      summary: `Mengekspor paket data terbuka JSON (${mov.location}) tanpa data HPP privat.`,
    });

    res.json({
      schema_version: 'kriyaekspor-open-export-v1.0',
      exported_at: new Date().toISOString(),
      exported_by: { name: user.name, role: user.role },
      location_filter: mov.location,
      privacy_notice: 'TIER_3_PRIVATE_HPP_EXCLUDED',
      mov_summary: mov,
      workshops,
      orders,
      material_batches,
      qc_inspections,
    });
  }
);
