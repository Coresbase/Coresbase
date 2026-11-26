import { parseSave, type SaveData } from '../game/save'

const KEY = 'coresbase.save.v1'

export function readGuestSave(): SaveData | null {
  let raw: string | null
  try {
    raw = window.localStorage.getItem(KEY)
  } catch (error) {
    throw new Error('Browser storage is unavailable.', { cause: error })
  }

  if (raw === null) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    throw new Error('The saved progress is unreadable. Starting a new game will replace it.', {
      cause: error,
    })
  }

  const save = parseSave(parsed)
  if (!save) {
    throw new Error('The saved progress is invalid or unsupported. Starting a new game will replace it.')
  }

  return save
}

export function writeGuestSave(save: SaveData): void {
  const validatedSave = parseSave(save)
  if (!validatedSave) throw new Error('Refusing to store invalid game progress.')

  try {
    window.localStorage.setItem(KEY, JSON.stringify(validatedSave))
  } catch (error) {
    throw new Error('Could not save progress in this browser. Check available storage.', {
      cause: error,
    })
  }
}

export function clearGuestSave(): void {
  try {
    window.localStorage.removeItem(KEY)
  } catch (error) {
    throw new Error('Could not clear the saved progress in this browser.', { cause: error })
  }
}
