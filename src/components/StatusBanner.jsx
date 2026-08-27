import { CheckCircle2, XCircle, AlertTriangle, UtensilsCrossed } from 'lucide-react'

/**
 * The single "am I clear or not" moment for scanner staff. Big icon, big
 * text, unmistakable color — designed to be read at arm's length, at
 * night, without squinting at fine print.
 *
 * kind: 'success' | 'duplicate' (yellow) | 'error' (red)
 */
const STYLES = {
  success: {
    bg: 'bg-success-600',
    icon: CheckCircle2,
    ring: 'ring-success-400/40'
  },
  duplicate: {
    bg: 'bg-warn-500',
    icon: AlertTriangle,
    ring: 'ring-warn-400/40'
  },
  error: {
    bg: 'bg-danger-600',
    icon: XCircle,
    ring: 'ring-danger-400/40'
  },
  mealError: {
    bg: 'bg-danger-600',
    icon: UtensilsCrossed,
    ring: 'ring-danger-400/40'
  }
}

export default function StatusBanner({ kind = 'success', title, subtitle, details, onDismiss }) {
  const style = STYLES[kind] || STYLES.error
  const Icon = style.icon

  return (
    <div
      role="alert"
      className={`animate-flash-in ${style.bg} rounded-2xl p-6 sm:p-8 text-white shadow-2xl ring-4 ${style.ring} flex flex-col items-center text-center gap-3`}
    >
      <Icon size={72} strokeWidth={1.75} className="drop-shadow" />
      <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight">{title}</h2>
      {subtitle && <p className="text-base sm:text-lg font-medium opacity-95">{subtitle}</p>}
      {details && (
        <div className="mt-2 w-full max-w-sm rounded-xl bg-black/15 px-4 py-3 text-sm space-y-1">{details}</div>
      )}
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="mt-2 rounded-lg bg-black/20 hover:bg-black/30 px-4 py-2 text-sm font-semibold transition"
        >
          Dismiss
        </button>
      )}
    </div>
  )
}
