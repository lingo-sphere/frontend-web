// Verify review updates replace an existing review without duplicating React identities or increasing review counts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

function setup(initialReviews, response) {
  let course = { id: 'course', rating: 3, ratingCount: initialReviews.length, reviews: initialReviews }
  const source = fs.readFileSync(path.join(import.meta.dirname, '../src/features/courses/hooks/use.course.reviews.ts'), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const dependencies = {
    'react-i18next': { useTranslation: () => ({ t: key => key, i18n: { language: 'vi' } }) },
    '@/features/courses/services/course.service': { courseService: { createCourseReview: async () => response } },
    '@/store/toast.store': { toast: { success() {}, error(message) { assert.fail(message) } } },
  }
  const exports = {}
  vm.runInNewContext(code, { exports, require(name) { assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`); return dependencies[name] } })
  const hook = exports.useCourseReviews({ course, setCourse: update => { course = update(course) }, isAuthenticated: true, user: { user_id: 'learner' }, isEnrolled: true })
  return { submit: hook.handleAddReview, current: () => course }
}

test('resubmitting an existing review replaces all copies and retains other learners', async () => {
  const other = { id: 'other', author: 'Other learner', rating: 3, content: 'Original' }
  const old = { id: 'existing', author: 'Learner', rating: 2, content: 'Old' }
  const state = setup([old, other, old], { review: { _id: 'existing' }, rating: 4, rating_count: 2 })
  await state.submit(5, 'Updated')
  await state.submit(5, 'Updated again')
  const course = state.current()
  assert.equal(course.reviews.length, 2)
  assert.equal(new Set(course.reviews.map(review => review.id)).size, 2)
  assert.equal(course.reviews[0].id, 'existing')
  assert.equal(course.reviews[0].content, 'Updated again')
  assert.equal(course.reviews[1], other)
  assert.equal(course.rating, 4)
  assert.equal(course.ratingCount, 2)
})

test('a first review is added once and uses the server count', async () => {
  const state = setup([], { review: { _id: 'new' }, rating: 5, rating_count: 1 })
  await state.submit(5, 'First review')
  assert.equal(state.current().reviews.length, 1)
  assert.equal(state.current().reviews[0].id, 'new')
  assert.equal(state.current().ratingCount, 1)
})
