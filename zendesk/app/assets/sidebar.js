'use strict'
const client = ZAFClient.init()
const field = document.querySelector('#host')
const form = document.querySelector('form')
const button = document.querySelector('button')
const statusBox = document.querySelector('[role=status]')
const list = document.querySelector('ul')
let revision = 0

function domain(raw) {
  const input = raw.trim()
  if (!input || /[@\s\\]/.test(input)) return ''
  try {
    const url = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input)
    if (!url.hostname.includes('.') || url.hostname.length > 253 || !/\.[a-z][a-z0-9-]+$/i.test(url.hostname)) return ''
    return url.hostname.split('.').every(part => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(part)) ? url.hostname : ''
  } catch { return '' }
}
function show(message) {
  statusBox.textContent = message
  client.invoke('resize', { width: '100%', height: document.body.scrollHeight + 28 + 'px' })
}
function clear() {
  revision++
  list.replaceChildren()
  show('')
}
field.addEventListener('input', clear)
async function suggest() {
  clear()
  field.value = ''
  const current = revision
  try {
    const result = await client.get('ticket.requester.email')
    if (current !== revision) return
    const email = result['ticket.requester.email'] || ''
    const host = email.includes('@') ? domain(email.split('@').pop()) : ''
    if (!['gmail.com','hotmail.com','outlook.com','yahoo.com','icloud.com'].includes(host)) field.value = host
  } catch { /* Agents can still enter a domain manually. */ }
}
client.on('ticket.requester.id.changed', suggest)
suggest()
form.addEventListener('submit', async event => {
  event.preventDefault()
  if (button.disabled) return
  clear()
  const host = domain(field.value)
  if (!host) return show('Enter a website domain, such as store.example.')
  field.value = host
  const current = revision
  button.disabled = true
  show('Checking ' + host + '…')
  try {
    const result = await client.request({
      url: 'https://api.wappalyzer.com/v3/lookups', type: 'POST',
      contentType: 'application/json', dataType: 'json', secure: true,
      headers: { Authorization: 'Bearer {{setting.apiKey}}', 'Idempotency-Key': crypto.randomUUID() },
      data: JSON.stringify({ targets: [host], sets: [] })
    })
    if (current !== revision) return
    const item = result?.items?.[0]
    if (item?.status !== 'ok') return show('Lookup unavailable for ' + host + ' (' + (item?.status || 'unknown') + ').')
    const tech = item.technologies || []
    for (const t of tech) {
      const li = document.createElement('li')
      li.textContent = t.name
      const detail = document.createElement('small')
      detail.textContent = (t.categories || []).map(category => category.name).join(', ')
      li.append(detail)
      list.append(li)
    }
    show(tech.length ? 'Technologies on ' + host : 'No technologies detected on ' + host + '.')
  } catch (error) {
    if (current === revision) show(({401:'Check the installed API key.',402:'Insufficient API credits.',429:'Rate limit reached. Try again later.'})[error?.status] || 'Could not complete the lookup.')
  } finally { button.disabled = false }
})
