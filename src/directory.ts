import { field } from './ui.ts'

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')

export function setupDirectory(root: HTMLElement) {
  const issuer = field(root,'issuer')
  const kind = field(root,'kind')
  const query = field(root,'search')
  const status = root.querySelector<HTMLElement>('.directory-status')!
  const controls = root.querySelector<HTMLElement>('.partner-controls')!
  const blocks = root.querySelectorAll<HTMLDetailsElement>('[data-program]')
  const compare = root.querySelector<HTMLElement>('.rate-compare')!
  const list = compare.querySelector('ul')!
  const presets = root.querySelectorAll<HTMLButtonElement>('.shortcuts button')
  controls.hidden = false
  const params = new URLSearchParams(location.search)
  for (const input of [issuer,kind,query]) input.value = (params.get(input.name) ?? '').slice(0,70)
  function update() {
    const term = normalize(query.value)
    const active = issuer.value || kind.value || term
    let matches = 0
    const rows: HTMLElement[] = []
    for (const block of blocks) {
      let count = 0
      const eligible = !issuer.value || issuer.value === block.dataset.program
      const name = normalize(block.querySelector('summary span')!.textContent + ' ' + block.dataset.program)
      for (const group of block.querySelectorAll<HTMLElement>('[data-group]')) {
        const show = eligible && (!kind.value || kind.value === group.dataset.group)
        let visible = 0
        for (const row of group.querySelectorAll<HTMLElement>('li')) {
          const partner = normalize(row.firstElementChild!.firstChild!.textContent + ' ' + row.dataset.alias)
          row.hidden = !show || !(partner.includes(term) || name.includes(term))
          if (!row.hidden) {
            visible++
            rows.push(row)
          }
        }
        count += visible
        group.hidden = !visible
      }
      block.hidden = !count
      block.open = !!count && (!!active || block.dataset.program === 'bilt')
      if (count) matches++
      block.querySelector('summary small')!.textContent = `${count} partner${count===1?'':'s'}`
    }
    const single = term && matches > 1 && rows.every(row=>row.dataset.partner === rows[0].dataset.partner)
    compare.hidden = !single
    list.replaceChildren()
    if (single) {
      compare.querySelector('h2')!.textContent = rows[0].firstElementChild!.firstChild!.textContent
      for (const row of rows) {
        const block = row.closest('details')!
        block.open = false
        const li = document.createElement('li')
        const name = document.createElement('span')
        name.textContent = block.querySelector('summary span')!.textContent
        li.append(name,row.querySelector('.rate')!.cloneNode(true))
        list.append(li)
      }
    }
    for (const btn of presets) if (!btn.hasAttribute('data-clear')) {
      btn.setAttribute('aria-pressed',String(normalize(btn.textContent!)===term))
    }
    status.textContent = matches ? `${matches} rewards program${matches===1?'':'s'} · ${single ? 'Open a card below for its rules' : active ? 'Matching partners' : 'Open a program to see its partners'}`
      : 'No match here. Reset the filters or try another name.'
  }
  controls.addEventListener('input',update)
  for (const btn of presets) btn.addEventListener('click',()=>{
    if (btn.hasAttribute('data-clear')) issuer.value = ''
    kind.value = ''
    query.value = btn.hasAttribute('data-clear') || btn.getAttribute('aria-pressed')==='true' ? '' : btn.textContent!
    update()
  })
  update()
}
