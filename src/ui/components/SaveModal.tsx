/**
 * In-game diegetic maritime archive chest and save manager (§3.4, §12.1).
 *
 * Allows saving voyages into lineage dossiers, restoring previous saves,
 * and importing/exporting archive files.
 */

import { useState } from 'react'
import { Download, HardDrive, Trash2, Upload, X } from 'lucide-react'
import { DrawerVisibility, useGameStore } from '../../app/store.js'
import { defaultStorageDriver } from '../../app/save/driver.js'
import { exportSaveJson, importSaveJson } from '../../app/save/manager.js'
import type { SaveSlotId } from '../../app/save/types.js'
import { useTranslation } from '../../i18n/index.js'
import { BrassButton, BrassButtonSize, BrassButtonVariant } from './BrassButton.js'
import { ParchmentCard, ParchmentVariant } from './ParchmentCard.js'
import { WaxSealBadge, WaxSealColor, WaxSealSize } from './WaxSealBadge.js'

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
      <div className="save-modal-dialog parchment-card parchment-standard">
        {/* Header Plaque */}
        <div className="flex flex-between flex-center border-bottom-line padding-bottom-xs margin-bottom-sm">
          <h2 className="margin-none font-serif text-lg flex flex-center gap-xs">
            <HardDrive size={20} aria-hidden="true" />
            {strings.save.modalTitle}
          </h2>
          <BrassButton
            variant={BrassButtonVariant.Secondary}
            size={BrassButtonSize.Small}
            onClick={handleClose}
            title={strings.common.close}
          >
            <X size={14} aria-hidden="true" />
          </BrassButton>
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
              <ParchmentCard key={id} variant={ParchmentVariant.Aged}>
                <div className="flex flex-between flex-center">
                  <strong className="font-serif">{slotLabel}</strong>
                  {meta && (
                    <WaxSealBadge
                      label={meta.era}
                      color={WaxSealColor.Vermilion}
                      size={WaxSealSize.Small}
                    />
                  )}
                </div>

                {meta ? (
                  <div className="margin-xs-y text-xs font-cursive text-md">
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
                  <p className="hint margin-xs-y text-xs font-serif">
                    {strings.save.emptySlot}
                  </p>
                )}

                <div className="flex gap-xs margin-top-sm flex-wrap">
                  <BrassButton
                    variant={BrassButtonVariant.Primary}
                    size={BrassButtonSize.Small}
                    onClick={() => handleSave(id, slotLabel)}
                  >
                    {strings.save.saveBtn} ({slotLabel})
                  </BrassButton>

                  {meta && (
                    <>
                      <BrassButton
                        variant={BrassButtonVariant.Secondary}
                        size={BrassButtonSize.Small}
                        onClick={() => handleLoad(id)}
                      >
                        {strings.save.loadBtn}
                      </BrassButton>

                      <BrassButton
                        variant={BrassButtonVariant.Secondary}
                        size={BrassButtonSize.Small}
                        icon={<Download size={13} aria-hidden="true" />}
                        onClick={() => handleExport(id)}
                        title={strings.save.exportBtn}
                      >
                        {strings.save.exportBtn}
                      </BrassButton>

                      <BrassButton
                        variant={BrassButtonVariant.Danger}
                        size={BrassButtonSize.Small}
                        icon={<Trash2 size={13} aria-hidden="true" />}
                        onClick={() => {
                          if (window.confirm(strings.save.confirmDelete)) {
                            handleDelete(id)
                          }
                        }}
                        title={strings.save.deleteBtn}
                      />
                    </>
                  )}

                  <label className="brass-btn brass-btn-secondary brass-btn-sm pointer">
                    <span className="brass-btn-content">
                      <Upload size={13} aria-hidden="true" />
                      {strings.save.importBtn}
                    </span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={(e) => handleImportFile(e, id)}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>
              </ParchmentCard>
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

          <BrassButton
            variant={BrassButtonVariant.Secondary}
            size={BrassButtonSize.Small}
            onClick={handleClose}
          >
            {strings.common.close}
          </BrassButton>
        </div>
      </div>
    </div>
  )
}
