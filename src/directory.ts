import { field } from './ui.ts'

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')

export function setupDirectory(root: HTMLElement) {
  const issuer = field(root,'issuer')
  const status = root.querySelector<HTMLElement>('.directory-status')!
  const blocks = [...root.querySelectorAll<HTMLDetailsElement>('[data-program]')]
  root.querySelector<HTMLElement>('.partner-controls')!.hidden = false
  const url = new URL(location.href)
  const params = url.searchParams
  const selected = params.get('issuer')
  if (selected !== null && (!selected || blocks.some(b=>b.dataset.program===selected))) issuer.value = selected
  else if (params.has('kind') || params.has('search')) issuer.value = ''

  // Preserve existing links to hotel transfers and partner comparisons.
  function update() {
    const kind = params.get('kind')
    const term = normalize((params.get('search') ?? '').slice(0,70))
    let matches = 0
    for (const block of blocks) {
      const eligible = !issuer.value || issuer.value === block.dataset.program
      const name = block.querySelector('summary span')!.textContent!
      let count = 0
      for (const tier of block.querySelectorAll<HTMLElement>('[data-tier]')) {
        let visible = 0
        for (const row of tier.querySelectorAll<HTMLElement>('[data-partner]')) {
          const text = row.querySelector('summary')!.textContent + ' ' + row.dataset.alias + ' ' + name
          row.hidden = !!((kind && kind !== row.dataset.group) || (term && !normalize(text).includes(term)))
          if (!row.hidden) visible++
        }
        tier.hidden = !visible
        count += visible
      }
      block.hidden = !eligible || !count
      block.open = !block.hidden && !!(issuer.value || term || kind)
      if (!block.hidden) matches += count
      block.querySelector('summary small')!.textContent = `${count} partner${count===1?'':'s'}`
    }
    status.textContent = matches ? (kind || term ? 'Filtered results · ' : '') : 'No matching partners. '
    if (kind || term) {
      const clear = document.createElement('a')
      clear.href = '?issuer=' + issuer.value
      clear.textContent = 'View all partners'
      status.append(clear)
    }
  }
  issuer.addEventListener('change',()=>{
    url.hash = ''
    params.delete('kind')
    params.delete('search')
    params.set('issuer',issuer.value)
    history.replaceState(null,'',url)
    update()
  })
  // Build the expanded comparison from the same static rates, only on demand.
  for (const lead of root.querySelectorAll<HTMLDetailsElement>('.lead')) {
    lead.addEventListener('toggle',()=>{
      const row = lead.closest<HTMLElement>('[data-partner]')!
      const compare = lead.querySelector<HTMLElement>('[data-compare]')!
      if (!lead.open || compare.childElementCount) return
      for (const other of root.querySelectorAll(`[data-partner="${row.dataset.partner}"]`)) {
        if (other===row) continue
        const program = other.closest('[data-program]')!
        const link = document.createElement('a')
        link.href = '?issuer=' + program.getAttribute('data-program') + '#' + other.id
        link.textContent = program.querySelector('summary span')!.textContent
        const line = document.createElement('div')
        line.append(link,other.querySelector('.rate')!.cloneNode(true))
        compare.append(line)
      }
      if (compare.childElementCount) {
        const title = document.createElement('strong')
        title.textContent = 'Other ways to transfer here'
        compare.prepend(title)
      }
    })
  }
  update()
  // Keep the same redemption in view when comparing another card's rules.
  const target = document.getElementById(url.hash.slice(1))
  if (target?.matches('[data-partner]') && root.contains(target) && !target.closest('[hidden]')) {
    target.closest('details')!.open = true
    target.querySelector('details')!.open = true
    target.scrollIntoView({block:'center'})
  }
}
