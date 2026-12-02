// India: Government of India DoPT list for 2027 (O.M. 12/2/2023-JCA, 16 July 2026, Delhi offices).
// Moon-based dates can shift by a day, and states differ. Add next year's list here when it is published.
const IN_PUBLIC_2027 = [
  ['2027-01-26', 'Republic Day'], ['2027-03-10', 'Id-ul-Fitr'], ['2027-03-23', 'Holi'], ['2027-03-26', 'Good Friday'],
  ['2027-04-15', 'Ram Navami'], ['2027-04-19', 'Mahavir Jayanti'], ['2027-05-17', 'Id-ul-Zuha (Bakrid)'],
  ['2027-05-20', 'Buddha Purnima'], ['2027-06-16', 'Muharram'], ['2027-08-15', 'Independence Day'],
  ['2027-08-15', 'Milad-un-Nabi'], ['2027-08-25', 'Janmashtami'], ['2027-10-02', 'Gandhi Jayanti'],
  ['2027-10-09', 'Dussehra'], ['2027-10-29', 'Diwali'], ['2027-11-14', "Guru Nanak's Birthday"], ['2027-12-25', 'Christmas Day'],
]
const IN_FESTIVALS_2027 = [
  ['2027-01-01', "New Year's Day"], ['2027-01-14', 'Makar Sankranti / Magha Bihu'], ['2027-01-15', 'Pongal / Guru Gobind Singh Jayanti'],
  ['2027-02-11', 'Basant Panchami'], ['2027-02-19', 'Shivaji Jayanti'], ['2027-02-20', 'Guru Ravidas Jayanti'],
  ['2027-03-02', 'Dayananda Saraswati Jayanti'], ['2027-03-05', 'Jamat-ul-Vida'], ['2027-03-06', 'Maha Shivratri'],
  ['2027-03-22', 'Holika Dahan / Dolyatra'], ['2027-03-28', 'Easter Sunday'], ['2027-04-07', 'Ugadi / Gudi Padwa / Cheti Chand'],
  ['2027-04-14', 'Vaisakhi / Vishu / Tamil New Year'], ['2027-04-15', 'Bengali New Year / Bohag Bihu'],
  ['2027-05-09', 'Rabindranath Tagore Jayanti'], ['2027-07-05', 'Rath Yatra'], ['2027-08-15', 'Parsi New Year'],
  ['2027-08-17', 'Raksha Bandhan'], ['2027-09-04', 'Ganesh Chaturthi'], ['2027-09-12', 'Onam'],
  ['2027-10-06', 'Dussehra (Saptami)'], ['2027-10-07', 'Dussehra (Ashtami)'], ['2027-10-08', 'Dussehra (Navami)'],
  ['2027-10-15', 'Valmiki Jayanti'], ['2027-10-18', 'Karwa Chauth'], ['2027-10-28', 'Naraka Chaturdashi'],
  ['2027-10-30', 'Govardhan Puja'], ['2027-10-31', 'Bhai Dooj'], ['2027-11-04', 'Chhath Puja'],
  ['2027-11-24', 'Guru Tegh Bahadur Martyrdom Day'], ['2027-12-12', "Hazrat Ali's Birthday"], ['2027-12-24', 'Christmas Eve'],
]
const IN_FIXED = [['01-26', 'Republic Day'], ['08-15', 'Independence Day'], ['10-02', 'Gandhi Jayanti'], ['12-25', 'Christmas Day']]
const item = (isPublic) => ([date, name]) => ({ date, name, isPublic })

function india(year) {
  if (year === 2027) return { list: [...IN_PUBLIC_2027.map(item(true)), ...IN_FESTIVALS_2027.map(item(false))], partial: false }
  return { list: [...IN_FIXED.map(([d, n]) => item(true)([`${year}-${d}`, n])), item(false)([`${year}-01-01`, "New Year's Day"])], partial: true }
}

const cache = new Map()
function getJson(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url, { signal: AbortSignal.timeout(15000) }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.status === 204 ? [] : r.json()
    }).catch((e) => { cache.delete(url); throw e }))
  }
  return cache.get(url)
}

export async function listCountries() {
  const all = await getJson('https://date.nager.at/api/v3/AvailableCountries')
  return [...all.map((c) => ({ code: c.countryCode, name: c.name })), { code: 'IN', name: 'India' }]
    .sort((a, b) => a.name.localeCompare(b.name))
}

// -> { list: [{ date, name, isPublic }], warning }
export async function getHolidays(country, from, to) {
  if (!country) return { list: [], warning: '' }
  const list = [], partial = []
  for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) {
    if (country === 'IN') { const r = india(y); list.push(...r.list); if (r.partial) partial.push(y); continue }
    for (const h of await getJson(`https://date.nager.at/api/v3/PublicHolidays/${y}/${country}`)) {
      const name = h.localName && h.localName !== h.name ? `${h.name} (${h.localName})` : h.name
      list.push({ date: h.date, name, isPublic: !!h.global && h.types.includes('Public') })
    }
  }
  const inRange = list.filter((h) => h.date >= from && h.date < to).sort((a, b) => a.date.localeCompare(b.date))
  return { list: inRange, warning: partial.length ? `Only fixed-date Indian holidays are known for ${partial.join(', ')}. Add other festivals as days off below.` : '' }
}
