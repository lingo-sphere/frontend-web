// Verify cart selection, checkout payloads and retention of unpurchased courses using the production hooks.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import ts from 'typescript'

function loadHook(file, dependencies, globals = {}) {
  const source = fs.readFileSync(path.join(import.meta.dirname, '..', file), 'utf8')
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText
  const exports = {}
  vm.runInNewContext(code, { exports, ...globals, require(name) { assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`); return dependencies[name] } })
  return exports
}

function stateHarness(initialValues = []) {
  const values = [...initialValues]
  let cursor = 0
  return {
    reset() { cursor = 0 },
    useState(initial) {
      const index = cursor++
      if (!(index in values)) values[index] = initial
      return [values[index], next => { values[index] = typeof next === 'function' ? next(values[index]) : next }]
    },
  }
}

const items = [
  { course_id: 'selected', title: 'Selected course', price: 100, discount_price: 60 },
  { course_id: 'retained', title: 'Retained course', price: 80 },
]

test('cart totals include only selected courses and support select all / clear selection', () => {
  const state = stateHarness()
  const { useCartSelection } = loadHook('src/features/cart/hooks/use.cart.selection.ts', { react: state })
  const Selection = (list = items, user = 'learner') => { state.reset(); return useCartSelection(list, user) }
  let view = Selection()
  assert.equal(view.selectedItems.length, 0)
  assert.equal(view.finalTotal, 0)
  view.toggleItem('selected')
  view = Selection()
  assert.equal(view.selectedItems.length, 1)
  assert.equal(view.selectedItems[0].course_id, 'selected')
  assert.equal(view.originalTotal, 100)
  assert.equal(view.finalTotal, 60)
  assert.equal(view.savings, 40)
  view.toggleAll()
  view = Selection()
  assert.equal(view.allSelected, true)
  assert.equal(view.finalTotal, 140)
  view.toggleAll()
  assert.equal(Selection().selectedItems.length, 0)
});

test('removed cart items and a different account cannot remain in the checkout selection', () => {
  const state = stateHarness()
  const { useCartSelection } = loadHook('src/features/cart/hooks/use.cart.selection.ts', { react: state })
  state.reset()
  useCartSelection(items, 'learner').toggleItem('selected')
  state.reset()
  assert.equal(useCartSelection([items[1]], 'learner').finalTotal, 0)
  state.reset()
  assert.equal(useCartSelection(items, 'different-account').selectedItems.length, 0)
});

test('checkout submits only selected IDs and success removes only those courses from the cart', async () => {
  const order = { order_code: 'test-order', amount: 60 }
  const state = stateHarness(['PAYMENT_QR', false, false, order])
  const effects = [], payloads = [], removed = []
  const { useCourseCheckout } = loadHook('src/features/courses/hooks/use.course.checkout.ts', {
    react: { useState: state.useState, useEffect: effect => effects.push(effect), useRef: value => ({ current: value }), useCallback: callback => callback },
    '@/features/auth/store/auth.store': { useAuthStore: () => ({ user: { user_id: 'learner' }, isAuthenticated: true }) },
    '@/features/cart/services/cart.service': { cartService: { removeFromCart: async id => removed.push(id), clearCart: async () => assert.fail('Must retain unselected courses') } },
    '@/config/query.config': { getQueryClient: () => ({ invalidateQueries() {} }) },
    '@/features/cart/keys/cart.keys': { cartKeys: { all: ['cart'] } },
    '@/features/courses/keys/course.keys': { courseKeys: { all: ['courses'], enrollments: () => ['enrollments'] } },
    '@/features/courses/services/course.service': { courseService: {} },
    '@/features/upgrade/services/subscription.service': { subscriptionService: { createPaymentOrder: async payload => { payloads.push(payload); return order }, getPaymentOrderStatus: async () => ({ status: 'PAID' }) } },
    '@/store/toast.store': { toast: { success() {}, error: assert.fail, warning: assert.fail } },
  }, { setTimeout: () => 0, clearInterval() {} })
  const view = useCourseCheckout({ open: true, courses: [{ id: 'selected', title: 'Selected course', price: 60 }], onOpenChange() {}, isVi: true })
  effects[2]()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(payloads.length, 1)
  assert.equal(JSON.stringify(payloads[0].course_ids), JSON.stringify(['selected']))
  assert.equal(payloads[0].amount, 60)
  await view.handleManualCheck()
  assert.deepEqual(removed, ['selected'])
});
