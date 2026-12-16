import assert from 'node:assert/strict'
import { test } from 'node:test'
import { actualDate, dominates, MAX_TRIPS, objective, optimize, type Budget, type Goal, type Trip } from '../src/optimizer.ts'
import { portfolioDemo, weekendDemo } from '../src/sample.ts'

const { budget: exampleBudget, trips: exampleTrips } = portfolioDemo()
const baseBudget: Budget = { ...exampleBudget, minScore: 0, maxRepeats: 0, scenario: false, pto: 40, cash: 1000,
  currencies: [{ name: 'Air', balance: 10, reserve: 0 }] }
const make = (id: string, cost: number, score: number, extra: Partial<Trip> = {}): Trip => ({
  ...exampleTrips[1], id, title: id, destination: id, travelers: [id], cash: 0, points: { Air: cost },
  score, availability: 'entered', seats: 1, ...extra
})

test('five-trip demo, forced premium, budget sensitivity and tie-breaks', () => {
  const { budget, trips, force } = portfolioDemo()
  const { best, forced, alternatives } = optimize(trips, budget, force)
  assert.deepEqual(best.ids, ['E1', 'E2', 'E3', 'E4', 'E5'])
  assert.deepEqual(best.points, [360000])
  assert.equal(best.utility, 450)
  assert.equal(best.cash, 800000)
  assert.equal(best.pto, 25)
  assert.equal(best.days, 35)
  assert.equal(best.personDays, 140)
  assert.deepEqual(forced?.ids, ['L'])
  assert.equal(best.utility - forced!.utility, 360)
  assert.equal(best.days - forced!.days, 28)
  assert.equal(best.ids.length - forced!.ids.length, 4)
  assert.ok(alternatives.length > 0)
  assert.ok(alternatives.every(a => !dominates(best, a)))
  assert.deepEqual(optimize(trips, { ...budget, cash: 320000 }).best.ids, ['E1', 'E2'])
  assert.deepEqual(optimize(trips, { ...budget, pto: 10 }).best.ids, ['E1', 'E2'])
  assert.deepEqual(optimize(trips, { ...budget, cash: 160000, pto: 5 }).best.ids, ['E1'])
  assert.equal(optimize(trips, { ...budget, cash: 100000 }, 'L').forced, null)
  assert.equal(optimize(trips, { ...budget, scenario: false }).best.ids.length, 0)
})

test('exact search beats greedy score density and supports genuine premium preference', () => {
  const trap = [make('A', 6, 60), make('B', 5, 49), make('C', 5, 49)]
  assert.equal(optimize(trap, baseBudget).best.utility, 98)
  assert.deepEqual(optimize(trap, baseBudget).best.ids, ['B', 'C'])
  const sameTrip = [make('Premium', 10, 100, { group: 'same' }), make('Economy', 2, 20, { group: 'same' })]
  assert.deepEqual(optimize(sameTrip, baseBudget).best.ids, ['Premium'])
  const pareto = [make('A', 100000, 70, { group: 'same', cash: 10000 }), make('B', 25000, 95, { group: 'same', cash: 10000 })]
  assert.deepEqual(optimize(pareto, { ...baseBudget, cash: 10000, currencies: [{ name: 'Air', balance: 100000, reserve: 0 }] }).best.ids, ['B'])
})

test('all goals use the same hard constraints, including traveler overlap and separate currencies', () => {
  const x = make('X', 8, 70, { days: 7, novelty: 0, travelers: ['Primary'], cash: 100, pto: 3.5 })
  const y = make('Y', 1, 60, { days: 6, novelty: 10, travelers: ['primary'], cash: 100 })
  const z = make('Z', 0, 49, { days: 2, novelty: 100, cash: 100, points: { Hotel: 3 } })
  const b = { ...baseBudget, currencies: [{ name: 'Air', balance: 10, reserve: 2 }, { name: 'Hotel', balance: 4, reserve: 1 }] }
  assert.deepEqual(optimize([x, y, z], b).best.ids, ['X', 'Z'])
  assert.deepEqual(optimize([x, y, z], { ...b, goal: 'novelty' }).best.ids, ['Y', 'Z'])
  assert.deepEqual(optimize([x, y, z], { ...b, goal: 'days', pto: 10 }).best.ids, ['X', 'Z'])
  assert.deepEqual(optimize([x, y, z], { ...b, goal: 'count', minScore: 65 }).best.ids, ['X'])
  assert.deepEqual(optimize([x, y, z], { ...b, cash: 200, cashReserve: 100 }).best.ids, ['X'])
  assert.equal(optimize([z], { ...b, currencies: [{ name: 'Air', balance: 1000, reserve: 0 }] }, 'Z').forced, null)
  assert.deepEqual(optimize([make('Cash only', 0, 10, { cash: 20, points: {} })], baseBudget).best.ids, ['Cash only'])
})

test('trip eligibility checks dates, availability, budgets and preferences', () => {
  const t = make('Valid', 2, 80, { origin: 'LHR', layovers: 1, accessible: true })
  const b = { ...baseBudget, minComfort: 40, minDays: 3, origin: 'JFK, lhr', accessibleOnly: true, maxLayovers: 1,
    windowStart: '2027-02-01', windowEnd: '2027-02-28' }
  assert.equal(optimize([t], b).best.ids.length, 1)
  for (const [patch, reason] of [
    [{ cash: null }, /cash cost/],
    [{ seats: 0 }, /Insufficient seats/],
    [{ seats: null }, /Availability/],
    [{ availability: 'unavailable' }, /unavailable/],
    [{ end: '2027-02-30' }, /date range/],
    [{ days: 10 }, /against trip dates/],
    [{ days: 2 }, /minimum destination stay/],
    [{ accessible: false }, /Accessibility/],
    [{ origin: 'DEN' }, /airport/],
    [{ comfort: 20 }, /comfort/],
    [{ layovers: 2 }, /layovers/],
    [{ end: '2027-03-01' }, /date window/]
  ] as const) {
    const result = optimize([{ ...t, ...patch }], b, t.id)
    assert.equal(result.forced, null)
    assert.match(result.excluded.get(t.id) ?? '', reason)
  }
  assert.deepEqual(optimize([{ ...t, availability: 'estimate', seats: null }], { ...b, scenario: true }).best.ids, ['Valid'])
  assert.equal(actualDate('2028-02-29'), true)
  assert.equal(actualDate('2027-02-29'), false)
  const sameDestination = [make('A', 2, 90, { destination: 'Iceland' }), make('B', 2, 80, { destination: ' iceland ' })]
  assert.deepEqual(optimize(sameDestination, { ...baseBudget, maxRepeats: 1 }).best.ids, ['A'])
  assert.throws(() => optimize(sameDestination, { ...baseBudget, windowStart: '2027-02-01' }), /travel date/)
  assert.throws(() => optimize(Array.from({ length: MAX_TRIPS + 1 }, (_, i) => make(String(i), 1, 1)), baseBudget), /candidates/)
})

test('seeded random instances match exhaustive bitmask search for every goal and forced trip', () => {
  let seed = 672364
  const rand = (limit: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * limit)
  }
  for (let iteration = 0; iteration < 55; iteration++) {
    const budget = { ...baseBudget, pto: 4 + rand(10), cash: 5 + rand(30), cashReserve: 2, comfortWeight: 30,
      currencies: [{ name: 'Air', balance: 6 + rand(12), reserve: 2 }, { name: 'Hotel', balance: 3 + rand(8), reserve: 1 }] }
    const trips = Array.from({ length: 3 + rand(7) }, (_, i) => make(String(i), rand(10), rand(101), {
      travelers: ['Traveler ' + rand(4)], group: rand(3) > 1 ? 'Exclusive' : '',
      cash: rand(14), pto: rand(5), days: 1 + rand(7), comfort: rand(101), novelty: rand(101),
      points: { Air: rand(8), Hotel: rand(5) }
    }))
    for (const goal of ['utility', 'count', 'days', 'novelty'] as Goal[]) {
      let unrestricted = 0
      let required = -Infinity
      for (let mask = 0; mask < 2 ** trips.length; mask++) {
        const selected = trips.filter((_, i) => mask & (1 << i))
        const mayOverlap = selected.some((t, i) => selected.slice(i + 1).some(o =>
          t.travelers[0] === o.travelers[0] || Boolean(t.group && t.group === o.group)))
        if (mayOverlap) continue
        const sum = (fn: (t: Trip) => number) => selected.reduce((total, trip) => total + fn(trip), 0)
        if (sum(t => t.cash!) > budget.cash - budget.cashReserve || sum(t => t.pto) > budget.pto
          || budget.currencies.some(c => sum(t => t.points[c.name]) > c.balance - c.reserve)) continue
        const value = goal === 'utility' ? sum(t => t.score * 70 + t.comfort * 30) / 100
          : goal === 'count' ? selected.length : sum(t => t[goal])
        unrestricted = Math.max(unrestricted, value)
        if (mask & 1) required = Math.max(required, value)
      }
      const answer = optimize(trips, { ...budget, goal }, '0')
      assert.equal(objective(answer.best, goal), unrestricted)
      assert.equal(answer.forced ? objective(answer.forced, goal) : -Infinity, required)
    }
  }
})

test('shared plans respect the lower rating for the floor and the objective', () => {
  const trip = make('Iceland', 4, 99, { partnerScore: 22 })
  const options = { ...baseBudget, minScore: 60 }
  assert.equal(optimize([trip], options).best.ids.length, 0)
  assert.equal(optimize([trip], baseBudget).best.utility, 22)
  assert.equal(optimize([{ ...trip, partnerScore: 100 }], baseBudget).best.utility, 99)
  assert.equal(optimize([{ ...trip, partnerScore: null }], baseBudget).best.utility, 99)
  assert.equal(optimize([{ ...trip, partnerScore: 101 }], baseBudget).best.ids.length, 0)
})

test('100,000 miles for two buys five Boston weekends or three with the upgrade', () => {
  const { budget, trips, force } = weekendDemo()
  const { best, forced } = optimize(trips, budget, force)
  assert.equal(best.ids.length, 5)
  assert.deepEqual(best.points, [100000])
  assert.equal(best.cash, 400000)
  assert.equal(best.pto, 5)
  assert.equal(forced?.ids.length, 3)
  assert.deepEqual(forced?.points, [100000])
  assert.ok(forced?.ids.includes(force))
  assert.ok(!forced?.ids.includes('E1'))
  assert.equal(optimize(trips, { ...budget, pto: 1 }).best.ids.length, 1)
})
