export default function Logo({ className = 'h-8 w-8', markOnly = false, wordmarkClassName = '' }) {
  const mark = (
    <img
      src="/images/susl_logo.png"
      alt="Sabaragamuwa University Seal"
      className={`object-contain rounded-full bg-white p-0.5 border border-[#1A3C2B] shrink-0 ${className}`}
    />
  )

  if (markOnly) return mark

  return (
    <div className="flex items-center gap-2.5">
      {mark}
      <div className="leading-tight">
        <span className={`font-space font-bold tracking-tight text-[#1A3C2B] text-sm uppercase block ${wordmarkClassName}`}>
          National Star Party 2026
        </span>
        <span className="font-mono-tech text-[9px] font-semibold text-[#1A3C2B]/70 uppercase tracking-widest block">
          SUSL · Dept. of Physical Sciences
        </span>
      </div>
    </div>
  )
}
