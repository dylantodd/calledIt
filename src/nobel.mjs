// Count equally weighted subsets of people, conditional on the observed awards.
// Shared prizes stay together in the history. No independence assumption is needed.
export function choose(n,k) {
  if (k < 0 || k > n) return 0
  let count = 1
  for (let i=1; i<=k; i++) count = count*(n-i+1)/i
  return count
}

export function shortlist(study, list) {
  if (!['thomson','ladbrokes'].includes(list)) throw Error('Unknown comparison list')
  const rows = study.people.filter(r => r[list] && (!r.prize || r.prize >= study.firstAward))
  const names = new Set(rows.map(r=>r.name))
  if (names.size !== rows.length || !study.sheet.every(r=>names.has(r.name))) {
    throw Error('Check unique names and all four picks')
  }
  return rows
}

export function comparePicks(study, list, year) {
  if (!Number.isInteger(year) || year < study.firstAward || year > study.lastAward) {
    throw Error('Outside the observed award years')
  }
  const rows = shortlist(study,list)
  const n = rows.length
  const k = rows.filter(r=>r.prize <= year).length
  const size = study.sheet.length
  const total = choose(n,size)
  const hits = total - choose(n-k,size)
  return {year, n, k, total, hits, one:k/n, four:hits/total}
}

export function drawNames(people, size, random = Math.random) {
  const pool = [...people]
  // Partial Fisher-Yates shuffle for the illustrative draw only.
  for (let i=0; i<size; i++) {
    const j = i + Math.floor(random()*(pool.length-i))
    const tmp = pool[i]
    pool[i] = pool[j]
    pool[j] = tmp
  }
  return pool.slice(0,size)
}

export const percent = x => (100*x).toFixed(1)+'%'

// Also used in the README figure. Plot each award cycle as a discrete step.
export function historyPlot(study,list,through) {
  const years = Array.from({length:study.lastAward-study.firstAward+1},
    (_,i)=>comparePicks(study,list,study.firstAward+i))
  const x = year => 44 + 484*(year-study.firstAward)/(study.lastAward-study.firstAward)
  const y = value => 153 - value*138
  const tick = x(through)
  const current = years[through-study.firstAward]
  const series = (key,color) => {
    const point = y(current[key])
    const path = years.map((r,i) => (i?'H':'M')+x(r.year)+(i?' V':' ')+y(r[key])).join(' ')
    return `<path d="${path}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linejoin="round" ${key==='one'?'stroke-dasharray="6 4"':''}/>
      <circle cx="${tick}" cy="${point}" r="${key==='one'?4:6}" fill="${color}" stroke="white" stroke-width="2"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 550 168" aria-hidden="true">
    <g font-family="Arial,sans-serif" font-size="13" fill="#526573" text-anchor="end">
    ${[1,.75,.5,.25,0].map(p=>`<text x="36" y="${y(p)+4}">${100*p}%</text>
      <path d="M44 ${y(p)} H528" stroke="#d9e2e3" stroke-width="1"/>`).join('')}
    </g>
    <path d="M${tick} 5 V159" stroke="#152834" stroke-width="1.5"/>
    ${series('four','#00675e')}${series('one','#ad4229')}
    <rect x="${tick+2}" width="${530-tick}" y="0" height="163" fill="white" opacity=".72"/>
  </svg>`
}
