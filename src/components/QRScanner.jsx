import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import { CameraOff } from 'lucide-react'

export default function QRScanner({ onScan, disabled = false }) {
  const elementId = useRef(`qr-reader-${Math.random().toString(36).slice(2)}`).current
  const scannerRef = useRef(null)
  const onScanRef = useRef(onScan)
  const lastValueRef = useRef(null)
  const lastTimeRef = useRef(0)
  const [status, setStatus] = useState('starting') // starting | running | error
  const [errorMsg, setErrorMsg] = useState('')

  onScanRef.current = onScan

  useEffect(() => {
    let cancelled = false
    const html5Qrcode = new Html5Qrcode(elementId, { verbose: false })
    scannerRef.current = html5Qrcode

    html5Qrcode
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 260, height: 260 }, aspectRatio: 1 },
        (decodedText) => {
          const now = Date.now()
          if (decodedText === lastValueRef.current && now - lastTimeRef.current < 1500) return
          lastValueRef.current = decodedText
          lastTimeRef.current = now
          onScanRef.current?.(decodedText)
        },
        () => {}
      )
      .then(() => {
        if (!cancelled) setStatus('running')
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('error')
          setErrorMsg(
            err?.message?.includes('Permission')
              ? 'Camera access was denied. Allow camera permission for this site and reload.'
              : 'Could not start the camera. You can still use manual entry below.'
          )
        }
      })

    return () => {
      cancelled = true
      html5Qrcode
        .stop()
        .then(() => html5Qrcode.clear())
        .catch(() => {})
    }
  }, [elementId])

  return (
    <div className="corner-marker-container relative w-full overflow-hidden rounded-sm bg-[#F7F7F5] border border-[#1A3C2B] aspect-square max-w-md mx-auto">
      {/* Four L-shaped 'corner markers' (10px x 10px) in #1A3C2B at each corner */}
      <div className="corner-marker-tl" />
      <div className="corner-marker-tr" />
      <div className="corner-marker-bl" />
      <div className="corner-marker-br" />

      <div id={elementId} className="w-full h-full [&_video]:object-cover [&_video]:w-full [&_video]:h-full" />

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#F7F7F5] px-6 text-center font-mono-tech">
          <CameraOff className="text-[#1A3C2B]" size={36} />
          <p className="text-[#1A3C2B] text-xs font-bold uppercase">{errorMsg}</p>
        </div>
      )}

      {disabled && status === 'running' && (
        <div className="absolute inset-0 bg-[#F7F7F5]/80 flex items-center justify-center font-mono-tech">
          <span className="text-[#1A3C2B] text-xs font-bold uppercase tracking-wider">[ COOLING DOWN... ]</span>
        </div>
      )}
    </div>
  )
}
