import { useEffect, useState } from 'react'
import { UserPlus, ShieldCheck, AlertCircle, CheckCircle2, Trash2, Users } from 'lucide-react'
import { subscribeAdmins } from '../../firebase/firestore'
import { createAdminUser, deleteAdminUser } from '../../firebase/functionsApi'
import { ROLES, ROLE_LABELS } from '../../firebase/auth'
import { useAuth } from '../../context/AuthContext'

const ROLE_OPTIONS = [
  ROLES.REGISTRATION_ADMIN,
  ROLES.MEAL_ADMIN,
  ROLES.GATE_ADMIN,
  ROLES.CERTIFICATE_ADMIN,
  ROLES.SUPER_ADMIN
]

export default function ManageAdmins() {
  const { user } = useAuth()
  const [admins, setAdmins] = useState([])
  const [form, setForm] = useState({ name: '', email: '', password: '', role: ROLES.REGISTRATION_ADMIN })
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const unsub = subscribeAdmins(setAdmins, (err) => setError(err.message))
    return unsub
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)
    try {
      await createAdminUser(form)
      setSuccess(`${form.name} can now sign in as ${ROLE_LABELS[form.role]}.`)
      setForm({ name: '', email: '', password: '', role: ROLES.REGISTRATION_ADMIN })
    } catch (err) {
      setError(err.message || 'Could not create this admin account.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(adminAccount) {
    if (
      !window.confirm(
        `Are you sure you want to remove ${adminAccount.name} (${adminAccount.email})? This will delete their admin record and Firebase authentication credentials.`
      )
    ) {
      return
    }

    setError('')
    setSuccess('')
    setDeletingId(adminAccount.id)
    try {
      await deleteAdminUser(adminAccount.id)
      setSuccess(`Admin account ${adminAccount.name} was successfully removed.`)
    } catch (err) {
      setError(err.message || 'Could not remove this admin account.')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 font-space">
      {/* Form Column - 5 Columns */}
      <div className="lg:col-span-5 space-y-4">
        <div className="border-b border-[#1A3C2B]/20 pb-3 font-mono-tech">
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight flex items-center gap-2">
            <Users size={22} />
            04. MANAGE ADMINS
          </h1>
          <p className="text-xs text-[#1A3C2B]/70 mt-0.5">
            [ CREATE STAFF SIGN-IN CREDENTIALS FOR ENTRANCE &amp; MEAL STALLS ]
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4 border-[#1A3C2B]/30 font-mono-tech">
          {error && (
            <div className="flex items-start gap-2 rounded-sm bg-[#FF8C69]/20 border border-[#3A3A38] p-3 text-xs text-[#1A3C2B] font-bold">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="flex items-start gap-2 rounded-sm bg-[#9EFFBF]/30 border border-[#1A3C2B] p-3 text-xs text-[#1A3C2B] font-bold">
              <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div>
            <label className="label">ADMIN NAME</label>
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
              placeholder="staff@starparty2026.com"
            />
          </div>
          <div>
            <label className="label">SECURITY PASSWORD</label>
            <input
              type="text"
              className="input"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder="At least 6 characters"
            />
          </div>
          <div>
            <label className="label">ASSIGNED ROLE</label>
            <select
              className="input cursor-pointer font-bold"
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full text-xs !py-3">
            <UserPlus size={14} />
            {submitting ? '[ CREATING ACCOUNT... ]' : '[ CREATE ADMIN ACCOUNT ]'}
          </button>
        </form>
      </div>

      {/* Roster Column - 7 Columns */}
      <div className="lg:col-span-7 space-y-4 font-mono-tech">
        <div className="border-b border-[#1A3C2B]/20 pb-3 flex items-center justify-between">
          <h2 className="text-xs font-bold text-[#1A3C2B] uppercase tracking-wider">
            [ CURRENT SYSTEM ADMINS ({admins.length}) ]
          </h2>
          <span className="text-[10px] bg-[#1A3C2B]/10 px-2 py-0.5 font-bold rounded-sm text-[#1A3C2B]">
            ACTIVE STAFF ROSTER
          </span>
        </div>

        <div className="space-y-3">
          {admins.map((a) => {
            const isSelf = a.id === user?.uid
            const isDeleting = deletingId === a.id

            return (
              <div
                key={a.id}
                className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-[#1A3C2B]/30 bg-[#F7F7F5] hover:border-[#1A3C2B]/60 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#1A3C2B] text-sm flex items-center gap-2 truncate uppercase">
                    {a.name}
                    {isSelf && <span className="text-[10px] bg-[#1A3C2B] text-white px-1.5 py-0.2 rounded-xs font-normal">(YOU)</span>}
                  </p>
                  <p className="text-[#1A3C2B]/70 text-xs truncate mt-0.5">{a.email}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="badge bg-[#9EFFBF]/30 text-[#1A3C2B] border-[#1A3C2B]/30 font-bold px-2.5 py-1 text-xs">
                    <ShieldCheck size={13} />
                    {ROLE_LABELS[a.role] || a.role}
                  </span>
                  {!isSelf && (
                    <button
                      onClick={() => handleDelete(a)}
                      disabled={isDeleting}
                      title="Remove admin account"
                      aria-label={`Remove admin ${a.name}`}
                      className="btn-secondary !p-2 text-xs text-[#FF8C69] hover:bg-[#FF8C69]/20 border-[#FF8C69]/40"
                    >
                      <Trash2 size={15} className={isDeleting ? 'animate-spin' : ''} />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          {admins.length === 0 && <p className="text-[#1A3C2B]/60 text-xs">NO ADMINS FOUND.</p>}
        </div>
      </div>
    </div>
  )
}
