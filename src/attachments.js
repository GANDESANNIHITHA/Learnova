// Photos and files students attach to a question. Photos are made smaller before sending, so questions stay quick.
export const MAX_FILES = 4
export const MAX_FILE_BYTES = 7 * 1024 * 1024
export const ACCEPT = 'image/*,.heic,.heif,application/pdf,.pdf,text/plain,.txt,text/markdown,.md,text/csv,.csv'
const BY_EXTENSION = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif', pdf: 'application/pdf', txt: 'text/plain', md: 'text/markdown', csv: 'text/csv' }
const ALLOWED = new Set(Object.values(BY_EXTENSION))
const BIG_SIDE = 1600, THUMB_SIDE = 160

// The type the tutor accepts for a file, or null. Browsers sometimes leave the type empty (e.g. for .md), so the name is used too.
export function fileType(name = '', type = '') {
  const t = type.toLowerCase().split(';')[0].trim()
  if (ALLOWED.has(t)) return t
  if (t === 'image/jpg') return 'image/jpeg'
  return BY_EXTENSION[name.toLowerCase().split('.').pop()] ?? null
}
export const isPhoto = (type) => type?.startsWith('image/')
export function sizeLabel(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.onerror = () => reject(new Error('The file could not be read.'))
    reader.readAsDataURL(blob)
  })
}

async function shrink(file, side, quality) {
  const img = await createImageBitmap(file)
  const scale = Math.min(1, side / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale))
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height) // transparent PNGs get a white background
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  img.close?.()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The photo could not be read.'))), 'image/jpeg', quality))
}
const dataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('The file could not be read.'))
  reader.readAsDataURL(blob)
})

// A picture as a data: URL no longer than `maxChars`, for a payment screenshot or a school logo.
// A small PNG, JPG or WebP is kept as it is (so a logo keeps its see-through background); bigger ones are made smaller.
export async function pictureDataUrl(file, { side = 1200, maxChars = 650000 } = {}) {
  const type = fileType(file.name, file.type)
  if (!type || !isPhoto(type)) throw new Error('Choose a picture: PNG, JPG or WebP.')
  if (['image/png', 'image/jpeg', 'image/webp'].includes(type) && file.size * 1.37 < maxChars) {
    const url = await dataUrl(file)
    if (url.length <= maxChars) return url
  }
  for (const [s, q] of [[side, 0.82], [side, 0.65], [Math.round(side * 0.75), 0.6], [Math.round(side / 2), 0.55]]) {
    let url
    try { url = await dataUrl(await shrink(file, s, q)) } catch { throw new Error('This picture could not be opened. Try a PNG or JPG.') }
    if (url.length <= maxChars) return url
  }
  throw new Error('This picture is too big, even after making it smaller. Try a smaller one.')
}

// A drawn picture (SVG) as a JPEG, so it shows, saves and downloads like any photo.
export async function svgToJpeg(src, side = 1024) {
  const img = new Image()
  img.src = src
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, side, side)
  const scale = Math.min(side / (img.naturalWidth || side), side / (img.naturalHeight || side))
  const w = (img.naturalWidth || side) * scale, h = (img.naturalHeight || side) * scale
  ctx.drawImage(img, (side - w) / 2, (side - h) / 2, w, h)
  return canvas.toDataURL('image/jpeg', 0.92)
}

// A smaller copy of a made picture (a data: URL), to keep with the chat in this browser without filling its storage.
export async function keepablePicture(src, side = 640) {
  try { return await dataUrl(await shrink(await (await fetch(src)).blob(), side, 0.8)) } catch { return src }
}

// Ready to send: { id, name, type, size, data (base64), thumb (small picture for photos, kept with the chat) }.
export async function prepareFile(file) {
  const type = fileType(file.name, file.type)
  if (!type) throw new Error(`"${file.name}" can't be sent. Attach photos (JPG, PNG, WebP or HEIC), PDFs or text files.`)
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  if (isPhoto(type)) {
    try {
      const big = await shrink(file, BIG_SIDE, 0.85)
      const thumb = await dataUrl(await shrink(file, THUMB_SIDE, 0.7))
      return { id, name: file.name || 'photo.jpg', type: 'image/jpeg', size: big.size, data: await toBase64(big), thumb }
    } catch { /* this browser can't open the photo (e.g. HEIC): send it as it is */ }
  }
  if (file.size > MAX_FILE_BYTES) throw new Error(`"${file.name}" is too big. Each file can be up to ${sizeLabel(MAX_FILE_BYTES)}.`)
  return { id, name: file.name, type, size: file.size, data: await toBase64(file), thumb: null }
}
