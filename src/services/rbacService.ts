import type {
  Design,
  DesignAccessGrant,
  UserAccount,
  UserRole,
  Workshop,
  WorkshopPrivateCost,
} from '../types';

export const ROLE_LABELS: Record<UserRole, string> = {
  PERAJIN: 'Perajin / Bengkel',
  DESAINER: 'Desainer',
  PEMASOK: 'Pemasok Bahan',
  EKSPORTIR: 'Eksportir / Pembeli',
  VERIFIER: 'Lembaga Verifikasi',
  DINAS: 'Dinas Perindustrian',
  ADMIN: 'Admin / Operator Koperasi',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  PERAJIN: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  DESAINER: 'bg-purple-100 text-purple-900 border-purple-300',
  PEMASOK: 'bg-amber-100 text-amber-900 border-amber-300',
  EKSPORTIR: 'bg-sky-100 text-sky-900 border-sky-300',
  VERIFIER: 'bg-teal-100 text-teal-900 border-teal-300',
  DINAS: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  ADMIN: 'bg-stone-200 text-stone-900 border-stone-400',
};

/**
 * TIER 3 DATA ISOLATION (Privasi HPP):
 * Hanya pemilik bengkel (PERAJIN dengan workshop_id yang sama) yang berhak melihat rincian HPP.
 * Eksportir, bengkel lain, desainer, pemasok, lembaga, maupun admin TIDAK boleh melihat rincian HPP bengkel.
 */
export function filterPrivateCostsForUser(
  user: UserAccount,
  allCosts: WorkshopPrivateCost[]
): WorkshopPrivateCost[] {
  if (user.role !== 'PERAJIN' || !user.workshop_id) {
    return [];
  }
  return allCosts.filter((c) => c.workshop_id === user.workshop_id);
}

export function canAccessPrivateHpp(user: UserAccount, workshopId?: string): boolean {
  if (user.role !== 'PERAJIN' || !user.workshop_id) return false;
  if (!workshopId) return true;
  return user.workshop_id === workshopId;
}

/**
 * TIER 2 IP DESIGN PROTECTION:
 * Berkas penuh hanya terbuka untuk:
 * 1) Desainer pemilik desain, ATAU
 * 2) Desain berstatus OPEN, ATAU
 * 3) Pengguna yang memiliki Access Grant berstatus APPROVED.
 */
export function canViewFullDesignBlueprint(
  user: UserAccount,
  design: Design,
  grants: DesignAccessGrant[]
): { allowed: boolean; reason: string; grant?: DesignAccessGrant } {
  if (design.access_level === 'OPEN') {
    return { allowed: true, reason: 'Katalog akses terbuka' };
  }
  if (user.role === 'DESAINER' && design.designer_id === user.id) {
    return { allowed: true, reason: 'Pemilik Hak Cipta Desain' };
  }
  const approvedGrant = grants.find(
    (g) => g.design_id === design.id && g.requester_id === user.id && g.status === 'APPROVED'
  );
  if (approvedGrant) {
    return {
      allowed: true,
      reason: `Izin disetujui (${approvedGrant.watermark_code})`,
      grant: approvedGrant,
    };
  }
  return {
    allowed: false,
    reason: 'Berkas penuh terkunci (Tier 2 IP). Ajukan izin akses kepada Desainer terlebih dahulu.',
  };
}

/**
 * OTORITAS EKSKLUSIF LEMBAGA VERIFIKASI (ADR-04):
 * Hanya peran VERIFIER yang berwenang menetapkan status SAH / REVISI / DITOLAK.
 */
export function canVerifyMaterialBatch(user: UserAccount): boolean {
  return user.role === 'VERIFIER';
}

export function canCreateMaterialBatch(user: UserAccount): boolean {
  return user.role === 'PEMASOK' || user.role === 'PERAJIN';
}

export function canSubmitQc(user: UserAccount): boolean {
  return user.role === 'PERAJIN' || user.role === 'ADMIN';
}

export function canEditWorkshop(user: UserAccount, workshop: Workshop): boolean {
  if (user.role === 'ADMIN') return true;
  return user.role === 'PERAJIN' && user.workshop_id === workshop.id;
}

export function canCreateOrder(user: UserAccount): boolean {
  return user.role === 'EKSPORTIR' || user.role === 'ADMIN';
}

export function canManageWorkAllocationAndConsolidation(user: UserAccount): boolean {
  return user.role === 'ADMIN';
}

export function canViewMovDashboard(user: UserAccount): boolean {
  return user.role === 'ADMIN' || user.role === 'DINAS' || user.role === 'VERIFIER';
}

export function canRequestDesignAccess(user: UserAccount): boolean {
  return user.role === 'PERAJIN' || user.role === 'EKSPORTIR';
}

export function isOfflineFieldRole(role: UserRole): boolean {
  return role === 'PERAJIN' || role === 'PEMASOK' || role === 'ADMIN';
}

export type MainTabId = 'home' | 'orders' | 'batches' | 'designs' | 'more';
export type MoreSubtabId = 'workshops' | 'margin' | 'mov' | 'sync' | 'audit';
export type OrderSubtabId = 'list' | 'qc' | 'allocations' | 'consolidation';
export type BatchSubtabId = 'list' | 'clinic';

export function getAllowedMainTabs(role: UserRole): MainTabId[] {
  switch (role) {
    case 'PERAJIN':
      return ['home', 'orders', 'batches', 'designs', 'more'];
    case 'DESAINER':
      return ['home', 'designs', 'more'];
    case 'PEMASOK':
      return ['home', 'batches', 'more'];
    case 'EKSPORTIR':
      return ['home', 'orders', 'batches', 'designs', 'more'];
    case 'VERIFIER':
      return ['home', 'batches', 'more'];
    case 'DINAS':
      return ['home', 'batches', 'more'];
    case 'ADMIN':
      return ['home', 'orders', 'batches', 'designs', 'more'];
  }
}

export function getAllowedMoreSubtabs(role: UserRole): MoreSubtabId[] {
  switch (role) {
    case 'PERAJIN':
      return ['margin', 'workshops', 'sync'];
    case 'DESAINER':
      return ['audit'];
    case 'PEMASOK':
      return ['sync'];
    case 'EKSPORTIR':
      return ['workshops'];
    case 'VERIFIER':
      return ['mov', 'audit'];
    case 'DINAS':
      return ['mov', 'workshops', 'audit'];
    case 'ADMIN':
      return ['mov', 'workshops', 'sync', 'audit'];
  }
}

export function getAllowedOrderSubtabs(role: UserRole): OrderSubtabId[] {
  switch (role) {
    case 'EKSPORTIR':
      return ['list'];
    case 'PERAJIN':
      return ['list', 'qc', 'allocations'];
    case 'ADMIN':
      return ['list', 'qc', 'allocations', 'consolidation'];
    default:
      return ['list'];
  }
}

export function getAllowedBatchSubtabs(role: UserRole): BatchSubtabId[] {
  switch (role) {
    case 'VERIFIER':
    case 'EKSPORTIR':
    case 'PERAJIN':
      return ['list'];
    case 'PEMASOK':
      return ['list', 'clinic'];
    case 'DINAS':
      return ['clinic', 'list'];
    case 'ADMIN':
      return ['list', 'clinic'];
    default:
      return ['list'];
  }
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}
