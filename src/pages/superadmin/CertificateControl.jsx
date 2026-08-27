import { useEffect, useState, useMemo } from 'react'
import { Award, Download, CheckCircle2, Clock, XCircle, Users, Search } from 'lucide-react'
import { subscribeStudents, computeAnalytics, performCertificateIssue, performCertificateRevoke } from '../../firebase/firestore'

function fmtTime(ts) {
  if (!ts) return '—'
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'medium' })
}

export default function CertificateControl() {
  const [studentsById, setStudentsById] = useState(new Map())
  const [analytics, setAnalytics] = useState(null)
  const [markingId, setMarkingId] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL_ELIGIBLE') // 'ALL_ELIGIBLE' | 'ISSUED' | 'PENDING' | 'INELIGIBLE'

  useEffect(() => {
    const unsub = subscribeStudents(
      (map) => {
        setStudentsById(map)
        setAnalytics(computeAnalytics(map))
      },
      console.error
    )
    return unsub
  }, [])

  const allStudents = useMemo(() => Array.from(studentsById.values()), [studentsById])

  const filteredStudents = useMemo(() => {
    return allStudents.filter((s) => {
      const q = search.trim().toLowerCase()
      const matchSearch =
        !q ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.institution || '').toLowerCase().includes(q)

      if (!matchSearch) return false

      if (filter === 'ALL_ELIGIBLE') return s.isCheckedIn
      if (filter === 'ISSUED') return s.isCheckedIn && s.certificateIssued
      if (filter === 'PENDING') return s.isCheckedIn && !s.certificateIssued
      if (filter === 'INELIGIBLE') return !s.isCheckedIn
      return true
    })
  }, [allStudents, search, filter])

  async function handleIssue(student) {
    setMarkingId(student.id)
    try {
      await performCertificateIssue(student, null)
    } finally {
      setMarkingId(null)
    }
  }

  async function handleRevoke(student) {
    if (!window.confirm(`Revoke certificate for ${student.name}?`)) return
    setMarkingId(student.id)
    try {
      await performCertificateRevoke(student, null)
    } finally {
      setMarkingId(null)
    }
  }

  function downloadCsvReport() {
    const headers = [
      'PASS ID',
      'FULL NAME',
      'EMAIL',
      'PHONE',
      'INSTITUTION',
      'TIER',
      'CHECKED IN',
      'CERTIFICATE STATUS',
      'CERTIFICATE ISSUED TIMESTAMP'
    ]

    const csvRows = [headers.join(',')]

    allStudents.forEach((s) => {
      const passId = s.studentId || s.qrToken || ''
      const name = `"${(s.name || '').replace(/"/g, '""')}"`
      const email = `"${(s.email || '').replace(/"/g, '""')}"`
      const phone = `"${(s.phone || '').replace(/"/g, '""')}"`
      const institution = `"${(s.institution || '').replace(/"/g, '""')}"`
      const tier = (s.category || 'regular').toUpperCase()
      const checkedIn = s.isCheckedIn ? 'YES' : 'NO'
      const certStatus = !s.isCheckedIn
        ? 'INELIGIBLE (DID NOT ATTEND)'
        : s.certificateIssued
        ? 'ISSUED'
        : 'PENDING CLAIM'
      const issuedTime = s.certificateIssuedAt ? fmtTime(s.certificateIssuedAt) : ''

      csvRows.push(
        [passId, name, email, phone, institution, tier, checkedIn, certStatus, `"${issuedTime}"`].join(',')
      )
    })

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `NSP2026_Certificate_Report_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6 font-space">
      {/* Top Section Header matching Dashboard layout */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#1A3C2B]/20 pb-4">
        <div>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight flex items-center gap-2">
            <Award size={24} />
            08. CERTIFICATE CONTROL
          </h1>
          <p className="font-mono-tech text-xs text-[#1A3C2B]/70 mt-0.5">
            [ CERTIFICATE ELIGIBILITY AUDIT &amp; DISPATCH CONTROL ]
          </p>
        </div>
        <button
          onClick={downloadCsvReport}
          className="btn-primary font-mono-tech text-xs !py-2.5 !px-4 flex items-center gap-2"
        >
          <Download size={15} />
          [ 📥 DOWNLOAD EXCEL / CSV REPORT ]
        </button>
      </div>

      {/* Bento KPI Grid — 4 Cell Bento System */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[#1A3C2B]/20 border border-[#1A3C2B]/20 rounded-sm overflow-hidden font-mono-tech">
        {/* Cell 1: Eligible Attendees */}
        <div className="bg-[#F7F7F5] p-6 flex flex-col justify-between">
          <div className="border-l-4 border-[#1A3C2B] pl-3 py-0.5 mb-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              ELIGIBLE ATTENDEES
            </span>
            <Users size={16} className="text-[#1A3C2B]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.certEligible ?? '—'}</p>
        </div>

        {/* Cell 2: Certificates Issued */}
        <div className="bg-[#F7F7F5] p-6 flex flex-col justify-between">
          <div className="border-l-4 border-[#9EFFBF] pl-3 py-0.5 mb-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              CERTIFICATES ISSUED
            </span>
            <CheckCircle2 size={16} className="text-[#1A3C2B]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.certIssued ?? '—'}</p>
        </div>

        {/* Cell 3: Pending Claim */}
        <div className="bg-[#F7F7F5] p-6 flex flex-col justify-between">
          <div className="border-l-4 border-[#F4D35E] pl-3 py-0.5 mb-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              PENDING CLAIM
            </span>
            <Clock size={16} className="text-[#1A3C2B]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.certPending ?? '—'}</p>
        </div>

        {/* Cell 4: Ineligible (Did Not Attend) */}
        <div className="bg-[#F7F7F5] p-6 flex flex-col justify-between">
          <div className="border-l-4 border-[#FF8C69] pl-3 py-0.5 mb-3 flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-[#1A3C2B] font-bold block">
              INELIGIBLE (NO ENTRY)
            </span>
            <XCircle size={16} className="text-[#FF8C69]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.certIneligible ?? '—'}</p>
        </div>
      </div>

      {/* Toolbar & Filters */}
      <div className="card p-4 space-y-3 font-mono-tech border-[#1A3C2B]/30">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-6">
            <input
              type="text"
              placeholder="SEARCH NAME, EMAIL, PHONE, OR INSTITUTION..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input !py-2 !pl-9 text-xs"
            />
            <Search size={14} className="absolute left-3 top-3 text-[#1A3C2B]/50 pointer-events-none" />
          </div>

          <div className="md:col-span-6">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="input !py-2 text-xs cursor-pointer font-bold"
            >
              <option value="ALL_ELIGIBLE">FILTER: ALL ELIGIBLE ATTENDEES (CHECKED-IN)</option>
              <option value="ISSUED">FILTER: CERTIFICATE ISSUED ONLY ({analytics?.certIssued || 0})</option>
              <option value="PENDING">FILTER: PENDING CLAIM ONLY ({analytics?.certPending || 0})</option>
              <option value="INELIGIBLE">FILTER: INELIGIBLE (DID NOT ATTEND GATE)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Certificate Roster Table */}
      <div className="border border-[#1A3C2B]/20 bg-[#F7F7F5] rounded-sm overflow-hidden font-mono-tech">
        <div className="bg-[#1A3C2B] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Award size={15} />
            <span className="text-xs font-bold uppercase tracking-widest">CERTIFICATE DISPATCH ROSTER</span>
          </div>
          <span className="text-xs font-bold text-white bg-white/20 px-2.5 py-0.5 rounded-sm">
            {filteredStudents.length} RECORDS DISPLAYED
          </span>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <XCircle size={32} className="mx-auto text-[#1A3C2B]/40" />
            <p className="text-xs font-bold text-[#1A3C2B] uppercase tracking-widest">
              NO MATCHING CERTIFICATE RECORDS FOUND
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1A3C2B]/20 bg-[#1A3C2B]/5">
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">#</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">ATTENDEE NAME</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold hidden md:table-cell">INSTITUTION</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">TIER</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">STATUS</th>
                  <th className="px-4 py-2.5 text-right text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">OVERRIDE ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A3C2B]/10">
                {filteredStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-[#1A3C2B]/5 transition-colors">
                    <td className="px-4 py-3 text-[#1A3C2B]/50 font-bold">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#1A3C2B]">{s.name}</p>
                      <p className="text-[10px] text-[#1A3C2B]/60 font-normal">{s.email}</p>
                    </td>
                    <td className="px-4 py-3 text-[#1A3C2B]/80 hidden md:table-cell">{s.institution || '—'}</td>
                    <td className="px-4 py-3">
                      {(s.category || 'regular').toLowerCase() === 'vip' ? (
                        <span className="badge bg-[#F4D35E] border-[#1A3C2B] text-[#1A3C2B] font-bold">⭐ VIP</span>
                      ) : (
                        <span className="badge bg-[#1A3C2B]/10 border-[#1A3C2B]/30 text-[#1A3C2B]">🟢 REGULAR</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {!s.isCheckedIn ? (
                        <span className="badge bg-[#FF8C69]/20 border-[#FF8C69] text-[#1A3C2B] font-bold">
                          ❌ INELIGIBLE (NO ENTRY)
                        </span>
                      ) : s.certificateIssued ? (
                        <span className="badge bg-[#9EFFBF]/30 border-[#1A3C2B] text-[#1A3C2B] font-bold">
                          🎓 ISSUED ({fmtTime(s.certificateIssuedAt)})
                        </span>
                      ) : (
                        <span className="badge bg-[#F4D35E]/30 border-[#1A3C2B]/30 text-[#1A3C2B]">
                          ⏳ PENDING CLAIM
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {!s.isCheckedIn ? (
                        <span className="text-[10px] text-[#1A3C2B]/50 italic">Must check in first</span>
                      ) : s.certificateIssued ? (
                        <button
                          onClick={() => handleRevoke(s)}
                          disabled={markingId === s.id}
                          className="btn-secondary !px-2.5 !py-1 text-[10px] font-bold border-[#FF8C69] text-[#1A3C2B] hover:bg-[#FF8C69]/20"
                        >
                          [ REVOKE ]
                        </button>
                      ) : (
                        <button
                          onClick={() => handleIssue(s)}
                          disabled={markingId === s.id}
                          className="btn-primary !px-3 !py-1 text-[10px] font-bold"
                        >
                          [ 🎓 ISSUE CERTIFICATE ]
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
