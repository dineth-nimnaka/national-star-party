import { useEffect, useState } from 'react'
import { Users, TrendingUp, TrendingDown, Clock, CheckCircle2, LogOut } from 'lucide-react'
import { subscribeStudents, computeAnalytics, performGroundEntry, performReadmitEvent } from '../../firebase/firestore'

function fmtTime(ts) {
  if (!ts) return '—'
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export default function GateControl() {
  const [studentsById, setStudentsById] = useState(new Map())
  const [analytics, setAnalytics] = useState(null)
  const [markingId, setMarkingId] = useState(null)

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

  const outsideStudents = Array.from(studentsById.values())
    .filter((s) => s.isCheckedIn && s.groundStatus === 'outside')
    .sort((a, b) => (b.lastGroundExitAt?.toMillis?.() || 0) - (a.lastGroundExitAt?.toMillis?.() || 0))

  const earlyExitStudents = Array.from(studentsById.values())
    .filter((s) => s.earlyExit || s.groundStatus === 'left_event')
    .sort((a, b) => (b.earlyExitAt?.toMillis?.() || 0) - (a.earlyExitAt?.toMillis?.() || 0))

  async function handleMarkInside(student) {
    setMarkingId(student.id)
    try {
      await performGroundEntry(student, null)
    } finally {
      setMarkingId(null)
    }
  }

  async function handleReadmit(student) {
    setMarkingId(student.id)
    try {
      await performReadmitEvent(student, null)
    } finally {
      setMarkingId(null)
    }
  }

  return (
    <div className="space-y-6 font-space">
      {/* Top Section Header matching Dashboard layout */}
      <div className="flex items-center justify-between flex-wrap gap-3 border-b border-[#1A3C2B]/20 pb-4">
        <div>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            07. GATE CONTROL
          </h1>
          <p className="font-mono-tech text-xs text-[#1A3C2B]/70 mt-0.5">
            [ GROUND ENTRY &amp; EXIT LIVE COMMAND CENTER ]
          </p>
        </div>
        <div className="font-mono-tech text-xs">
          <span className="px-3 py-1 bg-[#1A3C2B] text-white font-bold rounded-sm uppercase tracking-wider">
            LIVE MONITORING
          </span>
        </div>
      </div>

      {/* Bento KPI Grid — 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[#1A3C2B]/20 border border-[#1A3C2B]/20 rounded-sm overflow-hidden font-mono-tech">
        {/* Cell 1: Currently Inside Ground */}
        <div className="bg-[#F7F7F5] p-5 flex flex-col justify-between">
          <div className="border-l-4 border-[#1A3C2B] pl-2.5 py-0.5 mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#1A3C2B] font-bold block">
              INSIDE GROUND
            </span>
            <TrendingUp size={15} className="text-[#1A3C2B]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.groundInside ?? '—'}</p>
        </div>

        {/* Cell 2: Currently Outside (Temporary) */}
        <div className="bg-[#F7F7F5] p-5 flex flex-col justify-between">
          <div className="border-l-4 border-[#FF8C69] pl-2.5 py-0.5 mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#1A3C2B] font-bold block">
              TEMP OUTSIDE
            </span>
            <TrendingDown size={15} className="text-[#FF8C69]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.groundOutside ?? '—'}</p>
        </div>

        {/* Cell 3: Permanent Early Exits */}
        <div className="bg-[#F7F7F5] p-5 flex flex-col justify-between">
          <div className="border-l-4 border-[#3A3A38] pl-2.5 py-0.5 mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#1A3C2B] font-bold block">
              EARLY EXITS
            </span>
            <LogOut size={15} className="text-[#3A3A38]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.earlyExitCount ?? '—'}</p>
        </div>

        {/* Cell 4: Total Checked In */}
        <div className="bg-[#F7F7F5] p-5 flex flex-col justify-between">
          <div className="border-l-4 border-[#9EFFBF] pl-2.5 py-0.5 mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#1A3C2B] font-bold block">
              CHECKED IN
            </span>
            <CheckCircle2 size={15} className="text-[#1A3C2B]" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.checkedIn ?? '—'}</p>
        </div>

        {/* Cell 5: Total Registered */}
        <div className="bg-[#F7F7F5] p-5 flex flex-col justify-between">
          <div className="border-l-4 border-[#1A3C2B]/40 pl-2.5 py-0.5 mb-2 flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-[#1A3C2B] font-bold block">
              REGISTERED
            </span>
            <Users size={15} className="text-[#1A3C2B]/60" />
          </div>
          <p className="text-3xl font-bold text-[#1A3C2B]">{analytics?.total ?? '—'}</p>
        </div>
      </div>

      {/* Table 1: Temporary Outside Students */}
      <div className="border border-[#1A3C2B]/20 bg-[#F7F7F5] rounded-sm overflow-hidden font-mono-tech">
        <div className="bg-[#1A3C2B] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Clock size={15} />
            <span className="text-xs font-bold uppercase tracking-widest">TEMPORARY OUTSIDE (WILL RETURN)</span>
          </div>
          <span className="text-xs font-bold text-white bg-[#FF8C69]/30 px-2.5 py-0.5 border border-[#FF8C69]/50 rounded-sm">
            {outsideStudents.length} OUTSIDE
          </span>
        </div>

        {outsideStudents.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <CheckCircle2 size={32} className="mx-auto text-[#1A3C2B]/40" />
            <p className="text-xs font-bold text-[#1A3C2B] uppercase tracking-widest">
              NO STUDENTS TEMPORARILY OUTSIDE
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1A3C2B]/20 bg-[#1A3C2B]/5">
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">#</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">STUDENT NAME</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold hidden md:table-cell">INSTITUTION</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold hidden md:table-cell">PHONE</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">EXIT TIME</th>
                  <th className="px-4 py-2.5 text-right text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A3C2B]/10">
                {outsideStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-[#1A3C2B]/5 transition-colors">
                    <td className="px-4 py-3 text-[#1A3C2B]/50 font-bold">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#1A3C2B]">{s.name}</p>
                      <p className="text-[10px] text-[#1A3C2B]/50 md:hidden">{s.institution}</p>
                    </td>
                    <td className="px-4 py-3 text-[#1A3C2B]/80 hidden md:table-cell">{s.institution || '—'}</td>
                    <td className="px-4 py-3 text-[#1A3C2B]/80 hidden md:table-cell">{s.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-[#FF8C69] font-bold">{fmtTime(s.lastGroundExitAt)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleMarkInside(s)}
                        disabled={markingId === s.id}
                        className="btn-primary !px-3 !py-1 text-[10px] inline-flex items-center gap-1"
                      >
                        {markingId === s.id ? '[ PROCESSING... ]' : '[ 🟢 MARK INSIDE GROUND ]'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Table 2: Permanent Early Exits */}
      <div className="border border-[#1A3C2B]/20 bg-[#F7F7F5] rounded-sm overflow-hidden font-mono-tech">
        <div className="bg-[#3A3A38] px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <LogOut size={15} />
            <span className="text-xs font-bold uppercase tracking-widest">PERMANENT EARLY EXITS (LEFT EVENT MIDWAY)</span>
          </div>
          <span className="text-xs font-bold text-white bg-white/20 px-2.5 py-0.5 rounded-sm">
            {earlyExitStudents.length} LEFT EVENT
          </span>
        </div>

        {earlyExitStudents.length === 0 ? (
          <div className="p-8 text-center space-y-1">
            <CheckCircle2 size={32} className="mx-auto text-[#1A3C2B]/40" />
            <p className="text-xs font-bold text-[#1A3C2B] uppercase tracking-widest">
              NO STUDENTS RECORDED AS PERMANENT EARLY EXITS
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#1A3C2B]/20 bg-[#1A3C2B]/5">
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">#</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">STUDENT NAME</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold hidden md:table-cell">INSTITUTION</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold hidden md:table-cell">PHONE</th>
                  <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">DEPARTURE TIME</th>
                  <th className="px-4 py-2.5 text-right text-[10px] uppercase tracking-widest text-[#1A3C2B]/70 font-bold">ADMIN OVERRIDE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A3C2B]/10">
                {earlyExitStudents.map((s, idx) => (
                  <tr key={s.id} className="hover:bg-[#1A3C2B]/5 transition-colors">
                    <td className="px-4 py-3 text-[#1A3C2B]/50 font-bold">{idx + 1}</td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#1A3C2B]">{s.name}</p>
                      <p className="text-[10px] text-[#1A3C2B]/50 md:hidden">{s.institution}</p>
                    </td>
                    <td className="px-4 py-3 text-[#1A3C2B]/80 hidden md:table-cell">{s.institution || '—'}</td>
                    <td className="px-4 py-3 text-[#1A3C2B]/80 hidden md:table-cell">{s.phone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-[#3A3A38] font-bold">{fmtTime(s.earlyExitAt)}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleReadmit(s)}
                        disabled={markingId === s.id}
                        className="btn-secondary !px-3 !py-1 text-[10px] inline-flex items-center gap-1 font-bold"
                        title="Re-admit student if they return to event"
                      >
                        {markingId === s.id ? '[ PROCESSING... ]' : '[ 🟢 RE-ADMIT TO EVENT ]'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Documentation / Legend Box matching System Styling */}
      <div className="border border-[#1A3C2B]/20 bg-[#F7F7F5] p-4 rounded-sm font-mono-tech space-y-2">
        <p className="text-[10px] text-[#1A3C2B] uppercase tracking-widest font-bold">
          [ GATE LOGISTICS OPERATIONAL RULES ]
        </p>
        <div className="space-y-1 text-[11px] text-[#1A3C2B]/80">
          <p>▸ Gate Scan → IN mode: marks student as <span className="font-bold text-[#1A3C2B]">INSIDE</span></p>
          <p>▸ Gate Scan → TEMP OUT mode: marks student as <span className="font-bold text-[#FF8C69]">TEMP OUTSIDE</span> (Will return)</p>
          <p>▸ Gate Scan → EARLY EXIT mode: marks student as <span className="font-bold text-[#3A3A38]">LEFT EVENT MIDWAY</span> (Permanent Exit)</p>
          <p>▸ Use <span className="font-bold text-[#1A3C2B]">[ 🟢 RE-ADMIT TO EVENT ]</span> to re-admit an early exited student if they return</p>
        </div>
      </div>
    </div>
  )
}
