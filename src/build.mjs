import {poolFigure, poolTable} from './nobel-figure.mjs'
import {waitChart} from './figure.mjs'
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {draw} from './draw.mjs'
import {windows, assess} from './scoring.mjs'

process.chdir(fileURLToPath(new URL('..', import.meta.url)))
const read = path => readFileSync(path, 'utf8')
const collection = JSON.parse(read('data/cases.json'))
const roster = JSON.parse(read('data/roster.json'))
const queue = draw(roster)
const score = read('src/scoring.mjs').replace(/^export /gm, '')
const nobel = JSON.parse(read('data/nobel.json'))
const analysis = read('src/nobel.mjs').replace(/^export /gm, '')
const app = [read('src/report.js'),analysis,read('src/nobel.js')].join('\n')
const payload = JSON.stringify({...collection, queue, nobel}).replaceAll('<', '\\u003c')
const report = read('src/template.html')
  .replace('/* styles */', () => read('src/style.css')+'\n'+read('src/nobel.css'))
  .replace('<!-- case study -->', () => read('src/nobel.html'))
  .replace('/* report */', () => score + '\nconst data = ' + payload + '\n' + app)
const counts = windows.map(years => {
  const matches = collection.cases.filter(r => assess(r, years, collection.asOf).included)
  return {years: years ?? 'Any', count: matches.length, ids: matches.map(row => row.id)}
})

mkdirSync('dist', {recursive:true})
function save(path, value) {
  if (process.argv.includes('--check')) {
    if (read(path) !== value) throw Error('Stale file: ' + path + '. Run node src/build.mjs')
  } else writeFileSync(path, value)
}
save('dist/index.html', report)
save('docs/nobel.svg', poolFigure(nobel))
save('data/nobel-results.csv', poolTable(nobel))
save('docs/wait.svg', waitChart(collection))
save('data/queue.json', JSON.stringify(queue, null, 2) + '\n')
save('data/results.json', JSON.stringify(counts, null, 2) + '\n')
for (const c of counts) console.log(c.years, c.count, c.ids.join(', '))
