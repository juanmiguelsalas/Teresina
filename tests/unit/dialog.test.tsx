/**
 * Dialog behaviour: Escape, focus trap, focus restore (audit #9).
 */
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DialogDismiss, useDialog } from '../../src/ui/useDialog.js'

function Harness({
  onClose,
  dismiss,
}: {
  onClose: () => void
  dismiss: DialogDismiss
}): JSX.Element {
  const ref = useRef<HTMLDivElement>(null)
  useDialog(ref, onClose, dismiss)

  return (
    <div ref={ref} role="dialog">
      <button type="button">first</button>
      <button type="button">last</button>
    </div>
  )
}

describe('useDialog', () => {
  it('focuses the first control on open', () => {
    render(<Harness onClose={vi.fn()} dismiss={DialogDismiss.Allowed} />)

    expect(screen.getByText('first')).toHaveFocus()
  })

  it('closes on Escape when dismissal is allowed', async () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} dismiss={DialogDismiss.Allowed} />)

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ignores Escape when dismissal is blocked', async () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} dismiss={DialogDismiss.Blocked} />)

    await userEvent.keyboard('{Escape}')

    expect(onClose).not.toHaveBeenCalled()
  })

  it('wraps Tab from the last control to the first', async () => {
    render(<Harness onClose={vi.fn()} dismiss={DialogDismiss.Allowed} />)

    await userEvent.tab()
    expect(screen.getByText('last')).toHaveFocus()

    await userEvent.tab()
    expect(screen.getByText('first')).toHaveFocus()
  })

  it('wraps Shift+Tab from the first control to the last', async () => {
    render(<Harness onClose={vi.fn()} dismiss={DialogDismiss.Allowed} />)

    await userEvent.tab({ shift: true })

    expect(screen.getByText('last')).toHaveFocus()
  })

  it('returns focus to the opener on unmount', () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()

    const { unmount } = render(<Harness onClose={vi.fn()} dismiss={DialogDismiss.Allowed} />)
    unmount()

    expect(opener).toHaveFocus()
    opener.remove()
  })
})
