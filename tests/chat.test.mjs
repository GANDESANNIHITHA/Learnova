// Chatbot test cases. They use a fake tutor on this computer, so no internet, n8n or Render is needed.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer as createHttp } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

let http, vite, api, html, got = [], respond
const json = (body, status = 200) => (res) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }
const raw = (text, status = 200) => (res) => { res.writeHead(status); res.end(text) }

before(async () => {
  http = createHttp((req, res) => {
    let body = ''
    req.on('data', (c) => { body += c })
    req.on('end', () => { got.push({ method: req.method, ...(req.method === 'GET' ? { url: req.url } : {}), type: req.headers['content-type'], body: body ? JSON.parse(body) : null }); respond(res) })
  })
  await new Promise((r) => http.listen(0, '127.0.0.1', r))
  process.env.VITE_CHAT_URL = `http://127.0.0.1:${http.address().port}/chat`
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  api = await vite.ssrLoadModule('/src/api.js')
  const { default: Message } = await vite.ssrLoadModule('/src/Message.jsx')
  html = (text, role = 'tutor') => renderToStaticMarkup(createElement(Message, { role, text }))
})
after(async () => { await vite?.close(); http?.closeAllConnections(); http?.close() })
const ask = (reply, options) => { got = []; respond = reply; return api.sendMessage('s1', 'What is inertia?', options) }

/* ---- sending ---- */
test('1. sends the question the way the tutor expects', async () => {
  assert.equal(await ask(json({ output: 'Hello' })), 'Hello')
  const { visitorId, ...rest } = got[0].body
  assert.deepEqual({ ...got[0], body: rest }, { method: 'POST', type: 'application/json', body: { action: 'sendMessage', sessionId: 's1', chatInput: 'What is inertia?' } })
  assert.match(visitorId, /^[\w-]{8,80}$/) // lets the tutor count this browser's free questions
})
test('2. understands every answer shape', async () => {
  assert.equal(await ask(json([{ output: 'A' }])), 'A')
  assert.equal(await ask(json({ text: 'B' })), 'B')
  assert.equal(await ask(json({ output: '', text: 'C' })), 'C')
})
test('3. keeps accents, emoji and other scripts', async () => {
  const text = 'नमस्ते 😀 é "quoted" \n new line'
  assert.equal(await ask(json({ output: text })), text)
})

/* ---- when things go wrong ---- */
test('4. an empty or blank answer gives a clear message', async () => {
  for (const body of [{}, [], null, { output: '' }, { output: '   \n ' }]) await assert.rejects(ask(json(body)), /empty answer/, JSON.stringify(body))
})
test('5. an answer that is not text does not reach the screen', async () => {
  for (const output of [{ a: 1 }, ['x'], 42, true]) await assert.rejects(ask(json({ output })), /could not be read/, JSON.stringify(output))
})
test('6. an empty body or a web page instead of JSON gives a clear message', async () => {
  for (const text of ['', '<html>oops</html>', '{"output": "cut o']) await assert.rejects(ask(raw(text)), /could not be read/, text)
})
test('7. server errors say what happened in plain words', async () => {
  await assert.rejects(ask(json({ message: 'x' }, 500)), /not available right now.*500/)
  await assert.rejects(ask(json({}, 503)), /not available right now.*503/)
  await assert.rejects(ask(json({}, 404)), /not switched on.*404/)
  await assert.rejects(ask(json({}, 429)), /too many questions.*429/i)
  await assert.rejects(ask(json({}, 403)), /403/)
})
test('8. a slow tutor times out', async () => {
  await assert.rejects(ask(() => {}, { timeout: 200 }), /too long/)
})
test('9. a dropped connection gives a clear message', async () => {
  await assert.rejects(ask((res) => res.destroy(), { wakeDelays: [] }), /waking up or can't be reached/)
})
test('10. works again after a failure', async () => {
  await assert.rejects(ask(json({}, 500)))
  assert.equal(await ask(json({ output: 'back' })), 'back')
})

/* ---- showing answers ---- */
test('11. shows bold, lists, tables and code', () => {
  assert.match(html('**b**'), /<strong>b<\/strong>/)
  assert.match(html('- one\n- two'), /<li>one<\/li>/)
  assert.match(html('| a | b |\n|---|---|\n| 1 | 2 |'), /table-wrap.*<table>/)
  assert.match(html('```js\nlet x = "$y$"\n```'), /\$y\$/)
})
test('12. shows maths in every common style', () => {
  for (const t of ['$x^2$', '$$x^2$$', '\\(x^2\\)', '\\[x^2\\]', 'so \\[\nx^2\n\\] holds']) assert.match(html(t), /class="katex/, t)
})
test('13. prices are not mistaken for maths', () => {
  for (const t of ['It costs $100 and $200.', 'from $5-$10', 'just $5']) { assert.doesNotMatch(html(t), /katex/, t); assert.match(html(t), /\$\d/, t) }
})
test('14. maths signs inside code are left alone', () => {
  const out = html('Use `\\(x\\)` and\n\n```\n\\[y\\]\n```')
  assert.doesNotMatch(out, /katex/)
  assert.match(out, /\\\(x\\\)/)
})
test('15. broken maths does not break the chat', () => assert.match(html('$\\frac{1}{$ and $\\badcommand$'), /bubble/))
test('16. unsafe links and HTML are blocked', () => {
  const out = html('[x](javascript:alert(1)) <script>alert(1)</script> <img src=x onerror=alert(1)>')
  assert.doesNotMatch(out, /javascript:|<script|<img/)
  assert.match(html('[site](https://example.com)'), /target="_blank" rel="noreferrer"/)
})
test('17. a student message is shown exactly as typed', () => assert.match(html('**hi** <b> $x$', 'user'), /\*\*hi\*\* &lt;b&gt; \$x\$/))
test('18. a damaged saved message does not crash the app', () => {
  for (const bad of [undefined, null, { a: 1 }, 42]) { assert.match(html(bad), /bubble/); assert.match(html(bad, 'user'), /bubble/) }
})

/* ---- conversation rules ---- */
test('19. adds the level to questions, but not to timetable requests', async () => {
  const { outgoing } = await vite.ssrLoadModule('/src/chat.js')
  assert.equal(outgoing('hi', 'High school (9-12)'), '[Student level: High school (9-12)] hi')
  assert.equal(outgoing('timetable: x', 'L'), 'timetable: x')
})
test('20. chats keep their messages, order and title', async () => {
  const { withMessage } = await vite.ssrLoadModule('/src/chat.js')
  let chats = withMessage({}, 'a', { role: 'user', text: 'q'.repeat(80) }, 1)
  chats = withMessage(chats, 'a', { role: 'tutor', text: 'ans' }, 2)
  chats = withMessage(chats, 'b', { role: 'user', text: 'other' }, 3)
  assert.equal(chats.a.title.length, 60)
  assert.deepEqual(chats.a.messages.map((m) => m.role), ['user', 'tutor'])
  assert.equal(chats.a.updated, 2)
  assert.equal(chats.b.messages.length, 1)
})
test('21. only sending the question box empties it', async () => {
  const { draftAfter } = await vite.ssrLoadModule('/src/chat.js')
  assert.equal(draftAfter('my question', 'my question'), '')
  assert.equal(draftAfter('  my question ', 'my question'), '')
  assert.equal(draftAfter('half typed', 'Show me the Physics syllabus'), 'half typed') // subject button or Try again
})

test('22. an answer that stalls or drops halfway is not called damaged', async () => {
  const half = (end) => (res) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.write('{"output": "half'); end?.(res) }
  await assert.rejects(ask(half(), { timeout: 300 }), /too long/)
  await assert.rejects(ask(half((res) => setTimeout(() => res.destroy(), 50)), { wakeDelays: [] }), /waking up or can't be reached/)
})
test('23. our own tutor explains its problems', async () => {
  await assert.rejects(ask(json({ tutor: true, error: 'The tutor has no Gemini key yet.' }, 503)), /no Gemini key/)
  await assert.rejects(ask(json({ error: 'internal detail' }, 503)), /not available right now/)
})
test('24. matrix line breaks in maths are not mistaken for brackets', () => {
  assert.doesNotMatch(html('$$\\begin{matrix}1\\\\[2pt]2\\end{matrix}$$'), /katex-error/)
  assert.match(html('Area \\(r^2\\)2 more'), /class="katex/)
})

// The real vite.config.js, as "npm run dev" uses it, with a stand-in for Gemini.
async function devServer(key, work) {
  const asked = []
  const gemini = createHttp((req, res) => {
    let b = ''
    req.on('data', (c) => { b += c })
    req.on('end', () => {
      asked.push(JSON.parse(b))
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: `answer ${asked.length}` }] }] }))
    })
  })
  await new Promise((r) => gemini.listen(0, '127.0.0.1', r))
  const saved = { ...process.env }
  const cacheDir = mkdtempSync(join(tmpdir(), 'studymate-test-'))
  // A temporary data file, so test questions don't land in the developer's .data/studymate.json.
  Object.assign(process.env, { GEMINI_API_KEY: key, GEMINI_BASE_URL: `http://127.0.0.1:${gemini.address().port}`, STUDYMATE_DATA_FILE: join(cacheDir, 'data.json') })
  const { createLogger } = await import('vite')
  const said = [], customLogger = { ...createLogger('silent'), info: (m) => said.push(m), warn: (m) => said.push(m) }
  const app = await createServer({ configFile: 'vite.config.js', cacheDir, customLogger, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null, open: false }, optimizeDeps: { noDiscovery: true } })
  try {
    await app.listen()
    const base = `http://127.0.0.1:${app.httpServer.address().port}`
    await work({ base, asked, said, chat: async (chatInput, sessionId = 'dev') => { const r = await fetch(`${base}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: base }, body: JSON.stringify({ action: 'sendMessage', sessionId, chatInput }) }); return { status: r.status, data: await r.json() } } })
  } finally {
    await app.close(); gemini.closeAllConnections(); gemini.close(); rmSync(cacheDir, { recursive: true, force: true })
    for (const k of ['GEMINI_API_KEY', 'GEMINI_BASE_URL']) { if (k in saved) process.env[k] = saved[k]; else delete process.env[k] }
  }
}
test('27. opening the website wakes the hosted tutor, but not the one inside VS Code', async () => {
  got = []; respond = json({ ok: true })
  assert.equal(api.wakeTutor(), true)
  for (let i = 0; i < 50 && !got.length; i++) await new Promise((r) => setTimeout(r, 20))
  assert.deepEqual(got.map((g) => [g.method, g.url]), [['GET', '/health']])
})
test('25. the whole chatbot works in VS Code with a key', () => devServer('test-key', async ({ base, chat, asked, said }) => {
  assert.equal((await chat('[Student level: High school (9-12)] What is inertia?')).data.output, 'answer 1')
  assert.equal((await chat('Give an example')).data.output, 'answer 2')
  assert.equal(asked[1].input.length, 3) // remembers the first question and answer
  await chat('timetable: High school, subject: Physics, exam date: 2027-01-20', 'other')
  assert.match(asked[2].system_instruction, /Markdown table/)
  const code = await (await fetch(`${base}/src/api.js`)).text()
  assert.match(code, /\/api\/chat/) // the page talks to the local tutor, not n8n
  assert.doesNotMatch(code, /test-key|n8n/)
  assert.ok(said.some((m) => /running locally/.test(m)))
}))
test('26. an empty key says so instead of failing silently', () => devServer('', async ({ chat, asked, said }) => {
  const r = await chat('What is inertia?')
  assert.equal(r.status, 503)
  assert.match(r.data.error, /no Gemini key/)
  assert.equal(asked.length, 0)
  assert.ok(said.some((m) => /GEMINI_API_KEY is empty/.test(m)))
}))
test('28. the app keeps the free count, sends it back, and explains when free questions are used up', async () => {
  const usage = { token: 'token-1', used: 1, limit: 40, resetAt: null, waitHours: 7 }
  await ask(json({ output: 'ok', usage }))
  assert.deepEqual(api.freeUsage(), usage)
  await ask(json({ output: 'ok' }))
  assert.equal(got[0].body.usage, 'token-1')
  const resetAt = Date.now() + 3 * 3600000
  await assert.rejects(ask(json({ tutor: true, error: 'x', limited: true, usage: { ...usage, token: 'token-2', used: 40, resetAt } }, 429)),
    (e) => e.limited === true && /used your 40 free questions\. More free questions at .+\. Applettek Pro/.test(e.message))
  assert.equal(api.freeUsedUp(api.freeUsage()), true)
  assert.equal(api.freeUsedUp({ used: 40, limit: 40, resetAt: Date.now() - 1 }), false)
})
test('29. an out-of-syllabus reply is shown as a reminder alert, for every grade', async () => {
  const { outOfSyllabusReply, studentContext } = await import('../server/syllabus.mjs')
  for (const label of ['Kindergarten, Elementary (K-5)', 'Grade 6, Middle school (6-8)', 'Grade 12, High school (9-12)', "Associate / Bachelor's", "Master's"]) {
    const page = html(outOfSyllabusReply(studentContext(`[Student level: ${label}] Tell me about atom bombs`)))
    assert.match(page, /syllabus-alert/, label)
    assert.match(page, /Out of syllabus/)
    assert.match(page, /Reminder: Learnova only answers questions from your own grade/)
  }
  assert.match(html("Sorry, that question is out of your syllabus, so I can't answer it."), /syllabus-alert/) // the AI's own wording
  assert.doesNotMatch(html('A ratio compares two amounts.'), /syllabus-alert/)
  assert.doesNotMatch(html('Sorry, that question is out of your syllabus', 'user'), /syllabus-alert/) // a student's own words are never an alert
})
test('30. photos and files show in the chat: small pictures for photos, names for files, and nothing unsafe', async () => {
  const { default: Message } = await vite.ssrLoadModule('/src/Message.jsx')
  const thumb = 'data:image/jpeg;base64,/9j/4AAQ'
  const page = html('Please check', 'user') // a plain message still works
  assert.match(page, /Please check/)
  const withFiles = renderToStaticMarkup(createElement(Message, { role: 'user', text: '', files: [{ name: 'hw.jpg', type: 'image/jpeg', thumb }, { name: 'notes.pdf', type: 'application/pdf', thumb: null }, { name: 'bad', thumb: 'javascript:alert(1)' }] }))
  assert.match(withFiles, new RegExp(`<img src="${thumb.replace(/[/+]/g, '\\$&')}" alt="hw.jpg"`))
  assert.match(withFiles, /📄 notes\.pdf/)
  assert.doesNotMatch(withFiles, /javascript:/)
  assert.doesNotMatch(withFiles, /<p><\/p>/) // no empty text bubble for a photo-only question
})
test('31. photos go with the question, and a photo-only chat gets a title', async () => {
  got = []; respond = json({ output: 'ok' })
  await api.sendMessage('s1', '[Student level: Grade 6, Middle school (6-8)] ', { attachments: [{ id: 'x', name: 'hw.jpg', type: 'image/jpeg', size: 10, data: 'AAAA', thumb: 'data:image/jpeg;base64,AA' }] })
  assert.deepEqual(got[0].body.attachments, [{ name: 'hw.jpg', type: 'image/jpeg', data: 'AAAA' }]) // the small picture stays in the browser
  const { withMessage } = await vite.ssrLoadModule('/src/chat.js')
  assert.equal(withMessage({}, 'c1', { role: 'user', text: '', files: [{ name: 'hw.jpg' }] }).c1.title, 'hw.jpg')
  assert.equal(api.canTranscribe, true)
})
// The fake tutor also sees the app's wake-up pings (GET /health); only the questions (POST) are counted here.
const questions = () => got.filter((g) => g.method === 'POST').length
const onQuestion = (handle) => (res) => (got.at(-1).method === 'POST' ? handle(res, questions()) : json({ ok: true })(res))
test('32. a sleeping or waking tutor: the question is sent again until it answers, and the student is told', async () => {
  const waits = []
  const reply = await ask(onQuestion((res, n) => (n < 3 ? res.destroy() : json({ output: 'awake now' })(res))), { wakeDelays: [5, 5, 5], onWait: (n) => waits.push(n) })
  assert.equal(reply, 'awake now')
  assert.equal(questions(), 3)
  assert.deepEqual(waits, [1, 2])
  assert.ok(got.some((g) => g.method === 'GET' && g.url === '/health')) // it tried to wake the tutor
})
test("33. a gateway page while the server restarts is retried; the tutor's own errors are not", async () => {
  assert.equal(await ask(onQuestion((res, n) => (n === 1 ? raw('<html>Service waking up</html>', 503)(res) : json({ output: 'ok' })(res))), { wakeDelays: [5] }), 'ok')
  assert.equal(questions(), 2)
  await assert.rejects(ask(onQuestion((res) => json({ tutor: true, error: 'The tutor has used up its Gemini quota for now.' }, 503)(res)), { wakeDelays: [5, 5] }), /Gemini quota/)
  assert.equal(questions(), 1) // a real answer from the tutor is shown, not retried
  await assert.rejects(ask((res) => res.destroy(), { wakeDelays: [5, 5] }), /waking up or can't be reached.*Try again/)
})
