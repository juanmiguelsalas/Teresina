/**
 * Settings popover (gear icon of the TopNav): language, reading aids,
 * save slots and a way back to the title screen.
 */

import { useEffect, useRef, useState } from 'react'
import { AppTab, DrawerVisibility, useGameStore } from '../../app/store.js'
import { Language, useTranslation } from '../../i18n/index.js'
import { useDensity } from '../theme.js'
import { Icon } from './kit.js'

const DYSLEXIA_STORAGE_KEY = 'teresina-dyslexia'
const DYSLEXIA_ATTRIBUTE = 'data-dyslexia'

const NEXT_LANGUAGE: Record<Language, Language> = {
  [Language.EN]: Language.IT,
  [Language.IT]: Language.ES,
  [Language.ES]: Language.EN,
}

function useDyslexia(): { on: boolean; toggle: () => void } {
  const [on, setOn] = useState<boolean>(() => {
    if (typeof document === 'undefined') {
      return false
    }
    return document.documentElement.hasAttribute(DYSLEXIA_ATTRIBUTE)
  })

  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }

    if (!on) {
      document.documentElement.removeAttribute(DYSLEXIA_ATTRIBUTE)
    } else {
      document.documentElement.setAttribute(DYSLEXIA_ATTRIBUTE, '')
    }

    try {
      localStorage.setItem(DYSLEXIA_STORAGE_KEY, on ? '1' : '0')
    } catch {
      // Private mode: this visit only.
    }
  }, [on])

  return { on, toggle: () => setOn((v) => !v) }
}

function MenuItem({
  icon,
  label,
  onClick,
  pressed,
}: {
  icon: string
  label: string
  onClick: () => void
  pressed?: boolean
}): JSX.Element {
  return (
    <button
      type="button"
      role="menuitem"
      aria-pressed={pressed}
      onClick={onClick}
      className="flex w-full items-center gap-space-sm rounded px-space-sm py-space-sm text-left text-sm text-on-surface hover:bg-surface-container-high"
    >
      <Icon name={icon} className="text-[18px] text-primary" />
      <span className="flex-1">{label}</span>
      {pressed && <Icon name="check" className="text-[16px] text-primary" />}
    </button>
  )
}

export function SettingsMenu(): JSX.Element {
  const [open, setOpen] = useState<boolean>(false)
  const ref = useRef<HTMLDivElement>(null)
  const { lang, setLanguage, strings } = useTranslation()
  const { density, toggle: toggleDensity } = useDensity()
  const dyslexia = useDyslexia()
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const setActiveTab = useGameStore((s) => s.setActiveTab)

  // Close on outside click.
  useEffect(() => {
    if (!open) {
      return
    }

    const onDown = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const run = (action: () => void): void => {
    setOpen(false)
    action()
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="icon-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        title={strings.nav.settings}
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="settings" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-12 z-50 w-72 rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-space-sm shadow-overlay"
        >
          <MenuItem
            icon="translate"
            label={strings.nav.languageName}
            onClick={() => setLanguage(NEXT_LANGUAGE[lang])}
          />
          <MenuItem
            icon="match_case"
            label={dyslexia.on ? strings.nav.dyslexiaOn : strings.nav.dyslexiaOff}
            pressed={dyslexia.on}
            onClick={dyslexia.toggle}
          />
          <MenuItem
            icon="density_small"
            label={
              density === 'compact' ? strings.nav.densityCompact : strings.nav.densityComfortable
            }
            pressed={density === 'compact'}
            onClick={toggleDensity}
          />
          <div className="my-space-xs border-t border-outline-variant/40" />
          <MenuItem
            icon="save"
            label={strings.nav.openSave}
            onClick={() => run(() => setSaveModal(DrawerVisibility.Open))}
          />
          <MenuItem
            icon="home"
            label={strings.nav.returnTitle}
            onClick={() => run(() => setActiveTab(AppTab.Title))}
          />
        </div>
      )}
    </div>
  )
}
