import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { LogOut, Menu, X } from 'lucide-react'
import Logo from './Logo'
import { useAuth } from '../context/AuthContext'
import { signOut } from '../firebase/auth'
import { ROLES, ROLE_LABELS } from '../firebase/auth'

const NAV_BY_ROLE = {
  [ROLES.SUPER_ADMIN]: [
    { to: '/admin', label: '01. Dashboard', end: true },
    { to: '/admin/students', label: '02. Students' },
    { to: '/admin/upload', label: '03. Upload' },
    { to: '/admin/admins', label: '04. Admins' },
    { to: '/admin/email-template', label: '05. Email' },
    { to: '/admin/sms-template', label: '06. SMS' },
    { to: '/admin/gate-control', label: '07. Gate Control' },
    { to: '/admin/certificate-control', label: '08. Certificates' }
  ],
  [ROLES.REGISTRATION_ADMIN]: [
    { to: '/registration/scanner', label: '01. Entrance Scanner', end: true },
    { to: '/registration/new', label: '02. New Student' }
  ],
  [ROLES.MEAL_ADMIN]: [
    { to: '/meals/scanner', label: '01. Meal Scanner', end: true }
  ],
  [ROLES.GATE_ADMIN]: [
    { to: '/gate/scanner', label: '01. Gate Scanner', end: true }
  ],
  [ROLES.CERTIFICATE_ADMIN]: [
    { to: '/certificate/scanner', label: '01. Certificate Scanner', end: true }
  ]
}

export default function Navbar() {
  const { role, profile } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const links = NAV_BY_ROLE[role] || []

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  const displayName = profile?.name ? profile.name.toUpperCase() : 'ADMIN'

  return (
    <header className="tech-header border-b border-[#1A3C2B]/20 safe-top">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
        <div className="h-12 flex items-center justify-between gap-2">
          {/* Left: logo + nav links */}
          <div className="flex items-center gap-3 min-w-0">
            <Logo className="h-6 w-6 shrink-0" />
            <nav className="hidden md:flex items-center gap-0.5 font-mono-tech flex-wrap">
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    `px-2 py-1 text-[10px] uppercase tracking-wide transition-none whitespace-nowrap ${
                      isActive
                        ? 'bg-[#1A3C2B] text-white font-bold border border-[#1A3C2B] rounded-sm'
                        : 'text-[#1A3C2B]/70 hover:text-[#1A3C2B] hover:bg-[#1A3C2B]/5 rounded-sm'
                    }`
                  }
                >
                  {l.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right: profile + logout */}
          <div className="hidden md:flex items-center gap-2 font-mono-tech shrink-0">
            <div className="text-right leading-tight">
              <p className="text-[10px] font-bold text-[#1A3C2B] tracking-wider uppercase whitespace-nowrap">
                {displayName}
              </p>
              <p className="text-[9px] text-[#1A3C2B]/60 tracking-widest uppercase whitespace-nowrap">
                [{ROLE_LABELS[role] || 'ADMIN'}] · <span className="font-bold text-[#1A3C2B]">v1.0.0</span>
              </p>
            </div>
            <button
              onClick={handleSignOut}
              className="btn-secondary !px-2 !py-1 text-[10px] border-[#1A3C2B]/30 hover:bg-[#FF8C69]/20 hover:text-[#1A3C2B] flex items-center gap-1 whitespace-nowrap"
              title="Sign out"
            >
              <LogOut size={12} />
              <span>LOGOUT</span>
            </button>
          </div>

          <button
            className="md:hidden text-[#1A3C2B] p-2"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-[#1A3C2B]/20 bg-[#F7F7F5] px-4 pb-4 pt-3 space-y-3 font-mono-tech">
          <p className="text-[10px] uppercase font-bold tracking-widest text-[#1A3C2B]/60">STAR PARTY 2026</p>
          <nav className="flex flex-col gap-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 text-xs uppercase tracking-wider ${
                    isActive ? 'bg-[#1A3C2B] text-white font-bold' : 'text-[#1A3C2B] hover:bg-[#1A3C2B]/10'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="pt-3 border-t border-[#1A3C2B]/20 flex items-center justify-between text-xs">
            <div>
              <p className="font-bold text-[#1A3C2B]">ADMIN: {displayName}</p>
              <p className="text-[10px] text-[#1A3C2B]/60">[{ROLE_LABELS[role]}]</p>
            </div>
            <button onClick={handleSignOut} className="btn-secondary !px-2.5 !py-1 text-xs">
              <LogOut size={13} />
              LOGOUT
            </button>
          </div>
        </div>
      )}
    </header>
  )
}
