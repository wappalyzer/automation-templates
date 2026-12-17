const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const {webcrypto} = require('node:crypto')
const spec = require('./dynamics-365/wappalyzer.swagger.json')
const hooks = require('./marketo/webhooks.json')
const manifest = require('./zendesk/app/manifest.json')
const inputs = {Website:'store.example',Company:'Example Store','Email Address':'sales@store.example'}

test('Zendesk sends the confirmed domain only and renders data as text', async () => {
  const elements = {}
  const element = () => ({value:'',children:[],addEventListener(k,fn){this[k]=fn},
    append(e){this.children.push(e)},replaceChildren(){this.children=[]}})
  const document = {body:{scrollHeight:240},querySelector:k=>elements[k]??=element(),createElement:element}
  const calls = []
  let response = {status:'ok',technologies:[{name:'<img onerror=bad>',categories:[{name:'CRM'}]}]}
  const client = {on(){},invoke(){},get:async()=>({'ticket.requester.email':'person@store.example'}),
    request:async opts=>{calls.push(opts);return {items:[response]}}}
  vm.runInNewContext(fs.readFileSync(__dirname+'/zendesk/app/assets/sidebar.js','utf8'),
    {document,ZAFClient:{init:()=>client},URL,crypto:webcrypto})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(calls.length,0)
  assert.equal(elements['#host'].value,'store.example')
  const run = async value=>{
    elements['#host'].value=value
    await elements.form.submit({preventDefault(){}})
  }
  await run('person@example.com')
  assert.equal(calls.length,0)
  await run('https://STORE.example/tickets/22?private=1')
  assert.deepEqual(JSON.parse(calls[0].data),{targets:['store.example'],sets:[]})
  assert.equal(calls[0].secure,true)
  assert.equal(calls[0].headers.Authorization,'Bearer {{setting.apiKey}}')
  assert.deepEqual(manifest.domainWhitelist,[new URL(calls[0].url).host])
  assert.equal(elements.ul.children[0].textContent,'<img onerror=bad>')
  response={status:'excluded'}
  await run('test.example')
  assert.match(elements['[role=status]'].textContent,/excluded/)
  assert.equal(elements.ul.children.length,0)
  response={status:'ok',technologies:[]}
  await run('empty.example')
  assert.match(elements['[role=status]'].textContent,/No technologies/)
})

for (const hook of hooks) {
  const endpoint=new URL(hook.url)
  const op=spec.paths[endpoint.pathname.slice(spec.basePath.length)].post
  const body=JSON.parse(hook.template.replace('{{lead.'+hook.input+'}}',inputs[hook.input]))
  test(hook.name+' matches the Dynamics connector',()=>{
    assert.equal(endpoint.origin,'https://api.wappalyzer.com')
    assert.equal(endpoint.pathname,spec.basePath+Object.keys(spec.paths).find(p=>spec.paths[p].post===op))
    assert.equal(hook.method,'POST')
    assert.equal(spec.securityDefinitions.api_key.name,'Authorization')
    const schema=op.parameters.find(p=>p.in==='body').schema
    assert.deepEqual(Object.keys(body),Object.keys(schema.properties))
    for(const path of Object.keys(hook.mappings)){
      const field=path.replaceAll('[0]','.0').split('.').reduce((s,k)=>k==='0'?s.items:s.properties[k],op.responses[200].schema)
      assert.ok(field.type)
    }
  })
  test(hook.name+' returns every mapped field',{skip:process.env.WAPPALYZER_SANDBOX_TEST!=='1'},async()=>{
    assert.equal(endpoint.origin,'https://api.wappalyzer.com')
    const res=await fetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer sandbox_example','Content-Type':'application/json'},body:JSON.stringify(body)})
    assert.equal(res.status,200)
    const result=await res.json()
    for(const key of Object.keys(hook.mappings)){
      assert.notEqual(key.replaceAll('[0]','.0').split('.').reduce((o,k)=>o?.[k],result),undefined,key)
    }
    if(result.items)assert.equal(result.items[0].creditsCharged,0)
  })
}
