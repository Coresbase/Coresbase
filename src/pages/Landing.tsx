import { Link } from 'react-router-dom'
import netwardLogo from '../assets/coresbase.png'
import CoresbaseBackground from '../assets/Coresbasebg.png'
import './Landing.css'
/* ---------- small data blocks (edit these freely) ---------- */

const STATS = [
  { value: '10–15', label: 'Campaign waves by difficulty' },
  { value: '9', label: 'Security tools' },
  { value: '13', label: 'Threat types' },
  { value: '$160–$260', label: 'Starting budget by difficulty' },
]

const STEPS = [
  {
    n: '01',
    title: 'Build your defenses',
    text: 'Place security tools beside the lane. Every one has a job, and a price.',
  },
  {
    n: '02',
    title: 'Start the wave',
    text: 'Threats from the internet walk the lane toward your core. Watch, adapt, upgrade.',
  },
  {
    n: '03',
    title: 'Protect the core',
    text: 'Every threat that gets through damages the system. Survive the campaign at your chosen difficulty.',
  },
]

type Icon = 'firewall' | 'antivirus' | 'sandbox' | 'limiter' | 'ids'

const DEFENSES: { icon: Icon; name: string; cost: number; text: string; real: string }[] = [
  { icon: 'firewall', name: 'Firewall', cost: 50, text: 'Fast, cheap packet filter. Struggles against armored malware.', real: 'Blocks unwanted traffic at the door' },
  { icon: 'antivirus', name: 'Antivirus', cost: 90, text: 'Slow, heavy signature hits. Double damage to malware.', real: 'Scans files for known bad code' },
  { icon: 'sandbox', name: 'Sandbox', cost: 110, text: 'Detonates code in an area. Best against swarms.', real: 'Runs suspicious code in a safe box' },
  { icon: 'limiter', name: 'Rate Limiter', cost: 60, text: 'Throttles all traffic in range. Deals no damage.', real: 'Slows floods of requests' },
  { icon: 'ids', name: 'IDS Sensor', cost: 70, text: 'Exposes stealth threats and marks targets for extra damage.', real: 'Spots what hides from everything else' },
]

const THREATS = [
  { name: 'Phishing', tag: 'Fast', text: 'Fast and fragile. Fakes that trick people into handing over access.' },
  { name: 'Botnet node', tag: 'Swarm', text: 'Arrives in large swarms. Weak alone, a problem in numbers.' },
  { name: 'Malware', tag: 'Armored', text: 'Armored. Shrugs off weak shots.' },
  { name: 'Zero-day', tag: 'Stealth', text: 'An IDS Sensor reveals it; a Threat Hunter can strike it directly.' },
  { name: 'Ransomware', tag: 'Boss', text: 'Slow, huge, devastating if it lands.' },
]

const REASONS = [
  { title: 'Keep your preferences', text: 'Settings stay the way you like them.' },
  { title: 'Never restart a level', text: 'Pick up the shift exactly where you left it.' },
  { title: 'Keep your tools', text: 'Defenses you bought stay yours.' },
  { title: 'And more to come', text: 'Scores, badges and new levels will live here too.' },
]

/* ---------- inline SVG icons ---------- */

function DefenseIcon({ kind }: { kind: Icon }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false">
      {kind === 'firewall' && (
        <g {...p}>
          <rect x="6" y="9" width="36" height="30" rx="3" />
          <path d="M6 19h36M6 29h36M18 9v10M30 19v10M18 29v10" />
        </g>
      )}
      {kind === 'antivirus' && (
        <g {...p}>
          <path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z" />
          <path d="M17 24l5 5 9-10" />
        </g>
      )}
      {kind === 'sandbox' && (
        <g {...p}>
          <path d="M24 6l16 9v18l-16 9-16-9V15z" />
          <path d="M8 15l16 9 16-9M24 24v18" />
        </g>
      )}
      {kind === 'limiter' && (
        <g {...p}>
          <path d="M8 33a16 16 0 1132 0" />
          <path d="M24 33l8-11" />
          <circle cx="24" cy="33" r="2.5" />
          <path d="M12 41h24" />
        </g>
      )}
      {kind === 'ids' && (
        <g {...p}>
          <path d="M3 24s7-13 21-13 21 13 21 13-7 13-21 13S3 24 3 24z" />
          <circle cx="24" cy="24" r="6" />
        </g>
      )}
    </svg>
  )
}

function ThreatGlyph({ name }: { name: string }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false">
      {name === 'Phishing' && (
        <g {...p}>
          <path d="M20 4v18M20 22a5 5 0 11-5 5" />
          <path d="M10 14c0-6 20-6 20 0" />
          <circle cx="20" cy="33" r="1.5" />
        </g>
      )}
      {name === 'Botnet node' && (
        <g {...p}>
          <circle cx="20" cy="20" r="4" />
          <circle cx="7" cy="9" r="3" />
          <circle cx="33" cy="9" r="3" />
          <circle cx="7" cy="31" r="3" />
          <circle cx="33" cy="31" r="3" />
          <path d="M16.5 17.5L9.5 11M23.5 17.5l7-6.5M16.5 22.5l-7 6.5M23.5 22.5l7 6.5" />
        </g>
      )}
      {name === 'Malware' && (
        <g {...p}>
          <ellipse cx="20" cy="22" rx="8" ry="10" />
          <path d="M20 12V6M12 17l-6-4M28 17l6-4M12 27l-6 4M28 27l6 4M12 22H4M28 22h8" />
        </g>
      )}
      {name === 'Zero-day' && (
        <g {...p} strokeDasharray="3 3">
          <path d="M20 5l13 7v16l-13 7-13-7V12z" />
          <path d="M20 5v30M7 12l26 16M33 12L7 28" strokeDasharray="0" opacity=".5" />
        </g>
      )}
      {name === 'Ransomware' && (
        <g {...p}>
          <rect x="8" y="18" width="24" height="16" rx="3" />
          <path d="M13 18v-5a7 7 0 0114 0v5" />
          <circle cx="20" cy="26" r="2" />
        </g>
      )}
    </svg>
  )
}

/* Animated hero diagram: threats travel the lane into the core while towers fire. */
function HeroDiagram() {
  const lane = 'M20 70 H150 V150 H290 V70 H420 V130 H520'
  return (
    <svg
      className="lp-diagram"
      viewBox="0 0 560 240"
      role="img"
      aria-label="Threats travelling along a lane toward the core while defenses guard it"
    >
      <defs>
        <radialGradient id="lp-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--lp-accent)" stopOpacity=".55" />
          <stop offset="1" stopColor="var(--lp-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lp-lane" x1="0" x2="1">
          <stop offset="0" stopColor="var(--lp-danger)" stopOpacity=".9" />
          <stop offset="1" stopColor="var(--lp-accent)" stopOpacity=".9" />
        </linearGradient>
      </defs>

      <path d={lane} className="lp-lane-bg" />
      <path d={lane} className="lp-lane-flow" stroke="url(#lp-lane)" />

      {/* defenses */}
      {[
        [85, 118],
        [220, 100],
        [355, 110],
        [225, 195],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="34" className="lp-range" style={{ animationDelay: `${i * 0.6}s` }} />
          <rect x="-11" y="-11" width="22" height="22" rx="5" className="lp-tower" />
          <circle r="3" className="lp-tower-dot" />
        </g>
      ))}

      {/* threats */}
      {[0, 1.4, 2.8, 4.2].map((d) => (
        <circle key={d} r="6" className="lp-threat">
          <animateMotion dur="9s" begin={`${d}s`} repeatCount="indefinite" path={lane} />
        </circle>
      ))}
      <rect x="-7" y="-7" width="14" height="14" rx="3" className="lp-boss">
        <animateMotion dur="14s" begin="1s" repeatCount="indefinite" path={lane} />
      </rect>

      {/* core */}
      <g transform="translate(520 130)">
        <circle r="48" fill="url(#lp-core-glow)" className="lp-core-pulse" />
        <circle r="22" className="lp-core-ring" />
        <circle r="13" className="lp-core" />
        <text y="4" textAnchor="middle" className="lp-core-label">CORE</text>
      </g>
      <text x="14" y="52" className="lp-diagram-label">INTERNET</text>
    </svg>
  )
}

/* ---------- page ---------- */

export default function Landing() {
  return (
    <main className="landing-page lp">
      {/* Full-page backdrop using the Coresbase background image */}
      <div
        className="lp-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url(${CoresbaseBackground})` }}
      />
      <div className="lp-veil" aria-hidden="true" />
      <div className="lp-grid" aria-hidden="true" />

      <header className="landing-nav">
        <Link className="landing-brand" to="/" aria-label="Coresbase home">
          <img src={netwardLogo} alt="" />
          <span>Coresbase</span>
        </Link>
        <nav aria-label="Account navigation">
          <Link className="text-link" to="/login">
            Log in
          </Link>
          <Link className="btn" to="/signup">
            Sign up
          </Link>
        </nav>
      </header>

      <div className="lp-top">
        <section className="landing-hero">
          <p className="eyebrow">Network defense · Strategy game</p>
          <h1>Hold the line.<br />Protect the core.</h1>
          <p className="landing-lede">
            Build a defense strategy, adapt to evolving threats, and see how long your network
            can hold. Jump straight in as a guest—no account required.
          </p>
          <Link className="btn primary landing-cta" to="/play">
            Play now
            <span aria-hidden="true">→</span>
          </Link>
          <p className="landing-note">Your guest progress is saved in this browser.</p>
        </section>

        <div className="lp-stage">
          <HeroDiagram />
          <div className="lp-stage-caption">
            <span className="lp-live" aria-hidden="true" /> Live view · Shift in progress
          </div>
        </div>
      </div>

      <section className="lp-stats" aria-label="Game at a glance">
        {STATS.map((s) => (
          <div className="lp-stat" key={s.label}>
            <strong>{s.value}</strong>
            <span>{s.label}</span>
          </div>
        ))}
      </section>

      <section className="lp-section" aria-labelledby="lp-how">
        <p className="lp-kicker">How a shift works</p>
        <h2 id="lp-how">Three moves. Ten to fifteen waves.</h2>
        <div className="lp-steps">
          {STEPS.map((s) => (
            <article className="lp-card lp-step" key={s.n}>
              <span className="lp-step-n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-def">
        <p className="lp-kicker">Your toolkit</p>
        <h2 id="lp-def">Real security tools, as towers.</h2>
        <p className="lp-sub">
          No tech background needed. Each tool is something that protects accounts, systems and
          servers in real life.
        </p>
        <div className="lp-defs">
          {DEFENSES.map((d) => (
            <article className="lp-card lp-def" key={d.name}>
              <div className="lp-def-icon"><DefenseIcon kind={d.icon} /></div>
              <div className="lp-def-head">
                <h3>{d.name}</h3>
                <span className="lp-price">${d.cost}</span>
              </div>
              <p>{d.text}</p>
              <p className="lp-real"><span>In real life</span> {d.real}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section" aria-labelledby="lp-threat">
        <p className="lp-kicker">Know your enemy</p>
        <h2 id="lp-threat">What is coming down the lane.</h2>
        <div className="lp-threats">
          {THREATS.map((t) => (
            <article className="lp-threat-card" key={t.name}>
              <div className="lp-threat-glyph"><ThreatGlyph name={t.name} /></div>
              <div>
                <h3>{t.name} <span className="lp-tag">{t.tag}</span></h3>
                <p>{t.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="lp-section lp-account" aria-labelledby="lp-acc">
        <div className="lp-account-copy">
          <p className="lp-kicker">Optional, never required</p>
          <h2 id="lp-acc">Play first. Sign up when you want to keep it.</h2>
          <p className="lp-sub">
            Start with $160–$260 depending on your difficulty. Guest progress is saved in this
            browser.
          </p>
          <div className="lp-actions">
            <Link className="btn primary" to="/signup">Create an account</Link>
            <Link className="text-link" to="/login">I already have one</Link>
          </div>
        </div>
        <ul className="lp-reasons">
          {REASONS.map((r) => (
            <li key={r.title}>
              <span className="lp-check" aria-hidden="true">
                <svg viewBox="0 0 20 20" width="16" height="16"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <div>
                <strong>{r.title}</strong>
                <span>{r.text}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-final" aria-label="Start playing">
        <h2>Your network is waiting.</h2>
        <p>The first wave is only a few seconds away.</p>
        <Link className="btn primary landing-cta" to="/play">
          Play now
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      <footer className="landing-footer">
        <span>Every wave. One core. Your call.</span>
        <Link className="text-link" to="/play">Continue to the game</Link>
        <span>@
          <a className="text-link" href="https://x.com/Coresbase" target="_blank" rel="noopener noreferrer">
            <span aria-label="X profile">𝕏</span>
          </a>
        </span>
      </footer>
    </main>
  )
}