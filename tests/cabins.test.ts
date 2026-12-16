import { test } from 'node:test'
import assert from 'node:assert/strict'
import { boston, cabinTrips } from '../src/cabins.ts'
import { centsPerPoint } from '../src/math.ts'

test('CMH–BOS first class doubles cents per mile but consumes three round trips', () => {
  const { miles, first, economy, firstFare, economyFare, fee, cost, budget, weekends } = boston
  assert.equal(centsPerPoint(firstFare, fee, first), 2)
  assert.equal(centsPerPoint(economyFare, fee, economy), 1)
  assert.equal((first - economy) / economy, 2)
  assert.deepEqual(cabinTrips(miles, economy, weekends, budget, cost), { flights: 3, trips: 3, left: 0, spent: 120000 })
  assert.deepEqual(cabinTrips(miles, first, weekends, budget, cost), { flights: 1, trips: 1, left: 0, spent: 40000 })
})

test('whole trips respect cash, cost, calendar and remaining miles', () => {
  assert.deepEqual(cabinTrips(30000, 10000, 1, 120000, 40000), { flights: 3, trips: 1, left: 20000, spent: 40000 })
  assert.equal(cabinTrips(30000, 10000, 3, 119999, 40000)?.trips, 2)
  assert.equal(cabinTrips(29999, 10000, 3, 0, 0)?.trips, 2)
  assert.equal(cabinTrips(30000, 10000, 0, 120000, 40000)?.trips, 0)
  assert.equal(cabinTrips(30000, 10000, 3, 0, 40000)?.trips, 0)
  assert.equal(cabinTrips(30000, 0, 3, 120000, 40000), null)
  assert.equal(cabinTrips(30000, 10000, -1, 120000, 40000), null)
  assert.equal(cabinTrips(30000, 10000, 0.5, 120000, 40000), null)
})
