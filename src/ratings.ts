import { esc, field, numberField, numeric } from './ui.ts'

export type Perspective = 'me' | 'partner' | 'both'

export function tripRating(me: number | null, partner: number | null, view: Perspective) {
  const votes = view === 'both' ? [me, partner] : [view === 'me' ? me : partner]
  if (votes.some(v => v === null || !Number.isInteger(v) || v < 0 || v > 100)) return null
  return Math.min(...votes as number[])
}

const anchors = ['Skip', 'Maybe', 'Happy to go', 'Excited', 'Dream trip']

export function ratingField(name: string, label: string, value: number | null) {
  return `<div class="rating" data-rating="${name}">
    ${numberField(name, label, value, { max: 100, placeholder: '0–100' })}
    <div class="anchors" role="group" aria-label="${esc(label)} presets">
      ${anchors.map((text, i) => `<button type="button" data-rate="${i * 25}" aria-pressed="${value === i * 25}">${text}<span>${i * 25}</span></button>`).join('')}
    </div></div>`
}

// Delegate so the same controls also work on newly added planner trips.
export function bindRatings(root: HTMLElement) {
  root.addEventListener('click', event => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-rate]')
    if (!button) return
    const input = field(root, button.closest<HTMLElement>('[data-rating]')!.dataset.rating!)
    input.value = button.dataset.rate!
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  root.addEventListener('input', event => {
    const group = (event.target as HTMLElement).closest<HTMLElement>('[data-rating]')
    if (!group) return
    const value = numeric(group, group.dataset.rating!)
    group.querySelectorAll<HTMLElement>('[data-rate]').forEach(b =>
      b.setAttribute('aria-pressed', String(value === Number(b.dataset.rate))))
  })
}
