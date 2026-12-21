import { programTiers, programGuide } from '../src/programGuide.ts'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { redemptions, tiers } from '../src/redemptions.ts'
import { partnerCSV, programs, rates } from '../src/partners.ts'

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
  const ranked = tiers.flatMap(t => t.partners)
  assert.deepEqual(new Set(ranked), keys)
  assert.equal(ranked.length, keys.size)
  for (const key of keys) {
    const [destinations, advice] = redemptions[key]
    assert.ok(destinations.trim() && advice.trim())
    if (key === 'shop') assert.match(destinations,/no travel destinations/)
  }
})

test('CSV follows the editorial order across and within tiers', () => {
  const csv = partnerCSV()
  assert.ok(csv.indexOf('"Southwest Rapid Rewards"') < csv.indexOf('"Air Canada Aeroplan"'))
  assert.ok(csv.indexOf('"Delta SkyMiles"') < csv.indexOf('"Aer Lingus AerClub · Avios"'))
  assert.ok(csv.indexOf('"Emirates Skywards"') < csv.indexOf('"Air India Maharaja Club"'))
  let last = 0
  for (const { tier, partners } of tiers) {
    for (const key of partners) {
      const index = csv.indexOf(`"${tier}","${redemptions[key][0]}","${redemptions[key][1]}"`)
      assert.ok(index > last, key)
      last = index
    }
  }
})


test('the program guide covers the directory once, with two sourced picks for each personal program', () => {
  const picks = programTiers.flatMap(t => t.picks)
  assert.equal(picks.length, programs.length)
  assert.deepEqual(new Set(picks.map(p => p.id)), new Set(programs.map(p => p.id)))
  assert.deepEqual(picks.slice(0,3).map(p => p.id), ['bilt','chase','citi'])
  assert.deepEqual(programs.filter(p => tiers[0].partners.slice(0,5).every(k => p.partners.includes(k))).map(p => p.id), ['bilt'])
  assert.equal(picks.filter(p => p.cards).length,7)
  for (const { cards } of picks) {
    if (!cards) continue
    assert.notEqual(cards[0][0],cards[1][0])
    for (const [name,fee,url,reason] of cards) {
      assert.ok(name && fee >= 0 && reason)
      assert.equal(new URL(url).protocol,'https:')
    }
  }
  const html = programGuide(programs)
  assert.equal((html.match(/class="program-rank"/g) ?? []).length, programs.length)
})

test('family comparison uses eligible non-housing spend and separate annual fees', () => {
  const html = programGuide(programs)
  const groceries = 10000, travel = 6000, other = 34000
  const total = groceries + travel + other
  const palladium = total * 2
  const obsidian = groceries * 3 + travel * 2 + other
  const fmt = (n: number) => n.toLocaleString('en-US')
  assert.ok(html.includes(`Palladium · ${fmt(palladium)} points · $495 fee`))
  assert.ok(html.includes(`Obsidian with groceries selected · ${fmt(obsidian)} points · $95 fee`))
  assert.ok(html.includes(`Blue · ${fmt(total)} points · $0 fee`))
  assert.ok(html.includes(`${fmt(palladium - obsidian)} more points a year`))
})
