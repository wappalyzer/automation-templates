const fs = require('node:fs')
const { join } = require('node:path')
const { createHash } = require('node:crypto')
const { setTimeout: sleep } = require('node:timers/promises')

const labels = {
  'technology.added': 'Technology added',
  'technology.removed': 'Technology removed',
  'website.matched': 'New website in saved export'
}

function message(event) {
  const label = labels[event.type]
  const details = [event.website, event.technology, event.observedAt || event.createdAt]
    .filter(Boolean).join(' · ').slice(0, 2800)
  return {
    text: label,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: label } },
      { type: 'section', text: { type: 'plain_text', text: details } }
    ]
  }
}

async function run({ key, hook, dir, preview = false, request = fetch, pause = sleep }) {
  if (preview) key = 'sandbox_example'
  else if (!key || !dir || !/^https:\/\/hooks\.slack\.com\/services\/[\w-]+\/[\w-]+\/[\w-]+$/.test(hook)) {
    throw Error('Check key, state directory and Slack webhook')
  }
  async function send(url, options) {
    const response = await request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw Error('HTTP ' + response.status)
    return response
  }
  const id = createHash('sha256').update(JSON.stringify([key, hook])).digest('hex')
  const file = join(dir || '.', id + '.json')
  const state = !preview && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  function save(type, cursor) {
    state[type] = cursor
    fs.writeFileSync(file + '.tmp', JSON.stringify(state), { mode: 0o600 })
    fs.renameSync(file + '.tmp', file)
  }
  if (!preview) fs.mkdirSync(dir, {recursive: true, mode: 0o700})
  for (const type of Object.keys(labels)) {
    let after = state[type]
    do {
      await pause(1100)
      const query = new URLSearchParams({ type, limit: after ? '100' : '1' })
      if (after) query.set('after', after)
      const response = await send('https://api.wappalyzer.com/v3/events?' + query, {
        headers: { Authorization: 'Bearer ' + key }
      })
      const { items, nextCursor } = await response.json()
      if (!Array.isArray(items) || items.some(e => e.type !== type || !e.id || !e.website)) {
        throw Error('Invalid feed')
      }
      if (preview) {
        if (!items.length) throw Error('Missing sandbox sample')
        console.log(JSON.stringify(message(items[0])))
        break
      }
      if (!after) {
        save(type, items[0]?.id || '0')
        break
      }
      for (const event of items) {
        if (event.id === state[type]) continue
        const result = await send(hook, {
          method: 'POST', headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(message(event))
        })
        if (await result.text() !== 'ok') throw Error('Webhook rejected')
        save(type, event.id)
        await pause(1100)
      }
      if (!nextCursor || !items.length || nextCursor === after) break
      after = nextCursor
    } while (after)
  }
}

module.exports = { run }
if (require.main === module) {
  const { WAPPALYZER_API_KEY: key, SLACK_WEBHOOK_URL: hook, STATE_DIR: dir } = process.env
  run({key, hook, dir, preview: process.argv.includes('--preview')}).catch(error => {
    console.error('Alert sync failed.', /^HTTP \d{3}$/.test(error.message) ? error.message : 'Check configuration and connectivity.')
    process.exitCode = 1
  })
}
