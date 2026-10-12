/**
 * The destructive-confirmation pattern, and the two actions that use it.
 *
 * One claim under test: nothing destroys anything on a single click, and no
 * consumer asks through `window.confirm` — a native dialog the browser can
 * suppress, which would leave the first click doing the damage, and which
 * cannot name what is lost.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { DrawerVisibility, useGameStore } from '../../src/app/store.js'
import { Language, translate } from '../../src/i18n/index.js'
import { DangerConfirm } from '../../src/ui/components/DangerConfirm.js'
import { SaveModal } from '../../src/ui/components/SaveModal.js'
import { NavalLabScreen } from '../../src/ui/screens/NavalLabScreen.js'

const en = (key: string): string => translate(Language.EN, key)

function Harness({ onConfirm }: { onConfirm: () => void }): JSX.Element {
  const [armed, setArmed] = useState<boolean>(false)

  return (
    <DangerConfirm
      armed={armed}
      onArmedChange={setArmed}
      label="Throw the nets"
      title="Throw the nets?"
      body="The ensign and the days the register holds go with them."
      confirmLabel="Throw them"
      cancelLabel="Keep them"
      onConfirm={onConfirm}
    />
  )
}

describe('DangerConfirm', () => {
  it('arms a warning on the first click and confirms only on the second', () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: 'Throw the nets' }))

    // The first click is only the question.
    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByText('Throw the nets?')).toBeDefined()
    expect(document.body.textContent).toContain(
      'The ensign and the days the register holds go with them.',
    )
    // ...and the trigger is gone, so the arming click cannot be clicked again.
    expect(screen.queryByRole('button', { name: 'Throw the nets' })).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Throw them' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('Throw the nets?')).toBeNull()
  })

  it('opens with focus on the safe action, so a stray Enter keeps the thing', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: 'Throw the nets' }))
    expect(screen.getByRole('button', { name: 'Keep them' })).toHaveFocus()

    await userEvent.keyboard('{Enter}')

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('disarms on Escape and on cancel, handing focus back to the trigger', async () => {
    const onConfirm = vi.fn()
    render(<Harness onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: 'Throw the nets' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByText('Throw the nets?')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Throw the nets' }))
    fireEvent.click(screen.getByRole('button', { name: 'Keep them' }))

    expect(onConfirm).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Throw the nets' })).toHaveFocus()
  })
})

describe('deleting a save slot', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().initGame('danger-confirm-saves', 'e1')
    useGameStore.getState().setLanguage(Language.EN)
    useGameStore.getState().saveGame('slot_1', 'Slot Under Test')
    useGameStore.getState().setSaveModal(DrawerVisibility.Open)
  })

  const slotIds = (): string[] =>
    useGameStore
      .getState()
      .getSlotMetas()
      .map((m) => m.slotId)

  it('keeps the save on the first click and erases it on the second', () => {
    // A native dialog that says no: if this consumer still used one, the delete
    // could not happen and the assertion on the slot would say so.
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<SaveModal />)

    expect(slotIds()).toContain('slot_1')

    fireEvent.click(screen.getByRole('button', { name: en('save.deleteBtn') }))

    expect(slotIds()).toContain('slot_1')
    expect(screen.getByText(en('save.deleteWarningTitle'))).toBeDefined()
    expect(confirmSpy).not.toHaveBeenCalled()

    // The warning names the slot it would erase, with the parameter filled in.
    expect(document.body.textContent).toContain(
      translate(Language.EN, 'save.deleteWarningBody', { slot: en('save.slotLabel') + ' 1' }),
    )
    expect(document.body.textContent).not.toContain('%{')

    fireEvent.click(screen.getByRole('button', { name: en('save.deleteConfirmBtn') }))

    expect(slotIds()).not.toContain('slot_1')
    expect(confirmSpy).not.toHaveBeenCalled()
  })
})

describe('launching an era', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().initGame('danger-confirm-lab', 'e1')
    useGameStore.getState().setLanguage(Language.EN)
  })

  it('asks through the shared pattern, never through a native dialog', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<NavalLabScreen />)

    fireEvent.click(screen.getByRole('button', { name: en('navalLab.launchEraBtn') }))

    expect(useGameStore.getState().game.era).toBe('e1')
    expect(confirmSpy).not.toHaveBeenCalled()

    confirmSpy.mockRestore()
  })
})
