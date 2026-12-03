import { describe, expect, it } from 'vitest'
import { createGame, PerimeterCore } from './core'
import { PATCHES } from './patches'

describe('Week 8 run Patches', () => {
  it('defines twenty unique Patches with rarity and gameplay hooks', () => {
    expect(PATCHES).toHaveLength(21)
    expect(new Set(PATCHES.map((patch) => patch.id)).size).toBe(21)
    expect(PATCHES.filter((patch) => !patch.unlockId)).toHaveLength(20)
    expect(PATCHES.every((patch) => patch.name && patch.decision && patch.effects.length > 0)).toBe(true)
  })
})

describe('Week 9 loadouts and Incidents', () => {
  it('applies the Blue Team Lead upgrade discount and Pen Tester refund', () => {
    const blueTeam = createGame(21, { loadout: 'blue-team-lead' })
    const tower = blueTeam.place('firewall', 5, 0)
    if (!tower.ok) throw new Error('Expected the test defense to be placed.')
    expect(blueTeam.getUpgradeCost('firewall', 1)).toBe(
      Math.ceil((PerimeterCore.upgradeCost('firewall', 1) ?? 0) * 0.85),
    )

    const penTester = createGame(22, { loadout: 'pen-tester' })
    const placed = penTester.place('firewall', 5, 0)
    if (!placed.ok) throw new Error('Expected the test defense to be placed.')
    const beforeSale = penTester.money
    penTester.sell(placed.tower.id)
    expect(penTester.money - beforeSale).toBe(Math.floor(placed.tower.invested * 0.8))
  })

  it('reveals stealth threats within half range for the SOC Analyst', () => {
    const game = createGame(23, { loadout: 'soc-analyst' })
    const placed = game.place('firewall', 5, 0)
    if (!placed.ok) throw new Error('Expected the test defense to be placed.')
    const threat = game.spawn('zeroday', 1, 'main')
    threat.x = placed.tower.x + PerimeterCore.towerStats('firewall', 1, null).range * 0.49
    threat.y = placed.tower.y

    game.update(0)
    expect(threat.revealed).toBe(true)

    threat.x = placed.tower.x + PerimeterCore.towerStats('firewall', 1, null).range * 0.51
    game.update(0)
    expect(threat.revealed).toBe(false)
  })

  it('applies Incident budget, spawn, cost, and reward modifiers', () => {
    const frozen = createGame(24, { incident: 'budget-freeze' })
    expect(frozen.money).toBe(Math.floor(PerimeterCore.DIFFICULTIES.engineer.budget * 0.7))
    const zeroDaySeason = createGame(25, { incident: 'zero-day-season' })
    zeroDaySeason.startWave()
    zeroDaySeason.update(4)
    expect(zeroDaySeason.enemies.filter((enemy) => enemy.type === 'zeroday')).toHaveLength(2)

    const supplyChain = createGame(26, { incident: 'supply-chain-attack' })
    expect(supplyChain.costMultiplier('firewall', 'build')).toBeCloseTo(1.2)
    expect(supplyChain.getUpgradeCost('firewall', 1)).toBe(
      Math.ceil((PerimeterCore.upgradeCost('firewall', 1) ?? 0) * 1.2 * 0.85),
    )

    const rewardGame = createGame(27, { incident: 'budget-freeze' })
    const threat = rewardGame.spawn('phish', 1, 'main')
    const beforeKill = rewardGame.money
    rewardGame.damage(threat, threat.hp)
    expect(rewardGame.money - beforeKill).toBe(Math.round(threat.reward * 1.35))
  })
})

describe('Week 8 run Patches', () => {
  it('only offers certification Patches after their option is unlocked', () => {
    const locked = createGame(16)
    locked.patchIds = PATCHES.filter((patch) => patch.id !== 'signal-correlation').map((patch) => patch.id)
    expect(locked.drawPatchOffer()).not.toContain('signal-correlation')

    const unlocked = createGame(16, { unlockedContentIds: ['signal-correlation'] })
    unlocked.patchIds = locked.patchIds.slice()
    expect(unlocked.drawPatchOffer()).toContain('signal-correlation')
  })

  it('offers three distinct Patches after a cleared wave and requires one choice', () => {
    const game = createGame(17)
    game.recordEvents = true
    game.wave = 1
    game.state = 'wave'
    game.pendingClears = [1]
    game.update(1 / 60)

    expect(game.state).toBe('patch')
    expect(game.patchOffer).toHaveLength(3)
    expect(new Set(game.patchOffer).size).toBe(3)
    expect(game.startWave()).toBe(false)
    expect(game.choosePatch('not-a-patch').ok).toBe(false)

    const offeredPatch = game.patchOffer[0]
    if (!offeredPatch) throw new Error('Expected a Patch to be offered.')
    const selected = game.choosePatch(offeredPatch)
    expect(selected.ok).toBe(true)
    expect(game.state).toBe('build')
    expect(game.patchIds).toHaveLength(1)
  })

  it('applies Zero Trust range and price effects to newly built defenses', () => {
    const game = createGame(2)
    game.patchIds = ['zero-trust']
    const baseRange = PerimeterCore.towerStats('firewall', 1, null).range
    const result = game.place('firewall', 5, 0)

    expect(game.costMultiplier('firewall', 'build')).toBeCloseTo(1.15)
    expect(game.money).toBe(142)
    expect(result.ok).toBe(true)
    expect(game.getTowerStats('firewall', 1).range).toBeCloseTo(baseRange * 1.2)
  })

  it('lets an Antivirus ignore armor after Signature Update', () => {
    const game = createGame(3)
    game.patchIds = ['signature-update']
    const malware = game.spawn('malware', 1, 'main')
    const before = malware.hp

    game.damage(malware, 20, null, 'antivirus')

    expect(before - malware.hp).toBe(20)
  })

  it('limits Hot Standby to the first sale in each between-wave period', () => {
    const game = createGame(4)
    game.patchIds = ['hot-standby']
    const first = game.place('firewall', 5, 0)
    const second = game.place('firewall', 6, 0)
    if (!first.ok || !second.ok) throw new Error('Expected both test defenses to be placeable.')

    const cashAfterBuild = game.money
    game.sell(first.tower.id)
    expect(game.money - cashAfterBuild).toBe(first.tower.invested)

    const cashBeforeSecondSale = game.money
    game.sell(second.tower.id)
    expect(game.money - cashBeforeSecondSale).toBe(Math.floor(second.tower.invested * 0.6))
  })

  it('makes Honeynet Rate Limiters deal damage', () => {
    const game = createGame(5)
    game.patchIds = ['honeynet']

    expect(game.getTowerStats('ratelimiter', 1).damage).toBe(4)
    expect(game.getTowerStats('ratelimiter', 1).rate).toBe(0.9)
  })
})
