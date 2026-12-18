// Deals: free coupons and student discounts in the US, and the student's own coupon wallet.
// Each offer links to the company's own page; offers and prices change, so the page shows no prices.
// Learnova is not paid for these links. To add an offer, add one entry below (and check its official page first).
import { daysBetween } from './plan/dates.js'

const ALL = ['elem', 'middle', 'high', 'college', 'masters']
const TEENS_UP = ['middle', 'high', 'college', 'masters']
const HIGH_UP = ['high', 'college', 'masters']
const COLLEGE = ['college', 'masters']

export const DEAL_CATEGORIES = ['Learning', 'Apps & software', 'Music & video', 'Tech & devices', 'Shopping', 'Money for school', 'Outdoors']

// kind: 'free' (a free coupon or free plan) or 'discount' (a student price). levels: Learnova levels it suits.
// minAge: the youngest age the company allows (students under 18 should ask a parent before signing up).
export const DEALS = [
  { id: 'khan', name: 'Khan Academy', category: 'Learning', kind: 'free', levels: ALL, offer: 'Free lessons and practice in math, science, reading and SAT prep.', how: 'Sign up free; younger students sign up with a parent.', url: 'https://www.khanacademy.org' },
  { id: 'desmos', name: 'Desmos calculators', category: 'Learning', kind: 'free', levels: TEENS_UP, offer: 'Free graphing, scientific and geometry calculators.', how: 'Open it in your browser; no account needed.', url: 'https://www.desmos.com/calculator' },
  { id: 'duolingo', name: 'Duolingo', category: 'Learning', kind: 'free', levels: ALL, offer: 'Learn a language free, a few minutes a day.', how: 'Use the free plan in the app or browser.', url: 'https://www.duolingo.com', minAge: 13 },
  { id: 'libby', name: 'Libby (public library)', category: 'Learning', kind: 'free', levels: ALL, offer: 'Free ebooks and audiobooks with your public library card.', how: 'Get a free library card, then add it in the Libby app.', url: 'https://libbyapp.com' },
  { id: 'github-pack', name: 'GitHub Student Developer Pack', category: 'Apps & software', kind: 'free', levels: HIGH_UP, offer: 'Free developer tools, courses and cloud credits from many companies.', how: 'Apply with proof that you are a student (school email or student ID).', url: 'https://education.github.com/pack', minAge: 13 },
  { id: 'microsoft-365', name: 'Microsoft 365 Education', category: 'Apps & software', kind: 'free', levels: TEENS_UP, offer: 'Word, Excel, PowerPoint and OneNote free for students at eligible schools.', how: 'Sign up with your school email address.', url: 'https://www.microsoft.com/en-us/education/products/microsoft-365' },
  { id: 'canva', name: 'Canva for Education', category: 'Apps & software', kind: 'free', levels: ['elem', 'middle', 'high'], offer: 'Canva’s premium design features free for K-12 students.', how: 'Your teacher invites you to their Canva for Education class.', url: 'https://www.canva.com/education/' },
  { id: 'adobe-express', name: 'Adobe Express for Education', category: 'Apps & software', kind: 'free', levels: ['elem', 'middle', 'high'], offer: 'Free premium Adobe Express for K-12 students to make posters, videos and slides.', how: 'Through your school or teacher.', url: 'https://www.adobe.com/education/express/' },
  { id: 'notion', name: 'Notion for students', category: 'Apps & software', kind: 'free', levels: HIGH_UP, offer: 'Notion’s Plus plan free for notes and projects.', how: 'Sign up with your school email address.', url: 'https://www.notion.com/product/notion-for-education', minAge: 13 },
  { id: 'figma', name: 'Figma for Education', category: 'Apps & software', kind: 'free', levels: HIGH_UP, offer: 'Figma’s professional design tools free for students.', how: 'Apply for education access with proof you are a student.', url: 'https://www.figma.com/education/', minAge: 13 },
  { id: 'autodesk', name: 'Autodesk Education', category: 'Apps & software', kind: 'free', levels: HIGH_UP, offer: 'Free one-year access to AutoCAD, Fusion, Maya and more.', how: 'Create an education account and confirm you are a student.', url: 'https://www.autodesk.com/education/edu-software/overview', minAge: 13 },
  { id: 'jetbrains', name: 'JetBrains for students', category: 'Apps & software', kind: 'free', levels: HIGH_UP, offer: 'Free professional coding tools (IntelliJ IDEA, PyCharm and more).', how: 'Apply with your school email or student ID; renew each year.', url: 'https://www.jetbrains.com/community/education/#students', minAge: 13 },
  { id: 'azure', name: 'Azure for Students', category: 'Apps & software', kind: 'free', levels: COLLEGE, offer: 'Free cloud credit and free services, with no credit card.', how: 'Sign up with your school email address.', url: 'https://azure.microsoft.com/en-us/free/students/', minAge: 18 },
  { id: 'adobe-cc', name: 'Adobe Creative Cloud', category: 'Apps & software', kind: 'discount', levels: HIGH_UP, offer: 'Student price on all Creative Cloud apps (Photoshop, Premiere Pro and more).', how: 'Buy the student plan and confirm you are a student.', url: 'https://www.adobe.com/creativecloud/buy/students.html', minAge: 13 },
  { id: 'spotify', name: 'Spotify Premium Student', category: 'Music & video', kind: 'discount', levels: COLLEGE, offer: 'Premium at a student price.', how: 'Confirm you are at a college or university.', url: 'https://www.spotify.com/us/student/', minAge: 18 },
  { id: 'youtube', name: 'YouTube Premium Student', category: 'Music & video', kind: 'discount', levels: COLLEGE, offer: 'Ad-free YouTube and YouTube Music at a student price.', how: 'Confirm you are at a college or university.', url: 'https://www.youtube.com/premium/student', minAge: 18 },
  { id: 'apple', name: 'Apple Education pricing', category: 'Tech & devices', kind: 'discount', levels: COLLEGE, offer: 'Education prices on Mac and iPad for college students.', how: 'Shop the Apple Education Store; you may be asked to confirm you are a student.', url: 'https://www.apple.com/us-edu/store', minAge: 18 },
  { id: 'samsung', name: 'Samsung Education Offers', category: 'Tech & devices', kind: 'discount', levels: HIGH_UP, offer: 'Student discounts on Galaxy phones, tablets and laptops.', how: 'Confirm you are a student on Samsung’s education store.', url: 'https://www.samsung.com/us/shop/discount-program/education/', minAge: 18 },
  { id: 'prime-student', name: 'Prime Student', category: 'Shopping', kind: 'discount', levels: COLLEGE, offer: 'A free trial, then Amazon Prime at a student price.', how: 'Sign up with your school email address.', url: 'https://www.amazon.com/primestudent', minAge: 18 },
  { id: 'unidays', name: 'UNiDAYS', category: 'Shopping', kind: 'free', levels: HIGH_UP, offer: 'Free membership with student discount codes for many brands.', how: 'Join free and confirm you are a student.', url: 'https://www.myunidays.com/US/en-US', minAge: 16 },
  { id: 'student-beans', name: 'Student Beans', category: 'Shopping', kind: 'free', levels: HIGH_UP, offer: 'Free student discount codes for fashion, food, tech and more.', how: 'Join free and confirm you are a student.', url: 'https://www.studentbeans.com/us', minAge: 16 },
  { id: 'fafsa', name: 'FAFSA', category: 'Money for school', kind: 'free', levels: ['high', 'college', 'masters'], offer: 'The free form for federal grants, work-study and loans for college.', how: 'Fill it in at StudentAid.gov with a parent (if you are a dependent student). It is always free.', url: 'https://studentaid.gov/h/apply-for-aid/fafsa' },
  { id: 'bigfuture', name: 'BigFuture scholarship search', category: 'Money for school', kind: 'free', levels: ['high', 'college'], offer: 'Search free for scholarships that match you.', how: 'Create a free College Board account.', url: 'https://bigfuture.collegeboard.org/pay-for-college/scholarship-search', minAge: 13 },
  { id: 'every-kid-outdoors', name: 'Every Kid Outdoors', category: 'Outdoors', kind: 'free', levels: ['elem'], offer: 'A free pass to national parks and federal lands for US 4th graders and their families.', how: 'A parent prints the pass from the website.', url: 'https://everykidoutdoors.gov' },
]

// The offers for this student: `levelId` (their Learnova level), `category` ('' for all), `freeOnly`, `query` and `saved` ids.
export function dealsFor(levelId, { category = '', freeOnly = false, query = '', savedOnly = false, saved = [], showAll = false } = {}) {
  const q = query.trim().toLowerCase()
  return DEALS
    .filter((d) => showAll || !levelId || d.levels.includes(levelId))
    .filter((d) => !category || d.category === category)
    .filter((d) => !freeOnly || d.kind === 'free')
    .filter((d) => !savedOnly || saved.includes(d.id))
    .filter((d) => !q || [d.name, d.offer, d.category].some((x) => x.toLowerCase().includes(q)))
    .sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'free' ? -1 : 1))
}
// Who can sign up: { text, tooYoung }. `age` is the student's age when known (from the Earn tab), else null.
export function ageNote(deal, age = null) {
  if (age != null && deal.minAge && age < deal.minAge) return { text: `For ages ${deal.minAge}+`, tooYoung: true }
  const parts = [deal.minAge ? `Ages ${deal.minAge}+` : '', age == null || age < 18 ? 'Under 18? Ask a parent before signing up' : ''].filter(Boolean)
  return { text: parts.join(' · '), tooYoung: false }
}
export const toggleSaved = (saved = [], id) => (saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id])

// --- My coupons: codes the student got from a store, a school or a friend, kept with their expiry date ---
export function makeCoupon({ store, code, offer, expires }, id, today) {
  const s = String(store ?? '').replace(/\s+/g, ' ').trim().slice(0, 60)
  const c = String(code ?? '').replace(/\s+/g, '').slice(0, 40)
  if (!s || (!c && !String(offer ?? '').trim())) return null
  if (expires && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) return null
  return { id, store: s, code: c, offer: String(offer ?? '').replace(/\s+/g, ' ').trim().slice(0, 120), expires: expires || '', added: today, used: false }
}
// 'used', 'expired', 'soon' (within 7 days) or 'ok'; with days left when it has an expiry date.
export function couponStatus(c, today) {
  if (c.used) return { state: 'used', text: 'Used' }
  if (!c.expires) return { state: 'ok', text: 'No expiry date' }
  const days = daysBetween(today, c.expires)
  if (days < 0) return { state: 'expired', text: `Expired ${c.expires}` }
  if (days === 0) return { state: 'soon', text: 'Expires today' }
  if (days <= 7) return { state: 'soon', text: `Expires in ${days} day${days > 1 ? 's' : ''}` }
  return { state: 'ok', text: `Expires ${c.expires}` }
}
// Coupons to use first: ones expiring soonest, then ones without a date, then used and expired ones.
export function sortCoupons(coupons = [], today) {
  const rank = (c) => ({ soon: 0, ok: 1, used: 2, expired: 3 })[couponStatus(c, today).state]
  return [...coupons].sort((a, b) => rank(a) - rank(b) || (a.expires || '9999').localeCompare(b.expires || '9999'))
}
