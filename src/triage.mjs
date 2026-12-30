// Each cue keeps a stable locator even when caption numbering is absent or repeated.
function clock(value) {
  const parts = value.replace(',', '.').split(':').map(Number)
  const [s, m, h = 0] = parts.reverse()
  if (m >= 60 || s >= 60) throw Error('Invalid caption clock ' + value)
  return Math.round(((h * 60 + m) * 60 + s) * 1000)
}

function clean(text) {
  return text.replace(/<[^>]*>|\{\\[^}]*\}/g, ' ').replace(/\s+/g,' ').trim()
    .replace(/&(lt|gt|amp|quot|nbsp|#39);/g, (_, key) =>
      ({lt:'<',gt:'>',amp:'&',quot:'"',nbsp:' ','#39':"'"})[key])
}

export function parseCaptions(raw, format) {
  if (/[\u0000\ufffd]/.test(raw)) throw Error('Check UTF-8 encoding')
  const source = raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
  const cues = []
  function add(text, at, start = null, end = null) {
    const last = cues.at(-1)
    if (!text) return
    if (last && start !== null && last.start > start) throw Error('Out of order at ' + at)
    if (last && start !== null && last.text === text && start <= last.end + 250) {
      last.end = Math.max(last.end, end)
    } else cues.push({id:cues.length+1, at, start, end, text})
  }
  if (format === 'txt') {
    if (source.includes('-->') || /^WEBVTT\b/.test(source)) throw Error('Use .srt or .vtt for timed text')
    source.split('\n').forEach((line,i) => add(clean(line), 'Line ' + (i+1)))
    return cues
  }
  if (!['srt','vtt'].includes(format)) throw Error('Expected .txt, .srt or .vtt')
  const blocks = source.trim().split(/\n[ \t]*\n+/)
  if (format === 'vtt' && (!/^WEBVTT\b/.test(blocks[0]) || blocks.shift().includes('-->'))) {
    throw Error('Check WEBVTT header and blank line')
  }
  const timing = /^((?:\d{2,}:)?\d{2}:\d{2}[.,]\d{3})\s+-->\s+((?:\d{2,}:)?\d{2}:\d{2}[.,]\d{3})(?:\s+.*)?$/
  for (const [i, block] of blocks.entries()) {
    if (!block || (format === 'vtt' && /^(NOTE|STYLE|REGION)(?:\s|$)/.test(block))) continue
    const lines = block.trim().split('\n')
    if (!lines[0].includes('-->')) lines.shift() // optional ID
    const match = lines.shift()?.trim().match(timing)
    if (!match || !lines.length || lines.some(line => line.includes('-->'))) {
      throw Error('Check caption block ' + (i+1))
    }
    const start = clock(match[1]), end = clock(match[2])
    if (start >= end) throw Error('Invalid interval at ' + match[1])
    add(clean(lines.join(' ')), match[1].replace(',','.'), start, end)
  }
  return cues
}

// Transparent English search rules. Priority orders a person's work, never scores a hit.
const visual = /\b(scoreboard|billboard|placard|ticker|headline|sign reads|on (?:the )?(?:screen|board)|betting pool|banner|newspaper|calendar)\b/i
const prediction = /\b(predict\w*|foresee\w*|forecast\w*|bet(?:s|ting)? (?:on|that)|(?:my money|the smart money)(?: is|['’]s) on|i bet|odds are)\b/i
const future = /\b(will|won['’]t|shall|going to|someday|eventually|in the future|next (?:year|decade|century)|in \d+ years?)\b|['’]ll\b/i
const event = /\b(win|wins|won|elected|elect|become|becomes|president|champion\w*|award\w*|nobel|invent\w*|launch\w*|replac\w+|ban(?:s|ned|ning)?|outlaw\w*|buy(?:s)? out|acquir\w+|merg\w+|take over|collapse\w*|land on|run out|extinct|disappear\w*|discover\w*|legaliz\w+|record|cure\w*|defeat\w*|abolish\w*|coloniz\w*)\b/i
const proposal = /\b(plans? to|planning to|intend\w* to|promis\w* to|propos\w* to|hope\w* to)\b/i
const depiction = /\b(world['’]s first|introducing (?:the|our)|now available|time (?:jump|travel)|years later|flash[- ]?forward|welcome to the year)\b/i

function classify(text, year, ocr) {
  const dates = [...new Set(text.match(/\b[1-9]\d{3}\b/g) ?? [])].filter(n => Number(n) >= year)
  const dated = dates.length > 0
  const rule = (kind, priority, reason) => ({kind,priority,reason,possibleYears:dates})
  if (ocr) {
    if (dated || event.test(text) || visual.test(text) || prediction.test(text)) {
      return rule('visual','check','Possible date, event or list on screen. Inspect the frame.')
    }
    return null
  }
  if (proposal.test(text) && (dated || event.test(text))) return rule('plan','check','Proposed action. Check whether the story carries it out.')
  if (prediction.test(text) && (dated || event.test(text))) return rule('forecast','first','A bet or explicit forecast includes an event or possible date.')
  if (future.test(text) && (dated || event.test(text))) return rule('forecast','first','Future language with an event or possible date.')
  if (visual.test(text)) return rule('visual','check','The dialogue points to something visible.')
  if (prediction.test(text)) return rule('forecast','check','Possible forecast. Is the outcome specific?')
  if (dated || depiction.test(text)) return rule('depiction','check','Possible date or depicted development. Verify the context.')
  return null
}

function excerpt(cue) {
  return {id:cue.id, at:cue.at, text:cue.text.length > 280 ? cue.text.slice(0,277) + '...' : cue.text}
}

export function screenTrack(cues, aired, {ocr = false, suggestions = []} = {}) {
  const flags = [], quiet = [], warnings = []
  const year = Number(aired.slice(0,4))
  if (!cues.length) warnings.push(ocr ? 'OCR returned no text. Inspect the visual track.' : 'No usable text. Check the source.')
  else if (cues[0].start === null) warnings.push('Untimed lines. Check the source for gaps.')
  else if (!ocr) {
    if (cues[0].start > 90000 || cues.at(-1).end < 900000) warnings.push('Check for missing opening or closing captions.')
    if (cues.some((c,i) => i && c.start - cues[i-1].end > 90000)) warnings.push('Caption gap over 90 seconds. Check the video.')
  }
  for (let i=0; i<cues.length; i++) {
    const cue = cues[i]
    // Join only a plausible continuation. Always keep the original cue IDs.
    const span = [cue]
    while (!ocr && span.length < 3 && cues[i+1]) {
      const prev = span.at(-1), next = cues[i+1]
      if (prev.end === null || next.start - prev.end > 1250 ||
          /[.!?]["’”']?$/.test(prev.text) || /^[-–]/.test(next.text) ||
          !(/[,:]$/.test(prev.text) || /^[a-z]/.test(next.text))) break
      span.push(next)
      i++
    }
    const text = span.map(c => c.text).join(' ')
    const leads = suggestions.filter(s => span.some(c => c.id === s.id))
    const match = classify(text,year,ocr)
    if (!match && !leads.length) {
      quiet.push(...span)
      continue
    }
    flags.push({
      ...excerpt({...cue,text}), ids:span.map(c => c.id), track:ocr ? 'ocr' : 'dialogue',
      ...(match ?? {kind:leads[0].kind,priority:'check',reason:'Model suggestion only. Verify against the original.',possibleYears:[]}),
      suggestions:leads
    })
  }
  // Spread spot checks across the unflagged material. This is a convenience sample.
  const count = Math.min(quiet.length, 3)
  const spotChecks = Array.from({length:count}, (_,i) => excerpt(quiet[Math.floor((i+0.5)*quiet.length/count)]))
  return {status:!cues.length ? 'empty' : flags.length ? 'flagged' : 'quiet',
    cues:cues.length, lastCueEndMs:cues.at(-1)?.end ?? null, warnings, flags, spotChecks}
}

// Hypothetical first occurrence under constant conditional annual risk.
export function horizon(p, n) {
  if (!(p > 0 && p < 1 && Number.isInteger(n) && n >= 1)) throw Error('Use 0 < p < 1 and positive whole years')
  const logSurvival = Math.log1p(-p)
  const by = -Math.expm1(n * logSurvival)
  const first = p * Math.exp((n-1) * logSurvival)
  return {by, first, byBits:-Math.log2(by), firstBits:-(Math.log(p)+(n-1)*logSurvival)/Math.LN2}
}
