import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'agro4life.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar_url TEXT NOT NULL DEFAULT '',
    municipality TEXT NOT NULL DEFAULT 'Montero',
    activity TEXT NOT NULL DEFAULT 'fam_grains',
    crops_text TEXT NOT NULL DEFAULT 'Soya',
    area_ha TEXT NOT NULL DEFAULT '',
    zone TEXT NOT NULL DEFAULT '',
    irrigation_system TEXT NOT NULL DEFAULT 'no_till',
    is_expert INTEGER NOT NULL DEFAULT 0,
    notif_regional_alerts INTEGER NOT NULL DEFAULT 1,
    notif_community_replies INTEGER NOT NULL DEFAULT 1,
    notif_technical_guides INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS forum_posts (
    id TEXT PRIMARY KEY,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_avatar_url TEXT NOT NULL DEFAULT '',
    author_initials TEXT NOT NULL,
    author_municipality TEXT NOT NULL,
    category TEXT NOT NULL,
    title_es TEXT NOT NULL,
    title_en TEXT NOT NULL,
    body_es TEXT NOT NULL,
    body_en TEXT NOT NULL,
    image_url TEXT,
    image_alt_es TEXT,
    image_alt_en TEXT,
    attached_analysis_id TEXT,
    attached_analysis_title TEXT,
    seed_likes_count INTEGER NOT NULL DEFAULT 0,
    shares_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS post_likes (
    post_id TEXT NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (post_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS forum_comments (
    id TEXT PRIMARY KEY,
    post_id TEXT NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
    parent_comment_id TEXT,
    author_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    author_avatar_url TEXT NOT NULL DEFAULT '',
    author_initials TEXT NOT NULL,
    is_expert INTEGER NOT NULL DEFAULT 0,
    text_es TEXT NOT NULL,
    text_en TEXT NOT NULL,
    seed_likes_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS comment_likes (
    comment_id TEXT NOT NULL REFERENCES forum_comments(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL,
    PRIMARY KEY (comment_id, user_id)
  );
`);

export interface DbUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  avatar_url: string;
  municipality: string;
  activity: string;
  crops_text: string;
  area_ha: string;
  zone: string;
  irrigation_system: string;
  is_expert: number;
  notif_regional_alerts: number;
  notif_community_replies: number;
  notif_technical_guides: number;
  created_at: string;
}

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'AG';
  return parts
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expectedBuf = Buffer.from(keyHex, 'hex');
  const actualBuf = crypto.scryptSync(password, salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function createSession(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, now.toISOString(), expires.toISOString());
  return rawToken;
}

export function getUserBySessionToken(rawToken: string | undefined | null): DbUserRow | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const row = db
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    )
    .get(tokenHash, new Date().toISOString()) as DbUserRow | undefined;
  return row ?? null;
}

export function deleteSessionByToken(rawToken: string): void {
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function sanitizeUserProfile(row: DbUserRow) {
  const cropsList = row.crops_text
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    municipality: row.municipality,
    activity: row.activity,
    cropsText: row.crops_text,
    cropsList,
    areaHa: row.area_ha,
    zone: row.zone,
    irrigationSystem: row.irrigation_system,
    avatarUrl: row.avatar_url,
    notifications: {
      regionalAlerts: Boolean(row.notif_regional_alerts),
      communityReplies: Boolean(row.notif_community_replies),
      technicalGuides: Boolean(row.notif_technical_guides),
    },
  };
}

export function isValidSavedImageRef(url: string | undefined | null): boolean {
  if (!url) return true;
  if (/^\/api\/uploads\/[a-f0-9-]+\.(jpg|png|webp|gif)$/i.test(url)) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'lh3.googleusercontent.com';
  } catch {
    return false;
  }
}

export function detectRasterImageType(
  buffer: Buffer
): { ext: 'jpg' | 'png' | 'webp' | 'gif'; mime: string } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }

  // GIF87a or GIF89a
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return { ext: 'gif', mime: 'image/gif' };
  }

  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { ext: 'webp', mime: 'image/webp' };
  }

  return null;
}

export function saveValidatedImageFile(tempFilePath: string): string {
  const buffer = fs.readFileSync(tempFilePath);
  const detected = detectRasterImageType(buffer);
  if (!detected) {
    throw new Error('INVALID_IMAGE_TYPE');
  }
  const filename = `${crypto.randomUUID()}.${detected.ext}`;
  const destPath = path.resolve(UPLOADS_DIR, filename);
  if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('INVALID_UPLOAD_PATH');
  }
  fs.writeFileSync(destPath, buffer);
  return `/api/uploads/${filename}`;
}

function formatRelativeDate(isoDate: string, lang: 'es' | 'en'): string {
  const created = new Date(isoDate);
  if (Number.isNaN(created.getTime())) return isoDate;
  const diffMs = Date.now() - created.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return lang === 'en' ? 'Just now' : 'Ahora mismo';
  if (diffMin < 60) return lang === 'en' ? `${diffMin}m ago` : `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return lang === 'en' ? `${diffHours}h ago` : `Hace ${diffHours} h`;
  return created.toLocaleDateString(lang === 'en' ? 'en-US' : 'es-BO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function seedForumIfEmpty() {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM forum_posts').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const avatarCarlos =
    'https://lh3.googleusercontent.com/aida/ALJJyrDm25O_cgkpGyVgHO_QjnO1Yhq4rLmzYqTWW8Z9BtzwKOcw56R3mFHA21IZnTqr13w-w66qJAbZ6zq9-xnHlGzwETOh4ipImdl3xaSfqVyw87NIeRWwf8gxF_36ECnXyb6JuYjSGlEaLSZ2aL2LEL-X5m0z4hd5NaYPhp0WjmkbAlEmO4fMj3VKQXkIMSWola0kgc29dv0ZJUpLODNLqtcpvlhCx4fTQvYVGzIhL0TRWeSWG7giyeEb';
  const soyImg =
    'https://lh3.googleusercontent.com/aida/ALJJyrCdK_JPEzElCHO-AwZKV1-mZZyHLpNRFOZTbpKoPELwOh3jKOG0wyMoRrqsqq3KPani9msYwGRA_-kxKeEuJY0iZj8BEKtl_4U9AsN7M5_vsaiZX5sctlbpDmMhL_GTMSAdFLF8hgDBw8M3HUQm0h8Bb8jovJZAlqhYqE4JmLyK_vGOjQNVu0SOQteuBs9G17xQjZZDXXUV-iXlYRows1gJIJ60EILdRpgluSZvfE5OwUMdTK1sUsw1mnSUYdfG';
  const avatarElena =
    'https://lh3.googleusercontent.com/aida/ALJJyrCH5PknwV9KeDZKiv97WefGFfRPnCSo-4QTDK8jUPc3LVowTn36FwZQFJFwXbujBNFiDFKN8HPtNFsKpn_2vvXiEUEkyNnKEL3Z1t6_tZQ4l5vJ1Az7ikaZ5qBXvputRNU97ddwBt19rLbSsiGFHAgh--jrmYyPpAsi3u2H6wachXZ6Tfp0p5_sFTDGHvRT-HIjiJHLogbRmmhtSz052-PJmx6tuVlqHs4WIt8avArKTW0bDtN-fQ';

  const insertPost = db.prepare(`
    INSERT INTO forum_posts (
      id, author_id, author_name, author_avatar_url, author_initials, author_municipality,
      category, title_es, title_en, body_es, body_en, image_url, image_alt_es, image_alt_en,
      attached_analysis_id, attached_analysis_title, seed_likes_count, shares_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertComment = db.prepare(`
    INSERT INTO forum_comments (
      id, post_id, parent_comment_id, author_id, author_name, author_avatar_url, author_initials,
      is_expert, text_es, text_en, seed_likes_count, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPost.run(
    'post-1',
    'seed-carlos',
    'Carlos Mendoza',
    avatarCarlos,
    'CM',
    'Montero',
    'soya',
    'Resultados de cobertura con brachiaria antes de siembra de soya',
    'Brachiaria cover crop results before soybean planting',
    'Compartimos fotos de nuestra parcela en Montero tras 45 días de desecación. Mejoró notablemente la retención de humedad durante el veranillo.',
    'Sharing photos from our Montero plot 45 days after desiccation. Moisture retention improved noticeably during the dry spell.',
    soyImg,
    'Parcela de soya en Montero',
    'Soybean plot in Montero',
    null,
    null,
    18,
    4,
    '2026-11-29T07:40:00.000Z'
  );

  insertComment.run(
    'rep-1',
    'post-1',
    null,
    'seed-elena',
    'Ing. Elena Rojas',
    avatarElena,
    'ER',
    1,
    'Excelente manejo de rastrojo. En suelos franco-arenosos de Montero, mantener >4 t/ha de materia seca reduce la temperatura superficial del suelo hasta en 4 °C.',
    'Great residue management. In sandy-loam soils around Montero, keeping >4 t/ha of dry matter lowers surface soil temperature by up to 4 °C.',
    5,
    '2026-11-29T08:05:00.000Z'
  );

  insertPost.run(
    'post-2',
    'seed-mateo',
    'Mateo Ribera',
    '',
    'MR',
    'Warnes',
    'maiz',
    'Control biológico de gusano cogollero con Bacillus thuringiensis',
    'Biological control of fall armyworm with Bacillus thuringiensis',
    '¿Alguien aplicó Bt en horario nocturno en lotes de maíz híbrido? Busco referencias de eficacia en estadíos L1-L2.',
    'Has anyone applied Bt at night on hybrid corn plots? Looking for efficacy notes on L1-L2 instars.',
    null,
    null,
    null,
    null,
    null,
    12,
    2,
    '2026-11-28T18:00:00.000Z'
  );

  insertComment.run(
    'rep-2',
    'post-2',
    null,
    'seed-rosa',
    'Rosa Justiniano',
    '',
    'RJ',
    0,
    'En San Julián aplicamos entre las 19:00 y 22:00 con 200 L/ha de agua regulada a pH 6.0; logramos muy buen control en L1.',
    'In San Julián we sprayed between 7:00 PM and 10:00 PM with 200 L/ha water buffered to pH 6.0; very solid control on L1.',
    3,
    '2026-11-28T19:30:00.000Z'
  );

  insertPost.run(
    'post-3',
    'seed-kenji',
    'Kenji Takahashi',
    '',
    'KT',
    'Okinawa Uno',
    'arroz',
    'Experiencia con nivelación láser en parcelas de arroz bajo riego',
    'Experience with laser leveling in irrigated rice plots',
    'Redujimos el consumo de agua en un 22% y logramos una germinación uniforme en melgas de 4 hectáreas tras nivelación láser.',
    'We reduced water usage by 22% and achieved uniform emergence across 4-hectare basins after laser leveling.',
    null,
    null,
    null,
    null,
    null,
    24,
    7,
    '2026-11-27T15:10:00.000Z'
  );

  insertPost.run(
    'post-4',
    'seed-lucia',
    'Lucía Vaca Díez',
    '',
    'LV',
    'Yapacaní',
    'ganaderia',
    'Suplementación mineral en época de lluvias para ganado bovino',
    'Mineral supplementation during rainy season for cattle',
    'Compartimos nuestra mezcla de fósforo y sal mineral protegida en saleros techados para evitar pérdidas por lluvia en potreros bajos.',
    'Sharing our phosphorus and mineral salt mix protected in roofed troughs to prevent rain losses in low paddocks.',
    null,
    null,
    null,
    null,
    null,
    16,
    3,
    '2026-11-26T11:20:00.000Z'
  );
}

seedForumIfEmpty();

export function listForumPosts(currentUserId: string | null) {
  const postRows = db
    .prepare(
      `SELECT
        p.*,
        COALESCE(u.name, p.author_name) AS live_author_name,
        COALESCE(u.avatar_url, p.author_avatar_url) AS live_author_avatar_url,
        COALESCE(u.municipality, p.author_municipality) AS live_author_municipality,
        (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS user_likes_count,
        CASE WHEN ? IS NOT NULL AND EXISTS (
          SELECT 1 FROM post_likes pl2 WHERE pl2.post_id = p.id AND pl2.user_id = ?
        ) THEN 1 ELSE 0 END AS upvoted_by_me
      FROM forum_posts p
      LEFT JOIN users u ON u.id = p.author_id
      ORDER BY p.created_at DESC`
    )
    .all(currentUserId, currentUserId) as Array<
    Record<string, unknown> & {
      id: string;
      author_id: string;
      live_author_name: string;
      live_author_avatar_url: string;
      author_initials: string;
      live_author_municipality: string;
      category: string;
      title_es: string;
      title_en: string;
      body_es: string;
      body_en: string;
      image_url: string | null;
      image_alt_es: string | null;
      image_alt_en: string | null;
      attached_analysis_id: string | null;
      attached_analysis_title: string | null;
      seed_likes_count: number;
      user_likes_count: number;
      upvoted_by_me: number;
      shares_count: number;
      created_at: string;
    }
  >;

  const commentRows = db
    .prepare(
      `SELECT
        c.*,
        COALESCE(u.name, c.author_name) AS live_author_name,
        COALESCE(u.avatar_url, c.author_avatar_url) AS live_author_avatar_url,
        (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) AS user_likes_count,
        CASE WHEN ? IS NOT NULL AND EXISTS (
          SELECT 1 FROM comment_likes cl2 WHERE cl2.comment_id = c.id AND cl2.user_id = ?
        ) THEN 1 ELSE 0 END AS upvoted_by_me
      FROM forum_comments c
      LEFT JOIN users u ON u.id = c.author_id
      ORDER BY c.created_at ASC`
    )
    .all(currentUserId, currentUserId) as Array<{
    id: string;
    post_id: string;
    parent_comment_id: string | null;
    author_id: string;
    live_author_name: string;
    live_author_avatar_url: string;
    author_initials: string;
    is_expert: number;
    text_es: string;
    text_en: string;
    seed_likes_count: number;
    user_likes_count: number;
    upvoted_by_me: number;
    created_at: string;
  }>;

  const commentsByPost = new Map<string, Array<Record<string, unknown>>>();
  for (const c of commentRows) {
    const list = commentsByPost.get(c.post_id) ?? [];
    list.push({
      id: c.id,
      parentId: c.parent_comment_id ?? null,
      authorId: c.author_id,
      author: c.live_author_name,
      avatarUrl: c.live_author_avatar_url || undefined,
      initials: computeInitials(c.live_author_name) || c.author_initials,
      isExpert: Boolean(c.is_expert),
      text_es: c.text_es,
      text_en: c.text_en,
      date_es: formatRelativeDate(c.created_at, 'es'),
      date_en: formatRelativeDate(c.created_at, 'en'),
      createdAt: c.created_at,
      upvotes: c.seed_likes_count + c.user_likes_count,
      upvotedByMe: Boolean(c.upvoted_by_me),
    });
    commentsByPost.set(c.post_id, list);
  }

  return postRows.map((p) => ({
    id: p.id,
    authorId: p.author_id,
    category: p.category,
    author: p.live_author_name,
    avatarUrl: p.live_author_avatar_url || undefined,
    initials: computeInitials(p.live_author_name) || p.author_initials,
    municipality: p.live_author_municipality,
    date_es: formatRelativeDate(p.created_at, 'es'),
    date_en: formatRelativeDate(p.created_at, 'en'),
    createdAt: p.created_at,
    title_es: p.title_es,
    title_en: p.title_en,
    body_es: p.body_es,
    body_en: p.body_en,
    imageUrl: p.image_url || undefined,
    imageAlt_es: p.image_alt_es || undefined,
    imageAlt_en: p.image_alt_en || undefined,
    attachedAnalysisId: p.attached_analysis_id || undefined,
    attachedAnalysisTitle: p.attached_analysis_title || undefined,
    upvotes: p.seed_likes_count + p.user_likes_count,
    upvotedByMe: Boolean(p.upvoted_by_me),
    shares: p.shares_count,
    savedToPocket: false,
    replies: commentsByPost.get(p.id) ?? [],
  }));
}
