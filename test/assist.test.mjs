import {test} from 'node:test'
import assert from 'node:assert/strict'
import {suggest} from '../src/assist.mjs'

const local = {model_info:{'general.architecture':'llama'}}
const model = 'llama3.2:3b'
const cues = [{id:17,text:'A city on the ocean by 2050.'}]
const lead = {id:17,kind:'forecast',claim:'An ocean settlement exists by 2050.'}
const reply = suggestions => ({done:true, message:{content:JSON.stringify({suggestions})}})

function mock(chat, meta = local) {
  const calls = []
  const request = async (url, options) => {
    const body = JSON.parse(options.body)
    calls.push({url, options, body})
    return Response.json(url.endsWith('/show') ? meta : chat(body))
  }
  return {request,calls}
}

test('Ollama uses only fixed loopback endpoints and screens every cue with overlap', async () => {
  const rows = Array.from({length:115}, (_,i) => ({id:2*i+1,text:'A fictional city.',privateField:'omit'}))
  const {request,calls} = mock(body => reply(JSON.parse(body.messages[1].content)
    .map(c => ({...lead,id:c.id})).reverse()))
  const found = await suggest(rows,model,request)
  assert.deepEqual(found.map(r => r.id),rows.map(r => r.id))
  assert.equal(calls[0].url,'http://127.0.0.1:11434/api/show')
  assert.deepEqual(calls[0].body,{model})
  assert(calls.every(c => c.options.redirect === 'error' && c.options.method === 'POST'))
  assert(calls.length > 2)
  let prev = []
  for (const {body,url} of calls.slice(1)) {
    assert.equal(url,'http://127.0.0.1:11434/api/chat')
    assert.equal(body.model,model)
    assert.equal(body.stream,false)
    assert.equal(body.format.type,'object')
    const batch = JSON.parse(body.messages[1].content)
    assert(!('privateField' in batch[0]))
    if (prev.length) assert.deepEqual(prev.slice(-2),batch.slice(0,2))
    prev = batch
  }
})

test('Ollama bounds UTF-8 batch sizes and rejects oversized or malformed cues', async () => {
  const {request,calls} = mock(() => reply([]))
  const rows = [1,2,3,4,5].map(id => ({id,text:'文'.repeat(400)}))
  assert.deepEqual(await suggest(rows,model,request),[])
  for (const {body} of calls.slice(1)) assert(Buffer.byteLength(body.messages[1].content) <= 4096)
  for (const input of [[{id:1,text:'x'.repeat(4096)}], [...cues,...cues], [{id:2,text:''}]]) {
    await assert.rejects(suggest(input,model,request),/cue/i)
  }
})

test('reject remote names and aliases before sharing cue text', async () => {
  const {request,calls} = mock(() => reply([]))
  for (const name of [undefined,'','m:cloud','m:2b-remote','https://example.com/x','m-cloud:2b']) {
    await assert.rejects(suggest(cues,name,request),/local/)
  }
  assert.deepEqual(await suggest([],model,request),[])
  assert.equal(calls.length,0)
  for (const meta of [{}, {...local,remote_host:'other'}, {...local,remote_model:'other'}]) {
    const alias = mock(() => reply([]),meta)
    await assert.rejects(suggest(cues,model,alias.request),/local/)
    assert.equal(alias.calls.length,1)
  }
})

test('Ollama refuses malformed output, off-batch IDs and truncated replies', async () => {
  for (const bad of [{id:9},{id:'17'},{kind:'other'},{claim:' '},{claim:'x'.repeat(221)},{extra:true}]) {
    const {request} = mock(() => reply([{...lead,...bad}]))
    await assert.rejects(suggest(cues,model,request),/Invalid/)
  }
  for (const bad of [{done:true,message:{content:'{' }},reply({}),{...reply([]),done:false},
                     {...reply([]),done_reason:'length'}]) {
    await assert.rejects(suggest(cues,model,mock(() => bad).request),/Invalid|Incomplete/)
  }
  const many = Array.from({length:50},(_,i) => ({id:i+1,text:'Test'}))
  await assert.rejects(suggest(many,model,mock(() => reply([{...lead,id:50}])).request),/unknown cue/)
})

test('explain service failures without echoing private text', async () => {
  await assert.rejects(suggest(cues,model,async () => { throw Error('offline') }),/127.0.0.1/)
  await assert.rejects(suggest(cues,model,async () => new Response('',{status:404})),/HTTP 404/)
  await assert.rejects(suggest(cues,model,async () => new Response('broken')),/Invalid JSON/)
})
