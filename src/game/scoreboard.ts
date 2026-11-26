import type { RunConfig } from './core'

export interface LocalScore {
  score: number
  wave: number
  kills: number
  updatedAt: number
}

export type LocalLeaderboard = Record<string, LocalScore>

const KEY = 'coresbase.endless-leaderboard.v1'

export function scoreEndlessRun(wave: number, kills: number, integrity: number): number {
  return Math.max(0, Math.floor(wave) * 100 + Math.floor(kills) * 10 + Math.floor(integrity) * 25)
}

export function parseLeaderboard(input: unknown): LocalLeaderboard {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('The local Endless leaderboard has an invalid format.')
  }

  const parsed: LocalLeaderboard = {}
  for (const [key, value] of Object.entries(input)) {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new Error('The local Endless leaderboard contains an invalid entry.')
    }

    const score = Reflect.get(value, 'score')
    const wave = Reflect.get(value, 'wave')
    const kills = Reflect.get(value, 'kills')
    const updatedAt = Reflect.get(value, 'updatedAt')
    if (
      typeof score !== 'number' || !Number.isSafeInteger(score) || score < 0 ||
      typeof wave !== 'number' || !Number.isSafeInteger(wave) || wave < 0 ||
      typeof kills !== 'number' || !Number.isSafeInteger(kills) || kills < 0 ||
      typeof updatedAt !== 'number' || !Number.isSafeInteger(updatedAt) || updatedAt < 0
    ) {
      throw new Error('The local Endless leaderboard contains invalid score values.')
    }
    parsed[key] = { score, wave, kills, updatedAt }
  }
  return parsed
}

export function readLocalLeaderboard(): LocalLeaderboard {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(KEY)
  } catch (error) {
    throw new Error('Could not access the local Endless leaderboard.', { cause: error })
  }
  if (raw === null) return {}
  try {
    return parseLeaderboard(JSON.parse(raw))
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('The local Endless leaderboard is unreadable.', { cause: error })
    }
    throw error
  }
}

export function recordEndlessScore(
  config: Pick<RunConfig, 'mapId' | 'difficulty'>,
  run: { wave: number; kills: number; integrity: number },
): LocalScore {
  const leaderboard = readLocalLeaderboard()
  const key = `${config.mapId}:${config.difficulty}`
  const candidate = {
    score: scoreEndlessRun(run.wave, run.kills, run.integrity),
    wave: run.wave,
    kills: run.kills,
    updatedAt: Date.now(),
  }
  const best = leaderboard[key]
  if (best && best.score >= candidate.score) return best

  leaderboard[key] = candidate
  try {
    window.localStorage.setItem(KEY, JSON.stringify(leaderboard))
  } catch (error) {
    throw new Error('Could not save your local Endless score.', { cause: error })
  }
  return candidate
}
