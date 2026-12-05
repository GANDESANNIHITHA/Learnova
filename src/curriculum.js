// US curriculum: levels, then subjects and topics for each grade from Kindergarten to Grade 12.
// Grade topics follow the usual US order: Common Core (English and math), NGSS (science) and C3 (social studies).
// States and schools differ, so the app tells students to confirm their syllabus with their school.
export const LEVELS = [
  { id: 'elem', label: 'Elementary (K-5)', grades: ['K', '1', '2', '3', '4', '5'] },
  { id: 'middle', label: 'Middle school (6-8)', grades: ['6', '7', '8'] },
  { id: 'high', label: 'High school (9-12)', grades: ['9', '10', '11', '12'] },
  { id: 'college', label: "Associate / Bachelor's", subjects: ['Computer Science', 'Engineering', 'Business', 'Health sciences', 'Humanities'],
    starters: ['Explain binary search with code', 'What is supply and demand?'] },
  { id: 'masters', label: "Master's", subjects: ['MS Computer Science', 'MS Data Science', 'MS Engineering', 'MBA', 'MPH'],
    starters: ['Explain the CAP theorem with an example', 'Explain the bias-variance trade-off'] },
]

export const gradeLabel = (g) => (g === 'K' ? 'Kindergarten' : `Grade ${g}`)

// Subjects and their usual topics for each grade. The planner fills these in and students can edit them.
export const GRADES = {
  K: {
    subjects: {
      'Reading and Phonics': ['Letters and sounds', 'Rhyming words', 'Sight words', 'Listening to stories'],
      Handwriting: ['Holding a pencil', 'Writing letters', 'Writing my name', 'Spacing words'],
      Math: ['Counting to 100', 'Numbers 0 to 20', 'Adding and subtracting within 10', 'Comparing numbers', 'Shapes'],
      Science: ['Pushes and pulls', 'Weather', 'What plants and animals need', 'Sunlight and warmth'],
      'Social Studies': ['Me and my family', 'Rules and community helpers', 'Maps of my school', 'Holidays and traditions'],
      'Health and PE': ['Healthy food', 'Staying clean', 'Moving safely', 'Feelings'],
      Art: ['Colors', 'Lines and shapes', 'Drawing and painting'],
      Music: ['Steady beat', 'Singing', 'Loud and soft sounds'],
    },
    starters: ['Help me count to 20', 'What does a plant need to grow?'],
  },
  1: {
    subjects: {
      'Reading and Phonics': ['Phonics and blends', 'Reading short stories', 'Retelling a story', 'Sight words'],
      Handwriting: ['Neat letters', 'Capital letters and periods', 'Writing sentences', 'Spacing words'],
      Math: ['Adding and subtracting within 20', 'Place value: tens and ones', 'Comparing two-digit numbers', 'Measuring length', 'Telling time to the half hour'],
      Science: ['Light and sound', 'Plant and animal parts', 'Parents and young', 'Patterns in the sky'],
      'Social Studies': ['Families now and long ago', 'Neighborhoods', 'Needs and wants', 'American symbols'],
      'Health and PE': ['Food groups', 'Germs and handwashing', 'Exercise', 'Safety rules'],
      Art: ['Patterns', 'Texture', 'Collage'],
      Music: ['Rhythm patterns', 'High and low sounds', 'Simple songs'],
    },
    starters: ['What is 8 + 7? Show me how', 'Why do we see the Moon at night?'],
  },
  2: {
    subjects: {
      'Reading and Phonics': ['Long and short vowels', 'Reading fluency', 'Main idea', 'Nouns, verbs and adjectives'],
      Handwriting: ['Neat sentences', 'Writing a paragraph', 'Starting cursive', 'Spelling patterns'],
      Math: ['Adding and subtracting within 100', 'Place value to 1,000', 'Money', 'Time to 5 minutes', 'Picture and bar graphs'],
      Science: ['Properties of materials', 'Plants need water and light', 'Habitats', 'Changes to land: wind and water'],
      'Social Studies': ['Communities', 'Maps and globes', 'Goods and services', 'Famous Americans'],
      'Health and PE': ['Healthy choices', 'Teeth and sleep', 'Teamwork in games', 'Staying safe'],
      Art: ['Color mixing', 'Printmaking', 'Art from other cultures'],
      Music: ['Reading simple notes', 'Instruments', 'Tempo'],
    },
    starters: ['How do I subtract 52 - 27?', 'What is a habitat?'],
  },
  3: {
    subjects: {
      'English Language Arts': ['Reading comprehension', 'Prefixes and suffixes', 'Paragraph writing', 'Opinion writing', 'Cursive basics'],
      Math: ['Multiplication and division within 100', 'Fractions on a number line', 'Area and perimeter', 'Rounding', 'Time and measurement'],
      Science: ['Forces and motion', 'Life cycles', 'Inherited traits', 'Weather and climate'],
      'Social Studies': ['Local and state government', 'Early communities', 'Map skills', 'Economics: saving and spending'],
      'Health and PE': ['Nutrition labels', 'Personal safety', 'Fitness', 'Making friends'],
      Art: ['Perspective basics', 'Sculpture', 'Famous artists'],
      Music: ['Note values', 'Recorder basics', 'Music from around the world'],
    },
    starters: ['Explain fractions with a pizza example', 'How do magnets push and pull?'],
  },
  4: {
    subjects: {
      'English Language Arts': ['Theme and summary', 'Poetry and drama', 'Informational writing', 'Research skills', 'Grammar and punctuation'],
      Math: ['Multi-digit multiplication', 'Long division', 'Equivalent fractions', 'Decimals', 'Angles and lines'],
      Science: ['Energy', 'Waves and light', 'Plant and animal structures', "Earth's features and rocks"],
      'Social Studies': ['State history', 'US regions', 'Native American cultures', 'Explorers'],
      'Health and PE': ['Body systems', 'Healthy habits', 'Sports skills', 'Handling stress'],
      Art: ['Shading', 'Landscapes', 'Art history'],
      Music: ['Reading music', 'Harmony', 'Composers'],
    },
    starters: ['How do I do long division?', 'How does light let us see?'],
  },
  5: {
    subjects: {
      'English Language Arts': ['Comparing texts', 'Figurative language', 'Essay writing', 'Research reports', 'Vocabulary in context'],
      Math: ['Adding and subtracting fractions', 'Multiplying and dividing fractions', 'Decimals to thousandths', 'Volume', 'Coordinate plane'],
      Science: ['Matter and its properties', 'Ecosystems and food webs', 'Earth systems', 'Sun, Moon and stars'],
      'Social Studies': ['Colonial America', 'American Revolution', 'The Constitution', 'Westward expansion'],
      'Health and PE': ['Growing up', 'Nutrition', 'Fitness goals', 'Online safety'],
      Art: ['Proportion', 'Mixed media', 'Design'],
      Music: ['Rhythm and meter', 'Ensemble playing', 'Music history'],
    },
    starters: ['How do I multiply 2/3 by 3/4?', 'What is a food web?'],
  },
  6: {
    subjects: {
      'English Language Arts': ['Literary analysis', 'Argument writing', 'Citing evidence', 'Greek and Latin roots', 'Speaking and listening'],
      Math: ['Ratios and rates', 'Dividing fractions', 'Negative numbers', 'Expressions and equations', 'Area, surface area and volume', 'Statistics'],
      'Earth Science': ['Weather and climate', "Earth's layers", 'Plate tectonics', 'Water cycle', 'Solar system'],
      'Social Studies': ['Early humans', 'Mesopotamia and Egypt', 'Ancient India and China', 'Ancient Greece and Rome'],
      'Computer Science': ['Algorithms', 'Block coding', 'Internet safety', 'Data'],
      'Health and PE': ['Puberty', 'Nutrition', 'Fitness', 'Decision making'],
      'World Language': ['Greetings', 'Numbers and colors', 'Family words', 'Simple sentences'],
    },
    starters: ['What is a ratio? Give me an example', 'Why do earthquakes happen?'],
  },
  7: {
    subjects: {
      'English Language Arts': ['Theme and point of view', 'Argument writing', 'Research', 'Poetry', 'Grammar: clauses and phrases'],
      Math: ['Proportional relationships', 'Operations with integers', 'Equations and inequalities', 'Geometry: angles, circles, scale drawings', 'Probability'],
      'Life Science': ['Cells', 'Body systems', 'Genetics and heredity', 'Ecosystems', 'Natural selection'],
      'Social Studies': ['Medieval world', 'Islamic world and Africa', 'Renaissance and Reformation', 'Civics basics'],
      'Computer Science': ['Programming basics', 'Loops and conditions', 'Debugging', 'Digital citizenship'],
      'Health and PE': ['Mental health', 'Substance prevention', 'Fitness plans', 'Relationships'],
      'World Language': ['Daily routines', 'Food and shopping', 'Present tense', 'Short conversations'],
    },
    starters: ['How do I solve 3x + 5 = 20?', 'Explain how cells work'],
  },
  8: {
    subjects: {
      'English Language Arts': ['Analyzing arguments', 'Comparing texts', 'Research writing', 'Narrative writing', 'Verb moods and voice'],
      'Math (Pre-Algebra)': ['Linear equations', 'Functions', 'Systems of equations', 'Pythagorean theorem', 'Exponents and scientific notation', 'Transformations'],
      'Physical Science': ['Forces and motion', 'Energy', 'Waves', 'Atoms and the periodic table', 'Chemical reactions'],
      'US History': ['Colonies to independence', 'The Constitution', 'Early republic', 'Civil War and Reconstruction'],
      'Computer Science': ['Programming projects', 'Functions', 'Data and lists', 'How the internet works'],
      'Health and PE': ['Healthy relationships', 'Stress management', 'Nutrition', 'Lifetime fitness'],
      'World Language': ['Past tense', 'Describing people and places', 'Culture', 'Writing short paragraphs'],
    },
    starters: ['What is the grade 8 math syllabus?', 'Explain the Pythagorean theorem'],
  },
  9: {
    subjects: {
      'English 9': ['Short stories', 'Poetry', 'Drama: Shakespeare', 'Argument essays', 'Research skills'],
      'Algebra I': ['Linear equations', 'Systems of equations', 'Polynomials', 'Quadratics', 'Functions', 'Exponents'],
      Biology: ['Cells', 'Genetics', 'Evolution', 'Ecology', 'Human body'],
      'World History': ['Ancient civilizations', 'Middle Ages', 'Renaissance', 'Age of exploration', 'Revolutions'],
      'Computer Science': ['Programming', 'Algorithms', 'Data', 'Cybersecurity'],
      'Health and PE': ['Personal fitness', 'Nutrition', 'Mental health', 'First aid'],
      'Career and Technical Education': ['Career exploration', 'Workplace skills', 'Intro to a career pathway', 'Digital literacy'],
      'World Language I': ['Greetings and introductions', 'Present tense', 'Everyday vocabulary', 'Culture'],
    },
    starters: ['How do I factor x² + 5x + 6?', 'What happens during mitosis?'],
  },
  10: {
    subjects: {
      'English 10': ['World literature', 'Literary analysis', 'Rhetoric', 'Research papers', 'Grammar'],
      Geometry: ['Lines and angles', 'Triangles and congruence', 'Similarity', 'Circles', 'Area and volume', 'Proofs'],
      Chemistry: ['Atomic structure', 'Bonding', 'Reactions', 'Stoichiometry', 'Acids and bases'],
      'World History II': ['Industrial Revolution', 'Imperialism', 'World wars', 'Cold War', 'Globalization'],
      'Computer Science': ['Object-oriented programming', 'Data structures', 'Web basics', 'AP CS Principles topics'],
      'Health and PE': ['Wellness', 'Fitness', 'Healthy relationships', 'Decision making'],
      'Career and Technical Education': ['Career pathway courses', 'Technical projects', 'Workplace safety', 'Teamwork and communication'],
      'World Language II': ['Past tenses', 'Travel and directions', 'Reading short texts', 'Conversation'],
    },
    starters: ['How do I prove two triangles are congruent?', 'How do I balance a chemical equation?'],
  },
  11: {
    subjects: {
      'English 11 (American Literature)': ['Colonial and Revolutionary writing', 'Romanticism', 'Realism', 'Modern American literature', 'Argument essays'],
      'Algebra II': ['Functions', 'Polynomials', 'Exponential and logarithmic functions', 'Trigonometry', 'Sequences and series'],
      Physics: ['Motion', 'Forces', 'Energy', 'Waves', 'Electricity'],
      'US History': ['Colonial era', 'Revolution', 'Civil War', 'World wars', 'Modern America'],
      'SAT/ACT Prep': ['Reading', 'Writing and language', 'Math', 'Test strategies'],
      'Career and Technical Education': ['Advanced pathway courses', 'Industry certifications', 'Internships and work-based learning', 'Portfolio'],
      'Computer Science': ['AP Computer Science A topics', 'Algorithms', 'Recursion', 'Projects'],
      'World Language III': ['Subjunctive and complex tenses', 'Literature', 'Culture', 'Presentations'],
    },
    starters: ["Explain Newton's second law", 'How should I prepare for the SAT math section?'],
  },
  12: {
    subjects: {
      'English 12 (British Literature)': ['Anglo-Saxon and medieval writing', 'Shakespeare', 'Romantic poets', 'Modern British literature', 'College essays'],
      'Precalculus or Calculus': ['Limits', 'Derivatives', 'Applications of derivatives', 'Integrals', 'Applications of integrals'],
      Statistics: ['Describing data', 'Probability', 'Sampling and experiments', 'Inference', 'Regression'],
      'US Government': ['The Constitution', 'Three branches', 'Elections', 'Civil rights and liberties'],
      Economics: ['Supply and demand', 'Markets', 'Money and banking', 'Personal finance'],
      'Environmental Science': ['Ecosystems', 'Population', 'Energy resources', 'Pollution', 'Climate change'],
      'Career and Technical Education': ['Capstone project', 'Industry certifications', 'Resumes and interviews', 'College and career planning'],
      'World Language IV': ['Advanced conversation', 'Literature', 'Writing essays', 'AP exam skills'],
    },
    starters: ['What is a derivative, simply?', 'How do I write a strong college essay?'],
  },
}

// Usual topics for college and master's subjects.
export const TOPICS = {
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

// Everything the screen needs for a level and grade. A grade that does not belong to the level falls back to its first grade.
// The label tells the tutor the exact grade, e.g. "Grade 3, Elementary (K-5)".
export function course(levelId, grade) {
  const level = LEVELS.find((l) => l.id === levelId) || LEVELS[2]
  if (!level.grades) return { ...level, grade: null, topics: TOPICS[level.id] ?? {} }
  const g = level.grades.includes(String(grade)) ? String(grade) : level.grades[0]
  const { subjects, starters } = GRADES[g]
  return { ...level, grade: g, label: `${gradeLabel(g)}, ${level.label}`, subjects: Object.keys(subjects), topics: subjects, starters }
}

// The student's own classes ("Algebra I Honors", "AP U.S. History", "Band"): short names of ordinary characters only.
// The app checks them when they are added, and the tutor accepts questions about them (see server/syllabus.mjs).
export const CLASS_NAME = /^[\p{L}\p{N} &+.,'()/-]{2,40}$/u
export const MAX_OWN_CLASSES = 12

// Classes students often take beyond their grade's core subjects (electives, Honors and AP, languages, the arts).
export const CLASS_SUGGESTIONS = {
  elem: ['Spanish', 'French', 'Gifted and Talented', 'Coding Club', 'STEM Lab', 'Library', 'Band', 'Choir', 'Reading Intervention', 'Math Club'],
  middle: ['Algebra I (Honors)', 'Pre-Algebra (Honors)', 'Spanish I', 'French I', 'Chinese I', 'Band', 'Orchestra', 'Choir', 'Art', 'Theater', 'Robotics', 'Coding', 'Journalism', 'Speech and Debate', 'Family and Consumer Science', 'Technology Education'],
  high: ['AP Biology', 'AP Chemistry', 'AP Physics 1', 'AP Calculus AB', 'AP Calculus BC', 'AP Statistics', 'AP Computer Science A', 'AP Computer Science Principles', 'AP English Language', 'AP English Literature', 'AP U.S. History', 'AP World History', 'AP Human Geography', 'AP Psychology', 'AP Environmental Science', 'AP Macroeconomics', 'AP U.S. Government', 'Honors English', 'Honors Chemistry', 'Precalculus', 'Psychology', 'Sociology', 'Personal Finance', 'Spanish II', 'Spanish III', 'French II', 'Anatomy and Physiology', 'Engineering', 'Health Science', 'Marketing', 'Band', 'Choir', 'Art', 'Theater', 'Journalism', 'Speech and Debate'],
  college: ['Calculus II', 'Linear Algebra', 'Statistics', 'Organic Chemistry', 'Microeconomics', 'Macroeconomics', 'Psychology 101', 'English Composition', 'Public Speaking', 'Data Structures', 'Accounting', 'Biology 101'],
  masters: ['Research Methods', 'Advanced Statistics', 'Machine Learning', 'Thesis Writing', 'Project Management', 'Data Visualization', 'Corporate Finance', 'Epidemiology'],
}
// Suggestions not already in the student's list, matching what they are typing (if anything).
export function suggestClasses(levelId, taken = [], query = '') {
  const have = new Set(taken.map((c) => c.toLowerCase())), q = query.trim().toLowerCase()
  return (CLASS_SUGGESTIONS[levelId] ?? []).filter((c) => !have.has(c.toLowerCase()) && (!q || c.toLowerCase().includes(q)))
}

// The tutor's fixed reply to questions outside the student's syllabus (see server/syllabus.mjs).
// The app shows it as an out-of-syllabus alert, and the tutor does not count it as a free question.
export const OUT_OF_SYLLABUS = 'Sorry, that question is out of your syllabus, so I can’t answer it.'
// Allows for small changes the AI may make, such as a straight apostrophe or a leading symbol.
export const isOutOfSyllabus = (text) => typeof text === 'string' && /^\W*sorry,? that question is out of (your|the) syllabus/i.test(text.trim().replace(/[’‘]/g, "'"))
