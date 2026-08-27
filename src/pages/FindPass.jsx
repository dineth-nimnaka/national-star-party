import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Mail, Phone, ArrowRight, AlertCircle, Sparkles } from 'lucide-react'
import { findStudentByEmailOrPhone } from '../firebase/firestore'
import Logo from '../components/Logo'

export default function FindPass() {
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return

    setSearching(true)
    setError('')
    setResults(null)

    try {
      const docs = await findStudentByEmailOrPhone(query)
      setResults(docs)
      if (docs.length === 0) {
        setError('No pass found matching that Email or Phone number. Please check for typos.')
      }
    } catch (err) {
      setError(err.message || 'Error looking up pass.')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col items-center justify-center p-4 font-space">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center space-y-2 font-mono-tech">
          <Logo className="h-10 w-10 mb-1" markOnly />
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#1A3C2B] flex items-center gap-1">
            <Sparkles size={11} />
            [ PASS RECOVERY PORTAL ]
          </p>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            FIND YOUR DIGITAL PASS
          </h1>
          <p className="text-xs text-[#1A3C2B]/70 max-w-xs">
            Enter your registered Email or Mobile Phone number to generate your QR Code pass.
          </p>
        </div>

        <form onSubmit={handleSearch} className="card p-6 space-y-4 border-[#1A3C2B]/40 bg-[#F7F7F5] font-mono-tech">
          <div>
            <label className="label">EMAIL ADDRESS OR MOBILE NUMBER</label>
            <div className="relative">
              <input
                type="text"
                required
                className="input !pl-9 text-xs"
                placeholder="e.g. alex@gmail.com or 0771234567"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="absolute left-3 top-3 text-[#1A3C2B]/50 pointer-events-none">
                {query.includes('@') ? <Mail size={15} /> : <Phone size={15} />}
              </div>
            </div>
          </div>

          <button type="submit" disabled={searching} className="btn-primary w-full text-xs flex justify-center items-center gap-2">
            <Search size={14} />
            {searching ? '[ SEARCHING PASS... ]' : '[ SEARCH PASS ]'}
          </button>
        </form>

        {error && (
          <div className="card p-4 bg-[#FF8C69]/20 border border-[#3A3A38] font-mono-tech flex items-start gap-2.5 text-xs text-[#1A3C2B]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold uppercase">[ PASS NOT FOUND ]</p>
              <p className="text-[10px] opacity-80 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {results && results.length > 0 && (
          <div className="space-y-2 font-mono-tech">
            <p className="text-[10px] font-bold text-[#1A3C2B] uppercase tracking-wider px-1">
              [ FOUND {results.length} MATCHING PASS(ES) ]
            </p>

            {results.map((s) => (
              <div
                key={s.id}
                className="card p-4 border-[#1A3C2B] bg-[#F7F7F5] flex items-center justify-between gap-3"
              >
                <div>
                  <h3 className="font-bold text-xs text-[#1A3C2B] uppercase">{s.name}</h3>
                  <p className="text-[10px] text-[#1A3C2B]/70">{s.email}</p>
                  <p className="text-[10px] text-[#1A3C2B] font-bold mt-0.5">
                    PASS ID: {s.studentId || s.qrToken?.substring(0, 8) || 'NSP-PASS'}
                  </p>
                </div>

                <Link
                  to={`/pass/${s.qrToken}`}
                  className="btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1 shrink-0"
                >
                  [ VIEW PASS ]
                  <ArrowRight size={12} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
