import { useEffect, useRef } from 'react'

export default function Modal({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose() }}>
      <div className="modal-head"><h2>{title}</h2><button type="button" aria-label="Close" onClick={onClose}>✕</button></div>
      {children}
    </dialog>
  )
}
