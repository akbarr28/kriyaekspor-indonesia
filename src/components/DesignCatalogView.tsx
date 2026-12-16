import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Check,
  Eye,
  KeyRound,
  Lock,
  Palette,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { generateUuid } from '../services/cryptoService';
import { canViewFullDesignBlueprint } from '../services/rbacService';
import { recordAuditLog } from '../services/syncService';
import type { Design, DesignAccessGrant, UserAccount } from '../types';
import { WatermarkBlueprintCanvas } from './WatermarkBlueprintCanvas';

interface Props {
  user: UserAccount;
  onNotify: (msg: string) => void;
}

export const DesignCatalogView: React.FC<Props> = ({ user, onNotify }) => {
  const designs = useLiveQuery(() => db.designs.toArray(), []) ?? [];
  const grants =
    useLiveQuery(() => db.design_access_grants.orderBy('created_at').reverse().toArray(), []) ?? [];

  const [requestingDesignId, setRequestingDesignId] = useState<string | null>(null);
  const [purposeInput, setPurposeInput] = useState('Evaluasi produksi untuk pesanan ekspor Eropa Q1');
  const [activeBlueprint, setActiveBlueprint] = useState<{
    design: Design;
    watermarkCode: string;
  } | null>(null);

  const pendingForDesigner = grants.filter((g) => g.status === 'REQUESTED');

  const handleRequestAccess = async (design: Design) => {
    const id = generateUuid();
    const now = new Date().toISOString();
    const wmCode = `WM-${design.location_origin.slice(0, 3).toUpperCase()}-${Math.floor(
      100 + Math.random() * 899
    )}`;

    await db.design_access_grants.add({
      id,
      design_id: design.id,
      requester_id: user.id,
      requester_name: `${user.name} (${user.organization})`,
      requester_role: user.role,
      purpose: purposeInput.trim() || 'Kebutuhan kolaborasi produksi ekspor',
      status: 'REQUESTED',
      watermark_code: wmCode,
      created_at: now,
      updated_at: now,
    });

    await recordAuditLog({
      user,
      action: 'REQUEST_DESIGN_ACCESS',
      target_entity: 'designs',
      target_id: design.id,
      summary: `Mengajukan izin akses berkas penuh untuk ${design.title}.`,
    });

    setRequestingDesignId(null);
    onNotify(`Permintaan akses dikirim ke Desainer (${design.designer_name}).`);
  };

  const handleDecideGrant = async (grant: DesignAccessGrant, decision: 'APPROVED' | 'REJECTED') => {
    const now = new Date().toISOString();
    await db.design_access_grants.update(grant.id, {
      status: decision,
      approved_by: user.name,
      expires_at: decision === 'APPROVED' ? '2027-06-30' : undefined,
      updated_at: now,
    });

    await recordAuditLog({
      user,
      action: decision === 'APPROVED' ? 'APPROVE_DESIGN_GRANT' : 'REJECT_DESIGN_GRANT',
      target_entity: 'designs',
      target_id: grant.design_id,
      summary: `${
        decision === 'APPROVED' ? 'Menyetujui' : 'Menolak'
      } akses berkas penuh untuk ${grant.requester_name} (${grant.watermark_code}).`,
    });

    onNotify(
      decision === 'APPROVED'
        ? `Izin akses disetujui (${grant.watermark_code}). Pengunduh kini dapat membuka blueprint ber-watermark.`
        : `Permintaan akses dari ${grant.requester_name} ditolak.`
    );
  };

  const handleOpenBlueprint = async (design: Design, wmCode: string) => {
    await recordAuditLog({
      user,
      action: 'VIEW_DESIGN_FULL',
      target_entity: 'designs',
      target_id: design.id,
      summary: `Membuka blueprint penuh ${design.title} dengan Dynamic Watermark (${wmCode}).`,
    });
    setActiveBlueprint({ design, watermarkCode: wmCode });
  };

  return (
    <div className="space-y-4">
      {/* IP Defense Header */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-purple-200 bg-purple-50 p-3.5 text-xs text-purple-950">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-purple-700" />
        <div>
          <strong>Proteksi Hak Kekayaan Intelektual Desain (Tier 2 — ADR-02):</strong> Metadata katalog terbuka untuk pemasaran, namun <strong>berkas blueprint penuh terkunci</strong>. Akses hanya diberikan atas persetujuan Desainer, disertai <strong>Dynamic Watermark</strong> identitas pemohon dan tercatat permanen di <strong>Audit Log</strong>.
        </div>
      </div>

      {/* Designer Approval Queue */}
      {user.role === 'DESAINER' && (
        <div className="rounded-2xl border border-purple-300 bg-white p-4 shadow-sm">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-purple-950">
            <KeyRound className="h-4 w-4 text-purple-700" />
            Antrean Persetujuan Akses Berkas Penuh ({pendingForDesigner.length})
          </h3>
          {pendingForDesigner.length === 0 ? (
            <p className="mt-1.5 text-xs text-stone-500">
              Tidak ada permintaan akses baru. (Tip Demo: Login sebagai Eksportir dan klik "Ajukan Akses" pada desain terkunci, lalu kembali ke akun Desainer ini).
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {pendingForDesigner.map((g) => {
                const d = designs.find((x) => x.id === g.design_id);
                return (
                  <div
                    key={g.id}
                    className="flex flex-col gap-2 rounded-xl border border-purple-100 bg-purple-50/60 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="text-xs">
                      <p className="font-bold text-stone-900">
                        {g.requester_name}{' '}
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-purple-800">
                          {g.requester_role}
                        </span>
                      </p>
                      <p className="mt-0.5 text-stone-700">
                        Desain: <strong>{d?.title}</strong> • Kode Watermark: <code>{g.watermark_code}</code>
                      </p>
                      <p className="text-stone-500">Tujuan: {g.purpose}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        onClick={() => handleDecideGrant(g, 'APPROVED')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                      >
                        <Check className="h-3.5 w-3.5" /> Setujui
                      </button>
                      <button
                        onClick={() => handleDecideGrant(g, 'REJECTED')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <X className="h-3.5 w-3.5" /> Tolak
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Design Catalog Cards */}
      <div className="grid gap-3 sm:grid-cols-2">
        {designs.map((design) => {
          const access = canViewFullDesignBlueprint(user, design, grants);
          const myPending = grants.find(
            (g) => g.design_id === design.id && g.requester_id === user.id && g.status === 'REQUESTED'
          );
          const myRejected = grants.find(
            (g) => g.design_id === design.id && g.requester_id === user.id && g.status === 'REJECTED'
          );

          return (
            <div
              key={design.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs"
            >
              <div>
                {/* Stylized visual thumbnail preview */}
                <div className="relative mb-3 flex h-32 flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-stone-800 via-stone-700 to-emerald-950 p-3 text-center text-white">
                  <Palette className="h-8 w-8 text-amber-300 opacity-90" />
                  <p className="mt-1.5 text-xs font-bold">{design.category}</p>
                  <p className="text-[11px] text-stone-300">Dimensi: {design.dimensions_public}</p>
                  <span
                    className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      design.access_level === 'RESTRICTED'
                        ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                        : 'bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40'
                    }`}
                  >
                    {design.access_level === 'RESTRICTED' ? (
                      <>
                        <Lock className="h-3 w-3" /> Tier 2 Restricted
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3 w-3" /> Open Catalog
                      </>
                    )}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-stone-900">{design.title}</h3>
                <p className="text-[11px] text-stone-500">
                  Desainer: <strong>{design.designer_name}</strong> • Sentra {design.location_origin}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-stone-600">{design.public_summary}</p>
              </div>

              {/* Access status & action */}
              <div className="mt-3.5 border-t border-stone-100 pt-3">
                {access.allowed ? (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium text-emerald-700">✓ {access.reason}</p>
                    <button
                      onClick={() =>
                        handleOpenBlueprint(
                          design,
                          access.grant?.watermark_code ?? `WM-OWNER-${design.id.toUpperCase()}`
                        )
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-900"
                    >
                      <Eye className="h-4 w-4" />
                      Buka Blueprint Ber-Watermark
                    </button>
                  </div>
                ) : myPending ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    ⏳ Menunggu persetujuan Desainer ({design.designer_name}) • Kode:{' '}
                    <code>{myPending.watermark_code}</code>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-stone-500">
                      <Lock className="mr-1 inline h-3 w-3 text-amber-700" />
                      Berkas CAD & detail sambungan terkunci.
                      {myRejected && ' (Permintaan sebelumnya ditolak)'}
                    </p>
                    {requestingDesignId === design.id ? (
                      <div className="space-y-2">
                        <input
                          value={purposeInput}
                          onChange={(e) => setPurposeInput(e.target.value)}
                          placeholder="Tujuan penggunaan desain..."
                          className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleRequestAccess(design)}
                            className="flex-1 rounded-xl bg-purple-800 px-3 py-2 text-xs font-bold text-white hover:bg-purple-900"
                          >
                            Kirim Permintaan Izin
                          </button>
                          <button
                            onClick={() => setRequestingDesignId(null)}
                            className="rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-600"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setRequestingDesignId(design.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-purple-300 bg-purple-50 px-3 py-2.5 text-xs font-bold text-purple-900 hover:bg-purple-100"
                      >
                        <KeyRound className="h-4 w-4" />
                        Ajukan Izin Akses Berkas Penuh
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dynamic Watermark Blueprint Modal */}
      {activeBlueprint && (
        <WatermarkBlueprintCanvas
          design={activeBlueprint.design}
          user={user}
          watermarkCode={activeBlueprint.watermarkCode}
          onClose={() => setActiveBlueprint(null)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
