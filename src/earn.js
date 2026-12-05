// Student earning: part-time jobs a student may do at their age, and a log of what they earn.
// Age rules follow the US federal child labor rules (the Fair Labor Standards Act), which the app's US curriculum
// matches. States can be stricter, and many ask for a work permit under 18, so the page says to check locally.
// Everything here is plain logic, so it is tested in tests/earn.test.mjs.
import { addDays, toDate, weekday } from './plan/dates.js'
import { weekStart } from './plan/week.js'

export const MIN_AGE = 14 // the Earn page opens at this age
export const COLLEGE_LEVELS = ['college', 'masters']

// Whole years between a birth date and a day, both 'YYYY-MM-DD'. null if the date is missing or impossible.
export function ageOn(birthDate, today) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) return null
  const [by, bm, bd] = birthDate.split('-').map(Number), [ty, tm, td] = today.split('-').map(Number)
  const check = toDate(birthDate)
  if (check.getMonth() !== bm - 1 || check.getDate() !== bd) return null // e.g. 2010-02-31
  if (birthDate > today) return null
  const age = ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0)
  return age <= 100 ? age : null
}

// What a student of this age may do: shown on the page, and used to check logged hours.
export function ageRules(age) {
  if (age == null || age < MIN_AGE) return {
    band: 'under', open: false, title: `Opens at ${MIN_AGE}`,
    summary: `Part-time jobs open at age ${MIN_AGE}. Until then, focus on school, hobbies and helping at home.`,
    limits: [],
  }
  if (age < 16) return {
    band: '14-15', open: true, title: 'Ages 14 and 15',
    summary: 'You can work in shops, food counters, offices, tutoring and care jobs, with limited hours so school comes first.',
    dayMax: 3, nonSchoolDayMax: 8, weekMax: 18, nonSchoolWeekMax: 40,
    limits: [
      'Up to 3 hours on a school day, and 18 hours in a school week',
      'Up to 8 hours on a non-school day, and 40 hours in a non-school week',
      'Only between 7 AM and 7 PM (until 9 PM from June 1 to Labor Day)',
      'No cooking on fryers or grills, no power mowers or machinery, and no driving',
    ],
  }
  if (age < 18) return {
    band: '16-17', open: true, title: 'Ages 16 and 17',
    summary: 'Most jobs are open to you, except hazardous ones. There is no federal hour limit, but your school and your state may set one.',
    limits: [
      'No hazardous jobs, such as heavy machinery, roofing, or driving as a main job',
      'Keep school first: many states limit hours on school nights',
      'Many states ask for a work permit (working papers) under 18',
    ],
  }
  return {
    band: '18+', open: true, title: '18 and over',
    summary: 'All jobs are open to you. Balance work with your classes so your grades stay strong.',
    limits: ['No age limits on jobs or hours', 'Keep enough time for classes and sleep'],
  }
}

// Typical US pay is a rough guide only: it changes by state, city and employer, and is never below the local minimum wage.
export const JOBS = [
  { id: 'tutor-kids', title: 'Tutor for younger students', category: 'Education', minAge: 14, pay: [12, 25], remote: true,
    about: 'Help younger children with reading, maths or homework, after school or online.',
    needs: ['Good grades in the subject', "A parent's OK for online sessions"] },
  { id: 'babysitter', title: 'Babysitter', category: 'Care', minAge: 14, pay: [10, 18], remote: false,
    about: 'Look after children for families you know, in the evening or at weekends.',
    needs: ['A first aid or babysitting course helps', "Work for families your parent knows"] },
  { id: 'pet-sitter', title: 'Pet sitter or dog walker', category: 'Care', minAge: 14, pay: [10, 20], remote: false,
    about: 'Walk dogs and feed pets for neighbours while they work or travel.',
    needs: ['Comfortable with animals', 'Reliable times'] },
  { id: 'yard-help', title: 'Yard work and snow shovelling', category: 'Outdoor', minAge: 14, pay: [10, 20], remote: false,
    about: 'Rake leaves, weed gardens and shovel snow for neighbours.',
    needs: ['Hand tools only: power mowers are from 16'] },
  { id: 'library-page', title: 'Library page', category: 'Community', minAge: 14, pay: [8, 13], remote: false,
    about: 'Shelve books and help at the desk at your local library.',
    needs: ['Work permit if your state asks for one'] },
  { id: 'grocery', title: 'Grocery bagger or store helper', category: 'Retail', minAge: 14, pay: [8, 14], remote: false,
    about: 'Bag groceries, return carts and stock shelves.',
    needs: ['Work permit if your state asks for one'] },
  { id: 'theater', title: 'Movie theater crew', category: 'Hospitality', minAge: 14, pay: [8, 14], remote: false,
    about: 'Sell tickets and snacks, and keep the cinema clean.',
    needs: ['Evening shifts end by 7 PM if you are under 16'] },
  { id: 'food-counter', title: 'Fast-food counter crew', category: 'Hospitality', minAge: 14, pay: [9, 15], remote: false,
    about: 'Take orders, serve customers and keep the counter clean.',
    needs: ['Cooking and fryers are only from 16'] },
  { id: 'lifeguard', title: 'Lifeguard', category: 'Recreation', minAge: 15, pay: [11, 18], remote: false,
    about: 'Watch swimmers at a pool or beach and keep them safe.',
    needs: ['Lifeguard certification (Red Cross or similar)', 'Strong swimmer'] },
  { id: 'referee', title: 'Youth sports referee or umpire', category: 'Recreation', minAge: 14, pay: [12, 25], remote: false,
    about: 'Referee or umpire games for younger kids in local soccer, baseball or basketball leagues.',
    needs: ['A short referee course from the league', 'Weekend availability'] },
  { id: 'caddie', title: 'Golf caddie', category: 'Recreation', minAge: 14, pay: [10, 20], remote: false,
    about: 'Carry bags and help golfers at a golf course. Tips are common, and some caddies earn college scholarships.',
    needs: ['Able to walk the course', 'Early weekend mornings'] },
  { id: 'crafts', title: 'Sell crafts, art or baked goods', category: 'Self-employed', minAge: 14, pay: [5, 20], remote: false,
    about: 'Make and sell your own crafts, art or baked goods at school fairs, farmers markets or to neighbours.',
    needs: ['Ask a parent first', 'Most online shops need you to be 18, or a parent to run the account'] },
  { id: 'internship', title: 'Paid internship', category: 'Career', minAge: 16, pay: [12, 20], remote: false,
    about: 'Work at a company, hospital, lab or city office over the summer, and try a career before college.',
    needs: ['A short resume', 'Ask your school counselor about summer youth employment programs'] },
  { id: 'retail', title: 'Retail sales associate', category: 'Retail', minAge: 16, pay: [10, 16], remote: false,
    about: 'Help customers, run the till and keep the shop tidy.',
    needs: ['Friendly with customers'] },
  { id: 'camp', title: 'Camp counselor', category: 'Recreation', minAge: 16, pay: [9, 15], remote: false,
    about: 'Lead games and activities at a summer or day camp.',
    needs: ['Summer availability', 'A first aid course helps'] },
  { id: 'host', title: 'Restaurant host or busser', category: 'Hospitality', minAge: 16, pay: [9, 15], remote: false,
    about: 'Greet guests, seat them and clear tables. Tips are often shared.',
    needs: ['Evening and weekend shifts'] },
  { id: 'barista', title: 'Barista or cafe crew', category: 'Hospitality', minAge: 16, pay: [10, 16], remote: false,
    about: 'Make drinks, serve customers and run the till.',
    needs: ['Early or weekend shifts'] },
  { id: 'web-help', title: 'Website and social media help', category: 'Digital', minAge: 16, pay: [12, 25], remote: true,
    about: 'Build simple websites or post for local businesses and clubs.',
    needs: ['A small portfolio of your work', 'Most freelance websites need you to be 18: under 18, work for people you know, with a parent\'s OK'] },
  { id: 'delivery', title: 'Delivery driver', category: 'Delivery', minAge: 18, pay: [12, 20], remote: false,
    about: 'Deliver food or parcels by car, scooter or bike.',
    needs: ["A driver's license and insurance for driving jobs"] },
  { id: 'warehouse', title: 'Warehouse associate', category: 'Logistics', minAge: 18, pay: [15, 20], remote: false,
    about: 'Pick, pack and sort orders in a warehouse.',
    needs: ['Able to stand and lift for a shift'] },
  { id: 'online-tutor', title: 'Online tutor', category: 'Education', minAge: 18, pay: [15, 30], remote: true,
    about: 'Teach school subjects on a tutoring website.',
    needs: ['Strong grades in the subject', 'A quiet place and a good internet connection'] },
  { id: 'freelance', title: 'Freelance writer, designer or coder', category: 'Digital', minAge: 18, pay: [15, 35], remote: true,
    about: 'Take small paid projects such as writing, graphic design, video editing or coding on freelance websites.',
    needs: ['A portfolio of your work', 'Most freelance websites need you to be 18'] },
  { id: 'campus', title: 'Campus job', category: 'Campus', minAge: 18, pay: [10, 16], remote: false, college: true,
    about: 'Work at your college library, dining hall, gym or front desk, around your classes.',
    needs: ['Enrolled at the college', 'Ask your financial aid office about work-study'] },
  { id: 'research-ta', title: 'Research or teaching assistant', category: 'Campus', minAge: 18, pay: [12, 25], remote: false, college: true,
    about: 'Help a professor with research, grading or lab sessions.',
    needs: ['Enrolled at the college', 'Good grades in the subject'] },
]

// How students in the USA usually earn while they study, by stage. Shown on the Earn page.
export const EARNING_SOURCES = [
  { stage: 'Ages 14 and 15', minAge: 14, ways: ['Babysitting and pet sitting', 'Tutoring younger kids', 'Yard work and snow shovelling', 'Grocery stores, movie theaters and food counters', 'Refereeing youth sports and golf caddying'] },
  { stage: 'Ages 16 and 17', minAge: 16, ways: ['Retail shops, cafes and restaurants', 'Summer camps and lifeguarding', 'Paid summer internships and youth employment programs', 'Website and social media help for local businesses'] },
  { stage: 'College (18+)', minAge: 18, ways: ['Campus jobs and Federal Work-Study (ask your financial aid office)', 'Research and teaching assistant jobs', 'Online tutoring and freelancing', 'Delivery and warehouse shifts around classes', 'Paid internships in your field'] },
]

export const CATEGORIES = [...new Set(JOBS.map((j) => j.category))]

// Can this student apply for this job? ok, plus the reason if not.
export function eligibility(job, { age, levelId } = {}) {
  if (age == null) return { ok: false, reason: 'Add your date of birth first.' }
  if (age < job.minAge) return { ok: false, reason: `Opens at ${job.minAge}`, opensIn: job.minAge - age }
  if (job.college && !COLLEGE_LEVELS.includes(levelId)) return { ok: false, reason: 'For college students' }
  return { ok: true, reason: '' }
}

export function jobsFor(profile, { category = 'all', onlyOpen = true, remote = false } = {}) {
  return JOBS.filter((j) => (category === 'all' || j.category === category) && (!remote || j.remote))
    .map((j) => ({ ...j, check: eligibility(j, profile) }))
    .filter((j) => !onlyOpen || j.check.ok)
}

export const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(n) || 0)
export const payRange = ([lo, hi]) => `${money(lo).replace('.00', '')}–${money(hi).replace('.00', '')} an hour`

// One earnings entry, checked and cleaned. Returns null when it can't be saved.
export function makeEntry(raw, id) {
  const hours = Math.round(Number(raw.hours) * 100) / 100
  const rate = Math.round(Number(raw.rate) * 100) / 100
  const tips = Math.round((Number(raw.tips) || 0) * 100) / 100
  const job = String(raw.job ?? '').trim().replace(/\s+/g, ' ').slice(0, 60)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.date ?? '') || !job) return null
  if (!(hours > 0 && hours <= 16) || !(rate >= 0 && rate <= 500) || tips < 0 || tips > 5000) return null
  return { id, date: raw.date, job, hours, rate, tips, note: String(raw.note ?? '').trim().slice(0, 120), amount: Math.round((hours * rate + tips) * 100) / 100 }
}

const sum = (list, key) => Math.round(list.reduce((t, e) => t + (Number(e[key]) || 0), 0) * 100) / 100

export function totals(entries = [], today) {
  const start = weekStart(today), month = today.slice(0, 7)
  const week = entries.filter((e) => e.date >= start && e.date <= addDays(start, 6))
  const thisMonth = entries.filter((e) => e.date.startsWith(month))
  return {
    weekAmount: sum(week, 'amount'), weekHours: sum(week, 'hours'),
    monthAmount: sum(thisMonth, 'amount'), monthHours: sum(thisMonth, 'hours'),
    allAmount: sum(entries, 'amount'), allHours: sum(entries, 'hours'),
    perHour: sum(entries, 'hours') ? Math.round((sum(entries, 'amount') / sum(entries, 'hours')) * 100) / 100 : 0,
  }
}

// Gentle warnings when logged hours go over the limits for 14- and 15-year-olds (weekdays count as school days).
export function hourWarnings(entries = [], age, today) {
  const rules = ageRules(age)
  if (!rules.weekMax) return []
  const start = weekStart(today), end = addDays(start, 6)
  const week = entries.filter((e) => e.date >= start && e.date <= end)
  const out = []
  const hours = sum(week, 'hours')
  if (hours > rules.weekMax) out.push(`You logged ${hours} hours this week. In a school week, the limit at your age is ${rules.weekMax} hours.`)
  const byDay = {}
  for (const e of week) byDay[e.date] = (byDay[e.date] ?? 0) + e.hours
  for (const [day, h] of Object.entries(byDay).sort()) {
    const school = weekday(day) >= 1 && weekday(day) <= 5
    const max = school ? rules.dayMax : rules.nonSchoolDayMax
    if (h > max) out.push(`${toDate(day).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}: ${Math.round(h * 100) / 100} hours. The limit is ${max} hours on a ${school ? 'school' : 'non-school'} day.`)
  }
  return out
}

export function goalProgress(goal, entries = []) {
  const target = Number(goal?.amount) || 0
  if (target <= 0) return null
  const saved = Math.round(sum(entries, 'amount') * (Number(goal.savePercent ?? 50) / 100) * 100) / 100
  return { target, saved: Math.min(saved, target), pct: Math.min(100, Math.round((saved / target) * 100)), left: Math.max(0, Math.round((target - saved) * 100) / 100) }
}

// Stops a cell starting with = + - @ being run as a formula when the file is opened in a spreadsheet.
const cell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` }
export function earningsCsv(entries = []) {
  const rows = [['Date', 'Job', 'Hours', 'Pay per hour (USD)', 'Tips (USD)', 'Earned (USD)', 'Note']]
  for (const e of [...entries].sort((a, b) => a.date.localeCompare(b.date))) rows.push([e.date, e.job, e.hours, e.rate, e.tips, e.amount, e.note])
  return rows.map((r) => r.map(cell).join(',')).join('\r\n')
}

export const INTEGRITY = [
  ['Be honest about your age', 'Employers must follow the law for your age. Never change your date of birth to get a job.'],
  ['School comes first', 'Keep to the hour limits for your age, and keep time for homework and sleep.'],
  ['Record every hour truthfully', 'Log the hours you really worked, so your pay and your records are right.'],
  ['Never pay to get a job', 'A real employer never asks you for money, gift cards or a "starter kit" fee.'],
  ['Keep your details safe', 'Share your Social Security number or bank details only after a written job offer, with a parent.'],
  ['Talk to a trusted adult', 'Tell a parent or guardian where you work and when, and ask your school counselor about work permits.'],
]
