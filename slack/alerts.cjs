const fs = require('node:fs')
const { join } = require('node:path')
const { createHash } = require('node:crypto')
const { setTimeout: sleep } = require('node:timers/promises')

const labels = {
  'technology.added': 'Technology added',
  'technology.removed': 'Technology removed',
  'website.matched': 'New website in saved export'
}

const { group, message } = require('./message.cjs')

async function run({ key, hook, dir, store, lists = {}, preview = false, request = fetch, pause = sleep }) {
  if (preview) key = 'sandbox_example'
  else if (!key || (!dir && !store) || !/^https:\/\/hooks\.slack\.com\/services\/[\w-]+\/[\w-]+\/[\w-]+$/.test(hook)) {
    throw Error('Check key, state directory and Slack webhook')
  }
  async function send(url, options) {
    const response = await request(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(20000) })
    if (!response.ok) throw Error('HTTP ' + response.status)
    return response
  }
  const id = createHash('sha256').update(JSON.stringify([key, hook])).digest('hex')
  const file = join(dir || '.', id + '.json')
  const state = store ? await store.load(id) : !preview && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}
  async function save() {
    if (store) return store.save(id, state)
    fs.writeFileSync(file + '.tmp', JSON.stringify(state), { mode: 0o600 })
    fs.renameSync(file + '.tmp', file)
  }
  if (!preview && !store) fs.mkdirSync(dir, {recursive: true, mode: 0o700})
  const cache = new Map()
  async function catalog(name) {
    if (!cache.has(name)) {
      await pause(1100)
      try {
        const query = new URLSearchParams({query:name, limit:'100'})
        const res = await send('https://api.wappalyzer.com/v3/technologies?' + query, {})
        cache.set(name, (await res.json()).items.find(item => item.name === name))
      } catch { cache.set(name, null) }
    }
    return cache.get(name)
  }

  // Keep independent feed cursors. Out-of-order acknowledgments allow
  // interleaved websites to share one post without skipping failed groups.
  const active = new Set(Object.keys(labels))
  const delivered = new Set(state.delivered || [])
  while (active.size) {
    const pages = new Map()
    const pending = new Map()
    for (const type of active) {
      const after = state[type]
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
      if (!after || !items.length || !nextCursor || nextCursor === after) active.delete(type)
      if (preview && !items.length) throw Error('Missing sandbox sample')
      if (!preview && !after) {
        state[type] = items[0]?.id || '0'
        await save()
        continue
      }
      pages.set(type, items)
      for (const item of items) {
        if (item.id !== after && !delivered.has(item.id)) pending.set(item.id, item)
      }
    }
    for (const batch of group(pending.values())) {
      const body = JSON.stringify(await message(batch, catalog, lists))
      if (preview) { console.log(body); continue }
      const result = await send(hook, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body
      })
      if (await result.text() !== 'ok') throw Error('Webhook rejected')
      for (const item of batch) delivered.add(item.id)
      state.delivered = [...delivered]
      await save()
      await pause(1100)
    }
    if (preview) break
    for (const [type, items] of pages) {
      if (items.length) state[type] = items.at(-1).id
      for (const item of items) delivered.delete(item.id)
    }
    state.delivered = [...delivered]
    await save()
  }
}

module.exports = { run }
if (require.main === module) {
  const { WAPPALYZER_API_KEY: key, SLACK_WEBHOOK_URL: hook, STATE_DIR: dir } = process.env
  const lists = process.env.LIST_NAMES_FILE ? JSON.parse(fs.readFileSync(process.env.LIST_NAMES_FILE, 'utf8')) : {}
  run({key, hook, dir, lists, preview: process.argv.includes('--preview')}).catch(error => {
    console.error('Alert sync failed.', /^HTTP \d{3}$/.test(error.message) ? error.message : 'Check configuration and connectivity.')
    process.exitCode = 1
  })
}
