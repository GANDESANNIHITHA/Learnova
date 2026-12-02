# StudyMate UI

React interface for the studymate n8n chat workflow.

## Run

    npm install
    npm run dev        # open the address it prints (usually http://localhost:5173)

## Publish for users

    npm run build      # upload the dist/ folder to Netlify, Vercel, GitHub Pages (set Vite `base`) etc.

## Settings

- `.env` → `VITE_CHAT_URL` is the Chat URL from the "When chat message received" node.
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
