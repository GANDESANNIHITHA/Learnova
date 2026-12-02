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
export function weatherEffect(w, isWeekend) {
  if (!w || w.max == null) return null
  if (w.code >= 95) return { factor: 0.75, text: 'Storm forecast: lighter day, keep notes offline' }
  if (w.max >= 40) return { factor: 0.75, text: `Very hot (${Math.round(w.max)}°C): lighter day, study somewhere cool` }
  if (w.max <= -10) return { factor: 0.75, text: `Very cold (${Math.round(w.max)}°C): lighter day, study at home` }
  if (w.rain >= 5 && (w.chance ?? 100) >= 60) return { factor: 1.25, text: 'Rain forecast: good day to study indoors' }
  if (isWeekend && w.rain < 1 && w.max >= 15 && w.max <= 30) return { factor: 0.75, text: 'Pleasant weekend: lighter day to get outside' }
  return null
}
