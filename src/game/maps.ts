import base from './maps/base.json'
import confluence from './maps/confluence.json'
import spiral from './maps/spiral.json'
import unlock from './maps/unlock.json'

export type Point = readonly [number, number]

export interface MapDefinition {
  id: string
  name: string
  description: string
  cols: number
  rows: number
  coreCell: Point
  routes: { id: string; waypoints: Point[] }[]
  blockedRegions: {
    label: string
    opensAfterWave: number
    cells: Point[]
  }[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPoint(value: unknown): value is Point {
  return Array.isArray(value) &&
    value.length === 2 &&
    value.every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))
}

function parseMap(input: unknown): MapDefinition {
  if (!isRecord(input)) throw new Error('Map data must be an object.')
  const { id, name, description, cols, rows, coreCell, routes, blockedRegions } = input
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof description !== 'string' ||
    !Number.isInteger(cols) ||
    !Number.isInteger(rows) ||
    !isPoint(coreCell) ||
    !Array.isArray(routes) ||
    routes.length === 0 ||
    !Array.isArray(blockedRegions)
  ) {
    throw new Error('Map data is missing required fields or has invalid dimensions.')
  }

  const routeIds = new Set<string>()
  const parsedRoutes = routes.map((route) => {
    if (!isRecord(route) || typeof route.id !== 'string' || !Array.isArray(route.waypoints)) {
      throw new Error(`Map "${id}" has an invalid route.`)
    }
    if (routeIds.has(route.id)) throw new Error(`Map "${id}" contains duplicate route IDs.`)
    routeIds.add(route.id)
    if (route.waypoints.length < 2 || !route.waypoints.every(isPoint)) {
      throw new Error(`Route "${route.id}" in map "${id}" needs at least two valid waypoints.`)
    }
    return { id: route.id, waypoints: route.waypoints as Point[] }
  })

  const parsedRegions = blockedRegions.map((region) => {
    if (
      !isRecord(region) ||
      typeof region.label !== 'string' ||
      !Number.isInteger(region.opensAfterWave) ||
      !Array.isArray(region.cells) ||
      region.cells.length === 0 ||
      !region.cells.every(isPoint)
    ) {
      throw new Error(`Map "${id}" has an invalid blocked region.`)
    }
    return {
      label: region.label,
      opensAfterWave: region.opensAfterWave as number,
      cells: region.cells as Point[],
    }
  })

  return {
    id,
    name,
    description,
    cols: cols as number,
    rows: rows as number,
    coreCell,
    routes: parsedRoutes,
    blockedRegions: parsedRegions,
  }
}

export const MAPS = [base, confluence, spiral, unlock].map(parseMap)
export const DEFAULT_MAP_ID = 'perimeter'

export function getMap(id: string): MapDefinition {
  const map = MAPS.find((candidate) => candidate.id === id)
  if (!map) throw new Error(`Unknown map "${id}".`)
  return map
}

export function buildRoute(waypoints: Point[]) {
  const cumulative = [0]
  const cells = new Set<string>()
  let total = 0

  for (let index = 1; index < waypoints.length; index++) {
    const [x0, y0] = waypoints[index - 1]
    const [x1, y1] = waypoints[index]
    const length = Math.hypot(x1 - x0, y1 - y0)
    total += length
    cumulative.push(total)
    const steps = Math.ceil(length / 0.25)
    for (let step = 0; step <= steps; step++) {
      const progress = step / steps
      const col = Math.floor(x0 + (x1 - x0) * progress)
      const row = Math.floor(y0 + (y1 - y0) * progress)
      if (col >= 0 && row >= 0) cells.add(`${col},${row}`)
    }
  }

  return { cumulative, total, cells }
}

export function positionAt(waypoints: Point[], route: ReturnType<typeof buildRoute>, distance: number): Point {
  if (distance <= 0) return waypoints[0]
  if (distance >= route.total) return waypoints[waypoints.length - 1]

  let segment = 1
  while (segment < route.cumulative.length - 1 && route.cumulative[segment] < distance) segment++
  const start = waypoints[segment - 1]
  const end = waypoints[segment]
  const progress = (distance - route.cumulative[segment - 1]) /
    (route.cumulative[segment] - route.cumulative[segment - 1])
  return [
    start[0] + (end[0] - start[0]) * progress,
    start[1] + (end[1] - start[1]) * progress,
  ]
}
