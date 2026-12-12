const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), ts = require('typescript')
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server')
function load(relative, stubs = {}) {
  const module = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(path.resolve(__dirname, '../src', relative), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  }).outputText
  vm.runInNewContext(code, { module, exports: module.exports, require: name => stubs[name] || require(name) })
  return module.exports
}
const helpers = load('features/dashboard/lib/study-rhythm.ts')
const { studyDayMetrics: metric, studyRhythmTotals: total, studyRhythmTime: time } = helpers
const day = extra => ({ date: '2026-12-02', day_name: 'T4', attempts: 10, questions_attempted: 10, correct: 6, accuracy: 60,
  exercises_count: 2, time_spent_seconds: 948, ...extra })
const days = [day(), day({ date: '2026-12-03', day_name: 'T5', attempts: 0, questions_attempted: 0, exercises_count: 2, time_spent_seconds: 44 })]

test('keeps activity count separate from questions for mixed objective and Speaking/Writing days', () => {
  assert.equal(metric(days[0]).activities, 2)
  assert.equal(metric(days[0]).questions, 10)
  assert.equal(metric(days[1]).activities, 2)
  assert.equal(metric(days[1]).accuracy, null)
  assert.equal(total(days).activities, 4)
  assert.equal(time(total(days).seconds), '16m 32s')
})
test('does not replace an explicit zero question count with a different legacy attempt count', () => {
  assert.equal(metric(day({ questions_attempted: 0, attempts: 10 })).questions, 0)
  assert.equal(metric(day({ accuracy: 0 })).accuracy, 0)
})
test('does not invent activity counts from question totals or recorded time', () => {
  assert.equal(metric(day({ exercises_count: undefined })).activities, null)
  assert.equal(total([day({ exercises_count: undefined })]).activities, null)
  assert.equal(total([]).seconds, null)
  assert.equal(time(total([]).seconds), '—')
})
test('preserves a genuine empty day and formats rounded seconds without producing 60s', () => {
  const empty = metric(day({ questions_attempted: 0, attempts: 0, exercises_count: 0, time_spent_seconds: 0, has_activity: false }))
  assert.equal(empty.activities, 0); assert.equal(empty.seconds, 0); assert.equal(empty.accuracy, null)
  assert.equal(time(59.8), '1m 0s')
})
test('card uses equal-height activity bars and totals from the same seven-day data', () => {
  const { GogoGrowthVelocityCard } = load('features/dashboard/components/gogo/gogo.growth.velocity.card.tsx', {
    '@/hooks/use.language': { useLanguage: () => ({ isVietnamese: true }) }, '../../lib/study-rhythm': helpers,
  })
  const html = renderToStaticMarkup(React.createElement(GogoGrowthVelocityCard, {
    timeGrowth: { daily_breakdown_7d: days },
    // The selected-period overview must not overwrite the displayed seven days.
    activityOverview: { this_week_exercises: 0, this_week_time_formatted: '0m 0s' },
  }))
  assert.match(html, /T4 • 2 lượt luyện • 10 câu • 60% câu đúng • 15m 48s/)
  assert.match(html, /T5 • 2 lượt luyện • 0m 44s/)
  assert.deepEqual([...html.matchAll(/style="height:([^"]+)"/g)].map(m => m[1]), ['40%', '40%'])
  assert.match(html, /16m 32s/)
  assert.match(html, /tabular-nums">4<\/span>/)
  assert.doesNotMatch(html, /lessons| bài|0% câu đúng • 0m 44s/)
})
