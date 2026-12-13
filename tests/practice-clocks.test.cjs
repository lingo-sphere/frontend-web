/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const ts = require('typescript')

function runtime(file, exportName, args, mocks = {}, storage = new Map(), drafts = new Map()) {
  const cells = [], effects = [], intervals = new Map(), timeouts = new Map(), listeners = new Map()
  let cursor = 0, dirty = true, result, nextId = 1, now = Date.parse('2026-12-12T10:00:10Z')
  const same = (a, b) => a && b && a.length === b.length && a.every((v, i) => Object.is(v, b[i]))
  const hooks = {
    useState(initial) {
      const index = cursor++
      if (!cells[index]) cells[index] = { value: typeof initial === 'function' ? initial() : initial }
      return [cells[index].value, update => {
        const next = typeof update === 'function' ? update(cells[index].value) : update
        if (!Object.is(cells[index].value, next)) { cells[index].value = next; dirty = true }
      }]
    },
    useRef(initial) { const i = cursor++; return cells[i] ||= { current: initial } },
    useMemo(fn, deps) { const i = cursor++; if (!cells[i] || !same(cells[i].deps, deps)) cells[i] = { value: fn(), deps }; return cells[i].value },
    useCallback(fn, deps) { return hooks.useMemo(() => fn, deps) },
    useEffect(fn, deps) {
      const i = cursor++
      if (!cells[i] || !same(cells[i].deps, deps)) {
        const previous = cells[i]; cells[i] = { deps }
        effects.push(() => { previous?.cleanup?.(); cells[i].cleanup = fn() })
      }
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      const [, notify] = hooks.useState(0)
      hooks.useEffect(() => subscribe(() => notify(n => n + 1)), [subscribe])
      return getSnapshot()
    },
  }
  const queryClient = { invalidateQueries: async () => {} }
  const authState = { user: { user_id: 'learner' } }
  const userStore = selector => selector(authState)
  userStore.getState = () => authState
  const browser = {
    addEventListener: (type, callback) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(callback) },
    removeEventListener: (type, callback) => listeners.get(type)?.delete(callback),
    dispatchEvent: event => listeners.get(event.type)?.forEach(fn => fn(event)),
  }
  const storageApi = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) }
  const bindings = { react: hooks, '@tanstack/react-query': { useQueryClient: () => queryClient },
    '@/features/auth/store/auth.store': { useAuthStore: userStore },
    '@/features/progress/utils/gamification-refresh': { refreshGamificationAfterActivity() {} },
    '@/features/practice/lib/skill-draft': { readSkillDraft: async key => structuredClone(drafts.get(key)), writeSkillDraft: async (key, value) => drafts.set(key, structuredClone(value)) },
    '@/features/practice/keys/practice.keys': { practiceKeys: { all: ['practice'] } },
    '@/lib/learning.sound.effects': { playLearningSoundEffect() {} }, ...mocks }
  const environment = { window: browser, localStorage: storageApi, sessionStorage: storageApi,
    Date: class extends Date { static now() { return now } },
    setInterval: fn => { const id = nextId++; intervals.set(id, fn); return id }, clearInterval: id => intervals.delete(id),
    setTimeout: fn => { const id = nextId++; timeouts.set(id, fn); return id }, clearTimeout: id => timeouts.delete(id),
  }
  for (const name of ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout']) browser[name] = environment[name]
  function load(path) {
    const code = ts.transpileModule(readFileSync(resolve(__dirname, '../src', path), 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    }).outputText
    const loaded = { exports: {} }
    new Function('module', 'exports', 'require', ...Object.keys(environment), code)(loaded, loaded.exports,
      name => bindings[name] || require(name), ...Object.values(environment))
    return loaded.exports
  }
  bindings['@/features/practice/utils/listening.policy'] = load('features/practice/utils/listening.policy.ts')
  const component = load(file)[exportName]
  const flush = async () => {
    for (let i = 0; i < 12; i++) {
      if (dirty) { dirty = false; cursor = 0; result = component(...args); effects.splice(0).forEach(fn => fn()) }
      await new Promise(resolve => setImmediate(resolve))
    }
    assert.equal(dirty, false, 'effects and external-store updates must settle')
  }
  return { flush, get result() { return result }, storage, drafts,
    async rerender() { dirty = true; await flush() },
    async advance(seconds) { now += seconds * 1000; const due = [...timeouts.values()]; timeouts.clear(); intervals.forEach(fn => fn()); due.forEach(fn => fn()); await flush() },
    unmount() { cells.forEach(cell => cell?.cleanup?.()); intervals.clear(); timeouts.clear() },
  }
}
const deferred = () => { let resolve, reject; const promise = new Promise((ok, fail) => { resolve = ok; reject = fail }); return { promise, resolve, reject } }

for (const kind of ['part1', 'part2', 'part3', 'part4', 'dictation']) {
  test(`Listening ${kind} freezes submission time through slow responses, retry, and reopening`, async () => {
    const response = deferred(), storage = new Map()
    const session = { id: 'session', kind, totalSeconds: 60, groups: [{ questions: [{ key: 'q' }], hasListened: true, blanks: [] }] }
    let progress = { revision: 0, answers: { q: 'A' }, current_index: 0, elapsed_seconds: 10, group_elapsed: { 0: 10 }, audio_position: 0, playback_speed: 1, status: 'OPEN' }
    let reply = response.promise
    const service = { get: async () => session, progress: async () => progress,
      save: async (kind, id, payload) => {
        assert.equal('submission_pending' in payload, false)
        progress = { ...payload, revision: payload.revision + 1 }; return progress
      }, submit: async (kind, id, answers, elapsed) => { assert.equal(elapsed, 15); assert.deepEqual(answers, { q: 'A' }); return reply } }
    const make = () => runtime('features/practice/hooks/use.listening.lifecycle.ts', 'useListeningLifecycle', [kind, 'session'], {
      '@/features/practice/services/listening-lifecycle.service': { listeningLifecycleService: service },
    }, storage)
    let view = make(); await view.flush(); await view.advance(5)
    assert.equal(view.result.elapsedSeconds, 15)
    const pending = view.result.submit(); await view.flush(); await view.advance(60)
    assert.equal(view.result.elapsedSeconds, 15)
    response.reject(new Error('Response lost')); await pending; await view.flush(); await view.advance(60)
    assert.equal(view.result.elapsedSeconds, 15)
    view.unmount(); view = make(); await view.flush(); await view.advance(60)
    assert.equal(view.result.elapsedSeconds, 15)
    view.result.update({ answers: { q: 'B' } }); await view.flush()
    assert.deepEqual(view.result.draft.answers, { q: 'A' })
    reply = { score_percent: 100, correct_count: 1, total_time_seconds: 15 }
    await view.result.submit(); await view.flush(); await view.advance(60)
    assert.equal(view.result.result.total_time_seconds, 15)
    assert.equal(view.result.elapsedSeconds, 15)
    view.unmount()
  })
}

test('Reading freezes pending time and restores that time when the same submission is reopened', async () => {
  const response = deferred(), drafts = new Map()
  const session = { session_id: 'session', revision: 0, started_at: '2026-12-12T10:00:00Z', server_now: '2026-12-12T10:00:10Z', deadline_at: null, answers: {} }
  const passage = { _id: 'passage', questions: [{ _id: 'q1' }] }
  const make = () => runtime('features/practice/hooks/use.reading.session.ts', 'useReadingSession', [passage, session], {
    '@/features/practice/services/reading-practice.service': { readingPracticeService: { submitAttempt: () => response.promise } },
  }, new Map(), drafts)
  let view = make(); await view.flush(); await view.advance(5)
  assert.equal(view.result.elapsedTime, 15)
  const pending = view.result.submit(); await view.flush(); await view.advance(60)
  assert.equal(view.result.elapsedTime, 15)
  response.reject(new Error('No response')); await pending; await view.flush()
  view.unmount(); view = make(); await view.flush(); await view.advance(60)
  assert.equal(view.result.pending, true)
  assert.equal(view.result.elapsedTime, 15)
  view.unmount()
})

test('Grammar pauses while checking an answer and while its final submission is pending', async () => {
  const check = deferred(), submission = deferred()
  const session = { session_id: 'session', revision: 0, answers: { 0: 'answer' }, checked: {}, total_questions: 1, time_spent_seconds: 10 }
  const view = runtime('features/practice/hooks/use.grammar.session.ts', 'useGrammarSession', [session, 'learner'], {
    '@/features/practice/services/grammar-practice.service': { grammarPracticeService: {
      saveDraft: async () => ({ revision: 1 }), submitAnswer: () => check.promise, submitSession: () => submission.promise,
    } },
  })
  await view.flush(); await view.advance(1); assert.equal(view.result.seconds, 11)
  const checking = view.result.check(); await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 11)
  check.resolve({ is_correct: true, user_answer: 'answer', revision: 1 }); await checking; await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 12)
  const pending = view.result.submit(); await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 12)
  submission.reject(new Error('No response')); await pending; await view.flush(); await view.advance(1)
  assert.equal(view.result.seconds, 12)
  view.unmount()
})

test('Writing restores a submitted clock per attempt and keeps new attempts and other users separate', async () => {
  const storage = new Map(), key = 'writing-clock:learner:attempt-1:exercise'
  const open = target => runtime('features/practice/hooks/use.writing.practice.clock.ts', 'useWritingPracticeClock', [target], {}, storage)
  let view = open(key); await view.flush(); view.result.save(47, true); await view.flush(); view.unmount()
  view = open(key); await view.flush()
  assert.equal(view.result.elapsed, 47); assert.equal(view.result.submitted, true); assert.equal(view.result.confirmed, false)
  view.result.save(47, true, true); await view.flush()
  view.result.save(47, true); await view.flush()
  assert.equal(view.result.confirmed, true)
  view.unmount(); view = open(key); await view.flush()
  assert.equal(view.result.confirmed, true); assert.equal(view.result.elapsed, 47); view.unmount()
  for (const target of ['writing-clock:learner:attempt-2:exercise', 'writing-clock:other:attempt-1:exercise']) {
    view = open(target); await view.flush(); assert.equal(view.result.elapsed, 0); assert.equal(view.result.submitted, false); view.unmount()
  }
})

test('the real Writing timer restores elapsed time and excludes grading time', async () => {
  const props = { totalSeconds: 0, mode: 'countup', initialElapsedSeconds: 47, isPaused: true }
  const view = runtime('features/practice/components/writing.timer.tsx', 'WritingTimer', [props], {
    'react-i18next': { useTranslation: () => ({ i18n: { language: 'vi' } }) },
    'lucide-react': { Clock: () => null, AlertTriangle: () => null },
    '@/lib/utils': { cn: (...values) => values.filter(Boolean).join(' ') },
    '@/features/practice/lib/writing-time-mode': { getTimeStatus: () => 'normal' },
    '@/components/animated.timer': { AnimatedTimer: () => null },
  })
  const findSeconds = element => {
    if (!element || typeof element !== 'object') return undefined
    if (typeof element.props?.seconds === 'number') return element.props.seconds
    return [element.props?.children].flat().map(findSeconds).find(value => value !== undefined)
  }
  await view.flush(); assert.equal(findSeconds(view.result), 47)
  await view.advance(60); assert.equal(findSeconds(view.result), 47)
  props.isPaused = false; await view.rerender(); await view.advance(1)
  assert.equal(findSeconds(view.result), 48)
  props.isPaused = true; await view.rerender(); await view.advance(60)
  assert.equal(findSeconds(view.result), 48)
  view.unmount()
})
