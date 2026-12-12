/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

function load(file, stubs = {}, environment = {}) {
  const code = ts.transpileModule(readFileSync(resolve(__dirname, '../src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const loaded = { exports: {} }
  new Function('module', 'exports', 'require', ...Object.keys(environment), code)(loaded, loaded.exports, name => stubs[name] || require(name), ...Object.values(environment))
  return loaded.exports
}
const { resolveCourseTestClock: clock } = load('features/courses/lib/course-test-clock.ts', { '@/lib/exam-clock': load('lib/exam-clock.ts') })
const expires = '2026-12-12T10:30:00Z'
const submitted = '2026-12-12T10:07:00Z'
const at = value => new Date(value).getTime()

test('an active exam continues using its server deadline after reopening', () => {
  assert.equal(clock(expires, 1800, at(submitted), { status: 'IN_PROGRESS' }).remaining, 1380)
  assert.equal(clock(expires, 1800, at('2026-12-12T10:08:00Z'), { status: 'IN_PROGRESS' }).remaining, 1320)
})

test('submitted exams keep the exact same remaining time even after the original deadline passes', () => {
  for (const status of ['AWAITING_GRADING', 'FINALIZING', 'SUBMITTED']) {
    for (const now of [submitted, '2026-12-12T10:20:00Z', '2026-12-13T10:20:00Z']) {
      const state = clock(expires, 1800, at(now), { status, submitted_at: submitted })
      assert.equal(state.remaining, 1380)
      assert.equal(state.deadlineMs, null)
      assert.equal(state.stopped, true)
    }
  }
})

test('timeout submissions remain at zero and legacy missing timestamps never restart a timer', () => {
  assert.equal(clock(expires, 1800, at(submitted), { status: 'AWAITING_GRADING', submitted_at: expires }).remaining, 0)
  for (const submitted_at of [undefined, 'invalid']) {
    const state = clock(expires, 1800, at(submitted), { status: 'AWAITING_GRADING', submitted_at })
    assert.equal(state.remaining, 0)
    assert.equal(state.deadlineMs, null)
  }
})

const { ToeicExamHeader } = load('features/toeic/components/toeic.exam.header.tsx', {
  'lucide-react': { ArrowLeft: () => null },
  '@/components/button': { Button: ({ children, ...props }) => React.createElement('button', props, children) },
  '@/components/animated.timer': { AnimatedTimer: props => React.createElement('span', {
    'data-seconds': props.seconds, 'data-warning': props.isWarningThreshold,
  }) },
})
const headerProps = { title: 'Challenge', currentQuestionIndex: 0, totalQuestions: 10,
  timedMode: true, timeRemaining: 1380, isVietnamese: true,
  onBackToModeSelect() {}, onSubmit() {} }

test('the submitted header shows a stopped timer, no countdown urgency, and disables repeat submission', () => {
  const html = renderToStaticMarkup(React.createElement(ToeicExamHeader, {
    ...headerProps, timerPaused: true, submitDisabled: true, submitLabel: 'Đã nộp bài',
  }))
  assert.match(html, /Đã dừng giờ/)
  assert.match(html, /data-seconds="1380"/)
  assert.match(html, /data-warning="0"/)
  assert.match(html, /disabled=""[^>]*>Đã nộp bài/)
})

test('other exam headers keep their active timer and submit button by default', () => {
  const html = renderToStaticMarkup(React.createElement(ToeicExamHeader, headerProps))
  assert.doesNotMatch(html, /disabled|Đã dừng giờ/)
  assert.match(html, /data-warning="300"/)
  assert.match(html, /Nộp bài/)
})

// Execute the real exam hook with controlled effects, server responses, and browser clocks.
function examHook(initialAttempt, submitResponse) {
  const cells = [], effects = [], intervals = new Map(), timeouts = new Map(), navigation = []
  let cursor = 0, dirty = true, result, nextId = 1, now = at('2026-12-12T10:10:00Z')
  const same = (a, b) => a && b && a.length === b.length && a.every((value, index) => Object.is(value, b[index]))
  const hooks = {
    useState(initial) {
      const index = cursor++
      if (!cells[index]) cells[index] = { value: typeof initial === 'function' ? initial() : initial }
      return [cells[index].value, update => {
        const value = typeof update === 'function' ? update(cells[index].value) : update
        if (!Object.is(cells[index].value, value)) { cells[index].value = value; dirty = true }
      }]
    },
    useRef(initial) { const index = cursor++; return cells[index] ||= { current: initial } },
    useMemo(fn, deps) {
      const index = cursor++
      if (!cells[index] || !same(cells[index].deps, deps)) cells[index] = { value: fn(), deps }
      return cells[index].value
    },
    useCallback(fn, deps) { return hooks.useMemo(() => fn, deps) },
    useEffect(fn, deps) {
      const index = cursor++
      if (!cells[index] || !same(cells[index].deps, deps)) {
        const previous = cells[index]
        cells[index] = { deps }
        effects.push(() => { previous?.cleanup?.(); cells[index].cleanup = fn() })
      }
    },
  }
  const questions = [{ id: 'q1', questionNumber: 1, partNumber: 5, options: [] }]
  const data = { _id: 'exam', duration_minutes: 30, skills_enabled: 'LR' }
  const queryClient = { invalidateQueries: async () => {} }
  const keys = new Proxy({}, { get: () => () => [] })
  const navigate = path => navigation.push(path)
  let active = initialAttempt, submits = 0
  const services = {
    startExamAttempt: async () => initialAttempt,
    getActiveExamAttempt: async () => { if (active instanceof Error) throw active; return active },
    submitExamAttempt: () => { submits++; return submitResponse },
  }
  const noOp = () => {}
  const browser = { addEventListener: noOp, removeEventListener: noOp, location: { search: '' } }
  const { useToeicExam } = load('features/toeic/hooks/use.toeic.exam.ts', {
    react: hooks,
    '@tanstack/react-query': { useQueryClient: () => queryClient },
    '@/features/toeic/hooks/use.toeic.query': { useToeicExamDetailQuery: () => ({ data, isLoading: false }) },
    '@/features/toeic/services/exam.service': { examService: services },
    '@/features/courses/services/course.service': { courseService: { getRecommendedCourses: async () => ({}) } },
    '@/features/toeic/keys/toeic.keys': { toeicKeys: keys },
    '@/features/progress/keys/progress.keys': { progressKeys: keys },
    '@/features/progress/utils/gamification-refresh': { refreshGamificationAfterActivity: noOp },
    '@/features/auth/store/auth.store': { useAuthStore: { getState: () => ({ user: { id: 'learner' } }), subscribe: () => noOp } },
    '@/lib/navigation': { useNavigate: () => navigate },
    '@/features/toeic/helpers/toeic.question.parser': { parseQuestionsFromExamData: () => questions },
    '@/features/toeic/helpers/toeic.score.helper': { calculateToeicExamResults: () => ({ listeningTotal: 0, readingTotal: 0 }) },
    '@/features/toeic/helpers/toeic.exam.stages': { sortQuestionsByStageOrder: q => q, buildToeicExamStages: () => [], resolveInitialStageIndex: () => 0 },
    '@/lib/posthog': { Analytics: { examSubmitted: noOp } },
    '@/hooks/use.language': { useLanguage: () => ({ isVietnamese: true }) },
    '@/store/toast.store': { toast: { error: noOp, info: noOp, warning: noOp } },
    '@/lib/exam-clock': load('lib/exam-clock.ts'),
  }, {
    window: browser, document: { ...browser, visibilityState: 'visible' }, localStorage: { removeItem: noOp },
    Date: class extends Date { static now() { return now } },
    setInterval: fn => { const id = nextId++; intervals.set(id, fn); return id },
    clearInterval: id => intervals.delete(id),
    setTimeout: fn => { const id = nextId++; timeouts.set(id, fn); return id },
    clearTimeout: id => timeouts.delete(id),
  })
  async function flush() {
    for (let i = 0; i < 12; i++) {
      if (dirty) {
        dirty = false; cursor = 0; result = useToeicExam('exam', true)
        effects.splice(0).forEach(fn => fn())
      }
      await new Promise(resolve => setImmediate(resolve))
    }
    assert.equal(dirty, false, 'the hook must settle after server responses')
  }
  return { flush, get result() { return result }, get submits() { return submits }, navigation,
    setActive(value) { active = value },
    async advance(seconds) {
      now += seconds * 1000
      const due = [...timeouts.values()]; timeouts.clear()
      intervals.forEach(fn => fn()); due.forEach(fn => fn())
      await flush()
    },
  }
}

test('the real Exam hook resumes a grading attempt with a frozen clock and opens its result without submitting again', async () => {
  const view = examHook({ attempt_id: 'attempt', expires_at: expires, submitted_at: submitted, is_submitting: true, status: 'IN_PROGRESS' })
  await view.flush()
  assert.equal(view.result.isSubmittingAttempt, true)
  assert.equal(view.result.state.timeRemaining, 1380)
  await view.advance(3600)
  assert.equal(view.result.state.timeRemaining, 1380)
  assert.equal(view.submits, 0)
  view.setActive(null)
  await view.advance(3)
  assert.deepEqual(view.navigation, ['/exam-history/attempt'])
})

test('the real Exam hook freezes immediately during submission, prevents edits, and keeps the time on completion', async () => {
  let finish
  const response = new Promise(resolve => { finish = resolve })
  const view = examHook({ attempt_id: 'attempt', expires_at: expires, status: 'IN_PROGRESS' }, response)
  await view.flush()
  assert.equal(view.result.state.timeRemaining, 1200)
  const pending = view.result.handleSubmitAttemptAsync()
  await view.flush()
  await view.advance(60)
  assert.equal(view.result.state.timeRemaining, 1200)
  view.result.handleSelectAnswer('B')
  await view.flush()
  assert.deepEqual(view.result.state.answers, {})
  finish({ total_scaled_score: 500 })
  await pending
  await view.flush()
  assert.equal(view.result.state.submitted, true)
  assert.equal(view.result.state.timeRemaining, 1200)
  assert.equal(view.submits, 1)
})

test('a status outage does not restart the grading timer or cause another submission', async () => {
  const pending = { attempt_id: 'attempt', expires_at: expires, submitted_at: submitted, is_submitting: true, status: 'IN_PROGRESS' }
  const view = examHook(pending)
  await view.flush()
  view.setActive(new Error('Network unavailable'))
  await view.advance(3600)
  assert.equal(view.result.isSubmittingAttempt, true)
  assert.equal(view.result.state.timeRemaining, 1380)
  assert.equal(await view.result.handleSubmitAttemptAsync(), false)
  assert.equal(view.submits, 0)
  assert.deepEqual(view.navigation, [])
  view.setActive(null)
  await view.advance(3)
  assert.deepEqual(view.navigation, ['/exam-history/attempt'])
})

test('an unsuccessful submission resumes the original deadline without giving a new exam duration', async () => {
  let fail
  const response = new Promise((resolve, reject) => { fail = reject })
  const view = examHook({ attempt_id: 'attempt', expires_at: expires, status: 'IN_PROGRESS' }, response)
  await view.flush()
  const pending = view.result.handleSubmitAttemptAsync()
  await view.flush()
  await view.advance(60)
  assert.equal(view.result.state.timeRemaining, 1200)
  fail(new Error('Server unavailable'))
  assert.equal(await pending, false)
  await view.flush()
  assert.equal(view.result.state.submitted, false)
  assert.equal(view.result.isSubmittingAttempt, false)
  assert.equal(view.result.state.timeRemaining, 1140)
  await view.advance(60)
  assert.equal(view.result.state.timeRemaining, 1080)
})

test('a reopened grading job released by the server resumes the existing exam rather than creating a new one', async () => {
  const view = examHook({ attempt_id: 'attempt', expires_at: expires, submitted_at: submitted, is_submitting: true, status: 'IN_PROGRESS' })
  await view.flush()
  view.setActive({ attempt_id: 'attempt', expires_at: expires, is_submitting: false, status: 'IN_PROGRESS' })
  await view.advance(60)
  assert.equal(view.result.isSubmittingAttempt, false)
  assert.equal(view.result.state.timeRemaining, 1140)
  assert.equal(view.submits, 0)
})
