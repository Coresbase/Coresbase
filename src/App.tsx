import { useEffect, useState } from 'react'
import netwardLogo from './assets/coresbase.png'
import { PerimeterCore } from './game/core'
import type { CompletedRun, CertificationUnlockId } from './game/certification'
import { INCIDENTS, LOADOUTS } from './game/runOptions'
import { mountGame } from './game/renderer'
import type { SaveData } from './game/save'
import './App.css'

type AppProps = {
  initialSave?: SaveData | null
  onSave?: (save: SaveData) => void
  onResetSave?: () => void
  onRunComplete?: (run: CompletedRun) => number
  onRunStarted?: () => void
  onOpenProgress?: () => void
  unlockedContentIds?: CertificationUnlockId[]
}

function App({
  initialSave = null,
  onSave,
  onResetSave,
  onRunComplete,
  onRunStarted,
  onOpenProgress,
  unlockedContentIds = [],
}: AppProps) {
  const [drawerPinned, setDrawerPinned] = useState(false)
  const activeUnlocks = initialSave?.unlockedContentIds ?? unlockedContentIds
  useEffect(
    () => mountGame(initialSave, onSave, onResetSave, onRunComplete, onRunStarted, activeUnlocks),
    [initialSave, onSave, onResetSave, onRunComplete, onRunStarted, activeUnlocks],
  )

  return (
    <div className="app" id="game-app">
      <header className="hud">
        <div className="brand">
          <a href="/">
          <img className="brand-logo" src={netwardLogo} alt="NetWard logo" />
          </a>
          <span>
            <small id="hud-run">Security operations · 12-wave shift</small>
          </span>
        </div>
        <div className="stats">
          <div className="stat">
            <label>Core integrity</label>
            <b id="hud-int">20/20</b>
            <div className="meter" id="hud-meter">
              <i id="hud-bar" />
            </div>
          </div>
          <div className="stat money">
            <label>Budget</label>
            <b id="hud-money">$200</b>
          </div>
          <div className="stat">
            <label>Wave</label>
            <b id="hud-wave">0/12</b>
          </div>
        </div>
        <div className="controls">
          <button className="btn primary" id="btn-wave" type="button">
            Start wave 1
          </button>
          <button className="btn call-early" id="btn-call-early" type="button" hidden>
            Call next wave early
          </button>
          <button className="btn" id="btn-speed" type="button" title="Game speed (F)">
            1×
          </button>
          <button className="btn" id="btn-pause" type="button" title="Pause (P)">
            Pause
          </button>
          <button className="btn" id="btn-mute" type="button" title="Sound (M)">
            Sound on
          </button>
          <button className="btn" id="btn-glossary" type="button">
            Glossary
          </button>
          {onOpenProgress && (
            <button className="btn" type="button" onClick={onOpenProgress}>
              Progress &amp; saves
            </button>
          )}
        </div>
      </header>

      <main className="stage">
        <div className="board" id="boardwrap">
          <canvas id="board" aria-label="Network defense grid" />
          <div className="toast" id="toast" role="status" aria-live="polite" />
          <div className="wave-banner" id="wave-banner" role="status" aria-live="polite" />
          <div className="overlay" id="glossary-overlay" hidden>
            <div className="card glossary-card">
              <h1>Security glossary</h1>
              <div className="glossary-grid" id="glossary" />
              <button className="btn primary" id="btn-glossary-close" type="button">
                Close
              </button>
            </div>
          </div>

          <div className="overlay" id="patch-overlay" hidden>
            <section className="card patch-card" aria-labelledby="patch-title" aria-describedby="patch-prompt">
              <p className="eyebrow">Between-wave upgrade</p>
              <h1 id="patch-title">Choose one Patch</h1>
              <p className="lede" id="patch-prompt">Select one permanent effect for this run.</p>
              <div id="patch-choices" className="patch-choices" />
            </section>
          </div>

          <div className="overlay" id="intro">
            <div className="card intro-card">
              <section className="intro-copy">
                <img className="intro-logo" src={netwardLogo} alt="" />
                <h1>Coresbase</h1>
                <p className="lede">You are the on-call security analyst.</p>
                <p>
                  Threats come in from the Internet and follow the lane to the Core. Build defenses
                  on the grid beside it. If core integrity reaches zero, the shift is over. Choose a
                  campaign difficulty or see how long you can last in Endless mode.
                </p>
                <ul>
                  <li>An IDS reveals stealth threats; a Threat Hunter can hit them directly.</li>
                  <li>Malware is armored. Antivirus hits it twice as hard.</li>
                  <li>Sandboxes clear swarms. Rate Limiters buy time for everything else.</li>
                </ul>
              </section>
              <section className="intro-options" aria-label="New shift settings">
                <div className="run-settings">
                  <label htmlFor="map-select">
                    Map
                    <select id="map-select" defaultValue={PerimeterCore.DEFAULT_MAP_ID}>
                      {PerimeterCore.MAPS.map((map) => (
                        <option key={map.id} value={map.id}>{map.name}</option>
                      ))}
                    </select>
                  </label>
                  <p id="map-description" className="hint" />
                  <label htmlFor="difficulty-select">
                    Difficulty
                    <select id="difficulty-select" defaultValue="engineer">
                      {Object.entries(PerimeterCore.DIFFICULTIES).map(([id, difficulty]) => (
                        <option key={id} value={id}>{difficulty.name}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="mode-select">
                    Mode
                    <select id="mode-select" defaultValue="campaign">
                      {Object.entries(PerimeterCore.MODES).map(([id, name]) => (
                        <option key={id} value={id}>{name}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="loadout-select">
                    Loadout
                    <select id="loadout-select" defaultValue="blue-team-lead">
                      {LOADOUTS.filter((loadout) =>
                        !('unlockId' in loadout) || activeUnlocks.includes(loadout.unlockId),
                      ).map((loadout) => (
                        <option key={loadout.id} value={loadout.id}>{loadout.name}</option>
                      ))}
                    </select>
                  </label>
                  <p id="loadout-description" className="hint" aria-live="polite" />
                  <label htmlFor="incident-select">
                    Optional incident
                    <select id="incident-select" defaultValue="none">
                      {INCIDENTS.map((incident) => (
                        <option key={incident.id} value={incident.id}>{incident.name}</option>
                      ))}
                    </select>
                  </label>
                  <p id="incident-description" className="hint" aria-live="polite" />
                  <p id="run-settings-note" className="hint" aria-live="polite" />
                  <p id="endless-best" className="hint" aria-live="polite" />
                </div>
                <button className="btn primary" id="btn-begin" type="button">
                  Begin shift
                </button>
                <p className="keys">
                  Keys: 1–0 pick a defense · Space start wave · U upgrade · S sell · P pause · F speed
                  · Esc cancel
                </p>
              </section>
            </div>
          </div>

          <div className="overlay" id="outro" hidden>
            <div className="card">
              <h1 id="outro-title">Shift over</h1>
              <p className="lede" id="outro-lede" />
              <dl className="results" id="outro-stats" />
              <div className="leak-log" id="leak-log" hidden />
              <button className="btn primary" id="btn-again" type="button">
                Start a new shift
              </button>
            </div>
          </div>
        </div>

        <aside className={`game-drawer${drawerPinned ? ' pinned' : ''}`} id="game-drawer">
          <button
            className="drawer-handle"
            id="drawer-toggle"
            type="button"
            aria-label={drawerPinned ? 'Close game controls drawer' : 'Open game controls drawer'}
            aria-controls="drawer-content"
            aria-expanded={drawerPinned}
            onClick={() => setDrawerPinned((pinned) => !pinned)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M7.5 4.5 13 10l-5.5 5.5" />
            </svg>
            <span>Game controls</span>
          </button>
          <div className="drawer-content" id="drawer-content">
            <section className="box">
              <h2>Defenses</h2>
              <div className="shop" id="shop" />
            </section>
            <section className="box">
              <h2>Run Patches</h2>
              <div id="active-patches" className="active-patches" aria-live="polite" />
            </section>
            <section className="box" id="inspector" aria-live="polite" />
            <section className="box">
              <h2 id="foe-title">Next wave</h2>
              <div id="foes" />
            </section>
          </div>
        </aside>
      </main>
    </div>
  )
}

export default App
