import {readFile, writeFile, mkdir, readdir, stat} from 'node:fs/promises'
import {basename, extname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {createHash} from 'node:crypto'
import {parseCaptions, screenTrack} from './triage.mjs'
import {suggest} from './assist.mjs'
import {render} from './screen-report.mjs'

const root = fileURLToPath(new URL('../',import.meta.url))
const digest = text => createHash('sha256').update(text).digest('hex')
const load = async name => JSON.parse(await readFile(join(root,'data',name+'.json'),'utf8'))
export const stem = row => row.show.toLowerCase().replaceAll(' ','-') + '-' + row.episode

export async function episodeList(all = false) {
  const [selection, refs] = await Promise.all([load(all ? 'roster' : 'queue'), load('pilot-sources')])
  return selection.map(({show,episode,name,aired,url}) => {
    const source = refs.find(r => r.show === show && r.episode === episode)
    if (source && (source.name !== name || source.aired !== aired)) throw Error('Source mismatch ' + name)
    return {show,episode,name,aired,tvmaze:url,...source,key:stem({show,episode})}
  })
}

async function readTrack(dir, files, row, ocr, model) {
  if (!files.length) return {status:'missing', warnings:[], flags:[], spotChecks:[]}
  try {
    if (files.length > 1) throw Error('Choose one input per track.')
    const file = files[0]
    const path = join(dir,file)
    if ((await stat(path)).size > 5 * 1024 * 1024) throw Error('File exceeds 5 MiB.')
    const input = await readFile(path,'utf8')
    const cues = parseCaptions(input, extname(file).slice(1).toLowerCase())
    let suggestions = [], assist = 'off', error
    if (model && !ocr && cues.length) {
      try {
        suggestions = await suggest(cues,model)
        assist = 'complete'
      } catch (e) {
        assist = 'failed'
        error = 'Model pass failed. Showing rules only. ' + e.message
      }
    }
    const result = screenTrack(cues, row.aired, {ocr,suggestions})
    if (error) result.warnings.push(error)
    return {...result,file,assist,sha256:digest(input)}
  } catch (error) {
    return {status:'invalid', files, warnings:[error.message], flags:[], spotChecks:[]}
  }
}

export async function screenFolder(dir, rows, model) {
  const inputs = (await readdir(dir)).filter(f => /\.(srt|txt|vtt)$/i.test(f)).sort()
  const unused = new Set(inputs)
  const episodes = []
  for (const row of rows) {
    const dialogueFiles = [], ocrFiles = []
    for (const file of inputs) {
      const isOCR = /\.ocr\.vtt$/i.test(file)
      const key = file.slice(0, isOCR ? -8 : -4)
      if (key.toLowerCase() !== row.key.toLowerCase()) continue
      unused.delete(file)
      if (isOCR) ocrFiles.push(file)
      else dialogueFiles.push(file)
    }
    const dialogue = await readTrack(dir,dialogueFiles,row,false,model)
    const ocr = await readTrack(dir,ocrFiles,row,true)
    const flags = [...dialogue.flags,...ocr.flags]
    const priority = flags.some(f => f.priority === 'first') ? 'first' : flags.length ? 'check'
      : dialogue.status === 'quiet' ? 'quiet' : 'incomplete'
    episodes.push({...row, priority, dialogue, ocr})
  }
  return {episodes, unused:[...unused], model:model ?? null}
}

async function main() {
  const {values:{demo,all,model,help}} = parseArgs({options:{
    demo:{type:'boolean'},all:{type:'boolean'},model:{type:'string'},help:{type:'boolean'}
  }})
  if (help) return console.log('node src/screen.mjs [--demo | --all] [--model NAME]\nDefault: eight pilot episodes in .local/inputs/. See docs/screening.md.')
  if (all && demo) throw Error('Choose --demo or --all.')
  if (model !== undefined && !model.trim()) throw Error('Enter an installed local model name.')
  const scope = demo ? 'demo' : all ? 'roster' : 'pilot'
  const rows = demo ? [{show:'Fictional example', episode:'Clip 01', name:'The downtown bet',
    aired:'2020-01-01',key:'fictional'}] : await episodeList(all)
  const out = join(root,'.local')
  const input = demo ? join(root,'examples') : join(out,'inputs')
  await mkdir(join(out,'inputs'),{recursive:true})
  const report = {scope,...await screenFolder(input,rows,model)}
  if (demo) report.pilot = await episodeList()
  report.runId = digest(JSON.stringify(report)).slice(0,16)
  const path = join(out,scope)
  await writeFile(path+'.json', JSON.stringify(report,null,2)+'\n')
  await writeFile(path+'.html',render(report))
  const counts = report.episodes.reduce((n,e) => {
    n.loaded += Number(!!e.dialogue.cues)
    n.flags += e.dialogue.flags.length + e.ocr.flags.length
    if ([e.dialogue,e.ocr].some(t => ['invalid','empty'].includes(t.status) || t.assist === 'failed')) {
      console.warn(e.key, ...e.dialogue.warnings, ...e.ocr.warnings)
      process.exitCode = 1
    }
    return n
  },{loaded:0,flags:0})
  console.log('Scope:',scope,'| Dialogue loaded:',counts.loaded+'/'+rows.length,'| Review prompts:',counts.flags)
  if (report.unused.length) console.warn('Unmatched or outside this selection:',report.unused.map(f => basename(f)).join(', '))
  console.log('Open',path+'.html')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => { console.error(e.message); process.exitCode = 1 })
}
