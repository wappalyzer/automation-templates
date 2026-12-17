const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const workflow = require('./n8n/shopify-leads.json')
const { flow } = require('./make/shopify-leads.json')

test('fixtures contain no saved connections and require a manual start', () => {
  assert.equal(workflow.active, false)
  assert.equal(workflow.nodes[0].type, 'n8n-nodes-base.manualTrigger')
  assert.doesNotMatch(JSON.stringify([workflow, flow]).replace('Bearer sandbox_example', ''), /"credentials"|__IMTCONN__|Bearer |"apiKey"/)
  assert.equal(flow[0].mapper.value, 'store.example')
  const http = flow[1].mapper
  assert.equal(http.url, 'https://api.wappalyzer.com/v3/lookups')
  assert.deepEqual(http.headers, [{name:'Authorization',value:'Bearer sandbox_example'}])
  assert.equal(JSON.parse(http.data).mode, 'stored')
  for (const key of ['serializeUrl','shareCookies','useQuerystring','useMtls']) assert.equal(http[key], false)
  assert.equal(flow[2].filter.conditions[0].length, 2)
})

test('workflow routes matches, empty results and unsuccessful lookups separately', () => {
  const names = new Set(workflow.nodes.map(n => n.name))
  for (const [source, {main}] of Object.entries(workflow.connections)) {
    assert(names.has(source))
    for (const {node} of main.flat()) assert(names.has(node))
  }
  const condition = workflow.nodes.find(n => n.name === 'Uses Shopify?').parameters.conditions.conditions[0]
  const matches = require('node:vm').runInNewContext('($json) => (' + condition.leftValue.slice(3, -2) + ')')
  const technologies = [{slug:'other'}, {slug:'shopify'}]
  assert.equal(matches({status:'ok', technologies}), condition.rightValue)
  assert.equal(matches({status:'ok', technologies:[]}), 'no')
  assert.equal(matches({status:'excluded', technologies}), 'no')
  assert.equal(matches({status:'not_found'}), 'no')
})

test('sample spreadsheets keep consistent columns', () => {
  for (const name of ['clay/results.csv', 'clay/example.csv', 'zapier/leads.csv']) {
    const [header,...rows] = fs.readFileSync(__dirname + '/' + name, 'utf8').trim().split('\n')
    for (const row of rows) assert.equal(row.split(',').length, header.split(',').length)
  }
})
