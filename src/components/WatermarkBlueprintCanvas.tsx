import React, { useEffect, useRef } from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import type { Design, UserAccount } from '../types';
import { recordAuditLog } from '../services/syncService';

interface Props {
  design: Design;
  user: UserAccount;
  watermarkCode: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const WatermarkBlueprintCanvas: React.FC<Props> = ({
  design,
  user,
  watermarkCode,
  onClose,
  onNotify,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timestamp = new Date().toLocaleString('id-ID', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 720;
    const h = 440;
    canvas.width = w;
    canvas.height = h;

    // Blueprint navy grid background
    ctx.fillStyle = '#0f2942';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(147, 197, 253, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Outer technical frame
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    // Header title block
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`BLUEPRINT TEKNIS — ${design.title.toUpperCase()}`, 32, 46);
    ctx.font = '12px monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText(
      `FILE: ${design.blueprint_specs.cad_filename} | DIMENSI: ${design.dimensions_public} | TOLERANSI: ±${design.blueprint_specs.tolerance_mm}mm`,
      32,
      68
    );

    // Schematic drawing according to design category
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.2;
    if (design.category === 'Kursi Jati') {
      // Side elevation of Scandinavian teak chair
      ctx.beginPath();
      ctx.moveTo(110, 340);
      ctx.lineTo(135, 130); // angled backrest
      ctx.lineTo(155, 130);
      ctx.lineTo(135, 340);
      ctx.moveTo(135, 245);
      ctx.lineTo(270, 245); // seat rail
      ctx.lineTo(282, 340); // front leg
      ctx.moveTo(260, 245);
      ctx.lineTo(268, 340);
      ctx.moveTo(148, 190);
      ctx.lineTo(265, 200); // armrest
      ctx.stroke();
      // Dimension callout
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(110, 125, 175, 220);
      ctx.fillStyle = '#fde68a';
      ctx.font = '11px monospace';
      ctx.fillText('R=420mm (Mortise-Tenon 14°)', 105, 365);
    } else if (design.category === 'Lampu Rotan') {
      // Spiral rattan pendant lamp
      ctx.beginPath();
      ctx.moveTo(195, 95);
      ctx.lineTo(195, 140);
      ctx.ellipse(195, 235, 80, 95, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(195, 235, 80 - Math.abs(i) * 14, 95, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#fde68a';
      ctx.font = '11px monospace';
      ctx.fillText('24 Rusuk Spiral • Jarak Bilah 11mm', 95, 360);
    } else {
      // Suar table / stool elevation
      ctx.strokeRect(85, 195, 230, 30);
      ctx.strokeRect(110, 225, 24, 110);
      ctx.strokeRect(266, 225, 24, 110);
      ctx.fillStyle = '#fde68a';
      ctx.font = '11px monospace';
      ctx.fillText('Slab Solid 60mm + Butterfly Key', 95, 360);
    }

    // Technical specification panel (right side)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(355, 95, 330, 275);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1;
    ctx.strokeRect(355, 95, 330, 275);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('SPESIFIKASI TERPROTEKSI (TIER 2 IP)', 370, 120);

    const specLines = [
      `Desainer  : ${design.designer_name}`,
      `Material  : ${design.blueprint_specs.wood_grade}`,
      `Kadar Air : Maks. ${design.blueprint_specs.moisture_max_pct}%`,
      `Sambungan : ${design.blueprint_specs.joinery_detail.slice(0, 34)}`,
      `            ${design.blueprint_specs.joinery_detail.slice(34, 68)}`,
      `Finishing : ${design.blueprint_specs.finish_coat.slice(0, 34)}`,
      `Toleransi : ±${design.blueprint_specs.tolerance_mm} mm`,
      `Catatan IP: ${design.blueprint_specs.secret_notes.slice(0, 34)}`,
      `            ${design.blueprint_specs.secret_notes.slice(34, 68)}`,
    ];

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    specLines.forEach((line, idx) => {
      ctx.fillText(line, 370, 148 + idx * 22);
    });

    // DYNAMIC DIAGONAL WATERMARK (Anti-Piracy Defense)
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 7);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.23)';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    const wmText = `KRIYAEKSPOR IP • ${user.name.toUpperCase()} (${user.role}) • ${watermarkCode} • ${timestamp}`;
    for (let y = -260; y <= 260; y += 78) {
      ctx.fillText(wmText, 0, y);
    }
    ctx.restore();

    // Footer legal notice
    ctx.fillStyle = '#fcd34d';
    ctx.font = '11px monospace';
    ctx.fillText(
      `WATERMARK AKTIF: ${user.name} | KODE IZIN: ${watermarkCode} | WAKTU: ${timestamp} | TERCATAT DI AUDIT LOG`,
      28,
      h - 28
    );
  }, [design, user, watermarkCode, timestamp]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `WATERMARKED_${design.blueprint_specs.cad_filename.replace('.pdf', '.png')}`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    await recordAuditLog({
      user,
      action: 'DOWNLOAD_WATERMARK',
      target_entity: 'designs',
      target_id: design.id,
      summary: `Mengunduh blueprint ber-watermark (${watermarkCode}) untuk ${design.title}.`,
    });
    onNotify('Blueprint ber-watermark diunduh & dicatat ke Audit Log.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-3 backdrop-blur-xs">
      <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-emerald-950 px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-semibold">Pratinjau Blueprint Terproteksi (Dynamic Watermark)</h3>
              <p className="text-xs text-emerald-200">
                Kode Izin: {watermarkCode} • Akses dicatat permanen di Audit Log
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-emerald-200 hover:bg-emerald-900 hover:text-white"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4">
          <div className="overflow-hidden rounded-xl border border-stone-200 bg-slate-900">
            <canvas ref={canvasRef} className="h-auto w-full block" />
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-stone-600">
              Setiap tampilan & unduhan menyematkan identitas <strong>{user.name}</strong> ({user.role}) untuk mencegah penyalinan ilegal (ADR-02).
            </p>
            <button
              onClick={handleDownload}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-900"
            >
              <Download className="h-4 w-4" />
              Unduh PNG Ber-Watermark
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
