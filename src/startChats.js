// The tutor chats inside "Start here" on the Today screen: "I'm behind", "I don't understand this" and "I need help".
// Shared by the app and the tutor server (server/syllabus.mjs), which coaches with each chat's `coach` notes.
import { gapPrompt } from './plan/assignments.js'

// "I don't understand this" is a subject question, so it keeps the normal syllabus rules and has no entry here.
export const START_CHATS = {
  behind: {
    id: 'behind', title: "I'm behind",
    situation: 'the student feels behind on schoolwork and does not know where to start',
    maxWords: 220,
    coach: 'Help them decide what to do first: late work and the nearest deadlines first, big jobs split into small steps. If you need to know what is due or how much time they have, ask ONE short question. When you know enough, give a short, realistic catch-up plan with minutes for each step, and suggest what to ask their teacher (for example about late work or extensions). Be calm and encouraging: being behind is fixable.',
  },
  help: {
    id: 'help', title: 'I need help',
    situation: 'the student needs help with something at school (schoolwork, a teacher, other students, or something at home that affects school) and is not sure who to ask or what to say',
    maxWords: 220,
    coach: 'Listen first and say one kind sentence about how they feel. Help them choose who to ask (a teacher, school counselor, parent or another trusted adult) and write a short, clear message they can say or send, in their own voice, as a quote block. Ask ONE short question if you need to know more. Give practical help only: no medical, legal or relationship advice beyond suggesting the right adult to talk to.',
  },
}
export const startChat = (id) => START_CHATS[id] ?? null

// The level label sent with every message of a Start here chat, so the server knows which conversation it is.
export const startLabel = (tutorLabel, kind) => (START_CHATS[kind] ? `${tutorLabel}; start here: ${kind}` : tutorLabel)

// What the tutor gets for the student's first message, with what the app already knows.
// `ctx`: { cls, late: [{ title, cls, due }], minutes, topic }.
export function firstPrompt(kind, text, ctx = {}) {
  const said = text.trim()
  if (kind === 'understand') return gapPrompt(said || 'this topic (see the photo or file)', ctx.cls ?? '')
  if (kind === 'behind') {
    const late = (ctx.late ?? []).map((a) => `${a.cls ? `${a.cls}: ` : ''}${a.title} (was due ${a.due})`)
    return [`I'm behind on my schoolwork. ${said}`.trim(),
      late.length ? `My late work: ${late.join('; ')}.` : '',
      ctx.minutes ? `I can study about ${ctx.minutes} minutes a day.` : ''].filter(Boolean).join('\n')
  }
  return `I need help${ctx.topic ? ` (${ctx.topic.toLowerCase()})` : ''}. ${said}`.trim()
}
