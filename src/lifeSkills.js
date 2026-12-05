// Life skills: short, realistic school situations where students practice what they'd say or do.
// Shared by the app and the tutor server (server/syllabus.mjs), which coaches with each exercise's `coach` notes.
import { addDays, daysBetween } from './plan/dates.js'

// The eight skills. The first three exercises are ready; the others come next.
export const SKILLS = [
  { id: 'confidence', name: 'Confidence and public speaking', situation: '"I get nervous when I present in class."', activity: 'Practice a 60-second introduction or presentation, and get feedback on clarity, organization and one thing to improve.' },
  { id: 'advocacy', name: 'Communication and self-advocacy', situation: '"I\'m confused about the assignment, but I\'m afraid to ask."', activity: 'Role-play asking a teacher a specific question or asking for help during office hours.' },
  { id: 'resilience', name: 'Emotional awareness and resilience', situation: '"I studied hard and still got a low grade."', activity: 'Reflect on what happened, find one thing within your control, and plan one step before the next test.' },
  { id: 'follow-through', name: 'Discipline and follow-through', situation: '"I keep putting off my project."', activity: 'Choose a 10-minute first step, schedule it in Study Mate, and reflect on what helped you start.' },
  { id: 'friendship', name: 'Friendship and conflict resolution', situation: '"A friend left me out of a group activity."', activity: 'Practice describing what happened, how you felt, and asking to hear their side.' },
  { id: 'teamwork', name: 'Teamwork and leadership', situation: '"I\'m doing most of our group project."', activity: 'Practice agreeing on roles, setting a check-in, and raising a concern respectfully.' },
  { id: 'digital', name: 'Digital judgment and peer pressure', situation: '"Someone in the group chat wants me to repost an embarrassing video."', activity: 'Explore how to say no, support the student affected, and involve a trusted adult when needed.' },
  { id: 'career', name: 'Interview and career readiness', situation: '"I have my first part-time job interview."', activity: 'Practice answering with real examples from school, sports, volunteering or family responsibilities.' },
]

// Each exercise: read the situation, write (or say) one response, and get ONE complete summary back:
// what works, how to make it better, and an improved version, all in a single reply (no try-again rounds).
// `summary` is the reply's headings, in order; `coach` says what goes under each; `maxWords` keeps it short.
export const EXERCISES = [
  {
    id: 'ask-teacher', skill: 'advocacy', title: 'Ask a Teacher for Help', canDo: 'I can get help when I\'m stuck', mode: 'answer',
    situation: 'Stuck on homework or something from class? Ask your question here, just as you would ask your teacher. You get one clear answer, with the key ideas summed up.',
    fields: [{ id: 'message', label: 'What are you stuck on? Ask your question', placeholder: 'I don\'t understand how to find the slope of a line from two points. Can you explain it?', rows: 4 }],
    tips: ['Say which subject or assignment it is.', 'Say what you already tried or understand.', 'Ask about one thing at a time.'],
    summary: ['Answer:', 'Key ideas:', 'Example:', 'Quick check:'], maxWords: 380,
    coach: 'Under "Answer", answer the question directly and clearly, in a few short sentences or steps. Under "Key ideas", sum up the concept in 3 to 5 short bullet points. Under "Example", one short worked example, step by step. Under "Quick check", one short question they can try on their own, with its answer in brackets straight after it, so no reply is needed.',
  },
  {
    id: 'practice-asking', skill: 'advocacy', title: 'Practice Asking for Help', canDo: 'I can explain where I\'m stuck', hidden: true, // used by Start here, to rehearse talking to a teacher, counselor or parent
    situation: 'You want to ask a teacher, counselor or another adult for help, but you\'re nervous about what to say.',
    fields: [{ id: 'message', label: 'Write what you would say or send', placeholder: 'Hi Ms. Rivera, I\'m working on the lab report. I understand how to record the data, but I\'m not sure what goes in the conclusion. Could you explain what you\'re looking for?', rows: 5 }],
    tips: ['Say which assignment it is.', 'Say what you already understand or tried.', 'Ask one specific question.', 'Be polite and thank them.'],
    summary: ['What works:', 'Make it better:', 'Your message, ready to send:'], maxWords: 230,
    coach: 'Under "What works", one sentence of real praise. Under "Make it better", two or three short bullet points: check that they name the assignment, say what they already tried or understand, ask ONE specific question (not just "I don\'t get it"), and are polite. Under "Your message, ready to send", write their whole message again, improved, in their own words and voice, as a quote block they can copy.',
  },
  {
    id: 'one-minute-talk', skill: 'confidence', title: 'Give a One-Minute Talk', canDo: 'I can open a presentation clearly',
    situation: 'You get nervous when you present in class. Practice a 60-second introduction of yourself, or the opening of a presentation you have coming up.',
    fields: [{ id: 'talk', label: 'Write your one-minute talk (about 110 to 160 words), then read it aloud to yourself', placeholder: 'Today I\'m going to tell you how volcanoes form. You might think they appear out of nowhere, but they start deep under the ground. First...', rows: 7 }],
    tips: ['Open with a hook or a clear "Today I\'ll…".', 'Give two or three main points, in order.', 'Finish with a short closing line.'],
    summary: ['What works:', 'Make it better:', 'Your improved talk:'], maxWords: 320,
    coach: 'Under "What works", one sentence of real praise. Under "Make it better", three short bullet points, one each for clarity (is the main idea easy to follow?), organization (opening, middle, closing) and length for about one minute (110 to 160 words). Under "Your improved talk", write their whole talk again, improved, keeping their ideas and voice, about 130 words, as a quote block.',
  },
  {
    id: 'comeback-plan', skill: 'resilience', title: 'Make a Comeback Plan After a Low Grade', canDo: 'I can make a plan after a setback',
    situation: 'You studied hard and still got a low grade. It feels unfair. Take a minute to think it through and make a plan for next time.',
    fields: [{ id: 'story', label: 'What happened, and what do you think went wrong?', placeholder: 'I got 62% on my science test. I studied the night before by rereading my notes, but the questions were about applying ideas, not just facts.', rows: 5 }],
    tips: ['Be kind to yourself: one grade doesn\'t define you.', 'Say what the test was and how you studied.', 'Think about what you could change next time.'],
    summary: ['First:', 'What you can control:', 'Your comeback plan:', 'Remember:'], maxWords: 230,
    coach: 'Be warm and calm. Under "First", one kind sentence acknowledging the feeling. Under "What you can control", one or two sentences naming what is really in their control (how and when they study, practice questions, asking for help), based on what they wrote. Under "Your comeback plan", three numbered steps that are small and specific, each with a when (for example "Monday after school, 20 minutes"). Under "Remember", one short encouraging line.',
  },
]
export const exercise = (id) => EXERCISES.find((e) => e.id === id)
export const CARDS = EXERCISES.filter((e) => !e.hidden) // the exercises shown on the Life skills screen

// What the student wrote, ready for the coach. `context` is optional, e.g. the assignment they're stuck on.
export function coachMessage(ex, answers, context = '') {
  if (ex.mode === 'answer') return `${context ? `${context}\n\n` : ''}${(answers[ex.fields[0].id] ?? '').trim()}` // just the question, like any chat
  const parts = ex.fields.map((f) => `${f.label}:\n${(answers[f.id] ?? '').trim()}`).join('\n\n')
  return `${context ? `${context}\n\n` : ''}Please give me my summary.\n\n${parts}`
}
export const answered = (ex, answers) => ex.fields.every((f) => (answers[f.id] ?? '').trim().length >= 10)

// Words and speaking time for the one-minute talk, at about 130 words a minute.
export function talkLength(text) {
  const words = (text.trim().match(/\S+/g) ?? []).length
  const seconds = Math.round((words / 130) * 60)
  return { words, seconds, verdict: words < 90 ? 'short' : words > 170 ? 'long' : 'good' }
}

// Progress: one practice with its summary earns "I can…".
export function record(progress = {}, id, today) {
  const p = progress[id] ?? { attempts: 0 }
  return { ...progress, [id]: { ...p, attempts: p.attempts + 1, last: today, canDo: true } }
}
export const canDo = (progress = {}, id) => !!progress[id]?.canDo

// A five-minute rehearsal, two days before a presentation is due (or the day before, if that was missed).
export function rehearsals(assignments, today) {
  return assignments.filter((a) => !a.done && a.kind === 'presentation' && [1, 2].includes(daysBetween(today, a.due)))
    .map((a) => ({ id: `${a.id}:rehearse`, assignmentId: a.id, minutes: 5, action: `Rehearse your talk for ${a.title}: give it in one minute`, rehearse: true, due: a.due }))
}
export const rehearsalDay = (due) => addDays(due, -2)

// A spoken try: what the student said (from their recording) and how they said it.
export function voiceCoachMessage(ex, transcript, facts, context = '') {
  if (ex.mode === 'answer') return `${context ? `${context}\n\n` : ''}${transcript.trim()}` // a spoken question is answered like a typed one
  return `${context ? `${context}\n\n` : ''}Please give me my summary. I said it out loud.\n\nWhat I said (from my recording):\n"${transcript.trim()}"\n\nDelivery measured by Study Mate: ${facts}.`
}
