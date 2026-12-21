import { escapes, retrieved, type Leg } from './escapeFares.ts'
import { programs, type Partner } from './partners.ts'
import { tripPrice } from './pointBudget.ts'
import { esc, money, num, selectField, numberField } from './ui.ts'

export const airports: Record<string,string> = {
  ATL:'Atlanta', BOS:'Boston', CLE:'Cleveland', CLT:'Charlotte', CMH:'Columbus, OH', CVG:'Cincinnati',
  DEN:'Denver', DFW:'Dallas–Fort Worth', DTW:'Detroit', EWR:'Newark', IAD:'Washington Dulles',
  IAH:'Houston', JFK:'New York JFK', LAX:'Los Angeles', MIA:'Miami', MSP:'Minneapolis', ORD:'Chicago',
  PDX:'Portland, OR', PHL:'Philadelphia', PIT:'Pittsburgh', SAN:'San Diego', SEA:'Seattle', SFO:'San Francisco'
}

// Card index selects the appropriate tier of the shared transfer table.
export const cards: [string,string,number][] = [
  ['Bilt Palladium','bilt',0], ['Bilt Obsidian','bilt',0], ['Bilt Blue','bilt',0],
  ['Chase Sapphire Preferred','chase',1], ['Chase Sapphire Reserve','chase',0],
  ['Citi Strata Premier','citi',0], ['Citi Double Cash','citi',1],
  ['Wells Fargo Autograph','wells-fargo',0], ['Wells Fargo Autograph Journey','wells-fargo',0],
  ['Capital One Venture','capital-one',0], ['Capital One Venture X','capital-one',0],
  ['Amex Gold','amex',0], ['Amex Green','amex',0]
]
export const partners: Partial<Record<Partner,[string,string]>> = {
  alaska:['Alaska Atmos','https://www.alaskaair.com/'], american:['American AAdvantage','https://www.aa.com/'],
  blue:['Flying Blue','https://www.airfrance.us/'], jetblue:['JetBlue TrueBlue','https://www.jetblue.com/'],
  united:['United MileagePlus','https://www.united.com/'], avianca:['Avianca LifeMiles','https://www.lifemiles.com/'],
  virgin:['Virgin Atlantic Flying Club','https://www.virginatlantic.com/'], ba:['British Airways Avios','https://www.britishairways.com/'],
  qantas:['Qantas Frequent Flyer','https://www.qantas.com/']
}

const ideas: Record<string,[string,string]> = {
  KEF:['Iceland','Walk behind Seljalandsfoss when the trail is open, then follow the south coast to the black sands of Vík. Long daylight gives you time for both.'],
  DUB:['Dublin, Ireland','Take the train to Howth for sea cliffs and harbor seals. June’s long evenings leave time for music back in Dublin.'],
  SJU:['San Juan, Puerto Rico','Pair a morning in El Yunque with a night paddle on Laguna Grande. Aim for a dark moon for brighter bioluminescence.'],
  LIR:['Guanacaste, Costa Rica','Look for howler monkeys in the dry forest at Santa Rosa, then head to Playa Hermosa for a Pacific sunset.'],
  SJO:['Costa Rica','Head for La Fortuna to walk the hanging bridges under Arenal and soak in volcanic hot springs after dark.'],
  CUN:['Yucatán, Mexico','Go inland to Valladolid for a swim in a limestone cenote. Stay overnight to reach Chichén Itzá before the midday heat.'],
  AUA:['Aruba','Snorkel at Boca Catalina in the morning and hike past giant cacti at Arikok before sunset.'],
  PUJ:['Punta Cana','Trade a resort day for the freshwater lagoons at Ojos Indígenas. Go early for quieter trails under the canopy.'],
  STT:['US Virgin Islands','Ferry to St. John to snorkel the underwater trail at Trunk Bay. Leave time for the last ferry back.'],
  MIA:['Miami & the Everglades','Spot alligators along the Anhinga Trail and look for roseate spoonbills at nearby wetlands. Dry-season water levels make wildlife easier to spot.'],
  FLL:['Fort Lauderdale','Paddle the mangrove tunnels at West Lake Park, then follow the Hollywood Beach boardwalk at sunset.'],
  TPA:['Florida’s Gulf Coast','On a cold winter morning, look for manatees at Apollo Beach. Finish with sunset over the dunes at Fort De Soto.'],
  DCA:['Washington, DC','Go museum hopping on the National Mall for free. Reserve timed passes to see the Apollo 11 command module at Air and Space.'],
  BOS:['Boston','Follow the Freedom Trail into the North End, then catch the harbor lights on a short ferry ride to East Boston.'],
  JFK:['New York City','Ride the free Staten Island Ferry past the Statue of Liberty. Later, walk across the Brooklyn Bridge at golden hour.'],
  LGA:['New York City','Start on the Brooklyn Heights Promenade and ride the East River ferry for skyline views at a fraction of the price of a cruise.'],
  PHX:['Phoenix & Sedona','Use the cool mornings to hike among giant saguaros. Drive north for sunset on Sedona’s red rock buttes.'],
  DEN:['Colorado Rockies','Drive the Peak to Peak Scenic Byway and hike around Brainard Lake. Check reservations and mountain road conditions before heading up.'],
  SLC:['Utah’s Wasatch Range','Drive through Big Cottonwood Canyon and walk around Silver Lake for a high alpine afternoon near the city.'],
  LAS:['Las Vegas & Red Rock','See sunrise over the sandstone at Red Rock Canyon. Reserve a scenic drive time before heading out.'],
  SEA:['Seattle','Ride the ferry to Bainbridge Island for views of the Olympic Mountains and the skyline on the way back.'],
  SFO:['San Francisco','Walk the bluff trail at Lands End, then look for the Golden Gate Bridge from Baker Beach between winter storms.'],
  YVR:['Vancouver, Canada','Cycle the Stanley Park seawall, then cross the suspension bridge at Lynn Canyon as spring runoff fills the gorge.'],
  MAD:['Madrid, Spain','Spend a spring afternoon in the rose garden at El Retiro. Take the train to Toledo for a walk above the Tagus.'],
  HNL:['Oʻahu, Hawaii','Reserve an early hike up Diamond Head for views over Waikīkī, then watch the last light from the beach.'],
  KOA:['Hawaii Island','Start with a Kona coffee farm and stay for a guided night snorkel with manta rays off the volcanic coast.'],
  OGG:['Maui, Hawaii','Drive up Haleakalā for a sunset above the clouds. Bring warm layers for the summit and stay to see the stars.'],
  LIH:['Kauaʻi, Hawaii','Follow Waimea Canyon to the Kalalau Lookout for views over the Nā Pali Coast. Go early before clouds settle in.'],
  SJD:['Baja California Sur','Kayak past the rock formations at Land’s End in the calm morning water, then snorkel at Chileno Bay.']
}

export function eligibleFares(cardName: string, origin: string, target = '', percent = 0) {
  const card = cards.find(([name]) => name === cardName)
  const program = programs.find(p => p.id === card?.[1])
  if (!card || !program || !Number.isInteger(percent) || percent < 0 || percent > 200) return []
  return escapes.flatMap(([from,to,partner,out,back]) => {
    if (from !== origin) return []
    const bonusBps = partner === target ? percent * 100 : 0
    const price = (people: number) => tripPrice({
      people, points:out[2]+back[2], partner, group:false, bonusBps
    }, program, card[2])
    const single = price(1)
    if (!single) return []
    const four = Math.min(out[4] ?? 0, back[4] ?? 0) >= 4 ? price(4) : null
    return [{from,to,partner,out,back,single,four,fees:out[3]+back[3],bonus:bonusBps/100,idea:ideas[to]}]
  }).sort((a,b)=>a.single.cost-b.single.cost || a.fees-b.fees)
}

const date = (iso:string) => new Date(iso).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
const leg = (from:string,to:string,[when,flights,points,tax,seats,age]:Leg) =>
  `<li><strong>${from} → ${to} · ${date(when)}</strong><br>${flights.replaceAll(',', ' + ')} · ${num(points)} miles + ${money(tax)}<br>${seats ? seats+' seats shown' : 'Seat count unknown'} · cached within ${age} day${age===1?'':'s'} of lookup</li>`

type Trip = ReturnType<typeof eligibleFares>[number]

export function findTrips(card: string, origin: string, target = '', percent = 0) {
  // Fares already include the bonus and are sorted by points, then fees.
  // Group by the displayed destination so airports serving one city share a card.
  const seen = new Set<string>()
  return eligibleFares(card, origin, target, percent).filter(({idea:[destination]}) => {
    if (seen.has(destination)) return false
    seen.add(destination)
    return true
  })
}

// The separate driving suggestions feature one destination per nearby airport.
function nearbyPick(options: Trip[]) {
  const standout = ['KEF','DUB','SJU','LIR','OGG','LIH','STT','SJO','YVR','MAD']
  const outdoors = ['MIA','PHX','SEA','SLC','FLL','DEN','AUA','CUN','LAS']
  return options.find(t=>standout.includes(t.to)) ?? options.find(t=>outdoors.includes(t.to)) ?? options[0]
}

function ticket({from,to,idea,partner,out,back,single,four,fees,bonus}:Trip) {
  const [name,url] = partners[partner]!
  return `<article class="escape">
    <div class="escape-route"><span>${from} ⇄ ${to}</span> ${out[1].includes(',') || back[1].includes(',') ? 'With connections' : 'Nonstop both ways'}</div>
    <h3>${idea[0]}</h3><b>${date(out[0])} – ${date(back[0])}</b>
    <p>${idea[1]}</p>
    <div class="escape-price"><strong>${num(single.cost)} card points</strong> + ${money(fees)}<br>Round trip for one · ${name}
      ${bonus ? `<br><b>${bonus}% bonus · save ${num(single.saved)} card points</b>` : ''}</div>
    <details><summary>Flights &amp; transfer math</summary>
      <ul>${leg(from,to,out)}${leg(to,from,back)}</ul>
      <p>Transfer ${num(single.cost)} points to ${name} for ${num(single.award)} miles in fares${single.leftover ? ' with '+num(single.leftover)+' miles left' : ''}.</p>
      <p>${four ? `<strong>For four together</strong> · ${num(four.cost)} card points + ${money(4*fees)} if all four seats still price the same.` : 'Check group availability. We couldn’t confirm four seats on both flights.'}</p>
      <a class="text-link" href="${url}">Check dates with ${name} ↗</a>
    </details></article>`
}

const regions = [['CMH','CLE','CVG','PIT','DTW'],['JFK','EWR','PHL','IAD','BOS'],['SFO','SAN','LAX'],['SEA','PDX']]
export function results(card:string, origin:string, trips = findTrips(card,origin)) {
  const region = regions.find(group=>group.includes(origin)) ?? []
  const gateways = region.filter(code=>code!==origin).flatMap(code=>{
    const alternatives = findTrips(card,code)
    const pick = nearbyPick(alternatives)
    return pick ? [`<button type="button" class="secondary button" data-from="${code}">${code} → ${pick.idea[0]} · ${num(pick.single.cost)} pts + ${money(pick.fees)}</button>`] : []
  })
  return `<h2 tabindex="-1">${trips.length ? 'Trips from' : 'No matching fares from'} ${airports[origin]}</h2>
    ${trips.length ? '<p>One round trip per destination, fewest card points first. Prices are for one person, with taxes and fees in USD.</p>' : '<p>Try a different airport or card. This sample only covers routes where we found both flights and a known transfer rate.</p>'}
    <div class="escape-grid">${trips.map(ticket).join('')}</div>
    ${gateways.length ? `<section class="other-airports"><h2>Worth the drive?</h2><p>Compare regular rates from another airport. Add the drive, parking and any overnight stay to the round-trip price.</p>${gateways.join('')}</section>` : ''}`
}

export const destinationPage = `<div class="finder">
  <section class="escape-hero"><div class="wrap"><p class="eyebrow">Destination finder</p>
  <h1>Where can your points take you?</h1><p>Pick your card and airport. We’ll find the round trips and show you what to do when you get there.</p></div></section>
  <div class="wrap"><div class="escape-form" hidden>
    <div class="escape-fields">
    ${selectField('card','My card',cards[0][0],cards.map(([name])=>[name,name]))}
    ${selectField('origin','Flying from','CMH',Object.entries(airports).map(([code,city])=>[code,code+' · '+city]))}
    </div>
    <details><summary>Try a transfer bonus</summary>
      <div class="escape-fields"><label class="field"><span>Transfer partner</span><select name="partner"></select></label>
      ${numberField('bonus','Bonus (%)',null,{placeholder:'e.g. 25',max:200})}</div>
      <p>Enter an offer you’ve verified. It applies only to that partner. Clear the percentage to reset.</p>
    </details>
  </div>
  <p class="escape-note"><strong>Economy fares found on <a href="https://seats.aero/">Seats.aero</a> · ${date(retrieved)}.</strong> These are saved examples. Check dates, seats, fees and bonus terms with the airline before transferring. Prices change.</p>
  <noscript>Enable JavaScript to change the Bilt Palladium and Columbus example.</noscript>
  <p role="status" class="escape-status"></p>
  <div id="escapes">${results(cards[0][0],'CMH')}</div>
  <details class="escape-about"><summary>How we compare trips</summary>
  <p>We pair two economy awards in the same program. Dates show each flight’s departure. The airline you fly may differ from the program you book through. We assume one transfer from a zero balance, rounded up in the blocks in our <a href="/transfer-partners/">transfer guide</a>. Check your minimum, any transfer fees and the total cash price. Lodging and ground travel are extra.</p>
  <p>Our list covers ${Object.keys(airports).length} departure airports. The search misses some airlines, including Southwest. Check them separately. A bonus is an example until your account confirms it.</p></details>
  <a class="button" href="/planner/">Plan my year ↗</a></div></div>`
