import { useCallback, useEffect, useRef, useState } from 'react'

const COOLDOWN_MS = 3000

/**
 * Compulsory post-scan cooldown. While locked, `isLocked` is true and
 * `secondsLeft` counts down from 3 -> 0 so the scanner UI can show a
 * visible countdown and refuse to process another decoded QR value,
 * preventing the same badge from being scanned twice in one pass.
 */
export function useCooldown(durationMs = COOLDOWN_MS) {
  const [isLocked, setIsLocked] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const timeoutRef = useRef(null)
  const intervalRef = useRef(null)

  const reset = useCallback(() => {
    clearTimeout(timeoutRef.current)
    clearInterval(intervalRef.current)
    setIsLocked(false)
    setSecondsLeft(0)
  }, [])

  const start = useCallback(() => {
    setIsLocked(true)
    setSecondsLeft(Math.ceil(durationMs / 1000))

    clearTimeout(timeoutRef.current)
    clearInterval(intervalRef.current)

    const startedAt = Date.now()
    intervalRef.current = setInterval(() => {
      const remaining = durationMs - (Date.now() - startedAt)
      setSecondsLeft(Math.max(0, Math.ceil(remaining / 1000)))
    }, 200)

    timeoutRef.current = setTimeout(() => {
      reset()
    }, durationMs)
  }, [durationMs, reset])

  useEffect(
    () => () => {
      clearTimeout(timeoutRef.current)
      clearInterval(intervalRef.current)
    },
    []
  )

  return { isLocked, secondsLeft, start, reset }
}
