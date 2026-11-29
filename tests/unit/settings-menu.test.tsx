/**
 * Settings popover keyboard and ARIA behaviour (audit #9).
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { SettingsMenu } from '../../src/ui/components/SettingsMenu.js'

const openMenu = async (): Promise<HTMLElement> => {
  const { container } = render(<SettingsMenu />)
  const gear = container.querySelector<HTMLElement>('button.icon-btn')!
  await userEvent.click(gear)

  return gear
}

describe('SettingsMenu', () => {
  it('closes on Escape and returns focus to the gear button', async () => {
    const gear = await openMenu()
    expect(screen.getByRole('menu')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(gear).toHaveFocus()
  })

  it('exposes toggles as menuitemcheckbox with aria-checked', async () => {
    await openMenu()

    const toggles = screen.getAllByRole('menuitemcheckbox')

    expect(toggles).toHaveLength(3)
    for (const toggle of toggles) {
      expect(toggle).toHaveAttribute('aria-checked')
    }
  })
})
