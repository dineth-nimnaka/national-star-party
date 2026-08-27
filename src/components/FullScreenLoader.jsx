import { useState, useEffect } from 'react'

export default function FullScreenLoader({ label = 'INITIALIZING SYSTEM...' }) {
  const [loadStep, setLoadStep] = useState(0)

  const steps = [
    '> CONNECTING TO SUSL SECURE GATEWAY...',
    '> VERIFYING STAFF AUTHENTICATION KEYS...',
    '> LOADING NATIONAL STAR PARTY 2026 ROSTER...',
    '> SABARAGAMUWA UNIVERSITY GATEWAY READY'
  ]

  useEffect(() => {
    const timer = setInterval(() => {
      setLoadStep((prev) => (prev + 1) % steps.length)
    }, 600)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="min-h-screen bg-[#F7F7F5] flex flex-col items-center justify-between p-6 font-space relative overflow-hidden">
      {/* Hairline Grid Overlay */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,rgba(58,58,56,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(58,58,56,0.08)_1px,transparent_1px)] bg-[size:24px_24px]" />

      <div />

      {/* Center Animated Logo & Blueprint Art */}
      <div className="flex flex-col items-center justify-center space-y-6 text-center z-10">
        {/* Animated SUSL Seal Logo Container */}
        <div className="relative flex items-center justify-center">
          {/* Pulsing Outer Rings */}
          <div className="absolute w-40 h-40 border border-[#1A3C2B]/30 rounded-full animate-ping opacity-25" />
          <div className="absolute w-36 h-36 border border-[#1A3C2B]/40 rounded-full animate-spin [animation-duration:8s]" />

          {/* Enhanced SUSL Seal Logo */}
          <div className="w-28 h-28 relative flex items-center justify-center">
            <img
              src="/images/susl_logo.png"
              alt="Sabaragamuwa University Official Seal"
              className="w-full h-full object-contain drop-shadow-md"
            />
            {/* Laser Scan Line Effect */}
            <div className="absolute inset-x-0 h-1 bg-[#9EFFBF] opacity-75 animate-[pulse_1.5s_infinite] top-0" />
          </div>
        </div>

        <div className="space-y-1">
          <p className="font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#1A3C2B]">
            [ SABARAGAMUWA UNIVERSITY OF SRI LANKA ]
          </p>
          <h1 className="font-space text-2xl font-bold text-[#1A3C2B] uppercase tracking-tight">
            NATIONAL STAR PARTY 2026
          </h1>
        </div>

        {/* Animated Terminal Log */}
        <div className="p-2.5 bg-[#1A3C2B]/5 border border-[#1A3C2B]/30 rounded-sm font-mono-tech text-xs text-[#1A3C2B] font-bold min-w-[280px]">
          {steps[loadStep]}
        </div>
      </div>

      {/* Bottom Institutional Credentials */}
      <div className="text-center font-mono-tech z-10 space-y-0.5 border-t border-[#1A3C2B]/20 pt-4 w-full max-w-md">
        <p className="text-xs font-bold text-[#1A3C2B] uppercase tracking-wider">
          SABARAGAMUWA UNIVERSITY OF SRI LANKA
        </p>
        <p className="text-[10px] text-[#1A3C2B]/70 uppercase tracking-widest">
          DEPARTMENT OF PHYSICAL SCIENCES & TECHNOLOGY
        </p>
      </div>
    </div>
  )
}
