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
