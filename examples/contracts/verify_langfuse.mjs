import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const require=createRequire(path.join(process.cwd(),'package.json'));
const ts=require('typescript');
const args=process.argv.slice(2);
const checkout=path.resolve(args[args.indexOf('--checkout')+1]);
const output=path.resolve(args[args.indexOf('--output')+1]);
const commit=execFileSync('/usr/bin/git',['rev-parse','HEAD'],{cwd:checkout,encoding:'utf8'}).trim();
assert.equal(commit,'fe82bdc24d3bbaac919b20d8fe8708920a9a81a8','Use the reviewed v4.83.0 checkout');
const root=path.join(checkout,'web/src/features/ai-gateway');
const evidence=[];
function source(relative){
 const full=path.join(root,relative),text=fs.readFileSync(full,'utf8');
 evidence.push({file:path.relative(checkout,full),sha256:createHash('sha256').update(text).digest('hex')});
 return text;
}
const modesText=source('fns/gatewayIngestionModePolicy.ts');
const gateText=source('fns/isGatewayBudgetsPageAvailable.ts');
const windowsText=source('fns/gatewaySpendLimitWindow.ts');
const defaultsText=source('server/spendLimits/gatewayDefaultSpendLimits.ts');
const authText=source('server/auth/gatewayApiKeyAuthenticator.ts');
const ast=ts.createSourceFile('auth.ts',authText,ts.ScriptTarget.Latest,true);
const resolver=ast.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='toResolveSpendLimits');
assert.ok(resolver,'Expected exact upstream default-budget resolver');
const resolveText=defaultsText+'\nexport '+resolver.getText(ast);

async function load(text,region){
 const context=vm.createContext({Date});
 const compiled=ts.transpileModule(text,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
 const module=new vm.SourceTextModule(compiled,{context});
 await module.link(async(specifier)=>{
  assert.equal(specifier,'@/src/env.mjs','Only the environment dependency may be replaced');
  return new vm.SyntheticModule(['env'],function(){this.setExport('env',{NEXT_PUBLIC_LANGFUSE_CLOUD_REGION:region});},{context});
 });
 await module.evaluate();
 return module.namespace;
}
const selfHosted=await load(modesText,undefined),cloud=await load(modesText,'US');
const windows=await load(windowsText),resolverModule=await load(resolveText);
const resolve=resolverModule.toResolveSpendLimits;
const money=n=>({toNumber:()=>n});
const epoch=new Date('2026-11-20T00:00:00Z');
const fallback={id:'default-key',scope:'API_KEY_DEFAULT',interval:'MONTHLY',limitUsd:money(10),countingStartedAt:epoch};
const userFallback={...fallback,id:'default-user',scope:'USER_DEFAULT'};
const own={...fallback,id:'own',scope:'API_KEY',interval:'TOTAL',limitUsd:money(20)};
const records=[];
async function check(name,fn){try{await fn();records.push({case:name,passed:true});}catch(e){records.push({case:name,passed:false,error:String(e)});}}

await check('self_hosted_NONE_stays_NONE',()=>{
 assert.equal(selfHosted.getEffectiveGatewayIngestionMode('NONE'),'NONE');
 assert.equal(selfHosted.isGatewayIngestionModeAvailable('NONE'),true);
});
await check('Cloud_saved_NONE_becomes_USAGE',()=>{
 assert.equal(cloud.getEffectiveGatewayIngestionMode('NONE'),'USAGE');
 assert.equal(cloud.isGatewayIngestionModeAvailable('NONE'),false);
 // This list contains stored configurations that capture after effective-mode mapping.
 assert.ok(cloud.getCapturingGatewayIngestionModes().includes('NONE'));
});
await check('budgets_page_gate_DEV_STAGING_only',async()=>{
 for(const [region,expected] of [['DEV',true],['STAGING',true],['US',false],['EU',false],[undefined,false]]){
  assert.equal((await load(gateText,region)).isGatewayBudgetsPageAvailable(),expected,String(region));
 }
});
await check('key_default_used_only_without_own_budget',()=>{
 const result=resolve({own:[],defaults:[fallback],scope:'API_KEY',subjectId:'key-1'});
 assert.equal(result.length,1);assert.equal(result[0].id,'default-key:key-1');assert.equal(result[0].limit_usd,10);
});
await check('own_TOTAL_budget_replaces_default_MONTHLY',()=>{
 const result=resolve({own:[own],defaults:[fallback],scope:'API_KEY',subjectId:'key-1'});
 assert.equal(result.length,1);assert.equal(result[0].id,'own');assert.equal(result[0].interval,'total');assert.equal(result[0].limit_usd,20);
});
await check('default_key_budget_has_separate_counter_id_per_key',()=>{
 const forKey=id=>resolve({own:[],defaults:[fallback],scope:'API_KEY',subjectId:id})[0].id;
 assert.notEqual(forKey('key-1'),forKey('key-2'));
});
await check('same_user_default_has_same_counter_id_across_key_resolves',()=>{
 const forUser=id=>resolve({own:[],defaults:[userFallback],scope:'USER',subjectId:id})[0].id;
 assert.equal(forUser('user-1'),forUser('user-1'));assert.notEqual(forUser('user-1'),forUser('user-2'));
});
await check('missing_default_and_own_means_no_limit',()=>{
 assert.equal(resolve({own:[],defaults:[],scope:'API_KEY',subjectId:'key-1'}).length,0);
});
await check('daily_window_is_UTC_not_Beijing_midnight',()=>{
 const start=windows.getGatewaySpendLimitWindowStart('DAILY',new Date('2026-11-25T00:30:00+08:00'));
 assert.equal(start.toISOString(),'2026-11-24T00:00:00.000Z');
 assert.equal(windows.getGatewaySpendLimitWindowEnd('DAILY',start).toISOString(),'2026-11-25T00:00:00.000Z');
});
await check('weekly_window_starts_Monday_UTC',()=>{
 assert.equal(windows.getGatewaySpendLimitWindowStart('WEEKLY',new Date('2026-11-22T12:00:00Z')).toISOString(),'2026-11-16T00:00:00.000Z');
});
await check('monthly_window_rolls_year_and_TOTAL_never_resets',()=>{
 const start=windows.getGatewaySpendLimitWindowStart('MONTHLY',new Date('2026-12-31T12:00:00Z'));
 assert.equal(start.toISOString(),'2026-12-01T00:00:00.000Z');
 assert.equal(windows.getGatewaySpendLimitWindowEnd('MONTHLY',start).toISOString(),'2027-01-01T00:00:00.000Z');
 assert.equal(windows.getGatewaySpendLimitWindowStart('TOTAL').getTime(),0);
 assert.equal(windows.getGatewaySpendLimitWindowEnd('TOTAL',new Date(0)),null);
});
const result={tag:'v4.83.0',commit,node:process.version,typescript:ts.version,
 scope:'Execute tagged upstream TypeScript policy/window modules, plus its exact default resolver function extracted by TypeScript AST. Environment module and Decimal values are test doubles. No HTTP route, database, permission enforcement or production stack test.',
 passed:records.filter(r=>r.passed).length,total:records.length,records,evidence};
fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
if(result.passed!==result.total)process.exitCode=1;
