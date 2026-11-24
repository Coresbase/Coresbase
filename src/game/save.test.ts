import { describe, expect, it } from 'vitest'
import { createGame, PerimeterCore } from './core'
import { exportSave, loadSave, parseSave } from './save'

describe('guest save format', () => {
  it('restores between-wave game progress and defense upgrades', () => {
    const game = createGame(7)
    const placed = game.place('firewall', 5, 0)
    if (!placed.ok) throw new Error('Expected the test defense to be placed.')
    game.upgrade(placed.tower.id)
    game.upgrade(placed.tower.id)
    game.chooseBranch(placed.tower.id, 'alpha')
    game.setTargetMode(placed.tower.id, 'strongest')
    game.wave = 3  
    game.money = 123
    game.integrity = 17

    const save = exportSave(game)
    const restored = exportSave(loadSave(save))

    expect({ ...restored, updatedAt: 0 }).toEqual({ ...save, updatedAt: 0 })
  })

  it('rejects invalid values, lane placements, and duplicate tower cells', () => {
    const good = exportSave(createGame(1))

    expect(parseSave({ ...good, money: -5 })).toBeNull()
    expect(parseSave({ ...good, wave: 99 })).toBeNull()
    expect(parseSave({
      ...good,
      towers: [{ type: 'firewall', c: 5, r: 1, level: 1 }],
    })).toBeNull()
    expect(parseSave({
      ...good,
      towers: [
        { type: 'firewall', c: 5, r: 0, level: 1 },
        { type: 'antivirus', c: 5, r: 0, level: 1 },
      ],
    })).toBeNull()
  })

  it('restores a completed campaign as completed', () => {
    const game = createGame(11)
    game.wave = PerimeterCore.WAVES.length
    game.state = 'won'

    const restored = loadSave(exportSave(game))

    expect(restored.state).toBe('won')
    expect(restored.wave).toBe(PerimeterCore.WAVES.length)
  })
})
