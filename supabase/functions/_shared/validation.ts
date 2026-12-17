const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const ELIGIBILITY_LEVELS = new Set([
  'High School',
  'Undergraduate',
  'Postgraduate',
  'Doctoral',
  'All Levels',
]);

export const PUBLICATION_STATUSES = new Set(['draft', 'published', 'archived']);
export const ANNOUNCEMENT_STATUSES = new Set(['draft', 'published']);
export const ANNOUNCEMENT_TABS = new Set(['home', 'scholarships', 'learning']);
export const RESOURCE_TYPES = new Set(['Course', 'Reading', 'Video', 'Picture']);
export const LESSON_TYPES = new Set(['video', 'reading', 'quiz']);
export const NOTIFICATION_CATEGORIES = new Set([
  'scholarship',
  'deadline',
  'learning',
  'announcement',
  'account',
]);
export const APPLICATION_STATUSES = new Set([
  'submitted',
  'under_review',
  'accepted',
  'rejected',
]);

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value.trim())) return false;
  const trimmed = value.trim();
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === trimmed;
}

export function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function sanitizeSlug(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().toLowerCase().slice(0, 120);
  if (!trimmed) return null;
  return SLUG_REGEX.test(trimmed) ? trimmed : null;
}

export function sanitizeStringArray(value: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const entry of value) {
    if (result.length >= maxItems) break;
    if (typeof entry !== 'string') continue;
    const cleaned = entry.trim().slice(0, maxItemLen);
    if (cleaned) result.push(cleaned);
  }
  return result;
}

export function validateHttpUrl(value: unknown, required: boolean, maxLen = 500): string | null {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return required ? null : '';
  if (raw.length > maxLen) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function validateMediaUrl(
  value: unknown,
  allowedPrefixes: string[],
  maxLen = 500
): string | null {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  if (raw.length > maxLen) return null;
  if (raw.includes('..') || raw.includes('\\')) return null;
  for (const prefix of allowedPrefixes) {
    if (raw.startsWith(prefix) && raw.length > prefix.length) {
      return raw;
    }
  }
  return validateHttpUrl(raw, false, maxLen);
}

export interface ValidatedLesson {
  id: string;
  title: string;
  duration: string;
  type: 'video' | 'reading' | 'quiz';
  summary: string;
  content: string;
}

export function validateLessons(value: unknown): ValidatedLesson[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 100) return null;
  const lessons: ValidatedLesson[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const item = value[i];
    if (!item || typeof item !== 'object') return null;
    const rec = item as Record<string, unknown>;
    const id = clampString(rec.id, 80) || `lesson-${i + 1}`;
    const title = clampString(rec.title, 160);
    if (title.length < 2) return null;
    const duration = clampString(rec.duration, 40) || '10 min';
    const rawType = typeof rec.type === 'string' ? rec.type.trim() : 'reading';
    const type = (LESSON_TYPES.has(rawType) ? rawType : 'reading') as ValidatedLesson['type'];
    const summary = clampString(rec.summary, 600);
    const content = clampString(rec.content, 8000);
    lessons.push({ id, title, duration, type, summary, content });
  }
  return lessons;
}

export function parseMinGpa(value: unknown): number | null | 'invalid' {
  if (value === undefined || value === null || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num) || !Number.isFinite(num) || num < 0 || num > 5.0) {
    return 'invalid';
  }
  return Math.round(num * 100) / 100;
}

export function parsePagination(
  pageRaw: unknown,
  pageSizeRaw: unknown,
  defaultSize = 50,
  maxSize = 100
): { page: number; pageSize: number; from: number; to: number } {
  const pageNum = Number(pageRaw);
  const sizeNum = Number(pageSizeRaw);
  const page = Number.isInteger(pageNum) && pageNum >= 1 ? pageNum : 1;
  const pageSize =
    Number.isInteger(sizeNum) && sizeNum >= 1 ? Math.min(sizeNum, maxSize) : defaultSize;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { page, pageSize, from, to };
}

export function sanitizeSearchPattern(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 100).replace(/[%_,()*\\"]/g, '');
}

export type AppRole = 'student' | 'admin' | 'super_admin';

export function resolveHighestRole(roles: string[]): AppRole {
  if (roles.includes('super_admin')) return 'super_admin';
  if (roles.includes('admin')) return 'admin';
  return 'student';
}
