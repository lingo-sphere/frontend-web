const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const root = path.resolve(__dirname, '..')
const ts = require(path.join(root, 'node_modules/typescript'))
function load(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(code, { exports, require: name => {
    if (!(name in dependencies)) throw new Error('Unexpected dependency ' + name)
    return dependencies[name]
  } })
  return exports
}
for (const [repo, dir, serviceFile] of [['frontend-web', 'utils', 'listening-lifecycle.service.ts']]) {
  const { listeningTimeState: time } = load(`src/features/practice/${dir}/listening.policy.ts`)
  test(`${repo}: each group uses its own budget, including the exact expiration boundary`, () => {
    assert.equal(time({ timeSeconds: 60 }, 59.9, 360).remaining, 1)
    assert.equal(time({ timeSeconds: 60 }, 59.9, 360).expired, false)
    assert.equal(time({ timeSeconds: 60 }, 60, 360).expired, true)
    assert.equal(time({ timeSeconds: 120 }, 60, 360).remaining, 60)
    assert.equal(time({ timeSeconds: 0 }, 0, 360).expired, true)
    assert.equal(time(undefined, 0, 0).expired, false)
  })
  test(`${repo}: EASY untimed dictation never expires, even after the normal budget`, () => {
    assert.equal(time({ untimed: true, timeSeconds: 60 }, 900, 0).expired, false)
    assert.equal(time({ untimed: true }, 900, 0).remaining, 0)
  })
  const calls = []
  const api = { get: async (url, query) => { calls.push({ url, query }); return {} }, post: async (url, body) => {
    calls.push({ url, body })
    return { session_id: 'fixture', total_time_seconds: 60, questions: [{ question_id: 'q', question_text: 'Fixture', options: ['a', 'b', 'c', 'd'], time_limit_seconds: 60 }] }
  } }
  const { listeningLifecycleService: service, listeningSessionView: sessionView } = load(`src/features/practice/services/${serviceFile}`, { '@/services/api.client': { api } })
  test(`${repo}: history All omits kind while an explicit Part is retained`, async () => {
    await service.history(1, 20)
    assert.equal(Object.hasOwn(calls.at(-1).query, 'kind'), false)
    await service.history(2, 20, 'part3')
    assert.equal(calls.at(-1).query.kind, 'part3')
  })
  test(`${repo}: selected response preset and exercise reach the same Backend contract`, async () => {
    for (const preset of ['quick', 'standard', 'intensive']) {
      await service.create('part1', 'q', { context_id: 'work' }, preset, 'MEDIUM')
      assert.equal(calls.at(-1).body.time_preset, preset)
      assert.equal(calls.at(-1).body.exercise_ids[0], 'q')
      assert.equal(calls.at(-1).body.random, false)
    }
  })
  test(`${repo}: listeningSessionView preserves exerciseId, difficulty, and preset for retry`, () => {
    const dict = sessionView({
      session_id: 'dict_1',
      dictation_id: 'dict-ex-99',
      difficulty: 'EASY',
      status: 'COMPLETED',
      total_time_seconds: 0,
      settings: { untimed: true },
      segments: [{ segment_index: 0, blanks: [{ blank_index: 0, is_hidden: true }] }],
    }, 'dictation')
    assert.equal(dict.exerciseId, 'dict-ex-99')
    assert.equal(dict.difficulty, 'EASY')

    const singlePart3 = sessionView({
      session_id: 'p3_1',
      time_preset: 'quick',
      status: 'COMPLETED',
      total_time_seconds: 90,
      conversations: [{ conversation_id: 'conv-42', questions: [{ question_index: 0, options: [] }] }],
    }, 'part3')
    assert.equal(singlePart3.exerciseId, 'conv-42')
    assert.equal(singlePart3.preset, 'quick')

    const mixedPart1 = sessionView({
      session_id: 'p1_mix',
      time_preset: 'intensive',
      status: 'COMPLETED',
      total_time_seconds: 120,
      questions: [
        { question_id: 'q1', options: [] },
        { question_id: 'q2', options: [] },
      ],
    }, 'part1')
    assert.equal(mixedPart1.exerciseId, undefined)
    assert.equal(mixedPart1.preset, 'intensive')
  })
}
