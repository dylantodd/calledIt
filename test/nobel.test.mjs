import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {comparePicks,drawNames,shortlist} from '../src/nobel.mjs'

const data = JSON.parse(readFileSync(new URL('../data/nobel.json',import.meta.url),'utf8'))

test('both snapshots contain the full economics row and exclude previous winners', () => {
  const people = new Map(data.people.map(r=>[r.name,r]))
  assert.equal(people.size,data.people.length)
  assert.equal(new Set(data.sheet.map(p=>p.name)).size,4)
  assert.deepEqual(data.sheet.map(r=>people.get(r.name).prize ?? null),[null,2016,null,null])
  assert.deepEqual(data.sheet.map(r=>people.get(r.name).thomson),['2006','2006','2006','2007'])
  for (const [key,raw,n,k] of [['thomson',37,32,12],['ladbrokes',32,30,15]]) {
    assert.equal(data.people.filter(r=>r[key]).length,raw)
    const eligible = shortlist(data,key)
    assert.equal(eligible.length,n)
    assert(eligible.every(r=>!r.prize || r.prize>=2010))
    assert.equal(comparePicks(data,key,2026).k,k)
  }
  assert.throws(()=>comparePicks(data,'thomson',2030),/Outside/)
  assert.throws(()=>shortlist(data,'other'),/Unknown/)
})

test('independent enumeration agrees with the formula for both lists and every year', () => {
  for (const key of ['thomson','ladbrokes']) {
    const years = data.people.filter(r=>r[key] && !(r.prize < 2010)).map(r=>r.prize ?? Infinity)
    const firstWins = []
    for (let i=0; i<years.length; i++)
      for (let j=i+1; j<years.length; j++)
        for (let k=j+1; k<years.length; k++)
          for (let l=k+1; l<years.length; l++)
            firstWins.push(Math.min(years[i],years[j],years[k],years[l]))
    for (let year=2010; year<=2026; year++) {
      const result = comparePicks(data,key,year)
      assert.equal(result.total,firstWins.length)
      assert.equal(result.hits,firstWins.filter(y=>y<=year).length)
    }
  }
  assert.equal(comparePicks(data,'thomson',2016).hits,23310)
  assert.equal(comparePicks(data,'ladbrokes',2016).hits,23529)
})

test('sample groups are distinct, change no input and cannot change the exact rate', () => {
  const list = shortlist(data,'thomson')
  const original = list.slice()
  const before = comparePicks(data,'thomson',2016)
  for (const constant of [0,.2,.5,.99]) {
    const drawn = drawNames(list,4,()=>constant)
    assert.equal(new Set(drawn).size,4)
    assert(drawn.every(r=>original.includes(r)))
  }
  assert.deepEqual(list,original)
  assert.deepEqual(comparePicks(data,'thomson',2016),before)
})
