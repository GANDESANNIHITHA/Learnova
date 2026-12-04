# StudyMate UI

React interface for StudyMate. The chatbot uses the StudyMate tutor on Render (`server/tutor.mjs`); the n8n workflow still works if `VITE_CHAT_URL` points to it.

## Run

    npm install
    npm run dev        # open the address it prints (usually http://localhost:5173)

## Publish for users

    npm run build      # upload the dist/ folder to Netlify, Vercel, GitHub Pages (set Vite `base`) etc.

## Settings

- `VITE_CHAT_URL` in `.env.example` is the chatbot address used by the live sites: the Render tutor (`https://studymate-ui-tutor.onrender.com/chat`). For n8n, use the Chat URL from the "When chat message received" node.
- The workflow must stay published with "Make Chat Publicly Available" on.
- If you restrict "Allowed Origins (CORS)" on that node, add your site's address.

## Notes

- The chat URL is visible to anyone using the site and has no login, so anyone can call it and use your model quota.
- Messages containing "timetable", "study plan", "schedule", "planner" or "exam plan" go to the Timetable Agent.
- Accounts, chat history and study hours are stored only in the user's browser. They do not sync between devices. Passwords are stored as salted hashes. There is no password reset.
- The login is not real security: anyone with access to the browser can read the saved data. Use a hosted auth service
  and database before relying on it, and protect the chat webhook on the server.
- Reopened chats show saved messages; the tutor's own memory of them may have reset.

## Live site and automatic deploys

- Live at https://gandesannihitha.github.io/studymate-ui/
- Every push to `main` runs `.github/workflows/deploy.yml`, which builds and publishes to GitHub Pages (about 1 minute).
- In VS Code, committing from Source Control also pushes (`git.postCommitCommand`), so commit = deploy.
  Or run the task **Publish (commit all + push)** (Terminal → Run Task).
- **Dev server** task / **StudyMate (dev server)** debug config run the app locally at http://localhost:5173.

### Auto-publish on save

- The VS Code task **Auto-publish on save** starts when this folder is opened (VS Code asks once to allow automatic tasks). Or run `npm run auto`.
- About 6 seconds after your last save it builds, commits everything and pushes to `main`; the live site updates about a minute later.
- It does not publish if the build fails, if a file looks like it holds a secret, or on any branch other than `main`.
- To pause it: Terminal → Terminate Task → **Auto-publish on save**.

## Study planner

Made in the browser (`src/plan/`), tested with `npm test`:

- **Reminders:** downloads an .ics file with alerts, plus "Add to Google" links. There is no live calendar sync.
- **Revising:** mark sessions Done / Half / Missed, then Revise plan. Unmarked past sessions count as missed.
- **Automatic rescheduling:** missed days are rescheduled when the app is open (can be turned off or undone). Catch-up is 30 minutes a day until the time is recovered.
- **Email and SMS:** open the student's own app with the plan filled in. Automatic sending would need a server.
- **Scores:** typed in or imported from CSV. Weak topics get more time.
- **Holidays, weather, trips:** Nager.Date (country), a built-in India 2027 list, Open-Meteo (city, about 16 days), and trips from an .ics file read locally.
- **Start date:** from today up to 12 months before the exam, with a recommended date.
- India's festival dates need adding to `src/plan/holidays.js` each year (source: the DoPT holiday order).

## Voice recorder

The microphone button beside the question box records voice notes (up to 10 minutes each), kept only in the browser (`src/voiceNotes.js`). Speech to text is optional and uses the browser's own service, so it isn't available everywhere. Audio is never sent to the tutor, only text the student chooses to send.

## Tutor without n8n

`server/tutor.mjs` answers the same messages as the n8n workflow, using Gemini.

- **In VS Code:** put `GEMINI_API_KEY=...` in `.env` (never in `.env.example`, which is public) and run `npm run dev`. The chatbot then uses the local tutor. If the line is there but empty, the chatbot says the key is missing. Without the line it uses `VITE_CHAT_URL`.
- **Test and debug the chatbot:** `npm run test:chat`, or Run and Debug → **Test chatbot** in VS Code (breakpoints work). It uses stand-ins, so it needs no key, n8n or internet.
- **Hosted:** `render.yaml` sets up the website and the tutor on Render; Render asks for `GEMINI_API_KEY` once, when the Blueprint is created. To run the tutor elsewhere use `npm run tutor` (`/chat` and `/health`) and set `VITE_CHAT_URL` to its `/chat` address when building the site.
- The model is `gemini-3.8-flash` unless `GEMINI_MODEL` is set. If it is overloaded, out of quota or takes over 15 seconds, the backup `gemini-3.5-flash-lite` (`GEMINI_BACKUP_MODEL`) answers instead, and the main model is skipped for 5 minutes (30 after a used-up quota) so later answers stay fast. The website also wakes the sleeping Render tutor as soon as it opens. Google may use free-tier messages to improve its products.
- Limits: 15 messages a minute per visitor, 400 a day in total, and only the listed websites. Chats are kept in memory for an hour.

## Free plan and Premium

- Each visitor gets **40 AI tutor questions**. When they are used up, more come back **7 hours** after the last one. The planner, Improve low marks, calendar and voice notes stay unlimited.
- The tutor server enforces it (`server/tutor.mjs`). Change it with `FREE_QUESTIONS` and `FREE_WAIT_HOURS` on Render or in `.env` (`FREE_QUESTIONS=0` turns the limit off). Only answered questions count.
- The count is kept in a signed token in the browser, so it survives Render's free server sleeping or restarting. Clearing the browser's data starts a new count; stopping that needs real accounts on a server.
- **Premium** (unlimited questions) shows as "coming soon": no payments are set up, so nothing can be bought yet. Adding them needs a payment provider account (for example Stripe) and real sign-in.

## Staying inside the syllabus

- The tutor answers only questions from the student's own grade and subjects (`server/syllabus.mjs`, using `src/curriculum.js`). Anything else gets: "Sorry, that question is out of your syllabus, so I can't answer it. I can help with your Grade 6 subjects: …".
- Refused at once, without asking Gemini, at every level: how to make weapons, explosives or drugs; news and current politics (wars going on now, new or proposed bills and laws, elections); medical help (with a pointer to a parent, school nurse or doctor); and trip, journey or travel planning. K-8 students are also refused questions about bombs, missiles or terrorism.
- Everything else is judged by Gemini with the student's syllabus in its instructions, so a Grade 11 US History question about the atomic bomb in World War II is still answered. AI judgement can occasionally be wrong either way.
- Out-of-syllabus replies don't use up free questions.
