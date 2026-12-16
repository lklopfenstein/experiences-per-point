import assert from 'node:assert/strict'
import { test } from 'node:test'
import { awardTotal, centsPerPoint, density, destinationScore, equivalents, generalizedCost, totalCash, transferCost, vacationYield } from '../src/math.ts'

const standard = { partnerUnits: 1, sourceUnits: 1, bonusBps: 0, increment: 1000, minimum: 0, cap: null }
const promo = { ...standard, bonusBps: 12500 }

test('full party round-trip totals require a return or an explicitly marked symmetric estimate', () => {
  assert.equal(awardTotal(18000, null, 4, 'round'), 72000)
  assert.equal(awardTotal(15500, null, 4, 'split'), null)
  assert.equal(awardTotal(15500, null, 4, 'symmetric'), 124000)
  assert.equal(awardTotal(15500, null, 4, 'one'), 62000)
  assert.equal(awardTotal(15500, 20000, 4, 'split'), 142000)
  assert.equal(awardTotal(-10, 2000, 4, 'split'), null)
  assert.equal(awardTotal(100, null, 0, 'round'), null)
})

test('transfer costs apply bonus, increment, ratio, minimum, cap, existing miles and floor rounding', () => {
  assert.deepEqual(transferCost(72000, 0, promo), { source: 32000, partnerUsed: 0, leftover: 0 })
  assert.deepEqual(transferCost(124000, 0, promo), { source: 56000, partnerUsed: 0, leftover: 2000 })
  assert.equal(transferCost(124000, 0, { ...promo, increment: 1 })?.source, 55112)
  assert.equal(transferCost(480000, 0, promo)?.source, 214000)
  assert.equal(transferCost(480000, 0, { ...promo, increment: 1 })?.source, 213334)
  assert.equal(transferCost(72000, 0, standard)?.source, 72000)
  assert.equal(transferCost(750, 0, { ...standard, sourceUnits: 4, partnerUnits: 3 })?.source, 1000)
  assert.deepEqual(transferCost(751, 1, { ...standard, sourceUnits: 4, partnerUnits: 3 }), { source: 1000, partnerUsed: 1, leftover: 0 })
  assert.equal(transferCost(751, 0, { ...standard, sourceUnits: 4, partnerUnits: 3, cap: 1999 }), null)
  assert.equal(transferCost(7, 0, { ...standard, minimum: 1001 })?.source, 2000)
  assert.deepEqual(transferCost(1000, 1500, { ...standard, cap: 0 }), { source: 0, partnerUsed: 1000, leftover: 0 })
  assert.equal(transferCost(1000, 0, { ...standard, increment: 0 }), null)
  assert.equal(transferCost(1000, 0, { ...standard, bonusBps: -1 }), null)
})

test('yield and opportunity cost retain the round-trip remainder and handle zero and negative inputs', () => {
  assert.deepEqual(vacationYield(200000, 0, 32000), { whole: 6, left: 8000, per100k: 3.125 })
  assert.deepEqual(vacationYield(300000, 0, 32000), { whole: 9, left: 12000, per100k: 3.125 })
  assert.equal(vacationYield(300000, 0, 56000)?.left, 20000)
  assert.equal(vacationYield(300000, 0, 56000)?.whole, 5)
  assert.equal(300000 - (32000 * 4 + 56000 * 3), 4000)
  assert.equal(vacationYield(200000, 10000, 32000)?.left, 40000)
  assert.equal(vacationYield(200000, 200001, 32000), null)
  assert.equal(vacationYield(200000, 0, 0), null)
  assert.deepEqual(equivalents(480000, 72000), { ratio: 480000 / 72000, whole: 6, left: 48000, difference: 480000 })
  assert.equal(equivalents(480000, 72000, 72000)?.ratio.toFixed(4), '5.6667')
  assert.equal(equivalents(72000, 72000, 480000)?.ratio.toFixed(4), '-5.6667')
  assert.equal(equivalents(480000, 0), null)
})

test('a moving sticker price changes CPP while experience and the cash comparator stay fixed', () => {
  const observed = [50000, 500000, 2000000].map(price => ({
    cpp: centsPerPoint(price, 0, 50000), rpv: centsPerPoint(50000, 0, 50000), epp: density(90, 50000, 10000)
  }))
  assert.deepEqual(observed, [{ cpp: 1, rpv: 1, epp: 18 }, { cpp: 10, rpv: 1, epp: 18 }, { cpp: 40, rpv: 1, epp: 18 }])
  assert.equal(centsPerPoint(1010000, 10000, 100000), 10)
  assert.equal(centsPerPoint(47500, 10000, 25000), 1.5)
  assert.equal(density(70, 100000, 10000), 7)
  assert.equal(density(95, 25000, 10000), 38)
  assert.equal(centsPerPoint(null, 0, 10000), null)
  assert.equal(centsPerPoint(50000, null, 10000), null)
  assert.equal(centsPerPoint(50000, 60000, 10000), -1)
  assert.equal(centsPerPoint(50000, 0, 0), null)
  assert.equal(centsPerPoint(500000, 0, 72000), 500000 / 72000)
  assert.equal(centsPerPoint(50000, 0, 32000), 1.5625)
})

test('experience, exploration and complete cash costs use explicit units and unknowns', () => {
  const weights = [25, 25, 20, 15, 10, 5]
  assert.equal(destinationScore(weights, weights.map(() => 10)), 100)
  assert.equal(destinationScore(weights, weights.map(() => 0)), 0)
  assert.equal(destinationScore([20, 80], [8, 10]), 96)
  assert.equal(destinationScore([20, 80], [8, null]), null)
  assert.equal(destinationScore([20, 79], [8, 10]), null)
  assert.equal(destinationScore([-10, 110], [8, 10]), null)
  assert.equal(density(96, 32000, 10000), 30)
  assert.equal(density(0, 32000, 10000), 0)
  assert.equal(density(96, 0, 10000), null)
  assert.equal(density(7, 32000, 100000), 21.875)
  assert.equal(density(28, 32000, 100000), 87.5)
  assert.equal(totalCash([10000, 80000, 20000, 35000, 10000, 5000]), 160000)
  assert.equal(totalCash([10000, null]), null)
  assert.equal(totalCash([10000, -1]), null)
  assert.equal(generalizedCost(160000, { airline: 72000, hotel: 5000 }, { airline: 1, hotel: .6 }), 235000)
  assert.equal(generalizedCost(160000, { airline: 72000, hotel: 5000 }, { airline: 1 }), null)
})
