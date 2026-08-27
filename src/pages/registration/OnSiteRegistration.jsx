import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { UserPlus, CheckCircle2, Mail } from 'lucide-react'
import { createOnsiteStudent } from '../../firebase/firestore'
import { useAuth } from '../../context/AuthContext'

const EMPTY = { name: '', email: '', phone: '', institution: '', category: 'regular' }

export default function OnSiteRegistration() {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState(null)
  const canvasRef = useRef(null)

  useEffect(() => {
    if (confirmed?.token && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, confirmed.token, { width: 220, margin: 1, color: { dark: '#1A3C2B' } })
    }
  }, [confirmed])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const token = await createOnsiteStudent(form, user.uid)
      setConfirmed({ token, name: form.name })
      setForm(EMPTY)
    } catch (err) {
      setError(err.message || 'Could not register this student. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (confirmed) {
    return (
      <div className="max-w-sm mx-auto card p-6 flex flex-col items-center text-center gap-3 border-[#1A3C2B] bg-[#F7F7F5] font-space">
        <CheckCircle2 className="text-[#1A3C2B]" size={40} />
        <h1 className="font-space text-xl font-bold text-[#1A3C2B] uppercase">{confirmed.name} IS CHECKED IN</h1>
        <canvas ref={canvasRef} className="border border-[#1A3C2B] bg-white p-3 mt-1" />
        <p className="font-mono-tech text-xs text-[#1A3C2B] flex items-center gap-1.5 font-bold">
          <Mail size={14} /> QR CODE IS BEING DISPATCHED AUTOMATICALLY
        </p>
        <p className="font-mono-tech text-[10px] text-[#1A3C2B]/70">
          On-screen pass works immediately for gate and meal redemption.
        </p>
        <button onClick={() => setConfirmed(null)} className="btn-primary w-full mt-2 font-mono-tech text-xs">
          [ REGISTER ANOTHER STUDENT ]
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto space-y-4 font-space">
      <div className="border-b border-[#1A3C2B]/20 pb-3 font-mono-tech">
        <h1 className="font-space text-xl font-bold text-[#1A3C2B] uppercase tracking-tight">
          02. NEW ON-SITE REGISTRATION
        </h1>
        <p className="text-[10px] text-[#1A3C2B]/70 mt-0.5">
          [ WALK-IN REGISTRATION FOR STUDENTS NOT ON PRE-REGISTERED GOOGLE FORM ]
        </p>
      </div>

      {error && (
        <div className="p-3 border border-[#3A3A38] bg-[#FF8C69]/20 text-[#1A3C2B] text-xs font-mono-tech font-bold">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-5 space-y-4 border-[#1A3C2B]/30 font-mono-tech">
        <div>
          <label className="label">FULL NAME</label>
          <input
            className="input"
            required
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="e.g. Dineth Nimnaka"
          />
        </div>
        <div>
          <label className="label">EMAIL ADDRESS</label>
          <input
            type="email"
            className="input"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="student@gmail.com"
          />
        </div>
        <div>
          <label className="label">PHONE NUMBER</label>
          <input
            type="tel"
            className="input"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            placeholder="0771234567"
          />
        </div>
        <div>
          <label className="label">PARTICIPANT TIER</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, category: 'regular' }))}
              className={`py-2 px-2 text-xs font-bold uppercase border rounded-sm ${
                (form.category || 'regular') === 'regular'
                  ? 'bg-[#1A3C2B] text-white border-[#1A3C2B]'
                  : 'bg-[#F7F7F5] text-[#1A3C2B]/60 border-[#1A3C2B]/30'
              }`}
            >
              🟢 REGULAR DELEGATE
            </button>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, category: 'vip' }))}
              className={`py-2 px-2 text-xs font-bold uppercase border rounded-sm ${
                form.category === 'vip'
                  ? 'bg-[#F4D35E] text-[#1A3C2B] border-[#1A3C2B]'
                  : 'bg-[#F7F7F5] text-[#1A3C2B]/60 border-[#1A3C2B]/30'
              }`}
            >
              ⭐ VIP GUEST (3 MEALS)
            </button>
          </div>
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full text-xs">
          <UserPlus size={14} />
          {submitting ? '[ REGISTERING... ]' : '[ REGISTER & CHECK IN ]'}
        </button>
      </form>
    </div>
  )
}
