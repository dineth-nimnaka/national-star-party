import { useState } from 'react'
import { KeyRound, Camera, Zap, CheckCircle2, PauseCircle, PlayCircle } from 'lucide-react'
import QRScanner from '../../components/QRScanner'
import NetworkStatusBadge from '../../components/NetworkStatusBadge'
import { useCooldown } from '../../hooks/useCooldown'
import { useSound } from '../../hooks/useSound'
import { useStudentsRoster } from '../../hooks/useStudentsRoster'
import { useAuth } from '../../context/AuthContext'
import { performCheckIn, SCAN_STATUS } from '../../firebase/firestore'

export default function EntranceScanner() {
  const { user } = useAuth()
  const { studentsById, loading } = useStudentsRoster()
  const { isLocked, secondsLeft, start, reset } = useCooldown(3000)
  const { playSuccess, playError } = useSound()
  const [result, setResult] = useState(null)
  const [manualToken, setManualToken] = useState('')

  const total = studentsById.size
  const checkedIn = Array.from(studentsById.values()).filter((s) => s.isCheckedIn).length

  async function handleScan(token) {
    if (isLocked || loading) return
    start()

    const student = studentsById.get(token)
    const outcome = await performCheckIn(student, user.uid)
    applyOutcome(outcome)
  }

  function applyOutcome(outcome) {
    switch (outcome.status) {
      case SCAN_STATUS.SUCCESS:
        playSuccess()
        setResult({
          success: true,
          text: 'ACCESS GRANTED',
          name: outcome.student.name,
          sub: outcome.student.institution || 'Star Party Guest'
        })
        break
      case SCAN_STATUS.DUPLICATE:
        playError()
        setResult({
          success: false,
          text: 'ACCESS DENIED: ALREADY CHECKED-IN',
          name: outcome.student.name,
          sub: 'Student already inside'
        })
        break
      default:
        playError()
        setResult({
          success: false,
          text: 'ACCESS DENIED: INVALID QR CODE',
          name: 'UNKNOWN CODE',
          sub: 'Code not found on event roster'
        })
    }
  }

  function handleManualSubmit(e) {
    e.preventDefault()
    if (!manualToken.trim() || isLocked) return
    handleScan(manualToken.trim())
    setManualToken('')
  }

  function handleUnlockNext() {
    reset()
    setResult(null)
  }

  return (
    <div className="max-w-md mx-auto space-y-4 font-space">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#1A3C2B]/20 pb-3 font-mono-tech">
        <div>
          <h1 className="font-space text-xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            ENTRANCE SCANNER
          </h1>
          <p className="text-[10px] text-[#1A3C2B]/70 mt-0.5">
            [ CHECKED IN: {checkedIn} / {total} TOTAL ]
          </p>
        </div>
        <NetworkStatusBadge />
      </div>

      {/* Centered Camera Viewport with L-shaped corner markers */}
      <QRScanner onScan={handleScan} disabled={isLocked} />

      {/* Ghost Button Controls (1px border, no background) */}
      <div className="grid grid-cols-2 gap-2 font-mono-tech">
        <button
          type="button"
          onClick={() => alert('Flash control is managed by device camera settings.')}
          className="btn-secondary !bg-transparent border-[#1A3C2B] text-[#1A3C2B] text-[10px] py-2 flex items-center justify-center gap-1.5 hover:bg-[#1A3C2B]/10"
        >
          <Zap size={12} />
          [ TOGGLE FLASH ]
        </button>

        <button
          type="button"
          onClick={() => alert('Camera toggle is managed by device camera options.')}
          className="btn-secondary !bg-transparent border-[#1A3C2B] text-[#1A3C2B] text-[10px] py-2 flex items-center justify-center gap-1.5 hover:bg-[#1A3C2B]/10"
        >
          <Camera size={12} />
          [ SWITCH CAMERA ]
        </button>
      </div>

      {/* Prominent 3-Second Cooldown & Manual Next Student Button */}
      {isLocked ? (
        <div className="p-3 bg-[#1A3C2B]/10 border border-[#1A3C2B] rounded-sm font-mono-tech space-y-2 text-center">
          <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#1A3C2B] uppercase">
            <PauseCircle size={16} className="animate-spin text-[#1A3C2B]" />
            <span>[ ⏳ SCANNER PAUSED TO PREVENT DOUBLE SCANS: READY IN {secondsLeft}S ]</span>
          </div>

          <button
            type="button"
            onClick={handleUnlockNext}
            className="btn-primary w-full !py-2.5 text-xs font-bold flex items-center justify-center gap-2"
          >
            <PlayCircle size={16} />
            [ 🟢 TAP TO SCAN NEXT STUDENT NOW ]
          </button>
        </div>
      ) : result ? (
        <button
          type="button"
          onClick={handleUnlockNext}
          className="btn-secondary w-full !py-2 text-xs font-mono-tech font-bold flex items-center justify-center gap-2 text-[#1A3C2B]"
        >
          <CheckCircle2 size={14} />
          [ READY FOR NEXT STUDENT ]
        </button>
      ) : null}

      {/* Status Output Panel */}
      {result && (
        <div
          className={`p-4 border border-[#1A3C2B] font-mono-tech text-center space-y-1 rounded-sm ${
            result.success
              ? 'bg-[#9EFFBF] text-[#1A3C2B]'
              : 'bg-[#FF8C69] text-[#1A3C2B]'
          }`}
        >
          <h2 className="text-sm font-bold tracking-widest uppercase">{result.text}</h2>
          {result.name && <p className="text-xs font-bold">{result.name}</p>}
          {result.sub && <p className="text-[10px] opacity-80">{result.sub}</p>}
        </div>
      )}

      {/* Manual Entry Fallback */}
      <details className="card p-3 open:pb-4 border-[#1A3C2B]/30 font-mono-tech">
        <summary className="text-xs font-bold text-[#1A3C2B] cursor-pointer flex items-center gap-2 uppercase">
          <KeyRound size={13} /> [ MANUAL CODE OVERRIDE ENTRY ]
        </summary>
        <form onSubmit={handleManualSubmit} className="mt-3 flex gap-2">
          <input
            className="input !py-1.5 flex-1 text-xs"
            placeholder="PASTE QR TOKEN OR PASS ID"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            disabled={isLocked}
          />
          <button type="submit" className="btn-primary !py-1.5 !px-3 text-xs" disabled={isLocked}>
            [ CHECK IN ]
          </button>
        </form>
      </details>
    </div>
  )
}
