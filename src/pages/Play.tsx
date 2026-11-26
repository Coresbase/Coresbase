import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import App from '../App'
import { clearGuestSave, readGuestSave, writeGuestSave } from '../lib/guestSave'
import type { SaveData } from '../game/save'

export default function Play() {
  const [progress, setProgress] = useState(() => {
    try {
      return { save: readGuestSave(), message: '' }
    } catch (error) {
      return {
        save: null,
        message: error instanceof Error ? error.message : 'Browser storage is unavailable.',
      }
    }
  })
  const [choice, setChoice] = useState<'continue' | 'new' | null>(null)

  const savedGame: SaveData | null = progress.save
  const storageMessage = progress.message

  const saveProgress = useCallback((save: SaveData) => {
    writeGuestSave(save)
  }, [])

  const clearProgress = useCallback(() => {
    clearGuestSave()
  }, [])

  const startNewGame = () => {
    try {
      clearProgress()
    } catch (error) {
      setProgress((current) => ({
        ...current,
        message: error instanceof Error ? error.message : 'Could not clear saved progress.',
      }))
    }
    setChoice('new')
  }

  if (savedGame && choice === null) {
    return (
      <main className="save-choice">
        <Link className="text-link" to="/">← Coresbase</Link>
        <section className="save-choice-card">
          <p className="eyebrow">Guest progress found</p>
          <h1>Welcome back.</h1>
          <p className="save-summary">
            Wave {savedGame.completed ? 'campaign complete' : savedGame.wave} · ${savedGame.money} budget
            · {savedGame.towers.length} {savedGame.towers.length === 1 ? 'defense' : 'defenses'}
          </p>
          <div className="save-choice-actions">
            <button className="btn primary" type="button" onClick={() => setChoice('continue')}>
              Continue
            </button>
            <button className="btn" type="button" onClick={startNewGame}>
              New game
            </button>
          </div>
          <p className="landing-note">Saved only in this browser. Clearing site data removes it.</p>
        </section>
      </main>
    )
  }    

  if (choice === 'continue' && savedGame) {
    return (
      <div className="play-page">
        {storageMessage && <p className="storage-warning" role="status">{storageMessage}</p>}
        <App initialSave={savedGame} onSave={saveProgress} onResetSave={clearProgress} />
      </div>
    )
  }

  return (
    <div className="play-page">
      {storageMessage && <p className="storage-warning" role="status">{storageMessage}</p>}
      <App onSave={saveProgress} onResetSave={clearProgress} />
    </div>
  )
}
