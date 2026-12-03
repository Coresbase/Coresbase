import { describe, expect, it } from 'vitest'
import {
  awardCertificationPoints,
  certificationPointsForRun,
  CERTIFICATION_UNLOCKS,
  EMPTY_CERTIFICATION_PROGRESS,
  parseCertificationProgress,
  purchaseCertificationUnlock,
} from './certification'

describe('Certification progression', () => {
  it('awards run points once and gives extra points for skill and risk', () => {
    const run = {
      runId: 'run-test',
      won: true,
      mode: 'campaign' as const,
      difficulty: 'architect' as const,
      incident: 'budget-freeze',
      wavesCleared: 15,
      kills: 45,
    }

    expect(certificationPointsForRun(run)).toBe(29)
    const first = awardCertificationPoints(EMPTY_CERTIFICATION_PROGRESS, run)
    const repeated = awardCertificationPoints(first.progress, run)
    expect(first.awarded).toBe(29)
    expect(repeated.awarded).toBe(0)
    expect(repeated.progress.points).toBe(29)
  })

  it('spends points to unlock options once without granting gameplay stats', () => {
    const unlocked = purchaseCertificationUnlock(
      { ...EMPTY_CERTIFICATION_PROGRESS, points: 12 },
      'forensics-beacon',
    )
    expect(unlocked).toMatchObject({
      points: 0,
      unlockedContentIds: ['forensics-beacon'],
    })
    expect(() => purchaseCertificationUnlock(unlocked, 'forensics-beacon')).toThrow(/already unlocked/)
    expect(() => purchaseCertificationUnlock(unlocked, 'signal-correlation')).toThrow(/not have enough/)
    expect(CERTIFICATION_UNLOCKS.map((unlock) => unlock.category)).toEqual([
      'defense',
      'loadout',
      'patch',
    ])
  })

  it('rejects malformed or duplicate profile data', () => {
    expect(parseCertificationProgress({ ...EMPTY_CERTIFICATION_PROGRESS, points: -1 })).toBeNull()
    expect(parseCertificationProgress({
      ...EMPTY_CERTIFICATION_PROGRESS,
      unlockedContentIds: ['forensics-beacon', 'forensics-beacon'],
    })).toBeNull()
  })
})
