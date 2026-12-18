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
})

test('sample spreadsheets keep consistent columns', () => {
  for (const name of ['n8n/leads.csv', 'clay/results.csv', 'clay/example.csv', 'zapier/leads.csv']) {
    const [header,...rows] = fs.readFileSync(__dirname + '/' + name, 'utf8').trim().split('\n')
    for (const row of rows) assert.equal(row.split(',').length, header.split(',').length)
  }
})

const step = name => workflow.nodes.find(n => n.name === name).parameters
const run = (name, json, rows = [], match = {}) => {
  const fn = new Function('$json', '$input', '$', step(name).jsCode)
  return fn(json, {all: () => rows.map(json => ({json}))}, label => ({
    item: {json: label === 'Find company domain' ? match : {LeadID:'L-001'}}
  }))
}

test('skip completed leads, limit batch size and reject ambiguous IDs before billing', () => {
  const ready = Array.from({length:21}, (_,i) => ({LeadID:'L-'+i,Company:'Store',Status:'Ready'}))
  const pick = rows => run('Select ready leads', {}, rows)
  const selected = pick([{LeadID:'L-x',Status:'Priority'}, ...ready])
  assert.equal(selected.length,20)
  assert.equal(selected[0].pairedItem.item,1)
  assert.throws(() => pick([...ready,ready[0]]), /Duplicate/)
  assert.throws(() => pick([{Status:'Ready'}]), /unique ID/)
})

test('review uncertain domains without lookup and alert only after a priority update', () => {
  const condition = step('Confident domain match?').conditions.conditions[0]
  const pass = new Function('$json','return '+condition.leftValue.slice(3,-2))
  assert.equal(pass({host:'store.example',confidence:0.8}), 'yes')
  assert.equal(pass({host:'store.example',confidence:0.79}), 'no')
  assert.equal(pass({}), 'no')
  assert.equal(run('Flag uncertain companies',{}).json.Status,'Review company')
  const next = name => workflow.connections[name].main.map(row=>row[0].node)
  assert.deepEqual(next('Confident domain match?'),['Check website technologies','Flag uncertain companies'])
  for (const name of ['Score Shopify fit','Flag uncertain companies']) assert.deepEqual(next(name),['Update original lead'])
  assert.deepEqual(step('Update original lead').columns.matchingColumns,['LeadID'])
  assert.deepEqual(next('Update original lead'),['Priority lead?'])
  assert.deepEqual(next('Priority lead?'),['Notify sales in Slack'])
  assert.equal(step('Priority lead?').conditions.conditions[0].rightValue,'Priority')
})

test('score the complete technology list and preserve the source ID', () => {
  const score = (slugs, industry, status='ok') => run('Score Shopify fit',{
    status, company:{industry}, technologies:slugs.map(slug=>({slug}))
  },[],{host:'store.example'}).json
  const row = score(['other','shopify'],'Retail')
  assert.equal(row.LeadID,'L-001')
  assert.equal(row.Domain,'store.example')
  assert.equal(row.Score,70)
  assert.equal(row.Status,'Priority')
  assert.equal(score(['shopify']).Status,'Qualified')
  assert.equal(score(['shopify-plus','shopify','klaviyo'],'Retail').Score,100)
  assert.equal(score(['klaviyo'],'Retail').Status,'No Shopify detected')
  assert.equal(score(['shopify'],'Retail','excluded').Status,'Review website')
  assert.equal(score([]).Score,0)
})
