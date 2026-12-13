import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';

const require = createRequire(path.join(process.cwd(), 'package.json'));
const ts = require('typescript');
const sourceDirectory = path.resolve(process.argv[2]);
const evidence = [];

function loadSource(name) {
  const source = fs.readFileSync(path.join(sourceDirectory, name + '.txt'), 'utf8');
  evidence.push({ name, sha256: createHash('sha256').update(source).digest('hex') });
  return ts.createSourceFile(name + '.ts', source, ts.ScriptTarget.Latest, true);
}

function declaration(source, name) {
  const node = source.statements.find(statement =>
    ts.isFunctionDeclaration(statement) && statement.name?.text === name);
  assert.ok(node, 'Expected declaration: ' + name);
  return node.getText(source).replace(/^export /, '');
}

const types = loadSource('promptfoo-0128-types');
const grading = loadSource('promptfoo-0128-grading');
const engine = loadSource('promptfoo-0128-engine');
const evaluator = engine.statements.find(node =>
  ts.isClassDeclaration(node) && node.name?.text === 'Evaluator');
const method = evaluator.members.find(node =>
  ts.isMethodDeclaration(node) && node.name.getText(engine) === 'runEvalStepAfterBeforeEach');
assert.ok(method);
const source = [
  declaration(types, 'isApiProvider'),
  ...grading.statements.filter(statement => !ts.isImportDeclaration(statement))
    .map(statement => statement.getText(grading).replace(/^export /, '')),
  declaration(engine, 'resolveAssertionProviderReferences'),
  declaration(engine, 'resolveRuntimeGradingProviderReferences'),
  'export class EvaluatorFixture { options = {}; store = { persisted: false }; ' + method.getText(engine) + ' }',
].join('\n');
const module = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

const pythonHook = [
  'import json, sys',
  'context = json.load(sys.stdin)',
  'assert context["test"]["options"]["provider"] == "fixture:old"',
  'context["test"]["options"]["provider"] = "fixture:new"',
  'context["test"]["assert"].append({"type":"llm-rubric","provider":{"text":"fixture:new"}})',
  'print(json.dumps(context))',
].join('\n');
let received;
const exports = {};
vm.runInNewContext(module, {
  exports,
  async runExtensionHook(extensions, name, context) {
    assert.equal(name, 'beforeEach');
    return JSON.parse(execFileSync('python3', ['-c', pythonHook], {
      encoding: 'utf8',
      input: JSON.stringify(context),
    }));
  },
  async runEvalInternal(step) {
    received = step.test;
    return ['synthetic-result'];
  },
});

function provider(name) {
  return { id: () => 'fixture:' + name, callApi: async () => name };
}

const old = provider('old');
const updated = provider('new');
const test = {
  options: { provider: 'fixture:old' },
  assert: [{ type: 'assert-set', assert: [{ type: 'llm-rubric', provider: 'fixture:old' }] }],
};
const fixture = new exports.EvaluatorFixture();
await fixture.runEvalStepAfterBeforeEach({ test }, {
  deferGrading: false,
  testSuite: { providers: [old, updated] },
});
assert.equal(received.options.provider, updated);
assert.equal(received.assert[0].assert[0].provider, old);
assert.equal(received.assert[1].provider.text, updated);
assert.equal(await received.options.provider.callApi(), 'new');
assert.equal(test.options.provider, 'fixture:old');
console.log(JSON.stringify({
  version: '0.128.0', commit: 'b6605ddad940b7768fcfae9a18258ca550fbaf2a',
  changed_test_level_grader: received.options.provider.id(),
  nested_unmodified_grader: received.assert[0].assert[0].provider.id(),
  appended_typed_grader: received.assert[1].provider.text.id(),
  scope: 'Tagged evaluator method and grader resolution in isolation. Python JSON hook fixture; downstream evaluation, model call and persisted resume are not exercised.',
  evidence,
}, null, 2));
