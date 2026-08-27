import { useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts'
import { Users, CheckCircle2, UtensilsCrossed, MailWarning, Search, AlertTriangle, Send } from 'lucide-react'
import { useStudentsRoster } from '../../hooks/useStudentsRoster'
import { computeAnalytics } from '../../firebase/firestore'
import { resendQrEmail } from '../../firebase/functionsApi'
import NetworkStatusBadge from '../../components/NetworkStatusBadge'
import FullScreenLoader from '../../components/FullScreenLoader'

const PIE_COLORS = ['#1A3C2B', '#F4D35E']

export default function SuperAdminOverview() {
  const { studentsById, loading, isFromCache } = useStudentsRoster()
  const stats = useMemo(() => computeAnalytics(studentsById), [studentsById])

  const allStudents = useMemo(() => Array.from(studentsById.values()), [studentsById])

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('failed') // 'failed' | 'pending' | 'all'
  const [batchResending, setBatchResending] = useState(false)
  const [batchProgress, setBatchProgress] = useState({ done: 0, total: 0 })

  const filteredStudents = useMemo(() => {
    return allStudents.filter((s) => {
      const matchSearch =
        !search.trim() ||
        (s.name || '').toLowerCase().includes(search.toLowerCase()) ||
        (s.email || '').toLowerCase().includes(search.toLowerCase()) ||
        (s.institution || '').toLowerCase().includes(search.toLowerCase())

      if (!matchSearch) return false

      if (filter === 'failed') return s.emailStatus === 'failed'
      if (filter === 'pending') return s.emailStatus === 'pending'
      return true // 'all'
    })
  }, [allStudents, search, filter])

  const failedStudents = useMemo(() => allStudents.filter((s) => s.emailStatus === 'failed'), [allStudents])

  const sourcePie = useMemo(
    () => [
      { name: 'CSV BATCH', value: stats.bySource.csv },
      { name: 'ON-SITE REG', value: stats.bySource.on_site }
    ],
    [stats.bySource]
  )

  const gateEntryPercent = stats.total > 0 ? Math.round((stats.checkedIn / stats.total) * 100) : 0

  async function handleResendAllFailed() {
    if (failedStudents.length === 0) return
    if (!window.confirm(`Resend QR passes to all ${failedStudents.length} failed students?`)) {
      return
    }

    setBatchResending(true)
    setBatchProgress({ done: 0, total: failedStudents.length })

    for (let i = 0; i < failedStudents.length; i++) {
      const s = failedStudents[i]
      try {
        await resendQrEmail(s.id)
      } catch (err) {
        console.error(`Batch resend failed for ${s.email}:`, err.message)
      }
      setBatchProgress({ done: i + 1, total: failedStudents.length })
    }

    setBatchResending(false)
    alert('Batch email resend completed!')
  }

  if (loading) return <FullScreenLoader label="LOADING ANALYTICS DATA..." />

  return (
    <div className="space-y-6 font-space">
      {/* Top Section Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#1A3C2B]/20 pb-4">
        <div>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            01. SUPER ADMIN DASHBOARD
          </h1>
          <p className="font-mono-tech text-xs text-[#1A3C2B]/70 mt-0.5">
            [ EVENT METRICS & SYSTEM AUDIT LOGS ]
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isFromCache && <span className="badge bg-[#F4D35E]/30 text-[#1A3C2B] border-[#1A3C2B]/30">CACHED DATA</span>}
          <NetworkStatusBadge />
        </div>
      </div>

      {/* Bento KPI Grid: 4-cell Bento Layout, 32px padding (p-8), 1px gaps/borders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px bg-[#1A3C2B]/20 border border-[#1A3C2B]/20 rounded-sm overflow-hidden">
        {/* Cell 1: Total Registered */}
        <div className="bg-[#F7F7F5] p-8 flex flex-col justify-between">
          <div className="border-l-4 border-[#1A3C2B] pl-3 py-0.5 mb-4">
            <span className="font-mono-tech text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              TOTAL REGISTERED
            </span>
          </div>
          <p className="font-mono-tech text-3xl font-bold text-[#1A3C2B]">{stats.total}</p>
        </div>

        {/* Cell 2: Gate Entry % (Mint Accent) */}
        <div className="bg-[#F7F7F5] p-8 flex flex-col justify-between">
          <div className="border-l-4 border-[#9EFFBF] pl-3 py-0.5 mb-4">
            <span className="font-mono-tech text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              GATE ENTRY %
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="font-mono-tech text-3xl font-bold text-[#1A3C2B]">{gateEntryPercent}%</p>
            <span className="font-mono-tech text-xs text-[#1A3C2B]/60">({stats.checkedIn}/{stats.total})</span>
          </div>
        </div>

        {/* Cell 3: Meals Served (Gold Accent) */}
        <div className="bg-[#F7F7F5] p-8 flex flex-col justify-between">
          <div className="border-l-4 border-[#F4D35E] pl-3 py-0.5 mb-4">
            <span className="font-mono-tech text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              MEALS SERVED
            </span>
          </div>
          <p className="font-mono-tech text-3xl font-bold text-[#1A3C2B]">{stats.mealsServed}</p>
        </div>

        {/* Cell 4: Emails Pending / Failed (Coral Accent) */}
        <div className="bg-[#F7F7F5] p-8 flex flex-col justify-between">
          <div className="border-l-4 border-[#FF8C69] pl-3 py-0.5 mb-4">
            <span className="font-mono-tech text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              PENDING / FAILED
            </span>
          </div>
          <p className="font-mono-tech text-3xl font-bold text-[#1A3C2B]">{stats.emailFailed}</p>
        </div>
      </div>

      {/* Analytics Charts in Bento Format */}
      <div className="grid lg:grid-cols-5 gap-4">
        <div className="card p-6 lg:col-span-3 space-y-4">
          <h2 className="font-mono-tech text-xs uppercase font-bold tracking-wider text-[#1A3C2B] border-b border-[#1A3C2B]/20 pb-2">
            [ MEAL DISTRIBUTION BREAKDOWN ]
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.mealBreakdown}>
                <CartesianGrid strokeDasharray="2 2" stroke="#1A3C2B" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="meals" stroke="#1A3C2B" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} />
                <YAxis stroke="#1A3C2B" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: '#F7F7F5', border: '1px solid #1A3C2B', borderRadius: 2, fontFamily: 'JetBrains Mono', fontSize: '11px' }}
                  labelStyle={{ color: '#1A3C2B', fontWeight: 'bold' }}
                />
                <Bar dataKey="students" fill="#1A3C2B" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6 lg:col-span-2 space-y-4">
          <h2 className="font-mono-tech text-xs uppercase font-bold tracking-wider text-[#1A3C2B] border-b border-[#1A3C2B]/20 pb-2">
            [ REGISTRATION SOURCE ]
          </h2>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sourcePie} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
                  {sourcePie.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="#1A3C2B" strokeWidth={1} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#F7F7F5', border: '1px solid #1A3C2B', borderRadius: 2, fontFamily: 'JetBrains Mono', fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 font-mono-tech text-[10px] uppercase">
            {sourcePie.map((s, i) => (
              <span key={s.name} className="flex items-center gap-1.5 font-bold">
                <span className="h-2 w-2 rounded-none border border-[#1A3C2B]" style={{ background: PIE_COLORS[i] }} />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table: Strictly Structured Grid Table with 1px borders */}
      <div className="card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A3C2B]/20 pb-3 font-mono-tech">
          <div>
            <h2 className="text-sm font-bold text-[#1A3C2B] uppercase tracking-wider">
              [ EMAIL DISPATCH LOGS & FAILURE QUEUE ]
            </h2>
            <p className="text-[10px] text-[#1A3C2B]/60 mt-0.5">
              FAILED COUNT: {stats.emailFailed} | TOTAL AUDIT TRAIL
            </p>
          </div>

          {failedStudents.length > 0 && (
            <button
              onClick={handleResendAllFailed}
              disabled={batchResending}
              className="btn-primary !py-1.5 !px-3 shrink-0 flex items-center gap-2"
            >
              <Send size={13} className={batchResending ? 'animate-spin' : ''} />
              {batchResending
                ? `[ RESENDING ${batchProgress.done}/${batchProgress.total} ]`
                : `[ RESEND ALL ${failedStudents.length} FAILED ]`}
            </button>
          )}
        </div>

        {/* Filter controls & Search */}
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between font-mono-tech">
          <div className="flex items-center gap-1 bg-[#F7F7F5] p-1 border border-[#1A3C2B]/30 rounded-sm w-full sm:w-auto">
            <button
              onClick={() => setFilter('failed')}
              className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-none ${
                filter === 'failed' ? 'bg-[#FF8C69] text-[#1A3C2B] border border-[#3A3A38]' : 'text-[#1A3C2B]/60 hover:text-[#1A3C2B]'
              }`}
            >
              FAILED ({stats.emailFailed})
            </button>
            <button
              onClick={() => setFilter('pending')}
              className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-none ${
                filter === 'pending' ? 'bg-[#F4D35E] text-[#1A3C2B] border border-[#3A3A38]' : 'text-[#1A3C2B]/60 hover:text-[#1A3C2B]'
              }`}
            >
              PENDING
            </button>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition-none ${
                filter === 'all' ? 'bg-[#1A3C2B] text-white' : 'text-[#1A3C2B]/60 hover:text-[#1A3C2B]'
              }`}
            >
              ALL ({allStudents.length})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="SEARCH STUDENT NAME..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input !py-1.5 !pl-8 text-[11px]"
            />
            <Search size={13} className="absolute left-2.5 top-2.5 text-[#1A3C2B]/50 pointer-events-none" />
          </div>
        </div>

        {/* Grid Table with 1px borders */}
        <div className="overflow-x-auto border border-[#1A3C2B]/30 font-mono-tech">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#1A3C2B]/10 text-[#1A3C2B] font-bold uppercase text-[10px] tracking-wider border-b border-[#1A3C2B]/30">
              <tr>
                <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20">STUDENT NAME</th>
                <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20">INSTITUTION / FACULTY</th>
                <th className="py-2.5 px-3 border-r border-[#1A3C2B]/20">STATUS</th>
                <th className="py-2.5 px-3 text-right">AUDIT DETAILS / ERROR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A3C2B]/20 text-[11px]">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-[#1A3C2B]/60">
                    NO LOG ENTRY MATCHES CURRENT FILTER.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#1A3C2B]/5">
                    <td className="py-2.5 px-3 font-bold border-r border-[#1A3C2B]/20 text-[#1A3C2B]">{s.name}</td>
                    <td className="py-2.5 px-3 border-r border-[#1A3C2B]/20 text-[#1A3C2B]/80">{s.institution || '—'}</td>
                    
                    {/* Status Badge with 8x8px Square Dot */}
                    <td className="py-2.5 px-3 border-r border-[#1A3C2B]/20">
                      {s.emailStatus === 'failed' ? (
                        <span className="badge bg-[#FF8C69]/20 border-[#3A3A38] text-[#1A3C2B]">
                          <span className="w-2 h-2 bg-[#FF8C69] border border-[#3A3A38] inline-block shrink-0" />
                          ERROR
                        </span>
                      ) : s.emailStatus === 'sent' ? (
                        <span className="badge bg-[#9EFFBF]/30 border-[#1A3C2B]/30 text-[#1A3C2B]">
                          <span className="w-2 h-2 bg-[#9EFFBF] border border-[#1A3C2B] inline-block shrink-0" />
                          SENT
                        </span>
                      ) : (
                        <span className="badge bg-[#F4D35E]/30 border-[#1A3C2B]/30 text-[#1A3C2B]">
                          <span className="w-2 h-2 bg-[#F4D35E] border border-[#1A3C2B] inline-block shrink-0" />
                          PENDING
                        </span>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-right text-[10px] text-[#1A3C2B]/70">
                      {s.emailError || (s.emailStatus === 'sent' ? 'SMTP DISPATCH SUCCESSFUL' : 'QUEUED')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
