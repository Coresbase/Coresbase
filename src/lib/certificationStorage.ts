import {
  EMPTY_CERTIFICATION_PROGRESS,
  parseCertificationProgress,
  type CertificationProgress,
} from '../game/certification'

const KEY = 'coresbase.certification.v1'

export function readCertificationProgress(): CertificationProgress {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(KEY)
  } catch (error) {
    throw new Error('Could not access Certification progress in this browser.', { cause: error })
  }
  if (raw === null) return { ...EMPTY_CERTIFICATION_PROGRESS, unlockedContentIds: [], awardedRunIds: [] }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    throw new Error('Certification progress is unreadable.', { cause: error })
  }
  const progress = parseCertificationProgress(parsed)
  if (!progress) throw new Error('Certification progress has an invalid or unsupported format.')
  return progress
}

export function writeCertificationProgress(progress: CertificationProgress): void {
  const validated = parseCertificationProgress(progress)
  if (!validated) throw new Error('Refusing to store invalid Certification progress.')
  try {
    window.localStorage.setItem(KEY, JSON.stringify(validated))
  } catch (error) {
    throw new Error('Could not save Certification progress in this browser.', { cause: error })
  }
}
