/**
 * Save manager modal (§3.4, §12.1): save voyages into slots, restore
 * previous saves, import/export archive files.
 */

import { useId, useState } from 'react'
import { DrawerVisibility, useGameStore } from '../../app/store.js'
import { defaultStorageDriver } from '../../app/save/driver.js'
import { exportSaveJson, importSaveJson } from '../../app/save/manager.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'
import { Button, ButtonSize, ButtonVariant, Chip, ChipTone, Icon } from './kit.js'
import { DangerConfirm } from './DangerConfirm.js'
import { DialogDismiss } from '../useDialog.js'
import { DialogShell } from './DialogShell.js'

const MANUAL_SLOTS: Array<{ id: SaveSlotId; slotNum: number }> = [
  { id: 'slot_1', slotNum: 1 },
  { id: 'slot_2', slotNum: 2 },
  { id: 'slot_3', slotNum: 3 },
]

export function SaveModal(): JSX.Element | null {
  const isOpen = useGameStore((s) => s.saveModalOpen)
  const setSaveModal = useGameStore((s) => s.setSaveModal)
  const saveGame = useGameStore((s) => s.saveGame)
  const loadGame = useGameStore((s) => s.loadGame)
  const deleteSave = useGameStore((s) => s.deleteSave)
  const getSlotMetas = useGameStore((s) => s.getSlotMetas)
  const returnToTitle = useGameStore((s) => s.returnToTitle)
  const { strings, t } = useTranslation()

  const [importError, setImportError] = useState<string | null>(null)
  const [, setRefreshKey] = useState<number>(0)
  /** The slot whose delete warning is armed, if any. */
  const [confirmingDelete, setConfirmingDelete] = useState<SaveSlotId | null>(null)
  const titleId = useId()

  if (!isOpen) {
    return null
  }

  const metas = getSlotMetas()
  const metaMap = new Map(metas.map((m) => [m.slotId, m]))

  /**
   * Any other change to a slot disarms its warning: one armed for a slot is a
   * warning about the contents of that slot, and those are about to change.
   * The modal keeps its state while closed, so closing has to disarm too.
   */
  const disarmDelete = (): void => {
    setConfirmingDelete(null)
  }

  const handleClose = (): void => {
    disarmDelete()
    setSaveModal(DrawerVisibility.Closed)
  }

  const handleSave = (slotId: SaveSlotId, slotLabel: string): void => {
    disarmDelete()
    saveGame(slotId, `${slotLabel} ${strings.save.saveNameSuffix}`)
    setRefreshKey((k) => k + 1)
  }

  const handleLoad = (slotId: SaveSlotId): void => {
    disarmDelete()
    loadGame(slotId)
  }

  const handleDelete = (slotId: SaveSlotId): void => {
    disarmDelete()
    deleteSave(slotId)
    setRefreshKey((k) => k + 1)
  }

  const handleExport = (slotId: SaveSlotId): void => {
    disarmDelete()
    const jsonStr = exportSaveJson(defaultStorageDriver, slotId)
    if (!jsonStr) {
      return
    }

    const blob = new Blob([jsonStr], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `teresina_${slotId}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>, slotId: SaveSlotId): void => {
    const file = e.target.files?.[0]
    if (!file) {
      return
    }

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string
        importSaveJson(defaultStorageDriver, content, slotId)
        setImportError(null)
        disarmDelete()
        setRefreshKey((k) => k + 1)
      } catch (err) {
        setImportError(err instanceof Error ? err.message : strings.save.invalidJson)
      }
    }
    reader.readAsText(file)
  }

  return (
    <DialogShell
      titleId={titleId}
      onClose={handleClose}
      dismiss={DialogDismiss.Allowed}
      className="flex max-h-modal flex-col"
    >
      <div className="flex flex-1 flex-col min-h-0">
        <div className="row mb-space-md border-b border-outline-variant/60 pb-space-sm">
          <h2 id={titleId} className="flex items-center gap-space-sm text-xl font-bold">
            <Icon name="hard_drive" className="text-primary" />
            {strings.save.modalTitle}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={handleClose}
            title={strings.common.close}
          >
            <Icon name="close" />
          </button>
        </div>

        {importError && (
          <div
            role="alert"
            className="mb-space-sm rounded-lg bg-error-container p-space-sm text-sm text-on-error-container"
          >
            {importError}
          </div>
        )}

        <div className="stack flex-1 overflow-y-auto">
          {MANUAL_SLOTS.map(({ id, slotNum }) => {
            const meta = metaMap.get(id)
            const slotLabel = `${strings.save.slotLabel} ${slotNum}`

            return (
              <div key={id} className={meta ? 'card' : 'card-dashed'}>
                <div className="row">
                  <strong className="font-grotesk">{slotLabel}</strong>
                  {meta && <Chip tone={ChipTone.Primary}>{meta.era}</Chip>}
                </div>

                {meta ? (
                  <div className="muted mt-space-xs">
                    <p>
                      <strong>{strings.nav.eras[meta.era] ?? meta.era.toUpperCase()}</strong> ·{' '}
                      {strings.common.year} {meta.year} ·{' '}
                      {strings.common.seasons[meta.season] ?? meta.season}{' '}
                      {strings.common.day.toLowerCase()} {meta.day}
                    </p>
                    <p>
                      {strings.common.coins}: {meta.cash} · {strings.common.boat}: {meta.boatHealth}
                      % · {strings.common.cambiali}: {meta.notesCount}
                    </p>
                  </div>
                ) : (
                  <p className="muted mt-space-xs">{strings.save.emptySlot}</p>
                )}

                <div className="mt-space-sm flex flex-wrap gap-space-xs">
                  <Button size={ButtonSize.Small} onClick={() => handleSave(id, slotLabel)}>
                    {strings.save.saveBtn} ({slotLabel})
                  </Button>

                  {meta && (
                    <>
                      <Button
                        variant={ButtonVariant.Secondary}
                        size={ButtonSize.Small}
                        onClick={() => handleLoad(id)}
                      >
                        {strings.save.loadBtn}
                      </Button>

                      <Button
                        variant={ButtonVariant.Secondary}
                        size={ButtonSize.Small}
                        icon="download"
                        onClick={() => handleExport(id)}
                        title={strings.save.exportBtn}
                      >
                        {strings.save.exportBtn}
                      </Button>

                      <DangerConfirm
                        armed={confirmingDelete === id}
                        onArmedChange={(armed) => {
                          setConfirmingDelete(armed ? id : null)
                        }}
                        label={strings.save.deleteBtn}
                        icon="delete"
                        // Inside a wrapping button row: the warning takes a line
                        // of its own instead of pushing the row around.
                        className="basis-full"
                        title={strings.save.deleteWarningTitle}
                        body={t('save.deleteWarningBody', { slot: slotLabel })}
                        confirmLabel={strings.save.deleteConfirmBtn}
                        cancelLabel={strings.common.cancel}
                        onConfirm={() => {
                          handleDelete(id)
                        }}
                      />
                    </>
                  )}

                  <label className="btn-secondary btn-sm cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary-container">
                    <Icon name="upload" className="text-[16px]" />
                    {strings.save.importBtn}
                    <input
                      type="file"
                      accept=".json"
                      onChange={(e) => handleImportFile(e, id)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            )
          })}
        </div>

        <div className="row mt-space-md border-t border-outline-variant/60 pt-space-sm">
          <Button variant={ButtonVariant.Secondary} size={ButtonSize.Small} onClick={returnToTitle}>
            {strings.save.returnTitle}
          </Button>

          <Button variant={ButtonVariant.Secondary} size={ButtonSize.Small} onClick={handleClose}>
            {strings.common.close}
          </Button>
        </div>
      </div>
    </DialogShell>
  )
}
