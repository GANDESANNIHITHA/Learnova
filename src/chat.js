// Chat rules, kept apart from the screen so they can be tested.

// Timetable requests already carry the level; the word "timetable" routes them to the Timetable Agent.
export const outgoing = (text, levelLabel) => (text.startsWith('timetable:') ? text : `[Student level: ${levelLabel}] ${text}`)

export function withMessage(chats, id, message, now = Date.now()) {
  const title = message.text || message.files?.map((f) => f.name).join(', ') || 'Photo'
  const chat = chats[id] ?? { id, title: title.slice(0, 60), messages: [] }
  return { ...chats, [id]: { ...chat, updated: now, messages: [...chat.messages, message] } }
}

// Only sending what is in the question box empties it. "Try again" and subject buttons keep a half-typed question.
export const draftAfter = (draft, sent) => (draft.trim() === sent.trim() ? '' : draft)
