export const LOADOUTS = [
  {
    id: 'blue-team-lead',
    name: 'Blue Team Lead',
    description: 'Upgrades cost 15% less.',
    upgradeCostMultiplier: 0.85,
    stealthDetectionFraction: 0,
    sellRefundFraction: 0.6,
  },
  {
    id: 'soc-analyst',
    name: 'SOC Analyst',
    description: 'Stealth threats are revealed when they enter half of any defense’s range.',
    upgradeCostMultiplier: 1,
    stealthDetectionFraction: 0.5,
    sellRefundFraction: 0.6,
  },
  {
    id: 'pen-tester',
    name: 'Pen Tester',
    description: 'Selling defenses returns 80% of their invested cost.',
    upgradeCostMultiplier: 1,
    stealthDetectionFraction: 0,
    sellRefundFraction: 0.8,
  },
  {
    id: 'threat-researcher',
    name: 'Threat Researcher',
    description: 'Stealth threats are revealed within one-third of any defense’s range.',
    upgradeCostMultiplier: 1,
    stealthDetectionFraction: 1 / 3,
    sellRefundFraction: 0.6,
    unlockId: 'threat-researcher',
  },
] as const

export type LoadoutId = typeof LOADOUTS[number]['id']
export const DEFAULT_LOADOUT_ID: LoadoutId = 'blue-team-lead'
export const LOADOUT_BY_ID = new Map(LOADOUTS.map((loadout) => [loadout.id, loadout]))

export const INCIDENTS = [
  {
    id: 'none',
    name: 'No Incident',
    description: 'Play without an extra challenge.',
    startingBudgetMultiplier: 1,
    buildCostMultiplier: 1,
    upgradeCostMultiplier: 1,
    killRewardMultiplier: 1,
    extraZeroDaysPerWave: 0,
  },
  {
    id: 'zero-day-season',
    name: 'Zero-day Season',
    description: 'Two extra Zero-days arrive each wave; threat kill rewards are 25% higher.',
    startingBudgetMultiplier: 1,
    buildCostMultiplier: 1,
    upgradeCostMultiplier: 1,
    killRewardMultiplier: 1.25,
    extraZeroDaysPerWave: 2,
  },
  {
    id: 'budget-freeze',
    name: 'Budget Freeze',
    description: 'Start with 30% less budget; threat kill rewards are 35% higher.',
    startingBudgetMultiplier: 0.7,
    buildCostMultiplier: 1,
    upgradeCostMultiplier: 1,
    killRewardMultiplier: 1.35,
    extraZeroDaysPerWave: 0,
  },
  {
    id: 'supply-chain-attack',
    name: 'Supply Chain Attack',
    description: 'Builds and upgrades cost 20% more; threat kill rewards are 30% higher.',
    startingBudgetMultiplier: 1,
    buildCostMultiplier: 1.2,
    upgradeCostMultiplier: 1.2,
    killRewardMultiplier: 1.3,
    extraZeroDaysPerWave: 0,
  },
] as const

export type IncidentId = typeof INCIDENTS[number]['id']
export const DEFAULT_INCIDENT_ID: IncidentId = 'none'
export const INCIDENT_BY_ID = new Map(INCIDENTS.map((incident) => [incident.id, incident]))
