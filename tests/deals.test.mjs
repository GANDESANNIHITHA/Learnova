import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEALS, DEAL_CATEGORIES, ageNote, couponStatus, dealsFor, makeCoupon, sortCoupons, toggleSaved } from '../src/deals.js'

const TODAY = '2026-12-18'
const LEVEL_IDS = ['elem', 'middle', 'high', 'college', 'masters']

test('every offer is complete and links to an official https page', () => {
  const ids = new Set()
  for (const d of DEALS) {
    assert.ok(!ids.has(d.id), `${d.id} is listed twice`); ids.add(d.id)
    assert.ok(d.name && d.offer && d.how, d.id)
    assert.ok(DEAL_CATEGORIES.includes(d.category), `${d.id}: ${d.category}`)
    assert.ok(['free', 'discount'].includes(d.kind), d.id)
    assert.match(d.url, /^https:\/\/[^\s]+$/, d.id)
    assert.ok(d.levels.length && d.levels.every((l) => LEVEL_IDS.includes(l)), d.id)
    assert.ok(!/\$\d/.test(d.offer), `${d.id} shows a price, which can go out of date`)
  }
  for (const l of LEVEL_IDS) assert.ok(dealsFor(l).length >= 4, `few offers for ${l}`)
})

test('filters offers by level, type, free, search and saved', () => {
  const elem = dealsFor('elem')
  assert.ok(elem.every((d) => d.levels.includes('elem')))
  assert.ok(!elem.some((d) => d.id === 'spotify'))
  assert.ok(dealsFor('elem', { showAll: true }).length === DEALS.length)
  assert.ok(dealsFor('college', { freeOnly: true }).every((d) => d.kind === 'free'))
  assert.ok(dealsFor('college', { category: 'Music & video' }).every((d) => d.category === 'Music & video'))
  assert.deepEqual(dealsFor('college', { query: 'SPOTIFY' }).map((d) => d.id), ['spotify'])
  assert.deepEqual(dealsFor('college', { savedOnly: true, saved: ['azure'] }).map((d) => d.id), ['azure'])
  const list = dealsFor('college') // free offers first
  assert.ok(list.findIndex((d) => d.kind === 'discount') > list.findLastIndex((d) => d.kind === 'free'))
  assert.deepEqual(toggleSaved(toggleSaved([], 'a'), 'a'), [])
})

test('age notes', () => {
  const spotify = DEALS.find((d) => d.id === 'spotify'), khan = DEALS.find((d) => d.id === 'khan')
  assert.deepEqual(ageNote(spotify, 15), { text: 'For ages 18+', tooYoung: true })
  assert.deepEqual(ageNote(spotify, 20), { text: 'Ages 18+', tooYoung: false })
  assert.match(ageNote(spotify).text, /Ages 18\+ · Under 18\? Ask a parent/)
  assert.deepEqual(ageNote(khan, 25), { text: '', tooYoung: false })
})

test('coupons: added, sorted and marked by expiry', () => {
  assert.equal(makeCoupon({ store: '', code: 'X' }, 'a', TODAY), null)
  assert.equal(makeCoupon({ store: 'Shop', code: '', offer: '' }, 'a', TODAY), null)
  assert.equal(makeCoupon({ store: 'Shop', code: 'X', expires: 'soon' }, 'a', TODAY), null)
  const c = makeCoupon({ store: ' Book  Shop ', code: 'SAVE 10', offer: '10% off' }, 'a', TODAY)
  assert.deepEqual([c.store, c.code], ['Book Shop', 'SAVE10'])
  const at = (expires, extra = {}) => ({ ...c, expires, ...extra })
  assert.equal(couponStatus(at(''), TODAY).state, 'ok')
  assert.deepEqual(couponStatus(at('2026-12-18'), TODAY), { state: 'soon', text: 'Expires today' })
  assert.deepEqual(couponStatus(at('2026-12-21'), TODAY), { state: 'soon', text: 'Expires in 3 days' })
  assert.equal(couponStatus(at('2027-01-30'), TODAY).state, 'ok')
  assert.equal(couponStatus(at('2026-12-01'), TODAY).state, 'expired')
  assert.equal(couponStatus(at('2027-01-30', { used: true }), TODAY).state, 'used')
  const list = [at('2026-12-01', { id: 'old' }), at('', { id: 'none' }), at('2027-02-01', { id: 'later' }), at('2026-12-20', { id: 'soon' })]
  assert.deepEqual(sortCoupons(list, TODAY).map((x) => x.id), ['soon', 'later', 'none', 'old'])
})
