import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {runInNewContext} from 'node:vm'
import {horizon, parseCaptions, screenTrack} from '../src/triage.mjs'
import {screenFolder, episodeList} from '../src/screen.mjs'
import {render} from '../src/screen-report.mjs'

const example = async ext => readFile(new URL('../examples/fictional.'+ext,import.meta.url),'utf8')
const aired = '2020-01-01'
async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(),'calledIt-'))
  t.after(()=>rm(dir,{force:true,recursive:true}))
  return dir
}

test('pilot lookup preserves broadcast identity and archive exceptions', async () => {
  const pilot = await episodeList(), all = await episodeList(true)
  assert.equal(pilot.length,8)
  assert.equal(new Set(all.map(x=>x.key)).size,135)
  assert.equal(new Set(pilot.map(x=>x.reference)).size,8)
  for (const row of pilot) {
    assert.match(row.tvmaze,/tvmaze.com\/episodes\//)
    assert.match(row.reference,/foreverdreaming.org\/viewtopic/)
    assert.deepEqual(row,all.find(x=>x.key===row.key))
  }
  assert.equal(pilot.find(r=>r.key==='futurama-S02E09').archiveNumber,'02x05')
})

test('clean WebVTT metadata, tags, CRLF, optional hours and repeated captions', () => {
  const raw = '\uFEFFWEBVTT - title\n\nNOTE a comment\n\nSTYLE\n::cue {color: red}\n\nid\n00:10.000 --> 00:11.000 align:start\n<v Ann>Look &amp;\n<i>see</i>\n\n00:11.000 --> 00:12.000\nLook &amp; see\n'
  assert.deepEqual(parseCaptions(raw.replaceAll('\n','\r\n'),'vtt'),
    [{id:1,at:'00:10.000',start:10000,end:12000,text:'Look & see'}])
  assert.equal(parseCaptions('\n\nThe city in 2026.\n','txt')[0].at,'Line 3')
})

test('broken timestamps, headers, text encodings and missing separators never become quiet', () => {
  for (const raw of ['bad','01:72.000 --> 02:33.000\nbad','02:01.000 --> 02:00.000\nbad',
    '02:01.000 --> 02:04.000\nA\n02:06.000 --> 02:07.000\nB',
    '02:01.000 --> 02:04.000\nA\n\n01:06.000 --> 01:07.000\nB']) {
    assert.throws(()=>parseCaptions(raw,'srt'))
  }
  assert.throws(()=>parseCaptions('00:01.000 --> 00:02.000\nA','vtt'))
  assert.throws(()=>parseCaptions('bad\u0000text','txt'))
  assert.throws(()=>parseCaptions('WEBVTT\n\n','txt'))
  assert.equal(screenTrack(parseCaptions('WEBVTT\n\n','vtt'),aired,{ocr:true}).status,'empty')
})

test('synthetic clip separates bets, routine speech, plans, split forecasts and on-screen text', async () => {
  const d = screenTrack(parseCaptions(await example('srt'),'srt'),aired)
  const o = screenTrack(parseCaptions(await example('ocr.vtt'),'vtt'),aired,{ocr:true})
  assert.deepEqual(d.flags.map(f=>[f.kind,f.priority]),[
    ['forecast','first'],['visual','check'],['plan','check'],['forecast','first']])
  assert.deepEqual(d.flags[0].ids,[2,3])
  assert.deepEqual(d.flags[0].possibleYears,['2035'])
  assert.equal(d.flags[0].at,'00:00:11.000')
  assert.deepEqual(d.spotChecks.map(c=>c.id),[1,6,7])
  assert.equal(d.cues,8)
  assert.match(d.warnings[0],/closing/)
  assert.equal(o.flags[0].track,'ocr')
  assert.deepEqual(o.flags[0].possibleYears,['2036'])
})

test('three-cue continuation is bounded by time and punctuation', () => {
  const raw = '00:01.000 --> 00:02.000\nThe station says\n\n00:02.000 --> 00:03.000\nthese trains will\n\n00:03.000 --> 00:04.000\nreplace taxis.'
  const screen = text => screenTrack(parseCaptions(text,'srt'),aired)
  assert.deepEqual(screen(raw).flags[0].ids,[1,2,3])
  assert.equal(screen(raw.replace('will','will.')).status,'quiet')
  assert.equal(screen(raw.replace('00:03.000 --> 00:04','01:03.000 --> 01:04')).status,'quiet')
  const bet = screenTrack(parseCaptions('My money’s on her to win.','txt'),aired)
  assert.equal(bet.flags[0].priority,'first')
})

test('model-only suggestions need checking and cannot override a rule or count twice', async () => {
  const cues = parseCaptions(await example('srt'),'srt')
  const suggestions = [{id:1,kind:'depiction',claim:'Look closer'},{id:3,kind:'plan',claim:'Disagreement'}]
  const d = screenTrack(cues,aired,{suggestions})
  assert.equal(d.flags.length,5)
  assert.equal(d.flags[0].priority,'check')
  assert.equal(d.flags[1].kind,'forecast')
  assert.equal(d.flags[1].suggestions[0].id,3)
})

test('missing, empty, wrong ID, duplicate, invalid, OCR-only and quiet inputs stay distinct', async t => {
  const dir = await temp(t)
  const rows = await episodeList()
  const put = (name,text)=>writeFile(join(dir,name),text)
  await put(rows[1].key+'.txt',' ')
  await put(rows[2].key+'.txt','Hello.')
  await put(rows[2].key+'.srt',await example('srt'))
  await put(rows[3].key+'.srt','broken')
  await put(rows[4].key+'.ocr.vtt',await example('ocr.vtt'))
  await put(rows[5].key+'.txt','The match was in 1986.')
  await put('futurama-S02E05.txt','Wrong code')
  const {episodes,unused} = await screenFolder(dir,rows)
  assert.deepEqual(unused,['futurama-S02E05.txt'])
  assert.deepEqual(episodes.map(r=>r.dialogue.status),
    ['missing','empty','invalid','invalid','missing','quiet','missing','missing'])
  assert.equal(episodes[4].priority,'check')
  assert.equal(episodes[5].priority,'quiet')
  assert.equal(episodes[0].dialogue.cues,undefined)
})

test('horizon compares first occurrence with cumulative opportunity under the same odds', () => {
  const a = horizon(.05,1), b = horizon(.05,20)
  assert(Math.abs(a.by-a.first) < 1e-12)
  assert(Math.abs(b.by-.6415140776) < 1e-9)
  assert(Math.abs(b.first-.0188676801) < 1e-9)
  assert.equal(b.byBits.toFixed(2),'0.64')
  assert.equal(b.firstBits.toFixed(2),'5.73')
  assert(a.byBits>b.byBits && a.firstBits<b.firstBits)
  assert.throws(()=>horizon(1,20))
  assert.throws(()=>horizon(.05,'Any'))
})

test('private HTML escapes evidence and supports sliders and local decision export', async t => {
  const dir = await temp(t), [row] = await episodeList()
  await writeFile(join(dir,row.key+'.txt'),'By 2035, the city will ban &lt;script&gt;bad()&lt;/script&gt;.')
  const report = {scope:'pilot',runId:'test',...await screenFolder(dir,[row])}
  const html = render(report)
  assert(!html.includes('<script>bad()'))
  assert(html.includes('&lt;script&gt;bad()&lt;/script&gt;'))
  const els = {risk:{value:'5'},years:{value:'20'}}
  const anchor = {click(){this.clicked = true}}
  const document = {
    body:{dataset:{scope:'pilot',runId:'test'}},
    getElementById:id=>els[id]??={style:{}},
    querySelectorAll:()=>[{dataset:{key:'sample/ocr/2'},value:'Inspect scene'}],
    createElement:()=>anchor
  }
  let exported
  const URL = {createObjectURL:blob=>{exported=blob},revokeObjectURL(){}}
  runInNewContext(html.match(/<script>([\s\S]+?)<\/script>/)[1],{document,Blob,URL,setTimeout:f=>f()})
  assert.match(els.firstValue.textContent,/1\.89%/)
  els.years.value='1'
  els.years.oninput()
  assert.equal(els.firstValue.textContent,els.byValue.textContent)
  els.save.onclick()
  assert(anchor.clicked)
  assert.equal(anchor.download,'pilot-test-decisions.json')
  assert.deepEqual(JSON.parse(await exported.text()),{scope:'pilot',runId:'test',decisions:[{key:'sample/ocr/2',decision:'Inspect scene'}]})
})
