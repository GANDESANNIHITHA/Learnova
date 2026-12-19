// Voice notes are kept in this browser only (IndexedDB), separately for each user. Guests' notes stay in memory.
const DB = 'studymate-voice', STORE = 'notes'

function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('user', 'user')
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}
async function run(mode, work) {
  const db = await open()
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = work(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = tx.onabort = () => reject(tx.error)
    })
  } finally { db.close() }
}
export async function loadNotes(user) {
  const list = await run('readonly', (s) => s.index('user').getAll(user))
  return list.sort((a, b) => b.created - a.created)
}
export const saveNote = (note) => run('readwrite', (s) => s.put(note))
export const removeNote = (id) => run('readwrite', (s) => s.delete(id))

// Safari records mp4; Chrome, Edge and Firefox record webm or ogg.
export function recordingType() {
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => globalThis.MediaRecorder?.isTypeSupported(t)) ?? ''
}
// For speech to text: Gemini reads Ogg, MP4 and WAV; browsers without live speech to text (such as Firefox) can make Ogg.
export const transcribableType = () => ['audio/ogg;codecs=opus', 'audio/mp4', 'audio/wav'].find((t) => MediaRecorder.isTypeSupported?.(t)) ?? recordingType()
export const extension = (type) => (type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm')
export const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`
export function micError(e) {
  if (e?.name === 'NotAllowedError') return 'The microphone is blocked. Allow it in your browser’s site settings, then try again.'
  if (e?.name === 'NotFoundError') return 'No microphone was found on this device.'
  if (e?.name === 'NotReadableError') return 'The microphone is being used by another app.'
  return 'Recording could not start.'
}
