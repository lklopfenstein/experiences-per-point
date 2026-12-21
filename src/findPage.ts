import { eligibleFares, findTrips, partners, results } from './destinations.ts'
import { field } from './ui.ts'
import { retrieved } from './escapeFares.ts'

const form = document.querySelector<HTMLElement>('.escape-form')!
const output = document.querySelector<HTMLElement>('#escapes')!
const status = document.querySelector<HTMLElement>('.escape-status')!
const card = field(form,'card')
const origin = field(form,'origin')
const partner = field(form,'partner') as HTMLSelectElement
const bonus = field(form,'bonus') as HTMLInputElement
function render() {
  const pct = Number(bonus.value)
  const valid = bonus.validity.valid && (!pct || partner.value)
  const trips = valid ? findTrips(card.value,origin.value,partner.value,pct) : []
  status.textContent = !valid ? (bonus.validity.valid ? 'Choose the partner offering this bonus.' : 'Use a whole percentage from 0 to 200.') :
    (Date.now()-Date.parse(retrieved)>30*86400000 ? 'Historical examples. Use these dates as seasonal ideas only. ' : '') +
    (pct ? `Trying ${pct}% with ${partners[partner.value as keyof typeof partners]![0]}. ` : '') +
    `${trips.length} destination${trips.length===1?'':'s'} for ${card.value} from ${origin.value}.`
  output.innerHTML = valid ? results(card.value,origin.value,trips) : ''
}
function refresh() {
  const eligible = new Set(eligibleFares(card.value,origin.value).map(t=>t.partner))
  partner.replaceChildren(new Option('Select a partner',''), ...[...eligible].map(k=>new Option(partners[k]![0],k)))
  bonus.value = ''
  bonus.disabled = partner.disabled = !eligible.size
  render()
}
// Support airport links without sending the selection to the server.
const airport = location.hash.slice(1).toUpperCase()
if ([...document.querySelectorAll<HTMLOptionElement>('[name=origin] option')].some(o=>o.value===airport)) origin.value=airport
form.hidden = false
card.addEventListener('change',refresh)
origin.addEventListener('change',refresh)
partner.addEventListener('change',render)
bonus.addEventListener('input',render)
output.addEventListener('click',e=>{
  const button = (e.target as Element).closest<HTMLButtonElement>('[data-from]')
  if (!button) return
  origin.value = button.dataset.from!
  refresh()
  origin.focus()
})
refresh()
