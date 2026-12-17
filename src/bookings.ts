import { esc, num } from './ui.ts'

// Owner-reported bookings. Each total covers the whole group in both directions.
// Keep these separate from the rotating, one-way Seats.aero fare comparisons.
type Booking = {
  from: string
  to: string
  when: string
  travelers: number
  groupRoundTripPoints: number
  higherTaxes?: boolean
}

const bookings: Booking[] = [
  { from: 'Columbus, OH', to: 'Fort Lauderdale, FL', when: 'February', travelers: 4, groupRoundTripPoints: 24000 },
  { from: 'Columbus, OH', to: 'San Juan, Puerto Rico', when: 'November', travelers: 2, groupRoundTripPoints: 18000 },
  { from: 'Columbus, OH', to: 'Phoenix, AZ', when: 'Spring break', travelers: 2, groupRoundTripPoints: 40000 },
  { from: 'Cleveland, OH', to: 'San Antonio, TX', when: 'Spring break', travelers: 4, groupRoundTripPoints: 104000 },
  { from: 'Columbus, OH', to: 'Liberia, Costa Rica', when: 'March', travelers: 4, groupRoundTripPoints: 72000, higherTaxes: true },
  { from: 'Pittsburgh, PA', to: 'Reykjavík, Iceland', when: 'August', travelers: 2, groupRoundTripPoints: 62000, higherTaxes: true },
]

export const realTrips = `<section class="wrap bookings" id="real-trips" aria-labelledby="bookings-title">
  <div>
    <p class="eyebrow"><span class="dot"></span>Real bookings</p>
    <h2 id="bookings-title">Four people to Florida and back</h2>
    <p>We booked all four round-trip tickets to Fort Lauderdale for <strong>24,000 points total.</strong></p>
    <p>Each total covers <strong>the whole group, both ways.</strong> Taxes are separate. Fares and availability change.</p>
  </div>
  <ul aria-label="Round trips we booked">
    ${bookings.map(b => `<li>
      <div><strong>${esc(b.to)}</strong><small>From ${esc(b.from)} · ${esc(b.when)}</small></div>
      <div><strong>${num(b.groupRoundTripPoints)} points total</strong><small>Round trip for ${b.travelers}</small></div>
      ${b.higherTaxes ? '<small>Plus higher international taxes</small>' : ''}
    </li>`).join('')}
  </ul>
</section>`
