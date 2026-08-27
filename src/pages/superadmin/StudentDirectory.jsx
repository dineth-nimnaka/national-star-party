import { useMemo, useState } from 'react'
import {
  Search,
  Mail,
  MessageSquare,
  Plus,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Trash2,
  Download
} from 'lucide-react'
import { useStudentsRoster } from '../../hooks/useStudentsRoster'
import { resendQrEmail, resendQrSms, resendFailedEmailsBatch } from '../../firebase/functionsApi'
import { updateStudentCategory, deleteStudent } from '../../firebase/firestore'
import FullScreenLoader from '../../components/FullScreenLoader'
import NetworkStatusBadge from '../../components/NetworkStatusBadge'
import { Link } from 'react-router-dom'

const PAGE_SIZE = 15

export default function StudentDirectory() {
  const { studentsById, loading, isFromCache } = useStudentsRoster()
  const allStudents = useMemo(() => Array.from(studentsById.values()), [studentsById])

  const [search, setSearch] = useState('')
  const [institutionFilter, setInstitutionFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL') // 'ALL' | 'VIP' | 'REGULAR'
  const [page, setPage] = useState(1)
  const [resendingEmailId, setResendingEmailId] = useState(null)
  const [resendingSmsId, setResendingSmsId] = useState(null)
  const [batchResending, setBatchResending] = useState(false)
  const [resResult, setResResult] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  async function handleToggleCategory(student, targetCategory) {
    try {
      await updateStudentCategory(student.id, targetCategory)
      setResResult({ success: true, message: `Updated ${student.name}'s tier to ${targetCategory.toUpperCase()}!` })
    } catch (err) {
      setResResult({ success: false, message: err.message })
    }
  }

  async function handleDeleteStudent(student) {
    if (!window.confirm(`Are you sure you want to PERMANENTLY DELETE ${student.name} (${student.email}) from the database? This cannot be undone.`)) {
      return
    }
    setDeletingId(student.id)
    try {
      await deleteStudent(student.id)
      setResResult({ success: true, message: `Successfully deleted ${student.name} from database.` })
    } catch (err) {
      setResResult({ success: false, message: err.message })
    } finally {
      setDeletingId(null)
    }
  }

  const institutions = useMemo(() => {
    const set = new Set()
    allStudents.forEach((s) => {
      if (s.institution) set.add(s.institution)
    })
    return ['ALL', ...Array.from(set).sort()]
  }, [allStudents])

  const filtered = useMemo(() => {
    return allStudents.filter((s) => {
      const q = search.trim().toLowerCase()
      const matchSearch =
        !q ||
        (s.name || '').toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.studentId || '').toLowerCase().includes(q)

      if (!matchSearch) return false

      if (institutionFilter !== 'ALL' && s.institution !== institutionFilter) {
        return false
      }

      const cat = (s.category || 'regular').toLowerCase()
      if (categoryFilter === 'VIP' && cat !== 'vip') return false
      if (categoryFilter === 'REGULAR' && cat !== 'regular') return false

      if (statusFilter === 'CHECKED_IN' && !s.isCheckedIn) return false
      if (statusFilter === 'NOT_CHECKED_IN' && s.isCheckedIn) return false
      if (statusFilter === 'LEFT_EVENT_EARLY' && !s.earlyExit && s.groundStatus !== 'left_event') return false
      if (statusFilter === 'EMAIL_FAILED' && s.emailStatus !== 'failed') return false
      if (statusFilter === 'SMS_FAILED' && s.smsStatus !== 'failed') return false

      return true
    })
  }, [allStudents, search, institutionFilter, statusFilter, categoryFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, currentPage])

  async function handleResendEmailSingle(student) {
    setResendingEmailId(student.id)
    setResResult(null)
    try {
      await resendQrEmail(student.id)
      setResResult({ success: true, id: student.id, message: 'Email Dispatched!' })
    } catch (err) {
      setResResult({ success: false, id: student.id, message: err.message })
    } finally {
      setResendingEmailId(null)
    }
  }

  async function handleResendSmsSingle(student) {
    setResendingSmsId(student.id)
    setResResult(null)
    try {
      await resendQrSms(student.id)
      setResResult({ success: true, id: student.id, message: 'SMS Dispatched!' })
    } catch (err) {
      setResResult({ success: false, id: student.id, message: err.message })
    } finally {
      setResendingSmsId(null)
    }
  }

  async function handleBatchResendEmails() {
    setBatchResending(true)
    try {
      const res = await resendFailedEmailsBatch()
      alert(`Successfully queued ${res.count || 0} failed emails for throttled background dispatch!`)
    } catch (err) {
      alert(`Batch resend error: ${err.message}`)
    } finally {
      setBatchResending(false)
    }
  }

  function downloadFullRosterCsv() {
    const headers = [
      'PASS ID',
      'FULL NAME',
      'EMAIL',
      'PHONE',
      'INSTITUTION',
      'TIER',
      'CHECKED IN',
      'MEALS REDEEMED',
      'GROUND STATUS',
      'EARLY EXIT',
      'CERTIFICATE STATUS',
      'REGISTERED VIA'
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
      const meals = s.mealsRedeemed || 0
      const ground = s.groundStatus || 'not_entered'
      const earlyExit = s.earlyExit ? 'YES' : 'NO'
      const cert = !s.isCheckedIn ? 'INELIGIBLE' : s.certificateIssued ? 'ISSUED' : 'PENDING'
      const via = (s.registeredVia || 'csv').toUpperCase()

      csvRows.push([passId, name, email, phone, institution, tier, checkedIn, meals, ground, earlyExit, cert, via].join(','))
    })

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `NSP2026_Full_Student_Roster_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) return <FullScreenLoader label="LOADING STUDENT DIRECTORY..." />

  const failedEmailCount = allStudents.filter((s) => s.emailStatus === 'failed').length

  return (
    <div className="space-y-6 font-space">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#1A3C2B]/20 pb-4 font-mono-tech">
        <div>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            02. STUDENT DIRECTORY
          </h1>
          <p className="text-xs text-[#1A3C2B]/70 mt-0.5">
            TOTAL RECORDS: {allStudents.length} | ACTIVE FILTER MATCHES: {filtered.length}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={downloadFullRosterCsv}
            className="btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5 font-bold"
            title="Download complete roster with all fields as CSV / Excel"
          >
            <Download size={14} />
            [ 📥 EXPORT EXCEL/CSV ]
          </button>

          {failedEmailCount > 0 && (
            <button
              onClick={handleBatchResendEmails}
              disabled={batchResending}
              className="btn-secondary !py-1.5 !px-3 text-xs bg-[#FF8C69]/20 border-[#FF8C69] text-[#1A3C2B] flex items-center gap-1.5 font-bold"
            >
              <Mail size={14} />
              {batchResending ? 'DISPATCHING...' : `[ RESEND ${failedEmailCount} FAILED EMAILS ]`}
            </button>
          )}

          {isFromCache && <span className="badge bg-[#F4D35E]/30 text-[#1A3C2B]">CACHED DATA</span>}
          <NetworkStatusBadge />
          <Link to="/registration/new" className="btn-primary !py-1.5 !px-3 text-xs flex items-center gap-1.5">
            <Plus size={14} />
            [ NEW REGISTRATION ]
          </Link>
        </div>
      </div>

      {resResult && (
        <div
          className={`p-3 text-xs font-mono-tech font-bold rounded-sm border ${
            resResult.success
              ? 'bg-[#9EFFBF]/30 border-[#1A3C2B] text-[#1A3C2B]'
              : 'bg-[#FF8C69]/20 border-[#FF8C69] text-[#1A3C2B]'
          }`}
        >
          {resResult.success ? `✓ ${resResult.message}` : `⚠ Error: ${resResult.message}`}
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="card p-4 space-y-3 font-mono-tech border-[#1A3C2B]/30">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-4">
            <input
              type="text"
              placeholder="SEARCH NAME, EMAIL, PHONE, OR PASS ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="input !py-2 !pl-9 text-xs"
            />
            <Search size={14} className="absolute left-3 top-3 text-[#1A3C2B]/50 pointer-events-none" />
          </div>

          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setPage(1)
              }}
              className="input !py-2 text-xs cursor-pointer font-bold"
            >
              <option value="ALL">TIER: ALL (VIP &amp; REGULAR)</option>
              <option value="VIP">TIER: ⭐ VIP ONLY (3 MEALS)</option>
              <option value="REGULAR">TIER: 🟢 REGULAR DELEGATES</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={institutionFilter}
              onChange={(e) => {
                setInstitutionFilter(e.target.value)
                setPage(1)
              }}
              className="input !py-2 text-xs cursor-pointer"
            >
              {institutions.map((inst) => (
                <option key={inst} value={inst}>
                  {inst === 'ALL' ? 'INSTITUTION: ALL' : `INSTITUTION: ${inst}`}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setPage(1)
              }}
              className="input !py-2 text-xs cursor-pointer"
            >
              <option value="ALL">STATUS: ALL</option>
              <option value="CHECKED_IN">CHECKED-IN</option>
              <option value="NOT_CHECKED_IN">NOT CHECKED-IN</option>
              <option value="LEFT_EVENT_EARLY">🚪 LEFT EVENT EARLY</option>
              <option value="EMAIL_FAILED">EMAIL FAILED</option>
              <option value="SMS_FAILED">SMS FAILED</option>
            </select>
          </div>
        </div>
      </div>

      {/* Data Table: Strictly structured grid table with 1px borders */}
      <div className="card p-0 overflow-hidden border-[#1A3C2B]/30 font-mono-tech">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#1A3C2B]/10 text-[#1A3C2B] font-bold uppercase text-[10px] tracking-wider border-b border-[#1A3C2B]/30">
              <tr>
                <th className="py-3 px-4 border-r border-[#1A3C2B]/20">NAME & CONTACT</th>
                <th className="py-3 px-4 border-r border-[#1A3C2B]/20">INSTITUTION / FACULTY</th>
                <th className="py-3 px-4 border-r border-[#1A3C2B]/20">PASS ID</th>
                <th className="py-3 px-4 border-r border-[#1A3C2B]/20">STATUS (ENTRANCE / MEALS / EMAIL / SMS)</th>
                <th className="py-3 px-4 text-right">DISPATCH ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A3C2B]/20 text-[11px]">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[#1A3C2B]/60">
                    NO STUDENT RECORDS FOUND.
                  </td>
                </tr>
              ) : (
                paginated.map((s) => {
                  const isEmailResending = resendingEmailId === s.id
                  const isSmsResending = resendingSmsId === s.id

                  return (
                    <tr key={s.id} className="hover:bg-[#1A3C2B]/5">
                      {/* Name & Contact */}
                      <td className="py-3 px-4 font-bold border-r border-[#1A3C2B]/20 text-[#1A3C2B]">
                        <div>{s.name}</div>
                        <div className="text-[10px] text-[#1A3C2B]/60 font-normal">{s.email}</div>
                        {s.phone && <div className="text-[10px] text-[#1A3C2B]/60 font-normal">{s.phone}</div>}
                      </td>

                      {/* School */}
                      <td className="py-3 px-4 border-r border-[#1A3C2B]/20 text-[#1A3C2B]/80 font-medium">
                        {s.institution || '—'}
                      </td>

                      {/* Pass ID */}
                      <td className="py-3 px-4 border-r border-[#1A3C2B]/20 font-bold text-[#1A3C2B]">
                        {s.studentId || s.qrToken || 'NSP-PASS'}
                      </td>

                      {/* Status Badges with VIP Badge & Separate EMAIL & SMS Badges */}
                      <td className="py-3 px-4 border-r border-[#1A3C2B]/20 space-y-1">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {/* Category Badge */}
                          {(s.category || 'regular').toLowerCase() === 'vip' ? (
                            <span className="badge bg-[#F4D35E] border-[#1A3C2B] text-[#1A3C2B] font-bold">
                              ⭐ VIP GUEST
                            </span>
                          ) : (
                            <span className="badge bg-[#1A3C2B]/10 border-[#1A3C2B]/30 text-[#1A3C2B]">
                              🟢 REGULAR
                            </span>
                          )}

                          {s.isCheckedIn ? (
                            <span className="badge bg-[#9EFFBF]/30 border-[#1A3C2B]/30 text-[#1A3C2B]">
                              <span className="w-2 h-2 bg-[#9EFFBF] border border-[#1A3C2B] inline-block shrink-0" />
                              CHECKED-IN
                            </span>
                          ) : (
                            <span className="badge bg-[#F7F7F5] border-[#1A3C2B]/30 text-[#1A3C2B]/70">
                              <span className="w-2 h-2 bg-[#1A3C2B]/30 border border-[#1A3C2B] inline-block shrink-0" />
                              NOT CHECKED-IN
                            </span>
                          )}

                          {(s.earlyExit || s.groundStatus === 'left_event') && (
                            <span className="badge bg-[#3A3A38] border-[#1A3C2B] text-white font-bold">
                              🚪 LEFT EVENT EARLY
                            </span>
                          )}

                          {(s.category || 'regular').toLowerCase() === 'vip' ? (
                            <span className="badge bg-[#F4D35E]/30 border-[#1A3C2B]/30 text-[#1A3C2B]">
                              <span className="w-2 h-2 bg-[#F4D35E] border border-[#1A3C2B] inline-block shrink-0" />
                              MEAL {s.mealsRedeemed || 0}/3
                            </span>
                          ) : (
                            <span className="badge bg-gray-200 border-gray-300 text-gray-500">
                              NO MEAL ACCESS
                            </span>
                          )}

                          {/* Certificate Status Badge */}
                          {!s.isCheckedIn ? (
                            <span className="badge bg-gray-200 border-gray-300 text-gray-500 font-semibold">
                              CERT: INELIGIBLE
                            </span>
                          ) : s.certificateIssued ? (
                            <span className="badge bg-[#9EFFBF]/40 border-[#1A3C2B] text-[#1A3C2B] font-bold">
                              🎓 CERT: ISSUED
                            </span>
                          ) : (
                            <span className="badge bg-[#F4D35E]/30 border-[#1A3C2B]/30 text-[#1A3C2B]">
                              🎓 CERT: PENDING
                            </span>
                          )}

                          {/* Email Status Badge */}
                          {s.emailStatus === 'sent' ? (
                            <span className="badge bg-[#9EFFBF]/20 border-[#1A3C2B]/20 text-[#1A3C2B]">
                              EMAIL: SENT
                            </span>
                          ) : s.emailStatus === 'failed' ? (
                            <span className="badge bg-[#FF8C69]/20 border-[#FF8C69] text-[#1A3C2B] font-bold" title={s.emailError}>
                              EMAIL: FAILED
                            </span>
                          ) : (
                            <span className="badge bg-[#F4D35E]/20 border-[#1A3C2B]/20 text-[#1A3C2B]">
                              EMAIL: PENDING
                            </span>
                          )}

                          {/* SMS Status Badge */}
                          {s.smsStatus === 'sent' ? (
                            <span className="badge bg-[#9EFFBF]/20 border-[#1A3C2B]/20 text-[#1A3C2B]">
                              SMS: SENT
                            </span>
                          ) : s.smsStatus === 'failed' ? (
                            <span className="badge bg-[#FF8C69]/20 border-[#FF8C69] text-[#1A3C2B] font-bold" title={s.smsError}>
                              SMS: FAILED
                            </span>
                          ) : s.smsStatus === 'disabled' ? (
                            <span className="badge bg-gray-100 border-gray-300 text-gray-500">
                              SMS: OFF
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Action Buttons: RESEND EMAIL, RESEND SMS, & TIER TOGGLE */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {(s.category || 'regular').toLowerCase() === 'vip' ? (
                            <button
                              onClick={() => handleToggleCategory(s, 'regular')}
                              className="btn-secondary !py-1 !px-2 text-[10px] border-[#1A3C2B]/30 hover:bg-gray-200"
                              title="Demote to Regular Delegate (removes meal access)"
                            >
                              MAKE REGULAR
                            </button>
                          ) : (
                            <button
                              onClick={() => handleToggleCategory(s, 'vip')}
                              className="btn-primary !py-1 !px-2 text-[10px] !bg-[#F4D35E] !text-[#1A3C2B] !border-[#1A3C2B] font-bold"
                              title="Promote to VIP Guest (grants 3 free meals)"
                            >
                              ⭐ MAKE VIP
                            </button>
                          )}

                          <button
                            onClick={() => handleResendEmailSingle(s)}
                            disabled={isEmailResending}
                            className="btn-secondary !py-1 !px-2 text-[10px] inline-flex items-center gap-1"
                            title="Resend Email ONLY (0 SMS credits used)"
                          >
                            <Mail size={11} />
                            {isEmailResending ? 'SENDING...' : 'RESEND EMAIL'}
                          </button>

                          {s.phone && (
                            <button
                              onClick={() => handleResendSmsSingle(s)}
                              disabled={isSmsResending}
                              className="btn-secondary !py-1 !px-2 text-[10px] inline-flex items-center gap-1"
                              title="Resend SMS ONLY via Notify.lk"
                            >
                              <MessageSquare size={11} />
                              {isSmsResending ? 'SENDING...' : 'RESEND SMS'}
                            </button>
                          )}

                          <Link
                            to={`/pass/${s.qrToken}`}
                            target="_blank"
                            className="btn-secondary !py-1 !px-2 text-[10px] inline-flex items-center gap-1"
                          >
                            <ExternalLink size={11} />
                            PASS
                          </Link>

                          <button
                            onClick={() => handleDeleteStudent(s)}
                            disabled={deletingId === s.id}
                            className="btn-secondary !py-1 !px-2 text-[10px] inline-flex items-center gap-1 !bg-[#FF8C69]/20 !text-[#1A3C2B] border-[#FF8C69] hover:!bg-[#FF8C69]/40 font-bold"
                            title="Permanently Delete Student from System (Super Admin Only)"
                          >
                            <Trash2 size={11} className="text-[#FF8C69]" />
                            {deletingId === s.id ? 'DELETING...' : 'DELETE'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3 bg-[#1A3C2B]/5 border-t border-[#1A3C2B]/20 flex items-center justify-between text-xs font-mono-tech">
          <span className="text-[#1A3C2B]/70">
            PAGE {currentPage} OF {totalPages} ({filtered.length} TOTAL RECORDS)
          </span>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="btn-secondary !py-1 !px-2 text-xs"
            >
              <ChevronLeft size={14} />
              PREV
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="btn-secondary !py-1 !px-2 text-xs"
            >
              NEXT
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
