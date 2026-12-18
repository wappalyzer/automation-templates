const base = 'https://workspace.wappalyzer.com'
const clean = value => String(value || '').replace(/[\r\n\t]/g, ' ').trim()
const escape = value => clean(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '¦')
const link = (url, label) => '<' + url + '|' + escape(label) + '>'
const changes = {
  'technology.added': ['🟢', 'added'],
  'technology.removed': ['🔴', 'removed'],
  'website.matched': ['🔵', 'matches']
}

function group(events) {
  const batches = new Map()
  for (const e of events) {
    const key = JSON.stringify([e.website, e.observedAt || e.createdAt, e.type === 'website.matched' ? ['list', e.id] : null])
    const chunks = batches.get(key) || []
    if (!chunks.length || chunks.at(-1).length >= 8) chunks.push([])
    chunks.at(-1).push(e)
    batches.set(key, chunks)
  }
  return [...batches.values()].flat()
}

async function message(events, catalog, lists = {}) {
  const first = events[0]
  const host = clean(first.website)
  const test = first.sandbox
  const title = []
  const context = new Set()
  const urls = new Set()
  const actions = [link(base + '/lookup?website=' + encodeURIComponent(host), 'Website profile')]
  for (const [type, [color, verb]] of Object.entries(changes)) {
    const rows = events.filter(e => e.type === type)
    if (!rows.length) continue
    if (type === 'website.matched') {
      const id = first.viewId
      const name = id && Object.hasOwn(lists, id) && clean(lists[id])
      title.push(color + ' ' + host + ' matches ' + (name || 'a saved lead list'))
      actions.push(link(base + '/lead-lists' + (id && !test ? '?view=' + encodeURIComponent(id) : ''), test || !id ? 'Lead lists' : 'Open lead list'))
      continue
    }
    const names = [...new Set(rows.map(e => clean(e.technology)))]
    title.push(color + ' ' + (title.length ? '' : host + ' ') + verb + ' ' + names.join(', '))
    for (const name of names) {
      const item = await catalog(name)
      const category = item?.categories?.[0]
      if (category?.name) context.add(clean(category.name))
      if ([category?.slug, item?.slug].every(s => typeof s === 'string' && /^[a-z0-9-]+$/.test(s))) {
        urls.add(link('https://www.wappalyzer.com/technologies/' + category.slug + '/' + item.slug, name))
      } else context.add(name)
    }
  }
  const headline = title.join(' · ')
  const stamp = Date.parse(first.observedAt || first.createdAt)
  const fields = [...context].map(escape)
  if (Number.isFinite(stamp)) fields.push('<!date^' + Math.floor(stamp / 1000) + '^{date_short_pretty} at {time}|' + new Date(stamp).toUTCString() + '>')
  const details = fields.join(' · ')
  const blocks = [{ type:headline.length <= 150 ? 'header' : 'section', text:{type:'plain_text', text:headline.slice(0,2900), emoji:true} }]
  if (details || test) blocks.push({type:'context', elements:[{type:'mrkdwn',verbatim:true,text:((test ? 'Sandbox · ' : '') + details).slice(0,2900)}]})
  blocks.push({type:'section',text:{type:'mrkdwn',verbatim:true,text:[...actions,...urls].join('   ·   ')}})
  return { text:escape((test ? 'Sandbox · ' : '') + headline), mrkdwn:false, unfurl_links:false, unfurl_media:false, blocks }
}

module.exports = { group, message }
