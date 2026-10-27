let reducedMotionCache: boolean | null = null
let mediaQueryListener: MediaQueryList | null = null
const subscribers = new Set<() => void>()

export function respectsReducedMotion(): boolean {
  if (typeof window === 'undefined') return false

  if (reducedMotionCache !== null) {
    return reducedMotionCache
  }

  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotionCache = mediaQuery.matches

  if (!mediaQueryListener) {
    mediaQueryListener = mediaQuery
    mediaQuery.addEventListener('change', handleChange)
  }

  return reducedMotionCache
}

function handleChange(event: MediaQueryListEvent): void {
  reducedMotionCache = event.matches
  subscribers.forEach((callback) => callback())
}

export function subscribeToReducedMotion(callback: () => void): () => void {
  subscribers.add(callback)
  return () => subscribers.delete(callback)
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(respectsReducedMotion())

  useEffect(() => {
    return subscribeToReducedMotion(() => setReduced(respectsReducedMotion()))
  }, [])

  return reduced
}

import { useEffect, useState } from 'react'

export interface AnimationConfig {
  duration?: number
  easing?: string
  delay?: number
  reducedMotionDuration?: number
}

export function getAnimationConfig(config: AnimationConfig): AnimationConfig {
  if (respectsReducedMotion()) {
    return {
      ...config,
      duration: config.reducedMotionDuration ?? 0.01,
      delay: 0,
    }
  }
  return config
}

export function createReducedMotionStyle(config: AnimationConfig): React.CSSProperties {
  const finalConfig = getAnimationConfig(config)
  return {
    animationDuration: `${finalConfig.duration}ms`,
    animationTimingFunction: finalConfig.easing,
    animationDelay: `${finalConfig.delay}ms`,
  }
}
