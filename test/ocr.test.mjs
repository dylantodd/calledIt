import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const cli = fileURLToPath(new URL('../src/ocr.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], {encoding:'utf8', timeout:45_000})
function temp(t) {
  const path = mkdtempSync(join(tmpdir(),'calledIt OCR '))
  t.after(() => rmSync(path, {recursive:true, force:true}))
  return path
}

test('OCR checks the interval and protects existing output before decoding', t => {
  const file = join(temp(t),'notes.vtt')
  writeFileSync(file, 'keep')
  for (const invalid of ['0','-1','1/2','Infinity','120']) {
    assert.match(run('none',file,invalid).stderr,/interval/)
  }
  assert.match(run('none',file).stderr,/already exists/)
  assert.equal(readFileSync(file,'utf8'),'keep')
})

test('local OCR samples a synthetic sign, merges repeats, and honors blank frames', t => {
  const filters = spawnSync('ffmpeg', ['-hide_banner','-filters'], {encoding:'utf8'})
  const languages = spawnSync('tesseract', ['--list-langs'], {encoding:'utf8'})
  if (!filters.stdout?.includes('drawtext') || !/\beng\b/.test(languages.stdout ?? '')) {
    return t.skip('Needs FFmpeg with drawtext and Tesseract with English data')
  }
  const dir = temp(t)
  const clip = join(dir,'sample & sign.mkv'), out = join(dir,'out.vtt')
  function makeVideo(filter) {
    const video = spawnSync('ffmpeg', ['-v','error','-y','-f','lavfi','-i',filter,
      '-c:v','ffv1','-threads','1',clip], {encoding:'utf8', timeout:10_000})
    assert.equal(video.status,0,video.stderr)
  }
  const source = 'color=c=white:s=960x540:r=2:d=8'
  makeVideo(source + ",drawtext=text='CITY TRAINS BY 2042':fontsize=56:fontcolor=black:x=(w-text_w)/2:y=(h-text_h)/2:enable='lt(t,4)+gte(t,6)'")
  const result = run(clip, out)
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/Sampled 4 frames/)
  const text = readFileSync(out,'utf8')
  assert.match(text,/^WEBVTT\n\n00:00:00\.000 --> 00:00:04\.000\n.*2042/)
  assert.match(text,/00:00:06\.000 --> 00:00:08\.000\n.*2042/)
  assert.equal(text.match(/-->/g).length,2)
  makeVideo(source)
  const empty = join(dir,'empty.vtt')
  const blank = run(clip,empty,'4')
  assert.equal(blank.status,0,blank.stderr)
  assert.match(blank.stdout,/Sampled 2 frames/)
  assert.match(blank.stderr,/No text detected/)
  assert.equal(readFileSync(empty,'utf8'),'WEBVTT\n\n')
})
