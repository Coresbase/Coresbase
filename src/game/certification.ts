import { INCIDENT_BY_ID } from './runOptions'

export const CERTIFICATION_UNLOCKS = [
  {
    id: 'forensics-beacon',
    category: 'defense',
    name: 'Forensics Beacon',
    description: 'A lower-cost, shorter-range stealth detector with no vulnerability bonus.',
    cost: 12,
  },
  {
    id: 'threat-researcher',
    category: 'loadout',
    name: 'Threat Researcher',
    description: 'An alternate loadout that reveals stealth threats within one-third defense range.',
    cost: 10,
  },
  {
    id: 'signal-correlation',
    category: 'patch',
    name: 'Signal Correlation Patch',
    description: 'Unlock an additional Patch choice: IDS Sensors gain 20% range but cost 15% more.',
    cost: 8,
  },
] as const

export type CertificationUnlockId = typeof CERTIFICATION_UNLOCKS[number]['id']
export const CERTIFICATION_UNLOCK_BY_ID = new Map(
  CERTIFICATION_UNLOCKS.map((unlock) => [unlock.id, unlock]),
)

export interface CertificationProgress {
  version: 1
  points: number
  unlockedContentIds: CertificationUnlockId[]
  awardedRunIds: string[]
}

export interface CompletedRun {
  runId: string
  won: boolean
  mode: 'campaign' | 'endless'
  difficulty: 'analyst' | 'engineer' | 'architect'
  incident: string
  wavesCleared: number
  kills: number
}

export const EMPTY_CERTIFICATION_PROGRESS: CertificationProgress = {
  version: 1,
  points: 0,
  unlockedContentIds: [],
  awardedRunIds: [],
}

const MAX_POINTS = 1_000_000_000
const MAX_RECORDED_RUNS = 100_000

export function parseCertificationProgress(input: unknown): CertificationProgress | null {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return null
  const record = input as Record<string, unknown>
  if (
    record.version !== 1 ||
    !Number.isSafeInteger(record.points) ||
    (record.points as number) < 0 ||
    (record.points as number) > MAX_POINTS ||
    !Array.isArray(record.unlockedContentIds) ||
    record.unlockedContentIds.length > CERTIFICATION_UNLOCKS.length ||
    record.unlockedContentIds.some(
      (id) => typeof id !== 'string' || !CERTIFICATION_UNLOCK_BY_ID.has(id as CertificationUnlockId),
    ) ||
    new Set(record.unlockedContentIds).size !== record.unlockedContentIds.length ||
    !Array.isArray(record.awardedRunIds) ||
    record.awardedRunIds.length > MAX_RECORDED_RUNS ||
    record.awardedRunIds.some((id) => typeof id !== 'string' || id.length < 1 || id.length > 120) ||
    new Set(record.awardedRunIds).size !== record.awardedRunIds.length
  ) return null

  return {
    version: 1,
    points: record.points as number,
    unlockedContentIds: record.unlockedContentIds as CertificationUnlockId[],
    awardedRunIds: record.awardedRunIds as string[],
  }
}

export function certificationPointsForRun(run: CompletedRun): number {
  const difficultyBonus = run.difficulty === 'architect' ? 4 : run.difficulty === 'engineer' ? 2 : 0
  const incidentBonus = INCIDENT_BY_ID.has(run.incident as 'zero-day-season' | 'budget-freeze' | 'supply-chain-attack') &&
    run.incident !== 'none' ? 2 : 0
  const winBonus = run.won && run.mode === 'campaign' ? 5 : 0
  return Math.max(
    1,
    Math.floor(run.wavesCleared) +
      Math.floor(run.kills / 15) +
      difficultyBonus +
      incidentBonus +
      winBonus,
  )
}

export function awardCertificationPoints(
  progress: CertificationProgress,
  run: CompletedRun,
): { progress: CertificationProgress; awarded: number } {
  if (progress.awardedRunIds.includes(run.runId)) return { progress, awarded: 0 }

  const awarded = certificationPointsForRun(run)
  const next = parseCertificationProgress({
    ...progress,
    points: progress.points + awarded,
    awardedRunIds: [...progress.awardedRunIds, run.runId],
  })
  if (!next) throw new Error('Certification progress exceeded its supported limits.')
  return { progress: next, awarded }
}

export function purchaseCertificationUnlock(
  progress: CertificationProgress,
  unlockId: string,
): CertificationProgress {
  const unlock = CERTIFICATION_UNLOCK_BY_ID.get(unlockId as CertificationUnlockId)
  if (!unlock) throw new Error('That Certification unlock does not exist.')
  if (progress.unlockedContentIds.includes(unlock.id)) {
    throw new Error('That Certification option is already unlocked.')
  }
  if (progress.points < unlock.cost) throw new Error('You do not have enough Certification points.')

  return {
    ...progress,
    points: progress.points - unlock.cost,
    unlockedContentIds: [...progress.unlockedContentIds, unlock.id],
  }
}
