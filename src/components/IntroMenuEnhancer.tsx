import { useEffect } from 'react'
import { getMap } from '../game/maps'

interface IntroMenuEnhancerProps {
  activeKey?: string
}

const SVG_NS = 'http://www.w3.org/2000/svg'

function drawMiniMap(canvas: HTMLCanvasElement, mapId: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  let map
  try {
    map = getMap(mapId)
  } catch {
    return
  }

  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)

  // Deep cyber slate backdrop
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#07172b')
  bg.addColorStop(1, '#0b223d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  const pad = 6
  const cellW = (w - pad * 2) / map.cols
  const cellH = (h - pad * 2) / map.rows
  const scale = Math.min(cellW, cellH)
  const ox = (w - map.cols * scale) / 2
  const oy = (h - map.rows * scale) / 2

  // Grid lines
  ctx.strokeStyle = 'rgba(72, 198, 255, 0.16)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let c = 0; c <= map.cols; c++) {
    const x = ox + c * scale
    ctx.moveTo(x, oy)
    ctx.lineTo(x, oy + map.rows * scale)
  }
  for (let r = 0; r <= map.rows; r++) {
    const y = oy + r * scale
    ctx.moveTo(ox, y)
    ctx.lineTo(ox + map.cols * scale, y)
  }
  ctx.stroke()

  // Blocked regions (locked cells)
  if (map.blockedRegions.length > 0) {
    ctx.fillStyle = 'rgba(255, 196, 77, 0.22)'
    ctx.strokeStyle = 'rgba(255, 196, 77, 0.55)'
    ctx.lineWidth = 1
    for (const region of map.blockedRegions) {
      for (const [cx, cy] of region.cells) {
        ctx.fillRect(ox + cx * scale + 0.5, oy + cy * scale + 0.5, scale - 1, scale - 1)
        ctx.strokeRect(ox + cx * scale + 0.5, oy + cy * scale + 0.5, scale - 1, scale - 1)
      }
    }
  }

  // Cyber lanes
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const route of map.routes) {
    if (route.waypoints.length < 2) continue

    ctx.strokeStyle = 'rgba(0, 224, 255, 0.26)'
    ctx.lineWidth = Math.max(4, scale * 0.72)
    ctx.beginPath()
    route.waypoints.forEach(([px, py], idx) => {
      const x = ox + px * scale
      const y = oy + py * scale
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    ctx.strokeStyle = '#3ef0ff'
    ctx.lineWidth = Math.max(1.8, scale * 0.28)
    ctx.beginPath()
    route.waypoints.forEach(([px, py], idx) => {
      const x = ox + px * scale
      const y = oy + py * scale
      if (idx === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    // Entry breach node
    const [ex, ey] = route.waypoints[0]
    ctx.fillStyle = '#ff6b7c'
    ctx.beginPath()
    ctx.arc(ox + Math.max(0.25, ex) * scale, oy + ey * scale, Math.max(2.6, scale * 0.34), 0, Math.PI * 2)
    ctx.fill()
  }

  // Core node glow
  const coreX = ox + (map.coreCell[0] + 0.5) * scale
  const coreY = oy + (map.coreCell[1] + 0.5) * scale
  const glow = ctx.createRadialGradient(coreX, coreY, 1, coreX, coreY, scale * 1.45)
  glow.addColorStop(0, 'rgba(255, 214, 92, 0.95)')
  glow.addColorStop(0.5, 'rgba(130, 196, 255, 0.45)')
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(coreX, coreY, scale * 1.45, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#ffd166'
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(coreX, coreY, Math.max(3, scale * 0.42), 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
}

function buildDifficultySvg(value: string): string {
  const activeCount = value === 'architect' ? 4 : value === 'engineer' ? 3 : 2
  const activeColor = value === 'architect' ? '#ff7b7d' : value === 'analyst' ? '#63f5b2' : '#18e7ff'
  const heights = [6, 10, 14, 18]
  const bars = heights
    .map((bh, i) => {
      const lit = i < activeCount
      const fill = lit ? activeColor : 'rgba(120, 162, 200, 0.25)'
      return `<rect x="${4 + i * 5.5}" y="${22 - bh}" width="3.8" height="${bh}" rx="1.2" fill="${fill}" />`
    })
    .join('')
  return `<svg viewBox="0 0 28 24" width="24" height="22" aria-hidden="true">${bars}</svg>`
}

function buildModeSvg(value: string): string {
  if (value === 'endless') {
    return `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="rgba(11, 29, 52, 0.92)" stroke="#3be8ff" stroke-width="1.5" />
      <path d="M9.6 16.8c-1.8 0-3.1-1.3-3.1-2.8s1.3-2.8 3.1-2.8c2.2 0 4 5.6 6.8 5.6 1.8 0 3.1-1.3 3.1-2.8s-1.3-2.8-3.1-2.8c-2.2 0-4 5.6-6.8 5.6z" fill="none" stroke="#3be8ff" stroke-width="2" stroke-linecap="round" />
    </svg>`
  }
  return `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
    <circle cx="14" cy="14" r="12" fill="rgba(26, 22, 14, 0.9)" stroke="#ffd147" stroke-width="1.5" />
    <path d="M14 6.2l2.3 4.7 5.2.8-3.8 3.6.9 5.2-4.6-2.4-4.6 2.4.9-5.2-3.8-3.6 5.2-.8z" fill="none" stroke="#ffd147" stroke-width="1.8" stroke-linejoin="round" />
  </svg>`
}

function buildLoadoutSvg(value: string): string {
  if (value === 'soc-analyst') {
    return `<svg viewBox="0 0 32 28" width="30" height="26" aria-hidden="true">
      <circle cx="16" cy="14" r="10.5" fill="rgba(12, 34, 56, 0.9)" stroke="#2de6ff" stroke-width="1.6" />
      <path d="M8.5 14s3.2-4.8 7.5-4.8 7.5 4.8 7.5 4.8-3.2 4.8-7.5 4.8S8.5 14 8.5 14z" fill="none" stroke="#2de6ff" stroke-width="1.7" />
      <circle cx="16" cy="14" r="2.6" fill="#ffd147" />
    </svg>`
  }
  if (value === 'pen-tester') {
    return `<svg viewBox="0 0 32 28" width="30" height="26" aria-hidden="true">
      <circle cx="16" cy="14" r="9.5" fill="rgba(40, 18, 28, 0.9)" stroke="#ff866b" stroke-width="1.7" />
      <path d="M16 4.5v5M16 18.5v5M6.5 14h5M20.5 14h5" stroke="#ffd147" stroke-width="1.7" stroke-linecap="round" />
      <circle cx="16" cy="14" r="3" fill="#ff705c" />
    </svg>`
  }
  if (value === 'threat-researcher') {
    return `<svg viewBox="0 0 32 28" width="30" height="26" aria-hidden="true">
      <polygon points="16,4 25,14 16,24 7,14" fill="rgba(34, 22, 62, 0.92)" stroke="#c78eff" stroke-width="1.7" />
      <circle cx="16" cy="14" r="3.4" fill="#3be8ff" />
    </svg>`
  }
  // Blue Team Lead (team silhouette: gold leader accent + cyan front unit)
  return `<svg viewBox="0 0 34 26" width="32" height="24" aria-hidden="true">
    <circle cx="11.5" cy="9.2" r="3.3" fill="#ffd147" />
    <path d="M5.5 21.5c.3-3.7 2.8-5.8 6-5.8 1.5 0 2.8.5 3.8 1.4" fill="#ffd147" />
    <circle cx="24" cy="9.8" r="3" fill="#18d4f5" opacity="0.88" />
    <path d="M20.5 16.5c1-.8 2.2-1.2 3.5-1.2 2.9 0 5.1 1.9 5.4 5.2h-4" fill="#18d4f5" opacity="0.88" />
    <circle cx="17.8" cy="10.2" r="3.8" fill="#2af2ff" />
    <path d="M10.5 22.8c.4-4.5 3.4-7.1 7.3-7.1s6.9 2.6 7.3 7.1z" fill="#2af2ff" />
  </svg>`
}

function buildIncidentSvg(value: string): string {
  if (value === 'zero-day-season') {
    return `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
      <circle cx="14" cy="14" r="11.5" fill="rgba(34, 18, 56, 0.9)" stroke="#c78eff" stroke-width="1.7" />
      <polygon points="14,7 20,14 14,21 8,14" fill="none" stroke="#e4c5ff" stroke-width="1.8" />
      <circle cx="14" cy="14" r="2.2" fill="#ff667d" />
    </svg>`
  }
  if (value === 'budget-freeze') {
    return `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
      <circle cx="14" cy="14" r="11.5" fill="rgba(12, 30, 54, 0.9)" stroke="#6bd4ff" stroke-width="1.7" />
      <path d="M14 6.5v15M7.5 10.3l13 7.4M20.5 10.3l-13 7.4" stroke="#9be7ff" stroke-width="1.7" stroke-linecap="round" />
    </svg>`
  }
  if (value === 'supply-chain-attack') {
    return `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
      <circle cx="14" cy="14" r="11.5" fill="rgba(44, 28, 12, 0.9)" stroke="#ffbe47" stroke-width="1.7" />
      <path d="M14 7.5L21 20H7z" fill="none" stroke="#ffd166" stroke-width="1.7" stroke-linejoin="round" />
      <path d="M14 11.8v3.6M14 17.3v.6" stroke="#ffd166" stroke-width="1.8" stroke-linecap="round" />
    </svg>`
  }
  // No Incident: red prohibition circle matching reference image
  return `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true">
    <circle cx="14" cy="14" r="11" fill="rgba(48, 12, 20, 0.85)" stroke="#ff2b55" stroke-width="2.2" />
    <path d="M8.8 8.8l10.4 10.4" stroke="#ff2b55" stroke-width="2.4" stroke-linecap="round" />
  </svg>`
}

function createPadlockEmblem(): HTMLSpanElement {
  const wrap = document.createElement('span')
  wrap.className = 'intro-emblem'
  wrap.setAttribute('aria-hidden', 'true')
  wrap.innerHTML = `
    <svg viewBox="0 0 112 112" class="intro-emblem-svg">
      <defs>
        <radialGradient id="emblemGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#19eeff" stop-opacity="0.34" />
          <stop offset="68%" stop-color="#00b7ff" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#00b7ff" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="lockGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#48f5ff" />
          <stop offset="100%" stop-color="#00c7ee" />
        </linearGradient>
      </defs>
      <circle cx="56" cy="56" r="54" fill="url(#emblemGlow)" />
      <circle cx="56" cy="56" r="46" fill="#041528" stroke="rgba(42, 234, 255, 0.35)" stroke-width="1.6" />
      <circle cx="56" cy="56" r="41" fill="none" stroke="#18e7ff" stroke-width="3.2" stroke-dasharray="58 14 26 14 48 16" stroke-linecap="round" />
      <circle cx="56" cy="56" r="33.5" fill="#07223e" stroke="rgba(50, 232, 255, 0.65)" stroke-width="1.4" />
      <path d="M35 45 C35 34, 77 34, 77 45 L77 62 C77 77, 56 85, 56 85 C56 85, 35 77, 35 62 Z" fill="rgba(0, 174, 224, 0.22)" />
      <path d="M46 50 V43.5 C46 37.8 50.4 33.5 56 33.5 C61.6 33.5 66 37.8 66 43.5 V50" fill="none" stroke="url(#lockGrad)" stroke-width="4.6" stroke-linecap="round" />
      <rect x="40.5" y="49" width="31" height="24" rx="4.5" fill="url(#lockGrad)" />
      <circle cx="56" cy="58.5" r="3.4" fill="#041528" />
      <path d="M54.3 60.5 L57.7 60.5 L58.4 67 L53.6 67 Z" fill="#041528" />
    </svg>
  `
  return wrap
}

function createWingSvg(direction: 'left' | 'right'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('viewBox', '0 0 28 52')
  svg.setAttribute('class', `begin-wing begin-wing-${direction}`)
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute(
    'd',
    direction === 'left'
      ? 'M22 4 L8 26 L22 48 L15 48 L2 26 L15 4 Z'
      : 'M6 4 L20 26 L6 48 L13 48 L26 26 L13 4 Z',
  )
  path.setAttribute('fill', 'currentColor')
  svg.appendChild(path)
  return svg
}

function createRichKeysBlock(): HTMLDivElement {
  const wrap = document.createElement('div')
  wrap.className = 'intro-keys-rich'
  wrap.setAttribute('aria-hidden', 'true')
  wrap.innerHTML = `
    <div class="keys-row">
      <span class="keys-icon" aria-hidden="true">
        <svg viewBox="0 0 24 18" width="19" height="14">
          <rect x="1" y="2" width="22" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7" />
          <path d="M4.5 6h2M8.5 6h2M12.5 6h2M16.5 6h3M4.5 9.5h2.5M9 9.5h2.5M13.5 9.5h2.5M17.5 9.5h2M6.5 13h11" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
      </span>
      <span class="keys-prefix">Keys:</span>
      <span class="key-item"><kbd>1–0</kbd><span>Pick a Defense</span></span>
      <span class="key-dot">•</span>
      <span class="key-item"><kbd>Space</kbd><span>Start Wave</span></span>
    </div>
    <div class="keys-row keys-row-secondary">
      <span class="key-item"><kbd>U</kbd><span>Upgrade</span></span>
      <span class="key-item"><kbd>S</kbd><span>Sell</span></span>
      <span class="key-item"><kbd>P</kbd><span>Pause</span></span>
      <span class="key-item"><kbd>F</kbd><span>Speed</span></span>
      <span class="key-dot">•</span>
      <span class="key-item"><kbd>Esc</kbd><span>Cancel</span></span>
    </div>
  `
  return wrap
}

const CHEVRON_SVG =
  '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M3.5 6 L8 10.5 L12.5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>'

export default function IntroMenuEnhancer({ activeKey = 'default' }: IntroMenuEnhancerProps) {
  useEffect(() => {
    const intro = document.getElementById('intro')
    if (!intro) return

    const createdNodes: Element[] = []
    const ac = new AbortController()

    // 1. Cyber padlock orbital emblem beside brand title
    const brand = intro.querySelector('.intro-brand')
    if (brand && !brand.querySelector('.intro-emblem')) {
      const emblem = createPadlockEmblem()
      brand.insertBefore(emblem, brand.firstChild)
      brand.classList.add('has-cyber-emblem')
      createdNodes.push(emblem)
    }

    // 2. Flanking chevron brackets around Begin Shift CTA
    const beginBtn = intro.querySelector('#btn-begin')
    const introCta = intro.querySelector('.intro-cta')
    if (beginBtn && introCta && !introCta.querySelector('.begin-wing')) {
      const leftWing = createWingSvg('left')
      const rightWing = createWingSvg('right')
      introCta.insertBefore(leftWing, beginBtn)
      beginBtn.insertAdjacentElement('afterend', rightWing)
      introCta.classList.add('has-wings')
      createdNodes.push(leftWing, rightWing)
    }

    // 3. Rich keyboard shortcut pills bar
    const keysEl = intro.querySelector('.keys')
    if (keysEl && !keysEl.parentElement?.querySelector('.intro-keys-rich')) {
      const richKeys = createRichKeysBlock()
      keysEl.insertAdjacentElement('afterend', richKeys)
      keysEl.classList.add('intro-keys-hidden')
      createdNodes.push(richKeys)
    }

    // 4. Select visual adornments (minimap, difficulty bars, mode star, loadout badge, incident icon)
    const selectDefs = [
      { id: 'map-select', kind: 'map' as const },
      { id: 'difficulty-select', kind: 'difficulty' as const },
      { id: 'mode-select', kind: 'mode' as const },
      { id: 'loadout-select', kind: 'loadout' as const },
      { id: 'incident-select', kind: 'incident' as const },
    ]

    const syncFunctions: Array<() => void> = []

    for (const def of selectDefs) {
      const select = document.getElementById(def.id) as HTMLSelectElement | null
      const label = select?.closest('label')
      if (!select || !label) continue

      label.dataset.fieldKind = def.kind

      if (!label.querySelector('.select-adornment')) {
        const adornment = document.createElement('span')
        adornment.className = `select-adornment select-adornment--${def.kind}`
        adornment.setAttribute('aria-hidden', 'true')

        let mapCanvas: HTMLCanvasElement | null = null
        if (def.kind === 'map') {
          mapCanvas = document.createElement('canvas')
          mapCanvas.className = 'map-thumb-canvas'
          mapCanvas.width = 136
          mapCanvas.height = 72
          adornment.appendChild(mapCanvas)
        }

        const chevron = document.createElement('span')
        chevron.className = 'select-chevron'
        chevron.setAttribute('aria-hidden', 'true')
        chevron.innerHTML = CHEVRON_SVG

        label.appendChild(adornment)
        label.appendChild(chevron)
        createdNodes.push(adornment, chevron)

        const sync = () => {
          const val = select.value
          if (def.kind === 'map' && mapCanvas) {
            drawMiniMap(mapCanvas, val)
          } else if (def.kind === 'difficulty') {
            adornment.innerHTML = buildDifficultySvg(val)
          } else if (def.kind === 'mode') {
            adornment.innerHTML = buildModeSvg(val)
          } else if (def.kind === 'loadout') {
            adornment.innerHTML = buildLoadoutSvg(val)
          } else if (def.kind === 'incident') {
            adornment.innerHTML = buildIncidentSvg(val)
          }
        }

        syncFunctions.push(sync)
        select.addEventListener('change', sync, { signal: ac.signal })
      }
    }

    const syncAll = () => {
      for (const fn of syncFunctions) fn()
    }

    // Sync immediately and once on the next frame after renderer.ts restores saved select values
    syncAll()
    const rafId = window.requestAnimationFrame(syncAll)

    return () => {
      window.cancelAnimationFrame(rafId)
      ac.abort()
      brand?.classList.remove('has-cyber-emblem')
      introCta?.classList.remove('has-wings')
      keysEl?.classList.remove('intro-keys-hidden')
      for (const node of createdNodes) {
        node.remove()
      }
    }
  }, [activeKey])

  return null
}
