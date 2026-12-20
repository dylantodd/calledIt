import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'

// Exercise the bundled event handlers without a browser or a network.
function setup() {
  const html = readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
  function node() {
    return {children:[], dataset:{}, attributes:{},
      append(child){this.children.push(child)},
      replaceChildren(){this.children=[]},
      addEventListener(evt,fn){this[evt]=fn},
      setAttribute(k,v){this.attributes[k]=v}}
  }
  const ids = Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],node()]))
  const document = {getElementById:id=>ids[id], createElement:node, querySelector:node}
  runInNewContext(html.split('<script>')[1].split('</script>')[0],{
    document, window:{matchMedia:()=>({matches:false})}
  },{timeout:2000})
  return ids
}
test('the bundled controls recalculate and keep all realized records visible', () => {
  const ui = setup()
  assert.match(ui.detail.innerHTML,/132 days beyond cutoff/)
  for(const [i,n] of [1,2,2,3,4,5,5].entries()){
    ui.windows.children[i].click()
    assert.match(ui.summary.textContent,new RegExp('^'+n+' of 5'))
    assert.equal(ui.rows.children.length,5)
    assert.equal(ui.windows.children[i].attributes['aria-pressed'],'true')
  }
  assert.match(ui.detail.innerHTML,/No limit/)
  ui.rows.children[2].click()
  assert.match(ui.detail.innerHTML,/Late/)
  assert.match(ui.detail.innerHTML,/Counted/)
  assert.equal(ui.queue.innerHTML.match(/class="qrow"/g).length,8)
})
test('watchlist and fact-check controls preserve the distinctions between claims', () => {
  const ui=setup()
  ui.tabs.children[1].click()
  assert.match(ui.detail.innerHTML,/2038/)
  assert.match(ui.detail.innerHTML,/Target beyond cutoff/)
  ui.rows.children[1].click()
  assert.match(ui.detail.innerHTML,/2051/)
  ui.windows.children.at(-1).click()
  assert.match(ui.detail.innerHTML,/Awaiting outcome/)
  ui.tabs.children[2].click()
  assert(ui.controls.hidden)
  assert.match(ui.detail.innerHTML,/Partial/)
  ui.rows.children[1].click()
  assert.match(ui.detail.innerHTML,/Excluded/)
  ui.tabs.children[0].click()
  assert(!ui.controls.hidden)
  assert.match(ui.summary.textContent,/5 of 5/)
})
