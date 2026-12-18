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
      const text = JSON.parse(options.body).blocks[1].text
      assert.equal(text.type, 'plain_text')
      const id = text.text.split(' ')[0]
      sent.push(id)
      if (id === '3' && fail) {
        fail = false
        return new Response('', {status:429})
      }
      return new Response('ok')
    }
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
