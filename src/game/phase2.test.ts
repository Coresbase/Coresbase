import { describe, expect, it } from 'vitest'
import { createGame, PerimeterCore } from './core'
import { MAPS } from './maps'
import { scoreEndlessRun } from './scoreboard'

describe('Phase 2 maps and run modes', () => {
  it('loads four editable maps including a merged two-route map and a long spiral', () => {
    expect(MAPS).toHaveLength(4)
    expect(MAPS.find((map) => map.id === 'confluence')?.routes).toHaveLength(2)
    const spiral = MAPS.find((map) => map.id === 'spiral')
    const base = MAPS.find((map) => map.id === 'perimeter')
    expect(spiral).toBeDefined()
    expect(base).toBeDefined()
    expect(spiral!.routes[0].waypoints.length).toBeGreaterThan(base!.routes[0].waypoints.length)
  })

  it('locks the third map region through wave 6 and opens it after the clear', () => {
    const game = createGame(1, { mapId: 'unlock' })
    expect(game.checkPlace('firewall', 6, 6)).toEqual({ ok: false, reason: 'blocked' })
    game.wave = 6
    game.state = 'wave'
    expect(game.checkPlace('firewall', 6, 6)).toEqual({ ok: false, reason: 'blocked' })
    game.state = 'build'
    expect(game.checkPlace('firewall', 6, 6).ok).toBe(true)
  })

  it('uses difficulty-specific budgets and campaign lengths; Endless has no wave cap', () => {
    const analyst = createGame(1, { difficulty: 'analyst' })
    const architect = createGame(1, { difficulty: 'architect' })
    const endless = createGame(1, { mode: 'endless' })

    expect(analyst.money).toBeGreaterThan(architect.money)
    expect(analyst.waveLimit).toBe(10)
    expect(architect.waveLimit).toBe(15)
    expect(endless.waveLimit).toBe(Infinity)
    expect(endless.startWave()).toBe(true)
  })

  it('increases wave-group counts after each Endless cycle', () => {
    const firstCycle = PerimeterCore.groupsForWave(1, 'endless')
    const secondCycle = PerimeterCore.groupsForWave(PerimeterCore.WAVES.length + 1, 'endless')

    expect(Number(secondCycle[0][1])).toBeGreaterThan(Number(firstCycle[0][1]))
  })

  it('diverts a threat to a Honeypot and returns it to its exact lane point once', () => {
    const game = createGame(11)
    game.recordEvents = true
    const placed = game.place('honeypot', 1, 2)
    if (!placed.ok) throw new Error('Expected the Honeypot to be placeable.')
    const threat = game.spawn('phish', 1, 'main')
    const original = { x: threat.x, y: threat.y, dist: threat.dist }

    game.update(1 / 60)
    expect(threat.detour?.phase).toBe('to-decoy')

    for (let frame = 0; frame < 500 && threat.detour; frame++) game.update(1 / 60)

    expect(threat.detour).toBeNull()
    expect(threat.x).toBeCloseTo(original.x, 6)
    expect(threat.y).toBeCloseTo(original.y, 6)
    expect(threat.dist).toBe(original.dist)
    expect(threat.luredBy).toContain(placed.tower.id)
    game.update(1 / 60)
    expect(threat.detour).toBeNull()
    expect(game.events.some((event) => event.type === 'divert')).toBe(true)
  })

  it('routes threats down both entries on Confluence', () => {
    const game = createGame(3, { mapId: 'confluence' })
    game.wave = 1
    game.startWave()
    for (let frame = 0; frame < 500; frame++) game.update(1 / 60)
    const routeIds = new Set(game.enemies.map((enemy) => enemy.routeId))
    expect(routeIds.size).toBeGreaterThan(1)
  })

  it('gives the Botnet Herder a repeatable swarm summon ability', () => {
    const game = createGame(5)
    const herder = game.spawn('herder', 9, 'main')
    game.update(3.21)

    expect(game.enemies.filter((enemy) => enemy.type === 'botnet')).toHaveLength(3)
    expect(herder.summonTimer).toBeLessThan(3.2)
  })

  it('lets the APT adapt to the defense type dealing the most damage', () => {
    const game = createGame(6)
    game.recordEvents = true
    const apt = game.spawn('apt', 12, 'main')
    game.damage(apt, 50, null, 'firewall')
    game.damage(apt, 50, null, 'firewall')

    expect(apt.adaptedType).toBe('firewall')
    expect(game.events.some((event) => event.type === 'adapt')).toBe(true)
    const hpAfterAdapt = apt.hp
    game.damage(apt, 50, null, 'firewall')
    expect(hpAfterAdapt - apt.hp).toBeLessThan(50)
  })

  it('computes a deterministic local Endless score', () => {
    expect(scoreEndlessRun(10, 20, 12)).toBe(1500)
    expect(scoreEndlessRun(0, 0, 20)).toBe(500)
  })
})
