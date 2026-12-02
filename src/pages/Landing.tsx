import { useState } from 'react'
import { Link } from 'react-router-dom'
import coresbaseLogo from '../assets/coresbase.png'
import battlefieldShowcase from '../assets/images/battlefield_showcase_1796205447120.jpg'
import MatrixBackground from '../components/MatrixBackground'
import './Landing.css'

const STATS = [
  { value: '10–15', label: 'Campaign waves by difficulty' },
  { value: '9', label: 'Specialized defense tools' },
  { value: '13', label: 'Distinct threat behaviors' },
  { value: '4', label: 'Tactical maps + Endless mode' },
]

const STEPS = [
  {
    n: '01.',
    title: 'Position defenses beside the lane',
    text: 'Place packet filters, sensors, and containment units along the grid before threats enter from the perimeter.',
  },
  {
    n: '02.',
    title: 'Start the wave and adapt',
    text: 'Incoming traffic tests your coverage in real time. Call waves early for bonus budget or adjust targeting priority.',
  },
  {
    n: '03.',
    title: 'Specialize and apply Patches',
    text: 'Upgrade defenses to Level 3 alpha/beta branches and pick permanent between-wave Patches to hold deeper shifts.',
  },
]

type DefenseIconKind = 'firewall' | 'antivirus' | 'sandbox' | 'limiter' | 'ids' | 'hunter' | 'support'

type DefenseShowcase = {
  icon: DefenseIconKind
  name: string
  cost: string
  span?: 'wide'
  text: string
  real: string
}

const DEFENSES: DefenseShowcase[] = [
  {
    icon: 'firewall',
    name: 'Firewall',
    cost: '$50',
    span: 'wide',
    text: 'Fast, low-cost packet filter that anchors early-wave coverage and clears fragile threats before they overwhelm the perimeter.',
    real: 'Blocks unauthorized network traffic using address, port, and protocol rules.',
  },
  {
    icon: 'antivirus',
    name: 'Antivirus',
    cost: '$90',
    text: 'Heavy signature-based strikes that deal double damage to armored Malware.',
    real: 'Inspects files and processes against known malicious signatures.',
  },
  {
    icon: 'sandbox',
    name: 'Sandbox',
    cost: '$110',
    text: 'Detonates threats in an area blast—built to break dense botnet and DDoS swarms.',
    real: 'Executes suspicious payloads inside an isolated containment box.',
  },
  {
    icon: 'limiter',
    name: 'Rate Limiter',
    cost: '$60',
    text: 'Throttles every threat inside its radius so high-damage defenses have time to work.',
    real: 'Caps request throughput to prevent service saturation.',
  },
  {
    icon: 'ids',
    name: 'IDS Sensor',
    cost: '$70',
    text: 'Exposes stealth Zero-days and marks nearby targets to take extra damage.',
    real: 'Monitors traffic patterns and alerts defenders to hidden intrusions.',
  },
  {
    icon: 'hunter',
    name: 'Threat Hunter',
    cost: '$130',
    text: 'Long-range analyst who detects and strikes stealth threats directly without an IDS.',
    real: 'Proactively hunts hidden adversaries across the network.',
  },
  {
    icon: 'support',
    name: 'Honeypot · Patch Server · Encryption Vault',
    cost: '$95–$125',
    span: 'wide',
    text: 'Tactical utility suite: pull threats onto decoy detours, repair Core integrity after each wave, and shield nearby towers from disable effects.',
    real: 'Deception traps, automated patch management, and cryptographic hardening.',
  },
]

const THREATS = [
  { name: 'Phishing', trait: 'Fast', text: 'Fragile but rapid—slips past slow defenses if lanes go unguarded.' },
  { name: 'Botnet node', trait: 'Swarm', text: 'Arrives in coordinated waves designed to exhaust single-target towers.' },
  { name: 'Malware', trait: 'Armored', text: 'Heavy plating shrugs off light packet fire. Counter with Antivirus.' },
  { name: 'Zero-day', trait: 'Stealth', text: 'Invisible to standard towers until revealed by an IDS or Threat Hunter.' },
  { name: 'Ransomware', trait: 'Boss', text: 'Slow, armored powerhouse that inflicts severe Core damage on breach.' },
]

const CONTINUITY_NOTES = [
  { title: 'Instant browser play', text: 'Launch straight into a shift with zero sign-up wall.' },
  { title: 'Auto-saved guest runs', text: 'Wave progress, budget, and placed towers persist locally.' },
  { title: 'Multiple difficulty tiers', text: 'Analyst (10 waves), Engineer (12 waves), and Architect (15 waves).' },
  { title: 'Endless score tracking', text: 'Local bests tracked by map and difficulty after campaign waves.' },
]

function DefenseIcon({ kind }: { kind: DefenseIconKind }) {
  const stroke = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true" focusable="false">
      {kind === 'firewall' && (
        <g {...stroke}>
          <rect x="6" y="9" width="36" height="30" rx="3" />
          <path d="M6 19h36M6 29h36M18 9v10M30 19v10M18 29v10" />
        </g>
      )}
      {kind === 'antivirus' && (
        <g {...stroke}>
          <path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z" />
          <path d="M17 24l5 5 9-10" />
        </g>
      )}
      {kind === 'sandbox' && (
        <g {...stroke}>
          <path d="M24 6l16 9v18l-16 9-16-9V15z" />
          <path d="M8 15l16 9 16-9M24 24v18" />
        </g>
      )}
      {kind === 'limiter' && (
        <g {...stroke}>
          <path d="M8 33a16 16 0 1132 0" />
          <path d="M24 33l8-11" />
          <circle cx="24" cy="33" r="2.5" />
          <path d="M12 41h24" />
        </g>
      )}
      {kind === 'ids' && (
        <g {...stroke}>
          <path d="M3 24s7-13 21-13 21 13 21 13-7 13-21 13S3 24 3 24z" />
          <circle cx="24" cy="24" r="6" />
        </g>
      )}
      {kind === 'hunter' && (
        <g {...stroke}>
          <circle cx="24" cy="24" r="15" />
          <path d="M24 5v8M24 35v8M5 24h8M35 24h8" />
          <circle cx="24" cy="24" r="3" />
        </g>
      )}
      {kind === 'support' && (
        <g {...stroke}>
          <rect x="9" y="9" width="30" height="30" rx="6" />
          <path d="M24 16v16M16 24h16" />
        </g>
      )}
    </svg>
  )
}

function ThreatGlyph({ name }: { name: string }) {
  const stroke = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  return (
    <svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true" focusable="false">
      {name === 'Phishing' && (
        <g {...stroke}>
          <path d="M20 4v18M20 22a5 5 0 11-5 5" />
          <path d="M10 14c0-6 20-6 20 0" />
          <circle cx="20" cy="33" r="1.5" />
        </g>
      )}
      {name === 'Botnet node' && (
        <g {...stroke}>
          <circle cx="20" cy="20" r="4" />
          <circle cx="7" cy="9" r="3" />
          <circle cx="33" cy="9" r="3" />
          <circle cx="7" cy="31" r="3" />
          <circle cx="33" cy="31" r="3" />
          <path d="M16.5 17.5L9.5 11M23.5 17.5l7-6.5M16.5 22.5l-7 6.5M23.5 22.5l7 6.5" />
        </g>
      )}
      {name === 'Malware' && (
        <g {...stroke}>
          <ellipse cx="20" cy="22" rx="8" ry="10" />
          <path d="M20 12V6M12 17l-6-4M28 17l6-4M12 27l-6 4M28 27l6 4M12 22H4M28 22h8" />
        </g>
      )}
      {name === 'Zero-day' && (
        <g {...stroke} strokeDasharray="3 3">
          <path d="M20 5l13 7v16l-13 7-13-7V12z" />
          <path d="M20 5v30M7 12l26 16M33 12L7 28" strokeDasharray="0" opacity=".5" />
        </g>
      )}
      {name === 'Ransomware' && (
        <g {...stroke}>
          <rect x="8" y="18" width="24" height="16" rx="3" />
          <path d="M13 18v-5a7 7 0 0114 0v5" />
          <circle cx="20" cy="26" r="2" />
        </g>
      )}
    </svg>
  )
}

function HeroDiagram() {
  const lane = 'M24 72 H152 V154 H292 V72 H420 V132 H516'
  return (
    <svg
      className="lp-diagram"
      viewBox="0 0 560 236"
      role="img"
      aria-label="Schematic of network traffic moving from Internet entry along a defended lane toward the Core"
    >
      <defs>
        <radialGradient id="lp-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--lp-accent)" stopOpacity=".48" />
          <stop offset="1" stopColor="var(--lp-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lp-lane" x1="0" x2="1">
          <stop offset="0" stopColor="var(--lp-danger)" stopOpacity=".9" />
          <stop offset="1" stopColor="var(--lp-accent)" stopOpacity=".9" />
        </linearGradient>
      </defs>

      <path d={lane} className="lp-lane-bg" />
      <path d={lane} className="lp-lane-flow" stroke="url(#lp-lane)" />

      {[
        [88, 120],
        [222, 102],
        [356, 110],
        [224, 196],
      ].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <circle r="34" className="lp-range" style={{ animationDelay: `${i * 0.6}s` }} />
          <rect x="-11" y="-11" width="22" height="22" rx="5" className="lp-tower" />
          <circle r="3" className="lp-tower-dot" />
        </g>
      ))}

      {[0, 1.5, 3.0, 4.5].map((d) => (
        <circle key={d} r="5.5" className="lp-threat">
          <animateMotion dur="9s" begin={`${d}s`} repeatCount="indefinite" path={lane} />
        </circle>
      ))}
      <rect x="-7" y="-7" width="14" height="14" rx="3" className="lp-boss">
        <animateMotion dur="14s" begin="1s" repeatCount="indefinite" path={lane} />
      </rect>

      <g transform="translate(516 132)">
        <circle r="46" fill="url(#lp-core-glow)" className="lp-core-pulse" />
        <circle r="22" className="lp-core-ring" />
        <circle r="13" className="lp-core" />
        <text y="3.5" textAnchor="middle" className="lp-core-label">CORE</text>
      </g>
      <text x="18" y="52" className="lp-diagram-label">INTERNET ENTRY</text>
    </svg>
  )
}

export default function Landing() {
  const [showcaseFailed, setShowcaseFailed] = useState(false)

  return (
    <div className="lp-root">
      <MatrixBackground />

      <header className="lp-header">
        <div className="lp-header-inner">
          <Link className="lp-brand" to="/" aria-label="Coresbase home">
            <img src={coresbaseLogo} alt="" referrerPolicy="no-referrer" />
            <span>Coresbase</span>
          </Link>

          <nav className="lp-nav" aria-label="Primary navigation">
            <a className="lp-nav-link" href="#how-it-works">How it works</a>
            <a className="lp-nav-link" href="#defenses">Defenses</a>
            <a className="lp-nav-link" href="#threats">Threats</a>
            <Link className="lp-nav-link" to="/login">Log in</Link>
          </nav>

          <div className="lp-header-actions">
            <Link className="lp-btn lp-btn-primary" to="/play">
              Play now
            </Link>
          </div>
        </div>
      </header>

      <main className="lp-main">
        <section className="lp-hero-band" aria-labelledby="lp-hero-title">
          <div className="lp-container lp-hero-split">
            <div className="lp-hero-copy">
              <p className="lp-kicker">Network defense · Strategy game</p>
              <h1 id="lp-hero-title">Hold the line. Protect the core.</h1>
              <p className="lp-lede">
                Deploy real security tools beside the traffic lane, counter stealth and armored
                intrusions, and survive 10 to 15 escalating waves.
              </p>
              <div className="lp-hero-cta-row">
                <Link className="lp-btn lp-btn-primary lp-btn-lg" to="/play">
                  <span>Play now</span>
                  <span className="lp-arrow" aria-hidden="true">→</span>
                </Link>
                <a className="lp-text-cta" href="#how-it-works">See how a shift works</a>
              </div>
              <p className="lp-hero-note">
                Runs directly in your browser · Guest progress saves locally without an account
              </p>
            </div>

            <div className="lp-stage" aria-label="Perimeter lane diagram">
              <HeroDiagram />
              <div className="lp-stage-caption">
                <span>16×10 Tactical Grid</span>
                <span aria-hidden="true">·</span>
                <span>Campaign &amp; Endless modes</span>
              </div>
            </div>
          </div>

          <div className="lp-container lp-stats-wrap">
            <section className="lp-stats" aria-label="Game overview">
              {STATS.map((stat) => (
                <div className="lp-stat" key={stat.label}>
                  <strong>{stat.value}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </section>
          </div>
        </section>

        <section className="lp-section" id="how-it-works" aria-labelledby="lp-how-title">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-kicker">How a shift works</p>
              <h2 id="lp-how-title">Every wave tests your layout and budget.</h2>
            </div>

            <div className="lp-mechanism-split">
              <ol className="lp-steps-list">
                {STEPS.map((step) => (
                  <li className="lp-step-row" key={step.n}>
                    <span className="lp-step-num">{step.n}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <figure className="lp-showcase-frame">
                {!showcaseFailed ? (
                  <img
                    src={battlefieldShowcase}
                    alt="Isometric tactical view of defense nodes guarding a winding network lane around the Core"
                    className="lp-showcase-img"
                    referrerPolicy="no-referrer"
                    onError={() => setShowcaseFailed(true)}
                  />
                ) : (
                  <div className="lp-showcase-fallback" role="img" aria-label="Coresbase tactical battlefield preview">
                    <span>16×10 Perimeter Grid · 4 Maps</span>
                  </div>
                )}
                <figcaption className="lp-showcase-caption">
                  <span>Analyst, Engineer &amp; Architect difficulties</span>
                  <span aria-hidden="true">·</span>
                  <span>4 unique maps &amp; between-wave Patches</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section className="lp-section" id="defenses" aria-labelledby="lp-def-title">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-kicker">Defense arsenal</p>
              <h2 id="lp-def-title">Real security tools, built for tactical play.</h2>
              <p className="lp-sub">
                Each tower mirrors how real systems filter traffic, isolate malware, and uncover
                hidden threats—no prior technical background needed.
              </p>
            </div>

            <div className="lp-bento">
              {DEFENSES.map((defense) => (
                <article
                  className={`lp-def-card${defense.span === 'wide' ? ' is-wide' : ''}`}
                  key={defense.name}
                >
                  <div className="lp-def-top">
                    <div className="lp-def-icon">
                      <DefenseIcon kind={defense.icon} />
                    </div>
                    <span className="lp-price">{defense.cost}</span>
                  </div>
                  <h3>{defense.name}</h3>
                  <p className="lp-def-desc">{defense.text}</p>
                  <p className="lp-real">
                    <span className="lp-real-label">Real-world role</span>
                    <span>{defense.real}</span>
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-section" id="threats" aria-labelledby="lp-threat-title">
          <div className="lp-container">
            <div className="lp-section-head">
              <p className="lp-kicker">Threat intel</p>
              <h2 id="lp-threat-title">Know what is coming down the lane.</h2>
            </div>

            <div className="lp-threats">
              {THREATS.map((threat) => (
                <article className="lp-threat-card" key={threat.name}>
                  <div className="lp-threat-glyph">
                    <ThreatGlyph name={threat.name} />
                  </div>
                  <h3>
                    <span>{threat.name}</span>
                    <span className="lp-trait">· {threat.trait}</span>
                  </h3>
                  <p>{threat.text}</p>
                </article>
              ))}
            </div>
            <p className="lp-threats-footnote">
              Deeper shifts also introduce splitting Worms, healing Rootkits, mid-lane Insiders,
              Botnet Herders, and adaptive APT bosses.
            </p>
          </div>
        </section>

        <section className="lp-section lp-launch-band" aria-labelledby="lp-launch-title">
          <div className="lp-container">
            <div className="lp-launch-card">
              <div className="lp-launch-copy">
                <p className="lp-kicker">Ready for the shift</p>
                <h2 id="lp-launch-title">Play immediately. Save your progress locally.</h2>
                <p className="lp-sub">
                  Pick a map, loadout, and difficulty in seconds. Your guest runs save automatically
                  in this browser—create an account only when you want to sync later.
                </p>
                <div className="lp-launch-actions">
                  <Link className="lp-btn lp-btn-primary lp-btn-lg" to="/play">
                    <span>Play now</span>
                    <span className="lp-arrow" aria-hidden="true">→</span>
                  </Link>
                  <Link className="lp-nav-link" to="/signup">Create an account</Link>
                  <Link className="lp-nav-link" to="/login">Log in</Link>
                </div>
              </div>

              <ul className="lp-reasons">
                {CONTINUITY_NOTES.map((item) => (
                  <li key={item.title}>
                    <span className="lp-check" aria-hidden="true">
                      <svg viewBox="0 0 20 20" width="15" height="15">
                        <path
                          d="M4 10.5l4 4 8-9"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.text}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <span className="lp-footer-note">Coresbase · Every wave. One core. Your call.</span>
          <div className="lp-footer-links">
            <Link className="lp-nav-link" to="/play">Play</Link>
            <Link className="lp-nav-link" to="/login">Log in</Link>
            <Link className="lp-nav-link" to="/signup">Sign up</Link>
            <a
              className="lp-nav-link"
              href="https://x.com/Coresbase"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Coresbase on X"
            >
              @Coresbase
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}