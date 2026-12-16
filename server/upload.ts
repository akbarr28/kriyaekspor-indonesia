import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';

export const UPLOADS_ROOT = process.env.KRIYA_DATA_DIR
  ? path.resolve(process.env.KRIYA_DATA_DIR, 'uploads')
  : path.resolve(process.cwd(), 'server', 'uploads');
fs.mkdirSync(UPLOADS_ROOT, { recursive: true });

const ALLOWED_CATEGORIES = new Set(['docs', 'qc', 'thumbnails', 'blueprints']);

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const rawCat = String(req.query.category || req.body?.category || 'docs').toLowerCase();
    const category = ALLOWED_CATEGORIES.has(rawCat) ? rawCat : 'docs';
    const dest = path.join(UPLOADS_ROOT, category);
    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.bin';
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${base}${ext}`;
    cb(null, unique);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB max
  },
});

export function computeFileSha256(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex');
}
