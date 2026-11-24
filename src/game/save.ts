import { createGame, PerimeterCore, type CoreGame } from './core'

export type DefenseType =
  | 'firewall'
  | 'antivirus'
  | 'sandbox'
  | 'ratelimiter'
  | 'ids'
  | 'honeypot'
  | 'patchserver'
  | 'vault'
  | 'hunter'

export type TargetMode = 'first' | 'last' | 'strongest' | 'weakest'
export type DefenseBranch = 'alpha' | 'beta'

export interface SaveV1 {
  version: 1
  wave: number
  money: number
  integrity: number
  towers: {
    type: DefenseType
    c: number
    r: number
    level: number
    branch: DefenseBranch | null
    targetMode: TargetMode
  }[]
  updatedAt: number
  completed: boolean
}

type GameForSave = Pick<CoreGame, 'state' | 'wave' | 'money' | 'integrity' | 'towers'>

const DEFENSE_TYPES = new Set<DefenseType>([
  'firewall',
  'antivirus',
  'sandbox',
  'ratelimiter',
  'ids',
  'honeypot',
  'patchserver',
  'vault',
  'hunter',
])
const TARGET_MODES = new Set<TargetMode>(['first', 'last', 'strongest', 'weakest'])
const BRANCHES = new Set<DefenseBranch>(['alpha', 'beta'])
const MAX_WAVE = PerimeterCore.WAVES.length
const MAX_MONEY = 100_000
const MAX_TOWERS = PerimeterCore.COLS * PerimeterCore.ROWS

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDefenseType(value: unknown): value is DefenseType {
  return typeof value === 'string' && DEFENSE_TYPES.has(value as DefenseType)
}

function isTargetMode(value: unknown): value is TargetMode {
  return typeof value === 'string' && TARGET_MODES.has(value as TargetMode)
}

function isBranch(value: unknown): value is DefenseBranch {
  return typeof value === 'string' && BRANCHES.has(value as DefenseBranch)
}

export function parseSave(input: unknown): SaveV1 | null {
  if (!isRecord(input) || input.version !== 1) return null

  const { wave, money, integrity, towers, updatedAt } = input
  const completed = input.completed === true

  if (!Number.isInteger(wave) || (wave as number) < 1 || (wave as number) > MAX_WAVE) return null
  if (typeof money !== 'number' || !Number.isFinite(money) || money < 0 || money > MAX_MONEY) {
    return null
  }
  if (!Number.isInteger(integrity) || (integrity as number) < 1 || (integrity as number) > PerimeterCore.START_INTEGRITY) {
    return null
  }
  if (!Array.isArray(towers) || towers.length > MAX_TOWERS) return null
  if (input.completed !== undefined && typeof input.completed !== 'boolean') return null
  if (completed && wave !== MAX_WAVE) return null
  if (updatedAt !== undefined && (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0)) {
    return null
  }

  const seen = new Set<string>()
  const parsedTowers: SaveV1['towers'] = []

  for (const rawTower of towers) {
    if (!isRecord(rawTower) || !isDefenseType(rawTower.type)) return null

    const { c, r, level } = rawTower
    if (!Number.isInteger(c) || !Number.isInteger(r) || !Number.isInteger(level)) return null
    if (
      (c as number) < 0 ||
      (r as number) < 0 ||
      (c as number) >= PerimeterCore.COLS ||
      (r as number) >= PerimeterCore.ROWS ||
      PerimeterCore.isPathCell(c, r)
    ) {
      return null
    }
    if ((level as number) < 1 || (level as number) > PerimeterCore.MAX_LEVEL) return null

    const key = `${c},${r}`
    if (seen.has(key)) return null
    seen.add(key)

    const branch = rawTower.branch === undefined ? null : rawTower.branch
    if (branch !== null && !isBranch(branch)) return null
    if (branch !== null && level !== PerimeterCore.MAX_LEVEL) return null

    const targetMode = rawTower.targetMode === undefined ? 'first' : rawTower.targetMode
    if (!isTargetMode(targetMode)) return null

    parsedTowers.push({
      type: rawTower.type,
      c: c as number,
      r: r as number,
      level: level as number,
      branch,
      targetMode,
    })
  }

  return {
    version: 1,
    wave: wave as number,
    money: Math.floor(money),
    integrity: integrity as number,
    towers: parsedTowers,
    updatedAt: typeof updatedAt === 'number' ? updatedAt : 0,
    completed,
  }
}

export function exportSave(game: GameForSave): SaveV1 {
  if (game.state === 'wave' || game.state === 'lost') {
    throw new Error('Game progress can only be saved between waves.')
  }

  const completed = game.state === 'won'
  const save = parseSave({
    version: 1,
    wave: completed ? MAX_WAVE : Math.max(1, game.wave + 1),
    money: game.money,
    integrity: game.integrity,
    towers: game.towers.map(({ type, c, r, level, branch, targetMode }) => ({
      type,
      c,
      r,
      level,
      branch,
      targetMode,
    })),
    updatedAt: Date.now(),
    completed,
  })

  if (!save) throw new Error('The current game state cannot be saved.')
  return save
}

export function loadSave(input: unknown) {
  const save = parseSave(input)
  if (!save) throw new Error('The saved game is invalid or unsupported.')

  const game = createGame()
  game.recordEvents = true
  game.money = MAX_MONEY

  for (const tower of save.towers) {
    const placed = game.place(tower.type, tower.c, tower.r)
    if (!placed.ok) throw new Error('A saved defense could not be restored.')

    for (let level = 1; level < tower.level; level++) {
      if (!game.upgrade(placed.tower.id).ok) {
        throw new Error('A saved defense upgrade could not be restored.')
      }
    }

    if (tower.branch && !game.chooseBranch(placed.tower.id, tower.branch).ok) {
      throw new Error('A saved defense specialty could not be restored.')
    }
    if (!game.setTargetMode(placed.tower.id, tower.targetMode)) {
      throw new Error('A saved defense targeting mode could not be restored.')
    }
  }

  game.money = save.money
  game.integrity = save.integrity
  game.wave = save.completed ? MAX_WAVE : save.wave - 1
  game.state = save.completed ? 'won' : 'build'
  game.events = []

  if (save.completed) game.emit({ type: 'won' })
  return game
}
