import assert from 'node:assert/strict'
import { test } from 'node:test'
import { redemptions, tiers } from '../src/redemptions.ts'
import { programs, rates } from '../src/partners.ts'

test('each source and partner is distinct and each published rate is positive', () => {
  assert.equal(new Set(programs.map(p=>p.id)).size,programs.length)
  for (const program of programs) {
    assert.match(program.source,/^https:\/\//)
    assert.equal(new Set(program.partners).size,program.partners.length)
    for (const key of program.partners) {
      for (const pair of rates(program,key)) assert.ok(pair.every(n=>Number.isSafeInteger(n) && n>0))
    }
  }
})

test('U.S. partner counts, bonus-free examples and card exceptions', () => {
  const get = (id: string) => programs.find(p=>p.id===id)!
  assert.deepEqual(programs.slice(0,6).map(p=>p.partners.length),[28,16,20,23,22,10])
  assert.deepEqual(rates(get('bilt'),'accor'),[[3000,2000]])
  assert.deepEqual(rates(get('bilt'),'amtrak'),[[2000,1000]])
  assert.deepEqual(rates(get('chase'),'hyatt'),[[1000,1000],[1000,750]])
  assert.deepEqual(rates(get('citi'),'choice'),[[1000,1500],[1000,1050]])
  assert.deepEqual(rates(get('citi'),'copa'),[[1000,1000],[1000,700]])
  assert.deepEqual(rates(get('amex'),'jetblue'),[[1000,800]])
  assert.deepEqual(rates(get('capital-one'),'jetblue'),[[1000,600]])
  assert.deepEqual(rates(get('hsbc'),'accor'),[])
  assert.ok(!get('amex').partners.includes('etihad'))
  assert.ok(!get('citi').partners.includes('mexico'))
  assert.ok(!get('chase').partners.includes('alaska'))
})

test('each transfer partner has a search tier, destination guidance and a booking tip', () => {
  const keys = new Set(programs.flatMap(p=>p.partners))
  assert.deepEqual(new Set(Object.keys(redemptions)), keys)
  for (const key of keys) {
    const [tier, destinations, advice] = redemptions[key]
    assert.ok(Object.hasOwn(tiers,tier))
    assert.ok(destinations.trim() && advice.trim())
    if (key === 'shop') assert.match(destinations,/no travel destinations/)
  }
})
