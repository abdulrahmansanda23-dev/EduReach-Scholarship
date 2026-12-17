/**
 * Deterministic UUIDs for the EduReach starter catalog.
 *
 * Existing UUIDs from supabase/migrations/002_storage_and_seed.sql are preserved
 * verbatim so existing Supabase rows remain linked across migrations.
 */
export const SCHOLARSHIP_IDS = {
  'sch-aa-yari-zamfara': '11111111-1111-4111-8111-111111111101',
  'sch-zamfara-state-scheme': '11111111-1111-4111-8111-111111111102',
  'sch-edureach-merit': '11111111-1111-4111-8111-111111111103',
  'sch-global-stem-2027': '11111111-1111-4111-8111-111111111104',
  'sch-chevening-leaders': '11111111-1111-4111-8111-111111111105',
  'sch-daad-research': '11111111-1111-4111-8111-111111111106',
} as const;

export const LEARNING_RESOURCE_IDS = {
  // Core courses & readings (01–02 match 002_storage_and_seed.sql)
  'res-intro-cs': '22222222-2222-4222-8222-222222222201',
  'res-scholarship-essay': '22222222-2222-4222-8222-222222222202',
  'res-academic-writing': '22222222-2222-4222-8222-222222222203',
  'res-sdg4-video': '22222222-2222-4222-8222-222222222204',
  'res-applied-calc': '22222222-2222-4222-8222-222222222205',

  // Educational videos (31)
  'vid-cs-intro': '22222222-2222-4222-8222-222222223001',
  'vid-cs-programming': '22222222-2222-4222-8222-222222223002',
  'vid-cs-python': '22222222-2222-4222-8222-222222223003',
  'vid-cs-web-trio': '22222222-2222-4222-8222-222222223004',
  'vid-cs-dbms': '22222222-2222-4222-8222-222222223005',
  'vid-cs-networking': '22222222-2222-4222-8222-222222223006',
  'vid-cs-http-https': '22222222-2222-4222-8222-222222223007',
  'vid-cs-cybersecurity': '22222222-2222-4222-8222-222222223008',
  'vid-cs-software-dev': '22222222-2222-4222-8222-222222223009',
  'vid-cs-ai': '22222222-2222-4222-8222-222222223010',
  'vid-math-algebra': '22222222-2222-4222-8222-222222223011',
  'vid-math-basic': '22222222-2222-4222-8222-222222223012',
  'vid-math-geometry': '22222222-2222-4222-8222-222222223013',
  'vid-math-stats': '22222222-2222-4222-8222-222222223014',
  'vid-math-equations': '22222222-2222-4222-8222-222222223015',
  'vid-eng-grammar': '22222222-2222-4222-8222-222222223016',
  'vid-eng-parts-speech': '22222222-2222-4222-8222-222222223017',
  'vid-eng-writing': '22222222-2222-4222-8222-222222223018',
  'vid-eng-reading': '22222222-2222-4222-8222-222222223019',
  'vid-eng-vocabulary': '22222222-2222-4222-8222-222222223020',
  'vid-sci-biology': '22222222-2222-4222-8222-222222223021',
  'vid-sci-chemistry': '22222222-2222-4222-8222-222222223022',
  'vid-sci-physics': '22222222-2222-4222-8222-222222223023',
  'vid-sci-env': '22222222-2222-4222-8222-222222223024',
  'vid-sci-discoveries': '22222222-2222-4222-8222-222222223025',
  'vid-dig-webdev': '22222222-2222-4222-8222-222222223026',
  'vid-dig-word': '22222222-2222-4222-8222-222222223027',
  'vid-dig-excel': '22222222-2222-4222-8222-222222223028',
  'vid-dig-ppt': '22222222-2222-4222-8222-222222223029',
  'vid-dig-design': '22222222-2222-4222-8222-222222223030',
  'vid-dig-literacy': '22222222-2222-4222-8222-222222223031',

  // Educational illustrations (16)
  'pic-parts-of-computer': '22222222-2222-4222-8222-222222224001',
  'pic-hardware-software': '22222222-2222-4222-8222-222222224002',
  'pic-input-output': '22222222-2222-4222-8222-222222224003',
  'pic-networking-diagram': '22222222-2222-4222-8222-222222224004',
  'pic-osi-model': '22222222-2222-4222-8222-222222224005',
  'pic-database-structure': '22222222-2222-4222-8222-222222224006',
  'pic-html-css-js': '22222222-2222-4222-8222-222222224007',
  'pic-digestive-system': '22222222-2222-4222-8222-222222224008',
  'pic-respiratory-system': '22222222-2222-4222-8222-222222224009',
  'pic-solar-system': '22222222-2222-4222-8222-222222224010',
  'pic-mathematical-shapes': '22222222-2222-4222-8222-222222224011',
  'pic-periodic-table': '22222222-2222-4222-8222-222222224012',
  'pic-water-cycle': '22222222-2222-4222-8222-222222224013',
  'pic-artificial-intelligence': '22222222-2222-4222-8222-222222224014',
  'pic-internet-communication': '22222222-2222-4222-8222-222222224015',
  'pic-english-grammar-chart': '22222222-2222-4222-8222-222222224016',
} as const;

export const ANNOUNCEMENT_IDS = {
  'ann-1': '33333333-3333-4333-8333-333333333301',
  'ann-2': '33333333-3333-4333-8333-333333333302',
} as const;

export const NOTIFICATION_IDS = {
  'notif-1': '44444444-4444-4444-8444-444444444401',
  'notif-2': '44444444-4444-4444-8444-444444444402',
  'notif-3': '44444444-4444-4444-8444-444444444403',
} as const;

export const CATALOG_UUIDS = {
  ...SCHOLARSHIP_IDS,
  ...LEARNING_RESOURCE_IDS,
  ...ANNOUNCEMENT_IDS,
  ...NOTIFICATION_IDS,
} as const;

export type ScholarshipSlug = keyof typeof SCHOLARSHIP_IDS;
export type LearningResourceSlug = keyof typeof LEARNING_RESOURCE_IDS;
export type AnnouncementSlug = keyof typeof ANNOUNCEMENT_IDS;
