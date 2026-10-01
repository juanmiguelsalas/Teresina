/**
 * Phase 7 of docs/UI_MODERNIZATION_PLAN.md: the small SVG instruments.
 *
 * Three rules bind every instrument here (docs/UI_REFRESH.md §2):
 *
 * 1. Stroke-only, single weight, drawn from the §10.2 palette *by token* —
 *    `var(--info)`, `var(--warn)` — so the night watch retunes them for free.
 * 2. Never the only carrier of meaning: each one ships with its number and
 *    its §-paragraph in text, honouring §12.4's never-colour-alone rule for
 *    shape as well.
 * 3. No animation of the kind §10.7 reserves; they are readouts, not toys.
 *
 * They read the lab's real state — no fixture numbers, no re-implementation.
 */
import type { Wind, WindDirection } from '../core/types.js'
import { useTranslation } from '../i18n/index.js'

/** The four §5.2.1 winds, in the order the rose draws them, plus calm. */
const ROSE_POINTS: { dir: WindDirection; label: string; angle: number }[] = [
  { dir: 'maestrale', label: 'NW', angle: -90 },
  { dir: 'bora', label: 'NE', angle: 0 },
  { dir: 'scirocco', label: 'SE', angle: 90 },
  { dir: 'garbino', label: 'SW', angle: 180 },
]

/**
 * The §5.2.1 wind as a compass rose: the prevailing wind's spoke lit, the
 * strength as a longer spoke, calm as a plain dot. The text beside it is the
 * instrument's actual reading.
 */
export function WindRose({ wind }: { wind: Wind }): JSX.Element {
  const { strings } = useTranslation()
  const active = ROSE_POINTS.find((p) => p.dir === wind.direction)
  const spoke = wind.strength > 0 ? 3.4 + wind.strength * 1.8 : 0
  return (
    <span className="instrument" title={`§5.2.1 — ${wind.direction} ${wind.strength}`}>
      <svg
        className="rose"
        viewBox="0 0 16 16"
        width="18"
        height="18"
        aria-hidden="true"
        focusable="false"
      >
        {ROSE_POINTS.map(({ dir, angle }) => {
          const lit = dir === wind.direction && wind.strength > 0
          const a = (angle * Math.PI) / 180
          const r = lit ? spoke : 4.2
          return (
            <line
              key={dir}
              x1={8 + Math.cos(a) * 1.4}
              y1={8 + Math.sin(a) * 1.4}
              x2={8 + Math.cos(a) * r}
              y2={8 + Math.sin(a) * r}
              className={lit ? 'rose-spoke-lit' : 'rose-spoke'}
            />
          )
        })}
        {wind.strength === 0 && <circle cx="8" cy="8" r="1.6" className="rose-calm" />}
      </svg>
      <span className="instrument-reading">
        {active ? `${active.label} ${wind.strength}` : strings.common.calm}
      </span>
    </span>
  )
}

/**
 * §5.2.4's tension, 0–10, as an arc around the number. The arc's colour is
 * informational only — the number and the word carry the meaning.
 */
export function TensionGauge({
  tension,
  max = 10,
}: {
  tension: number
  max?: number
}): JSX.Element {
  const { strings } = useTranslation()
  const frac = Math.max(0, Math.min(1, tension / max))
  const sweep = frac * 270
  const arc = (startAngle: number, endAngle: number, r: number): string => {
    const a0 = (startAngle * Math.PI) / 180
    const a1 = (endAngle * Math.PI) / 180
    const x0 = 12 + Math.cos(a0) * r
    const y0 = 12 + Math.sin(a0) * r
    const x1 = 12 + Math.cos(a1) * r
    const y1 = 12 + Math.sin(a1) * r
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${endAngle - startAngle > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
  }
  return (
    <span className="instrument" title={strings.instruments.tensionTitle}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
        <path d={arc(135, 405, 9)} className="gauge-track" />
        {sweep > 0 && <path d={arc(135, 135 + sweep, 9)} className="gauge-fill" />}
      </svg>
      <span className="instrument-reading">{tension}</span>
    </span>
  )
}

const BANK_KEYS: Array<'coastal' | 'pelagic' | 'offshore'> = ['coastal', 'pelagic', 'offshore']

/**
 * §5.5's bank health, one spark bar per group (0–100). Numeric text sits on
 * each bar; the fill amount duplicates what the number already says.
 */
export function BankSparks({
  banks,
}: {
  banks: Record<'coastal' | 'pelagic' | 'offshore', number>
}): JSX.Element {
  const { strings } = useTranslation()
  return (
    <div className="bank-sparks" title={strings.instruments.banksTitle}>
      {BANK_KEYS.map((group) => {
        const v = Math.round(banks[group] ?? 0)
        const label = strings.instruments.bankGroups[group] ?? group
        return (
          <span className="instrument bank-spark" key={group}>
            <svg viewBox="0 0 20 6" width="20" height="6" aria-hidden="true" focusable="false">
              <rect x="0" y="0" width="20" height="6" rx="3" className="spark-track" />
              <rect
                x="0"
                y="0"
                width={Math.max(1, (v / 100) * 20).toFixed(2)}
                height="6"
                rx="3"
                className="spark-fill"
              />
            </svg>
            <span className="instrument-reading">
              {label} {v}
            </span>
          </span>
        )
      })}
    </div>
  )
}
