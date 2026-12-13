/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')

function load(file, stubs = {}) {
  const code = ts.transpileModule(readFileSync(resolve(__dirname, '../src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const loaded = { exports: {} }
  new Function('module', 'exports', 'require', code)(loaded, loaded.exports, name => stubs[name] || require(name))
  return loaded.exports
}

const helpers = load('features/courses/lib/grading-status.ts')
const icon = name => props => React.createElement('svg', { ...props, 'data-icon': name })
const { CourseGradingPendingStatus } = load('features/courses/components/course.grading.pending.status.tsx', {
  '../lib/grading-status': helpers,
  'lucide-react': { Clock: icon('clock'), Loader2: icon('loader') },
})
const submission = (skill, status, extra = {}) => ({ _id: skill, skill, status, ai_score: null, ...extra })
const render = submissions => renderToStaticMarkup(React.createElement(CourseGradingPendingStatus, { submissions }))

test('legacy automatic handoffs resume AI instead of requiring a teacher to finish the course test', () => {
  const html = render([
    submission('SPEAKING', 'WAITING_TEACHER', { teacher_handoff_reason: 'SPEAKING_AUDIO_REVIEW_REQUIRED' }),
    submission('WRITING', 'AI_GRADED', { ai_score: 0, final_score: 0 }),
  ])
  assert.match(html, /AI đang chấm bài/)
  assert.match(html, /giáo viên có thể xem lại và điều chỉnh điểm sau/)
  assert.doesNotMatch(html, /Cần giáo viên chấm|AI đã dừng|SPEAKING_AUDIO_REVIEW_REQUIRED/)
})

test('actual queued or running AI jobs retain their progress indicator', () => {
  for (const status of ['PENDING', 'PROCESSING']) {
    const html = render([submission('WRITING', status)])
    assert.match(html, /animate-spin/)
    assert.match(html, /AI đang chấm bài/)
    assert.doesNotMatch(html, /Cần giáo viên chấm/)
  }
})

test('both skills stay in the AI flow while legacy waiting states are recovered', () => {
  const html = render([
    submission('SPEAKING', 'WAITING_TEACHER', { teacher_handoff_reason: 'COURSE_AUDIO_REVIEW_REQUIRED' }),
    submission('WRITING', 'PROCESSING'),
  ])
  assert.match(html, /AI đang chấm bài/)
  assert.doesNotMatch(html, /Giáo viên cần nghe lại và chấm bài/)
})

test('old timeout and quota handoff messages do not keep the UI in a teacher waiting state', () => {
  for (const [reason, message] of [
    ['AI_TIMEOUT', 'AI chưa hoàn tất trong 5 phút. Bài đã chuyển sang giáo viên chấm.'],
    ['AI_QUOTA_EXCEEDED', 'Đã hết lượt chấm AI tự động. Bài đã được chuyển sang giáo viên chấm.'],
  ]) {
    const row = submission('WRITING', 'WAITING_TEACHER', { teacher_handoff_reason: reason, grading_error: message })
    assert.equal(helpers.isCourseAiGrading(row), true)
    assert.equal(helpers.isCourseTeacherGrading(row), false)
    assert.match(render([row]), /AI đang chấm bài/)
    assert.doesNotMatch(render([row]), /Cần giáo viên chấm/)
  }
})

test('a claimed teacher review describes the active teacher instead of an old AI error', () => {
  const html = render([submission('SPEAKING', 'TEACHER_GRADING', {
    teacher_handoff_reason: 'SPEAKING_AUDIO_REVIEW_REQUIRED', grading_error: 'An old AI failure',
  })])
  assert.match(html, /Giáo viên đang chấm bài nộp/)
  assert.doesNotMatch(html, /An old AI failure|animate-spin/)
})

test('grade completion stops the progress spinner, including a valid zero', () => {
  for (const status of ['AI_GRADED', 'TEACHER_REVIEWED']) {
    const row = submission('WRITING', status, { ai_score: 0, final_score: 0 })
    assert.equal(helpers.isCourseAiGrading(row), false)
    assert.equal(helpers.isCourseTeacherGrading(row), false)
    assert.doesNotMatch(render([row]), /animate-spin|Cần giáo viên chấm/)
  }
})
