import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const ts = require('typescript');
const directory = path.resolve(process.argv[2]);
const evidence = [];
function source(name) {
  const text = readFileSync(path.join(directory, name + '.txt'), 'utf8');
  evidence.push({ name, sha256: createHash('sha256').update(text).digest('hex') });
  return text;
}

function load(text, dependencies = {}) {
  const js = ts.transpileModule(text, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  vm.runInNewContext(js, {
    exports,
    require(specifier) {
      const file = specifier.split('/').at(-1);
      assert.ok(Object.hasOwn(dependencies, file), 'Unexpected dependency ' + specifier);
      return dependencies[file];
    },
  });
  return exports;
}

const matchesGatewayGlob = load(source('matchesGatewayGlob'));
const gatewayModelPatterns = load(source('gatewayModelPatterns'), { matchesGatewayGlob });
const { matchesGatewayModelPatterns } = gatewayModelPatterns;
const { compileGatewayModelAccessPolicies } = load(source('compileGatewayModelAccessPolicies'), {
  matchesGatewayGlob, gatewayModelPatterns,
});
const text = source('lf-494-policy-service');
const ast = ts.createSourceFile('policy.ts', text, ts.ScriptTarget.Latest, true);
const service = ast.statements.find(node => ts.isClassDeclaration(node) && node.name?.text === 'GatewayModelAccessPolicyService');
const method = service.members.find(node => ts.isMethodDeclaration(node) && node.name.getText(ast) === 'resolveForKey');
const helpers = ['isOrgWidePolicy', 'toStoredPatterns'].map(name =>
  ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === name).getText(ast));
const { makeResolver } = load(helpers.join('\n') + '\nexport function makeResolver(repository) { return { repository, ' +
  method.getText(ast) + ' }; }\nfunction parseGatewayAllowedModels(value) { return value; }');
const model = suffix => 'fixture:' + suffix;
const policy = (scope, allowedModels, onlyPricedModels = false) => ({
  assignments: [{ scope }], allowedModels, onlyPricedModels,
});
const everyone = policy('ORGANIZATION', ['*'], true);
const group = policy('GROUP', [model('small')]);
const user = policy('USER', [model('fast')]);
const key = policy('API_KEY', [model('report')]);
async function compile(rows) {
  const resolver = makeResolver({ findAssigned: async () => rows });
  return compileGatewayModelAccessPolicies(await resolver.resolveForKey({
    organizationId: 'fixture-org', userId: 'fixture-user', apiKeyId: 'fixture-key',
  }));
}

const fallback = await compile([everyone]);
assert.equal(fallback.evaluate(model('fast')), 'needs_price');
assert.equal(fallback.matches(model('fast'), { isPriced: false }), false);
assert.equal(fallback.matches(model('fast'), { isPriced: true }), true);
const combined = await compile([everyone, group, user, key]);
const names = ['small', 'fast', 'report', 'other'];
const effective = () => names.filter(name => combined.matches(model(name)));
assert.deepEqual(effective(), ['small', 'fast', 'report']);
assert.deepEqual(effective(), ['small', 'fast', 'report']);
const withKeyLimit = effective().filter(name => matchesGatewayModelPatterns([model('small')], model(name)));
assert.deepEqual(withKeyLimit, ['small']);
const noPolicy = await compile([]);
assert.equal(noPolicy.matches(model('small')), false);
console.log(JSON.stringify({
  tag: 'v4.94.0', commit: 'bbe595ec7c819710bf4e6430ee839fdfa8eaf3b9',
  scope: 'Exact tagged resolver method and matcher helpers. Synthetic matched rows and already normalized patterns; no DB, entitlement, HTTP, or Redis test.',
  cases: { default_requires_priced_model: true, union: effective(), key_pattern_intersection: withKeyLimit, unmatched_policy_denies: true },
  evidence,
}, null, 2));
