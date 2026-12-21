import { programGuide } from './programGuide.ts'
import { redemptions, tiers } from './redemptions.ts'
import { esc, num } from './ui.ts'

// U.S. direct transfers only. Rates are [source, destination] examples, never promotional multipliers.
const air = {
  lingus: 'Aer Lingus AerClub · Avios', mexico: 'Aeromexico Rewards', canada: 'Air Canada Aeroplan',
  blue: 'Air France / KLM Flying Blue', india: 'Air India Maharaja Club',
  alaska: 'Alaska Airlines + Hawaiian Airlines · Atmos Rewards', american: 'American Airlines AAdvantage',
  ana: 'ANA Mileage Club · All Nippon Airways', avianca: 'Avianca LifeMiles', ba: 'British Airways Club · Avios',
  cathay: 'Cathay Pacific Asia Miles', copa: 'Copa Airlines ConnectMiles', delta: 'Delta SkyMiles',
  emirates: 'Emirates Skywards', ethiopian: 'Ethiopian Airlines ShebaMiles', etihad: 'Etihad Guest',
  eva: 'EVA Air Infinity MileageLands', finnair: 'Finnair Plus · Avios', frontier: 'Frontier Miles',
  hainan: 'Hainan Airlines Fortune Wings Club', iberia: 'Iberia Club · Avios', inter: 'InterMiles',
  jal: 'Japan Airlines JAL Mileage Bank', jetblue: 'JetBlue TrueBlue', miles: 'Lufthansa Group Miles & More',
  qantas: 'Qantas Frequent Flyer', qatar: 'Qatar Airways Privilege Club · Avios', sas: 'SAS EuroBonus · Scandinavian Airlines',
  singapore: 'Singapore Airlines KrisFlyer', southwest: 'Southwest Rapid Rewards', tap: 'TAP Air Portugal Miles&Go',
  thai: 'Thai Airways Royal Orchid Plus', turkish: 'Turkish Airlines Miles&Smiles', united: 'United MileagePlus',
  vietnam: 'Vietnam Airlines Lotusmiles', virgin: 'Virgin Atlantic Flying Club', red: 'Virgin Red · Virgin Points',
  vueling: 'Vueling Club · Avios'
}
const hotels = {
  accor: 'Accor Live Limitless · ALL', choice: 'Choice Privileges', gha: 'GHA DISCOVERY', hilton: 'Hilton Honors',
  hyatt: 'World of Hyatt', ihg: 'IHG One Rewards', leading: 'Leading Hotels of the World · Leaders Club',
  marriott: 'Marriott Bonvoy', prefer: 'Preferred Hotels & Resorts · I Prefer', radisson: 'Radisson Rewards', wyndham: 'Wyndham Rewards'
}
const other = { amtrak: 'Amtrak Guest Rewards · Rail', shop: 'Shop Your Way · Retail' }
export const labels = { ...air, ...hotels, ...other }
export type Partner = keyof typeof labels
type Rate = readonly [number, number]
export type Program = {
  id: string; name: string; note: string; source: string
  partners: Partner[]; standard?: Rate | null
  exceptions?: Partial<Record<Partner, Rate | null>>
  tips?: Partial<Record<Partner, string>>
}
const reviewed = '2026-12-16'
const directory = 'https://awardwallet.com/mile-transfer-times'
const guides = 'https://awardwallet.com/credit-cards/'
const jetTax = 'A U.S. airline transfer fee may apply.'
export const programs: Program[] = [
  {
    id:'bilt', name:'Bilt Rewards', source:'https://support.biltrewards.com/hc/en-us/articles/19086448638989-Bilt-s-Transfer-Partners',
    note:'Blue members start at 2,000 points. Silver, Gold and Platinum start at 1,000. Check the required step for your partner.',
    partners:['lingus','canada','blue','alaska','avianca','ba','cathay','emirates','etihad','iberia','jal','jetblue','miles','qatar','southwest','tap','turkish','united','virgin','red','accor','hilton','hyatt','ihg','marriott','prefer','wyndham','amtrak'],
    exceptions:{accor:[3000,2000], prefer:[1000,2000], amtrak:[2000,1000]},
    tips:{marriott:'Check for extra points when sending a block of 20,000.'}
  },
  {
    id:'chase', name:'Chase Ultimate Rewards', source:guides+'chase-ultimate-rewards/chase-transfer-partners/',
    note:'Use a card with transfer access. For Hyatt, the card you transfer from changes how much you get.',
    partners:['lingus','canada','blue','ba','cathay','iberia','jetblue','qantas','singapore','southwest','united','virgin','hyatt','ihg','marriott','wyndham'],
    tips:{hyatt:'Sapphire Reserve and Reserve for Business get 1,000. Sapphire Preferred and Ink Business Preferred get 750.'}
  },
  {
    id:'amex', name:'American Express Membership Rewards', source:guides+'amex-membership-rewards/amex-transfer-partners/',
    note:'Use U.S. Membership Rewards points. Check fees before moving points to a U.S. airline.',
    partners:['lingus','mexico','canada','blue','ana','avianca','ba','cathay','delta','emirates','iberia','jetblue','qantas','qatar','singapore','virgin','choice','hilton','leading','marriott'],
    exceptions:{mexico:[1000,1600],cathay:[1000,800],emirates:[1000,800],jetblue:[1000,800],hilton:[1000,2000],leading:[1000,250]},
    tips:{delta:jetTax,jetblue:jetTax}
  },
  {
    id:'capital-one', name:'Capital One Miles', source:'https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/',
    note:'Use an eligible miles card. Capital One requires at least 1,000 miles. Virgin Red can link to Virgin Atlantic.',
    partners:['mexico','canada','blue','avianca','ba','cathay','copa','emirates','etihad','eva','finnair','jal','jetblue','qantas','qatar','singapore','tap','turkish','red','accor','choice','prefer','wyndham'],
    exceptions:{copa:[1000,750],emirates:[1000,750],eva:[1000,750],jal:[1000,750],jetblue:[1000,600],accor:[1000,500],prefer:[1000,2000]}
  },
  {
    id:'citi', name:'Citi ThankYou Rewards', source:guides+'citi-thankyou-rewards/citi-transfer-partners/',
    note:'First rate shown for Strata Premier, Strata Elite and Prestige. Second rate for eligible Double Cash, Custom Cash and basic Strata cards. Check your account for other cards.',
    partners:['blue','american','avianca','cathay','copa','emirates','etihad','eva','jal','jetblue','qantas','qatar','singapore','thai','turkish','virgin','accor','choice','leading','prefer','wyndham','shop'],
    exceptions:{emirates:[1000,800],accor:[1000,500],choice:[1000,1500],leading:[1000,200],prefer:[1000,2000],shop:[1000,10000]}
  },
  {
    id:'wells-fargo', name:'Wells Fargo Rewards', source:guides+'wells-fargo-rewards/transfer-partners/',
    note:'Check transfer access on your card. Virgin Red links to Virgin Atlantic Flying Club.',
    partners:['lingus','blue','avianca','ba','cathay','iberia','jetblue','red','choice','wyndham'],
    exceptions:{choice:[1000,2000],wyndham:[1000,2000]}
  },
  {
    id:'us-bank', name:'U.S. Bank Altitude Rewards', source:'https://frequentmiler.com/wow-us-bank-launches-transfer-partners-accor-flying-blue-qanas-and-ethiopian-partner-for-now/',
    note:'Check Altitude Reserve or an eligible legacy FlexPerks account. Altitude Go and Connect don’t have this option.',
    partners:['blue','avianca','ethiopian','qantas','accor'], exceptions:{accor:[2000,1000]}
  },
  {
    id:'hsbc', name:'HSBC Rewards US', source:'https://www.us.hsbc.com/credit-cards/products/elite/',
    note:'Premier and Elite card rates can differ. Check Rewards for Miles in your account for a quote.',
    partners:['lingus','blue','avianca','ba','emirates','eva','iberia','qantas','qatar','tap','turkish','accor','wyndham'],
    standard:null
  },
  {
    id:'rove', name:'Rove Miles', source:directory,
    note:'You can also earn these miles through shopping and travel. Check your tier and any transfer fees.',
    partners:['mexico','canada','blue','india','cathay','copa','etihad','finnair','frontier','hainan','jal','jetblue','miles','qantas','qatar','sas','thai','turkish','vietnam','virgin','red','accor'],
    exceptions:{accor:[1500,1000]}
  },
  {
    id:'barclays', name:'Barclays Arrival Plus', source:directory,
    note:'Legacy U.S. card. Check availability in your account. The batch size can change the rate.',
    partners:['mexico','canada','blue','etihad','eva','inter','jal','qantas'],standard:[7000,5000],
    exceptions:{canada:[8500,5000],jal:[11500,5000]}
  },
  {
    id:'brex', name:'Brex Rewards', source:'https://www.brex.com/support/redeem-brex-points',
    note:'Business accounts. A card or account admin can transfer. Your company may have different terms.',
    partners:['mexico','blue','avianca','cathay','emirates','qantas','singapore'],standard:[1500,1000]
  },
  {
    id:'ramp', name:'Ramp Rewards', source:'https://support.ramp.com/how-to-use-cashback-rewards/',
    note:'Business cash back. An admin can see the current partners and prices under Company, then Rewards.',
    partners:['mexico','blue','avianca','ba','etihad','marriott','qantas','qatar','tap','wyndham'],standard:null
  },
  {
    id:'klarna', name:'Klarna US', source:'https://www.klarna.com/us/memberships/',
    note:'Eligible cash back can buy travel rewards. Check the dollar cost in the app.',
    partners:['lingus','blue','avianca','ba','finnair','iberia','sas','thai','turkish','vueling','accor','gha','radisson','wyndham'],standard:null
  },
  {
    id:'elan', name:'Elan Rewards', source:directory,
    note:'Transfer access depends on your issuing bank and card.', partners:['accor'],standard:[2000,1000]
  }
]

export function rates(p: Program, key: Partner): Rate[] {
  if (p.id === 'chase' && key === 'hyatt') return [[1000,1000],[1000,750]]
  const rate = p.exceptions && key in p.exceptions ? p.exceptions[key] : p.standard === undefined ? [1000,1000] as const : p.standard
  if (!rate) return []
  if (p.id === 'citi' && key !== 'shop') return [rate, [rate[0],rate[1] * 7 / 10]]
  return [rate]
}

const groups = { flights:'Airlines', hotels:'Hotels', other:'Other' }
const category = (key: Partner) => key in air ? 'flights' : key in hotels ? 'hotels' : 'other'
// One partner per row so the downloaded chart and the website share the same rates.
export function partnerCSV() {
  const rows = [
    ['Partner','Category', ...programs.map(p=>p.name),'Redemption tier','Sweet spots','Booking tip'],
    ...tiers.flatMap(({tier,partners})=>partners.map(key=>[labels[key],groups[category(key)],...programs.map(p=>{
      if (!p.partners.includes(key)) return ''
      return rates(p,key).map(([from,to])=>from+' to '+to).join(' or ') || 'Check rate'
    }),tier,...redemptions[key]])),
    ['U.S. guide',reviewed,...programs.map(p=>p.note)],
    ['Sources','',...programs.map(p=>p.source)],
    ['How to read','Send to receive. Blank means no direct transfer listed. Confirm in your account.'],
    ...programs.flatMap(p=>Object.entries(p.tips??{}).map(([key,tip])=>[p.name,labels[key as Partner],tip]))
  ]
  return '\uFEFF'+rows.map(row=>[...row,...Array(programs.length+5-row.length).fill('')]
    .map(cell=>'"'+cell.replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}

function partnerRow(p: Program, key: Partner) {
  const tip = p.tips?.[key]
  const aliases = key === 'red' && !p.partners.includes('virgin') ? 'Virgin Atlantic' : key === 'miles' ? 'Miles and More' : ''
  const options = rates(p,key)
  const value = options.length ? `<span>${num(options[0][0])}</span><span class="rate-arrow">to</span><b>${options.map(r=>num(r[1])).join(' or ')}</b>` : 'Check rate'
  const [destinations,advice] = redemptions[key]
  return `<li id="${p.id}-${key}" data-partner="${key}" data-group="${category(key)}" data-alias="${aliases}">
    <details class="lead"><summary>
      <span><strong>${esc(labels[key])}</strong><span class="places">${key==='shop'?'':'Sweet spots · '}${esc(destinations)}</span></span>
      <span class="rate">${value}</span>
    </summary>
    <p>${esc(advice)}</p>${tip ? `<p class="rule">${esc(tip)}</p>` : ''}
    <div data-compare></div></details></li>`
}

function programBlock(p: Program) {
  const sections = tiers.map(({tier,label,partners})=>{
    const entries = partners.filter(key=>p.partners.includes(key))
    if (!entries.length) return ''
    return `<section data-tier="${tier}"><h3>Tier ${tier} · ${label}</h3><ol>${entries.map(k=>partnerRow(p,k)).join('')}</ol></section>`
  }).join('')
  return `<details data-program="${p.id}" ${p.id==='bilt'?'open':''}>
    <summary><span>${p.name}</span><small>${p.partners.length} partner${p.partners.length===1?'':'s'}</small></summary>
    <p>${esc(p.note)} <a href="${p.source}">Source</a></p>${sections}
  </details>`
}

export const partnerPage = () => `<div class="directory">
  <section class="page-heading"><div class="wrap"><p class="eyebrow"><span class="dot"></span>U.S. transfers · <time datetime="${reviewed}">Dec 16, 2026</time></p>
  <h1>Where can my points go?</h1>
  <p>Start at the top of each tier. We list the partners we’d check first for more trips on the same points. <a href="#program-rankings"><strong>Compare programs and cards ↓</strong></a></p>
  </div></section>
  <div class="wrap partners" data-directory>
    <div class="partner-controls" hidden>
      <label class="field">Flexible points program<select name="issuer">${programs.map(p=>`<option value="${p.id}"${p.id==='chase'?' selected':''}>${p.name}</option>`).join('')}<option value="">All programs</option></select></label>
      <p class="directory-status" role="status"></p>
    </div>
    <p class="transfer-tip"><strong>Find the seat or room first.</strong> Transfers usually can’t be reversed.</p>
    <details class="directory-help"><summary>Tiers, rates and resources</summary>
      <p>We rank partners by how easily U.S. travelers can book more economy trips and affordable stays. Tier A has broad appeal, Tier B shines on specific routes or dates, and Tier C needs a closer look at fees, availability or eligibility. Within each tier we put broad route coverage, repeatable low-mileage fares, low fees and practical hotel stays first. This is our suggested search order across cards. Check your own transfer rate before choosing.</p>
      <p>Sweet spots are ideas to search. Dates, departure city and card terms can change the order. <strong>1,000 to 800</strong> means you send 1,000 points and receive 800. Compare the points you give up plus taxes and fees with the cash price.</p>
      <a href="/transfer-partners.csv" download>Download all rates and sweet spots (CSV)</a>
      <h2>What counts as a transfer?</h2>
      <p>You move points into a partner’s loyalty account. Booking a room in the Bilt Travel Portal uses a different price. <a href="/#hotels">Compare hotel options</a>.</p>
      <p>You might also book a flight through another airline. For example, seeing United on a flight search doesn’t mean your card can send points to United. Search for the program taking your points.</p>
      <h2>About the rates</h2>
      <p>This U.S. guide covers ${programs.length} programs. Examples show regular rates before bonuses. Before sending points, check your card’s rate, minimum, fees and transfer time. “Check rate” means you’ll need the quote in your account. A missing program may be outside our coverage.</p>
      <p>We checked issuer guides, <a href="https://seats.aero/">Seats.aero</a>, <a href="${directory}">AwardWallet</a> and <a href="https://frequentmiler.com/transfer-partner-master-list/">Frequent Miler</a>, including <a href="https://frequentmiler.com/citi-adds-new-transfer-partner-copa-connectmiles/">Citi’s Copa rates</a>. This is a dated guide. Check your account for current terms.</p>
      <a href="/vacation-yield/" class="button">Try a transfer bonus</a>
    </details>
    <div class="partner-list">${programs.map(programBlock).join('')}</div>
  </div>
  ${programGuide(programs)}
</div>`
