// Sample a local video into a separate WebVTT track. The timestamps mark
// sampled frames, not the true times that a sign appears or disappears.
import {spawn, spawnSync} from 'node:child_process'
import {existsSync, mkdirSync, statSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'

const maxFrames = 1800
const width = 1440, height = 900
const header = Buffer.from(`P5\n${width} ${height}\n255\n`)

function timestamp(ms) {
  return new Date(ms).toISOString().slice(11,23)
}

function recognize(image) {
  const result = spawnSync('tesseract', ['stdin', 'stdout', '-l', 'eng', '--psm', '11'], {
    input: image, encoding: 'utf8', timeout: 30_000, windowsHide: true
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw Error('Tesseract failed. Check English language data. ' + result.stderr.trim())
  return result.stdout.replace(/\s+/g, ' ').trim()
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

async function run([video, output, seconds = '2', ...extra]) {
  if (!video || !output || extra.length || !/\.vtt$/i.test(output)) {
    throw Error('Usage: node src/ocr.mjs <local-video-path> <output.vtt> [seconds]')
  }
  const step = Math.round(Number(seconds) * 1000)
  if (!Number.isFinite(step) || step < 100 || step > 30_000) throw Error('Choose an interval from 0.1 to 30 seconds.')
  if (existsSync(output)) throw Error('Output already exists. Choose a new .vtt path.')
  const input = resolve(video)
  if (!statSync(input).isFile()) throw Error('Input must be a local video file.')

  // Stream fixed-size grayscale frames straight to Tesseract as PGM images.
  // Rounding input timestamps up selects the latest frame at or before each tick.
  const filters = [
    'setpts=PTS-STARTPTS', `fps=1000/${step}:start_time=0:round=up`,
    `scale=${width}:${height}:force_original_aspect_ratio=decrease`,
    `pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:white`
  ]
  const proc = spawn('ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-protocol_whitelist', 'file', '-i', input,
    '-map', '0:V:0', '-vf', filters.join(','), '-frames:v', String(maxFrames + 1),
    '-threads:v', '1', '-pix_fmt', 'gray', '-f', 'rawvideo', 'pipe:1'
  ], {stdio:['ignore','pipe','inherit'], windowsHide:true})
  let failure
  proc.on('error', error => {failure = error})
  const ended = new Promise(done => proc.once('close', done))
  const frame = Buffer.alloc(header.length + width * height)
  header.copy(frame)
  const cues = []
  let pos = header.length, count = 0, previous = ''
  try {
    for await (const chunk of proc.stdout) {
      let offset = 0
      while (offset < chunk.length) {
        const size = chunk.copy(frame, pos, offset)
        offset += size
        pos += size
        if (pos < frame.length) continue
        if (count === maxFrames) throw Error(`Over ${maxFrames} frames. Choose a larger interval or shorter clip.`)
        const text = recognize(frame)
        const start = count * step
        if (text && text === previous) cues.at(-1).end = start + step
        else if (text) cues.push({start, end:start + step, text})
        previous = text
        pos = header.length
        count++
        if (count % 100 === 0) console.error(`OCR: ${count} frames sampled at ${timestamp(start)}.`)
      }
    }
    const code = await ended
    if (failure) throw failure
    if (code !== 0 || count === 0 || pos !== header.length) throw Error('FFmpeg could not decode complete frames.')
  } finally {
    if (proc.exitCode === null && !proc.signalCode) proc.kill()
  }
  const lines = cues.map(c => `${timestamp(c.start)} --> ${timestamp(c.end)}\n${c.text}\n\n`)
  mkdirSync(dirname(output), {recursive:true})
  writeFileSync(output, 'WEBVTT\n\n' + lines.join(''), {flag:'wx'})
  console.log(`Sampled ${count} frames every ${step / 1000}s. Wrote ${cues.length} cues to ${output}.`)
  if (!cues.length) console.warn('No text detected. Visual review is still pending.')
}

run(process.argv.slice(2)).catch(error => {
  console.error(error.code === 'ENOENT' && error.syscall?.startsWith('spawn')
    ? 'Install FFmpeg and Tesseract with English data and put both commands on PATH.' : error.message)
  process.exitCode = 1
})
