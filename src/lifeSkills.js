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

// Each exercise: read the situation, practice a response, get one specific suggestion, try again.
export const EXERCISES = [
  {
    id: 'ask-teacher', skill: 'advocacy', title: 'Ask a Teacher for Help', canDo: 'I can explain where I\'m stuck',
    situation: 'You\'re confused about an assignment, but you\'re afraid to ask. Your teacher has office hours after school, or you can send a message.',
    fields: [{ id: 'message', label: 'Write what you would say or send to your teacher', placeholder: 'Hi Ms. Rivera, I\'m working on the lab report. I understand how to record the data, but I\'m not sure what goes in the conclusion. Could you explain what you\'re looking for?', rows: 5 }],
    tips: ['Say which assignment it is.', 'Say what you already understand or tried.', 'Ask one specific question.', 'Be polite and thank them.'],
    coach: 'Check that the student names the assignment, says what they already tried or understand, asks ONE specific question (not just "I don\'t get it"), and is polite. Praise one real strength, then give ONE specific suggestion, with a short example of a better sentence.',
  },
  {
    id: 'one-minute-talk', skill: 'confidence', title: 'Give a One-Minute Talk', canDo: 'I can open a presentation clearly',
    situation: 'You get nervous when you present in class. Practice a 60-second introduction of yourself, or the opening of a presentation you have coming up.',
    fields: [{ id: 'talk', label: 'Write your one-minute talk (about 110 to 160 words), then read it aloud to yourself', placeholder: 'Today I\'m going to tell you how volcanoes form. You might think they appear out of nowhere, but they start deep under the ground. First...', rows: 7 }],
    tips: ['Open with a hook or a clear "Today I\'ll…".', 'Give two or three main points, in order.', 'Finish with a short closing line.'],
    coach: 'Give feedback on three things in this order, one short line each: clarity (is the main idea easy to follow?), organization (opening, middle, closing), and length for about one minute. Then give ONE specific thing to improve, with a short example of a better opening or closing sentence.',
  },
  {
    id: 'comeback-plan', skill: 'resilience', title: 'Make a Comeback Plan After a Low Grade', canDo: 'I can make a plan after a setback',
    situation: 'You studied hard and still got a low grade. It feels unfair. Take a minute to think it through and make a plan for next time.',
    fields: [
      { id: 'happened', label: 'What happened? (the test, and what you think went wrong)', placeholder: 'I got 62% on my science test. I studied the night before, but the questions were about applying ideas, not just facts.', rows: 3 },
      { id: 'control', label: 'One thing within your control', placeholder: 'How I study: I only reread my notes.', rows: 2 },
      { id: 'step', label: 'One step you will take before the next test', placeholder: 'Do 10 practice questions three days before, and ask my teacher about the two I got wrong.', rows: 2 },
    ],
    tips: ['Be kind to yourself: one grade doesn\'t define you.', 'Pick something you can actually change.', 'Make the step small and specific, with a when.'],
    coach: 'Be warm and calm. Acknowledge the feeling in one short sentence. Check the thing they chose is really within their control, and that the step is small, specific and has a time. Praise one strength, then give ONE specific suggestion to make the step more concrete, with an example.',
  },
]
export const exercise = (id) => EXERCISES.find((e) => e.id === id)

// What the student wrote, ready for the coach. `context` is optional, e.g. the assignment they're stuck on.
export function coachMessage(ex, answers, attempt, context = '') {
  const parts = ex.fields.map((f) => `${f.label}:\n${(answers[f.id] ?? '').trim()}`).join('\n\n')
  return `${context ? `${context}\n\n` : ''}This is my ${attempt > 1 ? `try number ${attempt}` : 'first try'}.\n\n${parts}`
}
export const answered = (ex, answers) => ex.fields.every((f) => (answers[f.id] ?? '').trim().length >= 10)

// Words and speaking time for the one-minute talk, at about 130 words a minute.
export function talkLength(text) {
  const words = (text.trim().match(/\S+/g) ?? []).length
  const seconds = Math.round((words / 130) * 60)
  return { words, seconds, verdict: words < 90 ? 'short' : words > 170 ? 'long' : 'good' }
}

// Progress: after practicing and trying again, the student can say "I can…".
export function record(progress = {}, id, today) {
  const p = progress[id] ?? { attempts: 0, rounds: 0 }
  return { ...progress, [id]: { ...p, attempts: p.attempts + 1, last: today } }
}
export const finishRound = (progress = {}, id) => ({ ...progress, [id]: { ...(progress[id] ?? { attempts: 0 }), rounds: (progress[id]?.rounds ?? 0) + 1, canDo: (progress[id]?.attempts ?? 0) >= 2 || !!progress[id]?.canDo } })
export const canDo = (progress = {}, id) => !!progress[id]?.canDo

// A five-minute rehearsal, two days before a presentation is due (or the day before, if that was missed).
export function rehearsals(assignments, today) {
  return assignments.filter((a) => !a.done && a.kind === 'presentation' && [1, 2].includes(daysBetween(today, a.due)))
    .map((a) => ({ id: `${a.id}:rehearse`, assignmentId: a.id, minutes: 5, action: `Rehearse your talk for ${a.title}: give it in one minute`, rehearse: true, due: a.due }))
}
export const rehearsalDay = (due) => addDays(due, -2)

// A spoken try: what the student said (from their recording) and how they said it.
export function voiceCoachMessage(ex, transcript, facts, attempt, context = '') {
  return `${context ? `${context}\n\n` : ''}This is my ${attempt > 1 ? `try number ${attempt}` : 'first try'}, and I said it out loud.\n\nWhat I said (from my recording):\n"${transcript.trim()}"\n\nDelivery measured by Study Mate: ${facts}.`
}
