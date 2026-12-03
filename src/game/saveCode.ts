import {
  parseCertificationProgress,
  type CertificationProgress,
} from './certification'
import { parseSave, type SaveData } from './save'

const PREFIX = 'CBSC1-'
const MAX_CODE_LENGTH = 100_000

export interface ImportedSaveCode {
  save: SaveData
  progression: CertificationProgress
}

function toBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')
}

function fromBase64Url(value: string): string {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) throw new Error('The save code contains invalid characters.')
  const base64 = value.replaceAll('-', '+').replaceAll('_', '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

export function exportSaveCode(save: SaveData, progression: CertificationProgress): string {
  const validatedSave = parseSave(save)
  const validatedProgression = parseCertificationProgress(progression)
  if (!validatedSave || !validatedProgression) {
    throw new Error('Cannot export invalid game or Certification progress.')
  }
  if (
    validatedSave.unlockedContentIds.some(
      (id) => !validatedProgression.unlockedContentIds.includes(id),
    )
  ) throw new Error('Cannot export a run with Certification unlocks missing from its profile.')
  const payload = JSON.stringify({
    format: 'coresbase-save-code',
    version: 1,
    save: validatedSave,
    progression: validatedProgression,
  })
  return PREFIX + toBase64Url(payload)
}

export function importSaveCode(input: string): ImportedSaveCode {
  const code = input.trim()
  if (code.length > MAX_CODE_LENGTH) throw new Error('The save code is too large to import.')
  if (!code.startsWith(PREFIX)) throw new Error('This is not a supported Coresbase save code.')

  let payload: unknown
  try {
    payload = JSON.parse(fromBase64Url(code.slice(PREFIX.length)))
  } catch (error) {
    throw new Error('The save code is unreadable or damaged.', { cause: error })
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new Error('The save code has an invalid format.')
  }
  const record = payload as Record<string, unknown>
  const save = parseSave(record.save)
  const progression = parseCertificationProgress(record.progression)
  if (record.format !== 'coresbase-save-code' || record.version !== 1 || !save || !progression) {
    throw new Error('The save code is invalid or from an unsupported version.')
  }
  if (save.unlockedContentIds.some((id) => !progression.unlockedContentIds.includes(id))) {
    throw new Error('The save code is missing Certification unlocks required by this run.')
  }
  return { save, progression }
}
