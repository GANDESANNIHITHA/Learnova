import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { cleanSvg, createTutor } from '../server/tutor.mjs'

// A stand-in for Gemini, using the response shape in Google's API reference.
let gemini, geminiUrl, seen = [], next
const ok = (text, status = 'completed') => ({ code: 200, body: { id: 'x', status, steps: [{ type: 'thought', signature: 's' }, { type: 'model_output', content: [{ type: 'text', text }] }] } })
const listen = (s) => new Promise((r) => s.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${s.address().port}`)))
before(async () => {
  gemini = createServer((req, res) => {
    let b = ''
    req.on('data', (c) => { b += c })
    req.on('end', () => {
      seen.push({ url: req.url, key: req.headers['x-goog-api-key'], body: JSON.parse(b) })
      const now = typeof next === 'function' ? next(seen.at(-1).body.model, seen.length) : next
      if (now.hang) return
      res.writeHead(now.code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(now.body))
    })
  })
  geminiUrl = await listen(gemini)
})
after(() => { gemini.closeAllConnections(); gemini.close() })
beforeEach(() => { seen = []; next = ok('Hello') })

const logs = []
async function withTutor(options, work) {
  const s = createServer(createTutor({ apiKey: 'SECRET-KEY', baseUrl: geminiUrl, allowOrigin: (o) => o === 'https://good.test', retryMs: 10, log: { error: (...a) => logs.push(a.join(' ')) }, ...options }))
  const url = await listen(s)
  const post = async (body, headers = {}) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
    return { status: r.status, cors: r.headers.get('access-control-allow-origin'), data: await r.json() }
  }
  try { await work(post, url) } finally { s.closeAllConnections(); s.close() }
}
const msg = (chatInput, sessionId = 's1') => ({ action: 'sendMessage', sessionId, chatInput })

test('answers in the shape the app expects, and keeps the key server-side', () => withTutor({}, async (post) => {
  const r = await post(msg('[Student level: High school (9-12)] What is inertia?'), { Origin: 'https://good.test' })
  assert.deepEqual([r.status, r.data.output, r.cors], [200, 'Hello', 'https://good.test'])
  assert.equal(seen[0].url, '/v1beta/interactions')
  assert.equal(seen[0].key, 'SECRET-KEY')
  assert.equal(seen[0].body.store, false)
  assert.equal(seen[0].body.model, 'gemini-3.8-flash')
}))
test('remembers the conversation, separately for each chat', () => withTutor({}, async (post) => {
  await post(msg('one')); await post(msg('two')); await post(msg('three', 's2'))
  assert.deepEqual(seen.map((s) => s.body.input.map((i) => i.type)), [['user_input'], ['user_input', 'thought', 'model_output', 'user_input'], ['user_input']])
}))
test('only timetable requests get timetable instructions', () => withTutor({}, async (post) => {
  await post(msg('timetable: High school, subject: Physics')); await post(msg('What is a timetable?', 's2'))
  assert.match(seen[0].body.system_instruction, /Markdown table/)
  assert.doesNotMatch(seen[1].body.system_instruction, /Markdown table/)
}))
test('a failed question is not remembered, so Try again works', () => withTutor({}, async (post) => {
  next = { code: 500, body: {} }
  assert.equal((await post(msg('one'))).status, 502)
  next = ok('fine')
  assert.equal((await post(msg('one'))).data.output, 'fine')
  assert.equal(seen.at(-1).body.input.length, 1)
}))
test('explains key, quota, model and empty-answer problems without leaking the key', () => withTutor({}, async (post) => {
  const cases = [[400, 'API key not valid: SECRET-KEY', /key was not accepted/], [403, 'no', /key was not accepted/], [429, 'quota', /quota/], [404, 'model', /not available/], [400, 'other', /did not accept/], [500, 'x', /problem answering/], [503, 'x', /very busy/]]
  for (const [code, message, expect] of cases) {
    next = { code, body: code === 429 ? { error: { message } } : [{ error: { message } }] }
    const r = await post(msg('q'))
    assert.match(r.data.error, expect)
    assert.doesNotMatch(JSON.stringify(r.data), /SECRET-KEY/)
  }
  assert.ok(!logs.some((l) => l.includes('SECRET-KEY')))
  next = { code: 200, body: { status: 'completed', steps: [] } }
  assert.match((await post(msg('q'))).data.error, /another way/)
  next = ok('part', 'incomplete')
  assert.match((await post(msg('q'))).data.output, /cut short/)
}))
test('a missing key and a slow Gemini are reported', async () => {
  await withTutor({ apiKey: '' }, async (post) => assert.match((await post(msg('q'))).data.error, /no Gemini key/))
  await withTutor({ timeoutMs: 150 }, async (post) => { next = { hang: true }; assert.equal((await post(msg('q'))).status, 504) })
  await withTutor({ baseUrl: 'http://127.0.0.1:1' }, async (post) => assert.equal((await post(msg('q'))).status, 502))
})
test('refuses other websites, bad messages and other methods', () => withTutor({}, async (post, url) => {
  assert.equal((await post(msg('q'), { Origin: 'https://bad.test' })).status, 403)
  assert.equal((await post('not json')).status, 400)
  assert.equal((await post(msg('   '))).status, 400)
  assert.equal((await post(msg('q', '../x'))).status, 400)
  assert.equal((await post(msg('x'.repeat(6001)))).status, 413)
  assert.equal((await post(msg('q'), { 'Content-Type': 'text/plain' })).status, 415)
  assert.equal((await fetch(url)).status, 405)
  const pre = await fetch(url, { method: 'OPTIONS', headers: { Origin: 'https://good.test' } })
  assert.deepEqual([pre.status, pre.headers.get('access-control-allow-headers')], [204, 'content-type, authorization'])
  assert.equal(seen.length, 0)
}))
test('limits each visitor and the whole day', async () => {
  await withTutor({ perMinute: 2 }, async (post) => { await post(msg('1')); await post(msg('2')); assert.equal((await post(msg('3'))).status, 429) })
  await withTutor({ perDay: 1 }, async (post) => { await post(msg('1')); assert.match((await post(msg('2'))).data.error, /limit for today/) })
})
const models = () => seen.map((s) => s.body.model)
const down = (code = 503) => ({ code, body: { error: { message: 'high demand' } } })
test('an overloaded Gemini goes straight to the backup model, without waiting to try again', () => withTutor({}, async (post) => {
  next = (m) => (m === 'gemini-3.8-flash' ? down() : ok('backup'))
  assert.equal((await post(msg('q'))).data.output, 'backup')
  assert.deepEqual(models(), ['gemini-3.8-flash', 'gemini-3.5-flash-lite'])
  seen = []; next = down()
  const r = await post(msg('q', 's2'))
  assert.deepEqual([r.status, seen.length], [503, 2])
  assert.match(r.data.error, /very busy/)
}))
test('a busy model rests for a while, so the next answers come from the working one straight away', () => withTutor({ busyRestMs: 80 }, async (post) => {
  next = (m) => (m === 'gemini-3.8-flash' ? down() : ok('backup'))
  await post(msg('one'))
  seen = []; next = ok('fast')
  assert.equal((await post(msg('two', 's2'))).data.output, 'fast')
  assert.deepEqual(models(), ['gemini-3.5-flash-lite'])
  await new Promise((r) => setTimeout(r, 100))
  seen = []
  await post(msg('three', 's3'))
  assert.deepEqual(models(), ['gemini-3.8-flash'])
}))
test('a resting model is still asked when the working one fails too', () => withTutor({}, async (post) => {
  next = (m) => (m === 'gemini-3.8-flash' ? down() : ok('backup'))
  await post(msg('one'))
  seen = []; next = (m) => (m === 'gemini-3.8-flash' ? ok('main is back') : down())
  assert.equal((await post(msg('two', 's2'))).data.output, 'main is back')
  assert.deepEqual(models(), ['gemini-3.5-flash-lite', 'gemini-3.8-flash'])
}))
test('with only one model an overloaded Gemini is tried once more', () => withTutor({ backupModel: '' }, async (post) => {
  next = (m, n) => (n === 1 ? down() : ok('second try'))
  assert.equal((await post(msg('q'))).data.output, 'second try')
  assert.deepEqual(models(), ['gemini-3.8-flash', 'gemini-3.8-flash'])
}))
test('a hanging model is not waited for twice', () => withTutor({ attemptMs: 100 }, async (post) => {
  next = (m) => (m === 'gemini-3.8-flash' ? { hang: true } : ok('backup'))
  assert.equal((await post(msg('q'))).data.output, 'backup')
  assert.deepEqual(models(), ['gemini-3.8-flash', 'gemini-3.5-flash-lite'])
}))
test('problems that trying again cannot fix are not retried', () => withTutor({}, async (post) => {
  for (const code of [400, 403, 404]) { seen = []; next = down(code); await post(msg('q')); assert.equal(seen.length, 1, String(code)) }
}))
test('a used-up quota goes straight to the backup model', () => withTutor({}, async (post) => {
  next = (m) => (m === 'gemini-3.8-flash' ? down(429) : ok('backup'))
  assert.equal((await post(msg('q'))).data.output, 'backup')
  assert.deepEqual(models(), ['gemini-3.8-flash', 'gemini-3.5-flash-lite'])
  seen = []; next = down(429)
  const r = await post(msg('q', 's2'))
  assert.deepEqual([r.status, models()], [503, ['gemini-3.5-flash-lite', 'gemini-3.8-flash']]) // the used-up model now rests, so it is asked last
  assert.match(r.data.error, /quota/)
}))
test('a used-up quota is not asked again when there is no backup model', () => withTutor({ backupModel: '' }, async (post) => {
  next = down(429)
  assert.match((await post(msg('q'))).data.error, /quota/)
  assert.equal(seen.length, 1)
}))
test('a conversation continues when the model changes, without the other model’s private steps', () => withTutor({ busyRestMs: 0 }, async (post) => {
  next = (m) => (m === 'gemini-3.8-flash' ? down() : ok('from backup'))
  await post(msg('one'))
  seen = []; next = ok('from main')
  await post(msg('two'))
  assert.deepEqual(seen[0].body.input.map((i) => i.type), ['user_input', 'model_output', 'user_input'])
}))
test('without a backup model a hang still ends with a clear message', () => withTutor({ backupModel: '', attemptMs: 80, timeoutMs: 300 }, async (post) => {
  next = { hang: true }
  assert.equal((await post(msg('q'))).status, 504)
}))
test('a visitor cannot dodge the limit by faking an address', () => withTutor({ perMinute: 1, trustProxy: true }, async (post) => {
  assert.equal((await post(msg('1'), { 'cf-connecting-ip': '203.0.113.5', 'x-forwarded-for': '1.1.1.1' })).status, 200)
  assert.equal((await post(msg('2'), { 'cf-connecting-ip': '203.0.113.5', 'x-forwarded-for': '2.2.2.2' })).status, 429)
  assert.equal((await post(msg('3'), { 'cf-connecting-ip': '203.0.113.6' })).status, 200)
}))

/* ---- free plan ---- */
const freeMsg = (chatInput, visitorId, usage) => ({ ...msg(chatInput), visitorId, ...(usage ? { usage } : {}) })
test('free plan: answers are counted, then the visitor waits, then free questions come back', () => withTutor({ freeQuestions: 3, freeWaitMs: 150 }, async (post) => {
  let token
  for (const n of [1, 2, 3]) {
    const r = await post(freeMsg('q', 'visitor-aaaa', token))
    assert.deepEqual([r.status, r.data.usage.used, r.data.usage.limit, r.data.usage.waitHours], [200, n, 3, 150 / 3600000])
    token = r.data.usage.token
  }
  const first = (await post(freeMsg('q', 'visitor-aaaa', token))).data.usage
  assert.ok(first.resetAt > Date.now())
  const r = await post(freeMsg('q', 'visitor-aaaa', token))
  assert.equal(r.status, 429)
  assert.equal(r.data.limited, true)
  assert.match(r.data.error, /used your 3 free questions.*Applettek Pro/)
  assert.equal(seen.length, 3) // Gemini isn't asked once the free questions are used
  assert.equal((await post(freeMsg('q', 'visitor-bbbb'))).status, 200) // other visitors are not affected
  await new Promise((done) => setTimeout(done, 170))
  const back = await post(freeMsg('q', 'visitor-aaaa', token))
  assert.deepEqual([back.status, back.data.usage.used, back.data.usage.resetAt], [200, 1, null])
}))
test('free plan: the count survives the server restarting or sleeping', async () => {
  let token
  await withTutor({ freeQuestions: 2 }, async (post) => {
    token = (await post(freeMsg('q', 'visitor-cccc'))).data.usage.token
    token = (await post(freeMsg('q', 'visitor-cccc', token))).data.usage.token
  })
  await withTutor({ freeQuestions: 2 }, async (post) => {
    const r = await post(freeMsg('q', 'visitor-cccc', token))
    assert.deepEqual([r.status, r.data.limited], [429, true])
  })
})
test("free plan: a changed token, another visitor's token or an old token can't reset the count", () => withTutor({ freeQuestions: 2 }, async (post) => {
  const t1 = (await post(freeMsg('q', 'visitor-dddd'))).data.usage.token
  await post(freeMsg('q', 'visitor-dddd', t1))
  assert.equal((await post(freeMsg('q', 'visitor-dddd', t1))).status, 429) // reusing the older token
  const [text, sig] = t1.split('.')
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(text, 'base64url')), v: 'visitor-eeee', used: 0 })).toString('base64url')
  const r = await post(freeMsg('q', 'visitor-eeee', `${forged}.${sig}`))
  assert.deepEqual([r.status, r.data.usage.used], [200, 1]) // the forged token is ignored, so it counts as a new visitor
  assert.equal((await post(freeMsg('q', 'visitor-ffff', 'not-a-token'))).status, 200)
}))
test('free plan: failed answers are not counted, and without a browser id the address is counted', () => withTutor({ freeQuestions: 1 }, async (post) => {
  next = { code: 500, body: {} }
  assert.equal((await post(freeMsg('q', 'visitor-gggg'))).status, 502)
  next = ok('fine')
  assert.equal((await post(freeMsg('q', 'visitor-gggg'))).data.usage.used, 1)
  assert.equal((await post(msg('q'))).status, 200)
  assert.equal((await post(msg('q'))).status, 429)
}))
test('free plan can be switched off, and its settings come from the environment', async () => {
  await withTutor({ freeQuestions: 0, trialMs: 0 }, async (post) => {
    for (let i = 0; i < 5; i++) { const r = await post(msg(String(i))); assert.deepEqual([r.status, 'usage' in r.data], [200, false]) }
  })
  const { freePlan } = await import('../server/tutor.mjs')
  assert.deepEqual(freePlan({ FREE_QUESTIONS: '0', FREE_WAIT_HOURS: '6', FREE_TRIAL_DAYS: '14' }), { freeQuestions: 0, freeWaitMs: 6 * 3600000, trialMs: 14 * 86400000 })
  assert.deepEqual(freePlan({ FREE_QUESTIONS: 'lots', FREE_WAIT_HOURS: '' }), { freeQuestions: undefined, freeWaitMs: undefined, trialMs: undefined })
  assert.equal(freePlan({ FREE_TRIAL_DAYS: '0' }).trialMs, 0)
})

/* ---- one-week free trial ---- */
test('the free trial lasts a week by default, and the tutor reports when it ends', () => withTutor({}, async (post) => {
  const r = await post(freeMsg('q', 'visitor-trial-a'))
  assert.equal(r.status, 200)
  const { trialStart, trialEndsAt } = r.data.usage
  assert.ok(Math.abs(trialStart - Date.now()) < 5000)
  assert.equal(trialEndsAt - trialStart, 7 * 86400000)
}))
test('after the free trial the tutor asks for Applettek Pro, even after a restart or without the token', async () => {
  let token
  await withTutor({ trialMs: 150 }, async (post) => {
    token = (await post(freeMsg('q', 'visitor-trial-b'))).data.usage.token
    await new Promise((done) => setTimeout(done, 170))
    const asked = seen.length
    const r = await post(freeMsg('q', 'visitor-trial-b', token))
    assert.equal(r.status, 402)
    assert.equal(r.data.trialEnded, true)
    assert.match(r.data.error, /free trial has ended.*Applettek Pro/)
    assert.equal(seen.length, asked) // Gemini isn't asked
    assert.equal((await post(freeMsg('q', 'visitor-trial-b'))).status, 402) // dropping the token doesn't start a new trial
    assert.equal((await post(freeMsg('q', 'visitor-trial-new'))).status, 200) // a new visitor has their own trial
  })
  await withTutor({ trialMs: 150 }, async (post) => {
    assert.equal((await post(freeMsg('q', 'visitor-trial-b', token))).status, 402) // the token carries the start
  })
})
test('a Pro pass keeps the tutor open after the trial; FREE_TRIAL_DAYS=0 means no trial limit', async () => {
  await withTutor({ trialMs: 1, accountOf: async () => ({ email: 'pro-1', premium: true }) }, async (post) => {
    await new Promise((done) => setTimeout(done, 20))
    const r = await post({ ...freeMsg('q', 'visitor-trial-c'), pro: 'a-pass' })
    assert.deepEqual([r.status, r.data.premium], [200, true])
  })
  await withTutor({ trialMs: 0 }, async (post) => {
    const r = await post(freeMsg('q', 'visitor-trial-d'))
    assert.equal(r.status, 200)
    assert.equal('trialEndsAt' in r.data.usage, false)
  })
})

/* ---- syllabus ---- */
test('a question outside the syllabus is refused without asking Gemini, and is not counted', () => withTutor({ freeQuestions: 5 }, async (post) => {
  const r = await post({ ...msg('[Student level: Grade 6, Middle school (6-8)] What is an atom bomb?'), visitorId: 'visitor-syl1' })
  assert.match(r.data.output, /^Sorry, that question is out of your syllabus.*Grade 6 subjects/)
  assert.equal(seen.length, 0)
  assert.equal(r.data.usage.used, 0)
}))
test("every question carries the student's syllabus rules to Gemini", () => withTutor({}, async (post) => {
  await post(msg('[Student level: Grade 6, Middle school (6-8)] Explain ratios'))
  assert.match(seen[0].body.system_instruction, /This student is in Grade 6, Middle school \(6-8\)[\s\S]*- Earth Science: /)
  assert.match(seen[0].body.system_instruction, /Reply with exactly this and nothing more:\nSorry, that question is out of your syllabus/)
}))
test("Gemini's out-of-syllabus replies are passed on but not counted; timetables skip the syllabus check", () => withTutor({ freeQuestions: 5 }, async (post) => {
  next = ok('Sorry, that question is out of your syllabus, so I can’t answer it. I can help with your Grade 6 subjects: Math.')
  const r = await post({ ...msg('[Student level: Grade 6, Middle school (6-8)] Who won the World Cup?'), visitorId: 'visitor-syl2' })
  assert.equal(r.data.usage.used, 0)
  next = ok('| Date | Time needed |')
  const t = await post({ ...msg('timetable: Grade 6, Middle school (6-8), subject: Math, exam date: 2027-01-10, topics: Ratios'), visitorId: 'visitor-syl2', usage: r.data.usage.token })
  assert.equal(t.data.usage.used, 1)
  assert.doesNotMatch(seen.at(-1).body.system_instruction, /Stay inside the syllabus/)
}))

/* ---- photos, files and speech to text ---- */
const png = Buffer.from('fake-png').toString('base64')
test('photos and files go to Gemini with the question', () => withTutor({}, async (post) => {
  const r = await post({ ...msg('[Student level: Grade 9, High school (9-12)] Solve question 2'), attachments: [{ name: 'hw.png', type: 'image/png', data: png }] })
  assert.equal(r.status, 200)
  assert.deepEqual(seen[0].body.input.at(-1).content, [{ type: 'text', text: '[Student level: Grade 9, High school (9-12)] Solve question 2' }, { type: 'image', data: png, mime_type: 'image/png' }])
  assert.match(seen[0].body.system_instruction, /attach photos or files/)
}))
test('a photo sent without a question asks the tutor to help with what it shows', () => withTutor({}, async (post) => {
  await post({ ...msg('[Student level: Grade 6, Middle school (6-8)] '), attachments: [{ name: 'hw.png', type: 'image/png', data: png }] })
  assert.match(seen[0].body.input.at(-1).content[0].text, /sent this file without typing a question/)
}))
test('a file the tutor cannot read is refused before Gemini is asked', () => withTutor({}, async (post) => {
  const r = await post({ ...msg('q'), attachments: [{ name: 'essay.docx', type: 'application/msword', data: 'AAAA' }] })
  assert.deepEqual([r.status, seen.length], [415, 0])
  assert.match(r.data.error, /essay\.docx/)
}))
test('only the latest two questions keep their photos in the chat memory', () => withTutor({}, async (post) => {
  for (const q of ['one', 'two', 'three']) await post({ ...msg(q), attachments: [{ name: `${q}.png`, type: 'image/png', data: png }] })
  seen = []; await post(msg('four'))
  const kinds = seen[0].body.input.filter((i) => i.type === 'user_input').map((i) => i.content.map((c) => c.type).join('+'))
  assert.deepEqual(kinds, ['text+text', 'text+image', 'text+image', 'text'])
}))
test('speech to text: a recording becomes text, is not counted as a free question, and odd files are refused', () => withTutor({ freeQuestions: 1 }, async (post) => {
  next = ok('What is photosynthesis?')
  const audio = { type: 'audio/ogg;codecs=opus', data: Buffer.from('ogg').toString('base64') }
  const r = await post({ action: 'transcribe', audio, visitorId: 'visitor-talk' })
  assert.deepEqual([r.status, r.data], [200, { text: 'What is photosynthesis?' }])
  assert.deepEqual(seen[0].body.input[0].content[1], { type: 'audio', data: audio.data, mime_type: 'audio/ogg' })
  assert.match(seen[0].body.system_instruction, /exactly what is said/)
  assert.equal((await post({ ...msg('q'), visitorId: 'visitor-talk' })).status, 200) // the free question is still there
  assert.equal((await post({ action: 'transcribe', audio: { type: 'video/mp4', data: 'AAAA' } })).status, 415)
  assert.equal((await post({ action: 'transcribe', audio: { type: 'audio/ogg', data: 'A'.repeat(10 * 1024 * 1024) } })).status, 413) // 7.5 MB
}))

// Study tools
test('a "Quiz:" message asks Gemini for the quiz as JSON, inside the syllabus rules', () => withTutor({}, async (post) => {
  await post(msg('[Student level: Grade 9, High school (9-12)] Quiz: 5 multiple-choice questions, medium difficulty, about Biology: cells.'))
  assert.match(seen[0].body.system_instruction, /Stay inside the syllabus[\s\S]*Reply with only one JSON object/)
  await post(msg('[Student level: Grade 9, High school (9-12)] What is a quiz show?', 's2'))
  assert.doesNotMatch(seen[1].body.system_instruction, /JSON object/)
}))
const jpeg = Buffer.from('fake-jpeg').toString('base64')
const pic = () => ({ code: 200, body: { id: 'p', status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'image', data: jpeg, mime_type: 'image/jpeg' }] }] } })
const picture = (prompt, extra = {}) => ({ action: 'picture', prompt, style: 'diagram', level: 'Grade 6, Middle school (6-8)', visitorId: 'visitor-pics', ...extra })
// The stand-in answers the image model with a picture and the text model with the explanation.
const picOrText = (model) => (model.includes('image') ? pic() : ok('The water cycle shows how water moves around Earth.'))
test('pictures: made with the image model, explained in simple words, counted per student each day, and capped for the server', () => withTutor({ imagesPerDay: 2, imagesDayMax: 3 }, async (post) => {
  next = picOrText
  const r = await post(picture('the water cycle'))
  assert.deepEqual([r.status, r.data], [200, { image: { type: 'image/jpeg', data: jpeg }, explanation: 'The water cycle shows how water moves around Earth.', pictures: { used: 1, limit: 2 } }])
  const body = seen.find((x) => x.body.model.includes('image')).body, explain = seen.find((x) => !x.body.model.includes('image')).body
  assert.equal(body.model, 'gemini-3.1-flash-lite-image')
  assert.deepEqual(body.response_format, { type: 'image', mime_type: 'image/jpeg', aspect_ratio: '1:1', image_size: '1K' })
  assert.match(body.input[0].text, /labelled educational diagram[\s\S]*Grade 6[\s\S]*the water cycle[\s\S]*safe and suitable for children/)
  assert.equal(body.system_instruction, undefined)
  assert.match(explain.system_instruction, /Grade 6[\s\S]*short, brief explanation[\s\S]*simple words/)
  assert.match(explain.input.at(-1).content[0].text, /a diagram of: the water cycle/)
  assert.equal((await post(picture('a volcano'))).data.pictures.used, 2)
  const full = await post(picture('a leaf'))
  assert.deepEqual([full.status, full.data.pictures], [429, { used: 2, limit: 2 }])
  assert.equal((await post(picture('a leaf', { visitorId: 'visitor-other' }))).status, 200)
  const capped = await post(picture('a leaf', { visitorId: 'visitor-third' }))
  assert.match(capped.data.error, /all the pictures it can today/)
  assert.equal(seen.length, 6) // three pictures, each with its explanation
}))
test('pictures: a picture is still shown when its explanation fails', () => withTutor({}, async (post) => {
  next = (model) => (model.includes('image') ? pic() : { code: 400, body: { error: { message: 'bad' } } })
  const r = await post(picture('the water cycle'))
  assert.deepEqual([r.status, r.data.explanation, r.data.image.data], [200, '', jpeg])
}))
test('pictures: unsafe or empty requests are refused without asking Gemini', () => withTutor({}, async (post) => {
  for (const p of ['a soldier with a gun', 'a bloody battle', 'how to make a bomb']) {
    const r = await post(picture(p))
    assert.deepEqual([r.status, r.data.refused], [422, true], p)
  }
  assert.equal((await post(picture('hi'))).status, 400)
  assert.equal((await post(picture('x'.repeat(401)))).status, 413)
  assert.equal(seen.length, 0)
}))
test('pictures: Gemini answering without a picture is explained', () => withTutor({}, async (post) => {
  next = ok('I cannot draw that.') // the image model sends only words
  const none = await post(picture('a map of rivers'))
  assert.deepEqual([none.status, /another way/.test(none.data.error)], [422, true])
}))
// Gemini's free tier: image models answer 429, so the text model draws the picture as SVG.
const SVG = '<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="#eef"/><circle cx="500" cy="500" r="200" fill="url(#g)"/><text x="40" y="60">Leaf</text></svg>'
const freeTier = (drawing = `Here it is:\n<svg viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="#eef"/><text x="40" y="60">Leaf</text></svg>`) => (model) => {
  if (model.includes('image')) return { code: 429, body: { error: { message: 'limit: 0 requests per day on Free Tier' } } }
  return /illustrator/.test(seen.at(-1).body.system_instruction) ? ok(drawing) : ok('A leaf makes food from sunlight.')
}
test('pictures: with a free-tier key the text model draws the picture, and the image model is skipped after its refusal', () => withTutor({}, async (post) => {
  next = freeTier()
  const r = await post(picture('a leaf'))
  assert.equal(r.status, 200)
  assert.equal(r.data.image.type, 'image/svg+xml')
  const svg = Buffer.from(r.data.image.data, 'base64').toString('utf8')
  assert.match(svg, /^<svg width="1024" height="1024" xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 1024 1024">[\s\S]*Leaf[\s\S]*<\/svg>$/)
  assert.equal(r.data.explanation, 'A leaf makes food from sunlight.')
  const drawing = seen.find((x) => /illustrator/.test(x.body.system_instruction ?? '')).body
  assert.match(drawing.input.at(-1).content[0].text, /a leaf/)
  assert.match(drawing.system_instruction, /only one complete SVG[\s\S]*Never use <script>/)
  seen = []
  assert.equal((await post(picture('a flower'))).status, 200)
  assert.ok(!seen.some((x) => x.body.model.includes('image'))) // not asked again for an hour
}))
test('pictures: a drawing that is not a picture is explained; PICTURE_ENGINE paint and draw', async () => {
  await withTutor({}, async (post) => {
    next = freeTier('NO')
    const r = await post(picture('a leaf'))
    assert.deepEqual([r.status, /couldn’t draw/.test(r.data.error)], [422, true])
  })
  await withTutor({ pictureEngine: 'paint' }, async (post) => {
    next = freeTier()
    const r = await post(picture('a leaf'))
    assert.deepEqual([r.status, /isn’t available right now/.test(r.data.error)], [503, true])
  })
  await withTutor({ pictureEngine: 'draw' }, async (post) => {
    next = freeTier()
    seen = []
    assert.equal((await post(picture('a leaf'))).data.image.type, 'image/svg+xml')
    assert.ok(!seen.some((x) => x.body.model.includes('image')))
  })
})
test('drawn pictures are cleaned: no scripts, events, links, outside files or animation', () => {
  const dirty = `<svg viewBox="0 0 10 10"><!-- x --><script>alert(1)</script><rect onclick="steal()" onload='x' fill="url(#g)" style="fill:url(http://evil.test/a)" width="5" height="5"/>
<image href="http://evil.test/a.png"/><a href="http://evil.test"><text>Hi</text></a><use href="#g"/><use xlink:href="http://evil.test#x"/><animate attributeName="x"/><foreignObject><div>x</div></foreignObject></svg>`
  const svg = cleanSvg(dirty)
  assert.doesNotMatch(svg, /script|onclick|onload|evil|<image|<a\b|animate|foreignObject|<!--/)
  assert.match(svg, /fill="url\(#g\)"/); assert.match(svg, /<use href="#g"\/>/); assert.match(svg, /<text>Hi<\/text>/)
  assert.equal(cleanSvg('NO'), null)
  assert.equal(cleanSvg('<svg viewBox="0 0 1 1"></svg>'), null) // nothing drawn
  assert.equal(cleanSvg(`<svg>${'<rect/>'.repeat(60000)}</svg>`), null) // too big
})
