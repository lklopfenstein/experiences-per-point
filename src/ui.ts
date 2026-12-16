export const esc = (value: unknown) => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[character]!)

export const num = (n: number | null, digits = 2) => n === null || !Number.isFinite(n)
  ? '—' : new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(n)
export const money = (cents: number | null) => cents === null || !Number.isFinite(cents)
  ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100)
export const cpp = (n: number | null) => n === null ? '—' : `${num(n)}¢`

type NumericOptions = { min?: number; max?: number; step?: number; placeholder?: string }
export function numberField(name: string, label: string, value: number | null, { min = 0, max = 100000000, step = 1, placeholder = '' }: NumericOptions = {}) {
  return `<label class="field"><span>${esc(label)}</span><input name="${name}" type="number" inputmode="${step === 1 ? 'numeric' : 'decimal'}" min="${min}" max="${max}" step="${step}" value="${value ?? ''}" placeholder="${esc(placeholder)}"></label>`
}
export function textField(name: string, label: string, value: string, type = 'text') {
  return `<label class="field"><span>${esc(label)}</span><input name="${name}" type="${type}" value="${esc(value)}"${type === 'text' ? ' maxlength="180"' : ''}></label>`
}
export function selectField(name: string, label: string, value: string, choices: ReadonlyArray<readonly [string, string]>) {
  return `<label class="field"><span>${esc(label)}</span><select name="${name}">${choices.map(([key, title]) => `<option value="${esc(key)}"${key === value ? ' selected' : ''}>${esc(title)}</option>`).join('')}</select></label>`
}
export const checkbox = (name: string, label: string, checked: boolean) =>
  `<label class="check"><input type="checkbox" name="${name}"${checked ? ' checked' : ''}> ${esc(label)}</label>`
export const field = (form: ParentNode, name: string) =>
  form.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)!
export const raw = (form: ParentNode, name: string) => field(form, name).value.trim()
export function numeric(form: ParentNode, name: string) {
  const input = field(form, name)
  if (!input.validity.valid || input.value.trim() === '') return null
  const value = Number(input.value)
  return Number.isFinite(value) ? value : null
}
export const cash = (form: ParentNode, name: string) => {
  const n = numeric(form, name)
  return n === null ? null : Math.round(n * 100)
}
export const checked = (form: ParentNode, name: string) => (field(form, name) as HTMLInputElement).checked
export const metric = (title: string, value: string, unit = '') =>
  `<div class="metric"><dt>${esc(title)}</dt><dd>${esc(value)}</dd>${unit ? `<dd class="unit">${esc(unit)}</dd>` : ''}</div>`
export const notice = (message: string) => `<p class="note">${esc(message)}</p>`
export const resultBox = (title: string) => `<section class="panel result-box"><h2>${esc(title)}</h2><div data-output aria-live="polite" aria-atomic="true"></div></section>`
export const bindLive = (root: HTMLElement, render: () => void) => {
  root.addEventListener('input', render)
  root.addEventListener('submit', event => event.preventDefault())
  render()
}

export function safeLoad<T>(key: string, validate: (value: unknown) => value is T): T | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    return validate(value) ? value : null
  } catch {
    return null
  }
}

export function setLocal(key: string, value?: unknown) {
  try {
    if (value === undefined) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
