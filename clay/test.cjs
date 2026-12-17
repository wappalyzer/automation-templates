const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const recipes = require('./recipes.json')
const [headers, example] = readFileSync(__dirname + '/example.csv', 'utf8').split('\n')
const row = Object.fromEntries(headers.split(',').map((name, i) => [name, example.split(',')[i]]))
const mapBody = (recipe, data) => JSON.parse(JSON.stringify(recipe.body),
  (_, value) => value === '/' + recipe.input ? data[recipe.input] : value)

test('three independent v3 enrichments have no shared secret or fixed retry key', () => {
  assert.deepEqual(recipes.map(r => r.input), ['Company', 'Website', 'Email'])
  assert.doesNotMatch(JSON.stringify(recipes), /Bearer |Authorization|Idempotency-Key/i)
  for (const recipe of recipes) {
    assert.equal(recipe.method, 'POST')
    assert.match(recipe.url, /^https:\/\/api\.wappalyzer\.com\/v3\/(companies\/resolve|lookups|verify)$/)
    assert.ok(recipe.outputs.length)
    assert.ok(JSON.stringify(mapBody(recipe, row)).includes(row[recipe.input]))
  }
  const company = 'Quoted "Name" \\ Office'
  assert.deepEqual(mapBody(recipes[0], { Company: company }), { name: company })
  assert.deepEqual(mapBody(recipes[1], row), { targets: ['store.example'], sets: ['company', 'signals'] })
  assert.deepEqual(mapBody(recipes[2], row), { emails: ['sales@store.example'] })
})

for (const recipe of recipes) {
  test(recipe.label + ' returns every documented field in the sandbox', { skip: process.env.WAPPALYZER_SANDBOX_TEST !== '1' }, async () => {
    const response = await fetch(recipe.url, {
      method: recipe.method, redirect: 'error', signal: AbortSignal.timeout(15000),
      body: JSON.stringify(mapBody(recipe, row)),
      headers: { Authorization: 'Bearer sandbox_clay_example', 'Content-Type': 'application/json' },
    })
    assert.equal(response.status, 200)
    const data = await response.json()
    for (const field of recipe.outputs) {
      const path = field.replace(/\[(?:0)?\]/g, '.0').split('.')
      assert.notEqual(path.reduce((obj, key) => obj?.[key], data), undefined, field)
    }
    if (recipe.input === 'Company') assert.equal(data.match.host, row.Website)
    if (recipe.input === 'Website') assert.ok(data.items[0].technologies.some(t => t.name === 'Shopify'))
    if (recipe.input === 'Email') assert.equal(data.items[0].status, 'valid')
    if (data.items) assert.equal(data.items[0].creditsCharged, 0)
  })
}
