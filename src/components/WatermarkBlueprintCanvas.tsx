import React, { useEffect, useRef, useState } from 'react';
import { Download, ExternalLink, ShieldCheck, X } from 'lucide-react';
import type { Design, UserAccount } from '../types';
import {
  fetchAuthorizedBlueprintBlob,
  logDesignBlueprintAccess,
} from '../services/designService';
import { recordAuditLog } from '../services/syncService';

interface Props {
  design: Design;
  user: UserAccount;
  watermarkCode: string;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

function drawDiagonalWatermark(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  user: UserAccount,
  watermarkCode: string,
  timestamp: string
) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 7);
  ctx.fillStyle = 'rgba(255, 91, 70, 0.28)';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  const wmText = `KRIYAEKSPOR • ${user.name.toUpperCase()} (${user.role}) • ${watermarkCode} • ${timestamp}`;
  for (let y = -h; y <= h; y += 84) {
    ctx.fillText(wmText, 0, y);
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(26, 26, 26, 0.92)';
  ctx.fillRect(0, h - 34, w, 34);
  ctx.fillStyle = '#ff5b46';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    `WATERMARK: ${user.name} (${user.role}) | KODE IZIN: ${watermarkCode} | ${timestamp}`,
    16,
    h - 13
  );
}

export const WatermarkBlueprintCanvas: React.FC<Props> = ({
  design,
  user,
  watermarkCode,
  onClose,
  onNotify,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [hasRealImage, setHasRealImage] = useState(false);

  const [timestamp] = useState(() =>
    new Date().toLocaleString('id-ID', {
      dateStyle: 'short',
      timeStyle: 'medium',
    })
  );

  useEffect(() => {
    let revokedUrl: string | null = null;
    let cancelled = false;

    const renderFallbackSchematic = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
      ctx.fillStyle = '#141414';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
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

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 16, w - 32, h - 56);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px monospace';
      ctx.fillText(`BLUEPRINT TEKNIS — ${design.title.toUpperCase()}`, 32, 46);
      ctx.font = '12px monospace';
      ctx.fillStyle = '#ff5b46';
      ctx.fillText(
        `FILE: ${design.blueprint_specs.cad_filename} | DIMENSI: ${design.dimensions_public} | TOLERANSI: ±${design.blueprint_specs.tolerance_mm}mm`,
        32,
        68
      );

      // Left technical diagram
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      if (design.category === 'Kursi Jati') {
        ctx.beginPath();
        ctx.moveTo(110, 330);
        ctx.lineTo(135, 130);
        ctx.lineTo(155, 130);
        ctx.lineTo(135, 330);
        ctx.moveTo(135, 240);
        ctx.lineTo(270, 240);
        ctx.lineTo(282, 330);
        ctx.moveTo(260, 240);
        ctx.lineTo(268, 330);
        ctx.moveTo(148, 188);
        ctx.lineTo(265, 198);
        ctx.stroke();
      } else if (design.category === 'Lampu Rotan') {
        ctx.beginPath();
        ctx.moveTo(195, 100);
        ctx.lineTo(195, 140);
        ctx.ellipse(195, 232, 76, 92, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeRect(85, 190, 230, 30);
        ctx.strokeRect(110, 220, 24, 105);
        ctx.strokeRect(266, 220, 24, 105);
      }

      // Right specifications box
      ctx.fillStyle = 'rgba(26, 26, 26, 0.85)';
      ctx.fillRect(355, 95, 330, 275);
      ctx.strokeStyle = '#ff5b46';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(355, 95, 330, 275);

      ctx.fillStyle = '#ff5b46';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('SPESIFIKASI TEKNIS PENUH', 370, 120);

      const specLines = [
        `Desainer  : ${design.designer_name}`,
        `Material  : ${design.blueprint_specs.wood_grade}`,
        `Kadar Air : Maks. ${design.blueprint_specs.moisture_max_pct}%`,
        `Sambungan : ${design.blueprint_specs.joinery_detail.slice(0, 34)}`,
        `            ${design.blueprint_specs.joinery_detail.slice(34, 68)}`,
        `Finishing : ${design.blueprint_specs.finish_coat.slice(0, 34)}`,
        `Toleransi : ±${design.blueprint_specs.tolerance_mm} mm`,
        `Catatan   : ${design.blueprint_specs.secret_notes.slice(0, 34)}`,
        `            ${design.blueprint_specs.secret_notes.slice(34, 68)}`,
      ];

      ctx.fillStyle = '#f5f5f5';
      ctx.font = '11px monospace';
      specLines.forEach((line, idx) => {
        ctx.fillText(line, 370, 148 + idx * 22);
      });
    };

    const draw = async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = 760;
      const h = 460;
      canvas.width = w;
      canvas.height = h;

      if (design.blueprint_url) {
        const fetched = await fetchAuthorizedBlueprintBlob(design.id);
        if (cancelled) return;
        if (fetched) {
          const objUrl = URL.createObjectURL(fetched.blob);
          revokedUrl = objUrl;
          if (fetched.contentType.startsWith('image/')) {
            const img = new Image();
            img.onload = () => {
              if (cancelled) return;
              ctx.fillStyle = '#141414';
              ctx.fillRect(0, 0, w, h);
              const scale = Math.min(w / img.width, (h - 34) / img.height);
              const drawW = img.width * scale;
              const drawH = img.height * scale;
              ctx.drawImage(img, (w - drawW) / 2, (h - 34 - drawH) / 2, drawW, drawH);
              drawDiagonalWatermark(ctx, w, h, user, watermarkCode, timestamp);
              setHasRealImage(true);
            };
            img.src = objUrl;
            return;
          } else if (fetched.contentType === 'application/pdf') {
            setPdfUrl(objUrl);
          }
        }
      }

      renderFallbackSchematic(ctx, w, h);
      drawDiagonalWatermark(ctx, w, h, user, watermarkCode, timestamp);
    };

    draw();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [design, user, watermarkCode, timestamp]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const baseName = design.blueprint_specs.cad_filename.replace(/\.[^.]+$/, '');
    const link = document.createElement('a');
    link.download = `WATERMARKED_${baseName || design.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();

    await logDesignBlueprintAccess(design.id, 'DOWNLOAD', watermarkCode);
    await recordAuditLog({
      user,
      action: 'DOWNLOAD_WATERMARK',
      target_entity: 'designs',
      target_id: design.id,
      summary: `Mengunduh blueprint ber-watermark (${watermarkCode}) untuk ${design.title}.`,
    });
    onNotify('Blueprint ber-watermark berhasil diunduh dan tercatat di Audit Log.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-xs">
      <div className="sketch-card flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b-[1.5px] border-[#1a1a1a] bg-[#1a1a1a] px-4 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-[#ff5b46]" />
            <div>
              <h3 className="font-display text-sm font-bold">
                {design.title} {hasRealImage ? '· Berkas Blueprint Asli' : '· Lembar Teknis'}
              </h3>
              <p className="font-mono text-[11px] text-white/70">
                Kode Izin: <span className="text-[#ff5b46]">{watermarkCode}</span> · Watermark:{' '}
                {user.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-white/25 p-1.5 text-white transition hover:border-[#ff5b46] hover:bg-[#ff5b46]"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-white p-4">
          <div className="overflow-hidden rounded-xl border-[1.5px] border-[#1a1a1a] bg-[#141414]">
            <canvas ref={canvasRef} className="block h-auto w-full" />
          </div>

          <div className="sketch-card-paper grid gap-2 p-3.5 text-xs sm:grid-cols-2">
            <div>
              <span className="text-[#6b6b6b]">Mutu Bahan:</span>{' '}
              <strong className="text-[#1a1a1a]">{design.blueprint_specs.wood_grade}</strong>
            </div>
            <div>
              <span className="text-[#6b6b6b]">Batas Kadar Air:</span>{' '}
              <strong className="text-[#1a1a1a]">
                Maks. {design.blueprint_specs.moisture_max_pct}%
              </strong>
            </div>
            <div>
              <span className="text-[#6b6b6b]">Sambungan:</span>{' '}
              <strong className="text-[#1a1a1a]">{design.blueprint_specs.joinery_detail}</strong>
            </div>
            <div>
              <span className="text-[#6b6b6b]">Finishing:</span>{' '}
              <strong className="text-[#1a1a1a]">{design.blueprint_specs.finish_coat}</strong>
            </div>
            {design.blueprint_specs.secret_notes && (
              <div className="sm:col-span-2">
                <span className="text-[#6b6b6b]">Catatan Produksi:</span>{' '}
                <strong className="text-[#1a1a1a]">{design.blueprint_specs.secret_notes}</strong>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="text-xs text-[#5a5a5a]">
              Identitas <strong className="text-[#1a1a1a]">{user.name}</strong> ({user.role})
              disematkan pada pratinjau &amp; unduhan ini.
            </p>
            <div className="flex flex-wrap gap-2">
              {pdfUrl && (
                <a
                  href={pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline px-4 py-2 text-xs"
                >
                  <ExternalLink className="h-4 w-4" />
                  Buka PDF Asli
                </a>
              )}
              <button onClick={handleDownload} className="btn-coral px-4 py-2 text-xs">
                <Download className="h-4 w-4" />
                Unduh PNG Ber-Watermark
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
