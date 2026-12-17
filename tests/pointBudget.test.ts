import assert from 'node:assert/strict'
import { test } from 'node:test'
import { programs, rates } from '../src/partners.ts'
import { fitTrips, tripPrice, type Fare } from '../src/pointBudget.ts'

const program = (id: string) => programs.find(p => p.id === id)!
const fare: Fare = { people: 4, points: 6000, group: false, partner: '', bonusBps: 0 }

test('group prices count once and per-person prices count each passenger', () => {
  assert.equal(tripPrice(fare)?.cost, 24000)
  assert.deepEqual(tripPrice(fare), tripPrice({ ...fare, group: true, points: 24000 }))
  for (const bad of [{ people: 0 }, { points: -1 }, { points: 0.5 }, { bonusBps: 2500 }]) {
    assert.equal(tripPrice({ ...fare, ...bad }), null)
  }
})

test('apply bonuses to the actual ratio and round only the whole group transfer', () => {
  const jetblue = { ...fare, partner: 'jetblue' } as const
  assert.equal(tripPrice(jetblue, program('amex'))?.cost, 30000)
  assert.deepEqual(tripPrice({ ...jetblue, bonusBps: 2500 }, program('amex')),
    { award: 24000, cost: 24000, saved: 6000, leftover: 0 })
  assert.deepEqual(tripPrice({ ...jetblue, points: 6125, bonusBps: 2500 }, program('amex')),
    { award: 24500, cost: 25000, saved: 6000, leftover: 500 })
  assert.equal(tripPrice({ ...fare, partner: 'accor' }, program('bilt'))?.cost, 36000)
  assert.equal(tripPrice({ ...fare, partner: 'southwest', points: 100 }, program('bilt'))?.cost, 2000)
})

test('missing rates, unsupported transfers and ambiguous cards never default to parity', () => {
  const hyatt = { ...fare, partner: 'hyatt' } as const
  assert.equal(tripPrice(hyatt), null)
  assert.equal(tripPrice(hyatt, program('amex')), null)
  assert.equal(tripPrice(hyatt, program('chase')), null)
  assert.equal(tripPrice(hyatt, program('chase'), 1)?.cost, 32000)
  assert.equal(tripPrice({ ...fare, partner: 'accor' }, program('hsbc')), null)
  assert.equal(tripPrice({ ...fare, partner: 'jetblue' }, program('citi'), 1)?.cost, 35000)
  for (const p of programs) for (const partner of p.partners) {
    if (partner === 'shop') continue
    rates(p, partner).forEach(([from, to], card) => {
      const price = tripPrice({ ...fare, partner, points: to, people: 2 }, p, card)
      assert.equal(price?.cost, 2 * from, p.id + ' ' + partner)
    })
  }
})

test('maximize complete trips, keep ties in entry order and report the gap for all trips', () => {
  assert.deepEqual(fitTrips(42000, [40000,24000,18000,24000]),
    { included: new Set([2,1]), total: 106000, left: 0, short: 64000 })
  assert.deepEqual(fitTrips(0, [18000]), { included: new Set(), total: 18000, left: 0, short: 18000 })
  assert.equal(fitTrips(1000, [0]), null)
})
