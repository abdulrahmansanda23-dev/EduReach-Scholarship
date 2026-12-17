import { Announcement, LearningResource, Scholarship, StudentNotification } from '../types/edureach';
import {
  ANNOUNCEMENT_IDS,
  LEARNING_RESOURCE_IDS,
  LearningResourceSlug,
  NOTIFICATION_IDS,
  SCHOLARSHIP_IDS,
  ScholarshipSlug,
} from './catalogIds';

function withScholarshipUuid(item: Scholarship): Scholarship {
  const slug = item.id as ScholarshipSlug;
  const uuid = SCHOLARSHIP_IDS[slug];
  if (!uuid) throw new Error(`Missing deterministic UUID for scholarship slug: ${item.id}`);
  return { ...item, id: uuid, slug };
}

function withResourceUuid(item: LearningResource): LearningResource {
  const slug = item.id as LearningResourceSlug;
  const uuid = LEARNING_RESOURCE_IDS[slug];
  if (!uuid) throw new Error(`Missing deterministic UUID for learning resource slug: ${item.id}`);
  return { ...item, id: uuid, slug };
}

export const DEMO_SCHOLARSHIPS: Scholarship[] = ([
  {
    id: 'sch-aa-yari-zamfara',
    initials: 'AA',
    title: 'AA Yari Scholarship For Zamfara Students',
    provider: 'AA Yari Educational Foundation',
    category: 'Undergraduate',
    fundingType: 'Full Tuition + Stipend',
    amount: 'Full Tuition + Living Allowance',
    openingDate: '2026-10-01',
    deadline: '2027-03-15',
    academicLevel: 'Undergraduate',
    country: 'Nigeria & Partner Universities',
    summary:
      'Supports high-achieving undergraduate students from Zamfara State across Medicine, Engineering, Computer Science, and Education with full tuition and annual upkeep.',
    eligibility: [
      'Indigene of Zamfara State admitted into an accredited tertiary institution',
      'Minimum CGPA of 3.5 / 5.0 or strong secondary school WAEC/NECO results',
      'Valid student admission letter and local government identification',
      'Personal statement outlining academic and community impact goals',
    ],
    officialUrl: 'https://www.unesco.org/en/education',
    publicationStatus: 'published',
    featured: true,
    minGpa: 3.5,
    eligibleMajors: ['Medicine', 'Engineering', 'Computer Science', 'Education'],
  },
  {
    id: 'sch-zamfara-state-scheme',
    initials: 'ZS',
    title: 'Zamfara State Scholarship Scheme',
    provider: 'Zamfara State Scholarship Board',
    category: 'STEM',
    fundingType: 'Tuition Waiver',
    amount: 'Annual Tuition Grant',
    openingDate: '2026-10-15',
    deadline: '2027-02-28',
    academicLevel: 'Undergraduate',
    country: 'Nigeria',
    summary:
      'State-sponsored academic assistance scheme enabling students in public universities, polytechnics, and colleges of education to complete their degrees without financial disruption.',
    eligibility: [
      'Full-time student enrolled in an accredited Nigerian tertiary institution',
      'Verified academic transcript from previous session',
      'Endorsement from institution Student Affairs or Dean of Faculty',
    ],
    officialUrl: 'https://sdgs.un.org/goals/goal4',
    publicationStatus: 'published',
    featured: true,
    minGpa: 2.5,
    eligibleMajors: ['All Majors', 'Computer Science', 'Engineering', 'Education'],
  },
  {
    id: 'sch-edureach-merit',
    initials: 'ER',
    title: 'EduReach Merit Scholarship',
    provider: 'EduReach SDG 4 Scholars Fund',
    category: 'Leadership',
    fundingType: 'Full Tuition + Stipend',
    amount: '$12,000 / year',
    openingDate: '2026-11-01',
    deadline: '2027-04-10',
    academicLevel: 'Undergraduate',
    country: 'Multi-Region Partner Universities',
    summary:
      'Awards tuition support, laptop stipends, and mentorship to motivated students championing peer education and digital literacy in their communities.',
    eligibility: [
      'Enrolled or accepted into an undergraduate or postgraduate degree program',
      'Demonstrated academic merit and peer-mentorship involvement',
      'Short essay on advancing SDG 4 Quality Education locally',
    ],
    officialUrl: 'https://www.unesco.org/en/education',
    publicationStatus: 'published',
    featured: true,
    minGpa: 3.0,
    eligibleMajors: ['All Majors', 'Leadership & Policy', 'Education', 'Computer Science'],
  },
  {
    id: 'sch-global-stem-2027',
    initials: 'GS',
    title: 'Global STEM Scholars Fellowship',
    provider: 'International Science & Education Trust',
    category: 'STEM',
    fundingType: 'Full Tuition + Stipend',
    amount: '$28,000 / year',
    openingDate: '2026-11-15',
    deadline: '2027-03-30',
    academicLevel: 'Undergraduate',
    country: 'United Kingdom & Europe',
    summary:
      'Supports promising undergraduate students pursuing Engineering, Computer Science, and Applied Mathematics with full tuition coverage and research mentorship.',
    eligibility: [
      'Enrolled or accepted in an accredited undergraduate STEM degree program',
      'Minimum cumulative GPA equivalent of 3.5 / 4.0',
      'Two academic letters of recommendation',
    ],
    officialUrl: 'https://www.unesco.org/en/education',
    publicationStatus: 'published',
    featured: false,
    minGpa: 3.5,
    eligibleMajors: ['Engineering', 'Computer Science', 'Mathematics'],
  },
  {
    id: 'sch-chevening-leaders',
    initials: 'CF',
    title: 'Commonwealth & Future Leaders Award',
    provider: 'Global Higher Education Alliance',
    category: 'Leadership',
    fundingType: 'Full Tuition + Stipend',
    amount: 'Full Funding + Travel',
    openingDate: '2026-09-01',
    deadline: '2027-02-10',
    academicLevel: 'Postgraduate',
    country: 'United Kingdom',
    summary:
      'One-year postgraduate master fellowship designed for emerging leaders committed to strengthening educational access and sustainable development.',
    eligibility: [
      'Completed undergraduate degree with upper second-class honors',
      'At least two years of documented leadership or volunteer experience',
    ],
    officialUrl: 'https://www.chevening.org/',
    publicationStatus: 'published',
    featured: false,
    minGpa: 3.3,
    eligibleMajors: ['All Majors', 'Leadership & Policy', 'Education', 'Public Health'],
  },
  {
    id: 'sch-daad-research',
    initials: 'DA',
    title: 'DAAD Postgraduate Research Grant',
    provider: 'German Academic Exchange Network',
    category: 'Research',
    fundingType: 'Research Grant',
    amount: '€1,300 / month + Lab Grant',
    openingDate: '2025-08-15',
    deadline: '2026-01-30',
    academicLevel: 'Doctoral',
    country: 'Germany',
    summary:
      'Funds doctoral and postgraduate research residencies at German public universities across renewable energy, educational technology, and public health.',
    eligibility: [
      'Confirmed invitation from a host university faculty supervisor',
      'Detailed 5-page research proposal with timeline',
    ],
    officialUrl: 'https://www.daad.de/en/',
    publicationStatus: 'published',
    featured: false,
    minGpa: 3.7,
    eligibleMajors: ['Renewable Energy', 'Education', 'Public Health', 'Engineering'],
  },
] as Scholarship[]).map(withScholarshipUuid);

interface VideoSeed {
  id: string;
  title: string;
  category:
    | 'Computer Science'
    | 'Mathematics'
    | 'English Language'
    | 'Science and Technology'
    | 'Digital Skills';
  subject: string;
  levelLabel: string;
  duration: string;
  instructor: string;
  videoId: string;
  dateUploaded: string;
  description: string;
  keyTakeaways: string;
}

function ytVideo(seed: VideoSeed): LearningResource {
  const watchUrl = `https://www.youtube.com/watch?v=${seed.videoId}`;
  const thumbUrl = `https://i.ytimg.com/vi/${seed.videoId}/hqdefault.jpg`;
  return {
    id: seed.id,
    title: seed.title,
    category: seed.category,
    subject: seed.subject,
    format: 'Video',
    levelLabel: seed.levelLabel,
    duration: seed.duration,
    instructor: seed.instructor,
    description: seed.description,
    thumbnailUrl: thumbUrl,
    resourceUrl: watchUrl,
    fileType: 'video/youtube',
    dateUploaded: seed.dateUploaded,
    isAvailable: true,
    publicationStatus: 'published',
    lessons: [
      {
        id: `${seed.id}-watch`,
        title: `Watch: ${seed.title}`,
        duration: seed.duration,
        type: 'video',
        summary: seed.description,
        content: seed.keyTakeaways,
      },
      {
        id: `${seed.id}-review`,
        title: 'Study Notes & Reflection Check',
        duration: '15 min',
        type: 'reading',
        summary: `Summarize the core ideas from ${seed.title} in your own words.`,
        content: `${seed.keyTakeaways} Practice applying these concepts to two real problems or short exercises before moving to the next topic.`,
      },
    ],
  };
}

interface PictureSeed {
  id: string;
  title: string;
  category:
    | 'Computer Science'
    | 'Mathematics'
    | 'English Language'
    | 'Science and Technology'
    | 'Digital Skills';
  subject: string;
  imagePath: string;
  dateUploaded: string;
  description: string;
  studyGuide: string;
}

function diagramPicture(seed: PictureSeed): LearningResource {
  return {
    id: seed.id,
    title: seed.title,
    category: seed.category,
    subject: seed.subject,
    format: 'Picture',
    levelLabel: 'Visual Guide',
    duration: '10 min study',
    instructor: 'EduReach Visual Lab',
    description: seed.description,
    thumbnailUrl: seed.imagePath,
    resourceUrl: seed.imagePath,
    fileType: seed.imagePath.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg',
    dateUploaded: seed.dateUploaded,
    isAvailable: true,
    publicationStatus: 'published',
    lessons: [
      {
        id: `${seed.id}-inspect`,
        title: `Study Diagram: ${seed.title}`,
        duration: '10 min',
        type: 'reading',
        summary: seed.description,
        content: seed.studyGuide,
      },
    ],
  };
}

const EDUCATIONAL_VIDEOS: LearningResource[] = [
  // COMPUTER SCIENCE (10)
  ytVideo({
    id: 'vid-cs-intro',
    title: 'Introduction to Computer Science',
    category: 'Computer Science',
    subject: 'Computer Science Foundations',
    levelLabel: 'Beginner',
    duration: '24:51:37',
    instructor: 'freeCodeCamp.org (Harvard CS50)',
    videoId: '8mAITcNt710',
    dateUploaded: '2026-12-01',
    description:
      'Comprehensive introduction to the intellectual enterprises of computer science and the art of programming — covering C, Python, SQL, algorithms, data structures, and web basics.',
    keyTakeaways:
      'Focus on problem decomposition, abstraction, memory representation in binary, asymptotic runtime (Big O), and writing clear, maintainable algorithms.',
  }),
  ytVideo({
    id: 'vid-cs-programming',
    title: 'Introduction to Programming',
    category: 'Computer Science',
    subject: 'Programming Logic',
    levelLabel: 'Beginner',
    duration: '1:59:09',
    instructor: 'freeCodeCamp.org',
    videoId: 'zOjov-2OZ0E',
    dateUploaded: '2026-12-02',
    description:
      'Learn how computer programs work from first principles: variables, data types, conditionals, loops, arrays, functions, and debugging without assuming prior experience.',
    keyTakeaways:
      'Programs combine sequence, selection (if/else), and iteration (loops). Tracing state variable by variable is the fastest way to catch logic bugs.',
  }),
  ytVideo({
    id: 'vid-cs-python',
    title: 'Introduction to Python Programming',
    category: 'Computer Science',
    subject: 'Python',
    levelLabel: 'Beginner',
    duration: '15:57:48',
    instructor: 'freeCodeCamp.org (CS50P)',
    videoId: 'nLRL_NcnK-4',
    dateUploaded: '2026-12-03',
    description:
      'Hands-on Python programming covering functions, conditionals, loops, exceptions, unit tests, file I/O, regular expressions, and object-oriented design.',
    keyTakeaways:
      'Use meaningful variable names, handle edge cases with try/except blocks, write automated unit tests with pytest, and organize reusable code into modules.',
  }),
  ytVideo({
    id: 'vid-cs-web-trio',
    title: 'HTML, CSS and JavaScript for Beginners',
    category: 'Computer Science',
    subject: 'Frontend Engineering',
    levelLabel: 'Beginner',
    duration: '7:29:12',
    instructor: 'freeCodeCamp.org',
    videoId: 'nu_pCVPKzTk',
    dateUploaded: '2026-12-04',
    description:
      'Full front-end crash course teaching semantic HTML structure, responsive CSS styling and Flexbox/Grid layouts, and interactive JavaScript DOM manipulation.',
    keyTakeaways:
      'HTML defines semantic page structure, CSS controls visual presentation and layout, and JavaScript responds to user events to update the DOM dynamically.',
  }),
  ytVideo({
    id: 'vid-cs-dbms',
    title: 'Database Management Systems',
    category: 'Computer Science',
    subject: 'Databases & SQL',
    levelLabel: 'Intermediate',
    duration: '4:20:39',
    instructor: 'freeCodeCamp.org',
    videoId: 'HXV3zeQKqGY',
    dateUploaded: '2026-12-05',
    description:
      'Master relational database design, tables, primary and foreign keys, normalization, CRUD queries, joins, aggregations, and schema relationships in SQL.',
    keyTakeaways:
      'Normalize tables to avoid duplicate anomalies, connect entities cleanly with foreign keys, and use indexed WHERE clauses and JOINs for reliable queries.',
  }),
  ytVideo({
    id: 'vid-cs-networking',
    title: 'Introduction to Computer Networking',
    category: 'Computer Science',
    subject: 'Computer Networks',
    levelLabel: 'Beginner',
    duration: '12:18:40',
    instructor: 'freeCodeCamp.org',
    videoId: 'fQbBPa0ADvs',
    dateUploaded: '2026-12-06',
    description:
      'Explore how data travels across local networks and the internet: IP addressing, subnetting, DNS, DHCP, routers, switches, TCP/UDP, and the OSI model.',
    keyTakeaways:
      'Network communication relies on layered encapsulation. Routers forward packets across IP subnets while switches deliver frames inside local area networks.',
  }),
  ytVideo({
    id: 'vid-cs-http-https',
    title: 'Understanding HTTP and HTTPS',
    category: 'Computer Science',
    subject: 'Web Protocols & TLS',
    levelLabel: 'Beginner',
    duration: '5:54',
    instructor: 'ByteByteGo',
    videoId: 'j9QmMEWmcfo',
    dateUploaded: '2026-12-07',
    description:
      'Clear visual breakdown of HTTP request/response cycles, why plain HTTP traffic can be intercepted, and how TLS handshakes and certificates secure HTTPS connections.',
    keyTakeaways:
      'HTTPS wraps HTTP inside TLS encryption, combining asymmetric public-key certificates for authentication with symmetric session keys for fast data encryption.',
  }),
  ytVideo({
    id: 'vid-cs-cybersecurity',
    title: 'Introduction to Cybersecurity',
    category: 'Computer Science',
    subject: 'Information Security',
    levelLabel: 'Beginner',
    duration: '7:44:27',
    instructor: 'freeCodeCamp.org (CS50 Cybersecurity)',
    videoId: '9HOpanT0GRs',
    dateUploaded: '2026-12-08',
    description:
      'Understand threat models, password hashing, multi-factor authentication, phishing defense, software vulnerabilities, network firewalls, and privacy engineering.',
    keyTakeaways:
      'Apply defense-in-depth: use unique passwords with a password manager, enable MFA, verify TLS certificates, and enforce least-privilege access controls.',
  }),
  ytVideo({
    id: 'vid-cs-software-dev',
    title: 'Software Development Fundamentals',
    category: 'Computer Science',
    subject: 'Software Engineering',
    levelLabel: 'Beginner',
    duration: '10:35',
    instructor: 'CrashCourse',
    videoId: 'O753uuutqH8',
    dateUploaded: '2026-12-09',
    description:
      'Learn how engineering teams plan, modularize, test, version-control, and document large software projects reliably from prototype to production.',
    keyTakeaways:
      'Good software engineering relies on modular APIs, object-oriented encapsulation, automated regression testing, version control, and clear documentation.',
  }),
  ytVideo({
    id: 'vid-cs-ai',
    title: 'Introduction to Artificial Intelligence',
    category: 'Computer Science',
    subject: 'Artificial Intelligence',
    levelLabel: 'Intermediate',
    duration: '11:51:22',
    instructor: 'freeCodeCamp.org (CS50 AI)',
    videoId: '5NgNicANyqM',
    dateUploaded: '2026-12-10',
    description:
      'Explore search algorithms, constraint satisfaction, probabilistic reasoning, machine learning classification, neural networks, and natural language processing.',
    keyTakeaways:
      'Modern AI pairs structured search and probability with supervised neural networks trained on labeled data and evaluated on held-out test sets.',
  }),

  // MATHEMATICS (5)
  ytVideo({
    id: 'vid-math-algebra',
    title: 'Introduction to Algebra',
    category: 'Mathematics',
    subject: 'Algebra',
    levelLabel: 'Beginner',
    duration: '3:18',
    instructor: 'Khan Academy',
    videoId: 'tHYis-DP0oU',
    dateUploaded: '2026-12-02',
    description:
      'Understand why letters represent unknown or varying numbers in algebraic expressions and how symbolic notation generalizes arithmetic relationships.',
    keyTakeaways:
      'Variables are placeholders for values that can change or need to be solved. Expressions combine variables, constants, and arithmetic operations.',
  }),
  ytVideo({
    id: 'vid-math-basic',
    title: 'Basic Mathematics',
    category: 'Mathematics',
    subject: 'Foundational Arithmetic',
    levelLabel: 'Beginner',
    duration: '7:43',
    instructor: 'Khan Academy',
    videoId: 'AuX7nPBqDts',
    dateUploaded: '2026-12-03',
    description:
      'Strengthen core arithmetic fluency with whole-number multiplication, division intuition, place value, and mental math strategies for STEM coursework.',
    keyTakeaways:
      'Fluency with core operations and place value builds confidence for fractions, ratios, proportions, and multi-step word problems.',
  }),
  ytVideo({
    id: 'vid-math-geometry',
    title: 'Geometry',
    category: 'Mathematics',
    subject: 'Euclidean Geometry',
    levelLabel: 'Beginner',
    duration: '8:23',
    instructor: 'Khan Academy',
    videoId: 'WqzK3UAXaHs',
    dateUploaded: '2026-12-05',
    description:
      'Explore points, lines, planes, angles, polygons, area, perimeter, and spatial reasoning that power architecture, graphics, and engineering.',
    keyTakeaways:
      'Identify defining properties of triangles, quadrilaterals, and circles so you can compute perimeter, area, and missing angles accurately.',
  }),
  ytVideo({
    id: 'vid-math-stats',
    title: 'Statistics and Probability',
    category: 'Mathematics',
    subject: 'Data & Probability',
    levelLabel: 'Beginner',
    duration: '8:18',
    instructor: 'Khan Academy',
    videoId: 'uzkc-qNVoOk',
    dateUploaded: '2026-12-07',
    description:
      'Introduction to descriptive statistics (mean, median, range) and probability distributions used to summarize evidence and quantify uncertainty.',
    keyTakeaways:
      'Compare measures of central tendency with spread before drawing conclusions from charts, surveys, or experimental data sets.',
  }),
  ytVideo({
    id: 'vid-math-equations',
    title: 'Solving Mathematical Equations',
    category: 'Mathematics',
    subject: 'Linear Equations',
    levelLabel: 'Beginner',
    duration: '7:28',
    instructor: 'Khan Academy',
    videoId: 'bAerID24QJ0',
    dateUploaded: '2026-12-09',
    description:
      'Step-by-step method for balancing both sides of a linear equation using inverse operations to isolate variables accurately.',
    keyTakeaways:
      'Whatever operation you apply to one side of an equation must be applied equally to the other side; always verify by substituting your answer back.',
  }),

  // ENGLISH LANGUAGE (5)
  ytVideo({
    id: 'vid-eng-grammar',
    title: 'English Grammar',
    category: 'English Language',
    subject: 'Grammar & Usage',
    levelLabel: 'Beginner',
    duration: '2:46',
    instructor: 'Khan Academy',
    videoId: 'O-6q-siuMik',
    dateUploaded: '2026-12-02',
    description:
      'Foundation of English grammar: how sentences organize subjects, predicates, and modifiers so academic and everyday communication stays clear.',
    keyTakeaways:
      'Strong sentences pair clear subjects with active verbs and keep tense and subject-verb agreement consistent across clauses.',
  }),
  ytVideo({
    id: 'vid-eng-parts-speech',
    title: 'Parts of Speech',
    category: 'English Language',
    subject: 'Word Classes',
    levelLabel: 'Beginner',
    duration: '6:13',
    instructor: 'The Nature of Writing',
    videoId: 'XeBWJOUMSKQ',
    dateUploaded: '2026-12-04',
    description:
      'Clear walkthrough of nouns, pronouns, verbs, adjectives, adverbs, prepositions, conjunctions, and interjections with sentence examples.',
    keyTakeaways:
      'Recognizing a word’s grammatical function in context helps eliminate sentence fragments, comma splices, and misplaced modifiers.',
  }),
  ytVideo({
    id: 'vid-eng-writing',
    title: 'Writing Skills',
    category: 'English Language',
    subject: 'Academic Writing & Essays',
    levelLabel: 'Intermediate',
    duration: '19:14',
    instructor: 'Jesus College Oxford',
    videoId: '3TADeQI-XI0',
    dateUploaded: '2026-12-06',
    description:
      'Practical university-level guidance on planning essays, framing strong thesis statements, structuring evidence-backed paragraphs, and revising drafts.',
    keyTakeaways:
      'Begin with a focused thesis, dedicate each body paragraph to one clear claim supported by evidence, and trim redundant phrasing during editing.',
  }),
  ytVideo({
    id: 'vid-eng-reading',
    title: 'Reading and Comprehension',
    category: 'English Language',
    subject: 'Critical Reading',
    levelLabel: 'Beginner',
    duration: '5:08',
    instructor: 'Khan Academy',
    videoId: 'gUW2jit3uvo',
    dateUploaded: '2026-12-08',
    description:
      'Active reading strategies for identifying main ideas, supporting evidence, author tone, and logical transitions in exam and scholarly passages.',
    keyTakeaways:
      'Preview topic sentences, annotate key claims vs. counterarguments, and verify inference answers strictly against evidence in the text.',
  }),
  ytVideo({
    id: 'vid-eng-vocabulary',
    title: 'Vocabulary Development',
    category: 'English Language',
    subject: 'Academic Vocabulary',
    levelLabel: 'Intermediate',
    duration: '1:02:35',
    instructor: 'Interactive English',
    videoId: 'uLN6IdRtDhg',
    dateUploaded: '2026-12-10',
    description:
      'Expand active academic and conversational vocabulary using word roots, prefixes, context clues, collocations, and spaced practice examples.',
    keyTakeaways:
      'Learn new words inside full example sentences and group related words by prefix and root so you recall them naturally when writing.',
  }),

  // SCIENCE AND TECHNOLOGY (5)
  ytVideo({
    id: 'vid-sci-biology',
    title: 'Introduction to Biology',
    category: 'Science and Technology',
    subject: 'Life Sciences',
    levelLabel: 'Beginner',
    duration: '4:14',
    instructor: 'Khan Academy',
    videoId: 'YE2peDF4Zqg',
    dateUploaded: '2026-12-03',
    description:
      'Explore the defining properties of living systems — cellular organization, metabolism, homeostasis, heredity, and adaptation across ecosystems.',
    keyTakeaways:
      'All living organisms are made of cells that transform energy, maintain internal balance, and pass genetic instructions through DNA.',
  }),
  ytVideo({
    id: 'vid-sci-chemistry',
    title: 'Basic Chemistry',
    category: 'Science and Technology',
    subject: 'Atoms & Elements',
    levelLabel: 'Beginner',
    duration: '2:31',
    instructor: 'Khan Academy',
    videoId: 'lz_gMkQr7YE',
    dateUploaded: '2026-12-05',
    description:
      'Understand atoms, protons, neutrons, electrons, chemical elements, and why atomic structure explains bonding and everyday reactions.',
    keyTakeaways:
      'Atomic number equals the count of protons in the nucleus, while outer-shell electrons determine how an element bonds with other atoms.',
  }),
  ytVideo({
    id: 'vid-sci-physics',
    title: 'Introduction to Physics',
    category: 'Science and Technology',
    subject: 'Mechanics & Motion',
    levelLabel: 'Beginner',
    duration: '9:29',
    instructor: 'Khan Academy',
    videoId: 'uIojjqSm0m4',
    dateUploaded: '2026-12-07',
    description:
      'Discover how physics models motion, velocity, acceleration, forces, and energy conservation from everyday mechanics to planetary orbits.',
    keyTakeaways:
      'Always keep track of units and vector direction when distinguishing speed from velocity and distance from displacement.',
  }),
  ytVideo({
    id: 'vid-sci-env',
    title: 'Environmental Science',
    category: 'Science and Technology',
    subject: 'Earth Systems & Sustainability',
    levelLabel: 'Beginner',
    duration: '13:28',
    instructor: 'CrashCourse',
    videoId: 'b51G5sB2_hM',
    dateUploaded: '2026-12-09',
    description:
      'Examine how atmospheric, hydrologic, and biological cycles interact — and how sustainable resource stewardship protects communities.',
    keyTakeaways:
      'Human water, energy, and food systems depend on resilient biogeochemical cycles including carbon, nitrogen, and freshwater renewal.',
  }),
  ytVideo({
    id: 'vid-sci-discoveries',
    title: 'Scientific Discoveries',
    category: 'Science and Technology',
    subject: 'History of Science',
    levelLabel: 'Beginner',
    duration: '12:20',
    instructor: 'CrashCourse',
    videoId: 'YvtCLceNf30',
    dateUploaded: '2026-12-11',
    description:
      'Trace how curiosity, controlled observation, and experimental evidence transformed early natural philosophy into modern scientific discovery.',
    keyTakeaways:
      'Scientific knowledge progresses through testable hypotheses, reproducible measurement, peer critique, and willingness to revise models.',
  }),

  // DIGITAL SKILLS (6)
  ytVideo({
    id: 'vid-dig-webdev',
    title: 'Introduction to Web Development',
    category: 'Digital Skills',
    subject: 'HTML & Web Publishing',
    levelLabel: 'Beginner',
    duration: '4:07:30',
    instructor: 'freeCodeCamp.org',
    videoId: 'kUMe1FH4CHE',
    dateUploaded: '2026-12-04',
    description:
      'Build real web pages from scratch using semantic HTML5 elements, accessible headings, links, images, forms, and responsive page structure.',
    keyTakeaways:
      'Start every page with clean landmarks (<header>, <main>, <footer>), descriptive alt text for images, and labeled form controls.',
  }),
  ytVideo({
    id: 'vid-dig-word',
    title: 'Microsoft Word Tutorials',
    category: 'Digital Skills',
    subject: 'Word Processing',
    levelLabel: 'Beginner',
    duration: '22:34',
    instructor: 'Kevin Stratvert',
    videoId: 'Cw6a3b5QoAs',
    dateUploaded: '2026-12-06',
    description:
      'Practical guide to formatting academic assignments, CVs, headings, tables, page numbers, citations, and PDF exports cleanly in Microsoft Word.',
    keyTakeaways:
      'Use built-in Heading styles instead of manual font resizing so Microsoft Word can auto-generate clickable Tables of Contents and clean PDFs.',
  }),
  ytVideo({
    id: 'vid-dig-excel',
    title: 'Microsoft Excel Tutorials',
    category: 'Digital Skills',
    subject: 'Spreadsheets & Formulas',
    levelLabel: 'Beginner',
    duration: '16:17',
    instructor: 'Kevin Stratvert',
    videoId: 'LgXzzu68j7M',
    dateUploaded: '2026-12-08',
    description:
      'Learn spreadsheets from scratch: cell formatting, SUM/AVERAGE/IF formulas, sorting, filtering tables, and creating clear data charts in Excel.',
    keyTakeaways:
      'Begin every formula with =, keep raw data structured in named columns without merged cells, and use charts to reveal trends visually.',
  }),
  ytVideo({
    id: 'vid-dig-ppt',
    title: 'Microsoft PowerPoint Tutorials',
    category: 'Digital Skills',
    subject: 'Presentations & Slides',
    levelLabel: 'Beginner',
    duration: '20:28',
    instructor: 'Kevin Stratvert',
    videoId: 'l5Ij7nUy9UQ',
    dateUploaded: '2026-12-10',
    description:
      'Design clear, visually persuasive academic presentations using slide masters, concise bullet hierarchy, diagrams, charts, and presenter view.',
    keyTakeaways:
      'Limit each slide to one core message, pair short keywords with high-contrast visuals, and rehearse transitions using Presenter View.',
  }),
  ytVideo({
    id: 'vid-dig-design',
    title: 'Introduction to Graphic Design',
    category: 'Digital Skills',
    subject: 'Visual Communication',
    levelLabel: 'Beginner',
    duration: '1:03:05',
    instructor: 'Envato',
    videoId: 'GQS7wPujL2k',
    dateUploaded: '2026-12-12',
    description:
      'Master visual hierarchy, color contrast, typography pairing, alignment, whitespace, and layout balance for posters, decks, and digital media.',
    keyTakeaways:
      'Strong layouts guide the reader’s eye using size contrast, consistent grid alignment, two complementary fonts max, and generous whitespace.',
  }),
  ytVideo({
    id: 'vid-dig-literacy',
    title: 'Digital Literacy',
    category: 'Digital Skills',
    subject: 'Essential Computing Skills',
    levelLabel: 'Beginner',
    duration: '2:48',
    instructor: 'GCFLearnFree',
    videoId: 'Cu3R5it4cQs',
    dateUploaded: '2026-12-13',
    description:
      'Understand core computing literacy — operating systems, hardware vs. software, cloud files, safe online research, and digital productivity habits.',
    keyTakeaways:
      'Organize files in predictable folders, back up academic work to the cloud, and evaluate online sources before citing or downloading files.',
  }),
];

const EDUCATIONAL_PICTURES: LearningResource[] = [
  diagramPicture({
    id: 'pic-parts-of-computer',
    title: 'Parts of a Computer',
    category: 'Computer Science',
    subject: 'Computer Architecture',
    imagePath: '/assets/illustrations/parts-of-computer.svg',
    dateUploaded: '2026-12-02',
    description:
      'Labeled hardware diagram showing how the monitor, system unit (CPU/RAM/motherboard), keyboard, mouse, and external speakers connect together.',
    studyGuide:
      'Notice how user inputs travel from the keyboard and mouse into the system unit for processing, while the monitor and speakers present processed outputs.',
  }),
  diagramPicture({
    id: 'pic-hardware-software',
    title: 'Computer Hardware and Software',
    category: 'Computer Science',
    subject: 'Computing Systems',
    imagePath: '/assets/illustrations/hardware-software.svg',
    dateUploaded: '2026-12-03',
    description:
      'Visual comparison of physical hardware components (CPU, RAM, SSD, peripherals) vs. software layers (OS kernels and user applications).',
    studyGuide:
      'Hardware provides the physical circuitry and memory, while software gives step-by-step instructions. The operating system bridges applications to hardware.',
  }),
  diagramPicture({
    id: 'pic-input-output',
    title: 'Input and Output Devices',
    category: 'Computer Science',
    subject: 'Peripherals & Data Flow',
    imagePath: '/assets/illustrations/input-output-devices.svg',
    dateUploaded: '2026-12-04',
    description:
      'Side-by-side breakdown of input peripherals (keyboard, mouse, scanner, mic) feeding the CPU and output devices (display, printer, speakers).',
    studyGuide:
      'Some modern devices like touchscreens act as both input (touch sensors) and output (display panel) simultaneously.',
  }),
  diagramPicture({
    id: 'pic-networking-diagram',
    title: 'Computer Networking Diagram',
    category: 'Computer Science',
    subject: 'LAN & WAN Topology',
    imagePath: '/assets/illustrations/computer-networking.svg',
    dateUploaded: '2026-12-05',
    description:
      'Topology chart tracing how laptops, servers, and access points connect via a local switch and router through a firewall to the wider internet.',
    studyGuide:
      'Switches manage MAC-addressed traffic inside a local network (LAN), while routers use IP tables to move packets between distinct networks.',
  }),
  diagramPicture({
    id: 'pic-osi-model',
    title: 'OSI Model – Seven Layers',
    category: 'Computer Science',
    subject: 'Network Protocols',
    imagePath: '/assets/illustrations/osi-model.svg',
    dateUploaded: '2026-12-06',
    description:
      'Color-coded seven-layer OSI reference stack from Physical Layer 1 up through Data Link, Network, Transport, Session, Presentation, and Application.',
    studyGuide:
      'Remember each layer has a clear job: Physical moves signals, Data Link uses MAC frames, Network routes IP packets, Transport handles TCP/UDP ports, and Application serves HTTP/DNS.',
  }),
  diagramPicture({
    id: 'pic-database-structure',
    title: 'Database Structure',
    category: 'Computer Science',
    subject: 'Relational Tables & Keys',
    imagePath: '/assets/illustrations/database-structure.svg',
    dateUploaded: '2026-12-07',
    description:
      'Entity-relationship illustration showing Students, Courses, and Enrollments tables connected by Primary Keys (PK) and Foreign Keys (FK).',
    studyGuide:
      'A bridge table like Enrollments resolves many-to-many relationships cleanly without duplicating student names or course titles across records.',
  }),
  diagramPicture({
    id: 'pic-html-css-js',
    title: 'HTML, CSS and JavaScript',
    category: 'Digital Skills',
    subject: 'Web Technologies',
    imagePath: '/assets/illustrations/html-css-js.svg',
    dateUploaded: '2026-12-08',
    description:
      'Three-pillar front-end architecture diagram showing HTML structure, CSS styling rules, and JavaScript interactive logic uniting in the browser.',
    studyGuide:
      'Keeping structure, styling, and behavior clearly separated makes websites easier to debug, accessible to screen readers, and responsive across phones and laptops.',
  }),
  diagramPicture({
    id: 'pic-digestive-system',
    title: 'Human Digestive System',
    category: 'Science and Technology',
    subject: 'Human Anatomy',
    imagePath: '/assets/illustrations/human-digestive-system.svg',
    dateUploaded: '2026-12-09',
    description:
      'Anatomical pathway diagram tracing food digestion from the mouth and esophagus through the stomach, liver, pancreas, small intestine, and large intestine.',
    studyGuide:
      'Mechanical and chemical digestion starts in the mouth, proteins begin breaking down in the acidic stomach, and most nutrient absorption occurs in the small intestine.',
  }),
  diagramPicture({
    id: 'pic-respiratory-system',
    title: 'Human Respiratory System',
    category: 'Science and Technology',
    subject: 'Human Physiology',
    imagePath: '/assets/illustrations/human-respiratory-system.svg',
    dateUploaded: '2026-12-10',
    description:
      'Detailed diagram showing nasal passage, pharynx, larynx, trachea, bronchi, bronchioles, lungs, alveoli gas exchange, and the diaphragm.',
    studyGuide:
      'When the diaphragm contracts downward, chest volume increases and air rushes in to reach millions of thin-walled alveoli where O2 and CO2 exchange.',
  }),
  diagramPicture({
    id: 'pic-solar-system',
    title: 'Solar System',
    category: 'Science and Technology',
    subject: 'Astronomy & Planetary Science',
    imagePath: '/assets/illustrations/solar-system.svg',
    dateUploaded: '2026-12-10',
    description:
      'Ordered planetary orbit diagram displaying the Sun followed by the four inner rocky planets and the four outer gas and ice giants.',
    studyGuide:
      'Notice the transition from small rocky terrestrial planets (Mercury through Mars) past the Asteroid Belt to massive gas and ice giants (Jupiter through Neptune).',
  }),
  diagramPicture({
    id: 'pic-mathematical-shapes',
    title: 'Mathematical Shapes',
    category: 'Mathematics',
    subject: '2D & 3D Geometry',
    imagePath: '/assets/illustrations/mathematical-shapes.jpg',
    dateUploaded: '2026-12-11',
    description:
      'High-clarity visual reference sheet illustrating circles, triangles, quadrilaterals, regular polygons, spheres, cubes, cylinders, and cones.',
    studyGuide:
      'Compare 2D plane shapes (measured by perimeter and area) with 3D solids (measured by surface area and volume).',
  }),
  diagramPicture({
    id: 'pic-periodic-table',
    title: 'Periodic Table',
    category: 'Science and Technology',
    subject: 'Chemistry Reference',
    imagePath: '/assets/illustrations/periodic-table.svg',
    dateUploaded: '2026-12-11',
    description:
      'Color-coded Periodic Table of chemical groups highlighting alkali metals, transition metals, nonmetals, halogens, and noble gases.',
    studyGuide:
      'Elements in the same vertical column (group) share similar outer valence electron counts and therefore exhibit closely related chemical reactivity.',
  }),
  diagramPicture({
    id: 'pic-water-cycle',
    title: 'Water Cycle',
    category: 'Science and Technology',
    subject: 'Hydrology & Climate',
    imagePath: '/assets/illustrations/water-cycle.svg',
    dateUploaded: '2026-12-12',
    description:
      'Solar-driven hydrologic cycle showing evaporation, plant transpiration, atmospheric condensation into clouds, precipitation, and groundwater runoff.',
    studyGuide:
      'Solar heat drives evaporation from oceans and land; rising water vapor cools to condense around dust particles, returning fresh water via precipitation.',
  }),
  diagramPicture({
    id: 'pic-artificial-intelligence',
    title: 'Artificial Intelligence',
    category: 'Computer Science',
    subject: 'Machine Learning & Neural Nets',
    imagePath: '/assets/illustrations/artificial-intelligence.svg',
    dateUploaded: '2026-12-12',
    description:
      'Concept diagram connecting Artificial Intelligence, Machine Learning, Deep Learning, neural network layers, training data, and real-world predictions.',
    studyGuide:
      'Deep learning is a specialized subset of machine learning within AI where multi-layer neural networks learn hierarchical features directly from examples.',
  }),
  diagramPicture({
    id: 'pic-internet-communication',
    title: 'Internet and Communication',
    category: 'Digital Skills',
    subject: 'How the Web Works',
    imagePath: '/assets/illustrations/internet-communication.svg',
    dateUploaded: '2026-12-13',
    description:
      'Client-server communication diagram tracing DNS lookup, TLS-encrypted HTTPS request packets, cloud server response, and browser rendering.',
    studyGuide:
      'Before loading a website, your device translates the domain name into an IP address via DNS, establishes a TLS handshake, and requests page assets over HTTPS.',
  }),
  diagramPicture({
    id: 'pic-english-grammar-chart',
    title: 'Parts of Speech & English Grammar Chart',
    category: 'English Language',
    subject: 'Grammar Visual Reference',
    imagePath: '/assets/illustrations/english-grammar-chart.jpg',
    dateUploaded: '2026-12-13',
    description:
      'Quick-study illustrated grammar chart summarizing the eight core parts of speech with concise definitions and color-coded sentence examples.',
    studyGuide:
      'Use this visual reference when proofreading scholarship essays to ensure every sentence has a clear subject-verb core and accurate modifiers.',
  }),
];

export const DEMO_LEARNING_RESOURCES: LearningResource[] = ([
  {
    id: 'res-intro-cs',
    title: 'Introduction to Computer Science Curriculum',
    category: 'Computer Science',
    subject: 'Computer Science Curriculum',
    format: 'Course',
    levelLabel: 'Beginner',
    duration: '6h 20m',
    instructor: 'Prof. Kenji Takahashi',
    thumbnailUrl: '/assets/illustrations/parts-of-computer.svg',
    dateUploaded: '2026-12-01',
    isAvailable: true,
    description:
      'Structured computer science curriculum covering computational thinking, binary logic, algorithms, and problem solving for new undergraduates.',
    lessons: [
      {
        id: 'cs-1',
        title: 'Computational Thinking & Binary Foundations',
        duration: '30 min',
        type: 'reading',
        summary: 'How computers represent numbers, text, and instructions using binary logic.',
        content:
          'Every program begins by decomposing a large problem into clear, repeatable steps. In this module you learn how bits represent integers, characters, and boolean logic gates.',
      },
      {
        id: 'cs-2',
        title: 'Variables, Control Flow & Functions',
        duration: '45 min',
        type: 'reading',
        summary: 'Writing modular functions and clean conditional branches.',
        content:
          'Break repetitive logic into single-purpose functions with explicit inputs and outputs. Keep loops bounded and state mutations predictable.',
      },
      {
        id: 'cs-3',
        title: 'Arrays, Lists & Searching Algorithms',
        duration: '50 min',
        type: 'reading',
        summary: 'Comparing linear search and binary search on sorted collections.',
        content:
          'Linear search checks elements one by one in O(n) time, whereas binary search halves a sorted array each step to achieve O(log n) lookup performance.',
      },
      {
        id: 'cs-4',
        title: 'Introductory Problem Solving Quiz',
        duration: '25 min',
        type: 'quiz',
        summary: 'Check your understanding of algorithmic complexity and control flow.',
        content:
          'Review trace tables for simple sorting and searching routines, and verify edge-case handling for empty or single-element lists.',
      },
    ],
  },
  {
    id: 'res-scholarship-essay',
    title: 'Winning Scholarship Essays & Personal Statements',
    category: 'Scholarship Prep',
    subject: 'Scholarship Applications',
    format: 'Course',
    levelLabel: 'All Levels',
    duration: '2h 15m',
    instructor: 'Dr. Nadia Mensah',
    thumbnailUrl: '/assets/illustrations/english-grammar-chart.jpg',
    dateUploaded: '2026-12-02',
    isAvailable: true,
    description:
      'Step-by-step framework for structuring compelling personal statements, articulating SDG impact, and avoiding common scholarship application pitfalls.',
    lessons: [
      {
        id: 'essay-1',
        title: 'Understanding Reviewer Rubrics',
        duration: '25 min',
        type: 'reading',
        summary: 'How scholarship committees score leadership, clarity, and academic fit.',
        content:
          'Selection committees evaluate applications across four core dimensions: academic preparedness, clarity of purpose, community impact, and alignment with the award mission.',
      },
      {
        id: 'essay-2',
        title: 'The Situation-Action-Impact Narrative Arc',
        duration: '35 min',
        type: 'reading',
        summary: 'Drafting crisp 500-word essays with measurable community outcomes.',
        content:
          'Spend 20% describing the educational challenge, 50% detailing the actions you led, and 30% documenting measurable results and future goals.',
      },
      {
        id: 'essay-3',
        title: 'Editing & Submission Readiness Checklist',
        duration: '40 min',
        type: 'reading',
        summary: 'Verify transcript formatting, recommendation reminders, and portal checks.',
        content:
          'Confirm PDF naming conventions, check recommender submission timestamps 72 hours before the deadline, and export a final copy of every uploaded form.',
      },
    ],
  },
  {
    id: 'res-academic-writing',
    title: 'Academic Research & Citation Essentials',
    category: 'Academic Writing',
    subject: 'Research Methods',
    format: 'Reading',
    levelLabel: 'Intermediate',
    duration: '1h 20m',
    instructor: 'Dr. Elena Morales',
    thumbnailUrl: '/assets/illustrations/internet-communication.svg',
    dateUploaded: '2026-12-03',
    isAvailable: true,
    description:
      'Practical guide to literature synthesis, evaluating peer-reviewed sources, and structuring undergraduate research proposals.',
    lessons: [
      {
        id: 'write-1',
        title: 'Evaluating Primary vs. Secondary Sources',
        duration: '30 min',
        type: 'reading',
        summary: 'Assessing methodology rigor, sample size, and citation provenance.',
        content:
          'Distinguish empirical studies from review articles. Inspect methods sections for control groups and reproducible data transparency before citing findings.',
      },
      {
        id: 'write-2',
        title: 'Structuring a Crisp Literature Matrix',
        duration: '50 min',
        type: 'reading',
        summary: 'Synthesizing arguments across papers instead of summarizing one by one.',
        content:
          'Organize your literature review around themes and open research gaps rather than chronological author summaries.',
      },
    ],
  },
  {
    id: 'res-sdg4-video',
    title: 'SDG 4: Designing Inclusive Community Learning',
    category: 'SDG & Leadership',
    subject: 'Quality Education',
    format: 'Course',
    levelLabel: 'Beginner',
    duration: '55 min',
    instructor: 'Samuel Okafor',
    thumbnailUrl: '/assets/illustrations/internet-communication.svg',
    dateUploaded: '2026-12-04',
    isAvailable: true,
    description:
      'Structured seminar exploring UNESCO Quality Education targets, offline-first learning tools, and student-led peer mentorship programs.',
    lessons: [
      {
        id: 'sdg-1',
        title: 'Understanding UN SDG 4 Targets & Indicators',
        duration: '25 min',
        type: 'reading',
        summary: 'How equitable access, digital literacy, and teacher support intersect.',
        content:
          'UN Sustainable Development Goal 4 aims to ensure inclusive and equitable quality education and promote lifelong learning opportunities for all by 2030.',
      },
      {
        id: 'sdg-2',
        title: 'Launching a Campus Study Circle',
        duration: '30 min',
        type: 'reading',
        summary: 'Actionable playbook for peer-assisted scholarship and exam preparation.',
        content:
          'Establish weekly 60-minute study cohorts with clear agendas, shared open educational resources, and rotating peer facilitators.',
      },
    ],
  },
  {
    id: 'res-applied-calc',
    title: 'Linear Algebra & Calculus Bridge Workshop',
    category: 'Mathematics',
    subject: 'Higher Mathematics',
    format: 'Course',
    levelLabel: 'Intermediate',
    duration: '3h 10m',
    instructor: 'Prof. Claire Dubois',
    thumbnailUrl: '/assets/illustrations/mathematical-shapes.jpg',
    dateUploaded: '2026-12-05',
    isAvailable: true,
    description:
      'Visual intuition for vectors, matrices, eigenvalues, and multivariable derivatives tailored for incoming STEM undergraduates.',
    lessons: [
      {
        id: 'math-1',
        title: 'Vectors, Span & Linear Transformations',
        duration: '50 min',
        type: 'reading',
        summary: 'Seeing matrix multiplication as geometric space transformation.',
        content:
          'Every 2x2 matrix maps basis vectors i-hat and j-hat to new coordinates. Understanding linear combinations unlocks intuition for systems of equations.',
      },
      {
        id: 'math-2',
        title: 'Gradients & Optimization in Practice',
        duration: '65 min',
        type: 'reading',
        summary: 'Connecting partial derivatives to steepest ascent and model fitting.',
        content:
          'The gradient vector points in the direction of steepest function increase. Stepping opposite the gradient minimizes prediction error.',
      },
    ],
  },
  ...EDUCATIONAL_VIDEOS,
  ...EDUCATIONAL_PICTURES,
] as LearningResource[]).map(withResourceUuid);

export const DEMO_ANNOUNCEMENTS: Announcement[] = [
  {
    id: ANNOUNCEMENT_IDS['ann-1'],
    title: '2027 Zamfara & EduReach Merit Applications Open',
    summary: 'Apply for AA Yari Scholarship, Zamfara State Scholarship Scheme, and EduReach Merit Awards before deadlines.',
    publishedAt: '2 days ago',
    actionTab: 'scholarships',
  },
  {
    id: ANNOUNCEMENT_IDS['ann-2'],
    title: 'Introduction to Computer Science Course Live',
    summary: 'Start the beginner-friendly Computer Science module and track your lesson progress.',
    publishedAt: '5 days ago',
    actionTab: 'learning',
  },
];

export const DEMO_NOTIFICATIONS: StudentNotification[] = [
  {
    id: NOTIFICATION_IDS['notif-1'],
    title: 'Deadline Reminder: Zamfara State Scholarship Scheme',
    message: 'Applications close on Feb 28, 2027. Review your eligibility checklist early.',
    category: 'scholarship',
    read: false,
    timeLabel: '2h ago',
  },
  {
    id: NOTIFICATION_IDS['notif-2'],
    title: 'New Course Added: Introduction to Computer Science',
    message: 'Beginner lessons covering binary logic, control flow, and algorithms are ready.',
    category: 'learning',
    read: false,
    timeLabel: '1d ago',
  },
  {
    id: NOTIFICATION_IDS['notif-3'],
    title: 'EduReach Merit Scholarship Cycle',
    message: 'Prepare your SDG 4 personal statement using the Winning Scholarship Essays guide.',
    category: 'announcement',
    read: true,
    timeLabel: '3d ago',
  },
];
