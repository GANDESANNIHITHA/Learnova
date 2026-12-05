// Open-Meteo: free, no key, about 16 days ahead. Only the chosen city's name / position is sent.
async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}
export async function findCity(name) {
  const r = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=5&name=${encodeURIComponent(name)}`)
  return (r.results ?? []).map((c) => ({ name: [c.name, c.admin1, c.country].filter(Boolean).join(', '), lat: c.latitude, lon: c.longitude }))
}
// -> { 'YYYY-MM-DD': { code, max, rain, chance } }
export async function getForecast(city) {
  const { daily: d } = await getJson(`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}`
    + '&daily=weather_code,temperature_2m_max,precipitation_sum,precipitation_probability_max&timezone=auto&forecast_days=16')
  return Object.fromEntries(d.time.map((t, i) => [t, {
    code: d.weather_code[i], max: d.temperature_2m_max[i], rain: d.precipitation_sum[i], chance: d.precipitation_probability_max[i],
  }]))
}
// Weather codes for a storm too bad to study through: thunderstorms, violent rain showers, heavy snow, heavy freezing rain.
export const STORM_CODES = new Set([65, 67, 75, 82, 86, 95, 96, 99])
export const STORM_NOTE = 'Storm forecast: no study, the time moves to other days'
const temp = (c) => `${Math.round(c * 9 / 5 + 32)}°F / ${Math.round(c)}°C`
export function weatherEffect(w, isWeekend) {
  if (!w || w.max == null) return null
  if (STORM_CODES.has(w.code)) return { factor: 0, storm: true, text: STORM_NOTE } // the plan is rebuilt around it
  if (w.max >= 40) return { factor: 0.75, text: `Very hot (${temp(w.max)}): lighter day, study somewhere cool` }
  if (w.max <= -10) return { factor: 0.75, text: `Very cold (${temp(w.max)}): lighter day, study at home` }
  if (w.rain >= 5 && (w.chance ?? 100) >= 60) return { factor: 1.25, text: 'Rain forecast: good day to study indoors' }
  if (isWeekend && w.rain < 1 && w.max >= 15 && w.max <= 30) return { factor: 0.75, text: 'Pleasant weekend: lighter day to get outside' }
  return null
}
