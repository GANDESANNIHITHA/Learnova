// Themes after logging in: favourite cartoon characters for K-12, career avatars for college and master's.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { CAREERS, CHARACTERS, applyTheme, patternUrl, quoteOfTheDay, themeFor, themeMessage, themePref, themeStyle } from '../src/themes.js'

let vite, ui, art
before(async () => {
  vite = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true }, esbuild: { jsx: 'automatic' } })
  ui = await vite.ssrLoadModule('/src/ThemePanel.jsx')
  art = await vite.ssrLoadModule('/src/ThemeArt.jsx')
})
after(async () => { await vite?.close() })
const html = (el, props) => renderToStaticMarkup(createElement(el, props))

test('K-12 students get a cartoon character; college and master\'s students get a career avatar', () => {
  assert.equal(themeFor('elem').id, 'dino')
  assert.equal(themeFor('middle').id, 'space')
  assert.equal(themeFor('high').id, 'robot')
  assert.equal(themeFor('elem').kind, 'kid')
  assert.deepEqual([themeFor('college').kind, themeFor('college').name], ['career', 'Future Software Engineer'])
  assert.equal(themeFor('masters').name, 'Future Data Scientist')
  // Their own choice wins, and each level group keeps its own.
  const prefs = { kidTheme: 'unicorn', careerAvatar: 'doctor' }
  assert.equal(themeFor('high', prefs).name, 'Sparkle Unicorn')
  assert.equal(themeFor('masters', prefs).name, 'Future Doctor')
  assert.equal(themePref('elem'), 'kidTheme'); assert.equal(themePref('college'), 'careerAvatar')
  assert.equal(themeFor('elem', { kidTheme: 'classic' }).kind, 'classic')
  assert.equal(themeFor('elem', { kidTheme: 'not-a-theme' }).id, 'dino')
})

test('every character and career has its own colours, pattern and words', () => {
  for (const t of [...CHARACTERS, ...CAREERS]) {
    for (const c of [t.brand, t.brand2, t.soft, t.bg]) assert.match(c, /^#[0-9a-f]{6}$/)
    assert.equal(t.pattern.length, 3)
  }
  for (const c of CHARACTERS) assert.ok(c.hello.length > 10)
  for (const c of CAREERS) assert.equal(c.quotes.length, 3)
  const doc = themeFor('college', { careerAvatar: 'doctor' })
  const days = [1, 2, 3].map((d) => quoteOfTheDay(doc, new Date(2026, 11, d)))
  assert.equal(new Set(days).size, 3) // a new quote each day
  assert.equal(themeMessage(themeFor('elem')), "Rawr! Let's stomp through today's lessons together!")
  assert.match(patternUrl(themeFor('elem')), /^url\("data:image\/svg\+xml,/)
  assert.ok(decodeURIComponent(patternUrl(themeFor('elem'))).includes('🦕'))
})

test('the theme colours the page, and comes off again (classic look, or logging out)', () => {
  const props = new Map(), el = { style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k) }, dataset: {} }
  const undo = applyTheme(themeFor('elem', { kidTheme: 'ocean' }), el)
  assert.equal(props.get('--brand'), '#0277bd')
  assert.equal(el.dataset.theme, 'kid ocean')
  undo()
  assert.equal(props.size, 0); assert.equal(el.dataset.theme, undefined)
  assert.deepEqual(themeStyle(themeFor('elem', { kidTheme: 'classic' })), {})
})

test('the sidebar card shows the character or the career avatar with a motivating quote', () => {
  const kid = html(ui.ThemeBuddy, { theme: themeFor('elem', { kidTheme: 'hero' }), onChange() {} })
  assert.match(kid, /aria-label="My character"/)
  assert.match(kid, /Brainy the Hero/)
  assert.match(kid, /Every hero trains/)
  assert.match(kid, /<svg class="theme-art buddy-figure"/)
  const career = html(ui.ThemeBuddy, { theme: themeFor('college', { careerAvatar: 'lawyer' }), onChange() {} })
  assert.match(career, /🎯 My career goal/)
  assert.match(career, /Future Lawyer/)
  assert.match(career, /“[^”]+”/)
  assert.match(html(ui.ThemeBuddy, { theme: themeFor('elem', { kidTheme: 'classic' }), onChange() {} }), /Choose a theme/)
})

test('the picker offers characters to K-12 students and career avatars to college students', () => {
  const kids = html(ui.ThemePicker, { levelId: 'middle', theme: themeFor('middle'), onPick() {}, onClose() {} })
  assert.match(kids, /Pick your favourite character/)
  for (const c of CHARACTERS) assert.ok(kids.includes(`<span>${c.name}</span>`), c.name)
  assert.match(kids, /aria-pressed="true"[^>]*><svg[\s\S]*?<span>Astro Cat<\/span>/)
  assert.match(kids, /Classic StudyMate/)
  const college = html(ui.ThemePicker, { levelId: 'college', theme: themeFor('college'), onPick() {}, onClose() {} })
  assert.match(college, /Pick your career avatar/)
  for (const c of CAREERS) assert.ok(college.includes(`Future ${c.title}`), c.title)
  for (const c of CHARACTERS) assert.equal(html(art.Character, { id: c.id }).startsWith('<svg class="theme-art'), true)
  for (const c of CAREERS) assert.equal(html(art.CareerAvatar, { id: c.id }).startsWith('<svg class="theme-art'), true)
})
