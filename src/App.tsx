import { useEffect } from 'react'
import netwardLogo from './assets/netward.png'
import { mountGame } from './game/renderer'
import './App.css'

function App() {
  useEffect(() => mountGame(), [])

  return (
    <div className="app">
      <header className="hud">
        <div className="brand">
          <img className="brand-logo" src={netwardLogo} alt="NetWard logo" />
          <span>
            {/* NetWard */}
            <small>Security operations · 12-wave shift</small>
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
        </div>
      </header>

      <main className="stage">
        <div className="board" id="boardwrap">
          <canvas id="board" aria-label="Network defense grid" />
          <div className="toast" id="toast" role="status" aria-live="polite" />
          <div className="wave-banner" id="wave-banner" role="status" aria-live="polite" />

          <div className="overlay" id="intro">
            <div className="card">
              <img className="intro-logo" src={netwardLogo} alt="" />
              <h1>NetWard</h1>
              <p className="lede">You are the on-call security analyst.</p>
              <p>
                Threats come in from the Internet and follow the lane to the Core. Build defenses
                on the grid beside it. If core integrity reaches zero, the shift is over. Hold for
                12 waves.
              </p>
              <ul>
                <li>Zero-day threats are invisible until an IDS Sensor covers them.</li>
                <li>Malware is armored. Antivirus hits it twice as hard.</li>
                <li>Sandboxes clear swarms. Rate Limiters buy time for everything else.</li>
              </ul>
              <button className="btn primary" id="btn-begin" type="button">
                Begin shift
              </button>
              <p className="keys">
                Keys: 1–5 pick a defense · Space start wave · U upgrade · S sell · P pause · F speed
                · Esc cancel
              </p>
              <p>Save The Core At All Cost - Happy Hunting</p>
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

        <aside className="panel">
          <section className="box">
            <h2>Defenses</h2>
            <div className="shop" id="shop" />
          </section>
          <section className="box" id="inspector" aria-live="polite" />
          <section className="box">
            <h2 id="foe-title">Next wave</h2>
            <div id="foes" />
          </section>
        </aside>
      </main>
    </div>
  )
}

export default App
