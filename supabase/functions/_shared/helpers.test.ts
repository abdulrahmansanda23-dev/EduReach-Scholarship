import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateCors, parseAllowedOrigins } from './cors.ts';
import {
  isIsoDate,
  isUuid,
  parseMinGpa,
  parsePagination,
  resolveHighestRole,
  sanitizeSearchPattern,
  sanitizeSlug,
  validateHttpUrl,
  validateLessons,
  validateMediaUrl,
} from './validation.ts';
import {
  ANNOUNCEMENT_IDS,
  LEARNING_RESOURCE_IDS,
  SCHOLARSHIP_IDS,
} from '../../../src/data/catalogIds.ts';
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_LEARNING_RESOURCES,
  DEMO_NOTIFICATIONS,
  DEMO_SCHOLARSHIPS,
} from '../../../src/data/demoData.ts';

test('CORS helper rejects wildcard and unknown browser origins while allowing native requests', () => {
  const allowed = parseAllowedOrigins('https://edureach.app/, http://localhost:3000 , *');
  assert.deepEqual(allowed, ['https://edureach.app', 'http://localhost:3000']);

  const ok = evaluateCors('https://edureach.app', allowed);
  assert.equal(ok.allowed, true);
  assert.equal(ok.headers['Access-Control-Allow-Origin'], 'https://edureach.app');
  assert.equal(ok.headers.Vary, 'Origin');

  const evil = evaluateCors('https://evil.example', allowed);
  assert.equal(evil.allowed, false);
  assert.equal(evil.headers['Access-Control-Allow-Origin'], undefined);

  const emptyList = evaluateCors('https://edureach.app', []);
  assert.equal(emptyList.allowed, false);

  const nativeAndroid = evaluateCors(null, allowed);
  assert.equal(nativeAndroid.allowed, true);
  assert.equal(nativeAndroid.headers['Access-Control-Allow-Origin'], undefined);
});

test('Edge Function validation helpers enforce UUIDs, URLs, dates, GPA, lessons, and pagination', () => {
  assert.equal(isUuid('11111111-1111-4111-8111-111111111101'), true);
  assert.equal(isUuid('sch-aa-yari-zamfara'), false);
  assert.equal(isUuid(''), false);

  assert.equal(isIsoDate('2027-03-15'), true);
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(isIsoDate('15/03/2027'), false);

  assert.equal(validateHttpUrl('https://example.org/apply', true), 'https://example.org/apply');
  assert.equal(validateHttpUrl('javascript:alert(1)', true), null);
  assert.equal(validateHttpUrl('data:text/html,hi', false), null);
  assert.equal(validateHttpUrl('', false), '');
  assert.equal(validateHttpUrl('', true), null);

  assert.equal(
    validateMediaUrl('/assets/illustrations/osi-model.svg', ['/assets/']),
    '/assets/illustrations/osi-model.svg'
  );
  assert.equal(validateMediaUrl('/assets/../secret.txt', ['/assets/']), null);
  assert.equal(
    validateMediaUrl('learning-materials/guide.pdf', ['learning-materials/']),
    'learning-materials/guide.pdf'
  );
  assert.equal(validateMediaUrl('avatars/other/pic.png', ['learning-materials/']), null);

  assert.equal(parseMinGpa(3.556), 3.56);
  assert.equal(parseMinGpa(null), null);
  assert.equal(parseMinGpa(-1), 'invalid');
  assert.equal(parseMinGpa(5.5), 'invalid');

  assert.deepEqual(parsePagination(2, 25), { page: 2, pageSize: 25, from: 25, to: 49 });
  assert.deepEqual(parsePagination(-3, 500, 50, 100), { page: 1, pageSize: 100, from: 0, to: 99 });

  assert.equal(sanitizeSearchPattern('amina%_,()*"\\'), 'amina');
  assert.equal(sanitizeSlug('Sch-AA-Yari!'), null);
  assert.equal(sanitizeSlug('Sch-AA-Yari'), 'sch-aa-yari');

  assert.equal(resolveHighestRole([]), 'student');
  assert.equal(resolveHighestRole(['student', 'admin']), 'admin');
  assert.equal(resolveHighestRole(['student', 'admin', 'super_admin']), 'super_admin');

  const validLessons = validateLessons([{ title: 'Intro', type: 'video', duration: '5m' }]);
  assert.equal(validLessons?.length, 1);
  assert.equal(validLessons?.[0].id, 'lesson-1');
  assert.equal(validateLessons([{ title: 'X' }]), null);
  assert.equal(validateLessons('not-an-array'), null);
});

test('Starter catalog uses unique valid UUIDs matching 002_storage_and_seed and valid dates/URLs', () => {
  assert.equal(DEMO_SCHOLARSHIPS.length, 6);
  assert.equal(DEMO_LEARNING_RESOURCES.length, 52);
  assert.equal(DEMO_ANNOUNCEMENTS.length, 2);
  assert.equal(DEMO_NOTIFICATIONS.length, 3);

  // Preserve 002_storage_and_seed.sql UUIDs verbatim
  assert.equal(SCHOLARSHIP_IDS['sch-aa-yari-zamfara'], '11111111-1111-4111-8111-111111111101');
  assert.equal(SCHOLARSHIP_IDS['sch-zamfara-state-scheme'], '11111111-1111-4111-8111-111111111102');
  assert.equal(SCHOLARSHIP_IDS['sch-edureach-merit'], '11111111-1111-4111-8111-111111111103');
  assert.equal(LEARNING_RESOURCE_IDS['res-intro-cs'], '22222222-2222-4222-8222-222222222201');
  assert.equal(LEARNING_RESOURCE_IDS['res-scholarship-essay'], '22222222-2222-4222-8222-222222222202');
  assert.equal(ANNOUNCEMENT_IDS['ann-1'], '33333333-3333-4333-8333-333333333301');
  assert.equal(ANNOUNCEMENT_IDS['ann-2'], '33333333-3333-4333-8333-333333333302');

  const allIds = new Set<string>();
  for (const s of DEMO_SCHOLARSHIPS) {
    assert.ok(isUuid(s.id), `Scholarship ${s.slug} must have UUID id`);
    assert.ok(s.slug, `Scholarship ${s.id} must have slug`);
    assert.ok(!allIds.has(s.id), `Duplicate UUID ${s.id}`);
    allIds.add(s.id);
    assert.ok(validateHttpUrl(s.officialUrl, true), `Invalid URL on ${s.slug}`);
    assert.ok((s.openingDate ?? '') <= s.deadline, `Deadline before openingDate on ${s.slug}`);
    assert.ok(s.summary.length >= 10 && s.summary.length <= 3000);
  }

  for (const r of DEMO_LEARNING_RESOURCES) {
    assert.ok(isUuid(r.id), `Resource ${r.slug} must have UUID id`);
    assert.ok(r.slug, `Resource ${r.id} must have slug`);
    assert.ok(!allIds.has(r.id), `Duplicate UUID ${r.id}`);
    allIds.add(r.id);
    assert.ok(r.description.length >= 10 && r.description.length <= 2000, `Description bounds on ${r.slug}`);
    assert.notEqual(
      validateMediaUrl(r.thumbnailUrl ?? '', ['learning-materials/', '/assets/', '/src/assets/']),
      null,
      `Invalid thumbnail on ${r.slug}`
    );
    assert.notEqual(
      validateMediaUrl(r.resourceUrl ?? '', ['learning-materials/', '/assets/', '/src/assets/']),
      null,
      `Invalid resourceUrl on ${r.slug}`
    );
  }

  for (const a of DEMO_ANNOUNCEMENTS) {
    assert.ok(isUuid(a.id));
    assert.ok(!allIds.has(a.id));
    allIds.add(a.id);
  }

  for (const n of DEMO_NOTIFICATIONS) {
    assert.ok(isUuid(n.id));
    assert.ok(!allIds.has(n.id));
    allIds.add(n.id);
  }
});

test('Migration 005_seed_full_catalog.sql contains every deterministic catalog UUID', () => {
  const sqlPath = path.resolve(process.cwd(), 'supabase/migrations/005_seed_full_catalog.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  for (const s of DEMO_SCHOLARSHIPS) {
    assert.ok(sql.includes(s.id), `005 missing scholarship ${s.slug}`);
  }
  for (const r of DEMO_LEARNING_RESOURCES) {
    assert.ok(sql.includes(r.id), `005 missing learning resource ${r.slug}`);
  }
  for (const a of DEMO_ANNOUNCEMENTS) {
    assert.ok(sql.includes(a.id), `005 missing announcement ${a.id}`);
  }
});
