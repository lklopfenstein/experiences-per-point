import assert from 'node:assert/strict'
import { test } from 'node:test'
import { awardHero, featuredFare, type AwardFare } from '../src/awardFares.ts'

const sample: AwardFare = {
  route: 'Seattle → San Francisco', flight: 'AS619', program: 'Atmos Rewards',
  departure: '2027-01-12', checked: '2026-12-17', cabin: 'Business',
  economy: 6500, upgrade: 20000, economyTax: 560, upgradeTax: 560
}

test('the best ticket ratio beats the largest raw discount regardless of order', () => {
  const largerSaving = { ...sample, economy: 30000, upgrade: 77000 }
  const sameCount = { ...sample, economy: 8000, upgrade: 24000 }
  for (const fares of [[sample, largerSaving, sameCount], [largerSaving, sameCount, sample]]) {
    assert.deepEqual(featuredFare(fares), { fare: sample, count: 3, left: 500, saved: 13500 })
    const html = awardHero(fares)
    for (const value of ['two more flights?', '3 tickets', '13,500 miles', '500 miles left', '$16.80']) assert.ok(html.includes(value))
  }
})

test('changing the winner updates the route, cabin and copy for a single extra flight', () => {
  const html = awardHero([{ ...sample, economy: 7500, upgrade: 15000, route: 'Columbus → Boston', cabin: 'First class', upgradeTax: 1250 }])
  assert.match(html,/Columbus → Boston/)
  assert.match(html,/one more flight\?/)
  assert.match(html,/First class/)
  assert.ok(html.includes('$12.50'))
  assert.doesNotMatch(html,/Seattle|miles left/)
})

test('small differences do not imply an extra flight and invalid prices stop the build', () => {
  assert.doesNotMatch(awardHero([{ ...sample, upgrade: 8000 }]), /more flight|two more|0 tickets/)
  assert.throws(() => featuredFare([{ ...sample, economy: 0 }]))
  assert.throws(() => featuredFare([]))
})
