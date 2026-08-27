import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { Search, AlertCircle, Download, CheckCircle2, Sparkles } from 'lucide-react'
import { getStudentByToken } from '../firebase/firestore'

function playFuturisticChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()

    const osc1 = ctx.createOscillator()
    const gain1 = ctx.createGain()
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(880, ctx.currentTime)
    osc1.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.15)

    gain1.gain.setValueAtTime(0.25, ctx.currentTime)
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45)

    osc1.connect(gain1)
    gain1.connect(ctx.destination)
    osc1.start()
    osc1.stop(ctx.currentTime + 0.45)

    const osc2 = ctx.createOscillator()
    const gain2 = ctx.createGain()
    osc2.type = 'triangle'
    osc2.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08)
    osc2.frequency.exponentialRampToValueAtTime(1318.51, ctx.currentTime + 0.3)

    gain2.gain.setValueAtTime(0.2, ctx.currentTime + 0.08)
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)

    osc2.connect(gain2)
    gain2.connect(ctx.destination)
    osc2.start(ctx.currentTime + 0.08)
    osc2.stop(ctx.currentTime + 0.5)
  } catch {
    /* audio fallback */
  }
}

export default function PublicPass() {
  const { qrToken } = useParams()
  const [student, setStudent] = useState(null)
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState(0)
  const [loadStep, setLoadStep] = useState(0)
  const [error, setError] = useState('')

  const [downloading, setDownloading] = useState(false)
  const [downloadSuccess, setDownloadSuccess] = useState(false)

  useEffect(() => {
    async function loadPass() {
      setLoading(true)
      setError('')
      setProgress(0)

      try {
        const data = await getStudentByToken(qrToken)
        if (!data) {
          setError('Invalid or expired pass token.')
          setLoading(false)
        } else {
          setStudent(data)
          const url = await QRCode.toDataURL(data.qrToken || qrToken, {
            width: 400,
            margin: 1,
            color: { dark: '#1A3C2B', light: '#FFFFFF' }
          })
          setQrDataUrl(url)

          let p = 0
          const interval = setInterval(() => {
            p += Math.floor(Math.random() * 15) + 10
            if (p >= 100) {
              p = 100
              clearInterval(interval)
              setTimeout(() => {
                setLoading(false)
                playFuturisticChime()
              }, 400)
            }
            setProgress(p)

            if (p > 25 && p < 60) setLoadStep(1)
            else if (p >= 60 && p < 90) setLoadStep(2)
            else if (p >= 90) setLoadStep(3)
          }, 250)
        }
      } catch (err) {
        setError(err.message || 'Could not load pass.')
        setLoading(false)
      }
    }

    if (qrToken) {
      loadPass()
    }
  }, [qrToken])

  function handleDownloadPass() {
    if (!qrDataUrl) return
    playFuturisticChime()
    setDownloading(true)
    setDownloadSuccess(false)

    setTimeout(() => {
      const link = document.createElement('a')
      link.href = qrDataUrl
      link.download = `Pass_${student?.name || 'NSP'}_QR.png`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      setDownloading(false)
      setDownloadSuccess(true)
      setTimeout(() => setDownloadSuccess(false), 4000)
    }, 1200)
  }

  const loadMessages = [
    '> DECODING COSMIC PASS TOKEN...',
    '> VERIFYING NATIONAL STAR PARTY ROSTER...',
    '> GENERATING ENCRYPTION GATE PASS...',
    '✓ [ NATIONAL STAR PARTY PASS UNLOCKED ]'
  ]

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col items-center justify-center p-4 font-space">
      {/* Top Header */}
      <div className="w-full max-w-sm flex items-center justify-between mb-4 font-mono-tech">
        <div className="flex items-center gap-2">
          <img src="/images/susl_logo.png" alt="SUSL Logo" className="h-7 w-7 object-contain bg-white rounded-full p-0.5 border border-[#1A3C2B]" />
          <span className="font-bold text-xs text-[#1A3C2B] uppercase">STAR PARTY 2026</span>
        </div>
        <Link
          to="/find-pass"
          className="text-[10px] uppercase font-bold text-[#1A3C2B] hover:underline flex items-center gap-1 bg-[#F7F7F5] px-2.5 py-1 rounded-sm border border-[#1A3C2B]/30"
        >
          <Search size={11} />
          [ SEARCH PASS ]
        </Link>
      </div>

      {loading ? (
        <div className="card p-6 w-full max-w-sm text-center font-mono-tech space-y-4 border-[#1A3C2B] bg-[#F7F7F5]">
          <div className="flex items-center justify-between border-b border-[#1A3C2B]/20 pb-2">
            <span className="text-[10px] font-bold text-[#1A3C2B] uppercase flex items-center gap-1">
              <Sparkles size={12} />
              COSMIC PASS VERIFIER
            </span>
            <span className="text-[10px] font-bold text-[#1A3C2B]">{progress}%</span>
          </div>

          <div className="w-full bg-[#1A3C2B]/10 h-2 border border-[#1A3C2B]/30 overflow-hidden p-0.5">
            <div
              className="bg-[#1A3C2B] h-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="p-3 bg-[#1A3C2B]/5 border border-[#1A3C2B]/20 text-[11px] font-mono-tech text-[#1A3C2B] font-bold min-h-[50px] flex items-center justify-center">
            {loadMessages[loadStep]}
          </div>

          <p className="text-[10px] text-[#1A3C2B]/60 uppercase">
            SABARAGAMUWA UNIVERSITY OF SRI LANKA
          </p>
        </div>
      ) : error ? (
        <div className="card p-6 w-full max-w-sm text-center font-mono-tech space-y-4 border-[#1A3C2B]/30 bg-[#F7F7F5]">
          <AlertCircle size={24} className="mx-auto text-[#FF8C69]" />
          <h2 className="text-sm font-bold text-[#1A3C2B] uppercase">PASS NOT FOUND</h2>
          <p className="text-xs text-[#1A3C2B]/70">{error}</p>
          <Link to="/find-pass" className="btn-primary w-full justify-center">
            [ FIND YOUR PASS ]
          </Link>
        </div>
      ) : (
        <div className="w-full max-w-sm space-y-4">
          {/* Main Technical Digital Pass Card */}
          <div className="card p-6 border-[#1A3C2B]/40 bg-[#F7F7F5] rounded-sm shadow-none space-y-5">
            {/* Header with Official SUSL Seal Logo */}
            <div className="border-b border-[#1A3C2B]/30 pb-3 text-center flex flex-col items-center">
              <img src="/images/susl_logo.png" alt="SUSL Seal Logo" className="h-14 w-14 object-contain bg-white rounded-full p-0.5 border border-[#1A3C2B] mb-2" />
              <p className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#1A3C2B] flex items-center justify-center gap-1">
                OFFICIAL IDENTIFICATION PASS
              </p>
              <h1 className="font-space text-2xl font-bold text-[#1A3C2B] tracking-tight uppercase mt-0.5">
                STAR PARTY 2026
              </h1>
              <p className="font-mono-tech text-[10px] text-[#1A3C2B]/70 font-semibold uppercase">SABARAGAMUWA UNIVERSITY OF SRI LANKA</p>
            </div>

            {/* QR Section */}
            <div className="flex justify-center my-2">
              <div className="corner-marker-container p-3 border border-[#1A3C2B]/20 bg-white">
                <div className="corner-marker-tl" />
                <div className="corner-marker-tr" />
                <div className="corner-marker-bl" />
                <div className="corner-marker-br" />
                {qrDataUrl && <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 block" />}
              </div>
            </div>

            {/* Metadata Details 2-Column Grid */}
            <div className="border border-[#1A3C2B]/30 divide-y divide-[#1A3C2B]/30 font-mono-tech">
              <div className="grid grid-cols-2 divide-x divide-[#1A3C2B]/30">
                <div className="p-2.5">
                  <span className="block text-[10px] font-bold text-[#1A3C2B]/60 uppercase">PASS ID</span>
                  <span className="text-xs font-bold text-[#1A3C2B]">{student.studentId || student.qrToken?.substring(0, 8) || 'NSP-PASS'}</span>
                </div>
                <div className="p-2.5">
                  <span className="block text-[10px] font-bold text-[#1A3C2B]/60 uppercase">NAME</span>
                  <span className="text-xs font-bold text-[#1A3C2B] truncate block">{student.name || 'Dineth Nimnaka'}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 divide-x divide-[#1A3C2B]/30">
                <div className="p-2.5">
                  <span className="block text-[10px] font-bold text-[#1A3C2B]/60 uppercase">INSTITUTION / FACULTY</span>
                  <span className="text-xs font-bold text-[#1A3C2B] truncate block">{student.institution || 'SUSL'}</span>
                </div>
                <div className="p-2.5">
                  <span className="block text-[10px] font-bold text-[#1A3C2B]/60 uppercase">ENTRANCE</span>
                  <span className="text-xs font-bold text-[#1A3C2B]">
                    {student.isCheckedIn ? 'CHECKED-IN' : 'NOT CHECKED-IN'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 text-center bg-[#1A3C2B]/5">
                <span className="block text-[10px] font-bold text-[#1A3C2B]/60 uppercase">PASS TIER &amp; ACCESS</span>
                {(student.category || 'regular').toLowerCase() === 'vip' ? (
                  <span className="text-xs font-bold text-[#1A3C2B]">⭐ VIP GUEST (INCLUDES 3 FREE MEALS · REDEEMED {student.mealsRedeemed || 0}/3)</span>
                ) : (
                  <span className="text-xs font-bold text-[#1A3C2B]">🟢 REGULAR DELEGATE PASS (EVENT ENTRANCE ACCESS ONLY)</span>
                )}
              </div>
            </div>

            {/* Action Button */}
            <div className="space-y-2 font-mono-tech">
              <button
                onClick={handleDownloadPass}
                disabled={downloading}
                className="btn-primary w-full py-3 text-xs flex items-center justify-center gap-2"
              >
                <Download size={14} />
                {downloading ? '[ COMPRESSING HIGH-RES PASS... ]' : '[ DOWNLOAD PASS ]'}
              </button>

              {downloadSuccess && (
                <div className="p-2.5 bg-[#9EFFBF]/30 border border-[#1A3C2B] text-center text-xs font-bold text-[#1A3C2B] flex items-center justify-center gap-1.5 animate-pulse">
                  <CheckCircle2 size={15} />
                  ✓ PASS SAVED TO PHONE GALLERY!
                </div>
              )}

              <div className="pt-2 text-center text-[9px] text-[#1A3C2B]/50 uppercase font-bold tracking-widest">
                NATIONAL STAR PARTY 2026 · SYSTEM v1.0.0
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
