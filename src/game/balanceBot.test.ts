import { describe, expect, it } from 'vitest'
import { createGame, PerimeterCore, type CoreGame } from './core'
import type { DefenseType } from './save'
import { buildRoute, positionAt } from './maps'

const DAMAGE_DEFENSES = ['firewall', 'antivirus', 'sandbox', 'hunter'] as const
const STEALTH_THREATS = new Set(['zeroday', 'apt'])

function routeSamples(game: CoreGame): (readonly [number, number])[] {
  return game.map.routes.flatMap((route) => {
    const geometry = buildRoute(route.waypoints)
    const samples: (readonly [number, number])[] = []
    for (let distance = 0; distance <= geometry.total; distance += 1.5) {
      samples.push(positionAt(route.waypoints, geometry, distance))
    }
    return samples
  })
}

function buildBot(game: CoreGame, onlyDefense?: DefenseType) {
  const samples = routeSamples(game)
  const nextWave = PerimeterCore.waveSummary(game.wave + 1, game.config.mode)
  const hasStealthThreat = nextWave.some(({ type }) => STEALTH_THREATS.has(String(type)))
  const currentCoverage = samples.map(([px, py]) => game.towers.filter((tower) => {
    const stats = PerimeterCore.towerStats(tower.type, tower.level, tower.branch)
    const dx = px - tower.c - 0.5
    const dy = py - tower.r - 0.5
    return stats.damage > 0 && dx * dx + dy * dy <= stats.range * stats.range
  }).length)
  let built = true
  while (built) {
    built = false
    let best: { type: string; c: number; r: number; score: number } | null = null
    const defenses = onlyDefense ? [onlyDefense] : DAMAGE_DEFENSES
    for (const type of defenses) {
      const definition = PerimeterCore.DEFS[type]
      const buildCost = Math.ceil(definition.cost * game.costMultiplier(type, 'build'))
      if (game.money < buildCost) continue
      const stats = PerimeterCore.towerStats(type, 1, null)
      const dps = stats.damage / stats.rate
      const bonus = type === 'antivirus' ? 1.12 : 1
      for (let r = 0; r < game.map.rows; r++) {
        for (let c = 0; c < game.map.cols; c++) {
          if (!game.checkPlace(type, c, r).ok) continue
          const x = c + 0.5
          const y = r + 0.5
          let coverage = 0
          for (let index = 0; index < samples.length; index++) {
            const [px, py] = samples[index]
            const dx = px - x
            const dy = py - y
            const distanceSq = dx * dx + dy * dy
            if (distanceSq > stats.range * stats.range) continue
            coverage += 1 / (1 + currentCoverage[index])
          }
          const stealthPriority = hasStealthThreat && stats.stealthHit ? 5 : 1
          const score = coverage * dps * bonus * stealthPriority / buildCost
          if (!best || score > best.score) best = { type, c, r, score }
        }
      }
    }
    if (best) {
      const result = game.place(best.type, best.c, best.r)
      if (result.ok) built = true
    }
  }
}

function runBalanceTrial(
  mapId: string,
  difficulty: 'analyst' | 'architect',
  seed: number,
  onlyDefense?: DefenseType,
) {
  const game = createGame(seed, { mapId, difficulty })
  for (let wave = 0; wave < game.waveLimit; wave++) {
    buildBot(game, onlyDefense)
    game.startWave()
    let frames = 0
    while (game.state === 'wave' && frames < 12_000) {
      game.update(0.1)
      frames++
    }
    if (game.state === 'patch' && game.patchOffer.length) {
      const choice = game.patchOffer[(seed + game.wave) % game.patchOffer.length]
      game.choosePatch(choice)
    }
    if (game.state === 'lost' || frames >= 12_000) {
      return {
        won: false,
        wave: game.wave,
        state: game.state,
        integrity: game.integrity,
        towers: game.towers.map((tower) => tower.type),
      }
    }
  }
  return { won: game.state === 'won', wave: game.wave, state: game.state }
}

describe('automated balance bot', () => {
  it('wins every map on Analyst and loses most Architect runs', () => {
    const analystResults = PerimeterCore.MAPS.map((map) => ({
      map: map.id,
      ...runBalanceTrial(map.id, 'analyst', 41),
    }))
    const architectResults = PerimeterCore.MAPS.flatMap((map) =>
      [41, 73].map((seed) => ({
        map: map.id,
        ...runBalanceTrial(map.id, 'architect', seed),
      })),
    )

    expect(analystResults.filter((result) => result.won), JSON.stringify(analystResults)).toHaveLength(4)
    expect(architectResults.filter((result) => result.won).length, JSON.stringify(architectResults)).toBeLessThan(4)
  }, 120_000)

  it('has no single damage defense that wins every map on Analyst', () => {
    const singleDefenseResults = DAMAGE_DEFENSES.map((defense) => ({
      defense,
      results: PerimeterCore.MAPS.map((map) => ({
        map: map.id,
        ...runBalanceTrial(map.id, 'analyst', 41, defense),
      })),
    }))

    expect(
      singleDefenseResults.filter((strategy) => strategy.results.every((result) => result.won)),
      JSON.stringify(singleDefenseResults),
    ).toHaveLength(0)
  }, 90_000)
})
