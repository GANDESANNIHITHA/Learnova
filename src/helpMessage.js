// "I need help. What do I say?": who to ask, a clear message to send, and tips for the conversation.
// Messages are written here, on the device, from the student's own words. Pure functions.

export const WHO = {
  teacher: { label: 'A teacher', greeting: 'Dear [teacher\'s name],', closing: 'Thank you,' },
  counselor: { label: 'My school counselor', greeting: 'Hi [counselor\'s name],', closing: 'Thank you,' },
  family: { label: 'A parent or family member', greeting: 'Hi [name],', closing: 'Love,' },
  coach: { label: 'A coach or club leader', greeting: 'Hi Coach [name],', closing: 'Thanks,' },
  adult: { label: 'Another trusted adult', greeting: 'Hi [name],', closing: 'Thank you,' },
}

// The problems students face, in their words, with who usually helps and what to ask for.
export const TOPICS = {
  gap: { label: 'I\'m confused about the work', example: 'My class has moved on to algebra, but I\'m still confused about fractions.', who: ['teacher', 'family'],
    ask: 'Could you help me with this, or tell me what I should practice first?' },
  overload: { label: 'I have too much to do', example: 'I have three assignments due Friday, practice after school, and I help take care of my younger brother.', who: ['teacher', 'counselor', 'family'],
    ask: 'Could you help me figure out what to do first, or is there any flexibility with the deadline?' },
  absence: { label: 'I missed school and I\'m behind', example: 'I missed two days. I don\'t know what to make up first or whether I can still turn it in.', who: ['teacher', 'counselor'],
    ask: 'Could you tell me which assignments are most important to make up, and whether I can still turn in the late ones?' },
  pressure: { label: 'I freeze in tests or when I speak in class', example: 'I know the material at home, but I freeze during the test or when I speak in class.', who: ['teacher', 'counselor'],
    ask: 'Could we talk about ways to help me show what I know?' },
  bullying: { label: 'Someone is bullying, leaving me out or pressuring me', example: 'People in the group chat are making fun of me. I don\'t know whom to tell.', who: ['counselor', 'family', 'teacher', 'adult'], safety: true,
    ask: 'I don\'t know how to handle it on my own. Could we talk about it soon?' },
  lonely: { label: 'I feel lonely or I\'m new here', example: 'I changed schools halfway through the year. Everyone already has friends, and I don\'t know how things work here.', who: ['counselor', 'teacher', 'family'],
    ask: 'Could you help me find a club, a group or someone who can show me how things work here?' },
  focus: { label: 'Phone, distractions or not enough sleep', example: 'I keep checking my phone. By the time I start homework, I\'m exhausted.', who: ['family', 'counselor'],
    ask: 'Could you help me make a plan for homework and sleep that I can stick to?' },
  access: { label: 'I need the instructions explained differently', example: 'I understand the subject, but I can\'t follow the instructions. I need the directions broken into shorter steps.', who: ['teacher', 'counselor'],
    ask: 'Could you give me the directions in shorter steps, or another way that I can follow?' },
  resources: { label: 'I don\'t have what I need at home', example: 'I share a laptop, our internet is unreliable, and I don\'t always have a quiet place to study.', who: ['counselor', 'teacher', 'family'],
    ask: 'Does the school have any help for this, such as a laptop or hotspot to borrow, or a quiet place to work?' },
  future: { label: 'I\'m not sure about life after high school', example: 'I don\'t know which classes to take or how to choose between college, technical training and work.', who: ['counselor', 'family', 'teacher'],
    ask: 'Could we meet to talk about my options and which classes I should take?' },
  other: { label: 'Something else', example: 'I know I\'m struggling, but I don\'t know how to explain it.', who: ['teacher', 'counselor', 'family', 'adult'],
    ask: 'Could we find a time to talk about it?' },
}

// Tips for the conversation, by who it's with.
export const TIPS = {
  teacher: ['Ask before or after class, at office hours, or by school email or portal.', 'Say which class and assignment, what you tried, and one specific question.'],
  counselor: ['You can usually ask the front office or your counselor\'s email for a time to meet.', 'Counselors help with schoolwork, friendships, stress, home problems and planning: you don\'t need a "big" reason.'],
  family: ['Pick a calm moment, not when everyone is rushing.', 'Start with "Can I talk to you about something?" and say what kind of help you want.'],
  coach: ['Ask after practice, or send a short message.', 'Be honest about what\'s getting in the way: coaches often help with schedules.'],
  adult: ['Choose someone you trust and who will listen.', 'If one adult doesn\'t help, keep telling others until someone does.'],
}

const tidy = (s) => s.trim().replace(/\s+/g, ' ')
// A clear, polite message from the student's own words: what's happening, and what they're asking for.
export function helpMessage({ who = 'teacher', topic = 'other', details = '', cls = '', name = '' }) {
  const w = WHO[who] ?? WHO.teacher, t = TOPICS[topic] ?? TOPICS.other
  const what = tidy(details) || t.example
  const about = cls && (who === 'teacher' || topic === 'gap' || topic === 'access') ? ` in ${cls}` : ''
  const opener = who === 'family' ? 'Can I talk to you about something?' : `I wanted to let you know about something that's making school hard for me${about}.`
  const sentence = /[.!?]$/.test(what) ? what : `${what}.`
  return `${w.greeting}\n\n${opener} ${sentence}\n\n${t.ask}\n\n${w.closing}\n${name || '[your name]'}`
}

// Who to suggest first for a problem, and whether to show safety help.
export const suggestedWho = (topic) => (TOPICS[topic] ?? TOPICS.other).who
export const needsSafety = (topic, details = '') => !!TOPICS[topic]?.safety || /\b(bull(y|ied|ying)|hurt(ing)? me|threat|unsafe|scared|kill|suicid|harm(ing)? myself)\b/i.test(details)
