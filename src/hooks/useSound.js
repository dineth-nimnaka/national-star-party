import { useMemo } from 'react'

/**
 * Preloads the two feedback tones once per component and returns simple
 * play() functions. Uses native <audio> via the Audio() constructor
 * rather than a library — this is two short clips, not a media player.
 * cloneNode-free "restart from 0" trick: reset currentTime before each
 * play so rapid consecutive scans (edge case right at cooldown boundary)
 * still play the full tone instead of overlapping silently.
 */
export function useSound() {
  const successAudio = useMemo(() => new Audio('/sounds/success-beep.wav'), [])
  const errorAudio = useMemo(() => new Audio('/sounds/error-tone.wav'), [])

  function playSuccess() {
    try {
      successAudio.currentTime = 0
      successAudio.play().catch(() => {})
    } catch {
      /* Autoplay can be blocked before first user gesture — non-fatal. */
    }
  }

  function playError() {
    try {
      errorAudio.currentTime = 0
      errorAudio.play().catch(() => {})
    } catch {
      /* no-op */
    }
  }

  return { playSuccess, playError }
}
