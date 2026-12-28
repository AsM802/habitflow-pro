// Private 8-Month Master Study & Revision Command Center data (server-only, gated by owner email)
const MASTER_PLAN_EMAIL = 'agnives46@gmail.com';

const MISTAKE_SUBJECTS = [
  'BNS / BNSS / BSA',
  'Constitution & Polity',
  'IT / RTI / Cyber',
  'Psychology & Health',
  'Kerala Hist / Geo',
  'India & World Hist / Geo',
  'Economics & Civics',
  'Arts, Culture & Sports',
  'Science & Computer',
  'Maths / Reasoning',
  'English / Malayalam',
  'Current Affairs',
  'Special Acts (Forest/Excise/SBCID/CAPF/CRPF)'
];

const MASTER_PLAN_DATA = {
  eyebrow: 'KERALA PSC & UNIFORMED SERVICES COMMAND CENTER',
  title: '8-Month Master Study & Revision Tracker',
  subtitle: 'Dec 31, 2026 – Aug 31, 2027 • Armed Police SI Mains + Degree Prelims + Special Forces',
  coreStrategy: 'Keep wake-up (8:00 AM), meals, physio (1:30–2:30 PM), and sleep (12:00 AM) locked across all 8 months. Until Jan 23, 2027, prioritize SI Mains while building Degree Prelims from zero. From Jan 25 onward, pivot fully to Degree Prelims + Big 3 Anchors + Special Rotation with built-in daily, weekly, monthly, and spaced repetition.',
  planStartDate: '2026-12-31',
  planEndDate: '2027-08-31',
  totalDailyStudyHours: 8.33,
  milestones: [
    { id: 'si_mains', label: 'SI Mains Exam', date: '2027-01-23', display: 'Jan 23, 2027' },
    { id: 'phase2_start', label: 'Phase 2 Pivot', date: '2027-01-25', display: 'Jan 25, 2027' },
    { id: 'phase3_start', label: 'PYQ Pass', date: '2027-05-01', display: 'May 1, 2027' },
    { id: 'plan_end', label: 'Mock Polish End', date: '2027-08-31', display: 'Aug 31, 2027' }
  ],
  weekdayRotation: {
    0: 'Weekly Review',
    1: 'Forest',
    2: 'SBCID',
    3: 'CAPF',
    4: 'Excise',
    5: 'Forest + SBCID',
    6: 'CRPF'
  },
  mistakeSubjects: MISTAKE_SUBJECTS,
  // startMin / endMin = minutes since midnight in local time for live "NOW" tracking
  dailyRoutine: [
    { id: 'dr_wakeup', time: '8:00 AM', startMin: 480, endMin: 495, studyHours: 0, block: 'Wake Up', action: 'Water + freshen up (no phone scrolling)', category: 'health' },
    { id: 'dr_warmup', time: '8:15 – 8:35 AM', startMin: 495, endMin: 515, studyHours: 0.33, block: 'Morning Warm-Up', action: "Active recall of yesterday's notes without looking (20m)", category: 'revision' },
    { id: 'dr_breakfast', time: '8:35 – 9:05 AM', startMin: 515, endMin: 545, studyHours: 0, block: 'Breakfast', action: 'Healthy meal & hydration', category: 'health' },
    { id: 'dr_block1', time: '9:05 – 12:05 PM', startMin: 545, endMin: 725, studyHours: 3.0, block: 'Deep Study Block 1 (3.0h)', action: 'Core study session', preJan23: 'SI Mains (BNS, BNSS, BSA, IT/RTI, Const, Psych)', postJan25: 'Core Degree Prelims class & notes', category: 'study' },
    { id: 'dr_lunch', time: '12:05 – 12:45 PM', startMin: 725, endMin: 765, studyHours: 0, block: 'Lunch', action: 'Full meal', category: 'health' },
    { id: 'dr_rest', time: '12:45 – 1:30 PM', startMin: 765, endMin: 810, studyHours: 0, block: 'Rest / Reset', action: 'Optional post-lunch rest / power nap (max 20–30m)', category: 'rest' },
    { id: 'dr_physio', time: '1:30 – 2:30 PM', startMin: 810, endMin: 870, studyHours: 0, physioHours: 1.0, block: 'Physio / Rehab (1.0h)', action: 'Daily physiotherapy / recovery session', category: 'health' },
    { id: 'dr_reset2', time: '2:30 – 3:00 PM', startMin: 870, endMin: 900, studyHours: 0, block: 'Reset', action: 'Shower / snack / desk ready', category: 'rest' },
    { id: 'dr_block2', time: '3:00 – 4:30 PM', startMin: 900, endMin: 990, studyHours: 1.5, block: 'Core Drill Block 2 (1.5h)', action: 'Timed practice & drills', preJan23: 'SI Mains MCQs (statement/matching) + Maths/Eng/Mal', postJan25: 'Big 3 Anchors (45m Maths + 30m Eng + 15m Mal)', category: 'study' },
    { id: 'dr_tea', time: '4:30 – 5:00 PM', startMin: 990, endMin: 1020, studyHours: 0, block: 'Evening Tea / Snack', action: 'Break & light snack', category: 'rest' },
    { id: 'dr_block3', time: '5:00 – 6:00 PM', startMin: 1020, endMin: 1080, studyHours: 1.0, block: 'Block 3 (1.0h)', action: 'Secondary study session', preJan23: 'Degree Prelims from 0 (1 beginner topic/day)', postJan25: '2nd Prelims subject class & notes', category: 'study' },
    { id: 'dr_special', time: '6:00 – 6:45 PM', startMin: 1080, endMin: 1125, studyHours: 0.75, block: 'Special Rotation (45m)', action: 'Mon: Forest | Tue: SBCID | Wed: CAPF | Thu: Excise | Fri: Forest+SBCID | Sat: CRPF | Sun: Review', isRotation: true, category: 'special' },
    { id: 'dr_walk', time: '6:45 – 7:45 PM', startMin: 1125, endMin: 1185, studyHours: 0, block: 'Free Time / Walk', action: 'Protect energy & mental freshness', category: 'rest' },
    { id: 'dr_dinner', time: '7:45 – 8:30 PM', startMin: 1185, endMin: 1230, studyHours: 0, block: 'Dinner', action: 'Dinner', category: 'health' },
    { id: 'dr_recall', time: '8:30 – 9:45 PM', startMin: 1230, endMin: 1305, studyHours: 1.25, block: 'Active Recall (1.25h)', action: 'Close notes & recall key sections/dates; update Mistake Notebook', category: 'revision' },
    { id: 'dr_wrap', time: '9:45 – 10:15 PM', startMin: 1305, endMin: 1335, studyHours: 0.5, block: 'Night Wrap-Up (30m)', action: "15m scan of today's notes + 15m Kerala/India Current Affairs", category: 'revision' },
    { id: 'dr_winddown', time: '10:15 – 12:00 AM', startMin: 1335, endMin: 1440, studyHours: 0, block: 'Wind Down', action: 'No heavy study; chill & prep books for tomorrow', category: 'rest' },
    { id: 'dr_sleep', time: '12:00 AM', startMin: 0, endMin: 480, studyHours: 0, block: 'Sleep (8.0h)', action: 'Lights out until 8:00 AM', category: 'health' }
  ],
  revisionLayers: [
    {
      layer: '1. Daily Revision',
      when: '8:15 AM & 9:45 PM',
      method: "Active recall of yesterday's notes (no peeking) + night scan of today's notes & 2–3 missed Maths/grammar rules."
    },
    {
      layer: '2. Weekly Revision',
      when: 'Every Sunday',
      method: "Zero new topics. Re-read all 6 days of your notes, solve 50–100 MCQs on that week's topics, update Mistake Notebook."
    },
    {
      layer: '3. Monthly Review',
      when: 'Last 2 Days of Month',
      method: "Day 1: Re-read entire month's notes + Mistake Notebook. Day 2: Full 100-mark cumulative mock test."
    },
    {
      layer: '4. Spaced Repetition',
      when: 'Day 1 → 3 → 7 → 30',
      method: 'Learn on Day 1 → 10m recall on Day 3 → Sunday MCQ review on Day 7 → Monthly cumulative scan on Day 30. (Auto-queued for you in Daily view!)'
    }
  ],
  phases: [
    {
      id: 'phase1',
      shortTitle: 'Phase 1',
      title: 'Phase 1: SI Mains Sprint + Gentle Prelims Start (Dec 31 – Jan 23, 2027)',
      subtitle: 'Prioritize Armed Police SI Mains (Jan 23, 2027) while building Degree Prelims foundations slowly from zero.',
      startDate: '2026-12-31',
      endDate: '2027-01-23',
      columns: ['Day & Date', 'SI Mains Priority (Jan 23)', 'Degree Prelims (From 0)', 'Special Rotation'],
      groups: [
        {
          label: 'Week 1 — Law Foundations & Kerala Basics (Dec 31 – Jan 7)',
          items: [
            { id: 'p1_d1', date: 'D1 — Dec 31 (Thu)', isoDate: '2026-12-31', startDate: '2026-12-31', endDate: '2026-12-31', col1: 'BNSS Sec 2–42 (Definitions, Officers, Arrest)', col2: 'Kerala Map (14 Districts, Borders, Sea)', col3: 'Excise: Abkari Act', type: 'normal' },
            { id: 'p1_d2', date: 'D2 — Jan 1 (Fri)', isoDate: '2027-01-01', startDate: '2027-01-01', endDate: '2027-01-01', col1: 'BNSS Sec 43–80 (Medical, Summons, Warrants)', col2: 'Kerala Geo (High/Mid/Lowland)', col3: 'Forest + SBCID', type: 'normal' },
            { id: 'p1_d3', date: 'D3 — Jan 2 (Sat)', isoDate: '2027-01-02', startDate: '2027-01-02', endDate: '2027-01-02', col1: 'BNSS Sec 81–105 (Proclamation, Attachment)', col2: 'Kerala Rivers (East vs. West-flowing)', col3: 'CRPF: Maths/Reas.', type: 'normal' },
            { id: 'p1_d4', date: 'D4 — Jan 3 (Sun)', isoDate: '2027-01-03', startDate: '2027-01-03', endDate: '2027-01-03', col1: 'BNS: Offences vs. Human Body', col2: 'Kerala Hist: Arrival of Europeans', col3: 'Weekly Review', type: 'sunday' },
            { id: 'p1_d5', date: 'D5 — Jan 4 (Mon)', isoDate: '2027-01-04', startDate: '2027-01-04', endDate: '2027-01-04', col1: 'BNS: Women & Child (Sec 63–99)', col2: 'Kerala Hist: British & Early Revolts', col3: 'Forest: Wildlife Act', type: 'normal' },
            { id: 'p1_d6', date: 'D6 — Jan 5 (Tue)', isoDate: '2027-01-05', startDate: '2027-01-05', endDate: '2027-01-05', col1: 'BNS: Property & Public Tranquility', col2: 'Kerala Hist: Travancore Basics', col3: 'SBCID: SC/ST Act', type: 'normal' },
            { id: 'p1_d7', date: 'D7 — Jan 6 (Wed)', isoDate: '2027-01-06', startDate: '2027-01-06', endDate: '2027-01-06', col1: 'BSA: Admissibility & Electronic Evidence', col2: 'Kerala Hist: Social Reformers', col3: 'CAPF: Polity/Sec.', type: 'normal' },
            { id: 'p1_d8', date: 'D8 — Jan 7 (Thu)', isoDate: '2027-01-07', startDate: '2027-01-07', endDate: '2027-01-07', col1: 'REVIEW #1: Re-read Wk 1 BNSS/BNS/BSA + MCQs', col2: 'Re-read D1–D7 Kerala notes only', col3: 'Excise: NDPS Act', type: 'review' }
          ]
        },
        {
          label: 'Week 2 — Constitution, IT/RTI & Psychology (Jan 8 – Jan 15)',
          items: [
            { id: 'p1_d9', date: 'D9 — Jan 8 (Fri)', isoDate: '2027-01-08', startDate: '2027-01-08', endDate: '2027-01-08', col1: 'IT Act 2000 & Cyber + RTI Act 2005', col2: 'Const: Assembly, Sources & Preamble', col3: 'Forest + SBCID', type: 'normal' },
            { id: 'p1_d10', date: 'D10 — Jan 9 (Sat)', isoDate: '2027-01-09', startDate: '2027-01-09', endDate: '2027-01-09', col1: 'Psychology Unit 1: Approaches of Behaviour', col2: 'Const: Citizenship & Art 12–22', col3: 'CRPF: GK/Eng', type: 'normal' },
            { id: 'p1_d11', date: 'D11 — Jan 10 (Sun)', isoDate: '2027-01-10', startDate: '2027-01-10', endDate: '2027-01-10', col1: 'Psychology Unit 2: Cognitive Process', col2: 'Const: Art 23–35 & 5 Writs', col3: 'Weekly Review', type: 'sunday' },
            { id: 'p1_d12', date: 'D12 — Jan 11 (Mon)', isoDate: '2027-01-11', startDate: '2027-01-11', endDate: '2027-01-11', col1: 'Psychology Unit 3: Individual Differences', col2: 'Const: DPSP & Fundamental Duties', col3: 'Forest: Conserv. Act', type: 'normal' },
            { id: 'p1_d13', date: 'D13 — Jan 12 (Tue)', isoDate: '2027-01-12', startDate: '2027-01-12', endDate: '2027-01-12', col1: 'Psychology Unit 4: Social Dimensions', col2: 'Const: Union Govt (Pres, PM, Parl.)', col3: 'SBCID: Human Rights', type: 'normal' },
            { id: 'p1_d14', date: 'D14 — Jan 13 (Wed)', isoDate: '2027-01-13', startDate: '2027-01-13', endDate: '2027-01-13', col1: 'Psychology Unit 5: Developmental + Full Recap', col2: 'Const: State Govt & Courts', col3: 'CAPF: Essay/Comp.', type: 'normal' },
            { id: 'p1_d15', date: 'D15 — Jan 14 (Thu)', isoDate: '2027-01-14', startDate: '2027-01-14', endDate: '2027-01-14', col1: 'Life Science & Public Health (Diseases/Vitamins)', col2: 'Const: Amendments (42,44,52,73,74,86,101)', col3: 'Excise: COTPA 2003', type: 'normal' },
            { id: 'p1_d16', date: 'D16 — Jan 15 (Fri)', isoDate: '2027-01-15', startDate: '2027-01-15', endDate: '2027-01-15', col1: 'REVIEW #2: Mains Mock Test 1 (100M) + Log', col2: 'Re-read D9–D15 Constitution notes', col3: 'Forest + SBCID', type: 'review', isMock: true, mockLabel: 'SI Mains Mock Test 1' }
          ]
        },
        {
          label: 'Week 3 — Mocks, India Geo Basics & Final Sprint (Jan 16 – Jan 23)',
          items: [
            { id: 'p1_d17', date: 'D17 — Jan 16 (Sat)', isoDate: '2027-01-16', startDate: '2027-01-16', endDate: '2027-01-16', col1: 'Kerala Governance + Fix Mock 1 weak areas', col2: 'India Geo: Map, States/UTs & Borders', col3: 'CRPF: Maths/Reas.', type: 'normal' },
            { id: 'p1_d18', date: 'D18 — Jan 17 (Sun)', isoDate: '2027-01-17', startDate: '2027-01-17', endDate: '2027-01-17', col1: 'Mains Mock Test 2 (100M) + Error Log', col2: 'India Geo: Himalayas & Great Plains', col3: 'Weekly Review', type: 'sunday', isMock: true, mockLabel: 'SI Mains Mock Test 2' },
            { id: 'p1_d19', date: 'D19 — Jan 18 (Mon)', isoDate: '2027-01-18', startDate: '2027-01-18', endDate: '2027-01-18', col1: 'Revise Constitution + Amendments + Writs', col2: 'India Geo: Plateau & Major Rivers', col3: 'Forest: Biodiversity', type: 'normal' },
            { id: 'p1_d20', date: 'D20 — Jan 19 (Tue)', isoDate: '2027-01-19', startDate: '2027-01-19', endDate: '2027-01-19', col1: 'Mains Mock Test 3 (100M) + Error Log', col2: 'India Geo: Soils & Climate (Monsoon)', col3: 'SBCID: Cyber/IT', type: 'normal', isMock: true, mockLabel: 'SI Mains Mock Test 3' },
            { id: 'p1_d21', date: 'D21 — Jan 20 (Wed)', isoDate: '2027-01-20', startDate: '2027-01-20', endDate: '2027-01-20', col1: 'Rapid Law Section Scan (BNS/BNSS/BSA/IT/RTI)', col2: 'Arithmetic: Simp, Fractions & % basics', col3: 'CAPF: Security CA', type: 'normal' },
            { id: 'p1_d22', date: 'D22 — Jan 21 (Thu)', isoDate: '2027-01-21', startDate: '2027-01-21', endDate: '2027-01-21', col1: 'FINAL: Psych + Health + Weak spots only', col2: 'Light skim of D1–D21 short notes', col3: 'Light Act scan', type: 'normal' },
            { id: 'p1_d23', date: 'D23 — Jan 22 (Fri)', isoDate: '2027-01-22', startDate: '2027-01-22', endDate: '2027-01-22', col1: 'REST: Light formula/section glance only', col2: 'Zero Prelims — pack ID, admit card, pens', col3: 'Zero Special', type: 'review' },
            { id: 'p1_exam', date: 'Jan 23 (Sat)', isoDate: '2027-01-23', startDate: '2027-01-23', endDate: '2027-01-23', col1: 'EXAM DAY: Kerala PSC Armed Police SI Mains | Rest completely on Jan 24 before Phase 2', col2: '', col3: '', type: 'exam', spanAll: true }
          ]
        }
      ]
    },
    {
      id: 'phase2',
      shortTitle: 'Phase 2',
      title: 'Phase 2: Full Prelims Foundation Pass (Jan 25 – Apr 30, 2027)',
      subtitle: 'Every day runs your Big 3 Daily Anchors (45m Arithmetic/Reasoning + 30m English + 15m Malayalam) plus 45m Special Rotation. Sundays are strictly for Weekly Review + 100 MCQs.',
      startDate: '2027-01-25',
      endDate: '2027-04-30',
      columns: ['Week & Dates', 'Core Prelims Classes & Notes', 'Big 3 Maths / Reas. Focus'],
      groups: [
        {
          label: 'February 2027 — History & Geography Core',
          items: [
            { id: 'p2_wk4', date: 'Wk 4 (Jan 25–31)', startDate: '2027-01-25', endDate: '2027-01-31', col1: 'Complete Kerala History (Aikya Kerala, post-1956, full depth)', col2: 'Percentages & Profit/Loss', type: 'normal' },
            { id: 'p2_wk5', date: 'Wk 5 (Feb 1–7)', startDate: '2027-02-01', endDate: '2027-02-07', col1: 'Indian History: Ancient & Medieval overview + 1857 Revolt', col2: 'Simple & Compound Interest', type: 'normal' },
            { id: 'p2_wk6', date: 'Wk 6 (Feb 8–14)', startDate: '2027-02-08', endDate: '2027-02-14', col1: 'Indian History: INC, Swadeshi, Gandhi, Freedom Struggle & Post-1947', col2: 'Ratio & Proportion', type: 'normal' },
            { id: 'p2_wk7', date: 'Wk 7 (Feb 15–21)', startDate: '2027-02-15', endDate: '2027-02-21', col1: 'World History: Major Revolutions, World Wars & UNO', col2: 'Time & Work', type: 'normal' },
            { id: 'p2_wk8', date: 'Wk 8 (Feb 22–26)', startDate: '2027-02-22', endDate: '2027-02-26', col1: 'Geography: India (Crops/Minerals/Transport), Kerala Wildlife & World Geo basics', col2: 'Mixed Week 4–7 Drill', type: 'normal' },
            { id: 'p2_rev1', date: 'Feb 27–28', startDate: '2027-02-27', endDate: '2027-02-28', col1: 'MONTHLY CUMULATIVE REVIEW #1: Day 1: Feb notes + Mistake Notebook | Day 2: 100-Mark Mock (History + Geo + Big 3)', col2: '', type: 'review', spanAll: true, isMock: true, mockLabel: 'Monthly Cumulative Mock #1 (Feb)' }
          ]
        },
        {
          label: 'March 2027 — Arts, Culture, Sports, Economics & Civics',
          items: [
            { id: 'p2_wk9', date: 'Wk 9 (Mar 1–7)', startDate: '2027-03-01', endDate: '2027-03-07', col1: 'Arts & Literature: Malayalam movements, authors, pen names, Jnanpith winners', col2: 'Time, Speed & Distance', type: 'normal' },
            { id: 'p2_wk10', date: 'Wk 10 (Mar 8–14)', startDate: '2027-03-08', endDate: '2027-03-14', col1: 'Culture & Sports: Kerala art forms, festivals, major awards, Olympics & institutions', col2: 'Average & Ages', type: 'normal' },
            { id: 'p2_wk11', date: 'Wk 11 (Mar 15–21)', startDate: '2027-03-15', endDate: '2027-03-21', col1: 'Economics: National Income, Plans, NITI Aayog, RBI, Monetary Policy & Banking', col2: 'Number Series & Coding', type: 'normal' },
            { id: 'p2_wk12', date: 'Wk 12 (Mar 22–29)', startDate: '2027-03-22', endDate: '2027-03-29', col1: 'Economics: Budget, Fiscal Policy, GST + Civics: Bureaucracy, E-Gov, Lokpal, HR', col2: 'Blood Relations & Directions', type: 'normal' },
            { id: 'p2_rev2', date: 'Mar 30–31', startDate: '2027-03-30', endDate: '2027-03-31', col1: 'MONTHLY CUMULATIVE REVIEW #2: Day 1: Mar notes + Mistake Notebook | Day 2: 100-Mark Mock (Jan–Mar syllabus)', col2: '', type: 'review', spanAll: true, isMock: true, mockLabel: 'Monthly Cumulative Mock #2 (Mar)' }
          ]
        },
        {
          label: 'April 2027 — Constitution, Science & Tech, Computer',
          items: [
            { id: 'p2_wk13', date: 'Wk 13 (Apr 1–7)', startDate: '2027-04-01', endDate: '2027-04-07', col1: 'Indian Constitution: Full depth (Art 12–51A, Writs, Amendments, PRIs, Bodies)', col2: 'Clock, Calendar & Odd One Out', type: 'normal' },
            { id: 'p2_wk14', date: 'Wk 14 (Apr 8–14)', startDate: '2027-04-08', endDate: '2027-04-14', col1: 'Life Science & Public Health: Body systems, Vitamins, Communicable & Lifestyle diseases', col2: 'Syllogism & Analogy', type: 'normal' },
            { id: 'p2_wk15', date: 'Wk 15 (Apr 15–21)', startDate: '2027-04-15', endDate: '2027-04-21', col1: 'Science & Tech: ISRO, DRDO, Physics/Chemistry basics, Environment & Western Ghats', col2: 'Mixed Arithmetic Speed Drill', type: 'normal' },
            { id: 'p2_wk16', date: 'Wk 16 (Apr 22–28)', startDate: '2027-04-22', endDate: '2027-04-28', col1: 'Basics of Computer: Hardware/OS, MS Office, Networks (LAN/WAN/MAN), Cyber laws', col2: 'Eng/Mal Full Grammar Recap', type: 'normal' },
            { id: 'p2_rev3', date: 'Apr 29–30', startDate: '2027-04-29', endDate: '2027-04-30', col1: 'MONTHLY CUMULATIVE REVIEW #3: Day 1: Apr notes + Full Mistake Notebook | Day 2: First Full-Syllabus 100M Mock', col2: '', type: 'review', spanAll: true, isMock: true, mockLabel: 'First Full-Syllabus Mock #3 (Apr)' }
          ]
        }
      ]
    },
    {
      id: 'phase3',
      shortTitle: 'Phase 3',
      title: 'Phase 3: Consolidation, PYQs & Special-Exam Depth (May 1 – Jun 30, 2027)',
      subtitle: 'Second revision pass with topic-wise PYQs, section comparison sheets, and deep special-exam focus.',
      startDate: '2027-05-01',
      endDate: '2027-06-30',
      columns: ['Week & Dates', '2nd Revision Pass & PYQ Drills', 'Special-Exam Focus'],
      groups: [
        {
          label: 'May – June 2027 — 2nd Pass & Special Acts',
          items: [
            { id: 'p3_wk17', date: 'Wk 17 (May 1–7)', startDate: '2027-05-01', endDate: '2027-05-07', col1: '2nd Pass: Kerala, India & World History + topic-wise PYQs', col2: 'Deepen Forest Acts', type: 'normal' },
            { id: 'p3_wk18', date: 'Wk 18 (May 8–14)', startDate: '2027-05-08', endDate: '2027-05-14', col1: '2nd Pass: Geography + Constitution + topic-wise PYQs', col2: 'Deepen Excise (Abkari/NDPS)', type: 'normal' },
            { id: 'p3_wk19', date: 'Wk 19 (May 15–21)', startDate: '2027-05-15', endDate: '2027-05-21', col1: '2nd Pass: Economics + Civics + topic-wise PYQs', col2: 'Deepen SBCID (SC/ST & Rights)', type: 'normal' },
            { id: 'p3_wk20', date: 'Wk 20 (May 22–29)', startDate: '2027-05-22', endDate: '2027-05-29', col1: '2nd Pass: Arts, Literature, Culture & Sports + PYQs', col2: 'CAPF Paper II Essay/Argument', type: 'normal' },
            { id: 'p3_rev1', date: 'May 30–31', startDate: '2027-05-30', endDate: '2027-05-31', col1: 'Cumulative Test + Mistake Notebook Purge: 1-page weak-area summary sheet per subject', col2: '', type: 'review', spanAll: true, isMock: true, mockLabel: 'May Cumulative Test' },
            { id: 'p3_wk21', date: 'Wk 21 (Jun 1–7)', startDate: '2027-06-01', endDate: '2027-06-07', col1: '2nd Pass: Science & Tech, Public Health, Computer + statement MCQs', col2: 'CRPF timed Aptitude set', type: 'normal' },
            { id: 'p3_wk22', date: 'Wk 22 (Jun 8–14)', startDate: '2027-06-08', endDate: '2027-06-14', col1: 'Big 3 Speed Week: 20 Maths Qs in <25m + Eng/Mal PYQs', col2: 'Special-Topic MCQs', type: 'normal' },
            { id: 'p3_wk23', date: 'Wk 23 (Jun 15–21)', startDate: '2027-06-15', endDate: '2027-06-21', col1: 'Section Comparison Sheet: Penalties, bailability & powers across all Acts', col2: 'BNS/BNSS/Forest/Abkari/SC-ST', type: 'normal' },
            { id: 'p3_wk24', date: 'Wk 24 (Jun 22–28)', startDate: '2027-06-22', endDate: '2027-06-28', col1: 'Mixed PYQ Marathon: Last 5 yrs Degree Prelims & Mains papers (timed)', col2: 'Review all Special notes', type: 'normal' },
            { id: 'p3_rev2', date: 'Jun 29–30', startDate: '2027-06-29', endDate: '2027-06-30', col1: 'Cumulative Mock Test + Error Log Review', col2: '', type: 'review', spanAll: true, isMock: true, mockLabel: 'June Cumulative Mock' }
          ]
        }
      ]
    },
    {
      id: 'phase4',
      shortTitle: 'Phase 4',
      title: 'Phase 4: Full Mock Mode & Final Polish (Jul 1 – Aug 31, 2027)',
      subtitle: 'Full 100-mark mocks, strict error analysis, Current Affairs sweep, cheat sheets, and final backup.',
      startDate: '2027-07-01',
      endDate: '2027-08-31',
      columns: ['Week & Dates', 'Full Mock Schedule & Revision Target', 'Current Affairs & Special Wrap'],
      groups: [
        {
          label: 'July – August 2027 — Mock Marathon & Final Maintenance',
          items: [
            { id: 'p4_wk25', date: 'Wk 25 (Jul 1–7)', startDate: '2027-07-01', endDate: '2027-07-07', col1: '2 Full 100-Mark Mocks + strict error analysis', col2: 'Current Affairs (Jan–Mar 2027)', type: 'normal', isMock: true, mockLabel: 'Wk 25 Full Mock' },
            { id: 'p4_wk26', date: 'Wk 26 (Jul 8–14)', startDate: '2027-07-08', endDate: '2027-07-14', col1: '2 Full 100-Mark Mocks + weak-subject patches', col2: 'Current Affairs (Apr–Jun 2027)', type: 'normal', isMock: true, mockLabel: 'Wk 26 Full Mock' },
            { id: 'p4_wk27', date: 'Wk 27 (Jul 15–21)', startDate: '2027-07-15', endDate: '2027-07-21', col1: '3 Full 100-Mark Mocks + Big 3 accuracy polish', col2: 'Revision of missed MCQs', type: 'normal', isMock: true, mockLabel: 'Wk 27 Full Mock' },
            { id: 'p4_wk28', date: 'Wk 28 (Jul 22–31)', startDate: '2027-07-22', endDate: '2027-07-31', col1: '3 Full 100-Mark Mocks + rapid act-section check', col2: '2026 Current Affairs recap', type: 'normal', isMock: true, mockLabel: 'Wk 28 Full Mock' },
            { id: 'p4_wk29', date: 'Wk 29 (Aug 1–7)', startDate: '2027-08-01', endDate: '2027-08-07', col1: '2 Full Mocks + 1-page cheat sheets per subject', col2: 'Formula/Date/Article sheets', type: 'normal', isMock: true, mockLabel: 'Wk 29 Full Mock' },
            { id: 'p4_wk30', date: 'Wk 30 (Aug 8–14)', startDate: '2027-08-08', endDate: '2027-08-14', col1: '2 Full Mocks + CAPF / CRPF weak-topic polish', col2: 'Current Affairs (Jul–Aug 2027)', type: 'normal', isMock: true, mockLabel: 'Wk 30 Full Mock' },
            { id: 'p4_wk31', date: 'Wk 31 (Aug 15–21)', startDate: '2027-08-15', endDate: '2027-08-21', col1: 'Final Mistake Notebook pass (zero new topics)', col2: 'Only fix repeated slips', type: 'normal' },
            { id: 'p4_wk32', date: 'Wk 32 (Aug 22–31)', startDate: '2027-08-22', endDate: '2027-08-31', col1: 'Export/backup course PDFs & notes before access ends; switch to light maintenance until exam dates drop.', col2: '', type: 'review', spanAll: true }
          ]
        }
      ]
    }
  ]
};

function isMasterPlanOwner(user) {
  return !!(user && typeof user.email === 'string' && user.email.trim().toLowerCase() === MASTER_PLAN_EMAIL);
}

module.exports = { MASTER_PLAN_EMAIL, MASTER_PLAN_DATA, isMasterPlanOwner };
