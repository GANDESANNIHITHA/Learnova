import Modal from './Modal.jsx'

export default function HistoryDialog({ chats, currentId, onOpen, onDelete, onClose }) {
  const sorted = [...chats].sort((a, b) => b.updated - a.updated)
  return (
    <Modal title="Past history" onClose={onClose}>
      {sorted.length === 0 && <p className="hint">No saved chats yet.</p>}
      <ul className="history">
        {sorted.map((c) => (
          <li key={c.id} className={c.id === currentId ? 'active' : ''}>
            <button className="open" onClick={() => onOpen(c.id)}>
              <strong>{c.title}</strong>
              <span>{new Date(c.updated).toLocaleString()} · {c.messages.length} messages</span>
            </button>
            <button aria-label={`Delete chat: ${c.title}`}
              onClick={() => { if (window.confirm('Delete this chat from this device?')) onDelete(c.id) }}>Delete</button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
