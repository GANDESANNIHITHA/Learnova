import { useEffect, useRef, useState } from 'react'
import Modal from './Modal.jsx'

export const canUseCamera = () => !!navigator.mediaDevices?.getUserMedia

function cameraError(e) {
  if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') return 'Camera access was blocked. Allow the camera for this site in your browser settings, or choose a photo instead.'
  if (e?.name === 'NotFoundError' || e?.name === 'OverconstrainedError') return 'No camera was found on this device. You can choose a photo instead.'
  if (e?.name === 'NotReadableError') return 'The camera is being used by another app. Close it and try again, or choose a photo instead.'
  return 'The camera could not be opened. You can choose a photo instead.'
}

// Takes a photo with the device camera (a laptop webcam or a phone's back camera), e.g. of a worksheet.
// `onPhoto(file)` gets a JPEG file; `onChoose()` opens the usual photo picker instead.
export default function CameraCapture({ onPhoto, onChoose, onClose }) {
  const video = useRef(null)
  const stream = useRef(null)
  const [facing, setFacing] = useState('environment')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [cameras, setCameras] = useState(0)

  useEffect(() => {
    let stopped = false
    setReady(false); setError('')
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then(async (s) => {
        if (stopped) { s.getTracks().forEach((t) => t.stop()); return }
        stream.current = s
        if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}) }
        setReady(true)
        const all = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        setCameras(all.filter((d) => d.kind === 'videoinput').length)
      })
      .catch((e) => !stopped && setError(cameraError(e)))
    return () => { stopped = true; stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null }
  }, [facing])

  function snap() {
    const v = video.current
    if (!v?.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth; canvas.height = v.videoHeight
    canvas.getContext('2d').drawImage(v, 0, 0)
    canvas.toBlob((blob) => {
      if (!blob) return setError('The photo could not be taken. Please try again.')
      const time = new Date().toTimeString().slice(0, 8).replace(/:/g, '-')
      onPhoto(new File([blob], `photo-${time}.jpg`, { type: 'image/jpeg' }))
      onClose()
    }, 'image/jpeg', 0.9)
  }

  return (
    <Modal title="📷 Take a photo" onClose={onClose}>
      <div className="camera stack">
        {error
          ? <p className="banner" role="alert">{error}</p>
          : <video ref={video} className="camera-view" playsInline muted aria-label="Camera preview" />}
        {!error && !ready && <p className="hint small" role="status">Opening the camera… If your browser asks, allow the camera.</p>}
        <div className="actions">
          {!error && <button type="button" className="primary" disabled={!ready} onClick={snap}>📸 Take photo</button>}
          {!error && cameras > 1 && <button type="button" onClick={() => setFacing(facing === 'environment' ? 'user' : 'environment')}>🔄 Switch camera</button>}
          <button type="button" onClick={() => { onClose(); onChoose() }}>🖼️ Choose a photo instead</button>
        </div>
        <p className="hint small">Photos stay on this device until you send your question.</p>
      </div>
    </Modal>
  )
}
