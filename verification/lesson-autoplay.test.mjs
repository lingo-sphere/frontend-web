// Verify autoplay never navigates from a replayed state updater and cancels stale timers on player lifecycle changes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

function setup(overrides = {}) {
  const slots = [], updates = [], effects = [], timers = new Map()
  let cursor = 0, nextTimer = 1, rendering = false, nextCalls = 0
  let props = { lesson: { id: 'first', title: 'First', videoUrl: '' }, hasNextLesson: true, onNextLesson() { assert.equal(rendering, false, 'Navigation must never run while React processes state'); nextCalls++ }, ...overrides }
  const sameDeps = (a, b) => a?.length === b?.length && a?.every((value, index) => Object.is(value, b[index]))
  const react = {
    useState(initial) {
      const index = cursor++
      slots[index] ??= { value: initial }
      return [slots[index].value, update => updates.push(() => {
        if (typeof update === 'function') { update(slots[index].value); slots[index].value = update(slots[index].value) }
        else slots[index].value = update
      })]
    },
    useRef(initial) { const index = cursor++; slots[index] ??= { current: initial }; return slots[index] },
    useMemo(factory, deps) { const index = cursor++; if (!slots[index] || !sameDeps(slots[index].deps, deps)) slots[index] = { deps, value: factory() }; return slots[index].value },
    useCallback(callback, deps) { return react.useMemo(() => callback, deps) },
    useEffect(create, deps) {
      const index = cursor++
      if (!slots[index] || !sameDeps(slots[index].deps, deps)) effects.push(() => { slots[index]?.cleanup?.(); slots[index] = { deps, cleanup: create() } })
    },
  }
  const dependencies = {
    react,
    '@/features/courses/types/player.types': { isDirectVideoUrl: () => false },
    '@/features/courses/services/course.service': { courseService: {} },
    '@/utils/media.utils': { resolveMediaUrl: value => value },
    '@/lib/posthog': { Analytics: { lessonStarted() {} } },
    '@/features/courses/store/course.mini.player.store': { courseMiniPlayerStore: { getState: () => ({ isOpen: false }) } },
  }
  const source = fs.readFileSync(path.join(import.meta.dirname, '../src/features/courses/hooks/use.lesson.video.player.ts'), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(code, {
    exports, require(name) { assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`); return dependencies[name] },
    setInterval(callback) { const id = nextTimer++; timers.set(id, callback); return id }, clearInterval(id) { timers.delete(id) },
    window: { location: { search: '' }, addEventListener() {}, removeEventListener() {} }, URLSearchParams,
  })
  const render = () => {
    cursor = 0; rendering = true
    try { while (updates.length) updates.shift()(); return exports.useLessonVideoPlayer(props) }
    finally { rendering = false; while (effects.length) effects.shift()() }
  }
  return {
    render,
    tick() { for (const [id, callback] of [...timers]) if (timers.has(id)) callback(); return render() },
    update(nextProps) { props = { ...props, ...nextProps }; return render() },
    unmount() { for (const slot of slots) slot?.cleanup?.() },
    timers, nextCalls: () => nextCalls,
  }
}

test('autoplay counts down five seconds and navigates once outside state updater replay', () => {
  const player = setup()
  player.render().handleEnded()
  let view = player.render()
  assert.equal(view.countdownSeconds, 5)
  for (let second = 1; second <= 5; second++) {
    view = player.tick()
    assert.equal(view.countdownSeconds, 5 - second)
    assert.equal(player.nextCalls(), second === 5 ? 1 : 0)
  }
  assert.equal(view.showEndedScreen, false)
  assert.equal(player.timers.size, 0)
  player.tick()
  assert.equal(player.nextCalls(), 1)
})

test('repeated ended events replace the old timer and cancellation ignores already queued ticks', () => {
  const player = setup()
  let view = player.render()
  view.handleEnded()
  const oldTick = [...player.timers.values()][0]
  view.handleEnded()
  assert.equal(player.timers.size, 1)
  view = player.render()
  view.stopAutoPlayCountdown()
  oldTick()
  for (let i = 0; i < 6; i++) player.tick()
  assert.equal(player.nextCalls(), 0)
})

test('changing lessons or unmounting cancels pending automatic navigation', () => {
  const player = setup()
  player.render().handleEnded()
  player.tick()
  player.update({ lesson: { id: 'second', title: 'Second', videoUrl: '' } })
  assert.equal(player.timers.size, 0)
  player.render().handleEnded()
  player.unmount()
  assert.equal(player.timers.size, 0)
  assert.equal(player.nextCalls(), 0)
})

test('disabling autoplay or reaching the last lesson never advances automatically', () => {
  const player = setup()
  player.render().handleEnded()
  player.render().setAutoPlayNext(false)
  player.render()
  assert.equal(player.timers.size, 0)
  player.render().handleEnded()
  assert.equal(player.timers.size, 0)
  const lastLesson = setup({ hasNextLesson: false })
  lastLesson.render().handleEnded()
  assert.equal(lastLesson.timers.size, 0)
  assert.equal(lastLesson.nextCalls(), 0)
})
