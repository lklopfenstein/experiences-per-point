import type { Program } from './partners.ts'
import { esc } from './ui.ts'

type Card = [name: string, fee: number, source: string, why: string]
type Pick = {
  id: string
  reason: string
  cards?: [Card, Card]
  note?: string
  rates?: string
}

const biltCards = 'https://www.bilt.com/card'
const transferChart = 'https://awardwallet.com/mile-transfer-times'
export const programTiers: {tier: string, title: string, picks: Pick[]}[] = [
  {tier:'A', title:'Build around one of these', picks:[
    {
      id:'bilt',
      reason:'The only program here with all five of our first stops. Southwest, Alaska’s Atmos, JetBlue and Hyatt transfer 1 to 1. For international stays, 3,000 Bilt points give you 2,000 Accor points.',
      cards:[
        ['Bilt Palladium',495,biltCards,'Our pick for families who use the hotel benefits and put most purchases on one card. Earn 2× on eligible purchases outside housing. Priority Pass includes up to two guests.'],
        ['Bilt Obsidian',95,biltCards,'Choose 3× on dining or groceries (up to $25,000 a year for groceries). Earn 2× on eligible direct travel and 1× on other everyday purchases. A better fit when food dominates your spending.']
      ],
      note:'Housing points depend on your rewards option and eligible spending. Bilt says Southwest transfers can take up to 72 hours. Check the seats and timing first.'
    },
    {
      id:'chase',
      reason:'A close second for Southwest and JetBlue at 1 to 1, plus United. Move Chase up if those airlines cover your routes and you rarely use Alaska.',
      cards:[
        ['Sapphire Preferred',95,'https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred','Earn 3× on dining, at gas stations and on eligible online groceries. A practical way to get full Southwest transfers.'],
        ['Sapphire Reserve',795,'https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve','Earn 4× on flights and hotels booked directly. Consider it only if benefits you already use justify the extra $700.']
      ],
      note:'For Hyatt, 1,000 Preferred points get you 750 hotel points. Reserve gets you 1,000. Check your own card’s quote.'
    }
  ]},
  {tier:'B', title:'Strong for specific trips', picks:[
    {
      id:'citi',
      reason:'Strata Premier gives you American Airlines and JetBlue at 1 to 1. That adds a useful backup when you need multiple seats. Accor takes 2,000 points for 1,000.',
      cards:[
        ['Citi Strata Premier',95,'https://www.citi.com/credit-cards/citi-strata-premier-credit-card','Earn 3× at supermarkets, restaurants, gas and EV charging stations, and on airfare and hotels. Several everyday categories can earn at once.'],
        ['Citi Double Cash',0,'https://www.citi.com/credit-cards/citi-double-cash-credit-card','Earn 1% when buying and 1% when paying, in ThankYou points. On its own, 1,000 points transfer to 700 American or JetBlue miles.']
      ], rates:transferChart
    },
    {
      id:'wells-fargo',
      reason:'JetBlue transfers 1 to 1. Choice and Wyndham each give you two hotel points per point. Check room prices before judging that ratio.',
      cards:[
        ['Autograph',0,'https://creditcards.wellsfargo.com/autograph-visa-credit-card/','Earn 3× on travel, restaurants, gas, transit and phone plans. No annual fee to offset before a trip pays off.'],
        ['Autograph Journey',95,'https://creditcards.wellsfargo.com/autograph-journey-visa-credit-card/','Earn 5× on hotels and 4× on airlines. A $50 annual credit on a qualifying airline purchase of $50 or more helps if you pay for flights.']
      ]
    },
    {
      id:'capital-one',
      reason:'Simple for spending outside bonus categories. A $1,000 purchase at 2× earns 2,000 miles, worth 1,200 JetBlue points or 1,000 Accor points at the listed ratios.',
      cards:[
        ['Venture Rewards',95,'https://www.capitalone.com/credit-cards/venture/','Earn 2× on everyday purchases. You can also cover eligible travel purchases when cash fares beat award prices.'],
        ['Venture X',395,'https://www.capitalone.com/credit-cards/venture-x/','Same everyday rate. The $300 annual Capital One Travel credit can close the fee gap if you would book there anyway.']
      ]
    }
  ]},
  {tier:'C', title:'Check your spending and eligibility', picks:[
    {
      id:'amex',
      reason:'Useful for Delta or Flying Blue. Of our five favorites, only JetBlue is a direct partner, at 250 points for 200. A U.S. airline transfer fee may apply.',
      cards:[
        ['American Express Gold',325,'https://www.americanexpress.com/us/credit-cards/card/gold-card/','Earn 4× at restaurants worldwide on up to $50,000 and at U.S. supermarkets on up to $25,000 per calendar year. Best for high food spending.'],
        ['American Express Green',150,'https://awardwallet.com/credit-cards/citi-premier-vs-amex-green/','Earn 3× on eligible travel, transit and restaurants. Lower fee for frequent transit users. Check current application availability.']
      ]
    },
    {
      id:'hsbc',
      reason:'Both cards require a U.S. HSBC Premier checking account. If you already qualify, check the Accor quote for an international stay.',
      cards:[
        ['HSBC Premier',95,'https://www.us.hsbc.com/credit-cards/products/premier/','Earn 3× on gas and groceries and 2× on travel. Check whether your banking relationship reduces the standard fee.'],
        ['HSBC Elite',495,'https://www.us.hsbc.com/credit-cards/products/elite/','Earn 5× on eligible travel and 2× on dining and other travel. Check the eligible categories before paying the higher fee.']
      ]
    }
  ]},
  {tier:'D', title:'Extras and existing accounts', picks:[
    {id:'rove', reason:'Rove lets you earn on qualifying bookings with a card you already have. Compare the final price first. Look at JetBlue and Accor.', note:'For a purchase that earns the base rate, pair it with Venture for 2× miles or Double Cash for up to 2% back. Those cards earn their own rewards alongside Rove.', rates:'https://www.rove.com/'},
    {id:'us-bank', reason:'Already have Altitude Reserve? Check Accor and Flying Blue. The card closed to new applicants.', note:'Check legacy FlexPerks eligibility in your account. We couldn’t verify a second widely available transfer card.'},
    {id:'klarna', reason:'Eligible Klarna debit purchases can earn cash back you can use for travel rewards. Compare the cash value and membership cost first.', note:'Membership levels are separate from credit cards. Skip a new subscription just for points.'},
    {id:'elan', reason:'Accor is the only partner in this directory. Start with your bank’s transfer screen to confirm eligibility.', note:'The issuing bank sets access. We couldn’t verify two general U.S. card choices.'},
    {id:'barclays', reason:'Check an existing Arrival Plus balance for partners such as Flying Blue. The transfer batches may leave unused miles.', note:'A legacy card for existing holders. No second comparable card verified.'}
  ]},
  {tier:'E', title:'Company accounts only', picks:[
    {id:'brex', reason:'Brex corporate cards typically need 1,500 points for 1,000 airline miles. Check your company’s rules before planning around those miles.'},
    {id:'ramp', reason:'Ramp corporate card rewards depend on company settings. An administrator should check redemption options and permission to use them.'}
  ]}
]

function cardLine([name, fee, source, why]: Card, index: number) {
  return `<li><strong>${index ? 'Runner-up' : 'First pick'} · <a href="${esc(source)}">${esc(name)}</a></strong> · $${fee} a year<br>${esc(why)}</li>`
}

export function programGuide(programs: Program[]) {
  let rank = 0
  return `<section id="program-rankings" class="wrap program-guide" aria-labelledby="program-heading">
    <p class="eyebrow">U.S. rewards · December 21, 2026</p>
    <h2 id="program-heading">Which points go furthest?</h2>
    <p>For more family trips, we’d start with <strong>Bilt</strong>. We put economy seats for the whole group first, then affordable stays, everyday earnings and annual fees. We assume you pay in full and count no welcome bonuses.</p>
    <div class="bilt-example">
      <h3>Why we’d pick Palladium for family travel</h3>
      <p>In one example, Palladium earns <strong>24,000 more points a year</strong> than Obsidian. That’s the same number of points we once used for <a href="/#real-trips">four round-trip tickets to Fort Lauderdale</a>. Fares and taxes vary.</p>
      <p>It costs $400 more per year. Count only the hotel stays and other benefits that save you money on trips you already plan to take.</p>
      <details><summary>How we got 24,000 extra points</summary>
        <p>Imagine a family already spends $50,000 a year on eligible purchases outside housing. That includes $10,000 on groceries, $6,000 on direct travel and $34,000 on everything else.</p>
        <ul><li>Palladium · 100,000 points · $495 fee</li><li>Obsidian with groceries selected · 76,000 points · $95 fee</li><li>Blue · 50,000 points · $0 fee</li></ul>
        <p>These totals cover purchases alone. The same spending qualifies for <a href="https://www.bilt.com/terms">Platinum</a> on any of the three cards. To keep it year after year, earn 200,000 qualifying points or reach $50,000 in qualifying spending each calendar year. Rent and mortgage payments don’t count toward the spending threshold.</p>
        <p>Traveling as a family of four? <a href="https://www.bilt.com/terms/palladium-card-guide-to-benefits">Palladium’s lounge benefit</a> covers the cardholder and two guests. An extra guest costs $35 per visit.</p>
      </details>
      <details><summary>Which hotel credits and Bilt Cash rules apply?</summary>
        <p><strong>Keeping the original benefits.</strong> If you opened your card before 2027, select Flexible Bilt Cash and opt out of the new benefits in your card settings before your first anniversary in 2027. Moving to the new plan is permanent.</p>
        <p>Both cards earn 4% in Bilt Cash on eligible everyday spending under this option. That’s $2,000 in this example. Palladium adds $200 in annual Bilt Cash and up to $400 in hotel credits. Obsidian offers up to $100 in hotel credits. Each half-year, use up to $200 or $50 respectively on eligible Bilt Travel stays of at least two nights.</p>
        <p>Every 25,000 qualifying points earns <a href="https://support.biltrewards.com/hc/en-us/articles/42897766682381-Bilt-Card-2-0-Program-Overview">$50 in Bilt Cash</a>. With just these purchases and annual benefits, that brings our example to <strong>$2,400 in Bilt Cash on Palladium and $2,150 on Obsidian</strong>, plus the separate hotel credits.</p>
        <p>Use both cards’ hotel credits in full and Palladium’s extra $300 in hotel savings leaves $100 of the fee difference to cover with extra points or other benefits.</p>
        <p><strong>New benefits.</strong> Cards opened from January 1, 2027 and existing cards that switch get annual Bilt Cash of $600 for Palladium or $100 for Obsidian. This replaces the old annual credits and ends 4% earning. Palladium holders can use up to $200 of that balance twice a year for eligible hotel stays.</p>
        <p>Bilt Cash has spending limits and expires at the end of the month 12 months after you earn it. <a href="https://www.bilt.com/terms/bilt-card-offer-terms">Card terms</a> · <a href="https://www.bilt.com/terms/bilt-cash">Bilt Cash rules</a></p>
      </details>
    </div>
    <p class="guide-intro">Open a program for our reasons and card picks. We give two picks where we could verify two personal cards. Check the current terms and your route before applying.</p>
    ${programTiers.map(({tier, title, picks}) => `<section class="program-tier">
      <h3>Tier ${tier} · ${esc(title)}</h3>
      ${picks.map(pick => {
        const program = programs.find(p => p.id === pick.id)!
        return `<details data-pick="${pick.id}"${rank === 0 ? ' open' : ''}>
          <summary><span class="program-rank">${++rank}</span><span>${esc(program.name)}${pick.cards ? `<small>${esc(pick.cards[0][0])} · $${pick.cards[0][1]} a year</small>` : ''}</span></summary>
          <div class="program-notes">
            <p>${esc(pick.reason)}</p>
            ${pick.cards ? `<ul>${pick.cards.map(cardLine).join('')}</ul>` : ''}
            ${pick.note ? `<p>${esc(pick.note)}</p>` : ''}
            <a href="/transfer-partners/?issuer=${pick.id}">See transfer partners</a> · <a href="${esc(pick.rates ?? program.source)}">Source for ${esc(program.name)}</a>
          </div>
        </details>`
      }).join('')}
    </section>`).join('')}
    <a href="/destinations/" class="button">Find trips with my card ↗</a>
  </section>`
}
