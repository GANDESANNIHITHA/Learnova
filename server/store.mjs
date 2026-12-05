// Where accounts, payments and school portals are kept, as small JSON records with keys like "user:ana@example.com".
// - DATABASE_URL (PostgreSQL, e.g. Neon or Render): permanent. Use this for the live site.
// - A file (used by `npm run dev`): kept on this computer.
// - Neither: kept in memory only, and lost whenever the server restarts or Render's free plan puts it to sleep.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export async function createStore({ databaseUrl, file } = {}) {
  if (databaseUrl) return postgres(databaseUrl)
  if (file) return fileStore(file)
  return memory(new Map(), { kind: 'memory', permanent: false })
}

function memory(map, info, save = () => {}) {
  const copy = (v) => (v === undefined ? null : structuredClone(v))
  return {
    ...info,
    async get(key) { return copy(map.get(key)) },
    async put(key, value) { map.set(key, copy(value)); save() },
    async del(key) { map.delete(key); save() },
    async list(prefix) { return [...map].filter(([k]) => k.startsWith(prefix)).map(([key, value]) => ({ key, value: copy(value) })) },
  }
}

function fileStore(file) {
  let map = new Map()
  try { map = new Map(Object.entries(JSON.parse(readFileSync(file, 'utf8')))) } catch { /* a new file */ }
  const save = () => {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(`${file}.tmp`, JSON.stringify(Object.fromEntries(map)))
    renameSync(`${file}.tmp`, file) // never leaves a half-written file
  }
  return memory(map, { kind: 'file', permanent: true }, save)
}

async function postgres(url) {
  const { default: pg } = await import('pg')
  const pool = new pg.Pool({ connectionString: url, max: 4, ssl: /localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false } })
  await pool.query('create table if not exists studymate_kv (key text primary key, value jsonb not null, updated timestamptz not null default now())')
  const like = (prefix) => `${prefix.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
  return {
    kind: 'postgres', permanent: true,
    async get(key) { return (await pool.query('select value from studymate_kv where key = $1', [key])).rows[0]?.value ?? null },
    async put(key, value) { await pool.query('insert into studymate_kv (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value, updated = now()', [key, JSON.stringify(value)]) },
    async del(key) { await pool.query('delete from studymate_kv where key = $1', [key]) },
    async list(prefix) { return (await pool.query("select key, value from studymate_kv where key like $1 escape '\\' order by key", [like(prefix)])).rows },
  }
}
