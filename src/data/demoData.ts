import { Announcement, LearningResource, Scholarship, StudentNotification } from '../types/edureach';

export const DEMO_SCHOLARSHIPS: Scholarship[] = [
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
  },
  {
    id: 'sch-daad-research',
    initials: 'DA',
    title: 'DAAD Postgraduate Research Grant',
    provider: 'German Academic Exchange Network',
    category: 'Research',
    fundingType: 'Research Grant',
    amount: '€1,300 / month + Lab Grant',
    openingDate: '2026-08-15',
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
  },
];

export const DEMO_LEARNING_RESOURCES: LearningResource[] = [
  {
    id: 'res-intro-cs',
    title: 'Introduction to Computer Science',
    category: 'Computer Science',
    format: 'Course',
    levelLabel: 'Beginner',
    duration: '6h 20m',
    instructor: 'Prof. Kenji Takahashi',
    description:
      'Foundational computer science concepts covering computational thinking, binary logic, algorithms, and structured problem solving for new undergraduates.',
    lessons: [
      {
        id: 'cs-1',
        title: 'Computational Thinking & Binary Foundations',
        duration: '30 min',
        type: 'video',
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
        type: 'video',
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
    format: 'Course',
    levelLabel: 'All Levels',
    duration: '2h 15m',
    instructor: 'Dr. Nadia Mensah',
    description:
      'Step-by-step framework for structuring compelling personal statements, articulating SDG impact, and avoiding common scholarship application pitfalls.',
    lessons: [
      {
        id: 'essay-1',
        title: 'Understanding Reviewer Rubrics',
        duration: '25 min',
        type: 'video',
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
    format: 'Reading',
    levelLabel: 'Intermediate',
    duration: '1h 20m',
    instructor: 'Dr. Elena Morales',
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
    format: 'Video',
    levelLabel: 'Beginner',
    duration: '55 min',
    instructor: 'Samuel Okafor',
    description:
      'Video seminar exploring UNESCO Quality Education targets, offline-first learning tools, and student-led peer mentorship programs.',
    lessons: [
      {
        id: 'sdg-1',
        title: 'Understanding UN SDG 4 Targets & Indicators',
        duration: '25 min',
        type: 'video',
        summary: 'How equitable access, digital literacy, and teacher support intersect.',
        content:
          'UN Sustainable Development Goal 4 aims to ensure inclusive and equitable quality education and promote lifelong learning opportunities for all by 2030.',
      },
      {
        id: 'sdg-2',
        title: 'Launching a Campus Study Circle',
        duration: '30 min',
        type: 'video',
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
    format: 'Video',
    levelLabel: 'Intermediate',
    duration: '3h 10m',
    instructor: 'Prof. Claire Dubois',
    description:
      'Visual intuition for vectors, matrices, eigenvalues, and multivariable derivatives tailored for incoming STEM undergraduates.',
    lessons: [
      {
        id: 'math-1',
        title: 'Vectors, Span & Linear Transformations',
        duration: '50 min',
        type: 'video',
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
];

export const DEMO_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: '2027 Zamfara & EduReach Merit Applications Open',
    summary: 'Apply for AA Yari Scholarship, Zamfara State Scholarship Scheme, and EduReach Merit Awards before deadlines.',
    publishedAt: '2 days ago',
    actionTab: 'scholarships',
  },
  {
    id: 'ann-2',
    title: 'Introduction to Computer Science Course Live',
    summary: 'Start the beginner-friendly Computer Science module and track your lesson progress.',
    publishedAt: '5 days ago',
    actionTab: 'learning',
  },
];

export const DEMO_NOTIFICATIONS: StudentNotification[] = [
  {
    id: 'notif-1',
    title: 'Deadline Reminder: Zamfara State Scholarship Scheme',
    message: 'Applications close on Feb 28, 2027. Review your eligibility checklist early.',
    category: 'scholarship',
    read: false,
    timeLabel: '2h ago',
  },
  {
    id: 'notif-2',
    title: 'New Course Added: Introduction to Computer Science',
    message: 'Beginner lessons covering binary logic, control flow, and algorithms are ready.',
    category: 'learning',
    read: false,
    timeLabel: '1d ago',
  },
  {
    id: 'notif-3',
    title: 'EduReach Merit Scholarship Cycle',
    message: 'Prepare your SDG 4 personal statement using the Winning Scholarship Essays guide.',
    category: 'announcement',
    read: true,
    timeLabel: '3d ago',
  },
];
