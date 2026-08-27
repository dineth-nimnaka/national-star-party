import { useState } from 'react'
import { LogIn, LogOut, UserX, KeyRound, CheckCircle2, PauseCircle, PlayCircle } from 'lucide-react'
import QRScanner from '../../components/QRScanner'
import NetworkStatusBadge from '../../components/NetworkStatusBadge'
import { useCooldown } from '../../hooks/useCooldown'
import { useSound } from '../../hooks/useSound'
import { useStudentsRoster } from '../../hooks/useStudentsRoster'
import { useAuth } from '../../context/AuthContext'
import { performGroundEntry, performGroundExit, performEarlyExit, SCAN_STATUS } from '../../firebase/firestore'

const MODE = { ENTRY: 'entry', EXIT: 'exit', PERMANENT_EXIT: 'permanent_exit' }

export default function GateScanner() {
  const { user } = useAuth()
  const { studentsById, loading } = useStudentsRoster()
  const { isLocked, secondsLeft, start, reset } = useCooldown(3000)
  const { playSuccess, playError } = useSound()

  const [mode, setMode] = useState(MODE.ENTRY)
  const [result, setResult] = useState(null)
  const [manualToken, setManualToken] = useState('')

  const allStudents = Array.from(studentsById.values())
  const totalRoster = allStudents.length
  const earlyExitCount = allStudents.filter((s) => s.earlyExit || s.groundStatus === 'left_event').length
  const tempOutsideCount = allStudents.filter((s) => s.isCheckedIn && s.groundStatus === 'outside').length
  const checkedInCount = allStudents.filter((s) => s.isCheckedIn).length
  const insideGroundCount = Math.max(0, checkedInCount - tempOutsideCount - earlyExitCount)

  async function handleScan(token) {
    if (isLocked || loading) return
    start()

    const student = studentsById.get(token)

    if (mode === MODE.ENTRY) {
      const outcome = await performGroundEntry(student, user.uid)
      if (outcome.status === SCAN_STATUS.SUCCESS) {
        playSuccess()
        setResult({
          success: true,
          text: '🟢 GROUND ENTRY RECORDED',
          name: student.name,
          sub: 'Student marked inside ground'
        })
      } else if (outcome.status === SCAN_STATUS.NOT_CHECKED_IN) {
        playError()
        setResult({
          success: false,
          text: 'ENTRY DENIED: NOT CHECKED IN',
          name: student?.name || 'UNKNOWN',
          sub: 'Student must check in at entrance gate first'
        })
      } else {
        playError()
        setResult({
          success: false,
          text: 'INVALID QR CODE',
          name: 'UNKNOWN CODE',
          sub: 'Code not found on event roster'
        })
      }
    } else if (mode === MODE.EXIT) {
      const outcome = await performGroundExit(student, user.uid)
      if (outcome.status === SCAN_STATUS.SUCCESS) {
        playSuccess()
        setResult({
          success: true,
          isExit: true,
          text: '🔴 TEMP OUTSIDE GROUND RECORDED',
          name: student.name,
          sub: 'Student marked temporarily outside ground (will return)'
        })
      } else if (outcome.status === SCAN_STATUS.NOT_CHECKED_IN) {
        playError()
        setResult({
          success: false,
          text: 'EXIT DENIED: NOT CHECKED IN',
          name: student?.name || 'UNKNOWN',
          sub: 'Student must check in at entrance gate first'
        })
      } else {
        playError()
        setResult({
          success: false,
          text: 'INVALID QR CODE',
          name: 'UNKNOWN CODE',
          sub: 'Code not found on event roster'
        })
      }
    } else if (mode === MODE.PERMANENT_EXIT) {
      const outcome = await performEarlyExit(student, user.uid)
      if (outcome.status === SCAN_STATUS.SUCCESS) {
        playSuccess()
        setResult({
          success: true,
          isPermanent: true,
          text: '🚪 PERMANENT EARLY EXIT RECORDED',
          name: student.name,
          sub: 'Student marked as departed event midway'
        })
      } else if (outcome.status === SCAN_STATUS.NOT_CHECKED_IN) {
        playError()
        setResult({
          success: false,
          text: 'EXIT DENIED: NOT CHECKED IN',
          name: student?.name || 'UNKNOWN',
          sub: 'Student must check in at entrance gate first'
        })
      } else {
        playError()
        setResult({
          success: false,
          text: 'INVALID QR CODE',
          name: 'UNKNOWN CODE',
          sub: 'Code not found on event roster'
        })
      }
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

  const isEntryMode = mode === MODE.ENTRY

  return (
    <div className="max-w-md mx-auto space-y-4 font-space">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#1A3C2B]/20 pb-3 font-mono-tech">
        <div>
          <h1 className="font-space text-xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            GROUND GATE SCANNER
          </h1>
          <p className="text-[10px] text-[#1A3C2B]/70 mt-0.5">
            [ INSIDE: {insideGroundCount} | ROSTER: {totalRoster} ]
          </p>
        </div>
        <NetworkStatusBadge />
      </div>

      {/* 3 Mode Toggle Buttons — Clean vector icons, system colors */}
      <div className="grid grid-cols-3 gap-2 font-mono-tech">
        <button
          type="button"
          onClick={() => { setMode(MODE.ENTRY); setResult(null) }}
          className={`py-2.5 px-2 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all rounded-sm ${
            mode === MODE.ENTRY
              ? 'bg-[#1A3C2B] text-white border-2 border-[#1A3C2B] shadow-sm'
              : 'btn-secondary text-[#1A3C2B]/70 hover:text-[#1A3C2B]'
          }`}
        >
          <LogIn size={14} />
          <span>IN</span>
        </button>

        <button
          type="button"
          onClick={() => { setMode(MODE.EXIT); setResult(null) }}
          className={`py-2.5 px-2 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all rounded-sm ${
            mode === MODE.EXIT
              ? 'bg-[#FF8C69] text-[#1A3C2B] border-2 border-[#1A3C2B] shadow-sm'
              : 'btn-secondary text-[#1A3C2B]/70 hover:text-[#1A3C2B]'
          }`}
        >
          <LogOut size={14} />
          <span>OUT</span>
        </button>

        <button
          type="button"
          onClick={() => { setMode(MODE.PERMANENT_EXIT); setResult(null) }}
          className={`py-2.5 px-2 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all rounded-sm ${
            mode === MODE.PERMANENT_EXIT
              ? 'bg-[#3A3A38] text-white border-2 border-[#1A3C2B] shadow-sm'
              : 'btn-secondary text-[#1A3C2B]/70 hover:text-[#1A3C2B]'
          }`}
        >
          <UserX size={14} />
          <span>EARLY EXIT</span>
        </button>
      </div>

      {/* Centered Camera Viewport with L-shaped corner markers */}
      <QRScanner onScan={handleScan} disabled={isLocked} />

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
              ? result.isPermanent
                ? 'bg-[#3A3A38] text-white'
                : result.isExit
                ? 'bg-[#FF8C69] text-[#1A3C2B]'
                : 'bg-[#9EFFBF] text-[#1A3C2B]'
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
            [ {isEntryMode ? 'MARK ENTRY' : 'MARK EXIT'} ]
          </button>
        </form>
      </details>
    </div>
  )
}
