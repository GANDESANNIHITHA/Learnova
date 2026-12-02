// Auto-publish: save a file -> build check -> commit -> push to main -> GitHub Actions redeploys the site.
// Started by the VS Code task "Auto-publish on save", or with: npm run auto
// Stop it (trash icon on its terminal, or Ctrl+C) whenever you want to work without publishing.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const CHECK_MS = 2000 // how often to look for changes
const QUIET_MS = Number(process.env.AUTO_PUBLISH_QUIET_MS || 6000) // wait until you stop saving for this long
const RETRY_MS = 30000 // wait before retrying a failed push
const LOCK_STALE_MS = 180000
const BRANCH = 'main'
const SITE = 'https://gandesannihitha.github.io/studymate-ui/'
// The repo is public, so anything that looks like a secret stops the publish.
const SECRET_NAME = /^\.env($|\.(?!example$))|\.(pem|key|pfx|p12)$|^id_(rsa|ed25519|ecdsa)|credentials.*\.json$/i
const SECRET_TEXT = /-----BEGIN [A-Z ]*PRIVATE KEY-----|\bsk-[A-Za-z0-9_-]{20,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}|\bAKIA[0-9A-Z]{16}\b|\bAIza[0-9A-Za-z_-]{35}/
const MAX_BYTES = 20 * 1024 * 1024

const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' }
const git = (...args) => {
  const r = spawnSync('git', args, { encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024 })
  return { ok: r.status === 0, out: r.stdout || '', err: (r.stderr || r.error?.message || '').trim() }
}
const log = (msg) => console.log(`[${new Date().toLocaleTimeString()}] ${msg}`)
let lastNotice = ''
const notice = (msg) => { if (msg !== lastNotice) log(msg); lastNotice = msg } // don't repeat the same message every check

const top = git('rev-parse', '--show-toplevel')
if (!top.ok) { console.error('Not a git repository.'); process.exit(1) }
process.chdir(top.out.trim())
const gitDir = git('rev-parse', '--absolute-git-dir').out.trim()

// Only one watcher per repo. A running watcher keeps refreshing the lock, so one left by a killed watcher goes stale.
const lock = join(gitDir, 'auto-publish.lock')
const running = (pid) => { try { process.kill(pid, 0); return true } catch (e) { return e.code === 'EPERM' } }
if (existsSync(lock)) {
  const pid = Number(readFileSync(lock, 'utf8'))
  if (pid && running(pid) && Date.now() - statSync(lock).mtimeMs < LOCK_STALE_MS) { console.error(`Auto-publish is already running (process ${pid}).`); process.exit(0) }
}
writeFileSync(lock, String(process.pid))
process.on('exit', () => { try { if (readFileSync(lock, 'utf8') === String(process.pid)) rmSync(lock) } catch {} })
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(0))

// Changed files as [{ path, deleted }], or null if git failed.
function changes() {
  const r = git('status', '--porcelain', '-z', '-uall', '--no-renames')
  if (!r.ok) return null
  return r.out.split('\0').filter(Boolean).map((e) => {
    const path = e.slice(3)
    return { path, deleted: !existsSync(path) }
  })
}
const fingerprint = (list) => {
  const h = createHash('sha1')
  for (const { path, deleted } of list) {
    h.update(path)
    if (!deleted) { const s = statSync(path, { throwIfNoEntry: false }); if (s) h.update(`${s.mtimeMs}:${s.size}`) }
  }
  return h.digest('hex')
}
function blockedReason() {
  if (git('branch', '--show-current').out.trim() !== BRANCH) return `Paused: not on the ${BRANCH} branch.`
  if (['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'rebase-merge', 'rebase-apply'].some((f) => existsSync(join(gitDir, f))))
    return 'Paused: a merge or rebase is in progress. Finish it in Source Control.'
  return ''
}
function secretIn(list) {
  for (const { path, deleted } of list) {
    if (deleted) continue
    if (SECRET_NAME.test(basename(path))) return `${path} looks like a secrets file`
    const s = statSync(path, { throwIfNoEntry: false })
    if (!s?.isFile()) continue
    if (s.size > MAX_BYTES) return `${path} is larger than 20 MB`
    if (SECRET_TEXT.test(readFileSync(path, 'latin1'))) return `${path} seems to contain a secret key`
  }
  return ''
}
function build() {
  const r = spawnSync('npm run build', { shell: true, encoding: 'utf8', env })
  if (r.status !== 0) console.log(`${r.stdout}\n${r.stderr}`.trim())
  return r.status === 0
}
function push() {
  let r = git('push', 'origin', BRANCH)
  if (!r.ok && /rejected|fetch first|non-fast-forward/.test(r.err)) {
    log('GitHub has newer changes. Getting those first...')
    const p = git('pull', '--rebase', '--autostash', 'origin', BRANCH)
    if (!p.ok) {
      git('rebase', '--abort')
      log('Your change conflicts with one on GitHub. It is saved and committed on this computer, but not published. Pull in Source Control and fix the conflict.')
      return false
    }
    r = git('push', 'origin', BRANCH)
  }
  if (!r.ok) { log(`Push failed, will retry: ${r.err}`); return false }
  log(`Pushed to GitHub. In about a minute, reload ${SITE}`)
  return true
}

let seen = '', since = 0, rejected = '', retryAt = 0
function check() {
  const why = blockedReason()
  if (why) return notice(why)
  const list = changes()
  if (!list) return

  if (!list.length) {
    seen = rejected = ''
    const ahead = Number(git('rev-list', '--count', `origin/${BRANCH}..${BRANCH}`).out)
    if (ahead > 0 && Date.now() >= retryAt) { if (push()) retryAt = 0; else retryAt = Date.now() + RETRY_MS }
    return
  }

  const now = fingerprint(list)
  if (now === rejected) return // already reported; wait for the next save
  if (now !== seen) { seen = now; since = Date.now(); return }
  if (Date.now() - since < QUIET_MS) return

  const secret = secretIn(list)
  if (secret) { rejected = now; return log(`NOT published: ${secret}. The repo is public. Remove it or add it to .gitignore.`) }

  log(`Changed: ${list.map((c) => c.path).join(', ')}. Checking that it builds...`)
  if (!build()) { rejected = now; return log('NOT published: the build failed (see above). The live site is unchanged. Fix it and save again.') }

  // Saved again, or switched branch, during the build? Start over.
  const after = changes()
  if (!after || fingerprint(after) !== now || blockedReason()) return

  const names = list.map((c) => basename(c.path))
  const message = `Update ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}`
  const add = git('add', '-A')
  const commit = add.ok ? git('commit', '-m', message) : add
  if (!commit.ok) { rejected = now; return log(`Commit failed: ${commit.err || commit.out.trim()}`) }
  log(`Committed: ${message}`)
  lastNotice = ''
  retryAt = push() ? 0 : Date.now() + RETRY_MS
}

log('Auto-publish is ON: saving a file publishes it to the live site.')
function loop() {
  try { writeFileSync(lock, String(process.pid)) } catch {}
  try { check() } catch (e) { notice(`Error: ${e.message}`) }
  setTimeout(loop, CHECK_MS)
}
loop()
