const { SSMClient, GetParametersCommand } = require('@aws-sdk/client-ssm')
const { DynamoDBClient, GetItemCommand, PutItemCommand } = require('@aws-sdk/client-dynamodb')
const { run } = require('../alerts.cjs')
const db = new DynamoDBClient()
const ssm = new SSMClient()
const TableName = process.env.STATE_TABLE
const prefix = process.env.PARAMETER_PATH

exports.handler = async (_, context) => {
  let posts = 0
  const store = {
    async load(id) {
      const { Item } = await db.send(new GetItemCommand({
        TableName, Key: { id: { S: id } }, ConsistentRead: true
      }))
      return Item ? JSON.parse(Item.state.S) : {}
    },
    async save(id, state) {
      await db.send(new PutItemCommand({
        TableName, Item: { id: { S: id }, state: { S: JSON.stringify(state) } }
      }))
    }
  }
  try {
    const { Parameters } = await ssm.send(new GetParametersCommand({
      Names: [prefix + '/key', prefix + '/hook'], WithDecryption: true
    }))
    const get = name => Parameters.find(p => p.Name === prefix + '/' + name)?.Value
    const hook = get('hook')
    await run({ key: get('key'), hook, store, request: async (url, options) => {
      if (context.getRemainingTimeInMillis() < 30000) throw Error('Time limit')
      const response = await fetch(url, options)
      if (url === hook && response.ok) posts++
      return response
    } })
    const summary = { revision: process.env.REVISION, posts }
    console.log(JSON.stringify(summary))
    return summary
  } catch (error) {
    throw Error(/^HTTP [0-9]{3}$/.test(error.message) ? error.message : 'Slack sync failed')
  }
}
