import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AlertCircle, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react'
import FullScreenLoader from '../components/FullScreenLoader'
import { useAuth } from '../context/AuthContext'
import { signIn, ROLE_HOME } from '../firebase/auth'

export default function Login() {
  const { user, role, loading, profileError } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (loading) return <FullScreenLoader label="CHECKING SYSTEM CREDENTIALS..." />

  if (user && role) {
    const from = location.state?.from?.pathname
    return <Navigate to={from || ROLE_HOME[role]} replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError(friendlyAuthError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col items-center justify-center p-4 font-space relative overflow-hidden">
      {/* Hairline Grid Background */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,rgba(58,58,56,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(58,58,56,0.08)_1px,transparent_1px)] bg-[size:24px_24px]" />

      <div className="w-full max-w-md space-y-5 z-10">
        {/* Header & High-Definition Official University Seal Logo */}
        <div className="flex flex-col items-center text-center space-y-3">
          {/* Prominent High-Definition SUSL Seal Logo */}
          <div className="relative group">
            <img
              src="/images/susl_logo.png"
              alt="Sabaragamuwa University of Sri Lanka Official Seal"
              className="w-28 h-28 object-contain drop-shadow-md transition-none"
            />
          </div>

          <div className="space-y-1">
            <p className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#1A3C2B] flex items-center justify-center gap-1">
              <Sparkles size={11} />
              [ STAFF AUTHENTICATION PORTAL ]
            </p>
            <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight">
              NATIONAL STAR PARTY 2026
            </h1>
          </div>

          {/* Department & University Credentials Badge */}
          <div className="p-2.5 bg-[#1A3C2B]/5 border border-[#1A3C2B]/30 rounded-sm font-mono-tech text-[11px] text-[#1A3C2B] font-bold w-full leading-tight uppercase">
            <p className="text-[#1A3C2B]">SABARAGAMUWA UNIVERSITY OF SRI LANKA</p>
            <p className="text-[10px] text-[#1A3C2B]/70 font-semibold mt-0.5">
              DEPARTMENT OF PHYSICAL SCIENCES & TECHNOLOGY
            </p>
          </div>
        </div>

        {/* Clean, Crisp Technical Blueprint Login Card */}
        <form onSubmit={handleSubmit} className="card p-6 space-y-4 border-[#1A3C2B]/40 bg-[#F7F7F5] font-mono-tech rounded-sm">
          {(error || profileError) && (
            <div className="flex items-start gap-2 rounded-sm bg-[#FF8C69]/20 border border-[#3A3A38] p-3 text-xs text-[#1A3C2B] font-bold">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error || profileError}</span>
            </div>
          )}

          {/* Email Address Input */}
          <div>
            <label className="label text-[#1A3C2B]" htmlFor="email">
              ADMIN EMAIL ADDRESS
            </label>
            <div className="relative">
              <input
                id="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input !pl-9 font-mono-tech text-xs"
                placeholder="admin@starparty2026.com"
              />
              <Mail size={15} className="absolute left-3 top-3 text-[#1A3C2B]/50 pointer-events-none" />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="label text-[#1A3C2B]" htmlFor="password">
              SECURITY PASSWORD
            </label>
            <div className="relative">
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input !pl-9 font-mono-tech text-xs"
                placeholder="••••••••"
              />
              <Lock size={15} className="absolute left-3 top-3 text-[#1A3C2B]/50 pointer-events-none" />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full mt-2 py-3 text-xs font-mono-tech flex items-center justify-center gap-2"
          >
            <ShieldCheck size={15} />
            {submitting ? '[ AUTHENTICATING... ]' : '[ SIGN IN TO CONSOLE ]'}
          </button>

          <div className="flex flex-col items-center gap-1 pt-2">
            <span className="inline-block px-2 py-0.5 bg-[#1A3C2B]/10 border border-[#1A3C2B]/30 rounded-sm font-mono-tech text-[9px] font-bold text-[#1A3C2B] tracking-widest">
              [ SYSTEM VERSION: v1.0.0 RELEASE ]
            </span>
            <p className="font-mono-tech text-[10px] text-[#1A3C2B]/60 text-center leading-relaxed uppercase">
              RESTRICTED ACCESS · AUTHORIZED UNIVERSITY EVENT STAFF ONLY
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

function friendlyAuthError(err) {
  const code = err?.code || ''
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Incorrect email address or password.'
  }
  if (code.includes('too-many-requests')) {
    return 'Too many attempts. Please wait a moment and try again.'
  }
  if (code.includes('network-request-failed')) {
    return 'Network connection error. Check connection and retry.'
  }
  return 'Authentication failed. Please try again.'
}
