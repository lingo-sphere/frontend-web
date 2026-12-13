/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const ts = require('typescript')
const React = require('react')

function load(file, stubs = {}) {
  const code = ts.transpileModule(readFileSync(resolve(__dirname, '../src', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText
  const loaded = { exports: {} }
  new Function('module', 'exports', 'require', code)(loaded, loaded.exports, name => stubs[name] || require(name))
  return loaded.exports
}
const access = load('features/courses/lib/chapter-access.ts')
const { hasGrantedChapterAccess } = access

test('a teacher downgrade preserves chapters the learner already opened', () => {
  const previous = { status: 'IN_PROGRESS', challenge_score: 40, is_passed_by_challenge: false }
  for (const status of ['IN_PROGRESS', 'COMPLETED', 'SKIPPED_BY_CHALLENGE']) {
    assert.equal(hasGrantedChapterAccess({ status }, previous), true)
  }
})

test('the historical unlock survives a reload even when current assessment results now fail', () => {
  const previous = JSON.parse(JSON.stringify({ status: 'IN_PROGRESS', challenge_score: 40,
    next_chapter_unlocked_at: new Date('2026-12-12T10:00:00Z') }))
  assert.equal(hasGrantedChapterAccess({ status: 'LOCKED' }, previous), true)
  assert.equal(hasGrantedChapterAccess(undefined, previous), true)
})

test('access granted to one learner never unlocks another learner with no prior passing result', () => {
  assert.equal(hasGrantedChapterAccess({ status: 'LOCKED' }, { status: 'IN_PROGRESS', challenge_score: 40 }), false)
  assert.equal(hasGrantedChapterAccess(undefined, undefined), false)
  assert.equal(hasGrantedChapterAccess({ status: 'LOCKED' }, { next_chapter_unlocked_at: 'invalid' }), false)
})

function sidebarRows(modulesProgress, lockState) {
  const { CourseSidebarContent } = load('features/courses/components/course.sidebar.content.tsx', {
    react: { ...React, useState: initial => [initial, () => {}] },
    '@/features/courses/lib/chapter-access': access,
    '@/features/courses/components/course.sidebar.chapter.item': { CourseSidebarChapterItem: 'chapter-row' },
    '@/features/courses/components/course.sidebar.final.exam.card': { CourseSidebarFinalExamCard: 'final-exam' },
  })
  const chapters = [1, 2, 3].map(order => ({ id: `chapter-${order}`, order, lessons: [],
    challengeTest: { questionsCount: 10, passingScore: 80 } }))
  const tree = CourseSidebarContent({ chapters, modulesProgress, lockState, expandedChapters: [], currentLesson: null,
    onToggleChapter() {}, onSelectLesson() {}, onToggleLessonComplete() {} })
  const rows = []
  function walk(node) {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) return node.forEach(walk)
    if (node.type === 'chapter-row') rows.push(node.props)
    walk(node.props?.children)
  }
  walk(tree)
  return rows
}

test('the real sidebar leaves chapter 2 open after a downgrade and keeps never-unlocked chapter 3 locked', () => {
  const rows = sidebarRows([
    { module_id: 'chapter-1', order_index: 1, status: 'IN_PROGRESS', challenge_taken: true, challenge_score: 40 },
    { module_id: 'chapter-2', order_index: 2, status: 'IN_PROGRESS' },
    { module_id: 'chapter-3', order_index: 3, status: 'LOCKED' },
  ])
  assert.equal(rows[1].isChapterLocked, false)
  assert.equal(rows[2].isChapterLocked, true)
  assert.equal(rows[0].isPassedChallenge, false)
})

test('preserved academic access does not remove an unrelated study-reminder lock', () => {
  const rows = sidebarRows([{ module_id: 'chapter-2', order_index: 2, status: 'IN_PROGRESS' }],
    { is_locked: true, locked_module_id: 'chapter-2', locked_chapter_order: 2 })
  assert.equal(rows[1].isChapterLocked, false)
  assert.equal(rows[1].isLockedByReminder, true)
})
