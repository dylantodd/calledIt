import {readFileSync} from 'node:fs'
import {horizon} from './triage.mjs'

const source = file => readFileSync(new URL(file,import.meta.url),'utf8')
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;')
const labels = {first:'Review first',check:'Check context',quiet:'No dialogue flag',incomplete:'Missing or unreadable'}
const allFlags = e => [...e.dialogue.flags,...e.ocr.flags]
const rank = value => Object.keys(labels).indexOf(value.priority)

function sources(e) {
  if (!e.tvmaze) return ''
  return `<div class="sources"><code>${esc(e.key)}.srt</code>
    <a rel="noreferrer" href="${esc(e.tvmaze)}">US listing · ${e.episode}</a>
    ${e.reference ? `<a rel="noreferrer" href="${esc(e.reference)}">Archive · ${e.archiveNumber}</a>` : ''}
    </div>`
}

function flagRow(f,e) {
  const id = e.key + '/' + f.track + '/' + f.ids.join('-')
  return `<section class="prompt ${f.priority}">
    <div class="meta">${labels[f.priority]} · ${esc(f.at)} · ${f.track} · ${f.kind}</div>
    <p class="quote">${esc(f.text)}</p>
    <p>${esc(f.reason)}</p>
    ${f.suggestions.map(s => `<p>Model · ${s.kind} · ${esc(s.claim)}</p>`).join('')}
    <label>Decision <select data-key="${esc(id)}">
      <option value="">Pending</option><option>Keep as lead</option><option>Inspect scene</option>
      <option>Duplicate</option><option>Dismiss</option>
    </select></label></section>`
}

function episode(e,open) {
  const tracks = [['Dialogue',e.dialogue],['OCR',e.ocr]]
  const samples = tracks.flatMap(([label,t]) => t.spotChecks.map(c =>
    `<p><code>${label} · ${esc(c.at)}</code> ${esc(c.text)}</p>`))
  const flags = allFlags(e).sort((a,b) => rank(a)-rank(b))
  return `<details class="entry" ${open?'open':''}><summary>
    <span class="meta">${esc(e.show)} · ${e.episode} · ${e.aired}</span>
    <span class="title">${esc(e.name)}</span>
    <span class="tag">${labels[e.priority]}${flags.length ? ' · '+flags.length : ''}</span>
    ${tracks.some(([,t])=>t.warnings.length) ? '<span class="warn"> · Check coverage</span>' : ''}</summary>
    ${sources(e)}
    <p class="small">${tracks.map(([name,t]) => name + ' · ' + t.status +
      (t.cues ? ' (' + t.cues + ' cues)' : '')).join(' &nbsp; / &nbsp; ')} · Visual review pending</p>
    ${tracks.flatMap(([,t])=>t.warnings).map(w=>`<p class="warn">${esc(w)}</p>`).join('')}
    ${flags.map(f=>flagRow(f,e)).join('')}
    ${samples.length ? `<details class="samples"><summary>Spot-check unflagged cues (${samples.length})</summary>${samples.join('')}</details>` : ''}
    </details>`
}

function controls() {
  const get = id => document.getElementById(id)
  function update() {
    const p = +get('risk').value, n = +get('years').value
    get('annual').textContent = p+'%'
    get('length').textContent = n + (n === 1 ? ' year' : ' years')
    const result = horizon(p/100,n)
    for (const key of ['by','first']) {
      const pct = result[key]*100
      get(key+'Label').textContent = (key==='by'?'By year ':'First in year ')+n
      get(key+'Value').textContent = (pct < .005 ? '<0.01' : pct.toFixed(2))+'%  ·  '+result[key+'Bits'].toFixed(2)+' bits'
      get(key+'Bar').style.width = pct+'%'
    }
  }
  get('risk').oninput = get('years').oninput = update
  update()
  get('save').onclick = () => {
    const decisions = Array.from(document.querySelectorAll('select[data-key]'), el =>
      ({key:el.dataset.key,decision:el.value || 'Pending'}))
    const {scope,runId} = document.body.dataset
    const data = {scope,runId,decisions}
    const a = document.createElement('a')
    a.download = scope+'-'+runId+'-decisions.json'
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
}

export function render({scope,episodes,model,unused,pilot,runId}) {
  const initial = horizon(.05,20)
  const demo = scope === 'demo'
  const flags = episodes.flatMap(allFlags)
  const first = flags.filter(f=>f.priority==='first').length
  const loaded = episodes.filter(e=>e.dialogue.cues).length
  const sorted = [...episodes].sort((a,b)=>rank(a)-rank(b))
  const css = source('style.css') + '\n' + source('screen.css')
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Called It? | ${scope} review</title><style>${css}</style></head>
<body data-scope="${esc(scope)}" data-run-id="${esc(runId)}">
<header><a class="brand" href="#review"><svg width="34" height="29" viewBox="0 0 34 29" aria-hidden="true"><rect x="1" y="2" width="32" height="23" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 14h5l4-8 5 15 4-7h6" fill="none" stroke="currentColor" stroke-width="2.3"/></svg>Called It?</a>
<nav class="nav"><a href="#review">Queue</a><a href="#math">Surprisal</a>${demo?'<a href="#pilot">Pilot</a>':''}</nav></header>
<div class="eyebrow">Pass 01 &nbsp; / &nbsp; ${demo?'Fictional demo':scope+' · private screening'}</div>
<h1>Worth a second look<span>?</span></h1>
<p class="lede">${demo?'An invented clip with eight dialogue cues and one written sign.':'Loaded dialogue for '+loaded+' of '+episodes.length+' episodes.'}
 Check the scene before looking up what happened. Several clues may point to the same claim.</p>
<noscript>Enable JavaScript for the sliders and decision export.</noscript>
<main class="work"><div id="review">
<div class="counter"><strong>${first}</strong> review first <strong>${flags.length-first}</strong> check context</div>
<p class="small">${model ? 'Rules + requested local model · '+esc(model) : 'Rules only'} · Priorities are uncalibrated.</p>
${unused.length?`<p class="warn">Unmatched or outside this selection · ${unused.map(esc).join(', ')}</p>`:''}
${sorted.map((e,i)=>episode(e,i===0)).join('')}
<section class="actions" ${flags.length?'':'hidden'}><button id="save">Export decisions ↓</button>
<p class="small">Export before closing. Save this run’s JSON alongside it before rerunning. Run ID · ${esc(runId)}</p></section>
</div>
<aside id="math"><div class="meta">Experiment &nbsp; / &nbsp; Timing</div>
<h2>By then or right then?</h2>
<p>Imagine the same chance each year, provided the event has yet to occur. Try giving it more time.</p>
<label>Annual chance <output id="annual" for="risk">5%</output><input type="range" id="risk" min="1" max="30" value="5"></label>
<label>Time window <output id="length" for="years">20 years</output><input type="range" id="years" min="1" max="30" value="20"></label>
<div aria-live="polite">${['by','first'].map(key=>`<div class="result ${key}">
<b id="${key}Label">${key === 'by' ? 'By year 20' : 'First in year 20'}</b><span id="${key}Value">${(100*initial[key]).toFixed(2)}% · ${initial[key+'Bits'].toFixed(2)} bits</span>
<div class="track"><i id="${key}Bar" style="width:${initial[key]*100}%"></i></div></div>`).join('')}</div>
<p>The bars show probability. One extra bit of surprisal means the event was half as likely under this assumption.</p>
<details><summary>Where do the bits come from?</summary>
<p>For annual chance <i>p</i> and year <i>n</i>, the chance by that year is 1 − (1 − p)<sup>n</sup>. The chance of a first occurrence in that year is p(1 − p)<sup>n − 1</sup>.</p>
<p>Surprisal = −log₂(probability). These are invented odds. The study assigns no odds to real scenes.</p></details>
</aside></main>
${demo ? `<section id="pilot"><div class="eyebrow">Next &nbsp; / &nbsp; Eight episodes</div>
<h2>Match the title before the number.</h2><p>These are reference links only. All eight reviews are pending. The filenames use US broadcast order. Look for the two different codes on Futurama’s February 2000 episode.</p>
${pilot.map(e=>`<div class="guide"><div class="meta">${esc(e.show)} · ${e.aired}</div>
<b>${esc(e.name)}</b>${sources(e)}</div>`).join('')}</section>` : ''}
<footer>Called It? · ${scope} · Human review required<span>Episode metadata · <a href="https://www.tvmaze.com/api" rel="noreferrer">TVmaze</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noreferrer">CC BY-SA 4.0</a></span></footer>
<script>${horizon.toString()}\n(${controls.toString()})()</script></body></html>`
}
