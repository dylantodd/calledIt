import {anniversary, assess, days, elapsed} from './scoring.mjs'

// Generate the GitHub figure from the same data and rules as the report.
export function waitChart({cases, asOf}) {
  const rows = cases.filter(r => assess(r,null,asOf).realized)
    .sort((a,b) => days(a.aired,a.event) - days(b.aired,b.event))
  const horizon = Math.max(30,...rows.map(r => Math.ceil(days(r.aired,r.event)/365.25/5)*5))
  const x = year => 316 + year / horizon * 514
  const y = i => 136 + i * 55
  const bottom = y(rows.length)
  const xml = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const marks = rows.map((r,i) => {
    const {included} = assess(r,20,asOf)
    const color = included ? '#076c62' : '#b24027'
    const pos = x(horizon * days(r.aired,r.event)/days(r.aired,anniversary(r.aired,horizon)))
    return `<g transform="translate(0 ${y(i)})">
  <text x="32" y="-2" font-size="17" font-weight="bold">${xml(r.short)}</text>
  <text x="32" y="17" font-size="13" fill="#546975">${xml(r.show)} · ${r.episode}</text>
  <path d="M316 0H830" stroke="#d6e1df" stroke-width="3"/>
  <path d="M316 0H${pos}" stroke="${color}" stroke-width="4"/>
  <circle cx="${pos}" cy="0" r="6" fill="${color}"/>
  <text x="966" y="6" text-anchor="end" font-size="16" font-family="monospace">${elapsed(r.aired,r.event)}</text>
</g>`
  }).join('\n')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${bottom+52}" viewBox="0 0 1000 ${bottom+52}" font-family="Arial, sans-serif" fill="#152834" role="img" aria-labelledby="title desc">
<title id="title">How long did it take?</title>
<desc id="desc">Time from broadcast to each selected event. A line at 20 years marks the cutoff.</desc>
<rect x="0" y="0" width="1000" height="100%" fill="#f7f8f6" rx="13"/>
<text x="32" y="34" font-family="monospace" font-size="13" font-weight="bold" fill="#076c62" letter-spacing="2">CALLED IT?  /  CASE NOTES</text>
<text x="32" y="78" font-family="Georgia, serif" font-size="36">How long did it take?</text>
<text x="966" y="74" font-size="16" text-anchor="end">Years after broadcast</text>
<path d="M32 96H968" stroke="#cbd5d6"/>
${marks}
<path d="M${x(20)} 105V${bottom-28}" stroke="#152834" stroke-dasharray="4 4" stroke-width="1.5"/>
${[0,10,20,horizon].map(year => `<text x="${x(year)}" y="${bottom-6}" text-anchor="middle" font-size="14" font-family="monospace">${year===20?'20y cutoff':year+'y'}</text>`).join('\n')}
<text x="32" y="${bottom+29}" font-size="14" fill="#546975">Selected realized events only. The timing implied by the episode is scored separately.</text>
</svg>\n`
}
