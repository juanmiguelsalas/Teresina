/**
 * In-game save and load modal dialog (§3.4, §12.1).
 *
 * Allows saving to one of the 3 lineage slots, loading existing slots,
 * or exporting/importing JSON files.
 */

import { useState } from 'react'
import { Download, HardDrive, Trash2, Upload, X } from 'lucide-react'
import { DrawerVisibility, useGameStore } from '../../app/store.js'
import { defaultStorageDriver } from '../../app/save/driver.js'
import { exportSaveJson, importSaveJson } from '../../app/save/manager.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'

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
  const { strings } = useTranslation()

  const [importError, setImportError] = useState<string | null>(null)
  const [, setRefreshKey] = useState<number>(0)

  if (!isOpen) {
    return null
  }

  const metas = getSlotMetas()
  const metaMap = new Map(metas.map((m) => [m.slotId, m]))

  const handleClose = (): void => {
    setSaveModal(DrawerVisibility.Closed)
  }

  const handleSave = (slotId: SaveSlotId, slotLabel: string): void => {
    saveGame(slotId, `${slotLabel} ${strings.save.saveNameSuffix}`)
    setRefreshKey((k) => k + 1)
  }

  const handleLoad = (slotId: SaveSlotId): void => {
    loadGame(slotId)
  }

  const handleDelete = (slotId: SaveSlotId): void => {
    deleteSave(slotId)
    setRefreshKey((k) => k + 1)
  }

  const handleExport = (slotId: SaveSlotId): void => {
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
        setRefreshKey((k) => k + 1)
      } catch (err) {
        setImportError(err instanceof Error ? err.message : strings.save.invalidJson)
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="save-modal-backdrop">
      <div className="panel save-modal-dialog">
        <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs margin-bottom-sm">
          <h2 className="margin-none text-lg flex flex-center gap-xs">
            <HardDrive size={20} aria-hidden="true" />
            {strings.save.modalTitle}
          </h2>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleClose}
            aria-label={strings.common.close}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {importError && (
          <div className="panel-surface padding-sm text-warn margin-bottom-sm radius-panel border-line">
            {importError}
          </div>
        )}

        <div className="action-stack gap-sm flex-1 overflow-y-auto">
          {MANUAL_SLOTS.map(({ id, slotNum }) => {
            const meta = metaMap.get(id)
            const slotLabel = `${strings.save.slotLabel} ${slotNum}`

            return (
              <div key={id} className="panel-surface padding-md radius-panel border-line">
                <div className="flex flex-between flex-center">
                  <strong>{slotLabel}</strong>
                  {meta && (
                    <span className="hint text-2xs">
                      {new Date(meta.updatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>

                {meta ? (
                  <div className="margin-xs-y text-xs text-ink">
                    <p className="margin-none">
                      {strings.common.phase}: <strong>{meta.era.toUpperCase()}</strong> ·{' '}
                      {strings.common.year} {meta.year} ·{' '}
                      {strings.common.seasons[meta.season] ?? meta.season}{' '}
                      {strings.common.day.toLowerCase()} {meta.day}
                    </p>
                    <p className="margin-none margin-top-xs">
                      {strings.common.coins}: {meta.cash} · {strings.common.boat}: {meta.boatHealth}
                      % · {strings.common.cambiali}: {meta.notesCount}
                    </p>
                  </div>
                ) : (
                  <p className="hint margin-xs-y text-xs">
                    {strings.save.emptySlot}
                  </p>
                )}

                <div className="flex gap-xs margin-top-sm flex-wrap">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => handleSave(id, slotLabel)}
                  >
                    {strings.save.saveBtn} ({slotLabel})
                  </button>

                  {meta && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => handleLoad(id)}
                      >
                        {strings.save.loadBtn}
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm btn-icon-text"
                        onClick={() => handleExport(id)}
                        title={strings.save.exportBtn}
                      >
                        <Download size={13} aria-hidden="true" />
                        {strings.save.exportBtn}
                      </button>

                      <button
                        type="button"
                        className="btn btn-sm text-warn"
                        onClick={() => {
                          if (window.confirm(strings.save.confirmDelete)) {
                            handleDelete(id)
                          }
                        }}
                        title={strings.save.deleteBtn}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </>
                  )}

                  <label className="btn btn-sm btn-icon-text pointer">
                    <Upload size={13} aria-hidden="true" />
                    {strings.save.importBtn}
                    <input
                      type="file"
                      accept=".json"
                      onChange={(e) => handleImportFile(e, id)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex flex-between flex-center border-top-line padding-top-sm margin-top-sm">
          <button
            type="button"
            className="btn btn-sm text-soft"
            onClick={returnToTitle}
          >
            {strings.save.returnTitle}
          </button>

          <button
            type="button"
            className="btn btn-sm"
            onClick={handleClose}
          >
            {strings.common.close}
          </button>
        </div>
      </div>
    </div>
  )
}
