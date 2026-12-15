'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

const HOLD_MS = 2000

type SosHoldButtonProps = {
  onActivate: () => void
  size?: 'md' | 'lg'
}

/**
 * Press-and-hold guards against accidental pocket presses.
 * Works with touch, mouse, and keyboard (hold Space or Enter).
 */
export function SosHoldButton({ onActivate, size = 'lg' }: SosHoldButtonProps) {
  const [progress, setProgress] = useState(0)
  const startRef = useRef<number | null>(null)
  const frameRef = useRef<number | null>(null)

  const reset = useCallback(() => {
    if (frameRef.current) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    startRef.current = null
    setProgress(0)
  }, [])

  const tick = useCallback(() => {
    if (startRef.current === null) return
    const p = Math.min((performance.now() - startRef.current) / HOLD_MS, 1)
    setProgress(p)
    if (p >= 1) {
      reset()
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(200)
      onActivate()
      return
    }
    frameRef.current = requestAnimationFrame(tick)
  }, [onActivate, reset])

  const start = useCallback(() => {
    if (startRef.current !== null) return
    startRef.current = performance.now()
    frameRef.current = requestAnimationFrame(tick)
  }, [tick])

  useEffect(() => reset, [reset])

  const dims = size === 'lg' ? 'size-56' : 'size-44'
  const radius = 48
  const circumference = 2 * Math.PI * radius

  return (
    <div className={cn('relative flex items-center justify-center', dims)}>
      <span className="sos-pulse absolute inset-0 rounded-full bg-sos/40" aria-hidden="true" />
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="3" className="text-sos/25" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          className="text-primary-foreground"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </svg>
      <button
        type="button"
        aria-label="SOS. Press and hold for 2 seconds to start an emergency."
        aria-describedby="sos-hold-hint"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          start()
        }}
        onPointerUp={reset}
        onPointerCancel={reset}
        onPointerLeave={reset}
        onKeyDown={(e) => {
          if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
            e.preventDefault()
            start()
          }
        }}
        onKeyUp={(e) => {
          if (e.key === ' ' || e.key === 'Enter') reset()
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={cn(
          'relative flex touch-none select-none flex-col items-center justify-center rounded-full bg-gradient-to-b from-sos to-[oklch(0.5_0.22_20)] text-sos-foreground shadow-2xl shadow-sos/50 transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-foreground/70',
          size === 'lg' ? 'size-44' : 'size-36',
          progress > 0 && 'scale-95',
        )}
      >
        <span className={cn('font-black tracking-wider', size === 'lg' ? 'text-5xl' : 'text-4xl')}>SOS</span>
        <span className="mt-1 text-xs font-semibold uppercase tracking-wide opacity-90">
          {progress > 0 ? 'Keep holding' : 'Hold 2 sec'}
        </span>
      </button>
      <span id="sos-hold-hint" className="sr-only">
        After holding, you will get a short countdown to cancel before anything happens.
      </span>
    </div>
  )
}
