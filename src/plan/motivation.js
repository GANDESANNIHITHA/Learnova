// Daily motivation for the dashboard: one quote a day, the same all day and different from yesterday's.
import { toDate } from './dates.js'

export const QUOTES = [
  ['The beautiful thing about learning is that nobody can take it away from you.', 'B.B. King'],
  ['Education is the most powerful weapon which you can use to change the world.', 'Nelson Mandela'],
  ['The more that you read, the more things you will know. The more that you learn, the more places you\'ll go.', 'Dr. Seuss'],
  ['Nothing in life is to be feared, it is only to be understood.', 'Marie Curie'],
  ['Imagination is more important than knowledge.', 'Albert Einstein'],
  ['It does not matter how slowly you go as long as you do not stop.', 'Confucius'],
  ['You miss 100% of the shots you don\'t take.', 'Wayne Gretzky'],
  ['Success is the sum of small efforts, repeated day in and day out.', 'Robert Collier'],
  ['One child, one teacher, one book, one pen can change the world.', 'Malala Yousafzai'],
  ['Don\'t let what you cannot do interfere with what you can do.', 'John Wooden'],
  ['Hard work beats talent when talent doesn\'t work hard.', 'Tim Notke'],
  ['Start where you are. Use what you have. Do what you can.', 'Arthur Ashe'],
  ['I am always ready to learn although I do not always like being taught.', 'Winston Churchill'],
  ['Curiosity is the wick in the candle of learning.', 'William Arthur Ward'],
  ['Develop a passion for learning. If you do, you will never cease to grow.', 'Anthony J. D\'Angelo'],
  ['Change is the end result of all true learning.', 'Leo Buscaglia'],
  ['Learning never exhausts the mind.', 'Leonardo da Vinci'],
  ['Act as if what you do makes a difference. It does.', 'William James'],
  ['The capacity to learn is a gift; the ability to learn is a skill; the willingness to learn is a choice.', 'Brian Herbert'],
  ['Mistakes are proof that you are trying.', 'Unknown'],
  ['Strive for progress, not perfection.', 'Unknown'],
  ['Small steps every day add up to big results.', 'Unknown'],
  ['Focus today. Build your dream career tomorrow.', 'Applettek'],
  ['Learn. Grow. Earn with Integrity.', 'Applettek'],
].map(([text, author]) => ({ text, author }))

// Today's quote. `skip` moves on to the next ones, for the "Another quote" button.
export function dailyQuote(today, skip = 0) {
  const days = Math.floor(toDate(today).getTime() / 86400000)
  const i = (((days + skip) % QUOTES.length) + QUOTES.length) % QUOTES.length
  return QUOTES[i]
}
