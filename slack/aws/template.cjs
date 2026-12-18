// Generate a self-contained CloudFormation template without publishing an artifact bucket.
const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8')
const bundle = (file, dependency, value) => {
  const source = read(file).split('if (require.main === module)')[0]
  return '(() => { const module = {exports:{}}; const exports = module.exports;\n' +
    source.replace("require('" + dependency + "')", () => value) + '\nreturn module.exports })()'
}
const message = bundle('../message.cjs')
const alerts = bundle('../alerts.cjs', './message.cjs', message)
const source = 'exports.handler = ' + bundle('handler.cjs', '../alerts.cjs', alerts) + '.handler'
new Function(source)
const ref = Ref => ({Ref})
const arn = name => ({'Fn::GetAtt':[name,'Arn']})
const sub = value => ({'Fn::Sub':value})
const resource = (type,Properties) => ({Type:'AWS::'+type,Properties})
const allow = (Action,Resource) => ({Effect:'Allow',Action,Resource})
const name = ref('AWS::StackName')
const Resources = {
  State: {...resource('DynamoDB::Table',{
    BillingMode:'PAY_PER_REQUEST',
    AttributeDefinitions:[{AttributeName:'id',AttributeType:'S'}],
    KeySchema:[{AttributeName:'id',KeyType:'HASH'}]
  }), DeletionPolicy:'Retain',UpdateReplacePolicy:'Retain'},
  Logs:resource('Logs::LogGroup',{LogGroupName:sub('/aws/lambda/${AWS::StackName}'),RetentionInDays:14}),
  Role:resource('IAM::Role',{
    AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[{
      Effect:'Allow',Principal:{Service:'lambda.amazonaws.com'},Action:'sts:AssumeRole'
    }]},
    Policies:[{PolicyName:'Sync',PolicyDocument:{Version:'2012-10-17',Statement:[
      allow(['logs:CreateLogStream','logs:PutLogEvents'],arn('Logs')),
      allow(['dynamodb:GetItem','dynamodb:PutItem'],arn('State')),
      allow('ssm:GetParameters',['key','hook'].map(k=>sub('arn:${AWS::Partition}:ssm:${AWS::Region}:${AWS::AccountId}:parameter${ParameterPath}/'+k)))
    ]}}]
  }),
  Worker:resource('Lambda::Function',{
    FunctionName:name,Role:arn('Role'),Runtime:'nodejs22.x',Handler:'index.handler',
    Timeout:280,MemorySize:256,ReservedConcurrentExecutions:1,
    Code:{ZipFile:source},Environment:{Variables:{
      STATE_TABLE:ref('State'),PARAMETER_PATH:ref('ParameterPath'),REVISION:ref('Revision')
    }}
  }),
  Timer:resource('Events::Rule',{ScheduleExpression:'rate(5 minutes)',State:ref('Schedule'),
    Targets:[{Id:'Alerts',Arn:arn('Worker'),RetryPolicy:{MaximumRetryAttempts:0}}]}),
  Invoke:resource('Lambda::Permission',{Action:'lambda:InvokeFunction',FunctionName:ref('Worker'),
    Principal:'events.amazonaws.com',SourceArn:arn('Timer')}),
  Errors:resource('CloudWatch::Alarm',{Namespace:'AWS/Lambda',MetricName:'Errors',Statistic:'Sum',
    Dimensions:[{Name:'FunctionName',Value:ref('Worker')}],Period:300,EvaluationPeriods:1,
    Threshold:1,ComparisonOperator:'GreaterThanOrEqualToThreshold',TreatMissingData:'notBreaching'})
}
console.log(JSON.stringify({Parameters:{
  Revision:{Type:'String',AllowedPattern:'[0-9a-f]{40}'},
  Schedule:{Type:'String',AllowedValues:['ENABLED','DISABLED'],Default:'DISABLED'},
  ParameterPath:{Type:'String',AllowedPattern:'/[a-zA-Z0-9/-]+'}
},Resources,Outputs:{Function:{Value:ref('Worker')},ScheduleRule:{Value:ref('Timer')},CursorTable:{Value:ref('State')}}}))
