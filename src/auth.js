// Device-only accounts. They separate people's data on one browser; they are NOT
// secure server authentication. Use a real auth service before relying on logins.
import { read, write, readJson } from './storage.js'

const USERS = 'studymate.users'
const CURRENT = 'studymate.current'
const toHex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')

async function hash(password, salt) {
  if (!globalThis.crypto?.subtle) throw new Error('Accounts need HTTPS, localhost or a local file.')
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return toHex(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, key, 256))
}

function setCurrent(name, remember) {
  try { sessionStorage.setItem(CURRENT, name) } catch { /* ignore */ }
  write(CURRENT, remember ? name : '')
}

export function currentUser() {
  let name = ''
  try { name = sessionStorage.getItem(CURRENT) } catch { /* ignore */ }
  name = name || read(CURRENT)
  return name && Object.hasOwn(readJson(USERS, {}), name) ? name : null
}

export async function signUp(username, password, remember) {
  const name = username.trim().toLowerCase()
  if (!/^[a-z0-9._-]{3,30}$/.test(name)) throw new Error('Username: 3-30 letters, numbers, dot, dash or underscore.')
  if (password.length < 8) throw new Error('Password must be at least 8 characters.')
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const hashed = await hash(password, salt)
  const users = readJson(USERS, {})
  if (Object.hasOwn(users, name)) throw new Error('That username already exists on this device.')
  write(USERS, JSON.stringify({ ...users, [name]: { salt, hash: hashed } }))
  setCurrent(name, remember)
  return name
}

export async function logIn(username, password, remember) {
  const name = username.trim().toLowerCase()
  const users = readJson(USERS, {})
  const user = Object.hasOwn(users, name) ? users[name] : null
  if (!user || (await hash(password, user.salt)) !== user.hash) throw new Error('Wrong username or password.')
  setCurrent(name, remember)
  return name
}

export function logOut() {
  try { sessionStorage.removeItem(CURRENT) } catch { /* ignore */ }
  write(CURRENT, '')
}
