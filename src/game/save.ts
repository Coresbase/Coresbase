import { createGame, PerimeterCore, type CoreGame, type RunConfig } from './core'
import { buildRoute, DEFAULT_MAP_ID, getMap } from './maps'
import { PATCH_BY_ID, PATCHES } from './patches'
import {
  DEFAULT_INCIDENT_ID,
  DEFAULT_LOADOUT_ID,
  INCIDENT_BY_ID,
  LOADOUT_BY_ID,
} from './runOptions'
import { CERTIFICATION_UNLOCK_BY_ID, type CertificationUnlockId } from './certification'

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
  | 'forensics'

export type TargetMode = 'first' | 'last' | 'strongest' | 'weakest'
export type DefenseBranch = 'alpha' | 'beta'

export interface SaveData {
  version: 5
  runId: string
  mapId: string
  difficulty: RunConfig['difficulty']
  mode: RunConfig['mode']
  loadout: RunConfig['loadout']
  incident: RunConfig['incident']
  unlockedContentIds: CertificationUnlockId[]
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
    invested: number
  }[]
  patches: string[]
  patchOffer: string[]
  updatedAt: number
  completed: boolean
}

type GameForSave = Pick<CoreGame, 'state' | 'runId' | 'wave' | 'waveLimit' | 'money' | 'integrity' | 'towers'>
  & Pick<CoreGame, 'config' | 'map' | 'patchIds' | 'patchOffer'>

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
  'forensics',
])
const TARGET_MODES = new Set<TargetMode>(['first', 'last', 'strongest', 'weakest'])
const BRANCHES = new Set<DefenseBranch>(['alpha', 'beta'])
const MAX_MONEY = 100_000
const MAX_TOWERS = PerimeterCore.COLS * PerimeterCore.ROWS
const DIFFICULTIES = new Set<RunConfig['difficulty']>(['analyst', 'engineer', 'architect'])
const MODES = new Set<RunConfig['mode']>(['campaign', 'endless'])
const LOADOUTS = new Set(LOADOUT_BY_ID.keys())
const INCIDENTS = new Set(INCIDENT_BY_ID.keys())
const CONTENT_UNLOCKS = new Set(CERTIFICATION_UNLOCK_BY_ID.keys())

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

export function parseSave(input: unknown): SaveData | null {
  if (!isRecord(input) || ![1, 2, 3, 4, 5].includes(input.version as number)) return null

  const mapId = input.version === 1 ? DEFAULT_MAP_ID : input.mapId
  const difficulty = input.version === 1 ? 'engineer' : input.difficulty
  const mode = input.version === 1 ? 'campaign' : input.mode
  const isWeek9Save = input.version === 4 || input.version === 5
  const loadout = isWeek9Save ? input.loadout : DEFAULT_LOADOUT_ID
  const incident = isWeek9Save ? input.incident : DEFAULT_INCIDENT_ID
  const unlockedContentIds = input.version === 5 ? input.unlockedContentIds : []
  if (typeof mapId !== 'string' || typeof difficulty !== 'string' || typeof mode !== 'string') return null
  if (!DIFFICULTIES.has(difficulty as RunConfig['difficulty']) || !MODES.has(mode as RunConfig['mode'])) return null
  if (typeof loadout !== 'string' || !LOADOUTS.has(loadout as RunConfig['loadout'])) return null
  if (typeof incident !== 'string' || !INCIDENTS.has(incident as RunConfig['incident'])) return null
  if (
    !Array.isArray(unlockedContentIds) ||
    unlockedContentIds.length > CERTIFICATION_UNLOCK_BY_ID.size ||
    unlockedContentIds.some(
      (id) => typeof id !== 'string' || !CONTENT_UNLOCKS.has(id as CertificationUnlockId),
    ) ||
    new Set(unlockedContentIds).size !== unlockedContentIds.length
  ) return null
  const selectedLoadout = LOADOUT_BY_ID.get(loadout as RunConfig['loadout'])
  const requiredLoadoutUnlock = selectedLoadout && 'unlockId' in selectedLoadout
    ? selectedLoadout.unlockId
    : undefined
  if (requiredLoadoutUnlock && !unlockedContentIds.includes(requiredLoadoutUnlock)) return null

  let map
  try {
    map = getMap(mapId)
  } catch {
    return null
  }
  const pathCells = new Set(map.routes.flatMap((route) => [...buildRoute(route.waypoints).cells]))

  const { wave, money, integrity, towers, updatedAt } = input
  const patches = input.version === 3 || input.version === 4 || input.version === 5 ? input.patches : []
  const patchOffer = input.version === 3 || input.version === 4 || input.version === 5 ? input.patchOffer : []
  const completed = input.completed === true

  const maxWave = mode === 'endless'
    ? 100_000
    : difficulty === 'analyst' ? 10 : difficulty === 'architect' ? 15 : 12
  if (!Number.isInteger(wave) || (wave as number) < 1 || (wave as number) > maxWave) return null
  if (typeof money !== 'number' || !Number.isFinite(money) || money < 0 || money > MAX_MONEY) {
    return null
  }
  if (!Number.isInteger(integrity) || (integrity as number) < 1 || (integrity as number) > PerimeterCore.START_INTEGRITY) {
    return null
  }
  if (!Array.isArray(towers) || towers.length > MAX_TOWERS) return null
  if (
    !Array.isArray(patches) ||
    patches.length > PATCHES.length ||
    patches.some((id) =>
      typeof id !== 'string' ||
      !PATCH_BY_ID.has(id) ||
      (PATCH_BY_ID.get(id)?.unlockId && !unlockedContentIds.includes(PATCH_BY_ID.get(id)?.unlockId)),
    ) ||
    new Set(patches).size !== patches.length ||
    !Array.isArray(patchOffer) ||
    patchOffer.length > 3 ||
    patchOffer.some((id) =>
      typeof id !== 'string' ||
      !PATCH_BY_ID.has(id) ||
      patches.includes(id) ||
      (PATCH_BY_ID.get(id)?.unlockId && !unlockedContentIds.includes(PATCH_BY_ID.get(id)?.unlockId)),
    ) ||
    new Set(patchOffer).size !== patchOffer.length
  ) return null
  if (input.completed !== undefined && typeof input.completed !== 'boolean') return null
  if (completed && (mode === 'endless' || wave !== maxWave)) return null
  if (updatedAt !== undefined && (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt) || updatedAt < 0)) {
    return null
  }
  const runId = input.version === 5
    ? input.runId
    : `legacy-${String(updatedAt ?? 0)}-${String(wave)}-${String(money)}`
  if (typeof runId !== 'string' || runId.length < 1 || runId.length > 120) return null

  const seen = new Set<string>()
  const parsedTowers: SaveData['towers'] = []

  for (const rawTower of towers) {
    if (!isRecord(rawTower) || !isDefenseType(rawTower.type)) return null
    const defense = PerimeterCore.DEFS[rawTower.type]
    const requiredDefenseUnlock = 'unlockId' in defense ? defense.unlockId : undefined
    if (requiredDefenseUnlock && !unlockedContentIds.includes(requiredDefenseUnlock)) return null

    const { c, r, level } = rawTower
    if (!Number.isInteger(c) || !Number.isInteger(r) || !Number.isInteger(level)) return null
    if (
      (c as number) < 0 ||
      (r as number) < 0 ||
      (c as number) >= map.cols ||
      (r as number) >= map.rows ||
      pathCells.has(`${c},${r}`)
    ) {
      return null
    }
    if (
      map.blockedRegions.some((region) =>
        ((wave as number) - 1 < region.opensAfterWave ||
          ((wave as number) === region.opensAfterWave && !completed)) &&
        region.cells.some((cell) => cell[0] === c && cell[1] === r))
    ) return null
    if ((level as number) < 1 || (level as number) > PerimeterCore.MAX_LEVEL) return null

    const key = `${c},${r}`
    if (seen.has(key)) return null
    seen.add(key)

    const branch = rawTower.branch === undefined ? null : rawTower.branch
    if (branch !== null && !isBranch(branch)) return null
    if (branch !== null && level !== PerimeterCore.MAX_LEVEL) return null

    const targetMode = rawTower.targetMode === undefined ? 'first' : rawTower.targetMode
    if (!isTargetMode(targetMode)) return null
    let legacyInvested = PerimeterCore.DEFS[rawTower.type].cost
    for (let upgradeLevel = 1; upgradeLevel < (level as number); upgradeLevel++) {
      legacyInvested += PerimeterCore.upgradeCost(rawTower.type, upgradeLevel) || 0
    }
    const invested = rawTower.invested === undefined ? legacyInvested : rawTower.invested
    if (typeof invested !== 'number' || !Number.isFinite(invested) || invested < 0 || invested > MAX_MONEY) {
      return null
    }

    parsedTowers.push({
      type: rawTower.type,
      c: c as number,
      r: r as number,
      level: level as number,
      branch,
      targetMode,
      invested: Math.floor(invested),
    })
  }

  return {
    version: 5,
    runId,
    mapId,
    difficulty: difficulty as RunConfig['difficulty'],
    mode: mode as RunConfig['mode'],
    loadout: loadout as RunConfig['loadout'],
    incident: incident as RunConfig['incident'],
    unlockedContentIds: unlockedContentIds as CertificationUnlockId[],
    wave: wave as number,
    money: Math.floor(money),
    integrity: integrity as number,
    towers: parsedTowers,
    patches: patches as string[],
    patchOffer: patchOffer as string[],
    updatedAt: typeof updatedAt === 'number' ? updatedAt : 0,
    completed,
  }
}

export function exportSave(game: GameForSave): SaveData {
  if (game.state === 'wave' || game.state === 'lost') {
    throw new Error('Game progress can only be saved between waves.')
  }

  const completed = game.state === 'won'
  const save = parseSave({
    version: 5,
    runId: game.runId,
    mapId: game.config.mapId,
    difficulty: game.config.difficulty,
    mode: game.config.mode,
    loadout: game.config.loadout,
    incident: game.config.incident,
    unlockedContentIds: game.config.unlockedContentIds,
    wave: completed ? game.waveLimit : Math.max(1, game.wave + 1),
    money: game.money,
    integrity: game.integrity,
    towers: game.towers.map(({ type, c, r, level, branch, targetMode, invested }) => ({
      type,
      c,
      r,
      level,
      branch,
      targetMode,
      invested,
    })),
    patches: game.patchIds,
    patchOffer: game.patchOffer,
    updatedAt: Date.now(),
    completed,
  })

  if (!save) throw new Error('The current game state cannot be saved.')
  return save
}

export function loadSave(input: unknown) {
  const save = parseSave(input)
  if (!save) throw new Error('The saved game is invalid or unsupported.')

  const game = createGame(1, {
    mapId: save.mapId,
    difficulty: save.difficulty,
    mode: save.mode,
    loadout: save.loadout,
    incident: save.incident,
    unlockedContentIds: save.unlockedContentIds,
  })
  game.runId = save.runId
  game.recordEvents = true
  game.money = MAX_MONEY
  game.wave = save.wave - 1
  game.patchIds = save.patches.slice()
  game.patchOffer = save.patchOffer.slice()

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
    placed.tower.invested = tower.invested
  }

  game.money = save.money
  game.integrity = save.integrity
  game.wave = save.completed ? game.waveLimit : save.wave - 1
  game.state = save.completed ? 'won' : save.patchOffer.length ? 'patch' : 'build'
  game.events = []

  if (save.completed) game.emit({ type: 'won' })
  return game
}
