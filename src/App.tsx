import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import coresbaseLogo from './assets/coresbase.png'
import coreSprite from './assets/core.png'
import { PerimeterCore } from './game/core'
import type { CompletedRun, CertificationUnlockId } from './game/certification'
import { INCIDENTS, LOADOUTS } from './game/runOptions'
import { mountGame } from './game/renderer'
import type { SaveData } from './game/save'
import { HUD_BUDGET_ICON_URL, HUD_WAVE_ICON_URL } from './game/uiAssets'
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

type PanelTab = 'defenses' | 'inspector' | 'waves' | 'patches'

function App({ initialSave = null, onSave, onResetSave }: AppProps) {
  const [drawerOpen, setDrawerOpen] = useState(true)
  const [activeTab, setActiveTab] = useState<PanelTab>('defenses')
  const [panelMeta, setPanelMeta] = useState({
    selectedTower: false,
    buildingDef: false,
    patchCount: 0,
    waveNum: 1,
  })

  useEffect(() => {
    const onPanelState = (ev: Event) => {
      const detail = (ev as CustomEvent<{
        tab?: PanelTab
        selectedTower?: boolean
        buildingDef?: boolean
        patchCount?: number
        waveNum?: number
      }>).detail
      if (!detail) return
      setPanelMeta((prev) => ({
        selectedTower: detail.selectedTower ?? prev.selectedTower,
        buildingDef: detail.buildingDef ?? prev.buildingDef,
        patchCount: detail.patchCount ?? prev.patchCount,
        waveNum: detail.waveNum ?? prev.waveNum,
      }))
      if (detail.tab) {
        setActiveTab(detail.tab)
        setDrawerOpen(true)
      }
    }
    window.addEventListener('coresbase:panel-state', onPanelState)
    return () => window.removeEventListener('coresbase:panel-state', onPanelState)
  }, [])

  useEffect(() => mountGame(initialSave, onSave, onResetSave), [initialSave, onSave, onResetSave])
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
          <Link to="/" className="brand-link" aria-label="Coresbase home">
            <img className="brand-logo" src={coresbaseLogo} alt="Coresbase logo" />
            <span className="brand-title">Coresbase</span>
          </Link>
          <small id="hud-run" className="hud-run">
            Security operations · Perimeter defense
          </small>
        </div>

        <div className="stats" aria-label="Shift telemetry">
          <div className="stat stat-integrity">
            <div className="stat-row">
              <span className="hud-stat-icon-wrap hud-icon-core" aria-hidden="true">
                <img className="hud-stat-icon" src={coreSprite} alt="" decoding="async" />
              </span>
              <div className="stat-meta">
                <label>Core integrity</label>
                <b id="hud-int">20/20</b>
              </div>
            </div>
            <div className="meter" id="hud-meter">
              <i id="hud-bar" />
            </div>
          </div>

          <div className="stat stat-budget money">
            <div className="stat-row">
              <span className="hud-stat-icon-wrap hud-icon-budget" aria-hidden="true">
                <img className="hud-stat-icon hud-stat-icon-zoom" src={HUD_BUDGET_ICON_URL} alt="" decoding="async" />
              </span>
              <div className="stat-meta">
                <label>Budget</label>
                <b id="hud-money">$200</b>
              </div>
            </div>
          </div>

          <div className="stat stat-wave">
            <div className="stat-row">
              <span className="hud-stat-icon-wrap hud-icon-wave" aria-hidden="true">
                <img className="hud-stat-icon hud-stat-icon-zoom" src={HUD_WAVE_ICON_URL} alt="" decoding="async" />
              </span>
              <div className="stat-meta">
                <label>Wave</label>
                <b id="hud-wave">0/12</b>
              </div>
            </div>
          </div>
        </div>

        <div className="controls">
          <div className="controls-wave">
            <button className="btn primary btn-with-icon" id="btn-wave" type="button">
              <svg className="btn-icon" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6.5 4.8v10.4L15 10 6.5 4.8z" fill="currentColor" stroke="none" />
              </svg>
              <span className="btn-label">Start wave 1</span>
            </button>
            <button className="btn call-early btn-with-icon" id="btn-call-early" type="button" hidden>
              <svg className="btn-icon" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4.5 5.5 9.5 10l-5 4.5M10.5 5.5l5 4.5-5 4.5" />
              </svg>
              <span className="btn-label">Call next wave early</span>
            </button>
          </div>
          <div className="controls-util" role="group" aria-label="Simulation controls">
            <button className="btn btn-with-icon" id="btn-speed" type="button" title="Game speed (F)">
              <svg className="btn-icon" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M11.5 3.5 5.5 11h4.5l-1.5 5.5L14.5 9H10l1.5-5.5z" />
              </svg>
              <span className="btn-label">1×</span>
            </button>
            <button className="btn btn-with-icon" id="btn-pause" type="button" title="Pause (P)" data-paused="false">
              <svg className="btn-icon btn-icon-pause" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6.5 5v10M13.5 5v10" />
              </svg>
              <svg className="btn-icon btn-icon-resume" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M6.5 4.8v10.4L15 10 6.5 4.8z" fill="currentColor" stroke="none" />
              </svg>
              <span className="btn-label">Pause</span>
            </button>
            <button className="btn btn-with-icon" id="btn-mute" type="button" title="Sound (M)" data-muted="false">
              <svg className="btn-icon btn-icon-sound-on" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4.5 8.2H7l4-3.2v10L7 11.8H4.5z" />
                <path d="M13.8 7.5a3.5 3.5 0 0 1 0 5M15.8 5.5a6.2 6.2 0 0 1 0 9" />
              </svg>
              <svg className="btn-icon btn-icon-sound-off" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4.5 8.2H7l4-3.2v10L7 11.8H4.5z" />
                <path d="M13.8 7.8l3.7 4.4M17.5 7.8l-3.7 4.4" />
              </svg>
              <span className="btn-label">Sound on</span>
            </button>
            <button className="btn btn-with-icon" id="btn-glossary" type="button">
              <svg className="btn-icon" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4.5 4.5h4.8a2.2 2.2 0 0 1 2.2 2.2v9a1.8 1.8 0 0 0-1.8-1.5H4.5zM15.5 4.5h-4.8a2.2 2.2 0 0 0-2.2 2.2v9a1.8 1.8 0 0 1 1.8-1.5h5.2z" />
              </svg>
              <span className="btn-label">Glossary</span>
            </button>
          </div>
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
        <div className="board-column">
          <div className="board" id="boardwrap">
            <canvas id="board" aria-label="Network defense grid" />
            <div className="toast" id="toast" data-level="info" role="status" aria-live="polite">
              <span className="toast-icon" aria-hidden="true">
                <svg className="toast-svg toast-svg-success" viewBox="0 0 20 20">
                  <circle cx="10" cy="10" r="7.5" />
                  <path d="M6.8 10.3l2.2 2.2 4.4-4.6" />
                </svg>
                <svg className="toast-svg toast-svg-warning" viewBox="0 0 20 20">
                  <path d="M10 3.2L17.2 16H2.8L10 3.2z" />
                  <path d="M10 8v3.6M10 13.7v.5" />
                </svg>
                <svg className="toast-svg toast-svg-error" viewBox="0 0 20 20">
                  <circle cx="10" cy="10" r="7.5" />
                  <path d="M7.3 7.3l5.4 5.4M12.7 7.3l-5.4 5.4" />
                </svg>
                <svg className="toast-svg toast-svg-info" viewBox="0 0 20 20">
                  <circle cx="10" cy="10" r="7.5" />
                  <path d="M10 6.5v.5M10 9.2v4.3" />
                </svg>
              </span>
              <div className="toast-body">
                <span className="toast-level" id="toast-level">Notice</span>
                <span className="toast-msg" id="toast-msg" />
              </div>
            </div>
            <div className="wave-banner" id="wave-banner" role="status" aria-live="polite" />
          </div>
        </div>

        <aside
          className={`game-drawer${drawerOpen ? ' open' : ' collapsed'}`}
          id="game-drawer"
          aria-label="Defense and wave controls"
        >
          <button
            className="drawer-handle"
            id="drawer-toggle"
            type="button"
            aria-label={drawerOpen ? 'Collapse tactical panel' : 'Expand tactical panel'}
            aria-controls="drawer-content"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen((open) => !open)}
          >
            <span>{drawerOpen ? 'Hide tactical panel' : 'Show tactical panel'}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5.5 7.5 10 12l4.5-4.5" />
            </svg>
          </button>

          <div className="drawer-content" id="drawer-content">
            <div className="tactical-panel">
              <div className="panel-tabs" role="tablist" aria-label="Tactical cards">
                <button
                  type="button"
                  role="tab"
                  id="tab-defenses"
                  aria-selected={activeTab === 'defenses'}
                  aria-controls="panel-defenses"
                  className={`panel-tab${activeTab === 'defenses' ? ' active' : ''}`}
                  onClick={() => setActiveTab('defenses')}
                >
                  Defenses
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-inspector"
                  aria-selected={activeTab === 'inspector'}
                  aria-controls="panel-inspector"
                  className={`panel-tab${activeTab === 'inspector' ? ' active' : ''}${panelMeta.selectedTower || panelMeta.buildingDef ? ' has-focus' : ''}`}
                  onClick={() => setActiveTab('inspector')}
                >
                  Selected
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-waves"
                  aria-selected={activeTab === 'waves'}
                  aria-controls="panel-waves"
                  className={`panel-tab${activeTab === 'waves' ? ' active' : ''}`}
                  onClick={() => setActiveTab('waves')}
                >
                  Wave {panelMeta.waveNum}
                </button>
                <button
                  type="button"
                  role="tab"
                  id="tab-patches"
                  aria-selected={activeTab === 'patches'}
                  aria-controls="panel-patches"
                  className={`panel-tab${activeTab === 'patches' ? ' active' : ''}`}
                  onClick={() => setActiveTab('patches')}
                >
                  {panelMeta.patchCount > 0 ? `Patches (${panelMeta.patchCount})` : 'Patches'}
                </button>
              </div>

              <div className="panel-body">
                <section
                  id="panel-defenses"
                  role="tabpanel"
                  aria-labelledby="tab-defenses"
                  className="panel-card"
                  hidden={activeTab !== 'defenses'}
                >
                  <div className="box-header">
                    <h2>Defenses</h2>
                    <span className="box-meta">Keys 1–9</span>
                  </div>
                  <div className="shop" id="shop" />
                </section>

                <section
                  id="panel-inspector"
                  role="tabpanel"
                  aria-labelledby="tab-inspector"
                  className="panel-card"
                  hidden={activeTab !== 'inspector'}
                >
                  <div id="inspector" aria-live="polite" />
                </section>

                <section
                  id="panel-waves"
                  role="tabpanel"
                  aria-labelledby="tab-waves"
                  className="panel-card"
                  hidden={activeTab !== 'waves'}
                >
                  <div className="box-header">
                    <h2 id="foe-title">Next wave</h2>
                  </div>
                  <div id="foes" />
                </section>

                <section
                  id="panel-patches"
                  role="tabpanel"
                  aria-labelledby="tab-patches"
                  className="panel-card"
                  hidden={activeTab !== 'patches'}
                >
                  <div className="box-header">
                    <h2>Run Patches</h2>
                  </div>
                  <div id="active-patches" className="active-patches" aria-live="polite" />
                </section>
              </div>
            </div>
          </div>
        </aside>
      </main>

      <div className="overlay" id="glossary-overlay" hidden>
        <div className="card glossary-card" role="dialog" aria-modal="true" aria-labelledby="glossary-title">
          <div className="modal-head">
            <h1 id="glossary-title">Security glossary</h1>
            <button className="btn" id="btn-glossary-close" type="button">
              Close
            </button>
          </div>
          <div className="glossary-grid" id="glossary" />
        </div>
      </div>

      <div className="overlay" id="patch-overlay" hidden>
        <section
          className="card patch-card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="patch-title"
          aria-describedby="patch-prompt"
        >
          <p className="eyebrow">Between-wave upgrade</p>
          <h1 id="patch-title">Choose one Patch</h1>
          <p className="lede" id="patch-prompt">Select one permanent effect for this run.</p>
          <div id="patch-choices" className="patch-choices" />
        </section>
      </div>

      <div className="overlay" id="intro">
        <div className="card intro-card" role="dialog" aria-modal="true" aria-labelledby="intro-title">
          <div className="intro-layout">
            <div className="intro-briefing">
              <div className="intro-brand">
                <img className="intro-logo" src={coresbaseLogo} alt="" />
                <div>
                  <p className="eyebrow">Shift briefing</p>
                  <h1 id="intro-title">Coresbase</h1>
                </div>
              </div>
              <p className="lede">You are the on-call security analyst.</p>
              <p>
                Threats come in from the Internet and follow the lane to the Core. Build defenses
                on the grid beside it. If core integrity reaches zero, the shift is over.
              </p>
              <ul>
                <li>An IDS reveals stealth threats; a Threat Hunter can hit them directly.</li>
                <li>Malware is armored. Antivirus hits it twice as hard.</li>
                <li>Sandboxes clear swarms. Rate Limiters buy time for everything else.</li>
              </ul>
              <div className="intro-cta">
                <button className="btn primary btn-begin" id="btn-begin" type="button">
                  Begin shift
                </button>
                <p className="keys">
                  Keys: 1–9 pick a defense · Space start wave · U upgrade · S sell · P pause · F speed
                  · Esc cancel
                </p>
              </div>
            </div>

            <div className="intro-config">
              <h2 className="config-heading">Shift configuration</h2>
              <div className="run-settings">
                <label className="span-2" htmlFor="map-select">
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
                <label className="span-2" htmlFor="loadout-select">
                  Loadout
                  <select id="loadout-select" defaultValue="blue-team-lead">
                    {LOADOUTS.map((loadout) => (
                      <option key={loadout.id} value={loadout.id}>{loadout.name}</option>
                    ))}
                  </select>
                </label>
                <p id="loadout-description" className="hint" aria-live="polite" />
                <label className="span-2" htmlFor="incident-select">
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
      </div>

      <div className="overlay" id="outro" hidden>
        <div className="card outro-card" role="dialog" aria-modal="true" aria-labelledby="outro-title">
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
  )
}

export default App
