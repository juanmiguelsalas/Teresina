/** Slim bottom-edge status bar with camera reset and archive colophon. */

import { useGameStore } from '../../app/store.js'
import { useTranslation } from '../../i18n/index.js'
import { Icon } from './kit.js'

export function AppFooter(): JSX.Element {
  const game = useGameStore((s) => s.game)
  const requestCameraReset = useGameStore((s) => s.requestCameraReset)
  const { strings } = useTranslation()
  const { year, season, day } = game.date

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        <span>
          {strings.footer.colophon} <span className="mx-space-sm">|</span> {strings.footer.registry}
        </span>
        <div className="flex items-center gap-space-md">
          <button
            type="button"
            className="hud-cam-reset"
            onClick={requestCameraReset}
            title={strings.footer.resetView}
          >
            <Icon name="center_focus_strong" className="text-[14px]" />
            <span>3D</span>
          </button>
          <span>
            {strings.common.seasons[season] ?? season} {year} • {strings.common.day} {day}
          </span>
        </div>
      </div>
    </footer>
  )
}
