import { useEffect, useRef } from 'react'

const HEX_CHARS = '0123456789ABCDEF'
const SINGLE_GLYPHS = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF'
const CODE_TOKENS = [
  'SYN',
  'ACK',
  'TLS',
  'AES',
  'XOR',
  'JMP',
  'RET',
  'MOV',
  'DROP',
  'PASS',
  'HASH',
  'PORT',
  '443',
  '8080',
  'EOF',
  'CRC',
  'PID',
  'UID',
  'SIG',
  'PKT',
  '0xFF',
  '0x00',
  '0x7F',
  '0xA4',
  '0x3E',
  '0x9C',
  '0x4D',
  '0xB8',
]

function randomByteToken(): string {
  const roll = Math.random()
  if (roll < 0.34) {
    // Two-char hex byte e.g. "7A", "0F", "E4"
    return (
      HEX_CHARS[Math.floor(Math.random() * 16)] +
      HEX_CHARS[Math.floor(Math.random() * 16)]
    )
  }
  if (roll < 0.62) {
    // 4-bit binary nibble e.g. "1011", "0100"
    let bin = ''
    for (let i = 0; i < 4; i++) bin += Math.random() > 0.5 ? '1' : '0'
    return bin
  }
  if (roll < 0.84) {
    // Code / packet token
    return CODE_TOKENS[Math.floor(Math.random() * CODE_TOKENS.length)]
  }
  // Classic single Matrix / hex glyph
  return SINGLE_GLYPHS[Math.floor(Math.random() * SINGLE_GLYPHS.length)]
}

type ColumnKind = 'glyph' | 'byte' | 'code'

interface ColumnState {
  drop: number
  speed: number
  kind: ColumnKind
  lastToken: string
}

export default function MatrixBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const fontSize = 14
    const rowStep = 18
    const columnWidth = 34

    let width = 0
    let height = 0
    let columns: ColumnState[] = []
    let frameId = 0
    let lastTime = 0

    const pointer = {
      x: -9999,
      y: -9999,
      smoothX: -9999,
      smoothY: -9999,
      active: false,
    }

    const pickTokenForColumn = (kind: ColumnKind): string => {
      if (kind === 'glyph') {
        return SINGLE_GLYPHS[Math.floor(Math.random() * SINGLE_GLYPHS.length)]
      }
      if (kind === 'code') {
        return Math.random() < 0.65
          ? CODE_TOKENS[Math.floor(Math.random() * CODE_TOKENS.length)]
          : randomByteToken()
      }
      return randomByteToken()
    }

    const drawStaticField = () => {
      ctx.fillStyle = '#040910'
      ctx.fillRect(0, 0, width, height)
      ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`
      ctx.textBaseline = 'top'

      const rows = Math.ceil(height / rowStep)
      for (let c = 0; c < columns.length; c++) {
        const x = c * columnWidth + 4
        const col = columns[c]
        for (let r = 0; r < rows; r++) {
          if ((c * 7 + r * 13) % 4 !== 0) continue
          const token =
            col.kind === 'code'
              ? CODE_TOKENS[(c * 11 + r * 19) % CODE_TOKENS.length]
              : col.kind === 'byte'
                ? HEX_CHARS[(c + r) % 16] + HEX_CHARS[(c * 3 + r * 5) % 16]
                : SINGLE_GLYPHS[(c * 17 + r * 31) % SINGLE_GLYPHS.length]

          if (r % 8 === 0) {
            ctx.shadowColor = 'rgba(84, 255, 206, 0.9)'
            ctx.shadowBlur = 12
            ctx.fillStyle = 'rgba(215, 255, 244, 0.88)'
          } else {
            ctx.shadowBlur = 0
            ctx.fillStyle = 'rgba(56, 224, 174, 0.34)'
          }
          ctx.fillText(token, x, r * rowStep)
        }
      }
      ctx.shadowBlur = 0
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.max(1, Math.ceil(width / columnWidth))
      const rows = Math.ceil(height / rowStep)
      const next: ColumnState[] = []

      for (let i = 0; i < count; i++) {
        if (i < columns.length) {
          next.push(columns[i])
        } else {
          const kind: ColumnKind = i % 3 === 0 ? 'code' : i % 2 === 0 ? 'byte' : 'glyph'
          next.push({
            drop: Math.random() * rows,
            speed: 0.45 + Math.random() * 0.78,
            kind,
            lastToken: pickTokenForColumn(kind),
          })
        }
      }
      columns = next

      ctx.fillStyle = '#040910'
      ctx.fillRect(0, 0, width, height)

      if (reducedMotion) {
        drawStaticField()
      }
    }

    const onPointerMove = (ev: PointerEvent) => {
      pointer.x = ev.clientX
      pointer.y = ev.clientY
      if (!pointer.active) {
        pointer.smoothX = ev.clientX
        pointer.smoothY = ev.clientY
        pointer.active = true
      }
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    const glowRadius = 220

    const tick = (now: number) => {
      if (reducedMotion) return

      const elapsed = now - lastTime
      if (elapsed >= 44) {
        lastTime = now

        if (pointer.active) {
          pointer.smoothX += (pointer.x - pointer.smoothX) * 0.32
          pointer.smoothY += (pointer.y - pointer.smoothY) * 0.32
        }

        ctx.shadowBlur = 0
        ctx.fillStyle = 'rgba(4, 9, 16, 0.095)'
        ctx.fillRect(0, 0, width, height)

        // Subtle localized pointer aura on canvas
        if (pointer.active) {
          const aura = ctx.createRadialGradient(
            pointer.smoothX,
            pointer.smoothY,
            0,
            pointer.smoothX,
            pointer.smoothY,
            glowRadius,
          )
          aura.addColorStop(0, 'rgba(115, 226, 210, 0.075)')
          aura.addColorStop(0.5, 'rgba(64, 224, 178, 0.03)')
          aura.addColorStop(1, 'rgba(4, 9, 16, 0)')
          ctx.fillStyle = aura
          ctx.fillRect(
            pointer.smoothX - glowRadius,
            pointer.smoothY - glowRadius,
            glowRadius * 2,
            glowRadius * 2,
          )
        }

        ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`
        ctx.textBaseline = 'top'

        for (let i = 0; i < columns.length; i++) {
          const col = columns[i]
          const y = col.drop * rowStep
          const x = i * columnWidth + 4

          if (y >= -rowStep && y < height) {
            let proximity = 0
            if (pointer.active) {
              const dx = x + 12 - pointer.smoothX
              const dy = y + 6 - pointer.smoothY
              const dist = Math.hypot(dx, dy)
              if (dist < glowRadius) {
                proximity = 1 - dist / glowRadius
              }
            }

            const headToken = pickTokenForColumn(col.kind)
            const trailToken = col.lastToken
            col.lastToken = headToken

            // Luminous head (intensified near mouse pointer)
            if (proximity > 0.05) {
              ctx.shadowColor = `rgba(155, 255, 234, ${0.85 + proximity * 0.15})`
              ctx.shadowBlur = 14 + proximity * 16
              ctx.fillStyle = proximity > 0.4 ? '#ffffff' : '#c6fff2'
            } else {
              ctx.shadowColor = 'rgba(84, 255, 206, 0.92)'
              ctx.shadowBlur = 13
              ctx.fillStyle = Math.random() > 0.42 ? '#eafff9' : '#8affde'
            }
            ctx.fillText(headToken, x, y)

            // Secondary glowing trail token
            if (col.drop > 1) {
              if (proximity > 0.05) {
                ctx.shadowColor = 'rgba(115, 245, 212, 0.9)'
                ctx.shadowBlur = 8 + proximity * 12
                ctx.fillStyle = `rgba(145, 255, 226, ${0.78 + proximity * 0.22})`
              } else {
                ctx.shadowColor = 'rgba(52, 238, 182, 0.7)'
                ctx.shadowBlur = 7
                ctx.fillStyle = 'rgba(80, 245, 194, 0.85)'
              }
              ctx.fillText(trailToken, x, y - rowStep)
            }

            // Crisp mid-trail token
            if (col.drop > 2) {
              const midToken = pickTokenForColumn(col.kind)
              if (proximity > 0.2) {
                ctx.shadowColor = 'rgba(80, 235, 194, 0.65)'
                ctx.shadowBlur = 6 * proximity
                ctx.fillStyle = `rgba(92, 242, 198, ${0.65 + proximity * 0.3})`
              } else {
                ctx.shadowBlur = 0
                ctx.fillStyle = 'rgba(38, 198, 152, 0.58)'
              }
              ctx.fillText(midToken, x, y - rowStep * 2)
            }
          }

          if (y > height && Math.random() > 0.962) {
            col.drop = Math.random() * -10
            col.speed = 0.45 + Math.random() * 0.78
          } else {
            col.drop += col.speed
          }
        }
        ctx.shadowBlur = 0
      }

      frameId = requestAnimationFrame(tick)
    }

    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onPointerLeave)
    if (!reducedMotion) {
      frameId = requestAnimationFrame(tick)
    }

    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('pointerleave', onPointerLeave)
      cancelAnimationFrame(frameId)
    }
  }, [])

  return (
    <div className="lp-matrix-bg" aria-hidden="true">
      <canvas ref={canvasRef} className="lp-matrix-canvas" />
      <div className="lp-matrix-scrim" />
      <div className="lp-matrix-grid" />
    </div>
  )
}
