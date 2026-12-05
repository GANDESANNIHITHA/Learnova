// Themes after logging in. K-12 students pick a favourite cartoon character (original StudyMate characters),
// which colours the app and the chat background. College and master's students pick a career avatar that keeps them motivated.

// For students from kindergarten to grade 12.
export const CHARACTERS = [
  { id: 'dino', name: 'Dino Pal', emoji: '🦖', brand: '#2e9d55', brand2: '#7cb342', soft: '#e3f4e8', bg: '#f0f9f2', pattern: ['🌿', '🦕', '🍃'],
    hello: "Rawr! Let's stomp through today's lessons together!" },
  { id: 'robot', name: 'Robo Buddy', emoji: '🤖', brand: '#00838f', brand2: '#5c6bc0', soft: '#dff4f6', bg: '#eff9fb', pattern: ['⚙️', '🔋', '✨'],
    hello: 'Beep boop! Ready to power up your brain?' },
  { id: 'space', name: 'Astro Cat', emoji: '🐱', brand: '#5b3fd1', brand2: '#c2410c', soft: '#ece7ff', bg: '#f4f1ff', pattern: ['⭐', '🪐', '🌙'],
    hello: "Purr-fect! Let's blast off into learning!" },
  { id: 'unicorn', name: 'Sparkle Unicorn', emoji: '🦄', brand: '#c2185b', brand2: '#7c3aed', soft: '#fce4f1', bg: '#fff3f9', pattern: ['🌈', '✨', '💖'],
    hello: 'Sparkle on! Every question you ask makes you shine.' },
  { id: 'ocean', name: 'Octo Pal', emoji: '🐙', brand: '#0277bd', brand2: '#00897b', soft: '#e0f2fb', bg: '#eef8fd', pattern: ['🫧', '🐠', '🐚'],
    hello: "Eight arms, zero worries. Let's dive into learning!" },
  { id: 'hero', name: 'Brainy the Hero', emoji: '🦸', brand: '#d32f2f', brand2: '#ef6c00', soft: '#fdeae7', bg: '#fff5f0', pattern: ['⚡', '💥', '⭐'],
    hello: 'Every hero trains. Today, you train your brain!' },
]

// For associate, bachelor's and master's students: who they are working to become.
export const CAREERS = [
  { id: 'engineer', title: 'Software Engineer', emoji: '💻', brand: '#3450d8', brand2: '#0284c7', soft: '#e6ebff', bg: '#f3f6fd', pattern: ['💡', '⌨️', '🚀'],
    quotes: ['Every great engineer was once a beginner who kept debugging.', 'Small commits every day build big projects.', 'Break it, fix it, understand it. That is how skills are built.'] },
  { id: 'doctor', title: 'Doctor', emoji: '🩺', brand: '#0f766e', brand2: '#16a34a', soft: '#ddf3ef', bg: '#f0f9f7', pattern: ['🩺', '💚', '📖'],
    quotes: ['Every hour you study today is a patient you will help tomorrow.', 'Steady effort beats last-minute cramming, in medicine and in life.', 'Care starts with knowledge. You are building yours right now.'] },
  { id: 'datasci', title: 'Data Scientist', emoji: '📊', brand: '#6d28d9', brand2: '#0891b2', soft: '#efe7fd', bg: '#f6f3fd', pattern: ['📊', '🔍', '💡'],
    quotes: ['Great insights start with curious questions. Keep asking them.', 'One concept a day adds up to real expertise.', 'Patterns hide in data and in habits. Build good ones.'] },
  { id: 'business', title: 'Entrepreneur', emoji: '🚀', brand: '#c2410c', brand2: '#ca8a04', soft: '#fdeee4', bg: '#fdf7f1', pattern: ['🚀', '📈', '💡'],
    quotes: ['Big companies start as small ideas worked on every day.', 'Learn fast, try often, keep going.', 'Your future business is built on what you learn this week.'] },
  { id: 'lawyer', title: 'Lawyer', emoji: '⚖️', brand: '#1e3a8a', brand2: '#a16207', soft: '#e5eaf7', bg: '#f3f5fb', pattern: ['⚖️', '📚', '✒️'],
    quotes: ['Strong arguments are built one careful reading at a time.', 'Preparation is your best case.', 'Justice needs people who did the work. Keep doing yours.'] },
  { id: 'designer', title: 'Designer', emoji: '🎨', brand: '#be185d', brand2: '#d97706', soft: '#fce6ef', bg: '#fdf4f7', pattern: ['🎨', '✏️', '✨'],
    quotes: ['Every masterpiece started as a rough sketch. Keep sketching.', 'Practice turns ideas into craft.', 'Make it, learn from it, make it better.'] },
]

export const KID_LEVELS = ['elem', 'middle', 'high']
const KID_DEFAULT = { elem: 'dino', middle: 'space', high: 'robot' }
const CAREER_DEFAULT = { college: 'engineer', masters: 'datasci' }
export const CLASSIC = { kind: 'classic', id: 'classic', name: 'Classic StudyMate' }

// The theme for this student: their chosen character (K-12) or career avatar (college and master's).
// 'classic' turns the theme off. Until they choose, each level starts with a friendly default.
export function themeFor(levelId, prefs = {}) {
  if (KID_LEVELS.includes(levelId)) {
    if (prefs.kidTheme === 'classic') return CLASSIC
    const c = CHARACTERS.find((x) => x.id === prefs.kidTheme) ?? CHARACTERS.find((x) => x.id === KID_DEFAULT[levelId])
    return { kind: 'kid', ...c }
  }
  if (prefs.careerAvatar === 'classic') return CLASSIC
  const c = CAREERS.find((x) => x.id === prefs.careerAvatar) ?? CAREERS.find((x) => x.id === (CAREER_DEFAULT[levelId] ?? 'engineer'))
  return { kind: 'career', ...c, name: `Future ${c.title}` }
}
// Which preference a choice is saved in, so each level group keeps its own choice.
export const themePref = (levelId) => (KID_LEVELS.includes(levelId) ? 'kidTheme' : 'careerAvatar')

// A career quote that changes each day.
export function quoteOfTheDay(theme, date = new Date()) {
  if (!theme.quotes?.length) return ''
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
  return theme.quotes[day % theme.quotes.length]
}
// What the theme says to the student.
export const themeMessage = (theme, date) => (theme.kind === 'kid' ? theme.hello : theme.kind === 'career' ? quoteOfTheDay(theme, date) : '')

// A faint repeating pattern of the theme's emoji, for the page and chat backgrounds.
export function patternUrl(theme) {
  if (!theme.pattern) return 'none'
  const [a, b, c] = theme.pattern, o = theme.kind === 'career' ? 0.13 : 0.2
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><g opacity="${o}" font-size="26" font-family="Segoe UI Emoji,Apple Color Emoji,Noto Color Emoji,sans-serif">`
    + `<text x="14" y="40">${a}</text><text x="104" y="76">${b}</text><text x="40" y="140">${c}</text><text x="128" y="164">${a}</text></g></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
// The CSS colours and pattern for a theme (none for the classic look).
export function themeStyle(theme) {
  if (theme.kind === 'classic') return {}
  return { '--brand': theme.brand, '--brand-2': theme.brand2, '--brand-soft': theme.soft, '--bg': theme.bg, '--theme-pattern': patternUrl(theme) }
}
// Puts the theme on the page (body), and takes it off again when the student logs out.
export function applyTheme(theme, el = globalThis.document?.body) {
  if (!el) return () => {}
  const style = themeStyle(theme)
  for (const [k, v] of Object.entries(style)) el.style.setProperty(k, v)
  if (theme.kind === 'classic') delete el.dataset.theme; else el.dataset.theme = `${theme.kind} ${theme.id}`
  return () => { for (const k of Object.keys(style)) el.style.removeProperty(k); delete el.dataset.theme }
}
