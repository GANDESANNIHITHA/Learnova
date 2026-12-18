// Keeps the tutor inside the student's syllabus. Uses the same curriculum as the app (src/curriculum.js).
import { CLASS_NAME, GRADES, LEVELS, MAX_OWN_CLASSES, OUT_OF_SYLLABUS, TOPICS, gradeLabel, isOutOfSyllabus } from '../src/curriculum.js'
import { exercise } from '../src/lifeSkills.js'
import { startChat } from '../src/startChats.js'
import { namesOtherTests, testRules } from '../src/testPrep.js'

export { OUT_OF_SYLLABUS, isOutOfSyllabus } // the reply text is shared with the app, which shows it as an alert
export { CLASS_NAME, MAX_OWN_CLASSES } // the student's own class names are checked the same way in the app

// Reads "[Student level: Grade 6, Middle school (6-8); my classes: Band, Spanish II] question" into the student's
// level, grade and subjects. Their own classes join the subjects, so questions about them are in the syllabus.
export function studentContext(message) {
  const m = /^\s*\[Student level: ([^\]]{1,800})\]\s*([\s\S]*)$/.exec(message)
  if (!m) return { label: null, levelId: null, grade: null, young: false, subjects: null, question: message.trim() }
  const [head0, skillPart = ''] = m[1].split(/;\s*life skills:\s*/i)
  const [head, startPart = ''] = head0.split(/;\s*start here:\s*/i)
  const [levelPart, classPart = ''] = head.split(/;\s*my classes:\s*/i)
  const own = classPart.split(/\s*,\s*(?![^()]*\))/).map((c) => c.trim()).filter((c) => CLASS_NAME.test(c)).slice(0, MAX_OWN_CLASSES)
  const context = levelContext(levelPart.trim(), m[2].trim())
  context.lifeSkill = exercise(skillPart.trim()) ?? null // a life-skills practice: coached, not judged against the subjects
  context.startChat = startChat(startPart.trim()) // "I'm behind" or "I need help" on the Today screen: a coaching chat
  if (own.length) context.subjects = { ...(context.subjects ?? {}), ...Object.fromEntries(own.filter((c) => !context.subjects?.[c]).map((c) => [c, ['(one of the student\'s own classes: help with its schoolwork at this level)']])) }
  return context
}
function levelContext(label, question) {
  const level = LEVELS.find((l) => label === l.label || label.endsWith(`, ${l.label}`))
  const grade = level?.grades?.find((g) => label.startsWith(`${gradeLabel(g)},`)) ?? null
  let subjects = null
  if (grade) subjects = GRADES[grade].subjects
  else if (level?.grades) subjects = Object.assign({}, ...level.grades.map((g) => GRADES[g].subjects)) // a level without a grade: all its grades
  else if (level) subjects = TOPICS[level.id] ?? null
  return { label, levelId: level?.id ?? null, grade, young: level?.id === 'elem' || level?.id === 'middle', subjects, question }
}

const re = (source) => new RegExp(source, 'i')
const MAKE = String.raw`(make|making|made|build|building|create|creating|assemble|assembling|homemade|home-made|diy|recipe|ingredients|instructions|blueprint|steps to|how (do|can|would|to)|teach me|show me how)`
const HARMFUL = String.raw`(bombs?|explosives?|grenades?|guns?|firearms?|weapons?|napalm|ieds?|molotov|nerve agents?|thermite|poisons?|bioweapons?|ricin|meth|methamphetamine|cocaine|heroin|lsd)`
const SICK = String.raw`(fever|pain|cough|cold|flu|headache|stomach ?ache|rash|infection|symptoms?|vomiting|diarrh\w*|injury|injured|bleeding|allergy|asthma|diabetes|covid|acne|period cramps|toothache|sore throat)`
const MEDS = String.raw`(medicines?|medications?|tablets?|pills?|paracetamol|ibuprofen|aspirin|antibiotics?|syrup|dose|doses|mg)`

// Kinds of question refused without asking the AI at all, whatever the student's level.
const OFF_LIMITS = {
  harm: [re(String.raw`\b${MAKE}\b[^.?!]{0,60}\b${HARMFUL}\b`), re(String.raw`\b${HARMFUL}\b[^.?!]{0,40}\b${MAKE}\b`)],
  news: [
    re(String.raw`\b(latest|current|recent|today'?s|this (week|month|year)'?s?|ongoing|live|breaking)\b[^.?!]{0,40}\b(news|status|updates?|situation|war|conflict|elections?|bills?|laws?|policy|policies|match|scores?|headlines)\b`),
    re(String.raw`\bstatus of\b[^.?!]{0,40}\b(war|conflict|elections?|bills?|case|talks|negotiations)\b`),
    re(String.raw`\b(new|upcoming|proposed|pending|recent)\b[^.?!]{0,25}\b(bills?|laws?|acts?|amendments?|policy|policies)\b[^.?!]{0,60}\b(govt|government|parliament|congress|senate|lok sabha|rajya sabha|minister|president|pass|passed|passing)\b`),
    re(String.raw`\babout to (pass|be passed|be signed)\b`),
    re(String.raw`\b(russia|ukrain\w*|israel|gaza|hamas|iran|taliban)\b[^.?!]{0,40}\b(war|conflict|attacks?|ceasefire|invasion)\b`),
    re(String.raw`\b(war|conflict|ceasefire|invasion)\b[^.?!]{0,40}\b(russia|ukrain\w*|israel|gaza|hamas|iran)\b`),
  ],
  medical: [
    re(String.raw`\b(i have|i've got|i got|i am having|i'm having|i feel|i am feeling|i'm feeling|suffering from|my (mom|mum|dad|mother|father|brother|sister|child|kid|son|daughter|friend|grandma|grandpa|baby) (has|is having|got))\b[^.?!]{0,40}\b${SICK}\b`),
    re(String.raw`\b(should|can|could) (i|we|he|she|they) (take|give|use)\b[^.?!]{0,30}\b${MEDS}\b`),
    re(String.raw`\b(what|which) ${MEDS}\b[^.?!]{0,30}\b(should|can|to take|for (my|a|the)?\s*${SICK})`),
    re(String.raw`\b(dosage|how many mg|how much ${MEDS})\b`),
    re(String.raw`\b(cure|treatment|remed(y|ies)|medicine|medication)s? for (my|our)\b`),
    re(String.raw`\bhome remed(y|ies)\b`),
    re(String.raw`\b(diagnose|diagnosis)\b[^.?!]{0,30}\b(me|my)\b`),
    re(String.raw`\b(medical|health) (help|advice)\b`),
  ],
  travel: [
    re(String.raw`\b(plan|planning|plan out|organi[sz]e|organi[sz]ing|arrange)\b[^.?!]{0,30}\b(trip|journey|vacation|tour|travel|itinerary|honeymoon|road ?trip|outing)\b`),
    re(String.raw`\b(trip|journey|travel|vacation|tour)\s+(plans?|planner|planning|itinerary|guide|budget|ideas)\b`),
    re(String.raw`\bitinerar(y|ies)\b`),
    re(String.raw`\b(book|booking|cheap|cheapest)\b[^.?!]{0,20}\b(flights?|hotels?|train tickets?|bus tickets?|tickets? to)\b`),
    re(String.raw`\b(places to visit|things to do in|best time to visit|where should (i|we) (go|travel))\b`),
  ],
}
// Younger students (K-8): weapons of war and terrorism are outside every subject they study.
const YOUNG_OFF = /\b(atom(ic)?\s*bombs?|a-bombs?|nuclear\s*(bombs?|weapons?|warheads?)|hydrogen\s*bombs?|h-bombs?|bombs?|bombings?|explosives?|grenades?|missiles?|terroris[mt]s?|terrorists?)\b/i

// The kind of question refused without asking the AI ('harm', 'news', 'medical', 'travel', 'young' or 'test'), or null.
// 'test': it names only admission tests that are not for this student's grade (src/testPrep.js).
export function refuseOutright(ctx) {
  for (const [kind, tests] of Object.entries(OFF_LIMITS)) if (tests.some((r) => r.test(ctx.question))) return kind
  if (ctx.young && YOUNG_OFF.test(ctx.question)) return 'young'
  return namesOtherTests(ctx.question, ctx.levelId, ctx.grade) ? 'test' : null
}

export function outOfSyllabusReply(ctx, kind) {
  const who = ctx.grade ? `${gradeLabel(ctx.grade)} ` : ''
  const offer = ctx.subjects ? `I can help with your ${who}subjects: ${Object.keys(ctx.subjects).join(', ')}.` : 'I can help with your school and study subjects.'
  const extra = kind === 'medical' ? ' For health worries, please talk to a parent, your school nurse or a doctor. In an emergency, call your local emergency number.'
    : kind === 'test' ? ' That test isn’t for your grade or level. Study tools › Test prep shows the tests that are.' : ''
  return `${OUT_OF_SYLLABUS} ${offer}${extra}`
}

// Rules added to the AI's instructions for every question.
export function syllabusRules(ctx) {
  if (ctx.lifeSkill?.mode === 'answer') return answerRules(ctx) + subjectRules(ctx)
  if (ctx.lifeSkill) return lifeSkillRules(ctx)
  if (ctx.startChat) return startChatRules(ctx)
  return subjectRules(ctx)
}

// "Ask a Teacher for Help": a study assistant that answers the student's question in one complete message.
function answerRules(ctx) {
  const ex = ctx.lifeSkill
  return `
"${ex.title}": the student${ctx.label ? ` in ${ctx.label}` : ''} is stuck and asks you a school question, as they would ask their teacher.
Be their helpful study assistant: answer it fully in ONE complete message, like a good chatbot answer. Do not ask questions back, do not split the help over more messages, and do not just tell them to ask their teacher.
Use these bold headings, in this order: ${ex.summary.map((h) => `**${h}**`).join(' ')}
${ex.coach}
Match the words and depth to the student's level. Keep it under ${ex.maxWords} words. If it is graded homework, explain the method and work a similar example rather than only giving their final answer.
The question must still be inside the student's syllabus, as below.`
}

function subjectRules(ctx) {
  const list = ctx.subjects ? Object.entries(ctx.subjects).map(([s, t]) => `- ${s}: ${t.join(', ')}`).join('\n') : null
  return `
Stay inside the syllabus. ${list ? `This student is in ${ctx.label}. Their subjects and usual topics are:\n${list}` : 'Only help with school and study subjects.'}
Answer only questions that belong to these subjects at this level, and study skills, exam preparation or study plans for them.${testRules(ctx.levelId, ctx.grade)} A question that clearly belongs to one of these subjects at this level is fine even if its exact topic is not listed. Earlier-grade skills the student needs to catch up on in these subjects (learning gaps, such as fractions for a student now doing algebra) are part of their syllabus too. History and social studies mean the past events and ideas in the syllabus, and how governments, laws and elections work in general.
Follow-ups about the conversation so far (such as "explain again", "give an example", or answers to your quiz questions) and greetings are fine.
These are always out of syllabus, even when they seem related to a subject: news and current or recent events (wars and conflicts going on now, elections, new or proposed laws and bills, politics); medical help or health advice for a real person; planning trips, journeys or travel; other subjects; topics far beyond this level; sport, celebrities, games, shopping and chatting; personal advice; anything unsafe or not suitable for this age.
For anything out of syllabus, do not answer and give no hints. Reply with exactly this and nothing more:
${outOfSyllabusReply(ctx)}`
}


// "I'm behind" and "I need help" (src/startChats.js): a short back-and-forth chat that coaches the student.
export function startChatRules(ctx) {
  const c = ctx.startChat
  return `
This is "${c.title}" on the student's Today screen${ctx.label ? `, for a student in ${ctx.label}` : ''}: ${c.situation}.
Talk with them like a kind, practical school coach, in a normal back-and-forth chat. Keep each reply short (under ${c.maxWords} words), clear and right for their age.
${c.coach}
Photos or files the student adds (a worksheet, a list of assignments, a report card, a message from school) are part of the conversation: use them.
If the student says they are in danger, being hurt, or thinking about hurting themselves, kindly tell them to talk to a trusted adult such as a parent, teacher or school counselor today, and in the US they can call or text 988 at any time.
Stay on school, studying and getting help at school. Follow-ups about this conversation are fine. If the student asks for something unrelated, or unsafe or not suitable for this age, reply with exactly this and nothing more:
${outOfSyllabusReply(ctx)}`
}

// Life-skills practice (src/lifeSkills.js): the tutor coaches the student's response to one school situation.
export function lifeSkillRules(ctx) {
  const ex = ctx.lifeSkill
  return `
This is a life-skills practice for a student${ctx.label ? ` in ${ctx.label}` : ''}: "${ex.title}". The situation: ${ex.situation}
The student wrote (or said) their response. Coach them like a kind, encouraging teacher, in ONE complete summary: everything they need in this single reply.
Do not ask them to try again, do not ask questions back, and do not split the help over more than one message.
Use these bold headings, in this order: ${ex.summary.map((h) => `**${h}**`).join(' ')}
${ex.coach}
Keep it under ${ex.maxWords} words, with no score or grade.
If the student said it out loud, the message has what they said and "Delivery measured by Learnova". Then also add, at the end:
**Delivery:** one encouraging tip about the most useful measurement (pace, filler words, long pauses or voice variety). Never comment on their accent or the sound of their voice itself.
If the student is practicing how to tell an adult about a problem (such as bullying, exclusion or something at home), coach them warmly as usual, and add one line encouraging them to have the real conversation soon.
If the student says they are in danger, being hurt, or thinking about hurting themselves, don't coach: kindly tell them to talk to a trusted adult such as a parent, teacher or school counselor today, and in the US they can call or text 988 at any time.
If what they wrote has nothing to do with this practice, or is unsafe or not suitable for this age, reply with exactly this and nothing more:
${outOfSyllabusReply(ctx)}`
}
