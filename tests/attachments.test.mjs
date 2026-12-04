import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fileType, isPhoto, sizeLabel, MAX_FILES } from '../src/attachments.js'
import { attachmentContent } from '../server/tutor.mjs'

const b64 = (s) => Buffer.from(s).toString('base64')

test('the app knows which photos and files the tutor can read, even when the browser leaves the type empty', () => {
  assert.equal(fileType('homework.JPG', 'image/jpeg'), 'image/jpeg')
  assert.equal(fileType('scan.jpg', 'image/jpg'), 'image/jpeg')
  assert.equal(fileType('notes.md', ''), 'text/markdown')
  assert.equal(fileType('marks.csv', 'application/vnd.ms-excel'), 'text/csv')
  assert.equal(fileType('IMG_0001.HEIC', ''), 'image/heic')
  assert.equal(fileType('worksheet.pdf', 'application/pdf'), 'application/pdf')
  assert.equal(fileType('essay.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), null)
  assert.equal(fileType('song.mp3', 'audio/mpeg'), null)
  assert.ok(isPhoto('image/png') && !isPhoto('application/pdf'))
  assert.deepEqual([sizeLabel(900), sizeLabel(2048), sizeLabel(3.5 * 1024 * 1024)], ['900 B', '2 KB', '3.5 MB'])
  assert.equal(MAX_FILES, 4)
})

test('the tutor turns photos and PDFs into Gemini content, and reads text files as text', () => {
  const out = attachmentContent([
    { name: 'sum.png', type: 'image/png', data: b64('png-bytes') },
    { name: 'sheet.pdf', type: 'application/pdf', data: b64('%PDF-1.4') },
    { name: 'notes.txt', type: 'text/plain;charset=utf-8', data: b64('Cells have a nucleus.') },
  ])
  assert.deepEqual(out, [
    { type: 'image', data: b64('png-bytes'), mime_type: 'image/png' },
    { type: 'document', data: b64('%PDF-1.4'), mime_type: 'application/pdf' },
    { type: 'text', text: 'File "notes.txt":\nCells have a nucleus.' },
  ])
  assert.deepEqual(attachmentContent(undefined), [])
})

test('the tutor explains files it cannot take: wrong type, too many, too big, or damaged', () => {
  const err = (list) => { try { attachmentContent(list); return null } catch (e) { return [e.status, e.message] } }
  assert.deepEqual(err([{ name: 'essay.docx', type: 'application/msword', data: 'AAAA' }])[0], 415)
  assert.match(err([{ name: 'essay.docx', type: 'application/msword', data: 'AAAA' }])[1], /photos .*PDFs or text files/)
  assert.deepEqual(err(new Array(5).fill({ name: 'a.png', type: 'image/png', data: 'AAAA' })), [413, 'You can attach up to 4 photos or files to one question.'])
  assert.equal(err([{ name: 'big.png', type: 'image/png', data: 'A'.repeat(10 * 1024 * 1024) }])[0], 413)
  assert.equal(err([1, 2, 3].map(() => ({ name: 'p.png', type: 'image/png', data: 'A'.repeat(6 * 1024 * 1024) })))[0], 413) // 4.5 MB each, over 12 MB in all
  assert.equal(err([{ name: 'x.png', type: 'image/png', data: 'not base64!' }])[0], 400)
  assert.equal(err('nope')[0], 400)
})

test('very long text files are cut, and odd file names cannot break the message', () => {
  const [long] = attachmentContent([{ name: 'book.txt', type: 'text/plain', data: b64('a'.repeat(70000)) }])
  assert.match(long.text, /The rest of this file was cut off/)
  assert.ok(long.text.length < 61000)
  const [named] = attachmentContent([{ name: 'a"b\nc.txt', type: 'text/plain', data: b64('x') }])
  assert.match(named.text, /^File "a b c\.txt":/)
})
