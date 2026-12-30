// The report builder supplies study data, DOM helpers and the shared counting functions.
function mountNobel(study) {
  const source = byId('pool-source')
  const slider = byId('award-year')
  const fmt = n => n.toLocaleString('en-US')
  const famous = study.people.find(p=>p.name === study.sheet.find(s=>s.picker==='Milhouse').name)
  const sheet = study.sheet.map(p=>({...p,...study.people.find(r=>r.name===p.name)}))
  let draw = []
  slider.min = study.firstAward
  slider.max = study.lastAward
  slider.value = famous.prize
  byId('evidence-links').innerHTML = study.sources.map(s=>link(s.url,s.label)).join('')

  function updateDraw() {
    byId('draw-label').textContent = draw.length ? 'Draw again' : 'Draw four names'
    const year = +slider.value
    const winners = draw.filter(r=>r.prize<=year).length
    byId('draw-result').innerHTML = !draw.length ? 'Try a random group from the same list.' :
      `<strong>${winners} of 4 won by ${year}</strong> ` +
      draw.map(r=>esc(r.name)+(r.prize<=year?' ✓':'')).join(' · ')
  }

  function update() {
    const year = +slider.value
    const list = source.value
    const rows = shortlist(study,list)
    const {n,k,hits,total,one,four} = comparePicks(study,list,year)
    byId('through').textContent = year
    byId('one-rate').textContent = percent(one)
    byId('four-rate').textContent = percent(four)
    byId('history').innerHTML = historyPlot(study,list,year)
    byId('pool-counts').innerHTML = `<b>${k} of ${n}</b> contenders won by ${year}. <b>${fmt(hits)} of ${fmt(total)}</b> possible groups of four included a winner.`
    byId('pick-list').innerHTML = sheet.map(r => {
      const won = r.prize<=year
      return `<div class="pick${won?' won':''}"><small>${esc(r.picker)}</small><b>${esc(r.name)}</b><span>${won?'✓ '+r.prize:'No win'}</span></div>`
    }).join('')
    byId('pool-score').textContent = year === study.firstAward
      ? '0 of 4. Diamond, Mortensen and Pissarides won the 2010 prize.'
      : year < famous.prize ? `0 of 4. No one on the sheet had won by ${year}.`
      : '1 of 4. Holmström shared the 2016 prize with Oliver Hart, six years after the bet.'
    const excluded = study.people.filter(p=>p[list] && p.prize < study.firstAward)
    byId('equation').textContent = `${fmt(total)} groups minus ${fmt(total-hits)} with no winner leaves ${fmt(hits)} with at least one. That’s ${percent(four)}.`
    byId('names-heading').textContent = (list==='thomson'?'Thomson':'Ladbrokes')+' · '+n+' contenders'
    byId('pool-exclusions').textContent = 'Previous winners excluded from the draw include ' +
      excluded.map(r=>r.name+' ('+r.prize+')').join(', ')+'.'
    byId('table-year').textContent = year
    byId('pool-names').innerHTML = rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${list==='thomson'?esc(r.thomson):'2009'}</td><td>${r.prize<=year?r.prize:'·'}</td></tr>`).join('')
    updateDraw()
  }
  for (const [id,year] of [['original',study.firstAward],['famous',famous.prize],['latest',study.lastAward]]) {
    const button = byId(id)
    button.textContent = year
    button.addEventListener('click',()=>{ slider.value = year; update() })
  }
  byId('redraw').addEventListener('click',()=>{
    draw = drawNames(shortlist(study,source.value),sheet.length)
    updateDraw()
  })
  source.value = 'thomson'
  source.addEventListener('change',()=>{ draw=[]; update() })
  slider.addEventListener('input', update)
  update()
}
mountNobel(data.nobel)
