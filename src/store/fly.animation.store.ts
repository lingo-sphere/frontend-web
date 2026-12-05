// Quản lý trạng thái pub-sub cho hiệu ứng khóa học bay vào giỏ hàng và trái tim bay vào mục yêu thích trên header.
'use client'

import { useSyncExternalStore } from 'react'

export type FlyAnimationKind = 'cart' | 'wishlist'

export const FLY_TARGET_ATTR = 'data-fly-target'

export const FLY_TARGETS: Record<FlyAnimationKind, string> = {
  cart: 'header-cart',
  wishlist: 'header-wishlist',
}

export interface FlyPoint {
  x: number
  y: number
}

export interface FlyAnimationItem {
  id: string
  kind: FlyAnimationKind
  startX: number
  startY: number
  startWidth: number
  startHeight: number
  endX: number
  endY: number
  thumbnailUrl?: string
  title?: string
  durationMs: number
}

export interface TriggerFlyToCartOptions {
  sourceEl?: Element | null
  fallbackPoint?: FlyPoint
  thumbnailUrl?: string
  title?: string
}

export interface TriggerFlyToWishlistOptions {
  sourceEl?: Element | null
  fallbackPoint?: FlyPoint
}

interface FlyAnimationState {
  items: FlyAnimationItem[]
  cartPulseKey: number
  wishlistPulseKey: number
}

const listeners = new Set<() => void>()

let state: FlyAnimationState = {
  items: [],
  cartPulseKey: 0,
  wishlistPulseKey: 0,
}

function notifyListeners(): void {
  listeners.forEach((listener) => listener())
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function getHeaderTargetPoint(kind: FlyAnimationKind): FlyPoint | null {
  if (typeof document === 'undefined') return null
  const selector = `[${FLY_TARGET_ATTR}="${FLY_TARGETS[kind]}"]`
  const target = document.querySelector(selector)
  if (!target) return null
  const rect = target.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) return null
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  }
}

function pulseTarget(kind: FlyAnimationKind): void {
  if (kind === 'cart') {
    state = { ...state, cartPulseKey: state.cartPulseKey + 1 }
  } else {
    state = { ...state, wishlistPulseKey: state.wishlistPulseKey + 1 }
  }
  notifyListeners()
}

export function triggerFlyToCart(options: TriggerFlyToCartOptions): void {
  if (typeof window === 'undefined') return
  const targetPoint = getHeaderTargetPoint('cart')
  if (!targetPoint) return

  if (prefersReducedMotion()) {
    pulseTarget('cart')
    return
  }

  const rect = options.sourceEl?.getBoundingClientRect()
  const hasRect = Boolean(rect && (rect.width > 0 || rect.height > 0))

  const startX = hasRect && rect
    ? rect.left + rect.width / 2
    : (options.fallbackPoint?.x ?? window.innerWidth / 2)
  const startY = hasRect && rect
    ? rect.top + rect.height / 2
    : (options.fallbackPoint?.y ?? window.innerHeight / 2)

  const rawWidth = hasRect && rect ? rect.width : 160
  const rawHeight = hasRect && rect ? rect.height : 100
  const aspectRatio = rawWidth > 0 && rawHeight > 0 ? rawHeight / rawWidth : 10 / 16
  const startWidth = Math.min(Math.max(rawWidth, 112), 260)
  const startHeight = Math.min(Math.max(Math.round(startWidth * aspectRatio), 68), 166)

  const id = `fly_cart_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const item: FlyAnimationItem = {
    id,
    kind: 'cart',
    startX,
    startY,
    startWidth,
    startHeight,
    endX: targetPoint.x,
    endY: targetPoint.y,
    thumbnailUrl: options.thumbnailUrl,
    title: options.title,
    durationMs: 760,
  }

  state = {
    ...state,
    items: [...state.items, item],
  }
  notifyListeners()
}

export function triggerFlyToWishlist(options: TriggerFlyToWishlistOptions): void {
  if (typeof window === 'undefined') return
  const targetPoint = getHeaderTargetPoint('wishlist')
  if (!targetPoint) return

  if (prefersReducedMotion()) {
    pulseTarget('wishlist')
    return
  }

  const rect = options.sourceEl?.getBoundingClientRect()
  const hasRect = Boolean(rect && (rect.width > 0 || rect.height > 0))

  const startX = hasRect && rect
    ? rect.left + rect.width / 2
    : (options.fallbackPoint?.x ?? window.innerWidth / 2)
  const startY = hasRect && rect
    ? rect.top + rect.height / 2
    : (options.fallbackPoint?.y ?? window.innerHeight / 2)

  const id = `fly_wish_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const item: FlyAnimationItem = {
    id,
    kind: 'wishlist',
    startX,
    startY,
    startWidth: 36,
    startHeight: 36,
    endX: targetPoint.x,
    endY: targetPoint.y,
    durationMs: 740,
  }

  state = {
    ...state,
    items: [...state.items, item],
  }
  notifyListeners()
}

export function completeFlyAnimation(id: string, kind: FlyAnimationKind): void {
  const exists = state.items.some((item) => item.id === id)
  if (!exists) return

  const nextItems = state.items.filter((item) => item.id !== id)
  if (kind === 'cart') {
    state = {
      ...state,
      items: nextItems,
      cartPulseKey: state.cartPulseKey + 1,
    }
  } else {
    state = {
      ...state,
      items: nextItems,
      wishlistPulseKey: state.wishlistPulseKey + 1,
    }
  }
  notifyListeners()
}

export const flyAnimationStore = {
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
  getState: (): FlyAnimationState => state,
  getInitialState: (): FlyAnimationState => state,
}

export function useFlyAnimationStore(): FlyAnimationState
export function useFlyAnimationStore<T>(selector: (state: FlyAnimationState) => T): T
export function useFlyAnimationStore<T>(
  selector?: (state: FlyAnimationState) => T
): T | FlyAnimationState {
  return useSyncExternalStore(
    flyAnimationStore.subscribe,
    () => (selector ? selector(state) : state),
    () => (selector ? selector(state) : state)
  )
}
