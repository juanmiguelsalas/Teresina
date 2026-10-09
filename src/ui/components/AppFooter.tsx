/** Archive colophon line at the foot of every screen (Stitch footer). */

import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'

export function AppFooter(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const { strings } = useTranslation()
  const { year, season, day } = game.date

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span className="uppercase tracking-wider">
          Chioggia • Laguna Veneta &amp; Mare Adriatico <span className="mx-space-sm">|</span>{' '}
          Registro Nautico n. 418
        </span>
        <span className="uppercase tracking-wider">
          {strings.common.seasons[season] ?? season} {year} • {strings.common.day} {day}
        </span>
      </div>
    </footer>
  )
}
