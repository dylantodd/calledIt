import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {draw} from '../src/draw.mjs'
import {anniversary, assess, days, elapsed, windows} from '../src/scoring.mjs'

const load = name => JSON.parse(readFileSync(new URL('../data/'+name+'.json', import.meta.url)))
const {cases,asOf} = load('cases')
const roster = load('roster')
const byId = id => cases.find(r => r.id === id)
const result = (id,y=20) => assess(byId(id), y, asOf)
const validDate = date => assert.equal(new Date(date).toISOString().slice(0,10),date)

test('every record has dated evidence and a unique ID', () => {
  assert.equal(new Set(cases.map(r => r.id)).size,cases.length)
  validDate(asOf)
  for (const row of cases) {
    validDate(row.aired)
    assert(row.aired < asOf)
    assert.match(row.episode,/^S\d{2}E\d{2}$/)
    assert(row.rule && row.scene && row.note && row.sources.length >= 2)
    assert(['realized','partial','open','excluded'].includes(row.outcome))
    if (row.outcome === 'realized') assert(row.event)
    if (row.event) {
      validDate(row.event)
      assert(row.event > row.aired && row.event <= asOf)
    }
    if (row.target) {
      validDate(row.target.from)
      validDate(row.target.to)
      assert(row.target.from <= row.target.to && row.target.basis)
    }
    for (const src of row.sources) assert.equal(new URL(src.url).protocol, 'https:')
  }
})

test('Fox studio ownership is 132 days late under 20 years', () => {
  const r = byId('fox')
  assert.equal(elapsed(r.aired,r.event),'20y 132d')
  assert.equal(days(result('fox').cutoff,r.event),132)
  assert(!result('fox').included)
  assert(result('fox',25).included && result('fox',null).included)
})

test('include the anniversary, normalize leap days and reject date leakage', () => {
  const row = {...byId('fox'),aired:'2000-02-29',event:'2005-02-28'}
  assert.equal(anniversary(row.aired,5),'2005-02-28')
  assert(assess(row,5,asOf).included)
  assert(!assess({...row,event:'2005-03-01'},5,asOf).included)
  for (const event of [row.aired,'1999-12-31','2099-01-01',null]) {
    assert(!assess({...row,event},null,asOf).included)
  }
})
test('the event window cannot overwrite the original target', () => {
  assert(result('nobel').included)
  assert.equal(result('nobel',null).timing,'Late')
  assert.equal(result('football').timing,'On target')
  assert.equal(result('oil').timing,'Open')
  assert(result('oil').targetBeyond)
  assert(!result('mars',null).targetBeyond)
  assert.equal(assess(byId('oil'),20,'2039-01-01').timing,'Review due')
})
test('Any counts all realized cases and excludes partial, edited and open cases', () => {
  for(const id of ['oil','mars','dart','marathon']) assert(!result(id,null).included)
  assert.deepEqual(windows.map(y => cases.filter(r => assess(r,y,asOf).included).length),[1,2,2,3,4,5,5])
})
test('sampling is reproducible and preserves two episodes per show', () => {
  const pick = draw(roster)
  assert.equal(roster.length,135)
  for (const row of roster) {
    assert.match(row.episode,/^S\d{2}E\d{2}$/)
    assert.match(row.aired,/^200[01]-/)
    validDate(row.aired)
    assert.equal(new URL(row.url).hostname,'www.tvmaze.com')
  }
  assert.deepEqual(draw([...roster].reverse()),pick)
  assert.deepEqual(pick,load('queue'))
  assert.deepEqual(pick.map(r => r.poolSize),[21,19,18,14,18,16,15,14])
  assert.deepEqual(pick.map(r => r.episode),['S11E21','S12E18','S04E08','S05E04','S02E15','S03E09','S02E09','S03E07'])
  assert.throws(() => draw([...roster,roster[0]]),/Duplicate/)
  assert.throws(() => draw([]),/Empty/)
})
