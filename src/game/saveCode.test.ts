import { describe, expect, it } from 'vitest'
import {
  EMPTY_CERTIFICATION_PROGRESS,
  type CertificationProgress,
} from './certification'
import { createGame } from './core'
import { exportSave } from './save'
import { exportSaveCode, importSaveCode } from './saveCode'

describe('portable save codes', () => {
  it('round-trips a versioned save and Certification profile', () => {
    const save = exportSave(createGame(81))
    const progression: CertificationProgress = {
      ...EMPTY_CERTIFICATION_PROGRESS,
      points: 17,
      unlockedContentIds: ['forensics-beacon'],
    }
    const decoded = importSaveCode(exportSaveCode(save, progression))

    expect(decoded.save).toEqual(save)
    expect(decoded.progression).toEqual(progression)
  })

  it('rejects unsupported, malformed, and altered save codes', () => {
    const save = exportSave(createGame(82))
    const code = exportSaveCode(save, EMPTY_CERTIFICATION_PROGRESS)
    const corrupted = code.slice(0, 6) + (code[6] === 'A' ? 'B' : 'A') + code.slice(7)

    expect(() => importSaveCode('old-code')).toThrow(/not a supported/)
    expect(() => importSaveCode('CBSC1-not-valid!')).toThrow(/unreadable or damaged/)
    expect(() => importSaveCode(corrupted)).toThrow()
    expect(() => importSaveCode('CBSC1-' + 'a'.repeat(100_001))).toThrow(/too large/)
  })

  it('rejects a run save whose unlocked content is missing from its profile', () => {
    const save = exportSave(createGame(83, { unlockedContentIds: ['forensics-beacon'] }))

    expect(() => exportSaveCode(save, EMPTY_CERTIFICATION_PROGRESS)).toThrow(/missing from its profile/)
  })
})
