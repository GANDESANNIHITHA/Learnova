// Test prep: US entrance, admission and placement tests, and which students each one is for.
// Shared by the app (Study tools › Test prep) and the tutor (server/syllabus.mjs), so a student is only shown,
// and only coached for, the tests that fit their grade or level.
// Facts were checked against each test's official site in December 2026 (CHECKED). Formats change, so the app
// always tells students to confirm on the official site. Where the official page could not be read, `confirm` says so.

export const CHECKED = 'December 2026'

export const TEST_GROUPS = [
  { id: 'secondary', label: 'Secondary school entrance', blurb: 'For students applying to private, Catholic or specialized middle and high schools.' },
  { id: 'undergrad', label: 'College admission and placement', blurb: 'For high school students applying to college, and students placed into college courses.' },
  { id: 'grad', label: 'Graduate, professional and career tests', blurb: "For college and master's students applying to graduate, law, business, medical or dental school, teaching credentials and some jobs." },
]

const grades = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String(from + i))
const ADULT = ['college', 'masters']

// grades: the current grades (K-12) the test is for. levels: the college levels it is for.
// forms: the version a student takes, by their current grade. sections: { name, size, topics, unscored }.
// dates: [test date, registration deadline] (yyyy-mm-dd); the app shows only those still ahead.
export const TESTS = [
  // ---------- Secondary school entrance ----------
  {
    id: 'isee', name: 'ISEE', full: 'Independent School Entrance Exam', group: 'secondary', status: 'active',
    match: [/\bISEE\b/i, /independent school entrance exam/i],
    who: 'Students applying to independent (private) schools for grades 2 to 12. Over 1,200 schools use it.',
    grades: grades(1, 11),
    forms: [
      { name: 'Primary Level 2', grades: ['1'], note: 'for entry to grade 2' },
      { name: 'Primary Level 3', grades: ['2'], note: 'for entry to grade 3' },
      { name: 'Primary Level 4', grades: ['3'], note: 'for entry to grade 4' },
      { name: 'Lower Level', grades: ['4', '5'], note: 'for entry to grades 5 and 6' },
      { name: 'Middle Level', grades: ['6', '7'], note: 'for entry to grades 7 and 8' },
      { name: 'Upper Level', grades: grades(8, 11), note: 'for entry to grades 9 to 12' },
    ],
    format: 'Online (at home or at a test center) or on paper, depending on where you test. Same questions and timing either way.',
    sections: [
      { name: 'Verbal Reasoning', size: 'Lower 34 questions, Middle/Upper 40 questions · 20 min', topics: ['Synonyms', 'Sentence completion'] },
      { name: 'Quantitative Reasoning', size: 'Lower 38, Middle/Upper 37 questions · 35 min', topics: ['Word problems', 'Number sense and algebra', 'Geometry and measurement', 'Data and probability', 'Quantitative comparisons (Middle/Upper)'] },
      { name: 'Reading Comprehension', size: 'Lower 25 questions · 25 min, Middle/Upper 36 · 35 min', topics: ['Main idea', 'Supporting details', 'Inference', 'Vocabulary in context', 'Organization and tone'] },
      { name: 'Mathematics Achievement', size: 'Lower 30 questions · 30 min, Middle/Upper 47 · 40 min', topics: ['Whole numbers, fractions and decimals', 'Algebra', 'Geometry', 'Measurement', 'Data analysis and probability'] },
      { name: 'Essay', size: '1 prompt · 30 min', topics: ['Planning and writing a clear, organized essay'], unscored: true },
    ],
    time: 'Lower Level 2 h 20 min; Middle and Upper 2 h 40 min (plus two breaks). Primary Levels about 1 hour, with Reading and Math (Primary 2 also has Auditory Comprehension).',
    scoring: 'Scaled score of 760–940 for each scored section, with percentile ranks and stanines (1–9) compared with other students applying to the same grade. No penalty for wrong answers. The essay is not scored; it is sent to schools.',
    when: 'Three testing seasons: Fall (Aug–Nov), Winter (Dec–Mar) and Spring/Summer (Apr–Jul). You can test once per season, up to three times a year.',
    tips: ['Answer every question: wrong answers cost nothing.', 'Practice the timing: Verbal Reasoning gives only about 30 seconds a question.', 'Plan your essay for 5 minutes before you write; schools read it closely.'],
    links: { official: 'https://www.admission.org/assessments/isee/about', practice: 'https://www.admission.org/assessments/isee/preparation', register: 'https://iseeonline.erblearn.org/' },
  },
  {
    id: 'ssat', name: 'SSAT', full: 'Secondary School Admission Test', group: 'secondary', status: 'active',
    match: [/\bSSAT\b/i, /secondary school admissions? test/i],
    who: 'Students applying to private schools, by the grade they are in now.',
    grades: grades(3, 11),
    forms: [
      { name: 'Elementary Level', grades: ['3', '4'], note: 'for students now in grades 3 and 4' },
      { name: 'Middle Level', grades: ['5', '6', '7'], note: 'for students now in grades 5 to 7' },
      { name: 'Upper Level', grades: grades(8, 11), note: 'for students now in grades 8 to 11' },
    ],
    format: 'On paper at a test site, at a Prometric test center (Middle/Upper), or SSAT at Home (Middle/Upper, US and Canada).',
    sections: [
      { name: 'Writing Sample', size: 'Middle/Upper 25 min (Elementary 15 min)', topics: ['Story or essay from a prompt'], unscored: true },
      { name: 'Quantitative', size: 'Middle/Upper 50 questions in two 30-min parts; Elementary 30 questions · 30 min', topics: ['Number concepts and operations', 'Algebra', 'Geometry and measurement', 'Data analysis and probability'] },
      { name: 'Reading', size: 'Middle/Upper 40 questions · 40 min; Elementary 28 · 30 min', topics: ['Main idea and details', 'Inference', 'Vocabulary in context', "Author's purpose and tone"] },
      { name: 'Verbal', size: 'Middle/Upper 60 questions · 30 min (30 synonyms, 30 analogies); Elementary 30 · 20 min', topics: ['Synonyms', 'Analogies'] },
      { name: 'Experimental', size: 'about 16 questions · 15 min', topics: ['Trial questions for future tests'], unscored: true },
    ],
    time: 'Middle and Upper 3 h 10 min; Elementary 2 h 5 min (with breaks).',
    scoring: 'Middle and Upper: +1 for a right answer, −¼ for a wrong one, 0 for a skipped one. Elementary: no penalty for wrong answers. You get scaled scores and percentiles; the writing sample and experimental section are not scored.',
    when: 'Many Saturday paper dates through the school year (Aug–Jul), plus Prometric and at-home dates. Middle/Upper students can take up to six Standard tests and one Flex test a year.',
    tips: ['Middle/Upper: skip a question unless you can rule out at least one answer, because wrong answers lose ¼ point.', 'Analogies: say the relationship as a sentence ("a puppy is a young dog"), then test each answer.', 'No calculator on the math sections: practice mental math.'],
    links: { official: 'https://www.admission.org/assessments/ssat/about-the-ssat', practice: 'https://www.admission.org/assessments/ssat/ssat-practice', register: 'https://portal.ssat.org/SAP/Tests/NewRegistration/' },
  },
  {
    id: 'hspt', name: 'HSPT', full: 'High School Placement Test', group: 'secondary', status: 'active',
    match: [/\bHSPT\b/i, /high school placement test/i],
    who: '8th graders applying to many Catholic high schools. You take it at the high school, usually in the fall or winter of 8th grade.',
    grades: ['8'],
    format: 'Multiple choice, usually on paper at the high school. No calculator.',
    sections: [
      { name: 'Verbal Skills', size: '60 questions · 16 min', topics: ['Synonyms and antonyms', 'Analogies', 'Logic', 'Verbal classification'] },
      { name: 'Quantitative Skills', size: '52 questions · 30 min', topics: ['Number series', 'Geometric comparisons', 'Non-geometric comparisons', 'Number manipulation'] },
      { name: 'Reading', size: '62 questions · 25 min', topics: ['Comprehension', 'Vocabulary'] },
      { name: 'Mathematics', size: '64 questions · 45 min', topics: ['Arithmetic', 'Fractions, decimals and percents', 'Basic algebra', 'Geometry', 'Problem solving'] },
      { name: 'Language', size: '60 questions · 25 min', topics: ['Punctuation and capitalization', 'Usage', 'Spelling', 'Composition'] },
    ],
    time: 'About 2½ hours for the 298 questions. Some schools add optional tests (such as Science, Mechanical Aptitude or Catholic Religion).',
    scoring: 'Schools receive your scores and percentile ranks and use them for admission, placement and scholarships.',
    when: 'Set by each high school, usually one Saturday between November and January of 8th grade. Register with the high school.',
    tips: ['Verbal Skills is very fast (about 16 seconds a question): practice timed sets.', 'Wrong answers are generally not taken off your score, so answer every question.', 'Ask the high school which optional tests it adds.'],
    links: { official: 'https://www.ststesting.com/' },
    confirm: "The publisher's HSPT page could not be read, so these section sizes come from widely used prep guides. Confirm with the high school you are applying to.",
  },
  {
    id: 'coop', name: 'COOP', full: 'Cooperative Admissions Examination', group: 'secondary', status: 'active',
    match: [/\bCOOP\b/, /cooperative admissions? exam/i],
    who: '8th graders applying to Catholic high schools that use it, mainly in northern New Jersey (the Archdiocese of Newark area). Check that your schools use the COOP.',
    grades: ['8'],
    format: 'Multiple choice, taken on one test day in the fall of 8th grade. No calculator.',
    sections: [
      { name: 'Sequences', topics: ['Patterns in numbers, letters and shapes'] },
      { name: 'Analogies', topics: ['Picture analogies', 'Relationships between things'] },
      { name: 'Quantitative Reasoning', topics: ['Number relationships', 'Visual math problems'] },
      { name: 'Verbal Reasoning', topics: ['Word meanings', 'Reasoning from words and context'] },
      { name: 'Reading and Language Arts', topics: ['Reading passages', 'Grammar, usage and spelling'] },
      { name: 'Mathematics', topics: ['Arithmetic', 'Algebra', 'Geometry', 'Word problems'] },
    ],
    time: 'About 2½ hours. Section lengths vary.',
    scoring: 'Schools receive your scores and use them for admission and placement.',
    when: 'Usually one day in October or November of 8th grade. Register through the high schools or diocese you are applying to.',
    tips: ['Ask the high school for the exact test date and registration deadline.', 'Practice pattern (sequence) and analogy questions: they feel different from schoolwork.'],
    links: { official: 'https://www.rcan.org/' },
    confirm: "The COOP's own website could not be reached, so this is a general guide. Confirm the sections and dates with the high school or diocese.",
  },
  {
    id: 'shsat', name: 'SHSAT', full: 'Specialized High Schools Admissions Test', group: 'secondary', status: 'active',
    match: [/\bSHSAT\b/i, /specialized high schools? admissions? test/i],
    who: 'New York City residents in 8th grade, or in 9th grade for the first time, applying to the eight Specialized High Schools (LaGuardia uses auditions instead).',
    grades: ['8', '9'],
    format: 'On a computer at your school or a weekend test site. From fall 2026 it is computer-adaptive: you must answer each question before moving on, and in Math (and stand-alone English questions) you cannot go back.',
    sections: [
      { name: 'English Language Arts', size: '50 questions (10 of them unscored trial questions)', topics: ['Revising and editing', 'Reading comprehension of literary and informational texts'] },
      { name: 'Mathematics', size: '50 questions (10 of them unscored trial questions)', topics: ['Word problems', 'Ratios, percents and proportions', 'Algebra', 'Geometry', 'Probability and statistics'] },
    ],
    time: '180 minutes in total. You choose which section to start with.',
    scoring: 'Your scaled English and Math scores are added into one composite score. Seats are offered in order of composite score and your school choices.',
    when: 'In the fall (around November). Register through MySchools with your school counselor.',
    tips: ['Because you cannot go back in Math, check each answer before moving on.', 'Use the four official practice tests on the NYC SHSAT portal to get used to the computer format.'],
    links: { official: 'https://www.schools.nyc.gov/learning/testing/specialized-high-school-admissions-test', practice: 'https://nycshsat.myassessmentsupport.com/practice-tests/', register: 'https://www.myschools.nyc/en/' },
  },

  // ---------- College admission and placement ----------
  {
    id: 'sat', name: 'SAT', full: 'SAT (digital)', group: 'undergrad', status: 'active',
    match: [/\bSAT\b(?! Subject)/],
    who: 'High school students applying to college, usually in grades 11 and 12.',
    grades: grades(9, 12),
    format: 'Digital, in the Bluebook app at a test center or at school. Adaptive by module: how you do in the first module sets whether the second is easier or harder. A calculator (including the built-in Desmos) is allowed in all of Math.',
    sections: [
      { name: 'Reading and Writing', size: '54 questions · 64 min (two 32-min modules)', topics: ['Information and Ideas', 'Craft and Structure', 'Expression of Ideas', 'Standard English Conventions'] },
      { name: 'Math', size: '44 questions · 70 min (two 35-min modules)', topics: ['Algebra', 'Advanced Math', 'Problem-Solving and Data Analysis', 'Geometry and Trigonometry'] },
    ],
    time: '2 hours 14 minutes, plus a 10-minute break.',
    scoring: 'Total 400–1600: Reading and Writing 200–800 plus Math 200–800. From spring 2027 there is also a separate Science Practices and Foundations score (65–95) that is not part of the total and is not sent to colleges.',
    when: 'Weekend tests several times a year, and SAT School Day at many schools.',
    dates: [['2027-03-06', '2027-02-19'], ['2027-05-01', '2027-04-16'], ['2027-06-05', '2027-05-21']],
    tips: ['Take full practice tests in Bluebook: they use the real adaptive format.', 'Reading and Writing passages are short (25–150 words): read the question first.', 'There is no penalty for wrong answers, so never leave a question blank.'],
    links: { official: 'https://satsuite.collegeboard.org/sat/whats-on-the-test', practice: 'https://satsuite.collegeboard.org/practice/practice-tests', register: 'https://satsuite.collegeboard.org/sat/dates-deadlines' },
  },
  {
    id: 'act', name: 'ACT', full: 'ACT', group: 'undergrad', status: 'active',
    match: [/\bACT\b(?! of\b)/],
    who: 'High school students applying to college. All US colleges accept it.',
    grades: grades(9, 12),
    format: 'On paper or online at a test center or school (not at home). Not adaptive. Science and Writing are optional add-ons.',
    sections: [
      { name: 'English', size: '50 questions · 35 min', topics: ['Punctuation, grammar and usage', 'Sentence structure', 'Organization and style', 'Revising and editing essays'] },
      { name: 'Math', size: '45 questions · 50 min (calculator allowed)', topics: ['Number and quantity', 'Algebra and functions', 'Geometry', 'Statistics and probability'] },
      { name: 'Reading', size: '36 questions · 40 min', topics: ['Key ideas and details', 'Craft and structure', 'Integrating information from several sources'] },
      { name: 'Science (optional)', size: '40 questions · 40 min', topics: ['Reading graphs and tables', 'Experiments and scientific investigation', 'Evaluating models and viewpoints', 'Biology, chemistry, Earth and space science'] },
      { name: 'Writing (optional)', size: '1 essay · 40 min', topics: ['Arguing a position on an issue'] },
    ],
    time: 'English, Math and Reading take 2 hours 5 minutes; Science adds 40 minutes and Writing another 40.',
    scoring: 'Composite score 1–36 from English, Math and Reading. Science and Writing are scored separately and do not change the composite. You can send your superscore.',
    when: 'Several Saturdays a year, plus school-day testing in many states.',
    dates: [['2027-02-27', '2027-01-22'], ['2027-04-10', null], ['2027-06-12', null], ['2027-07-10', null]],
    tips: ['Check whether your colleges want the optional Science or Writing sections before you register.', 'Math covers what you usually learn up to the start of grade 12: review Algebra II and geometry.', 'No penalty for wrong answers: answer every question.'],
    links: { official: 'https://www.act.org/content/act/en/products-and-services/the-act.html', practice: 'https://www.act.org/content/act/en/products-and-services/the-act/test-preparation/free-act-test-prep.html', register: 'https://my.act.org' },
  },
  {
    id: 'clt', name: 'CLT', full: 'Classic Learning Test', group: 'undergrad', status: 'active',
    match: [/\bCLT(10)?\b/, /classic learning test/i],
    who: 'High school students. The CLT is a college entrance exam accepted by over 400 colleges and the US military service academies; the CLT10 is a practice-style test for grades 9 and 10.',
    grades: grades(9, 12),
    forms: [
      { name: 'CLT10', grades: ['9', '10'], note: 'for grades 9 and 10' },
      { name: 'CLT', grades: ['11', '12'], note: 'for grades 11 and 12' },
    ],
    format: 'Online, at school or at home with remote proctoring (a laptop, desktop or tablet; not a phone).',
    sections: [
      { name: 'Verbal Reasoning', size: '40 min', topics: ['Reading classic and historical passages', 'Argument and evidence'] },
      { name: 'Grammar and Writing', size: '35 min', topics: ['Grammar and usage', 'Improving passages'] },
      { name: 'Quantitative Reasoning', size: '45 min', topics: ['Algebra', 'Geometry', 'Data and problem solving'] },
      { name: 'Essay (optional)', size: '30 min, at school only', topics: ['Writing an argument'] },
    ],
    time: '2 hours of testing, plus about 20 minutes of instructions.',
    scoring: 'Scores come from the number of right answers; there is no penalty for guessing.',
    when: 'Remote CLT dates about once a month; schools also give it on school days.',
    dates: [['2027-01-23', '2027-01-14'], ['2027-02-18', '2027-02-11'], ['2027-03-20', '2027-03-11'], ['2027-04-17', '2027-04-08'], ['2027-05-22', '2027-05-13'], ['2027-06-17', '2027-06-10']],
    tips: ['Passages come from classic authors: practice reading older writing slowly and carefully.', 'Check which of your colleges accept the CLT.'],
    links: { official: 'https://www.cltexam.com/tests/clt/', practice: 'https://www.cltexam.com/tests/practice-test/', register: 'https://www.cltexam.com/' },
  },
  {
    id: 'accuplacer', name: 'ACCUPLACER', full: 'ACCUPLACER placement tests', group: 'undergrad', status: 'active',
    match: [/\bACCUPLACER\b/i, /accuplacer/i],
    who: 'Students starting at a community college or 4-year college (and high school students in dual enrollment). It places you in the right courses; nobody passes or fails.',
    grades: ['11', '12'], levels: ['college'],
    format: 'On a computer at your college. Adaptive and untimed. All multiple choice except the WritePlacer essay.',
    sections: [
      { name: 'Reading', topics: ['Short and long passages', 'Paired passages'] },
      { name: 'Writing', topics: ['Revising and editing multi-paragraph text'] },
      { name: 'Arithmetic', topics: ['Whole numbers', 'Fractions', 'Decimals', 'Percent', 'Comparing numbers'] },
      { name: 'Quantitative Reasoning, Algebra and Statistics', topics: ['Ratios and proportions', 'Exponents', 'Linear equations and graphs', 'Probability', 'Descriptive statistics', 'Geometry'] },
      { name: 'Advanced Algebra and Functions', topics: ['Factoring', 'Quadratics', 'Functions', 'Polynomial, radical and rational equations', 'Exponents and logarithms', 'Trigonometry'] },
      { name: 'WritePlacer (essay)', topics: ['Writing a clear, organized essay'] },
    ],
    time: 'Untimed. Your college tells you which tests to take.',
    scoring: 'Your college uses the scores to choose your first math and English courses.',
    when: 'Whenever your college offers it. Ask the testing center.',
    tips: ['Take it seriously: a good score can let you skip non-credit courses and save money.', 'Use the free official sample questions before test day.'],
    links: { official: 'https://accuplacer.collegeboard.org/students', practice: 'https://accuplacer.collegeboard.org/students/prepare-for-accuplacer' },
  },
  {
    id: 'sat-subject', name: 'SAT Subject Tests', full: 'SAT Subject Tests', group: 'undergrad', status: 'retired',
    match: [/\bSAT Subject Tests?\b/i],
    who: 'Used to show strength in single subjects for college admission.',
    grades: grades(9, 12),
    retired: 'The College Board ended SAT Subject Tests in 2021 (in the US in January 2021, and worldwide after June 2021).',
    instead: 'To show strength in a subject, take AP courses and AP Exams, and do well in your school courses.',
    links: { official: 'https://apstudents.collegeboard.org/' },
  },
  {
    id: 'elpt', name: 'ELPT', full: 'SAT Subject Test in English Language Proficiency', group: 'undergrad', status: 'retired',
    match: [/\bELPT\b/i, /english language proficiency test/i],
    who: 'Was for students whose first language is not English.',
    grades: grades(9, 12),
    retired: 'The ELPT is no longer offered.',
    instead: 'Colleges that need proof of English usually accept the TOEFL, IELTS or Duolingo English Test, and some accept SAT or ACT scores. Check each college.',
    links: {},
  },

  // ---------- Graduate, professional and career ----------
  {
    id: 'gre', name: 'GRE', full: 'GRE General Test', group: 'grad', status: 'active',
    match: [/\bGRE\b/i, /graduate record exam/i],
    who: 'Students applying to graduate school (master\'s and PhD), and many business and law programs.',
    levels: ADULT,
    format: 'On a computer at home or at a test center, any day of the year. Verbal and Quantitative are adaptive by section; there is an on-screen calculator for Quantitative.',
    sections: [
      { name: 'Analytical Writing', size: '1 "Analyze an Issue" task · 30 min (always first)', topics: ['Taking a position', 'Supporting it with reasons and examples', 'Clear, organized writing'] },
      { name: 'Verbal Reasoning', size: '27 questions · 41 min (12 in 18 min, then 15 in 23 min)', topics: ['Reading comprehension', 'Text completion', 'Sentence equivalence', 'Vocabulary in context'] },
      { name: 'Quantitative Reasoning', size: '27 questions · 47 min (12 in 21 min, then 15 in 26 min)', topics: ['Arithmetic', 'Algebra', 'Geometry', 'Data analysis', 'Quantitative comparison'] },
    ],
    time: 'About 1 hour 58 minutes.',
    scoring: 'Verbal and Quantitative 130–170 each; Analytical Writing 0–6. Scores arrive 8–10 days after the test.',
    when: 'Year-round, at home or at a test center.',
    tips: ['Take the free official POWERPREP practice tests.', 'Learn words in context rather than long word lists.', 'Quantitative comparison: try simple numbers (0, 1, −1, fractions) to test each side.'],
    links: { official: 'https://www.ets.org/gre/test-takers/general-test/prepare/content.html', practice: 'https://www.ets.org/gre/test-takers/general-test/prepare/powerprep.html', register: 'https://www.ets.org/gre/test-takers/schedule.html' },
  },
  {
    id: 'gmat', name: 'GMAT', full: 'Graduate Management Admission Test', group: 'grad', status: 'active',
    match: [/\bGMAT\b/i, /graduate management admission test/i],
    who: 'Students applying to business school (MBA and business master\'s programs).',
    levels: ADULT,
    format: 'On a computer at a test center or online. Adaptive. You choose the order of the three sections, and can bookmark questions and change up to three answers per section.',
    sections: [
      { name: 'Quantitative Reasoning', size: '21 questions · 45 min', topics: ['Arithmetic', 'Algebra', 'Word problems (no geometry, no calculator)'] },
      { name: 'Verbal Reasoning', size: '23 questions · 45 min', topics: ['Reading comprehension', 'Critical reasoning'] },
      { name: 'Data Insights', size: '20 questions · 45 min', topics: ['Data sufficiency', 'Multi-source reasoning', 'Table analysis', 'Graphics interpretation', 'Two-part analysis'] },
    ],
    time: '2 hours 15 minutes (64 questions), with one optional 10-minute break.',
    scoring: 'Total 205–805; each section 60–90. You can send scores to 5 schools for free.',
    when: 'Year-round, at a test center or online.',
    tips: ['Data Insights is the only section with an on-screen calculator.', 'Practice choosing your section order: start where you are strongest or weakest, whichever keeps you calm.'],
    links: { official: 'https://www.gmac.com/gmat-other-assessments/about-the-gmat-focus-edition/exam-overview', practice: 'https://www.mba.com/exams/gmat-exam', register: 'https://www.mba.com/exams/gmat-exam/register' },
  },
  {
    id: 'lsat', name: 'LSAT', full: 'Law School Admission Test', group: 'grad', status: 'active',
    match: [/\bLSAT\b/i, /law school admission test/i],
    who: 'Students applying to law school (JD programs).',
    levels: ADULT,
    format: 'Multiple choice on a computer; from August 2026 almost everyone takes it at a test center. The separate LSAT Argumentative Writing is done online at home, any time from 8 days before your test date.',
    sections: [
      { name: 'Reading Comprehension', size: '1 section · 35 min (27 scored questions)', topics: ['Long, complex passages', 'Comparative reading', 'Main point, structure and inference'] },
      { name: 'Logical Reasoning', size: '2 sections · 35 min each (50 scored questions)', topics: ['Assumptions', 'Strengthen and weaken', 'Flaws in reasoning', 'Inference', 'Parallel reasoning'] },
      { name: 'Variable section', size: '1 section · 35 min', topics: ['Trial questions of either type'], unscored: true },
      { name: 'LSAT Argumentative Writing', size: '15 min planning + 35 min essay', topics: ['Taking a position on a debatable issue', 'Answering other perspectives'], unscored: true },
    ],
    time: 'Four 35-minute sections with a 10-minute break. Logic games (Analytical Reasoning) are no longer on the test. From August 2027 the trial questions move inside the scored sections (Reading 52 min, then two 45-minute Logical Reasoning sections).',
    scoring: '120–180. The writing sample is not scored, but it must be done before your score is released, and law schools read it.',
    when: 'Several test dates a year. Register with LSAC.',
    tips: ['Use the free official practice tests in LawHub.', 'Logical Reasoning is two-thirds of your score: practice it most.', 'For the August 2027 format, LawHub adds new-format practice tests from February 2027.'],
    links: { official: 'https://www.lsac.org/lsat', practice: 'https://app.lawhub.org/library/fulltests', register: 'https://www.lsac.org/lsat/register-lsat' },
  },
  {
    id: 'mcat', name: 'MCAT', full: 'Medical College Admission Test', group: 'grad', status: 'active',
    match: [/\bMCAT\b/i, /medical college admission test/i],
    who: 'Students applying to medical school (MD and DO), and some other health programs.',
    levels: ADULT,
    format: 'Multiple choice on a computer at a test center. Each section has unscored trial questions.',
    sections: [
      { name: 'Chemical and Physical Foundations of Biological Systems', size: '59 questions · 95 min', topics: ['General and organic chemistry', 'Physics', 'Biochemistry'] },
      { name: 'Critical Analysis and Reasoning Skills (CARS)', size: '53 questions · 90 min', topics: ['Humanities and social science passages', 'Reasoning beyond the text'] },
      { name: 'Biological and Biochemical Foundations of Living Systems', size: '59 questions · 95 min', topics: ['Biology', 'Biochemistry', 'Cells and organ systems'] },
      { name: 'Psychological, Social and Biological Foundations of Behavior', size: '59 questions · 95 min', topics: ['Psychology', 'Sociology', 'Biology of behavior'] },
    ],
    time: 'About 6 hours 15 minutes of testing; about 7½ hours with breaks.',
    scoring: 'Each section 118–132 (midpoint 125); total 472–528 (midpoint 500). Scores come 30–35 days after the test.',
    when: 'January to September each year. Register with the AAMC.',
    tips: ['Start with the AAMC content outline and the free resources in the MCAT Official Prep Hub.', 'Practice CARS passages every day: it improves slowly.'],
    links: { official: 'https://students-residents.aamc.org/choosing-medical-career/what-you-need-know-about-mcat-exam', practice: 'https://students-residents.aamc.org/prepare-mcat-exam/whats-mcat-exam', register: 'https://mcat.aamc.org/mrs' },
    confirm: 'Question counts and minutes are the long-standing format; the AAMC pages read did not list them, so check the AAMC MCAT Essentials before test day.',
  },
  {
    id: 'dat', name: 'DAT', full: 'Dental Admission Test', group: 'grad', status: 'active',
    match: [/\bDAT\b/, /dental admission test/i],
    who: 'Students applying to dental school.',
    levels: ADULT,
    format: 'On a computer at a Prometric test center. Apply 6–8 weeks before your test date; wait 60 days between attempts.',
    sections: [
      { name: 'Survey of the Natural Sciences', size: '100 questions', topics: ['Biology', 'General chemistry', 'Organic chemistry'] },
      { name: 'Perceptual Ability', size: '90 questions', topics: ['Keyholes', 'Top-front-end views', 'Angle ranking', 'Hole punching', 'Cube counting', 'Pattern folding'] },
      { name: 'Reading Comprehension', size: '50 questions', topics: ['Science passages'] },
      { name: 'Quantitative Reasoning', size: '40 questions', topics: ['Algebra', 'Data analysis and statistics', 'Probability', 'Word problems'] },
    ],
    time: 'About 4½ hours of testing; 5 hours 15 minutes in all.',
    scoring: 'The ADA brought in a new scoring system on March 1, 2025. See the DAT Guide for how scores are reported.',
    when: 'Year-round at Prometric centers.',
    tips: ['The organic chemistry specifications were updated in 2026: study from the new outline.', 'Use the free online sample test (your DENTPIN is the key code).'],
    links: { official: 'https://www.ada.org/en/education-careers/dental-admission-test', practice: 'https://www.ada.org/en/education-careers/dental-admission-test' },
  },
  {
    id: 'cbest', name: 'CBEST', full: 'California Basic Educational Skills Test', group: 'grad', status: 'active',
    match: [/\bCBEST\b/i, /california basic educational skills test/i],
    who: 'People working toward a California teaching or services credential who need to meet the basic skills requirement. Many no longer need it if they have a bachelor\'s degree.',
    levels: ADULT,
    format: 'On a computer at a Pearson VUE test center or online-proctored at home. Each section is taken and paid for separately.',
    sections: [
      { name: 'Reading', size: '50 questions · 1 h 30 min', topics: ['Critical analysis and evaluation', 'Comprehension and research'] },
      { name: 'Mathematics', size: '50 questions · 2 h (no calculator)', topics: ['Estimation, measurement and statistics', 'Computation and problem solving', 'Numerical and graphic relationships'] },
      { name: 'Writing', size: '2 essays · 1 h 30 min', topics: ['Analyzing a situation or statement', 'Writing about a personal experience'] },
    ],
    time: 'Reading 1 h 30 min, Mathematics 2 h, Writing 1 h 30 min (15 extra minutes for the tutorial).',
    scoring: '20–80 for each section. You pass with 41 in each, or a total of 123 or more with no section below 37. Results within 2 weeks.',
    when: 'By appointment, Monday to Saturday, or online in one-week windows each month.',
    tips: ['Check first whether your credential still needs the CBEST.', 'Use the three free official practice tests, one for each section.'],
    links: { official: 'https://www.ctcexams.nesinc.com/TestView.aspx?f=HTML_FRAG/CA_CBEST_TestPage.html', practice: 'https://www.ctcexams.nesinc.com/TestView.aspx?f=HTML_FRAG/CA_CBEST_PrepMaterials.html', more: 'https://www.ctc.ca.gov/credentials/leaflets/basic-skills-requirement-(cl-667)' },
  },
  {
    id: 'wtma', name: 'WTMA', full: 'Wiesen Test of Mechanical Aptitude', group: 'grad', status: 'active',
    match: [/\bWTMA\b/i, /wiesen test/i],
    who: 'A job test, not a school test: employers use it when hiring adults (18 and older) for mechanical jobs such as machine operators, mechanics, electricians and maintenance technicians.',
    levels: ADULT,
    format: 'Multiple choice with simple drawings, on paper or online, at the employer. Written at a 6th-grade reading level.',
    sections: [
      { name: 'Mechanical aptitude', size: '60 questions · 30 min', topics: ['Basic machines (levers, pulleys, gears)', 'Movement and gravity', 'Electricity', 'Heat', 'Physical properties of materials'] },
    ],
    time: '30 minutes.',
    scoring: 'Number right out of 60, compared with other job applicants as a percentile.',
    when: 'Given by the employer during hiring.',
    tips: ['Review how levers, pulleys and gears trade force for distance.', 'Each question takes about 30 seconds: do not get stuck on one drawing.'],
    links: { official: 'https://criteriacorp.com/solution/wtma.php', more: 'https://www.parinc.com/products/WTMA' },
  },
  {
    id: 'mat', name: 'MAT', full: 'Miller Analogies Test', group: 'grad', status: 'retired',
    match: [/\bMAT\b/, /miller analogies/i],
    who: 'Was used by some graduate programs.',
    levels: ADULT,
    retired: 'Pearson retired the Miller Analogies Test; the last test was in November 2023.',
    instead: 'Programs that used to accept the MAT now usually ask for the GRE, or no test. Check each program.',
    links: {},
  },
  {
    id: 'pcat', name: 'PCAT', full: 'Pharmacy College Admission Test', group: 'grad', status: 'retired',
    match: [/\bPCAT\b/i, /pharmacy college admission test/i],
    who: 'Was used by pharmacy schools.',
    levels: ADULT,
    retired: 'The PCAT was retired on January 10, 2024, and is no longer available (Pearson).',
    instead: 'Check each pharmacy school (PharmCAS lists their requirements); most do not ask for an admission test now.',
    links: { official: 'https://www.pearsonassessments.com/graduate-admissions/pcat/about.html' },
  },
  {
    id: 'vcat', name: 'VCAT', full: 'Veterinary College Admission Test', group: 'grad', status: 'retired',
    match: [/\bVCAT\b/i, /veterinary college admission test/i],
    who: 'Was used by veterinary schools.',
    levels: ADULT,
    retired: 'The VCAT is no longer given.',
    instead: 'Most US veterinary schools no longer require a test; a few ask for the GRE, and some accept the MCAT. Check each school.',
    links: { official: 'https://www.aavmc.org/' },
  },
]

// The tests a student can see and get coaching for: by current grade (K-12) or level (college, master's).
export function testsFor(levelId, grade) {
  return TESTS.filter((t) => (grade ? t.grades?.includes(String(grade)) : t.levels?.includes(levelId)))
}
// The version of the test this student would take, e.g. "Middle Level (for entry to grades 7 and 8)".
export function formFor(test, grade) {
  const f = test.forms?.find((x) => x.grades.includes(String(grade)))
  return f ? `${f.name} (${f.note})` : null
}
// Test dates still ahead, soonest first, as { date, deadline } (the deadline is null when it has passed or is unknown).
export function upcomingDates(test, today) {
  return (test.dates ?? []).filter(([d]) => d >= today).map(([date, deadline]) => ({ date, deadline: deadline && deadline >= today ? deadline : null }))
}
// The tests named in a question (by short name or full name).
export const testsNamed = (text) => (typeof text === 'string' ? TESTS.filter((t) => t.match.some((r) => r.test(text))) : [])
// True when the question names only tests that are not for this student (so the tutor refuses without asking the AI).
export function namesOtherTests(text, levelId, grade) {
  if (!levelId) return false
  const named = testsNamed(text)
  if (!named.length) return false
  const mine = new Set(testsFor(levelId, grade).map((t) => t.id))
  return !named.some((t) => mine.has(t.id))
}
// One line for the tutor's rules: the tests this student may prepare for.
export function testRules(levelId, grade) {
  if (!levelId) return ''
  const list = testsFor(levelId, grade)
  if (!list.length) return '\nAdmission and entrance test prep (such as the SAT, ISEE or MCAT) is not in this student\'s syllabus yet.'
  const form = (t) => t.forms?.find((f) => f.grades.includes(String(grade)))?.name
  const names = list.map((t) => `${t.name}${form(t) ? ` (${form(t)})` : ''}${t.status === 'retired' ? ' [no longer given]' : ''}`)
  return `
Admission and entrance test prep is part of this student's syllabus, for these tests only: ${names.join(', ')}.
For these tests, explain the format, teach the skills and topics they cover, and write practice questions in the style of the real test, at the right level. Facts about formats, dates and scores change: tell the student to confirm them on the test's official website. For a test marked [no longer given], say so and explain what students take instead.
Prep for any other admission test (for example a graduate test for a school student) is out of syllabus.`
}
// Quiz topics for one section, e.g. "SAT Math: Algebra, Advanced Math, …".
export const sectionTopic = (test, section) => `${section.name}: ${(section.topics ?? []).join(', ')}`.slice(0, 200)

// ---------- Study materials ----------
// Links checked in December 2026. cost: 'free', 'account' (free, but needs a free account) or 'paid'.
// skills: free practice of the skills a test covers (Khan Academy), not made by the test maker.
// forms: only for students taking that version of the test (see `forms` above).
const KHAN = {
  arithmetic: { label: 'Arithmetic', url: 'https://www.khanacademy.org/math/arithmetic' },
  grade6: { label: '6th grade math', url: 'https://www.khanacademy.org/math/cc-sixth-grade-math' },
  grade8: { label: '8th grade math', url: 'https://www.khanacademy.org/math/cc-eighth-grade-math' },
  preAlgebra: { label: 'Pre-algebra', url: 'https://www.khanacademy.org/math/pre-algebra' },
  algebra2: { label: 'Algebra 2', url: 'https://www.khanacademy.org/math/algebra2' },
  geometry: { label: 'High school geometry', url: 'https://www.khanacademy.org/math/geometry' },
  stats: { label: 'Statistics and probability', url: 'https://www.khanacademy.org/math/statistics-probability' },
  ela: { label: 'Reading and vocabulary practice (grades 3–10)', url: 'https://www.khanacademy.org/ela' },
  grammar: { label: 'Grammar', url: 'https://www.khanacademy.org/humanities/grammar' },
  biology: { label: 'Biology', url: 'https://www.khanacademy.org/science/biology' },
  chemistry: { label: 'Chemistry', url: 'https://www.khanacademy.org/science/chemistry' },
  organic: { label: 'Organic chemistry', url: 'https://www.khanacademy.org/science/organic-chemistry' },
  machines: { label: 'Work, energy and simple machines', url: 'https://www.khanacademy.org/science/physics/work-and-energy' },
}
const khan = (...keys) => keys.map((k) => ({ ...KHAN[k], cost: 'free', skills: true }))
const only = (forms, list) => list.map((r) => ({ ...r, forms }))
const PRIMARY = ['Primary Level 2', 'Primary Level 3', 'Primary Level 4']
const GRE_PREP = { label: 'GRE POWERPREP: 2 free official practice tests', url: 'https://www.ets.org/gre/test-takers/general-test/prepare/powerprep.html', cost: 'account' }

export const RESOURCES = {
  isee: [
    { label: 'ISEE test preparation: free online sample tests for every level', url: 'https://www.admission.org/assessments/isee/preparation', cost: 'free', note: 'Pick your level on the page.' },
    { label: 'What to Expect on the ISEE: Lower Level guide (PDF)', url: 'https://cdn.erblearn.org/www/20210712_ERB_ISEE_What_To_Expect_Guide_Lower-Level.pdf', cost: 'free', forms: ['Lower Level'] },
    { label: 'What to Expect on the ISEE: Middle Level guide (PDF)', url: 'https://cdn.erblearn.org/www/20210712_ERB_ISEE_What_to_Expect_Guide_Middle-Level.pdf', cost: 'free', forms: ['Middle Level'] },
    { label: 'What to Expect on the ISEE: Upper Level guide (PDF)', url: 'https://cdn.erblearn.org/www/20210712_ERB_ISEE_What_to_Expect_Guide_Upper-Level.pdf', cost: 'free', forms: ['Upper Level'] },
    ...only(PRIMARY, khan('arithmetic', 'ela')),
    ...only(['Lower Level', 'Middle Level'], khan('grade6', 'preAlgebra', 'ela')),
    ...only(['Upper Level'], khan('grade8', 'geometry', 'ela')),
  ],
  ssat: [
    { label: 'SSAT Elementary study guide for Grade 3 (PDF)', url: 'https://5232910.fs1.hubspotusercontent-na1.net/hubfs/5232910/website_files/ssat/tog/2023TOG%20ElementaryGrade3.pdf', cost: 'free', forms: ['Elementary Level'] },
    { label: 'SSAT Elementary study guide for Grade 4 (PDF)', url: 'https://5232910.fs1.hubspotusercontent-na1.net/hubfs/5232910/website_files/ssat/tog/2023TOG%20ElementaryGrade4.pdf', cost: 'free', forms: ['Elementary Level'] },
    { label: 'SSAT Mini-Practice Test (30 questions)', url: 'https://portal.ssat.org/SAP/Practice#/dashboard', cost: 'account', note: 'Sign in with a free SSAT family account.' },
    { label: 'Official SSAT guide books and online practice', url: 'https://www.admission.org/assessments/ssat/ssat-practice', cost: 'paid', note: 'Free with an SSAT fee waiver.', forms: ['Middle Level', 'Upper Level'] },
    ...only(['Elementary Level'], khan('arithmetic', 'ela')),
    ...only(['Middle Level'], khan('grade6', 'preAlgebra', 'ela')),
    ...only(['Upper Level'], khan('grade8', 'geometry', 'ela')),
  ],
  hspt: khan('preAlgebra', 'grade8', 'ela', 'grammar'),
  coop: khan('preAlgebra', 'grade8', 'ela', 'grammar'),
  shsat: [
    { label: 'NYC SHSAT practice tests: four Grade 8 tests and Grade 9 forms, online and printable', url: 'https://nycshsat.myassessmentsupport.com/practice-tests/', cost: 'free' },
    { label: 'NYC Guide to the SHSAT for 2027 admissions (PDF)', url: 'https://pwsblobprd.schools.nyc/prd-pws/docs/default-source/default-document-library/nyc-guide-to-the-shsat-for-2027-admissions3fd494198373477d9445875f399cd8ab.pdf?sfvrsn=3ba7d3cf_2', cost: 'free' },
    { label: 'Student Readiness Tool: try the computer test tools', url: 'https://srt.testnav.com/ny-shsat/ny-shsat-srt.html', cost: 'free' },
    { label: 'Sample technology-enhanced questions (PDF)', url: 'https://pwsblobprd.schools.nyc/prd-pws/docs/default-source/default-document-library/tei-screenshots-for-doe-final-w-logo-01-31-25.pdf?sfvrsn=e993bec8_2', cost: 'free' },
    ...khan('grade8', 'ela', 'grammar'),
  ],
  sat: [
    { label: 'Full-length adaptive practice tests in Bluebook', url: 'https://satsuite.collegeboard.org/practice/practice-tests/bluebook', cost: 'free', note: 'Scored, with explanations in My Practice.' },
    { label: 'Official SAT Prep on Khan Academy', url: 'https://www.khanacademy.org/digital-sat', cost: 'free', note: 'Made with the College Board.' },
    { label: 'Paper practice tests and answer explanations (PDF downloads)', url: 'https://satsuite.collegeboard.org/practice/practice-tests/paper', cost: 'free' },
    ...khan('algebra2', 'geometry', 'stats', 'grammar'),
  ],
  act: [
    { label: 'Four free official full-length ACT practice tests (online or paper)', url: 'https://www.act.org/content/act/en/products-and-services/the-act/test-preparation/free-act-test-prep.html', cost: 'free' },
    { label: 'ACT Practice Test 1 with answer key (PDF)', url: 'https://www.act.org/content/dam/act/unsecured/documents/Preparing-for-the-ACT.pdf', cost: 'free' },
    { label: 'ACT QuizMe: practice questions by section', url: 'https://quizme.act.org/', cost: 'free' },
    { label: 'ACT math formulas to know (PDF)', url: 'https://www.act.org/content/dam/act/unsecured/documents/act-math-formulas.pdf', cost: 'free', note: 'No formula sheet is given on test day.' },
    ...khan('algebra2', 'geometry', 'stats', 'grammar'),
  ],
  clt: [
    { label: 'Official CLT and CLT10 practice tests', url: 'https://www.cltexam.com/tests/practice-test/', cost: 'account', note: 'Free with a CLT account.' },
    ...khan('algebra2', 'geometry', 'grammar'),
  ],
  accuplacer: [
    { label: 'ACCUPLACER sample questions for every test', url: 'https://accuplacer.collegeboard.org/students/prepare-for-accuplacer/practice-download', cost: 'free' },
    { label: 'Arithmetic sample questions (PDF)', url: 'https://accuplacer.collegeboard.org/accuplacer/pdf/next-generation-sample-questions-arithmetic.pdf', cost: 'free' },
    { label: 'Quantitative Reasoning, Algebra and Statistics sample questions (PDF)', url: 'https://accuplacer.collegeboard.org/accuplacer/pdf/next-generation-sample-questions-quantitative-reasoning.pdf', cost: 'free' },
    { label: 'Advanced Algebra and Functions sample questions (PDF)', url: 'https://accuplacer.collegeboard.org/accuplacer/pdf/next-generation-sample-questions-advanced-algebra-and-functions.pdf', cost: 'free' },
    { label: 'Reading sample questions (PDF)', url: 'https://accuplacer.collegeboard.org/accuplacer/pdf/next-generation-sample-questions-reading.pdf', cost: 'free' },
    { label: 'Writing sample questions (PDF)', url: 'https://accuplacer.collegeboard.org/accuplacer/pdf/next-generation-sample-questions-writing.pdf', cost: 'free' },
    { label: 'WritePlacer sample essays with scores (PDF)', url: 'https://accuplacer.collegeboard.org/accuplacer/pdf/accuplacer-writeplacer-sample-essays.pdf', cost: 'free' },
    ...khan('arithmetic', 'preAlgebra', 'algebra2'),
  ],
  'sat-subject': [
    { label: 'AP Students: courses and exams', url: 'https://apstudents.collegeboard.org/', cost: 'free' },
    { label: 'Past AP free-response questions', url: 'https://apcentral.collegeboard.org/courses/past-exam-questions', cost: 'free' },
  ],
  elpt: [
    { label: 'TOEFL iBT test preparation (free practice test and sets)', url: 'https://www.ets.org/toefl/test-takers/ibt/prepare.html', cost: 'free' },
    { label: 'IELTS sample test questions', url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions', cost: 'free' },
    { label: 'How to prepare for the Duolingo English Test (free practice test)', url: 'https://blog.englishtest.duolingo.com/duolingo-english-test-readiness/', cost: 'free' },
  ],
  gre: [
    GRE_PREP,
    { label: 'GRE Math Review (PDF)', url: 'https://www.ets.org/pdfs/gre/gre-math-review.pdf', cost: 'free' },
    { label: 'GRE Mini Quiz', url: 'https://www.ets.org/gre/gre-mini-quiz.html', cost: 'free' },
    { label: 'All official GRE prep', url: 'https://www.ets.org/gre/test-takers/general-test/prepare.html', cost: 'free', note: 'Some products are paid.' },
    ...khan('stats', 'geometry'),
  ],
  gmat: [
    { label: 'GMAT Official Starter Kit + Practice Exams 1 & 2', url: 'https://www.mba.com/exam-prep/gmat-official-starter-kit-practice-exams-1-and-2-free', cost: 'account', note: 'Free with an mba.com account.' },
    ...khan('stats'),
  ],
  lsat: [
    { label: 'Official LSAT PrepTests in LawHub', url: 'https://app.lawhub.org/library/fulltests', cost: 'account', note: 'Free with an LSAC account; LawHub Advantage (paid) adds more.' },
    { label: 'LSAC: how to prepare', url: 'https://www.lsac.org/lsat/prepare', cost: 'free' },
    { label: 'About LSAT Argumentative Writing', url: 'https://www.lsac.org/lsat/about/lsat-argumentative-writing', cost: 'free' },
  ],
  mcat: [
    { label: 'AAMC free resources: Practice Exam One, unscored sample test and more', url: 'https://students-residents.aamc.org/prepare-mcat-exam/free-planning-and-study-resources', cost: 'account', note: 'Free with an AAMC account.' },
    { label: 'MCAT content outline', url: 'https://students-residents.aamc.org/prepare-mcat-exam/whats-mcat-exam-pdf-outline', cost: 'free' },
    { label: 'MCAT Sample Question Guide', url: 'https://students-residents.aamc.org/prepare-mcat-exam/mcat-sample-question-guide', cost: 'free' },
    { label: 'Khan Academy MCAT collection (videos and review questions)', url: 'https://www.khanacademy.org/test-prep/mcat', cost: 'free', skills: true },
  ],
  dat: [
    { label: '2027 DAT Candidate Guide (PDF)', url: 'https://www.ada.org/-/media/project/ada-organization/ada/ada-org/files/education/2027_dat_candidate_guide.pdf?rev=4a4fbaee03704f908ba8b8b8727ad859&hash=47F3F0BB45183001F97F9694317DF583', cost: 'free' },
    { label: 'New organic chemistry test specifications (PDF)', url: 'https://www.ada.org/-/media/project/ada-organization/ada/ada-org/files/education/new_organic_chemistry_examinationspecifications.pdf?rev=20c910b0fb384bad88aa9b5fd3333fb4&hash=FF75E21BEC3598F9166BA1A95F2980C1', cost: 'free' },
    { label: 'DAT page: free online sample test and practice tests', url: 'https://www.ada.org/en/education-careers/dental-admission-test', cost: 'free', note: 'The sample test uses your DENTPIN as the key code; full practice tests are paid.' },
    ...khan('biology', 'chemistry', 'organic'),
  ],
  cbest: [
    { label: 'CBEST Reading practice test (PDF)', url: 'https://www.ctcexams.nesinc.com/content/docs/CBEST_OPT_Reading.pdf', cost: 'free' },
    { label: 'CBEST Mathematics practice test (PDF)', url: 'https://www.ctcexams.nesinc.com/content/docs/CBEST_OPT_Math.pdf', cost: 'free' },
    { label: 'CBEST Writing practice test (PDF)', url: 'https://www.ctcexams.nesinc.com/content/docs/CBEST_OPT_Writing.pdf', cost: 'free' },
    { label: 'CBEST test specifications (PDF)', url: 'https://www.ctcexams.nesinc.com/content/docs/CBESTUpdatedTestSpecs.pdf', cost: 'free' },
    ...khan('arithmetic', 'grammar'),
  ],
  wtma: [
    { label: 'WTMA overview with a sample question (PDF)', url: 'https://www.criteriacorp.com/files/Criteria-Overview-WTMA.pdf', cost: 'free' },
    ...khan('machines'),
  ],
  mat: [GRE_PREP],
  pcat: [{ label: 'PharmCAS school directory: each pharmacy school\'s requirements', url: 'https://www.pharmcas.org/school-directory', cost: 'free' }],
  vcat: [GRE_PREP],
}
// Some tests have no free official practice online; the app says so above the links.
export const NO_OFFICIAL_PRACTICE = {
  hspt: 'The HSPT publisher does not post free practice online. Ask the high school for sample questions; meanwhile, practice the skills below.',
  coop: 'There is no free official COOP practice online. Ask the high school or diocese for sample questions; meanwhile, practice the skills below.',
}
// The study materials for this student: those for their version of the test, official ones first.
export function resourcesFor(test, grade) {
  const form = test.forms?.find((f) => f.grades.includes(String(grade)))?.name
  return (RESOURCES[test.id] ?? []).filter((r) => !r.forms || (form && r.forms.includes(form)))
}
