import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import coresbaseLogo from '../assets/coresbase.png'
import App from '../App'
import IntroMenuEnhancer from '../components/IntroMenuEnhancer'
import { PerimeterCore } from '../game/core'
import { getMap } from '../game/maps'
import { INCIDENT_BY_ID, LOADOUT_BY_ID } from '../game/runOptions'
import { ICON_PLAY_URL, ICON_RESTART_URL, ICON_STAR_URL } from '../game/uiAssets'
import {
  awardCertificationPoints,
  CERTIFICATION_UNLOCKS,
  EMPTY_CERTIFICATION_PROGRESS,
  purchaseCertificationUnlock,
  type CertificationProgress,
  type CompletedRun,
} from '../game/certification'
import { exportSaveCode, importSaveCode } from '../game/saveCode'
import type { SaveData } from '../game/save'
import {
  clearGuestSave,
  readGuestSave,
  writeGuestSave,
} from '../lib/guestSave'
import {
  readCertificationProgress,
  writeCertificationProgress,
} from '../lib/certificationStorage'

interface PlayProgress {
  save: SaveData | null
  certification: CertificationProgress
  message: string
}

function readProgress(): PlayProgress {
  let save: SaveData | null = null
  let certification: CertificationProgress = {
    ...EMPTY_CERTIFICATION_PROGRESS,
    unlockedContentIds: [],
    awardedRunIds: [],
  }
  const messages: string[] = []
  try {
    save = readGuestSave()
  } catch (error) {
    messages.push(error instanceof Error ? error.message : 'Browser save is unavailable.')
  }
  try {
    certification = readCertificationProgress()
  } catch (error) {
    messages.push(error instanceof Error ? error.message : 'Certification progress is unavailable.')
  }
  return { save, certification, message: messages.join(' ') }
}

function CertificationLab({
  progress,
  onUnlock,
}: {
  progress: CertificationProgress
  onUnlock: (unlockId: string) => void
}) {
  return (
    <section className="certification-panel" aria-labelledby="certification-title">
      <div className="certification-heading">
        <div>
          <p className="eyebrow">Between-run progression</p>
          <h2 id="certification-title">Certification Lab</h2>
        </div>
        <p className="certification-points"><b>{progress.points}</b> points</p>
      </div>
      <p className="hint">
        Earn points after every run. Unlocks add alternative strategies, not permanent stat boosts.
      </p>
      <div className="certification-unlocks">
        {CERTIFICATION_UNLOCKS.map((unlock) => {
          const owned = progress.unlockedContentIds.includes(unlock.id)
          return (
            <article className="certification-unlock" key={unlock.id}>
              <div>
                <span className="patch-rarity">{unlock.category} option</span>
                <h3>{unlock.name}</h3>
                <p>{unlock.description}</p>
              </div>
              {owned ? (
                <span className="certification-owned" aria-label={`${unlock.name} unlocked`}>Unlocked</span>
              ) : (
                <button
                  className="btn"
                  type="button"
                  disabled={progress.points < unlock.cost}
                  onClick={() => onUnlock(unlock.id)}
                >
                  Unlock · {unlock.cost} CP
                </button>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default function Play() {
  const [progress, setProgress] = useState(readProgress)
  const progressRef = useRef(progress)
  const [progressToolsOpen, setProgressToolsOpen] = useState(false)
  const [choice, setChoice] = useState<'continue' | 'new' | null>(null)
  const [activeSave, setActiveSave] = useState<SaveData | null>(null)
  const [runStarted, setRunStarted] = useState(false)
  const [saveCode, setSaveCode] = useState('')
  const [importCode, setImportCode] = useState('')
  const [actionMessage, setActionMessage] = useState('')

  const savedGame = progress.save

  const saveProgress = useCallback((save: SaveData) => {
    writeGuestSave(save)
    const updated = { ...progressRef.current, save }
    progressRef.current = updated
    setProgress(updated)
  }, [])

  const clearProgress = useCallback(() => {
    clearGuestSave()
    const updated = { ...progressRef.current, save: null }
    progressRef.current = updated
    setProgress(updated)
  }, [])

  const completeRun = useCallback((run: CompletedRun) => {
    const result = awardCertificationPoints(progressRef.current.certification, run)
    writeCertificationProgress(result.progress)
    const updated = { ...progressRef.current, certification: result.progress }
    progressRef.current = updated
    setProgress(updated)
    return result.awarded
  }, [])
  const startRun = useCallback(() => setRunStarted(true), [])

  const unlockContent = useCallback((unlockId: string) => {
    try {
      const certification = purchaseCertificationUnlock(
        progressRef.current.certification,
        unlockId,
      )
      writeCertificationProgress(certification)
      const updated = { ...progressRef.current, certification, message: '' }
      progressRef.current = updated
      setProgress(updated)
      setActionMessage('Option unlocked. It is available for your next run.')
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : 'Could not unlock this option.')
    }
  }, [])

  const startNewGame = () => {
    try {
      clearProgress()
      setActionMessage('')
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : 'Could not clear the previous save.')
    }
    setChoice('new')
    setRunStarted(false)
    setActiveSave(null)
  }

  const createSaveCode = () => {
    if (!progress.save) {
      setActionMessage('Complete or lose a wave first so there is a saved checkpoint to export.')
      return
    }
    try {
      setSaveCode(exportSaveCode(progress.save, progress.certification))
      setActionMessage('Save code ready. Copy it and keep it somewhere safe.')
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : 'Could not create a save code.')
    }
  }

  const restoreSaveCode = () => {
    try {
      const imported = importSaveCode(importCode)
      writeGuestSave(imported.save)
      writeCertificationProgress(imported.progression)
      const updated = {
        save: imported.save,
        certification: imported.progression,
        message: '',
      }
      progressRef.current = updated
      setProgress(updated)
      setChoice('continue')
      setActiveSave(imported.save)
      setRunStarted(false)
      setSaveCode('')
      setImportCode('')
      setActionMessage('Save and Certification progress imported.')
    } catch (error) {
      setActionMessage(error instanceof Error ? error.message : 'Could not import this save code.')
    }
  }

  const progressTools = (
    <ProgressToolsDialog
      open={progressToolsOpen}
      progress={progress.certification}
      saveCode={saveCode}
      importCode={importCode}
      actionMessage={actionMessage}
      setImportCode={setImportCode}
      onUnlock={unlockContent}
      onExport={createSaveCode}
      onImport={restoreSaveCode}
      onClose={() => setProgressToolsOpen(false)}
    />
  )

  if (savedGame && choice === null && !runStarted) {
    let mapName: string
    try {
      mapName = getMap(savedGame.mapId).name
    } catch {
      mapName = savedGame.mapId
    }
    const difficultyName = PerimeterCore.DIFFICULTIES[savedGame.difficulty]?.name ?? savedGame.difficulty
    const modeName = PerimeterCore.MODES[savedGame.mode] ?? savedGame.mode
    const loadoutName = LOADOUT_BY_ID.get(savedGame.loadout)?.name ?? savedGame.loadout
    const incidentName = savedGame.incident !== 'none'
      ? (INCIDENT_BY_ID.get(savedGame.incident)?.name ?? savedGame.incident)
      : null

    return (
      <main className="save-choice">
        <div className="save-choice-shell">
          <Link className="text-link save-back-link" to="/">← Back to Coresbase</Link>
          <section className="save-choice-card" aria-labelledby="save-welcome-title">
            <p className="save-choice-tab">Saved Shift Found</p>
            <div className="save-choice-head">
              <img className="save-choice-logo" src={coresbaseLogo} alt="Coresbase" />
              <div className="save-choice-title-group">
                <h1 id="save-welcome-title">Welcome back</h1>
                <p className="save-choice-subtitle">
                  <span>{mapName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{difficultyName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{modeName}</span>
                </p>
              </div>
            </div>

            <dl className="save-telemetry" aria-label="Saved shift telemetry">
              <div>
                <dt>Wave</dt>
                <dd>{savedGame.completed ? 'Complete' : savedGame.wave}</dd>
              </div>
              <div>
                <dt>Core Integrity</dt>
                <dd>{savedGame.integrity}/{PerimeterCore.START_INTEGRITY}</dd>
              </div>
              <div>
                <dt>Budget</dt>
                <dd>${savedGame.money}</dd>
              </div>
              <div>
                <dt>Defenses</dt>
                <dd>{savedGame.towers.length}</dd>
              </div>
            </dl>

            <p className="save-summary">
              <span>{loadoutName}</span>
              {incidentName && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{incidentName}</span>
                </>
              )}
              {savedGame.patches.length > 0 && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {savedGame.patches.length} {savedGame.patches.length === 1 ? 'Patch' : 'Patches'} active
                  </span>
                </>
              )}
            </p>

            <div className="save-choice-actions">
              <button
                className="btn primary btn-with-icon save-btn-continue"
                type="button"
                onClick={() => {
                  setActiveSave(savedGame)
                  setChoice('continue')
                }}
              >
                <img className="hud-img-icon" src={ICON_PLAY_URL} alt="" aria-hidden="true" decoding="async" />
                <span>Continue Shift</span>
              </button>
              <button className="btn btn-with-icon" type="button" onClick={startNewGame}>
                <img className="hud-img-icon" src={ICON_RESTART_URL} alt="" aria-hidden="true" decoding="async" />
                <span>New Game</span>
              </button>
              <button className="btn btn-with-icon" type="button" onClick={() => setProgressToolsOpen(true)}>
                <img className="hud-img-icon" src={ICON_STAR_URL} alt="" aria-hidden="true" decoding="async" />
                <span>Progress &amp; Saves</span>
              </button>
            </div>
            <p className="landing-note">Saved only in this browser. Clearing site data removes it.</p>
          </section>
          {progress.message && <p className="storage-warning" role="status">{progress.message}</p>}
        </div>
        {progressTools}
      </main>
    )
  }

  if (choice === 'continue' && activeSave) {
    return (
      <div className="play-page">
        {progress.message && <p className="storage-warning" role="status">{progress.message}</p>}
        <App
          initialSave={activeSave}
          onSave={saveProgress}
          onResetSave={clearProgress}
          onRunComplete={completeRun}
          onRunStarted={startRun}
          onOpenProgress={() => setProgressToolsOpen(true)}
        />
        <IntroMenuEnhancer activeKey={`continue:${activeSave.runId}`} />
        {progressTools}
      </div>
    )
  }

  return (
    <div className="play-page">
      {progress.message && <p className="storage-warning" role="status">{progress.message}</p>}
      <App
        onSave={saveProgress}
        onResetSave={clearProgress}
        onRunComplete={completeRun}
        onRunStarted={startRun}
        onOpenProgress={() => setProgressToolsOpen(true)}
        unlockedContentIds={progress.certification.unlockedContentIds}
      />
      <IntroMenuEnhancer activeKey={`new:${progress.certification.unlockedContentIds.join(',')}`} />
      {progressTools}
    </div>
  )
}

function ProgressToolsDialog({
  open,
  progress,
  saveCode,
  importCode,
  actionMessage,
  setImportCode,
  onUnlock,
  onExport,
  onImport,
  onClose,
}: {
  open: boolean
  progress: CertificationProgress
  saveCode: string
  importCode: string
  actionMessage: string
  setImportCode: (code: string) => void
  onUnlock: (unlockId: string) => void
  onExport: () => void
  onImport: () => void
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      className="progress-tools-dialog"
      ref={dialogRef}
      aria-labelledby="progress-tools-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      <div className="progress-tools-content">
        <header className="progress-tools-heading">
          <div>
            <p className="eyebrow">Between-run progression</p>
            <h2 id="progress-tools-title">Progress &amp; saves</h2>
          </div>
          <button
            className="btn"
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
          >
            Close
          </button>
        </header>
        <CertificationLab progress={progress} onUnlock={onUnlock} />
        <SaveCodeTools
          saveCode={saveCode}
          importCode={importCode}
          actionMessage={actionMessage}
          setImportCode={setImportCode}
          onExport={onExport}
          onImport={onImport}
        />
      </div>
    </dialog>
  )
}

function SaveCodeTools({
  saveCode,
  importCode,
  actionMessage,
  setImportCode,
  onExport,
  onImport,
}: {
  saveCode: string
  importCode: string
  actionMessage: string
  setImportCode: (code: string) => void
  onExport: () => void
  onImport: () => void
}) {
  return (
    <section className="save-code-panel" aria-labelledby="save-code-title">
      <div>
        <p className="eyebrow">Portable backup</p>
        <h2 id="save-code-title">Save code</h2>
      </div>
      <p className="hint">A code includes your latest between-wave checkpoint and Certification progress.</p>
      <div className="save-choice-actions">
        <button className="btn" type="button" onClick={onExport}>Create save code</button>
      </div>
      {saveCode && (
        <label className="save-code-field">
          Exported save code
          <textarea readOnly value={saveCode} rows={4} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
      <label className="save-code-field">
        Import save code
        <textarea
          value={importCode}
          onChange={(event) => setImportCode(event.currentTarget.value)}
          rows={3}
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste a Coresbase save code"
        />
      </label>
      <button className="btn primary" type="button" disabled={!importCode.trim()} onClick={onImport}>
        Import save and progress
      </button>
      {actionMessage && <p className="hint" role="status">{actionMessage}</p>}
    </section>
  )
}
