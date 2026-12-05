import { test } from 'node:test'
import assert from 'node:assert/strict'
import { QUOTES, dailyQuote } from '../src/plan/motivation.js'
import { addDays } from '../src/plan/dates.js'
import { accessTerms } from '../src/pro.js'

test('one motivation quote a day: the same all day, a different one tomorrow, and every quote has an author', () => {
  assert.ok(QUOTES.length >= 20)
  for (const q of QUOTES) assert.ok(q.text.length > 10 && q.author, q.text)
  assert.equal(new Set(QUOTES.map((q) => q.text)).size, QUOTES.length)
  const today = '2026-12-06'
  assert.deepEqual(dailyQuote(today), dailyQuote(today))
  assert.notDeepEqual(dailyQuote(today), dailyQuote(addDays(today, 1)))
  assert.deepEqual(dailyQuote(today, 1), dailyQuote(addDays(today, 1))) // "Another quote" moves on
  const month = new Set(Array.from({ length: QUOTES.length }, (_, i) => dailyQuote(addDays(today, i)).text))
  assert.equal(month.size, QUOTES.length) // every quote comes round before any repeats
})

test('the payment page says: One-time payment · Approximately 4 months of access (120 days)', () => {
  assert.equal(accessTerms({ oneTime: true, days: 120 }), 'One-time payment · Approximately 4 months of access (120 days)')
  assert.equal(accessTerms({ oneTime: true, days: 90 }), 'One-time payment · Approximately 3 months of access (90 days)')
  assert.equal(accessTerms({ oneTime: false, days: 30 }), 'Payment · 30 days of access')
})
