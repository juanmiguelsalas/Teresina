/**
 * Motion preference.
 *
 * One place decides whether the game moves. The operating system preference is
 * the floor; a player may also turn motion down inside the game, which is
 * stricter and wins.
 */

let osPreference = false
let playerOverride: boolean | null = null
const subscribers = new Set<() => void>()
const keyPoseCallbacks = new Set<(progress: number) => void>()

function readOsPreference(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

let mediaQuery: MediaQueryList | null = null

function handleChange(event: MediaQueryListEvent): void {
  osPreference = event.matches
  notify()
}

function notify(): void {
  for (const callback of subscribers) callback()
  if (osPreference || playerOverride) {
    for (const callback of keyPoseCallbacks) callback(1)
  }
}

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  osPreference = readOsPreference()
  mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  mediaQuery.addEventListener('change', handleChange)
}

/** True when the game should hold still. */
export function respectsReducedMotion(): boolean {
  return playerOverride ?? osPreference
}

/** Force motion on or off, overriding the operating system. */
export function setReducedMotionOverride(value: boolean | null): void {
  playerOverride = value
  notify()
}

/** The player's explicit choice, if they made one. */
export function getReducedMotionOverride(): boolean | null {
  return playerOverride
}

export function subscribeToReducedMotion(callback: () => void): () => void {
  subscribers.add(callback)
  return () => {
    subscribers.delete(callback)
  }
}

/** Register a callback to be called when reduced motion is enabled, with progress=1. */
export function setKeyPoseCallback(callback: (progress: number) => void): () => void {
  keyPoseCallbacks.add(callback)
  return () => {
    keyPoseCallbacks.delete(callback)
  }
}
