import {comparePicks,historyPlot,percent} from './nobel.mjs'

export function poolTable(study) {
  const lines = ['list,through_year,eligible_people,winners,groups_of_four,groups_with_winner']
  for (const list of ['thomson','ladbrokes']) {
    for (let year=study.firstAward; year<=study.lastAward; year++) {
      const s = comparePicks(study,list,year)
      lines.push([list,year,s.n,s.k,s.total,s.hits].join(','))
    }
  }
  return lines.join('\n')+'\n'
}

export function poolFigure(study) {
  const s = comparePicks(study,'thomson',2016)
  const grouped = n => n.toLocaleString('en-US')
  const plot = historyPlot(study,'thomson',s.year)
    .replace('<svg ', '<svg x="425" y="81" width="545" height="185" ')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 328" role="img" aria-labelledby="title desc">
<title id="title">One winner. Four guesses.</title>
<desc id="desc">By 2016, ${s.k} of ${s.n} individual contenders and ${grouped(s.hits)} of ${grouped(s.total)} possible groups of four had at least one economics prize winner.</desc>
<rect width="1000" height="328" rx="18" fill="white"/>
<path d="M18 0 H405 V328 H18 Q0 328 0 310 V18 Q0 0 18 0" fill="#152834"/>
<g font-family="Arial,sans-serif" font-size="17" fill="#152834">
  <text x="32" y="44" font-family="monospace" font-size="14" fill="#9cdccf" letter-spacing="1">THE SIMPSONS   /   ECONOMICS</text>
  <text x="32" y="101" font-family="Georgia,serif" font-size="48" fill="white">One winner.</text>
  <text x="32" y="153" font-family="Georgia,serif" font-size="48" fill="#9cdccf">Four guesses.</text>
  <path d="M32 184 H372" stroke="#73919c" stroke-dasharray="4 4"/>
  <text x="32" y="218" fill="white">All four picks appeared on public lists.</text>
  <text x="32" y="249" fill="white">How often would four names from</text>
  <text x="32" y="273" fill="white">Thomson’s list include a winner?</text>
  <text x="445" y="36" font-weight="bold">At least one winner by 2016</text>
  <g font-size="18" font-weight="bold">
  <path d="M445 64 h23" stroke="#ad4229" stroke-width="3" stroke-dasharray="5 3"/>
  <text x="476" y="70" fill="#ad4229">One pick · ${percent(s.one)}</text>
  <path d="M685 64 h23" stroke="#00675e" stroke-width="3"/>
  <text x="716" y="70" fill="#00675e">Four picks · ${percent(s.four)}</text>
  </g>
  ${plot}
  <g font-size="14" text-anchor="middle" fill="#536570">
  <text x="469" y="273">2010</text><text x="648" y="273">2016</text><text x="948" y="273">2026</text>
  </g>
  <text x="445" y="306" fill="#536570" font-size="15">${grouped(s.hits)} of ${grouped(s.total)} groups · All combinations weighted equally</text>
</g></svg>
`
}
