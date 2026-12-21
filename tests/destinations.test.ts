import test from 'node:test'
import assert from 'node:assert/strict'
import { airports, cards, eligibleFares, findTrips, partners } from '../src/destinations.ts'
import { escapes, retrieved } from '../src/escapeFares.ts'

test('each paired fare has an eligible card, two dated legs, fees and a destination idea', () => {
  for (const [from,to,key,out,back] of escapes) {
    assert.ok(airports[from] && partners[key] && from!==to)
    assert.ok(retrieved < out[0] && out[0] < back[0])
    for (const [when,flights,points,fees,seats,age] of [out,back]) {
      assert.ok(Number.isFinite(Date.parse(when)) && flights && points > 0 && fees >= 0 && age <= 14)
      assert.ok(seats === null || seats > 0)
    }
    assert.ok(cards.some(([card])=>eligibleFares(card,from).some(t=>t.out===out && t.idea && t.fees===out[3]+back[3])))
  }
  for (const origin of Object.keys(airports)) assert.ok(findTrips('Bilt Palladium',origin).length)
})

test('one transfer covers the return and the entire party, respecting the card and bonus partner', () => {
  const get = (card:string) => findTrips(card,'PIT','jetblue',25).find(t=>t.to==='KEF')!
  const trip = get('Bilt Palladium')
  assert.equal(trip.single.award,31200)
  assert.equal(trip.single.cost,25000)
  assert.equal(trip.single.saved,7000)
  assert.equal(trip.four?.cost,100000)
  assert.equal(trip.fees,25908)
  assert.equal(get('Citi Double Cash').single.cost,36000)
  assert.equal(get('Capital One Venture').single.cost,42000)
  const bilt = findTrips('Bilt Palladium','CMH','blue',30)
  assert.equal(bilt.find(t=>t.to==='LGA' && t.partner==='blue')?.single.cost,10000)
  assert.equal(bilt.find(t=>t.to==='BOS' && t.partner==='alaska')?.single.cost,9000)
  assert.equal(bilt.find(t=>t.to==='CUN')?.four,null)
  assert.ok(!bilt.some(t=>t.partner==='american'))
  assert.equal(findTrips('Citi Strata Premier','CMH').find(t=>t.partner==='american')?.four,null)
  assert.deepEqual(findTrips('Bilt Palladium','CMH','blue',-20),[])
  assert.deepEqual(findTrips('unknown','PIT'),[])
})

test('keep the cheapest transfer to each destination after bonuses, with fees breaking ties', () => {
  const trips = findTrips('Bilt Palladium','CMH')
  assert.deepEqual(trips.map(t=>[t.to,t.single.cost]), [
    ['BOS',9000],['DCA',9000],['LGA',13000],['MIA',15000],
    ['PHX',25000],['DEN',30000],['SLC',34000],['CUN',35000]
  ])
  assert.equal(trips.find(t=>t.to==='LGA')?.partner,'blue')
  // Both transfers round to 13,000 points at 20%. Virgin costs less in fees.
  const tie = findTrips('Bilt Palladium','CMH','virgin',20).filter(t=>t.to==='LGA')
  assert.deepEqual(tie.map(t=>[t.partner,t.single.cost,t.fees]),[['virgin',13000,1120]])
  const first = findTrips('Bilt Palladium','CMH','virgin',100)[0]
  assert.deepEqual([first.to,first.single.cost],['LGA',8000])
})
