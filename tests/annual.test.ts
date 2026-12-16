import { test } from 'node:test'
import assert from 'node:assert/strict'
import { annualFares, fiveYears, recurringPoints } from '../src/annual.ts'

test('recurring spending estimates annual points without a starting balance', () => {
  assert.equal(recurringPoints(50000, 200), 100000)
  assert.equal(recurringPoints(4200, 150), 6300)
  assert.equal(recurringPoints(156, 123), 191)
  assert.equal(recurringPoints(0, 200), 0)
  assert.equal(recurringPoints(-1, 200), null)
  assert.equal(recurringPoints(1000, 12.5), null)
  assert.equal(recurringPoints(Number.MAX_SAFE_INTEGER, 200), null)
})

test('work backward from three fares at standard and promotional rates', () => {
  assert.deepEqual(annualFares(24000,10000,3,0),{count:2,left:4000,perTrip:10000,target:30000})
  assert.deepEqual(annualFares(24000,10000,3,2500),{count:3,left:0,perTrip:8000,target:24000})
  assert.deepEqual(annualFares(24000,10001,3,2500),{count:2,left:6000,perTrip:9000,target:27000})
  assert.equal(annualFares(0,10000,3,2500)?.count,0)
  assert.equal(annualFares(0,0,3,0),null)
  assert.equal(annualFares(1000,10000,0,0),null)
  assert.equal(annualFares(1000,10000,1,-1),null)
  assert.equal(annualFares(1000,100,1,2500)?.perTrip,1000)
})

test('five ordinary years carry unused flexible points forward', () => {
  assert.equal(fiveYears(24000,10000)?.whole,12)
  assert.equal(fiveYears(2500,10000)?.whole,1)
  assert.equal(fiveYears(2500,10000)?.left,2500)
  assert.equal(fiveYears(0,10000)?.whole,0)
  assert.equal(fiveYears(-5,10000),null)
  assert.equal(fiveYears(24000,0),null)
})

test('100,000 points fund 10 individual tickets or 12 with a 25% bonus', () => {
  assert.deepEqual(annualFares(100000, 10000, 12, 0), {count:10, left:0, perTrip:10000, target:120000})
  assert.deepEqual(annualFares(100000, 10000, 12, 2500), {count:12, left:4000, perTrip:8000, target:96000})
  assert.equal(fiveYears(100000, 10000)?.whole, 50)
})
