const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {tmpdir} = require('node:os')
const {join} = require('node:path')
const {run} = require('./alerts.cjs')

test('seed without posting, checkpoint success, retry failure and follow pages', async t => {
  const dir = fs.mkdtempSync(join(tmpdir(), 'alerts-'))
  t.after(() => fs.rmSync(dir, {recursive:true}))
  const sent = []
  const hook = 'https://hooks.slack.com/services/test/test/test'
  let fail = true
  const request = async (url, options) => {
    assert.equal(options.redirect, 'error')
    if (url === hook) {
      assert.equal(options.headers.Authorization, undefined)
      const text = JSON.parse(options.body).blocks[0].text
      assert.equal(text.type, 'plain_text')
      const id = text.text.split(' ')[1]
      sent.push(id)
      if (id === '3' && fail) {
        fail = false
        return new Response('', {status:429})
      }
      return new Response('ok')
    }
    if (url.includes('/technologies?')) return Response.json({items:[]})
    assert.equal(options.headers.Authorization, 'Bearer test')
    const params = new URL(url).searchParams
    const type = params.get('type')
    const after = params.get('after')
    const ids = type !== 'technology.added' ? [] : !after ? ['1'] :
      after === '1' ? ['2','3'] : after === '2' ? ['3'] : after === '3' ? ['4'] : []
    return Response.json({
      items: ids.map(id => ({type,id,website:id,technology:'<!channel>'})),
      nextCursor: ids.at(-1) === '3' ? '3' : null
    })
  }
  const opts = {dir,hook,key:'test',request,pause:async()=>{}}
  await run(opts)
  assert.deepEqual(sent, [])
  await assert.rejects(run(opts), /429/)
  await run(opts)
  await run(opts)
  assert.deepEqual(sent, ['2','3','3','4'])
  await assert.rejects(run({...opts, hook:hook.replace('.com','.com.example')}))
})

const { group, message } = require('./message.cjs')
test('mixed changes group by host and observation, separate list matches', async () => {
  const item = {website:'store.example', technology:'Shopify', type:'technology.added', observedAt:'2026-12-15T00:00:00Z'}
  const batches = group([item, {...item,website:'other.example'}, {...item,technology:'Magento',type:'technology.removed'},
    {...item,observedAt:'2026-12-16T00:00:00Z'}, {...item,type:'website.matched',viewId:'abc/123'}])
  assert.deepEqual(batches.map(b=>b.length), [2,1,1,1])
  const payload = await message(batches[0], name=>({slug:name.toLowerCase(),categories:[{slug:'ecommerce',name:'Ecommerce'}]}))
  assert.match(payload.text,/store.example added Shopify .*removed Magento/)
  assert.match(payload.blocks[1].elements[0].text,/Ecommerce · <!date\^1797292800/)
  assert.match(payload.blocks[2].text.text,/technologies\/ecommerce\/shopify/)
  assert.match(payload.blocks[2].text.text,/lookup\?website=store.example/)
  const list = await message(batches[3], null, {'abc/123':'Retail <!channel>'})
  assert.match(list.text,/Retail &lt;!channel&gt;/)
  assert.match(list.blocks.at(-1).text.text,/lead-lists\?view=abc%2F123/)
})

test('durable store resumes on a cold start without repeating a delivered group', async () => {
  let data = {}
  const store = {
    load: async () => structuredClone(data),
    save: async (_, state) => { data = structuredClone(state) }
  }
  let seed = true
  let posts = 0
  const opts = {
    key:'test', hook:'https://hooks.slack.com/services/test/test/test', store, pause:async()=>{},
    request:async (url, options) => {
      if (options.method === 'POST') {
        posts++
        return new Response(posts === 2 ? 'failed' : 'ok')
      }
      const type = new URL(url).searchParams.get('type')
      const items = seed || type !== 'website.matched' ? [] :
        ['a','b'].map(id => ({id,type,website:id+'.example'}))
      return Response.json({items})
    }
  }
  await run(opts)
  seed = false
  await assert.rejects(run(opts), /Webhook rejected/)
  assert.deepEqual(data.delivered,['a'])
  await run(opts)
  assert.equal(posts,3)
  assert.equal(data['website.matched'],'b')
})
