// The builder provides "data" and the shared date functions above this script.
const byId = id => document.getElementById(id)
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const date = value => new Date(value).toLocaleDateString('en-US', {
  year:'numeric', month:'short', day:'numeric', timeZone:'UTC'
})
const link = (url, label) =>
  '<a rel="noopener noreferrer" target="_blank" href="' + esc(url) + '">' + esc(label) + ' ↗</a>'
const chartYears = Math.max(30, ...data.cases.filter(r => r.outcome === 'realized')
  .map(r => Math.ceil(days(r.aired, r.event) / 365.25 / 5) * 5))
const groups = [
  {name:'Realized', items:data.cases.filter(r => r.outcome === 'realized')},
  {name:'Watchlist', items:data.cases.filter(r => r.outcome === 'open')},
  {name:'Fact checks', items:data.cases.filter(r => ['partial','excluded'].includes(r.outcome))}
]
let group = 0
let selected = groups[0].items[0]
let period = 20

function buttons(id, labels, pick) {
  const items = labels.map((label, index) => {
    const btn = document.createElement('button')
    btn.textContent = label
    btn.type = 'button'
    btn.addEventListener('click', () => pick(index))
    byId(id).append(btn)
    return btn
  })
  return current => items.forEach((b,i) => b.setAttribute('aria-pressed', String(i === current)))
}
const setTab = buttons('tabs', groups.map(g => g.name + '  ·  ' + g.items.length), i => {
  if (group === i) return
  group = i
  selected = groups[i].items[0]
  render()
})
const setWindow = buttons('windows', windows.map(w => w === null ? 'Any' : w + 'y'), i => {
  period = windows[i]
  render()
})

function render() {
  setTab(group)
  setWindow(windows.indexOf(period))
  const items = groups[group].items
  const realized = group === 0
  byId('controls').hidden = group === 2
  const matches = items.filter(r => assess(r,period,data.asOf).included).length
  const scope = period === null ? 'with no time limit' : 'within ' + period + ' years'
  byId('summary').textContent = [
    matches + ' of ' + items.length + ' events happened ' + scope,
    items.length + ' dates to watch',
    'Why these two claims fall short'
  ][group]
  byId('caption').textContent = [
    'Each line spans ' + chartYears + ' years from broadcast. The vertical mark shows the selected cutoff. This gallery counts eventual events separately from the dates the writers implied.',
    'These leads were recorded before the target years. A window can close while a prediction is still open.',
    'A partial match or an edited clip stays out of the count at every time setting.'
  ][group]
  if (realized && period === null) byId('caption').textContent =
    'Each line spans ' + chartYears + ' years from broadcast. Any counts every realized event. The date implied by the scene is still graded separately.'
  const list = byId('rows')
  list.replaceChildren()
  for (const r of items) {
    const score = assess(r, period, data.asOf)
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.dataset.id = r.id
    btn.setAttribute('aria-controls','detail')
    const isOpen = r.outcome === 'open'
    const status = realized ? (score.included ? 'Counted' : 'Outside') :
      isOpen ? r.target.from.slice(0,4) : r.outcome === 'partial' ? 'Partial' : 'Excluded'
    const meta = r.show + '  /  ' + r.episode
    const wait = realized ? elapsed(r.aired, r.event) : ''
    btn.className = 'row ' + (realized && !score.included ? 'late' : '')
    btn.innerHTML = '<span class="rowtext"><span class="meta">' + esc(meta) + '</span>' +
      '<span class="title">' + esc(r.title) + '</span></span>' +
      '<span class="stats">' + esc(wait) + '<span>' + status + '</span></span>'
    if (realized) {
      const end = days(r.aired, anniversary(r.aired, chartYears))
      const percent = (d) => 100 * days(r.aired,d) / end + '%'
      btn.innerHTML += '<span class="track" aria-hidden="true"><i style="width:' + percent(r.event) +
        '"></i>' + (score.cutoff ? '<b style="left:' + percent(score.cutoff) + '"></b>' : '') + '</span>'
    }
    btn.addEventListener('click', () => {
      selected = r
      detail()
      if (window.matchMedia('(max-width: 790px)').matches) {
        byId('detail').focus({preventScroll:true})
        byId('detail').scrollIntoView({block:'start'})
      }
    })
    list.append(btn)
  }
  detail()
}

function detail() {
  const r = selected
  for (const btn of byId('rows').children) {
    btn.setAttribute('aria-pressed', String(btn.dataset.id === r.id))
  }
  const s = assess(r,period,data.asOf)
  const info = []
  info.push(['Broadcast',date(r.aired)])
  if (r.target) info.push(['Story target',r.target.label])
  if (s.realized) info.push(['Realized',date(r.event)])
  if (r.outcome === 'partial') info.push(['Comparison only',date(r.event)])
  if (s.realized || r.outcome === 'open') {
    info.push(['Window ends',s.cutoff ? date(s.cutoff) : 'No limit'])
    if (s.realized) {
      info.push(['Window result',s.included ? 'Counted' :
        days(s.cutoff,r.event).toLocaleString('en-US') + ' days beyond cutoff'])
    } else if (s.targetBeyond) info.push(['Window result','Target beyond cutoff'])
    else info.push(['Window result','Awaiting outcome'])
    if (r.target) info.push(['Story timing',s.timing])
  }
  const tag = r.outcome === 'open' ? 'Open' : r.outcome === 'excluded' ?
    'Excluded' : r.outcome === 'partial' ? 'Partial' : 'Realized'
  byId('detail').innerHTML =
    '<div class="meta">' + tag + ' &nbsp; / &nbsp; ' + esc(r.kind) + '</div>' +
    '<h2>' + esc(r.title) + '</h2><p class="episode">' + esc(r.show + ' · ' + r.episode + ' · ' + r.name) + '</p>' +
    '<p>' + esc(r.scene) + '</p><dl>' +
    info.map(([key,value]) => '<div><dt>' + esc(key) + '</dt><dd>' + esc(value) + '</dd></div>').join('') +
    '</dl>' + (r.target ? '<div class="fine">' + esc(r.target.basis) + '.</div>' : '') +
    '<p>' + esc(r.note) + '</p><details><summary>What counts?</summary><p>' + esc(r.rule) + '</p></details>' +
    '<div class="label refs">Evidence</div><div class="sources">' +
    r.sources.map(x => link(x.url,x.label)).join('') + '</div><a class="back" href="#tabs">↑ Back to cases</a>'
}
byId('queue').innerHTML = data.queue.map(row => '<div class="qrow"><b>' +
  esc(row.show + ' · ' + row.episode) + '</b>' + link(row.url,row.name) +
  '<span>' + date(row.aired) + '</span></div>').join('')
document.querySelector('a[href="#rules"]').addEventListener('click', () => {byId('rules').open = true})
render()
