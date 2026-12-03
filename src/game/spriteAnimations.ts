import { BURST_FX_URLS, type BurstFxKind, getEnemySpriteUrl, getLoadedSprite, getProjectileSpriteSpec, getTowerSpriteUrl } from './uiAssets'

export interface DrawTowerAnimatedOptions {
  type: string
  x: number
  y: number
  level: number
  angle?: number
  flash?: number
  recoil?: number
  disabled?: number
  branch?: 'alpha' | 'beta' | null
  selected?: boolean
  upgradeFlash?: number
  timeSec: number
  colors: {
    def: string
    money: string
    core: string
    threat: string
  }
}

export interface DrawCoreAnimatedOptions {
  img: HTMLImageElement | null
  cx: number
  cy: number
  timeSec: number
  coreFlash: number
  integrityRatio: number
  colors: {
    core: string
    def: string
    threat: string
    money: string
  }
}

export interface AnimatedProjectileLike {
  x: number
  y: number
  tx: number
  ty: number
  splash?: number
  kind: string
  powerScale?: number
}

export interface DetailedEnemyLike {
  type: string
  x: number
  y: number
  hp: number
  maxHp: number
  hitFlash?: number
  stealth?: boolean
  revealed?: boolean
  slow?: number
  vuln?: number
  adaptedType?: string | null
  id?: number
  dirX?: number
  dirY?: number
}

export interface SpriteBurstLike {
  fxKind: BurstFxKind
  x: number
  y: number
  size: number
  life: number
  max: number
  rot?: number
}

export interface CyberPathwayRoute {
  id: string
  waypoints: ReadonlyArray<readonly [number, number]>
}

export interface CyberPathwayOptions {
  routes: readonly CyberPathwayRoute[]
  timeSec: number
  activeEnemies: number
  cols: number
  rows: number
  laneColor: string
  lineColor: string
  defColor: string
  threatColor: string
  coreColor: string
}

function roundedRectPath(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  c.beginPath()
  c.moveTo(x + r, y)
  c.arcTo(x + w, y, x + w, y + h, r)
  c.arcTo(x + w, y + h, x, y + h, r)
  c.arcTo(x, y + h, x, y, r)
  c.arcTo(x, y, x + w, y, r)
  c.closePath()
}

function regularPolygonPath(
  c: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  sides: number,
  rotation: number,
): void {
  c.beginPath()
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides
    const px = cx + Math.cos(a) * radius
    const py = cy + Math.sin(a) * radius
    if (i === 0) c.moveTo(px, py)
    else c.lineTo(px, py)
  }
  c.closePath()
}

function drawContained(
  c: CanvasRenderingContext2D,
  img: HTMLImageElement,
  cx: number,
  cy: number,
  boxSize: number,
): void {
  const nw = img.naturalWidth || 1
  const nh = img.naturalHeight || 1
  const scale = Math.min(boxSize / nw, boxSize / nh)
  const w = nw * scale
  const h = nh * scale
  c.drawImage(img, cx - w / 2, cy - h / 2, w, h)
}

const TOWER_ACCENTS: Record<string, { primary: string; secondary: string }> = {
  firewall: { primary: '#ff7043', secondary: '#55e6ff' },
  antivirus: { primary: '#5ae6ff', secondary: '#a8d8ff' },
  sandbox: { primary: '#52b6ff', secondary: '#b56bff' },
  ratelimiter: { primary: '#39ff7a', secondary: '#55e6ff' },
  ids: { primary: '#3be86b', secondary: '#ffd166' },
  honeypot: { primary: '#ffbe3d', secondary: '#55b8ff' },
  patchserver: { primary: '#4ec9ff', secondary: '#ffd166' },
  vault: { primary: '#ffd166', secondary: '#73e2d2' },
  hunter: { primary: '#ff3b3b', secondary: '#ffd166' },
  forensics: { primary: '#57e8ff', secondary: '#ffd166' },
}

export function drawTowerSpriteAnimated(
  c: CanvasRenderingContext2D,
  opts: DrawTowerAnimatedOptions,
): boolean {
  const {
    type,
    x,
    y,
    level,
    angle = 0,
    flash = 0,
    recoil = 0,
    disabled = 0,
    branch = null,
    selected = false,
    upgradeFlash = 0,
    timeSec,
    colors,
  } = opts

  const sprite = getLoadedSprite(getTowerSpriteUrl(type, level || 1))
  if (!sprite) return false

  const accent = TOWER_ACCENTS[type] || { primary: colors.def, secondary: colors.money }
  const seed = ((x * 7.3 + y * 13.7) % (Math.PI * 2))
  const lvl = Math.max(0, Math.min(3, level || 0))
  const tier = Math.max(1, lvl || 1)
  const isDisabled = disabled > 0
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * (2.8 + tier * 0.55) + seed)
  const upNorm = Math.max(0, Math.min(1, upgradeFlash / 0.85))
  const branchColor = branch === 'alpha' ? colors.def : branch === 'beta' ? colors.core : null
  const tierBorder =
    tier >= 3
      ? branchColor || colors.money
      : tier === 2
        ? colors.def
        : 'rgba(115, 226, 210, 0.34)'

  c.save()
  c.translate(x, y)

  // Tier-distinct foundation pad beneath the isometric sprite
  if (isDisabled) {
    c.fillStyle = 'rgba(30, 14, 22, 0.84)'
  } else if (tier >= 3) {
    c.fillStyle = branch === 'beta' ? 'rgba(22, 16, 44, 0.9)' : 'rgba(24, 22, 14, 0.88)'
  } else if (tier === 2) {
    c.fillStyle = 'rgba(11, 27, 42, 0.86)'
  } else {
    c.fillStyle = 'rgba(9, 17, 29, 0.78)'
  }

  c.strokeStyle = flash > 0
    ? '#ffffff'
    : isDisabled
      ? colors.threat
      : selected
        ? colors.money
        : tierBorder
  c.lineWidth = selected ? 0.048 : tier >= 3 ? 0.044 : tier === 2 ? 0.038 : 0.03
  roundedRectPath(c, -0.45, -0.45, 0.9, 0.9, 0.14)
  c.fill()
  c.stroke()

  // Level 2 & 3 structural pad enhancements (double rim + corner armor brackets)
  if (tier >= 2 && !isDisabled) {
    // Inner armored bevel ring
    c.save()
    c.strokeStyle = tier >= 3 ? (branchColor || colors.money) : accent.primary
    c.globalAlpha = tier >= 3 ? 0.42 + 0.18 * pulse : 0.28 + 0.12 * pulse
    c.lineWidth = 0.018
    roundedRectPath(c, -0.4, -0.4, 0.8, 0.8, 0.11)
    c.stroke()
    c.restore()
  }

  // Corner telemetry brackets (grow noticeably from Lv 1 -> Lv 2 -> Lv 3)
  c.save()
  c.strokeStyle = isDisabled
    ? colors.threat
    : tier >= 3
      ? branchColor || colors.money
      : tier === 2
        ? accent.secondary
        : accent.primary
  c.globalAlpha = isDisabled ? 0.45 : tier >= 3 ? 0.65 + 0.25 * pulse : tier === 2 ? 0.48 + 0.16 * pulse : 0.24 + 0.1 * pulse
  c.lineWidth = tier >= 3 ? 0.03 : tier === 2 ? 0.025 : 0.02
  const ck = 0.40
  const cl = tier >= 3 ? 0.16 : tier === 2 ? 0.13 : 0.09
  c.beginPath()
  c.moveTo(-ck, -ck + cl); c.lineTo(-ck, -ck); c.lineTo(-ck + cl, -ck)
  c.moveTo(ck - cl, -ck); c.lineTo(ck, -ck); c.lineTo(ck, -ck + cl)
  c.moveTo(-ck, ck - cl); c.lineTo(-ck, ck); c.lineTo(-ck + cl, ck)
  c.moveTo(ck - cl, ck); c.lineTo(ck, ck); c.lineTo(ck, ck - cl)
  c.stroke()
  c.restore()

  // Level 2 flanking side energy conduits on the pad
  if (tier >= 2 && !isDisabled) {
    c.save()
    c.fillStyle = tier >= 3 ? (branchColor || colors.money) : accent.primary
    c.globalAlpha = 0.55 + 0.35 * pulse
    c.fillRect(-0.44, -0.14, 0.036, 0.28)
    c.fillRect(0.404, -0.14, 0.036, 0.28)
    c.restore()
  }

  // Level 3 rotating citadel energy mandala under the tower base
  if (tier >= 3 && !isDisabled) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const rot = timeSec * (branch ? 1.45 : 1.0) + seed
    c.strokeStyle = branchColor || colors.money
    c.lineWidth = 0.024
    c.globalAlpha = 0.34 + 0.22 * pulse
    regularPolygonPath(c, 0, 0.08, 0.40, 6, rot)
    c.stroke()

    c.strokeStyle = accent.primary
    c.lineWidth = 0.018
    c.globalAlpha = 0.28 + 0.18 * pulse
    regularPolygonPath(c, 0, 0.08, 0.33, 6, -rot * 1.2)
    c.stroke()
    c.restore()
  }

  // Under-base glowing ellipse ring (scales in breadth & brightness per level)
  if (!isDisabled) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const glowRad = tier >= 3 ? 0.48 : tier === 2 ? 0.43 : 0.36
    const glowGrad = c.createRadialGradient(0, 0.21, 0.03, 0, 0.21, glowRad)
    glowGrad.addColorStop(0, tier >= 3 ? (branchColor || colors.money) : accent.primary)
    glowGrad.addColorStop(0.55, accent.secondary)
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = (tier >= 3 ? 0.30 : tier === 2 ? 0.22 : 0.13) + 0.12 * pulse + (flash > 0 ? 0.22 : 0)
    c.fillStyle = glowGrad
    c.beginPath()
    c.ellipse(0, 0.20, glowRad, glowRad * 0.48, 0, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  // Level 2 counter-rotating dual base rings
  if (tier === 2 && !isDisabled) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const a2 = timeSec * 1.6 + seed
    c.strokeStyle = accent.secondary
    c.lineWidth = 0.022
    c.globalAlpha = 0.42 + 0.16 * pulse
    c.beginPath()
    c.ellipse(0, 0.21, 0.40, 0.16, 0, a2, a2 + 1.4)
    c.stroke()
    c.beginPath()
    c.ellipse(0, 0.21, 0.40, 0.16, 0, a2 + Math.PI, a2 + Math.PI + 1.4)
    c.stroke()
    c.restore()
  }

  // Firing recoil, idle float, and Upgrade Ascension bounce
  const kick = recoil ? recoil * 0.34 : 0
  const upgradeBounce = upNorm > 0 ? Math.sin(upNorm * Math.PI) * 0.13 : 0
  const ox = kick ? -Math.cos(angle) * kick : 0
  const oy =
    (kick ? -Math.sin(angle) * kick : 0) +
    (isDisabled ? 0 : Math.sin(timeSec * (2.2 + tier * 0.35) + seed) * (0.006 + tier * 0.002)) -
    upgradeBounce * 0.35

  // Clearly distinct sprite footprints across levels: Lv1 compact (0.74), Lv2 medium (0.83), Lv3 imposing (0.91)
  const baseScale = tier >= 3 ? 0.91 : tier === 2 ? 0.83 : 0.74
  const spriteSize = baseScale * (1 + upgradeBounce)

  // Upgrade surge golden aura behind sprite
  if (upNorm > 0) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const surge = c.createRadialGradient(0, 0, 0.05, 0, 0, 0.62)
    surge.addColorStop(0, '#ffffff')
    surge.addColorStop(0.45, colors.money)
    surge.addColorStop(1, 'rgba(255, 209, 102, 0)')
    c.globalAlpha = upNorm * 0.85
    c.fillStyle = surge
    c.beginPath()
    c.arc(0, 0, 0.62, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  // Soft drop-halo behind Lv 2 & Lv 3 sprites for crisp separation
  if (tier >= 2 && !isDisabled) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const backHalo = c.createRadialGradient(ox, oy - 0.03, 0.04, ox, oy - 0.03, tier >= 3 ? 0.44 : 0.36)
    backHalo.addColorStop(0, tier >= 3 ? (branchColor || colors.money) : accent.primary)
    backHalo.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = tier >= 3 ? 0.24 + 0.1 * pulse : 0.14 + 0.08 * pulse
    c.fillStyle = backHalo
    c.beginPath()
    c.arc(ox, oy - 0.03, tier >= 3 ? 0.44 : 0.36, 0, Math.PI * 2)
    c.fill()
    c.restore()
  }

  if (isDisabled) {
    c.save()
    c.globalAlpha = 0.52
    drawContained(c, sprite, ox, oy, spriteSize)
    c.restore()
  } else {
    drawContained(c, sprite, ox, oy, spriteSize)
  }

  // Tower-specific sprite-matched animation layers (scaling in complexity per level)
  if (!isDisabled) {
    c.save()
    c.translate(ox, oy)
    c.globalCompositeOperation = 'lighter'

    if (type === 'firewall') {
      const sweepSpeed = 1.9 + tier * 0.55
      const sweepA = (timeSec * sweepSpeed + seed) % (Math.PI * 2)
      c.strokeStyle = '#5ce8ff'
      c.lineWidth = 0.028 + tier * 0.006
      c.globalAlpha = 0.38 + 0.18 * pulse
      c.beginPath()
      c.ellipse(0, 0.22, 0.34 + tier * 0.02, 0.13, 0, sweepA, sweepA + 1.1)
      c.stroke()

      if (tier >= 2) {
        // Level 2+ counter-arc + heated flanking ember flares
        c.strokeStyle = '#ff9248'
        c.beginPath()
        c.ellipse(0, 0.22, 0.38, 0.15, 0, -sweepA, -sweepA + 1.1)
        c.stroke()
      }

      const ember = c.createRadialGradient(-0.04, 0.03, 0.01, -0.04, 0.03, 0.16 + tier * 0.025)
      ember.addColorStop(0, 'rgba(255, 224, 110, 0.95)')
      ember.addColorStop(0.5, 'rgba(255, 95, 45, 0.38)')
      ember.addColorStop(1, 'rgba(255, 60, 0, 0)')
      c.globalAlpha = 0.24 + tier * 0.08 + 0.22 * pulse + (flash > 0 ? 0.45 : 0)
      c.fillStyle = ember
      c.beginPath()
      c.arc(-0.04, 0.03, 0.16 + tier * 0.025, 0, Math.PI * 2)
      c.fill()

      if (tier >= 3) {
        // Level 3 apex flame-shield crown sparks
        for (let f = 0; f < 3; f++) {
          const ph = (timeSec * 0.8 + f * 0.33 + seed * 0.1) % 1
          const fx = -0.22 + f * 0.22 + Math.sin(ph * 6.28) * 0.03
          const fy = -0.14 - ph * 0.22
          c.fillStyle = f === 1 ? '#ffe484' : '#ff7b47'
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.78
          c.beginPath()
          c.arc(fx, fy, 0.024, 0, Math.PI * 2)
          c.fill()
        }
      }
    } else if (type === 'antivirus') {
      const scanY = -0.19 + ((timeSec * (0.26 + tier * 0.08) + seed * 0.1) % 1) * 0.34
      c.strokeStyle = '#8ef4ff'
      c.lineWidth = 0.025 + tier * 0.005
      c.globalAlpha = 0.55
      c.beginPath()
      c.moveTo(-0.17, scanY)
      c.lineTo(0.12, scanY - 0.03)
      c.stroke()

      if (tier >= 2) {
        // Level 2+ secondary reverse scan bar
        const scanY2 = 0.15 - ((timeSec * 0.38 + seed * 0.2) % 1) * 0.34
        c.strokeStyle = '#c4f8ff'
        c.lineWidth = 0.02
        c.globalAlpha = 0.45
        c.beginPath()
        c.moveTo(-0.15, scanY2)
        c.lineTo(0.13, scanY2 + 0.02)
        c.stroke()
      }

      const crossGlow = c.createRadialGradient(-0.02, -0.02, 0.01, -0.02, -0.02, 0.15 + tier * 0.025)
      crossGlow.addColorStop(0, 'rgba(180, 250, 255, 0.95)')
      crossGlow.addColorStop(1, 'rgba(0, 175, 255, 0)')
      c.globalAlpha = 0.22 + tier * 0.08 + 0.24 * pulse + (flash > 0 ? 0.5 : 0)
      c.fillStyle = crossGlow
      c.beginPath()
      c.arc(-0.02, -0.02, 0.15 + tier * 0.025, 0, Math.PI * 2)
      c.fill()

      if (tier >= 3) {
        // Level 3 rotating medical signature halo
        const rot = timeSec * 1.8 + seed
        c.strokeStyle = '#9cf5ff'
        c.lineWidth = 0.024
        c.globalAlpha = 0.7
        c.beginPath()
        c.arc(-0.02, -0.02, 0.26, rot, rot + 1.0)
        c.stroke()
        c.beginPath()
        c.arc(-0.02, -0.02, 0.26, rot + Math.PI, rot + Math.PI + 1.0)
        c.stroke()
      }
    } else if (type === 'sandbox') {
      const orbGlow = c.createRadialGradient(0, -0.02, 0.01, 0, -0.02, 0.19 + tier * 0.03)
      orbGlow.addColorStop(0, 'rgba(225, 165, 255, 0.95)')
      orbGlow.addColorStop(0.55, 'rgba(84, 174, 255, 0.45)')
      orbGlow.addColorStop(1, 'rgba(0,0,0,0)')
      c.globalAlpha = 0.30 + tier * 0.10 + 0.22 * pulse + (flash > 0 ? 0.45 : 0)
      c.fillStyle = orbGlow
      c.beginPath()
      c.arc(0, -0.02, 0.19 + tier * 0.03, 0, Math.PI * 2)
      c.fill()

      const sparkCount = tier === 1 ? 2 : tier === 2 ? 4 : 6
      for (let s = 0; s < sparkCount; s++) {
        const a = timeSec * (2.2 + s * 0.35) + s * ((Math.PI * 2) / sparkCount) + seed
        const rOrbit = tier >= 3 ? 0.17 : 0.13
        const sx = Math.cos(a) * rOrbit
        const sy = -0.03 + Math.sin(a * 1.25) * (rOrbit * 0.8)
        c.fillStyle = s % 2 === 0 ? '#d8a6ff' : '#7ae7ff'
        c.globalAlpha = 0.78
        c.beginPath()
        c.arc(sx, sy, 0.02 + tier * 0.003, 0, Math.PI * 2)
        c.fill()
      }

      if (tier >= 3) {
        // Level 3 diagonal electric containment arc across top cube frame
        c.strokeStyle = '#d39bff'
        c.lineWidth = 0.022
        c.globalAlpha = 0.4 + 0.4 * Math.sin(timeSec * 14 + seed)
        c.beginPath()
        c.moveTo(-0.22, -0.20)
        c.lineTo(0, -0.28 + Math.sin(timeSec * 19) * 0.03)
        c.lineTo(0.22, -0.20)
        c.stroke()
      }
    } else if (type === 'ratelimiter') {
      const waveSpeed = 0.65 + tier * 0.25
      for (let w = 0; w < (tier >= 3 ? 2 : 1); w++) {
        const wave = (timeSec * waveSpeed + w * 0.5 + seed * 0.2) % 1
        c.strokeStyle = '#39ff7a'
        c.lineWidth = 0.024 + tier * 0.004
        c.globalAlpha = (1 - wave) * (0.42 + tier * 0.08)
        c.beginPath()
        c.ellipse(0, 0.22, 0.22 + wave * (0.22 + tier * 0.04), 0.09 + wave * 0.11, 0, 0, Math.PI * 2)
        c.stroke()
      }

      const dialAngle = -Math.PI * 0.78 + (0.5 + 0.5 * Math.sin(timeSec * (3.5 + tier * 1.1) + seed)) * Math.PI * 0.9
      const dx = 0.01
      const dy = -0.19
      c.strokeStyle = tier >= 3 ? '#ffd166' : '#73f7ff'
      c.lineWidth = 0.028
      c.globalAlpha = 0.85
      c.beginPath()
      c.moveTo(dx, dy)
      c.lineTo(dx + Math.cos(dialAngle) * (0.10 + tier * 0.015), dy + Math.sin(dialAngle) * 0.08)
      c.stroke()
      c.fillStyle = '#a8ffff'
      c.beginPath()
      c.arc(dx, dy, 0.03, 0, Math.PI * 2)
      c.fill()
    } else if (type === 'ids') {
      const dishX = 0.03
      const dishY = -0.11
      const sweep = timeSec * (2.4 + tier * 0.7) + seed
      c.save()
      c.translate(dishX, dishY)
      c.rotate(-0.42)
      c.scale(1, 0.88)
      c.fillStyle = tier >= 3 ? 'rgba(115, 255, 165, 0.44)' : 'rgba(70, 255, 128, 0.34)'
      c.globalAlpha = 0.75
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 0.21 + tier * 0.02, sweep, sweep + 0.85 + (tier - 1) * 0.15)
      c.closePath()
      c.fill()
      c.strokeStyle = '#b4ffd0'
      c.lineWidth = 0.024
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(
        Math.cos(sweep + 0.85 + (tier - 1) * 0.15) * (0.21 + tier * 0.02),
        Math.sin(sweep + 0.85 + (tier - 1) * 0.15) * (0.21 + tier * 0.02),
      )
      c.stroke()
      c.restore()

      const pingCount = tier >= 2 ? 2 : 1
      for (let p = 0; p < pingCount; p++) {
        const ping = (timeSec * (0.55 + tier * 0.12) + p * 0.5 + seed * 0.15) % 1
        c.strokeStyle = tier >= 3 && p === 1 ? '#ffd166' : '#48ff8a'
        c.lineWidth = 0.024
        c.globalAlpha = (1 - ping) * 0.5
        c.beginPath()
        c.arc(dishX, dishY, 0.11 + ping * (0.32 + tier * 0.05), 0, Math.PI * 2)
        c.stroke()
      }
    } else if (type === 'honeypot') {
      const moteCount = tier === 1 ? 3 : tier === 2 ? 5 : 7
      for (let m = 0; m < moteCount; m++) {
        const phase = (timeSec * (0.5 + tier * 0.1) + m / moteCount + seed * 0.1) % 1
        const mx = Math.sin(phase * 6.28 + m * 1.4) * (0.09 + tier * 0.02)
        const my = -0.14 - phase * (0.20 + tier * 0.05)
        c.fillStyle = m % 2 === 0 ? '#ffe078' : '#ffb224'
        c.globalAlpha = Math.sin(phase * Math.PI) * 0.88
        c.beginPath()
        c.arc(mx, my, 0.022 + tier * 0.003, 0, Math.PI * 2)
        c.fill()
      }
      c.strokeStyle = '#ffc94a'
      c.lineWidth = 0.024 + tier * 0.004
      c.globalAlpha = 0.22 + tier * 0.08 + 0.18 * pulse
      c.beginPath()
      c.ellipse(0, 0.22, 0.36 + tier * 0.02, 0.14, 0, 0, Math.PI * 2)
      c.stroke()
    } else if (type === 'patchserver') {
      const ledCount = tier >= 2 ? 5 : 4
      for (let led = 0; led < ledCount; led++) {
        const blink = Math.sin(timeSec * (4.8 + led * 1.4 + tier) + seed + led) > 0
        c.fillStyle = led === 0 && blink ? '#ffd166' : '#56e6ff'
        c.globalAlpha = blink ? 0.85 : 0.2
        c.fillRect(-0.21, -0.14 + led * 0.072, 0.085, 0.024)
      }
      const gx = 0.16
      const gy = 0.10
      const ga = timeSec * (1.7 + tier * 0.65) + seed
      c.strokeStyle = tier >= 3 ? '#ffd166' : '#6ce8ff'
      c.lineWidth = 0.024 + tier * 0.004
      c.globalAlpha = 0.62
      c.beginPath()
      c.arc(gx, gy, 0.10 + tier * 0.015, ga, ga + 1.2)
      c.stroke()
      c.beginPath()
      c.arc(gx, gy, 0.10 + tier * 0.015, ga + Math.PI, ga + Math.PI + 1.2)
      c.stroke()

      if (tier >= 2) {
        // Rising telemetry patch-sync packets from server top
        for (let p = 0; p < tier; p++) {
          const ph = (timeSec * 0.65 + p * 0.35 + seed * 0.1) % 1
          c.fillStyle = p % 2 === 0 ? '#7ae7ff' : '#ffd166'
          c.globalAlpha = Math.sin(ph * Math.PI) * 0.8
          c.fillRect(-0.04 + p * 0.05, -0.27 - ph * 0.18, 0.03, 0.03)
        }
      }
    } else if (type === 'vault') {
      const lockGlow = c.createRadialGradient(-0.10, -0.02, 0.01, -0.10, -0.02, 0.17 + tier * 0.03)
      lockGlow.addColorStop(0, 'rgba(255, 224, 102, 0.95)')
      lockGlow.addColorStop(1, 'rgba(255, 175, 40, 0)')
      c.globalAlpha = 0.28 + tier * 0.10 + 0.24 * pulse
      c.fillStyle = lockGlow
      c.beginPath()
      c.arc(-0.10, -0.02, 0.17 + tier * 0.03, 0, Math.PI * 2)
      c.fill()

      const ward = (timeSec * (0.45 + tier * 0.15) + seed * 0.1) % 1
      c.strokeStyle = tier >= 3 ? '#73e2d2' : '#ffd166'
      c.lineWidth = 0.024 + tier * 0.005
      c.globalAlpha = (1 - ward) * (0.42 + tier * 0.1)
      c.beginPath()
      c.ellipse(0, 0.19, 0.29 + ward * (0.18 + tier * 0.03), 0.12 + ward * 0.08, 0, 0, Math.PI * 2)
      c.stroke()
    } else if (type === 'hunter') {
      const eyeX = -0.05
      const eyeY = -0.06
      const eyeGlow = c.createRadialGradient(eyeX, eyeY, 0.01, eyeX, eyeY, 0.15 + tier * 0.025)
      eyeGlow.addColorStop(0, 'rgba(255, 240, 150, 0.95)')
      eyeGlow.addColorStop(0.45, 'rgba(255, 50, 50, 0.65)')
      eyeGlow.addColorStop(1, 'rgba(255, 0, 0, 0)')
      c.globalAlpha = 0.36 + tier * 0.1 + 0.22 * pulse + (flash > 0 ? 0.5 : 0)
      c.fillStyle = eyeGlow
      c.beginPath()
      c.arc(eyeX, eyeY, 0.15 + tier * 0.025, 0, Math.PI * 2)
      c.fill()

      const rot = timeSec * (1.3 + tier * 0.5) + seed
      c.strokeStyle = tier >= 3 ? '#ffd166' : '#ff6961'
      c.lineWidth = 0.024
      c.globalAlpha = 0.72
      c.beginPath()
      c.arc(eyeX, eyeY, 0.11 + tier * 0.01, rot, rot + 0.9)
      c.stroke()

      if (tier >= 2) {
        // Subtle targeting laser glint aligned to current aim angle
        c.save()
        c.rotate(angle)
        c.strokeStyle = 'rgba(255, 72, 72, 0.42)'
        c.lineWidth = tier >= 3 ? 0.022 : 0.016
        c.beginPath()
        c.moveTo(0.20, 0)
        c.lineTo(tier >= 3 ? 0.62 : 0.45, 0)
        c.stroke()
        c.restore()
      }
    } else if (type === 'forensics') {
      const waveCount = tier >= 3 ? 2 : 1
      for (let w = 0; w < waveCount; w++) {
        const ph = (timeSec * (0.68 + tier * 0.16) + w * 0.5 + seed * 0.12) % 1
        c.strokeStyle = w === 1 && tier >= 3 ? '#ffd166' : '#5ce8ff'
        c.lineWidth = 0.024 + tier * 0.004
        c.globalAlpha = (1 - ph) * (0.55 + tier * 0.08)
        c.beginPath()
        c.ellipse(0, -0.14, 0.12 + ph * (0.3 + tier * 0.05), 0.06 + ph * 0.11, 0, 0, Math.PI * 2)
        c.stroke()
      }
      const prismGlow = c.createRadialGradient(0, -0.15, 0.01, 0, -0.15, 0.18 + tier * 0.03)
      prismGlow.addColorStop(0, tier >= 3 ? 'rgba(255, 240, 175, 0.95)' : 'rgba(130, 245, 255, 0.95)')
      prismGlow.addColorStop(0.6, 'rgba(60, 210, 255, 0.42)')
      prismGlow.addColorStop(1, 'rgba(0,0,0,0)')
      c.globalAlpha = 0.34 + tier * 0.1 + 0.24 * pulse
      c.fillStyle = prismGlow
      c.beginPath()
      c.arc(0, -0.15, 0.18 + tier * 0.03, 0, Math.PI * 2)
      c.fill()
    }

    // Level 3 orbiting apex sentinel nodes (3 nodes if specialized, 2 if unbranched Lv 3)
    if (tier >= 3) {
      const nodeCount = branch ? 3 : 2
      const orbitRot = timeSec * 1.9 + seed
      for (let n = 0; n < nodeCount; n++) {
        const na = orbitRot + (n * Math.PI * 2) / nodeCount
        const nx = Math.cos(na) * 0.38
        const ny = Math.sin(na) * 0.26 - 0.05
        c.fillStyle = branchColor || colors.money
        c.globalAlpha = 0.9
        c.beginPath()
        c.arc(nx, ny, 0.034, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.arc(nx, ny, 0.015, 0, Math.PI * 2)
        c.fill()
      }
    }

    // Muzzle / weapon discharge burst aligned to tower aim angle (scales with level)
    if (flash > 0) {
      const fNorm = Math.min(1, flash / 0.08)
      const tierScale = 0.85 + tier * 0.28
      c.save()
      c.rotate(angle)
      if (type === 'hunter') {
        c.strokeStyle = tier >= 3 ? '#ffd166' : '#ff5454'
        c.lineWidth = 0.06 * fNorm * tierScale
        c.globalAlpha = 0.95 * fNorm
        c.beginPath()
        c.moveTo(0.16, 0)
        c.lineTo(0.55 + tier * 0.14, 0)
        c.stroke()
        c.fillStyle = '#fff3b0'
        c.beginPath()
        c.arc(0.32, 0, 0.095 * fNorm * tierScale, 0, Math.PI * 2)
        c.fill()
      } else if (type === 'sandbox') {
        c.strokeStyle = tier >= 3 ? '#7ae7ff' : '#b978ff'
        c.lineWidth = 0.05 * fNorm * tierScale
        c.globalAlpha = 0.9 * fNorm
        c.beginPath()
        c.arc(0.28, 0, 0.17 * tierScale * (1.2 - fNorm * 0.4), -0.9, 0.9)
        c.stroke()
      } else {
        const muzzle = c.createRadialGradient(0.33, 0, 0.01, 0.33, 0, 0.2 * tierScale)
        muzzle.addColorStop(0, '#ffffff')
        muzzle.addColorStop(0.45, accent.primary)
        muzzle.addColorStop(1, 'rgba(0,0,0,0)')
        c.globalAlpha = fNorm
        c.fillStyle = muzzle
        c.beginPath()
        c.arc(0.33, 0, 0.2 * tierScale, 0, Math.PI * 2)
        c.fill()
      }
      c.restore()
    }
    c.restore()
  }

  // Upgrade ascension ring ripple
  if (upNorm > 0) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const prog = 1 - upNorm
    c.strokeStyle = colors.money
    c.lineWidth = 0.045 * upNorm
    c.globalAlpha = upNorm
    c.beginPath()
    c.arc(0, 0, 0.25 + prog * 0.65, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }

  // Disabled electrical interference arcs (from Phishing kit)
  if (isDisabled) {
    c.save()
    c.strokeStyle = colors.threat
    c.lineWidth = 0.032
    const j = Math.sin(timeSec * 24 + seed) * 0.04
    c.beginPath()
    c.moveTo(-0.26, -0.22 + j)
    c.lineTo(-0.04, -0.02 - j)
    c.lineTo(0.08, -0.14 + j)
    c.lineTo(0.26, 0.14 - j)
    c.stroke()
    c.restore()
  }

  // High-contrast Level badge tray + specialty α / β emblem
  if (lvl > 0) {
    const trayW = 0.14 + lvl * 0.12
    c.fillStyle = 'rgba(7, 13, 24, 0.92)'
    c.strokeStyle = tier >= 3 ? (branchColor || colors.money) : tier === 2 ? colors.def : 'rgba(170, 184, 202, 0.45)'
    c.lineWidth = 0.02
    roundedRectPath(c, -trayW / 2, 0.33, trayW, 0.115, 0.055)
    c.fill()
    c.stroke()

    c.fillStyle = tier >= 3 ? (branchColor || colors.money) : tier === 2 ? colors.def : colors.money
    for (let i = 0; i < lvl; i++) {
      const px = -((lvl - 1) * 0.11) / 2 + i * 0.11
      if (tier >= 3) {
        // Diamond pips for Level 3
        c.beginPath()
        c.moveTo(px, 0.352)
        c.lineTo(px + 0.036, 0.388)
        c.lineTo(px, 0.424)
        c.lineTo(px - 0.036, 0.388)
        c.closePath()
        c.fill()
      } else {
        c.beginPath()
        c.arc(px, 0.388, tier === 2 ? 0.034 : 0.028, 0, Math.PI * 2)
        c.fill()
      }
    }

    if (branch) {
      c.save()
      c.fillStyle = '#070d18'
      c.strokeStyle = branch === 'alpha' ? colors.def : colors.core
      c.lineWidth = 0.024
      c.beginPath()
      c.arc(0.32, -0.32, 0.095, 0, Math.PI * 2)
      c.fill()
      c.stroke()

      c.translate(0.32, -0.315)
      c.scale(1 / 64, 1 / 64)
      c.font = '700 8px "JetBrains Mono", monospace'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = branch === 'alpha' ? colors.def : colors.core
      c.fillText(branch === 'alpha' ? 'α' : 'β', 0, 0)
      c.restore()
    }
  }

  c.restore()
  return true
}

export function drawCoreSpriteAnimated(
  c: CanvasRenderingContext2D,
  opts: DrawCoreAnimatedOptions,
): void {
  const { img, cx, cy, timeSec, coreFlash, integrityRatio, colors } = opts
  const flash = coreFlash > 0
  const low = integrityRatio <= 0.35
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * (low ? 5.2 : 2.6))

  c.save()
  c.fillStyle = flash ? 'rgba(92, 18, 30, 0.88)' : 'rgba(15, 20, 44, 0.85)'
  c.strokeStyle = flash ? colors.threat : low ? '#ff9f5c' : colors.core
  c.lineWidth = 0.052
  roundedRectPath(c, cx - 0.45, cy - 0.45, 0.9, 0.9, 0.14)
  c.fill()
  c.stroke()

  c.save()
  c.globalCompositeOperation = 'lighter'
  const rot = timeSec * 1.15
  c.strokeStyle = flash || low ? colors.threat : colors.core
  c.lineWidth = 0.026
  c.globalAlpha = 0.35 + 0.25 * pulse
  c.beginPath()
  c.arc(cx, cy, 0.41, rot, rot + 1.8)
  c.stroke()
  c.beginPath()
  c.arc(cx, cy, 0.41, rot + Math.PI, rot + Math.PI + 1.8)
  c.stroke()
  c.restore()

  if (img) {
    drawContained(c, img, cx, cy - 0.02, 0.86)

    c.save()
    c.globalCompositeOperation = 'lighter'
    const scanOffset = ((timeSec * 0.45) % 1) * 0.16
    c.fillStyle = flash ? 'rgba(255, 90, 90, 0.45)' : 'rgba(90, 210, 255, 0.28)'
    c.fillRect(cx - 0.08, cy - 0.28 + scanOffset, 0.22, 0.032)

    const ventGlow = c.createRadialGradient(cx + 0.27, cy + 0.04, 0.01, cx + 0.27, cy + 0.04, 0.15)
    ventGlow.addColorStop(0, flash ? 'rgba(255, 110, 110, 0.85)' : 'rgba(92, 232, 255, 0.75)')
    ventGlow.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = 0.3 + 0.25 * pulse
    c.fillStyle = ventGlow
    c.beginPath()
    c.arc(cx + 0.27, cy + 0.04, 0.15, 0, Math.PI * 2)
    c.fill()
    c.restore()

    if (flash) {
      c.save()
      c.globalAlpha = Math.min(0.45, coreFlash * 0.9)
      c.fillStyle = colors.threat
      roundedRectPath(c, cx - 0.45, cy - 0.45, 0.9, 0.9, 0.14)
      c.fill()
      c.restore()
    }
  }
  c.restore()
}

const SHOT_PALETTE: Record<string, { core: string; trail: string }> = {
  firewall: { core: '#ffe89e', trail: '#ff7b47' },
  antivirus: { core: '#ffffff', trail: '#5ad8ff' },
  sandbox: { core: '#f2c9ff', trail: '#a56eff' },
  hunter: { core: '#fff1a8', trail: '#ff4242' },
}

export function drawAnimatedProjectile(
  c: CanvasRenderingContext2D,
  pr: AnimatedProjectileLike,
  timeSec: number,
  fallbackColor: string,
): void {
  const pal = SHOT_PALETTE[pr.kind] || { core: '#ffffff', trail: fallbackColor }
  const ang = Math.atan2(pr.ty - pr.y, pr.tx - pr.x)
  const pwr = Math.max(1, Math.min(2.6, pr.powerScale || 1))
  const scale = 0.88 + (pwr - 1) * 0.22
  const spec = getProjectileSpriteSpec(pr.kind, pwr)
  const sprite = spec ? getLoadedSprite(spec.url) : null

  c.save()
  c.translate(pr.x, pr.y)
  c.rotate(ang)

  if (sprite && spec) {
    const nw = sprite.naturalWidth || 1
    const nh = sprite.naturalHeight || 1
    const aspect = nh / nw
    const targetW = spec.lengthCells * (0.94 + Math.min(0.32, (pwr - 1) * 0.14))
    const targetH = targetW * aspect

    // Subtle glowing wake aligned strictly behind travel direction (-X)
    c.save()
    c.globalCompositeOperation = 'lighter'
    if (spec.isOrb) {
      const pulse = 1 + 0.12 * Math.sin(timeSec * 22)
      const orbGlow = c.createRadialGradient(0, 0, 0.02, 0, 0, targetW * 0.85 * pulse)
      orbGlow.addColorStop(0, pal.core)
      orbGlow.addColorStop(0.5, pal.trail)
      orbGlow.addColorStop(1, 'rgba(0,0,0,0)')
      c.globalAlpha = 0.55
      c.fillStyle = orbGlow
      c.beginPath()
      c.arc(0, 0, targetW * 0.85 * pulse, 0, Math.PI * 2)
      c.fill()
    } else {
      const trailLen = targetW * 0.9
      const trailGrad = c.createLinearGradient(-trailLen, 0, targetW * 0.18, 0)
      trailGrad.addColorStop(0, 'rgba(0,0,0,0)')
      trailGrad.addColorStop(0.55, pal.trail)
      trailGrad.addColorStop(1, pal.core)
      c.globalAlpha = 0.52
      c.strokeStyle = trailGrad
      c.lineWidth = Math.max(0.055, targetH * 0.55)
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(-trailLen, 0)
      c.lineTo(targetW * 0.12, 0)
      c.stroke()
    }
    c.restore()

    // Rotate sprite so its tip/warhead aligns strictly with the tower attack vector
    c.save()
    if (spec.isOrb) {
      c.rotate(timeSec * 6.2)
      c.drawImage(sprite, -targetW / 2, -targetH / 2, targetW, targetH)
    } else {
      c.rotate(spec.rotationOffsetRad)
      const isFlipped = Math.abs(spec.rotationOffsetRad) > Math.PI * 0.5
      const drawX = isFlipped
        ? -targetW * (0.5 + spec.noseLead)
        : -targetW * (0.5 - spec.noseLead)
      c.drawImage(sprite, drawX, -targetH / 2, targetW, targetH)
    }
    c.restore()
  } else {
    c.globalCompositeOperation = 'lighter'
    if (pr.splash) {
      const r = (0.092 + 0.015 * Math.sin(timeSec * 24)) * scale
      const grad = c.createRadialGradient(0, 0, 0.01, 0, 0, r * 2.3)
      grad.addColorStop(0, pal.core)
      grad.addColorStop(0.5, pal.trail)
      grad.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = grad
      c.beginPath()
      c.arc(0, 0, r * 2.3, 0, Math.PI * 2)
      c.fill()

      c.strokeStyle = '#ffffff'
      c.lineWidth = 0.022
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    } else {
      const baseLen = pr.kind === 'hunter' ? 0.34 : pr.kind === 'antivirus' ? 0.28 : 0.2
      const len = baseLen * scale
      const trailGrad = c.createLinearGradient(-len, 0, 0.06, 0)
      trailGrad.addColorStop(0, 'rgba(0,0,0,0)')
      trailGrad.addColorStop(0.6, pal.trail)
      trailGrad.addColorStop(1, pal.core)
      c.strokeStyle = trailGrad
      c.lineWidth = (pr.kind === 'antivirus' ? 0.078 : 0.058) * scale
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(-len, 0)
      c.lineTo(0.03, 0)
      c.stroke()

      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(0.03, 0, (pr.kind === 'antivirus' ? 0.052 : 0.04) * scale, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
}

export function drawSpriteBurst(c: CanvasRenderingContext2D, p: SpriteBurstLike): void {
  const img = getLoadedSprite(BURST_FX_URLS[p.fxKind])
  const t = 1 - Math.max(0, Math.min(1, p.life / p.max))
  const alpha = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 0.8)
  const scale = 0.55 + Math.sin(t * Math.PI * 0.5) * 0.72
  const sz = p.size * scale

  c.save()
  c.translate(p.x, p.y)
  if (p.rot) c.rotate(p.rot)
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = alpha * 0.94
  if (img) {
    drawContained(c, img, 0, 0, sz)
  } else {
    c.strokeStyle = p.fxKind.startsWith('frost') ? '#73e2d2' : p.fxKind.startsWith('arcane') ? '#d884ff' : '#ff9b47'
    c.lineWidth = 0.045
    c.beginPath()
    c.arc(0, 0, sz * 0.42, 0, Math.PI * 2)
    c.stroke()
  }
  c.restore()
}

export interface CyberBattlefieldGridOptions {
  cols: number
  rows: number
  coreCell: readonly [number, number]
  timeSec: number
  bgColor: string
  gridColor: string
  defColor: string
  coreColor: string
}

export function drawCyberBattlefieldGrid(
  c: CanvasRenderingContext2D,
  opts: CyberBattlefieldGridOptions,
): void {
  const { cols, rows, coreCell, timeSec } = opts
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 1.4)

  c.save()

  // 1. Deep SOC obsidian-navy ambient field gradient
  const bgGrad = c.createRadialGradient(
    cols * 0.5,
    rows * 0.48,
    Math.min(cols, rows) * 0.14,
    cols * 0.5,
    rows * 0.5,
    Math.hypot(cols, rows) * 0.62,
  )
  bgGrad.addColorStop(0, '#0a182d')
  bgGrad.addColorStop(0.55, '#071222')
  bgGrad.addColorStop(1, '#040a14')
  c.fillStyle = bgGrad
  c.fillRect(0, 0, cols, rows)

  // 2. Soft ambient telemetry glow radiating around the Core sector
  const coreX = coreCell[0] + 0.5
  const coreY = coreCell[1] + 0.5
  const coreAura = c.createRadialGradient(coreX, coreY, 0.25, coreX, coreY, 3.6)
  coreAura.addColorStop(0, `rgba(110, 152, 255, ${0.14 + 0.04 * pulse})`)
  coreAura.addColorStop(0.45, 'rgba(32, 168, 232, 0.06)')
  coreAura.addColorStop(1, 'rgba(0, 0, 0, 0)')
  c.fillStyle = coreAura
  c.beginPath()
  c.arc(coreX, coreY, 3.6, 0, Math.PI * 2)
  c.fill()

  // 3. Subtle alternating build-zone checkerboard & micro node dots (whisper-quiet contrast)
  c.fillStyle = 'rgba(38, 134, 206, 0.032)'
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      if ((col + row) % 2 === 0) {
        c.fillRect(col + 0.04, row + 0.04, 0.92, 0.92)
      }
    }
  }

  c.fillStyle = 'rgba(72, 198, 255, 0.095)'
  for (let col = 0; col < cols; col++) {
    for (let row = 0; row < rows; row++) {
      c.fillRect(col + 0.482, row + 0.482, 0.036, 0.036)
    }
  }

  // 4. Primary 1x1 cell grid hairlines
  c.strokeStyle = 'rgba(40, 134, 198, 0.24)'
  c.lineWidth = 0.018
  c.beginPath()
  for (let i = 0; i <= cols; i++) {
    c.moveTo(i, 0)
    c.lineTo(i, rows)
  }
  for (let j = 0; j <= rows; j++) {
    c.moveTo(0, j)
    c.lineTo(cols, j)
  }
  c.stroke()

  // 5. Major 4x4 tactical sector dividers
  c.strokeStyle = 'rgba(54, 196, 255, 0.22)'
  c.lineWidth = 0.026
  c.beginPath()
  for (let i = 4; i < cols; i += 4) {
    c.moveTo(i, 0)
    c.lineTo(i, rows)
  }
  for (let j = 4; j < rows; j += 4) {
    c.moveTo(0, j)
    c.lineTo(cols, j)
  }
  c.stroke()

  // 6. Luminous + calibration crosshairs at 4x4 intersections
  c.strokeStyle = `rgba(98, 232, 255, ${0.32 + 0.1 * pulse})`
  c.lineWidth = 0.024
  const arm = 0.11
  c.beginPath()
  for (let i = 4; i < cols; i += 4) {
    for (let j = 4; j < rows; j += 4) {
      c.moveTo(i - arm, j)
      c.lineTo(i + arm, j)
      c.moveTo(i, j - arm)
      c.lineTo(i, j + arm)
    }
  }
  c.stroke()

  // 7. Outer perimeter calibration ticks & corner targeting brackets
  c.strokeStyle = 'rgba(64, 212, 255, 0.26)'
  c.lineWidth = 0.02
  c.beginPath()
  for (let i = 1; i < cols; i++) {
    c.moveTo(i, 0)
    c.lineTo(i, 0.09)
    c.moveTo(i, rows)
    c.lineTo(i, rows - 0.09)
  }
  for (let j = 1; j < rows; j++) {
    c.moveTo(0, j)
    c.lineTo(0.09, j)
    c.moveTo(cols, j)
    c.lineTo(cols - 0.09, j)
  }
  c.stroke()

  // Crisp glowing corner L-brackets framing the active battlefield
  const m = 0.1
  const bl = 0.45
  c.strokeStyle = 'rgba(46, 234, 255, 0.56)'
  c.lineWidth = 0.036
  c.beginPath()
  c.moveTo(m, m + bl); c.lineTo(m, m); c.lineTo(m + bl, m)
  c.moveTo(cols - m - bl, m); c.lineTo(cols - m, m); c.lineTo(cols - m, m + bl)
  c.moveTo(m, rows - m - bl); c.lineTo(m, rows - m); c.lineTo(m + bl, rows - m)
  c.moveTo(cols - m - bl, rows - m); c.lineTo(cols - m, rows - m); c.lineTo(cols - m, rows - m - bl)
  c.stroke()

  c.restore()
}

export function drawCyberPathway(c: CanvasRenderingContext2D, opts: CyberPathwayOptions): void {
  const { routes, timeSec, activeEnemies } = opts
  const flowSpeed = activeEnemies > 0 ? 2.15 : 1.1
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * (activeEnemies > 0 ? 4.2 : 2.1))

  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'

  for (let routeIndex = 0; routeIndex < routes.length; routeIndex++) {
    const waypoints = routes[routeIndex].waypoints
    if (waypoints.length < 2) continue

    const tracePolyline = () => {
      c.beginPath()
      for (let i = 0; i < waypoints.length; i++) {
        if (i === 0) c.moveTo(waypoints[i][0], waypoints[i][1])
        else c.lineTo(waypoints[i][0], waypoints[i][1])
      }
    }

    // 1. Deep obsidian outer trench bed
    tracePolyline()
    c.strokeStyle = '#07111e'
    c.lineWidth = 0.96
    c.stroke()

    // 2. Crisp cyber circuit rail bezel
    tracePolyline()
    c.strokeStyle = activeEnemies > 0 ? 'rgba(68, 212, 255, 0.34)' : 'rgba(56, 152, 206, 0.25)'
    c.lineWidth = 0.84
    c.stroke()

    // 3. Recessed PCB conduit track fill
    tracePolyline()
    c.strokeStyle = '#122238'
    c.lineWidth = 0.72
    c.stroke()

    // 4. Twin cybernetic inner sub-traces (dashed low-glow hardware lanes)
    tracePolyline()
    c.strokeStyle = 'rgba(115, 226, 210, 0.14)'
    c.lineWidth = 0.34
    c.setLineDash([0.32, 0.22])
    c.lineDashOffset = -timeSec * flowSpeed * 0.55
    c.stroke()
    c.setLineDash([])

    // 5. Electric centerline conduit trace
    tracePolyline()
    c.strokeStyle = activeEnemies > 0
      ? `rgba(88, 232, 255, ${0.26 + 0.14 * pulse})`
      : 'rgba(88, 210, 240, 0.22)'
    c.lineWidth = 0.036
    c.stroke()

    // 6. PCB corner via junctions + subtle outer circuit spurs at each turn
    for (let wi = 1; wi < waypoints.length - 1; wi++) {
      const [vx, vy] = waypoints[wi]
      c.save()
      c.fillStyle = '#0a182b'
      c.strokeStyle = 'rgba(92, 225, 255, 0.42)'
      c.lineWidth = 0.025
      regularPolygonPath(c, vx, vy, 0.19, 8, Math.PI / 8)
      c.fill()
      c.stroke()

      c.fillStyle = activeEnemies > 0 ? '#6ef3ff' : '#3fb5d8'
      c.globalAlpha = 0.55 + 0.35 * pulse
      c.beginPath()
      c.arc(vx, vy, 0.055, 0, Math.PI * 2)
      c.fill()
      c.restore()
    }

    // 7. Directional cyber data packets & glowing chevrons gliding toward the Core
    let totalLen = 0
    const segs: { x0: number; y0: number; dx: number; dy: number; len: number; start: number }[] = []
    for (let wi = 0; wi < waypoints.length - 1; wi++) {
      const x0 = waypoints[wi][0]
      const y0 = waypoints[wi][1]
      const dx = waypoints[wi + 1][0] - x0
      const dy = waypoints[wi + 1][1] - y0
      const len = Math.hypot(dx, dy)
      if (len > 0) {
        segs.push({ x0, y0, dx: dx / len, dy: dy / len, len, start: totalLen })
        totalLen += len
      }
    }

    if (totalLen > 0) {
      const spacing = 1.65
      const offset = (timeSec * flowSpeed) % spacing
      c.save()
      c.globalCompositeOperation = 'lighter'
      for (let d = offset; d < totalLen - 0.2; d += spacing) {
        let seg = segs[segs.length - 1]
        for (let s = 0; s < segs.length; s++) {
          if (d <= segs[s].start + segs[s].len) {
            seg = segs[s]
            break
          }
        }
        const local = d - seg.start
        const px = seg.x0 + seg.dx * local
        const py = seg.y0 + seg.dy * local
        const ang = Math.atan2(seg.dy, seg.dx)

        c.save()
        c.translate(px, py)
        c.rotate(ang)

        // Glowing trailing micro-packet streak
        const grad = c.createLinearGradient(-0.28, 0, 0.08, 0)
        grad.addColorStop(0, 'rgba(0,0,0,0)')
        grad.addColorStop(0.65, activeEnemies > 0 ? 'rgba(255, 118, 128, 0.45)' : 'rgba(82, 232, 255, 0.35)')
        grad.addColorStop(1, activeEnemies > 0 ? 'rgba(255, 224, 150, 0.85)' : 'rgba(155, 248, 255, 0.85)')
        c.strokeStyle = grad
        c.lineWidth = 0.055
        c.beginPath()
        c.moveTo(-0.28, 0)
        c.lineTo(0.05, 0)
        c.stroke()

        // Crisp directional cyber chevron
        c.strokeStyle = activeEnemies > 0 ? 'rgba(255, 214, 130, 0.85)' : 'rgba(130, 245, 255, 0.78)'
        c.lineWidth = 0.032
        c.beginPath()
        c.moveTo(-0.07, -0.09)
        c.lineTo(0.06, 0)
        c.lineTo(-0.07, 0.09)
        c.stroke()
        c.restore()
      }
      c.restore()
    }

    // 8. Internet Breach Entry Portal at route start
    const [ex, ey] = waypoints[0]
    const portalX = Math.max(0.36, ex)
    const portalY = ey
    c.save()
    c.globalCompositeOperation = 'lighter'
    const portalGrad = c.createRadialGradient(portalX, portalY, 0.02, portalX, portalY, 0.46)
    portalGrad.addColorStop(0, activeEnemies > 0 ? 'rgba(255, 92, 116, 0.75)' : 'rgba(255, 110, 128, 0.48)')
    portalGrad.addColorStop(0.55, 'rgba(87, 232, 255, 0.24)')
    portalGrad.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = portalGrad
    c.beginPath()
    c.arc(portalX, portalY, 0.46, 0, Math.PI * 2)
    c.fill()

    const rot = timeSec * 1.9 + routeIndex * 1.2
    c.strokeStyle = activeEnemies > 0 ? '#ff6b7c' : '#57e8ff'
    c.lineWidth = 0.03
    c.globalAlpha = 0.72
    c.beginPath()
    c.arc(portalX, portalY, 0.28, rot, rot + 1.5)
    c.stroke()
    c.beginPath()
    c.arc(portalX, portalY, 0.28, rot + Math.PI, rot + Math.PI + 1.5)
    c.stroke()
    c.restore()
  }

  c.restore()
}

const ENEMY_SPRITE_SIZE: Record<string, number> = {
  wormling: 0.40,
  botnet: 0.46,
  ddos: 0.60,
  phish: 0.60,
  zeroday: 0.62,
  phishingkit: 0.64,
  insider: 0.68,
  worm: 0.70,
  malware: 0.72,
  rootkit: 0.76,
  herder: 0.96,
  apt: 0.98,
  ransomware: 1.00,
}

export function drawDetailedEnemy(
  c: CanvasRenderingContext2D,
  e: DetailedEnemyLike,
  timeSec: number,
  col: string,
  bgCol: string,
): void {
  const ghost = Boolean(e.stealth && !e.revealed)
  const hit = (e.hitFlash || 0) > 0
  const seed = (e.id || 1) * 1.37
  const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5 + seed)
  const liveAnim = timeSec > 0
  const dirLen = Math.hypot(e.dirX || 0, e.dirY || 0)
  const dirX = dirLen > 0.001 ? (e.dirX || 0) / dirLen : 1
  const dirY = dirLen > 0.001 ? (e.dirY || 0) / dirLen : 0

  c.save()
  c.translate(e.x, e.y)

  if (!ghost) {
    if ((e.slow || 1) < 0.99) {
      c.save()
      c.strokeStyle = '#39ff7a'
      c.lineWidth = 0.025
      c.globalAlpha = 0.58
      c.setLineDash([0.07, 0.06])
      c.lineDashOffset = -timeSec * 0.45
      c.beginPath()
      c.arc(0, 0, 0.30, 0, Math.PI * 2)
      c.stroke()
      c.restore()
    }
    if ((e.vuln || 1) > 1.01) {
      c.save()
      c.strokeStyle = '#ffd166'
      c.lineWidth = 0.026
      c.globalAlpha = 0.78
      const a = timeSec * 1.9
      c.beginPath()
      for (let i = 0; i < 4; i++) {
        const ang = a + (i * Math.PI) / 2
        c.moveTo(Math.cos(ang) * 0.24, Math.sin(ang) * 0.24)
        c.lineTo(Math.cos(ang) * 0.36, Math.sin(ang) * 0.36)
      }
      c.stroke()
      c.restore()
    }
  }

  c.globalAlpha = ghost ? 0.16 : 1
  const mainFill = hit ? '#ffffff' : col

  // Cyber pathway ground slipstream wake (connects enemies visually to the data highway)
  if (!ghost && liveAnim && dirLen > 0.001) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const wakeLen = e.type === 'phish' || e.type === 'worm' ? 0.46 : 0.32
    const wakeGrad = c.createLinearGradient(0, 0.06, -dirX * wakeLen, 0.06 - dirY * wakeLen)
    wakeGrad.addColorStop(0, col)
    wakeGrad.addColorStop(1, 'rgba(0,0,0,0)')
    c.globalAlpha = 0.34 + 0.16 * pulse
    c.strokeStyle = wakeGrad
    c.lineWidth = e.type === 'ransomware' || e.type === 'herder' || e.type === 'apt' ? 0.16 : 0.09
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(0, 0.06)
    c.lineTo(-dirX * wakeLen, 0.06 - dirY * wakeLen)
    c.stroke()
    c.restore()
  }

  if (!ghost) {
    c.fillStyle = 'rgba(0, 0, 0, 0.4)'
    c.beginPath()
    c.ellipse(0, 0.17, 0.23, 0.1, 0, 0, Math.PI * 2)
    c.fill()
  }

  c.lineJoin = 'round'
  c.lineCap = 'round'

  const hpRatio = e.maxHp > 0 ? e.hp / e.maxHp : 1
  let useAlternateMode = false
  if (e.type === 'zeroday') {
    useAlternateMode = ghost
  } else if (e.type === 'malware' || e.type === 'ransomware') {
    useAlternateMode = hpRatio <= 0.5
  } else if (e.type === 'phish') {
    useAlternateMode = liveAnim ? Math.sin(timeSec * 6.5 + seed) > -0.15 : true
  } else if (e.type === 'botnet') {
    useAlternateMode = liveAnim && Math.sin(timeSec * 7.2 + seed) > 0.25
  }

  const enemySprite = getLoadedSprite(
    getEnemySpriteUrl(e.type, useAlternateMode) || getEnemySpriteUrl(e.type, false),
  )
  if (enemySprite) {
    const baseSize = ENEMY_SPRITE_SIZE[e.type] || 0.62
    const isBoss = e.type === 'ransomware' || e.type === 'herder' || e.type === 'apt'
    const isEnraged = e.type === 'ransomware' && useAlternateMode
    const bobSpeed = isEnraged ? 5.2 : isBoss ? 3.2 : e.type === 'phish' ? 7.4 : e.type === 'ddos' ? 9.5 : 5.4
    const bobAmp = e.type === 'zeroday' ? 0.036 : e.type === 'phish' ? 0.028 : e.type === 'ddos' ? 0.032 : 0.022
    const bobY = liveAnim ? Math.sin(timeSec * bobSpeed + seed) * bobAmp : 0
    const bobX = liveAnim && e.type === 'ddos' ? Math.cos(timeSec * 11.2 + seed) * 0.025 : 0
    const breath = liveAnim ? 1 + Math.sin(timeSec * (isEnraged ? 6.5 : 4.8) + seed) * (isEnraged ? 0.06 : 0.04) : 1
    const rot = liveAnim
      ? isBoss
        ? Math.sin(timeSec * (isEnraged ? 3.4 : 1.9) + seed) * (isEnraged ? 0.1 : 0.05)
        : e.type === 'phish' || e.type === 'worm'
          ? Math.sin(timeSec * 7.5 + seed) * 0.08
          : e.type === 'ddos'
            ? Math.sin(timeSec * 12 + seed) * 0.14
            : 0
      : 0

    if (e.type === 'zeroday' && ghost) {
      c.globalAlpha = 0.42 + 0.12 * pulse
    }

    // Archetype-specific cyber pathway VFX overlays & auras
    if (!ghost && liveAnim) {
      c.save()
      c.globalCompositeOperation = 'lighter'

      if (e.type === 'rootkit') {
        // Nanite repair pulse wave showing AoE enemy heal aura
        const hPhase = (timeSec * 0.72 + seed * 0.15) % 1
        c.strokeStyle = '#38ffd2'
        c.lineWidth = 0.024
        c.globalAlpha = (1 - hPhase) * 0.58
        c.beginPath()
        c.arc(0, 0.04, 0.24 + hPhase * 0.85, 0, Math.PI * 2)
        c.stroke()
      } else if (e.type === 'apt') {
        // Adaptive holographic hex shield tinted to current adapted defense
        const adaptCol = e.adaptedType ? (TOWER_ACCENTS[e.adaptedType]?.primary || '#d3a6ff') : '#d3a6ff'
        c.strokeStyle = adaptCol
        c.lineWidth = 0.028
        c.globalAlpha = 0.58 + 0.24 * pulse
        regularPolygonPath(c, 0, bobY, baseSize * 0.52, 6, timeSec * 1.4 + seed)
        c.stroke()
      } else if (e.type === 'herder') {
        // Orbiting C2 uplink nodes
        const hOrbit = timeSec * 2.4 + seed
        for (let k = 0; k < 3; k++) {
          const ka = hOrbit + (k * Math.PI * 2) / 3
          c.fillStyle = k === 0 ? '#ffd166' : '#ff6b52'
          c.globalAlpha = 0.85
          c.beginPath()
          c.arc(Math.cos(ka) * 0.44, bobY + Math.sin(ka) * 0.28, 0.038, 0, Math.PI * 2)
          c.fill()
        }
      } else if (e.type === 'phishingkit') {
        // Flickering violet EMP interference halo
        c.strokeStyle = '#b978ff'
        c.lineWidth = 0.024
        c.setLineDash([0.08, 0.07])
        c.lineDashOffset = -timeSec * 0.7
        c.globalAlpha = 0.45 + 0.3 * pulse
        c.beginPath()
        c.arc(0, bobY, 0.36, 0, Math.PI * 2)
        c.stroke()
        c.setLineDash([])
      } else if (e.type === 'insider') {
        // Dual identity ring flashing cyan -> magenta spoof
        c.strokeStyle = Math.sin(timeSec * 6 + seed) > 0 ? '#57e8ff' : '#ff5ac8'
        c.lineWidth = 0.022
        c.globalAlpha = 0.56
        c.beginPath()
        c.ellipse(0, 0.08, 0.32, 0.16, 0, 0, Math.PI * 2)
        c.stroke()
      }

      if (isBoss || (e.type === 'zeroday' && !ghost) || (e.type === 'botnet' && useAlternateMode)) {
        const aura = c.createRadialGradient(0, bobY, 0.04, 0, bobY, baseSize * (isEnraged ? 0.74 : 0.6))
        aura.addColorStop(0, isEnraged ? '#ff6a2b' : col)
        aura.addColorStop(1, 'rgba(0,0,0,0)')
        c.globalAlpha = (isEnraged ? 0.44 : 0.24) + 0.18 * pulse
        c.fillStyle = aura
        c.beginPath()
        c.arc(0, bobY, baseSize * (isEnraged ? 0.74 : 0.6), 0, Math.PI * 2)
        c.fill()
      }
      c.restore()
    }

    c.save()
    c.translate(bobX, bobY)
    if (rot) c.rotate(rot)
    if (dirX < -0.25 && (e.type === 'worm' || e.type === 'phish' || e.type === 'insider')) {
      c.scale(-1, 1)
    }
    drawContained(c, enemySprite, 0, 0, baseSize * breath)
    if (hit) {
      c.globalCompositeOperation = 'lighter'
      c.globalAlpha = 0.72
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(0, 0, baseSize * 0.36, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
  } else if (e.type === 'phish') {
    c.fillStyle = hit ? '#ffffff' : '#261423'
    c.strokeStyle = mainFill
    c.lineWidth = 0.045
    c.beginPath()
    c.moveTo(0, -0.24)
    c.lineTo(0.21, 0.16)
    c.lineTo(0, 0.09)
    c.lineTo(-0.21, 0.16)
    c.closePath()
    c.fill()
    c.stroke()
    c.fillStyle = mainFill
    c.beginPath()
    c.arc(0, -0.02, 0.06, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'botnet') {
    c.fillStyle = hit ? '#ffffff' : '#2b1b12'
    c.strokeStyle = mainFill
    c.lineWidth = 0.042
    c.beginPath()
    c.arc(0, 0, 0.14, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.fillStyle = mainFill
    c.beginPath()
    c.arc(0, 0, 0.055 + 0.015 * pulse, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'ddos') {
    const spin = timeSec * 3.4 + seed
    for (let k = 0; k < 3; k++) {
      const ka = spin + (k * Math.PI * 2) / 3
      const kx = Math.cos(ka) * 0.11
      const ky = Math.sin(ka) * 0.11
      c.fillStyle = mainFill
      c.beginPath()
      c.arc(kx, ky, 0.062, 0, Math.PI * 2)
      c.fill()
    }
    c.fillStyle = '#fff5db'
    c.beginPath()
    c.arc(0, 0, 0.05, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'worm' || e.type === 'wormling') {
    const segs = e.type === 'worm' ? 5 : 3
    const rad = e.type === 'worm' ? 0.082 : 0.058
    for (let s = segs - 1; s >= 0; s--) {
      const frac = s / Math.max(1, segs - 1)
      const sx = -0.18 + frac * 0.36
      const sy = Math.sin(timeSec * 8 + seed - s * 1.1) * (e.type === 'worm' ? 0.08 : 0.055)
      c.fillStyle = s === 0 ? '#eaffd6' : mainFill
      c.strokeStyle = '#1b3015'
      c.lineWidth = 0.025
      c.beginPath()
      c.arc(sx, sy, rad * (1 - frac * 0.25), 0, Math.PI * 2)
      c.fill()
      c.stroke()
    }
  } else if (e.type === 'insider') {
    c.fillStyle = hit ? '#ffffff' : '#281427'
    c.strokeStyle = mainFill
    c.lineWidth = 0.045
    roundedRectPath(c, -0.19, -0.19, 0.38, 0.38, 0.08)
    c.fill()
    c.stroke()
    c.fillStyle = mainFill
    c.fillRect(-0.05, -0.11, 0.1, 0.22)
    c.fillStyle = '#ffffff'
    c.fillRect(-0.11, -0.02 + Math.sin(timeSec * 4 + seed) * 0.06, 0.22, 0.03)
  } else if (e.type === 'rootkit') {
    c.fillStyle = hit ? '#ffffff' : '#102438'
    c.strokeStyle = mainFill
    c.lineWidth = 0.048
    regularPolygonPath(c, 0, 0, 0.24, 8, Math.PI / 8)
    c.fill()
    c.stroke()
    const rot = timeSec * 2 + seed
    c.strokeStyle = '#a8e6ff'
    c.lineWidth = 0.03
    c.beginPath()
    c.arc(0, 0, 0.12, rot, rot + Math.PI * 1.2)
    c.stroke()
  } else if (e.type === 'phishingkit') {
    c.fillStyle = hit ? '#ffffff' : '#2e2412'
    c.strokeStyle = mainFill
    c.lineWidth = 0.044
    roundedRectPath(c, -0.21, -0.16, 0.42, 0.32, 0.06)
    c.fill()
    c.stroke()
    c.strokeStyle = mainFill
    c.lineWidth = 0.038
    c.beginPath()
    c.moveTo(-0.16, -0.08)
    c.lineTo(0, 0.06)
    c.lineTo(0.16, -0.08)
    c.stroke()
    c.fillStyle = '#fff5b8'
    c.beginPath()
    c.arc(0, 0.06, 0.035 + 0.015 * pulse, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'malware') {
    c.fillStyle = hit ? '#ffffff' : '#2e1222'
    c.strokeStyle = mainFill
    c.lineWidth = 0.052
    regularPolygonPath(c, 0, 0, 0.26, 6, Math.PI / 6)
    c.fill()
    c.stroke()
    c.fillStyle = mainFill
    c.beginPath()
    c.arc(0, 0, 0.095, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = bgCol
    c.beginPath()
    c.arc(0, 0, 0.04, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'zeroday') {
    c.fillStyle = hit ? '#ffffff' : '#201438'
    c.strokeStyle = mainFill
    c.lineWidth = 0.046
    c.beginPath()
    c.moveTo(0, -0.25)
    c.lineTo(0.21, 0)
    c.lineTo(0, 0.25)
    c.lineTo(-0.21, 0)
    c.closePath()
    c.fill()
    c.stroke()
    if (e.revealed) {
      c.strokeStyle = '#ffffff'
      c.lineWidth = 0.028
      c.setLineDash([0.07, 0.05])
      c.lineDashOffset = -timeSec * 0.5
      c.stroke()
      c.setLineDash([])
    }
    c.fillStyle = mainFill
    c.beginPath()
    c.arc(0, 0, 0.055, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'herder') {
    c.fillStyle = hit ? '#ffffff' : '#331414'
    c.strokeStyle = mainFill
    c.lineWidth = 0.055
    c.beginPath()
    c.moveTo(0, -0.32)
    c.lineTo(0.3, 0)
    c.lineTo(0, 0.32)
    c.lineTo(-0.3, 0)
    c.closePath()
    c.fill()
    c.stroke()

    const orbit = timeSec * 2.1 + seed
    c.strokeStyle = '#fff0d4'
    c.lineWidth = 0.032
    c.beginPath()
    c.arc(0, 0, 0.16, orbit, orbit + 2.1)
    c.stroke()
    c.fillStyle = '#ffbf66'
    c.beginPath()
    c.arc(0, 0, 0.08, 0, Math.PI * 2)
    c.fill()
  } else if (e.type === 'apt') {
    c.fillStyle = hit ? '#ffffff' : '#1d1433'
    c.strokeStyle = mainFill
    c.lineWidth = 0.054
    c.beginPath()
    c.arc(0, 0, 0.28, 0, Math.PI * 2)
    c.fill()
    c.stroke()

    const ringSpin = timeSec * 1.7 + seed
    c.strokeStyle = e.adaptedType ? (TOWER_ACCENTS[e.adaptedType]?.primary || '#f0dfff') : '#f0dfff'
    c.lineWidth = 0.038
    c.beginPath()
    c.arc(0, 0, 0.19, ringSpin, ringSpin + Math.PI * 1.35)
    c.stroke()

    c.fillStyle = mainFill
    c.fillRect(-0.06, -0.06, 0.12, 0.12)
  } else if (e.type === 'ransomware') {
    c.fillStyle = hit ? '#ffffff' : '#360f16'
    c.strokeStyle = mainFill
    c.lineWidth = 0.06
    roundedRectPath(c, -0.32, -0.32, 0.64, 0.64, 0.1)
    c.fill()
    c.stroke()

    c.strokeStyle = '#ffd1d1'
    c.lineWidth = 0.05
    c.beginPath()
    c.arc(0, -0.06, 0.11, Math.PI, 0)
    c.stroke()
    c.fillStyle = mainFill
    roundedRectPath(c, -0.14, -0.05, 0.28, 0.21, 0.04)
    c.fill()
    c.fillStyle = '#fff0f0'
    c.beginPath()
    c.arc(0, 0.05, 0.04 + 0.015 * pulse, 0, Math.PI * 2)
    c.fill()
  }

  c.restore()

  if (!ghost && e.hp < e.maxHp) {
    const boss = e.type === 'ransomware' || e.type === 'herder' || e.type === 'apt'
    const w = boss ? 0.72 : 0.48
    const top = boss ? -0.44 : -0.36
    c.fillStyle = '#080e1a'
    c.globalAlpha = 0.72
    c.fillRect(e.x - w / 2, e.y + top, w, 0.075)
    c.globalAlpha = 1
    c.fillStyle = col
    c.fillRect(e.x - w / 2, e.y + top, w * Math.max(0, e.hp / e.maxHp), 0.075)
  }
}
