import { useState } from 'react'
import { Link } from 'react-router-dom'
import coresbaseLogo from '../assets/coresbase.png'
import coreSprite from '../assets/core.png'
import battlefieldShowcase from '../assets/images/battlefield_showcase_1796205447120.jpg'
import firewallSprite from '../assets/towers/firewall_level_1.png'
import antivirusSprite from '../assets/towers/antivirus_level_1.png'
import sandboxSprite from '../assets/towers/sandbox_level_1.png'
import rateLimiterSprite from '../assets/towers/rate_limiter_level_1.png'
import idsSensorSprite from '../assets/towers/ids_sensor_level_1.png'
import threatHunterSprite from '../assets/towers/threat_hunter_level_1.png'
import honeypotSprite from '../assets/towers/honeypot_level_1.png'
import patchServerSprite from '../assets/towers/patch_server_level_1.png'
import encryptionVaultSprite from '../assets/towers/encryption_vault_level_1.png'
import phishNormalSprite from '../assets/enemies/phish_normal.png'
import phishDashSprite from '../assets/enemies/phish_dash.png'
import botnetNodeSprite from '../assets/enemies/botnet_node.png'
import botnetOverdriveSprite from '../assets/enemies/botnet_overdrive.png'
import malwareArmoredSprite from '../assets/enemies/malware_armored.png'
import malwareBreachedSprite from '../assets/enemies/malware_breached.png'
import zerodayStealthSprite from '../assets/enemies/zeroday_stealth.png'
import zerodayRevealedSprite from '../assets/enemies/zeroday_revealed.png'
import ransomwareBossSprite from '../assets/enemies/ransomware_boss.png'
import ransomwareEnragedSprite from '../assets/enemies/ransomware_enraged.png'
import MatrixBackground from '../components/MatrixBackground'
import './Landing.css'

const STATS = [
  { value: '10–15', label: 'Campaign waves by difficulty' },
  { value: '9+', label: 'Specialized defense tools' },
  { value: '13', label: 'Distinct threat behaviors' },
  { value: '4', label: 'Tactical maps + Endless mode' },
]

type ScenarioId = 'perimeter' | 'stealth' | 'armored'

const SCENARIOS: Record<
  ScenarioId,
  {
    label: string
    summary: string
    highlightedNode: number
    threatLabel: string
  }
> = {
  perimeter: {
    label: 'Perimeter Flow',
    summary: 'Firewalls anchor entry corners while Sandboxes clear clustered swarms mid-lane.',
    highlightedNode: 0,
    threatLabel: 'Mixed wave traffic',
  },
  stealth: {
    label: 'Stealth Counter',
    summary: 'IDS Sensors strip cloaking from Zero-days and amplify follow-up damage by 20%.',
    highlightedNode: 1,
    threatLabel: 'Zero-day intrusion',
  },
  armored: {
    label: 'Armored Counter',
    summary: 'Antivirus deals 2× signature damage to crack Malware plating before it nears the Core.',
    highlightedNode: 2,
    threatLabel: 'Armored Malware push',
  },
}

const STAGE_NODES = [
  { id: 'firewall', name: 'Firewall', role: 'Fast filter · $50', x: 90, y: 122, sprite: firewallSprite },
  { id: 'ids', name: 'IDS Sensor', role: 'Reveals stealth · $70', x: 222, y: 102, sprite: idsSensorSprite },
  { id: 'antivirus', name: 'Antivirus', role: '2× vs Malware · $90', x: 356, y: 112, sprite: antivirusSprite },
  { id: 'sandbox', name: 'Sandbox', role: 'Area blast · $110', x: 224, y: 196, sprite: sandboxSprite },
]

const STEPS = [
  {
    n: '01.',
    title: 'Position defenses beside the lane',
    text: 'Place packet filters, sensors, and containment units along the grid before threats enter from the perimeter.',
    focus: 'Grid placement · Chokepoint coverage',
  },
  {
    n: '02.',
    title: 'Start the wave and adapt',
    text: 'Incoming traffic tests your coverage in real time. Call waves early for bonus budget or adjust targeting priority.',
    focus: 'Live wave control · Early-call budget bonus',
  },
  {
    n: '03.',
    title: 'Specialize and apply Patches',
    text: 'Upgrade defenses to Level 3 alpha/beta branches and pick permanent between-wave Patches to hold deeper shifts.',
    focus: 'Level 3 branches · Permanent Patch cards',
  },
]

type DefenseCategory = 'all' | 'damage' | 'control' | 'support'

type DefenseShowcase = {
  id: string
  category: Exclude<DefenseCategory, 'all'>
  name: string
  role: string
  cost: string
  sprite: string
  secondarySprites?: { src: string; alt: string }[]
  span?: 'wide'
  text: string
  real: string
}

const DEFENSE_FILTERS: { id: DefenseCategory; label: string }[] = [
  { id: 'all', label: 'All tools' },
  { id: 'damage', label: 'Damage' },
  { id: 'control', label: 'Control & Intel' },
  { id: 'support', label: 'Support' },
]

const DEFENSES: DefenseShowcase[] = [
  {
    id: 'firewall',
    category: 'damage',
    name: 'Firewall',
    role: 'Packet filter',
    cost: '$50',
    sprite: firewallSprite,
    span: 'wide',
    text: 'Fast, low-cost packet filter that anchors early-wave coverage and clears fragile threats before they overwhelm the perimeter.',
    real: 'Blocks unauthorized network traffic using address, port, and protocol rules.',
  },
  {
    id: 'antivirus',
    category: 'damage',
    name: 'Antivirus',
    role: 'Anti-malware',
    cost: '$90',
    sprite: antivirusSprite,
    text: 'Heavy signature-based strikes that deal double damage to armored Malware and tough boss plating.',
    real: 'Inspects files and processes against known malicious signatures.',
  },
  {
    id: 'sandbox',
    category: 'damage',
    name: 'Sandbox',
    role: 'Area blast',
    cost: '$110',
    sprite: sandboxSprite,
    text: 'Detonates threats in an isolated blast radius—built to break dense botnet and DDoS swarms.',
    real: 'Executes suspicious payloads inside an isolated containment box.',
  },
  {
    id: 'ratelimiter',
    category: 'control',
    name: 'Rate Limiter',
    role: 'Traffic throttle',
    cost: '$60',
    sprite: rateLimiterSprite,
    text: 'Throttles every threat inside its radius so high-damage defenses have time to lock on.',
    real: 'Caps request throughput to prevent service saturation.',
  },
  {
    id: 'ids',
    category: 'control',
    name: 'IDS Sensor',
    role: 'Stealth detection',
    cost: '$70',
    sprite: idsSensorSprite,
    text: 'Exposes stealth Zero-days and marks nearby targets to take extra damage from every tower.',
    real: 'Monitors traffic patterns and alerts defenders to hidden intrusions.',
  },
  {
    id: 'hunter',
    category: 'damage',
    name: 'Threat Hunter',
    role: 'Long-range striker',
    cost: '$130',
    sprite: threatHunterSprite,
    text: 'Long-range analyst who detects and strikes stealth threats directly without waiting on an IDS.',
    real: 'Proactively hunts hidden adversaries across the network.',
  },
  {
    id: 'support-suite',
    category: 'support',
    name: 'Honeypot · Patch Server · Encryption Vault',
    role: 'Deception, repair & hardening',
    cost: '$95–$125',
    sprite: honeypotSprite,
    secondarySprites: [
      { src: patchServerSprite, alt: 'Patch Server node' },
      { src: encryptionVaultSprite, alt: 'Encryption Vault node' },
    ],
    span: 'wide',
    text: 'Tactical utility suite: pull threats onto decoy detours, repair Core integrity after each wave, and shield nearby towers from disable effects.',
    real: 'Deception traps, automated patch management, and cryptographic hardening.',
  },
]

type ThreatMode = 'base' | 'escalated'

const THREATS = [
  {
    name: 'Phishing',
    trait: 'Fast',
    escalatedTrait: 'Dash surge',
    baseSprite: phishNormalSprite,
    escalatedSprite: phishDashSprite,
    text: 'Fragile but rapid—slips past slow defenses if lanes go unguarded.',
    escalatedText: 'Triggers speed bursts down straightaways to outpace slow projectile locks.',
  },
  {
    name: 'Botnet node',
    trait: 'Swarm',
    escalatedTrait: 'Overdrive',
    baseSprite: botnetNodeSprite,
    escalatedSprite: botnetOverdriveSprite,
    text: 'Arrives in coordinated waves designed to exhaust single-target towers.',
    escalatedText: 'Links into synchronized overdrive surges that punish lanes lacking area splash.',
  },
  {
    name: 'Malware',
    trait: 'Armored',
    escalatedTrait: 'Breached',
    baseSprite: malwareArmoredSprite,
    escalatedSprite: malwareBreachedSprite,
    text: 'Heavy plating shrugs off light packet fire. Counter with Antivirus.',
    escalatedText: 'Once cracked by Antivirus signatures, exposed cores drop to follow-up fire.',
  },
  {
    name: 'Zero-day',
    trait: 'Stealth',
    escalatedTrait: 'Revealed',
    baseSprite: zerodayStealthSprite,
    escalatedSprite: zerodayRevealedSprite,
    text: 'Invisible to standard towers until revealed by an IDS or Threat Hunter.',
    escalatedText: 'IDS exposure strips stealth cloaking and marks the intrusion for bonus damage.',
  },
  {
    name: 'Ransomware',
    trait: 'Boss',
    escalatedTrait: 'Enraged',
    baseSprite: ransomwareBossSprite,
    escalatedSprite: ransomwareEnragedSprite,
    text: 'Slow, armored powerhouse that inflicts severe Core damage on breach.',
    escalatedText: 'At low health, locks into an enraged push toward the Core—save control tools.',
  },
]

const CONTINUITY_NOTES = [
  { title: 'Instant browser play', text: 'Launch straight into a shift with zero sign-up wall.' },
  { title: 'Auto-saved guest runs', text: 'Wave progress, budget, and placed towers persist locally.' },
  { title: 'Multiple difficulty tiers', text: 'Analyst (10 waves), Engineer (12 waves), and Architect (15 waves).' },
  { title: 'Endless score tracking', text: 'Local bests tracked by map and difficulty after campaign waves.' },
]

function HeroDiagram({
  scenario,
  activeNodeIndex,
  onSelectNode,
}: {
  scenario: ScenarioId
  activeNodeIndex: number
  onSelectNode: (index: number) => void
}) {
  const lane = 'M24 72 H152 V154 H292 V72 H420 V132 H516'
  const packetDots = scenario === 'stealth' ? [0, 1.8, 3.6] : [0, 1.4, 2.8, 4.2]

  return (
    <svg
      className="lp-diagram"
      viewBox="0 0 560 238"
      role="img"
      aria-label="Schematic of network traffic moving from Internet entry along a defended lane toward the Core"
    >
      <defs>
        <pattern id="lp-tactical-grid" width="28" height="28" patternUnits="userSpaceOnUse">
          <path
            d="M 28 0 L 0 0 0 28"
            fill="none"
            stroke="rgba(115, 226, 210, 0.08)"
            strokeWidth="0.75"
          />
        </pattern>
        <radialGradient id="lp-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--lp-accent)" stopOpacity=".52" />
          <stop offset="1" stopColor="var(--lp-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lp-lane" x1="0" x2="1">
          <stop offset="0" stopColor="var(--lp-danger)" stopOpacity=".95" />
          <stop offset="0.55" stopColor="#57c8ff" stopOpacity=".88" />
          <stop offset="1" stopColor="var(--lp-accent)" stopOpacity=".95" />
        </linearGradient>
      </defs>

      <rect x="8" y="8" width="544" height="222" rx="10" fill="url(#lp-tactical-grid)" />

      <path d={lane} className="lp-lane-bg" />
      <path d={lane} className="lp-lane-flow" stroke="url(#lp-lane)" />

      {/* Entry Beacon */}
      <g transform="translate(24 72)">
        <circle r="10" className="lp-entry-ring" />
        <circle r="4" className="lp-entry-dot" />
      </g>

      {STAGE_NODES.map((node, i) => {
        const isFocused = i === activeNodeIndex
        return (
          <g
            key={node.id}
            transform={`translate(${node.x} ${node.y})`}
            className={`lp-stage-node${isFocused ? ' is-focused' : ''}`}
            onClick={() => onSelectNode(i)}
            role="button"
            tabIndex={0}
            aria-label={`Inspect ${node.name}: ${node.role}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onSelectNode(i)
              }
            }}
          >
            <circle
              r={isFocused ? 42 : 34}
              className="lp-range"
              style={{ animationDelay: `${i * 0.55}s` }}
            />
            <circle r="17" className="lp-node-pad" />
            <image
              href={node.sprite}
              x="-14"
              y="-14"
              width="28"
              height="28"
              preserveAspectRatio="xMidYMid meet"
            />
          </g>
        )
      })}

      {packetDots.map((d) => (
        <circle
          key={d}
          r={scenario === 'stealth' ? 5 : 5.5}
          className={`lp-threat${scenario === 'stealth' ? ' is-stealth' : ''}`}
        >
          <animateMotion
            dur={scenario === 'armored' ? '11s' : '8.5s'}
            begin={`${d}s`}
            repeatCount="indefinite"
            path={lane}
          />
        </circle>
      ))}
      <rect
        x="-7"
        y="-7"
        width="14"
        height="14"
        rx="3"
        className={`lp-boss${scenario === 'armored' ? ' is-armored' : ''}`}
      >
        <animateMotion dur="13.5s" begin="1s" repeatCount="indefinite" path={lane} />
      </rect>

      <g transform="translate(514 132)">
        <circle r="48" fill="url(#lp-core-glow)" className="lp-core-pulse" />
        <circle r="24" className="lp-core-ring" />
        <image
          href={coreSprite}
          x="-18"
          y="-18"
          width="36"
          height="36"
          preserveAspectRatio="xMidYMid meet"
        />
        <text y="33" textAnchor="middle" className="lp-core-label">CORE</text>
      </g>
      <text x="16" y="48" className="lp-diagram-label">INTERNET ENTRY</text>
    </svg>
  )
}

export default function Landing() {
  const [scenario, setScenario] = useState<ScenarioId>('perimeter')
  const [focusedNode, setFocusedNode] = useState<number>(SCENARIOS.perimeter.highlightedNode)
  const [activeStep, setActiveStep] = useState<number>(0)
  const [defenseFilter, setDefenseFilter] = useState<DefenseCategory>('all')
  const [threatMode, setThreatMode] = useState<ThreatMode>('base')
  const [showcaseFailed, setShowcaseFailed] = useState(false)

  const handleScenarioChange = (next: ScenarioId) => {
    setScenario(next)
    setFocusedNode(SCENARIOS[next].highlightedNode)
  }

  const visibleDefenses =
    defenseFilter === 'all'
      ? DEFENSES
      : DEFENSES.filter((item) => item.category === defenseFilter)

  const activeNodeInfo = STAGE_NODES[focusedNode] ?? STAGE_NODES[0]

  return (
    <div className="lp-root">
      <MatrixBackground />

      <header className="lp-header">
        <div className="lp-header-inner">
          <Link className="lp-brand" to="/" aria-label="Coresbase home">
            <span className="lp-brand-crest">
              <img src={coresbaseLogo} alt="" decoding="async" referrerPolicy="no-referrer" />
            </span>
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

            <div className="lp-stage" aria-label="Interactive perimeter lane preview">
              <div className="lp-stage-toolbar">
                <div className="lp-segmented" role="tablist" aria-label="Tactical preview mode">
                  {(Object.keys(SCENARIOS) as ScenarioId[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={scenario === key}
                      className={`lp-seg-btn${scenario === key ? ' is-active' : ''}`}
                      onClick={() => handleScenarioChange(key)}
                    >
                      {SCENARIOS[key].label}
                    </button>
                  ))}
                </div>
                <span className="lp-stage-focus-label">
                  {activeNodeInfo.name} · {activeNodeInfo.role}
                </span>
              </div>

              <HeroDiagram
                scenario={scenario}
                activeNodeIndex={focusedNode}
                onSelectNode={setFocusedNode}
              />

              <div className="lp-stage-caption">
                <span>16×10 Tactical Grid</span>
                <span aria-hidden="true">·</span>
                <span>{SCENARIOS[scenario].summary}</span>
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
                {STEPS.map((step, index) => (
                  <li
                    className={`lp-step-row${activeStep === index ? ' is-active' : ''}`}
                    key={step.n}
                  >
                    <button
                      type="button"
                      className="lp-step-btn"
                      onClick={() => setActiveStep(index)}
                      aria-pressed={activeStep === index}
                    >
                      <span className="lp-step-num">{step.n}</span>
                      <div className="lp-step-body">
                        <h3>{step.title}</h3>
                        <p>{step.text}</p>
                        <span className="lp-step-focus">{step.focus}</span>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>

              <figure className="lp-showcase-frame">
                <div className="lp-showcase-media">
                  {!showcaseFailed ? (
                    <img
                      src={battlefieldShowcase}
                      alt="Isometric tactical view of defense nodes guarding a winding network lane around the Core"
                      className="lp-showcase-img"
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setShowcaseFailed(true)}
                    />
                  ) : (
                    <div className="lp-showcase-fallback" role="img" aria-label="Coresbase tactical battlefield preview">
                      <span>16×10 Perimeter Grid · 4 Maps</span>
                    </div>
                  )}
                  <div className="lp-showcase-scrim" aria-hidden="true" />
                  <p className="lp-showcase-overlay-note">
                    {STEPS[activeStep].n} {STEPS[activeStep].focus}
                  </p>
                </div>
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
            <div className="lp-section-bar">
              <div className="lp-section-head">
                <p className="lp-kicker">Defense arsenal</p>
                <h2 id="lp-def-title">Real security tools, built for tactical play.</h2>
                <p className="lp-sub">
                  Each tower mirrors how real systems filter traffic, isolate malware, and uncover
                  hidden threats—no prior technical background needed.
                </p>
              </div>

              <div className="lp-segmented lp-filter-bar" role="tablist" aria-label="Filter defenses by role">
                {DEFENSE_FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    role="tab"
                    aria-selected={defenseFilter === filter.id}
                    className={`lp-seg-btn${defenseFilter === filter.id ? ' is-active' : ''}`}
                    onClick={() => setDefenseFilter(filter.id)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={`lp-bento${defenseFilter !== 'all' ? ' is-filtered' : ''}`}>
              {visibleDefenses.map((defense) => (
                <article
                  className={`lp-def-card${defense.span === 'wide' && defenseFilter === 'all' ? ' is-wide' : ''}`}
                  key={defense.id}
                >
                  <div className="lp-def-top">
                    <div className="lp-def-sprite-group">
                      <div className="lp-def-sprite-box">
                        <img
                          src={defense.sprite}
                          alt={`${defense.name} tower sprite`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      {defense.secondarySprites?.map((extra) => (
                        <div className="lp-def-sprite-box" key={extra.alt}>
                          <img
                            src={extra.src}
                            alt={extra.alt}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="lp-def-meta">
                      <span className="lp-def-role">{defense.role}</span>
                      <span className="lp-price">{defense.cost}</span>
                    </div>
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
            <div className="lp-section-bar">
              <div className="lp-section-head">
                <p className="lp-kicker">Threat intel</p>
                <h2 id="lp-threat-title">Know what is coming down the lane.</h2>
              </div>

              <div className="lp-segmented lp-filter-bar" role="tablist" aria-label="Threat state preview">
                <button
                  type="button"
                  role="tab"
                  aria-selected={threatMode === 'base'}
                  className={`lp-seg-btn${threatMode === 'base' ? ' is-active' : ''}`}
                  onClick={() => setThreatMode('base')}
                >
                  Base form
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={threatMode === 'escalated'}
                  className={`lp-seg-btn${threatMode === 'escalated' ? ' is-active' : ''}`}
                  onClick={() => setThreatMode('escalated')}
                >
                  Triggered mode
                </button>
              </div>
            </div>

            <div className="lp-threats">
              {THREATS.map((threat) => {
                const isEscalated = threatMode === 'escalated'
                return (
                  <article className="lp-threat-card" key={threat.name}>
                    <div className={`lp-threat-sprite-box${isEscalated ? ' is-escalated' : ''}`}>
                      <img
                        src={isEscalated ? threat.escalatedSprite : threat.baseSprite}
                        alt={`${threat.name} (${isEscalated ? threat.escalatedTrait : threat.trait})`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <h3>
                      <span>{threat.name}</span>
                      <span className="lp-trait">
                        · {isEscalated ? threat.escalatedTrait : threat.trait}
                      </span>
                    </h3>
                    <p>{isEscalated ? threat.escalatedText : threat.text}</p>
                  </article>
                )
              })}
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
                <div className="lp-launch-emblem">
                  <img
                    src={coreSprite}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                  />
                  <p className="lp-kicker">Ready for the shift</p>
                </div>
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