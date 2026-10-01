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

const MANUAL_SLOTS: Array<{ id: SaveSlotId; label: string }> = [
  { id: 'slot_1', label: 'Slot 1' },
  { id: 'slot_2', label: 'Slot 2' },
  { id: 'slot_3', label: 'Slot 3' },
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

  const handleSave = (slotId: SaveSlotId, label: string): void => {
    saveGame(slotId, `${label} Save`)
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
        setImportError(err instanceof Error ? err.message : 'Invalid JSON file')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(3, 7, 18, 0.75)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        zIndex: 100,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="panel"
        style={{
          width: 'min(92vw, 40rem)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <div
          className="flex"
          style={{
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--line)',
            paddingBottom: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 'var(--text-lg)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <HardDrive size={20} aria-hidden="true" />
            {strings.save.modalTitle}
          </h2>
          <button
            type="button"
            className="btn"
            onClick={handleClose}
            aria-label={strings.common.close}
            style={{ padding: '0.25rem 0.5rem' }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {importError && (
          <div
            className="panel-surface"
            style={{ padding: '0.75rem', color: 'var(--terracotta)', marginBottom: '1rem' }}
          >
            {importError}
          </div>
        )}

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
          }}
        >
          {MANUAL_SLOTS.map(({ id, label }) => {
            const meta = metaMap.get(id)

            return (
              <div
                key={id}
                className="panel-surface"
                style={{
                  padding: '1rem',
                  borderRadius: 'var(--radius-panel)',
                  border: '1px solid var(--line)',
                }}
              >
                <div
                  className="flex"
                  style={{ justifyContent: 'space-between', alignItems: 'center' }}
                >
                  <strong>{label}</strong>
                  {meta && (
                    <span className="hint" style={{ fontSize: 'var(--text-2xs)' }}>
                      {new Date(meta.updatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                </div>

                {meta ? (
                  <div
                    style={{ margin: '0.5rem 0', fontSize: 'var(--text-xs)', color: 'var(--ink)' }}
                  >
                    <p style={{ margin: 0 }}>
                      {strings.common.phase}: <strong>{meta.era.toUpperCase()}</strong> ·{' '}
                      {strings.common.year} {meta.year} ·{' '}
                      {strings.common.seasons[meta.season] ?? meta.season}{' '}
                      {strings.common.day.toLowerCase()} {meta.day}
                    </p>
                    <p style={{ margin: '0.25rem 0 0' }}>
                      {strings.common.coins}: {meta.cash} · {strings.common.boat}: {meta.boatHealth}
                      % · {strings.common.cambiali}: {meta.notesCount}
                    </p>
                  </div>
                ) : (
                  <p className="hint" style={{ margin: '0.5rem 0', fontSize: 'var(--text-xs)' }}>
                    {strings.save.emptySlot}
                  </p>
                )}

                <div
                  className="flex"
                  style={{ gap: '0.5rem', marginTop: '0.75rem', flexWrap: 'wrap' }}
                >
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleSave(id, label)}
                    style={{ fontSize: 'var(--text-xs)', padding: '0.35rem 0.75rem' }}
                  >
                    {strings.save.saveBtn} ({label})
                  </button>

                  {meta && (
                    <>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleLoad(id)}
                        style={{ fontSize: 'var(--text-xs)', padding: '0.35rem 0.75rem' }}
                      >
                        {strings.save.loadBtn}
                      </button>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleExport(id)}
                        title={strings.save.exportBtn}
                        style={{
                          fontSize: 'var(--text-xs)',
                          padding: '0.35rem 0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <Download size={13} aria-hidden="true" />
                        {strings.save.exportBtn}
                      </button>

                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          if (window.confirm(strings.save.confirmDelete)) {
                            handleDelete(id)
                          }
                        }}
                        title={strings.save.deleteBtn}
                        style={{
                          fontSize: 'var(--text-xs)',
                          padding: '0.35rem 0.5rem',
                          color: 'var(--terracotta)',
                        }}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </>
                  )}

                  <label
                    className="btn"
                    style={{
                      fontSize: 'var(--text-xs)',
                      padding: '0.35rem 0.75rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                  >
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

        <div
          className="flex"
          style={{
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '1px solid var(--line)',
            paddingTop: '1rem',
            marginTop: '1rem',
          }}
        >
          <button
            type="button"
            className="btn"
            onClick={returnToTitle}
            style={{ color: 'var(--ink-soft)', fontSize: 'var(--text-xs)' }}
          >
            {strings.save.returnTitle}
          </button>

          <button
            type="button"
            className="btn"
            onClick={handleClose}
            style={{ fontSize: 'var(--text-xs)' }}
          >
            {strings.common.close}
          </button>
        </div>
      </div>
    </div>
  )
}
