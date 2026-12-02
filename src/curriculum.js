// Mirrors the outline in the Tutor Agent system message.
export const LEVELS = [
  { id: 'elem', label: 'Elementary (K-5)', subjects: ['English', 'Math', 'Science', 'Social studies'],
    starters: ['Explain fractions with a pizza example', 'Why do we have day and night?'] },
  { id: 'middle', label: 'Middle school (6-8)', subjects: ['English', 'Math', 'Science', 'Social studies', 'Computer science'],
    starters: ['What is the grade 8 math syllabus?', 'Explain how cells work'] },
  { id: 'high', label: 'High school (9-12)', subjects: ['Algebra', 'Geometry', 'Calculus', 'Biology', 'Chemistry', 'Physics', 'US History'],
    starters: ["Explain Newton's second law", 'How should I prepare for the SAT math section?'] },
  { id: 'college', label: "Associate / Bachelor's", subjects: ['Computer Science', 'Engineering', 'Business', 'Health sciences', 'Humanities'],
    starters: ['Explain binary search with code', 'What is supply and demand?'] },
  { id: 'masters', label: "Master's", subjects: ['MS Computer Science', 'MS Data Science', 'MS Engineering', 'MBA', 'MPH'],
    starters: ['Explain the CAP theorem with an example', 'Explain the bias-variance trade-off'] },
]

// Usual topics per subject. The planner fills these in and students can edit them.
const SCHOOL = {
  English: ['Reading', 'Grammar', 'Vocabulary', 'Writing'], Math: ['Number operations', 'Fractions', 'Geometry', 'Measurement', 'Word problems'],
  Science: ['Living things', 'Matter', 'Energy', 'Earth and space'], 'Social studies': ['Geography', 'History', 'Government', 'Economics'],
}
export const TOPICS = {
  elem: SCHOOL,
  middle: { ...SCHOOL, Math: ['Ratios', 'Integers', 'Expressions and equations', 'Geometry', 'Statistics'], 'Computer science': ['Algorithms', 'Programming basics', 'Data', 'Internet safety'] },
  high: {
    Algebra: ['Linear equations', 'Systems of equations', 'Polynomials', 'Quadratics', 'Functions'],
    Geometry: ['Lines and angles', 'Triangles', 'Circles', 'Area and volume', 'Proofs'],
    Calculus: ['Limits', 'Derivatives', 'Applications of derivatives', 'Integrals', 'Applications of integrals'],
    Biology: ['Cells', 'Genetics', 'Evolution', 'Ecology', 'Human body'],
    Chemistry: ['Atomic structure', 'Bonding', 'Reactions', 'Stoichiometry', 'Acids and bases'],
    Physics: ['Motion', 'Forces', 'Energy', 'Waves', 'Electricity'],
    'US History': ['Colonial era', 'Revolution', 'Civil War', 'World wars', 'Modern America'],
  },
  college: {
    'Computer Science': ['Programming', 'Data structures', 'Algorithms', 'Operating systems', 'Databases'],
    Engineering: ['Calculus', 'Physics', 'Statics', 'Circuits', 'Materials'], Business: ['Accounting', 'Marketing', 'Finance', 'Management', 'Economics'],
    'Health sciences': ['Anatomy', 'Physiology', 'Nutrition', 'Public health'], Humanities: ['Literature', 'Philosophy', 'History', 'Writing'],
  },
  masters: {
    'MS Computer Science': ['Advanced algorithms', 'Distributed systems', 'Machine learning', 'Computer architecture'],
    'MS Data Science': ['Statistics', 'Machine learning', 'Data engineering', 'Visualization'],
    'MS Engineering': ['Advanced mathematics', 'Modelling and simulation', 'Design', 'Research methods'],
    MBA: ['Finance', 'Marketing', 'Strategy', 'Operations', 'Leadership'], MPH: ['Epidemiology', 'Biostatistics', 'Health policy', 'Environmental health'],
  },
}
