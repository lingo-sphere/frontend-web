// Bộ điều phối chặn điều hướng toàn cục (Sidebar, Header, Link, useNavigate, beforeunload) khi người học đang làm bài luyện tập/thi dở dang.
'use client'

import { useEffect, useRef } from 'react'

export type NavigationGuardHandler = (proceed: () => void) => void
export type NavigationExecutor = (
  url: string,
  options?: { replace?: boolean },
) => void

interface RegisteredGuard {
  id: number
  onAttemptLeave: NavigationGuardHandler
}

export const NAVIGATION_GUARD_INTERCEPTED_EVENT =
  'lingosphere:navigation-guard-intercepted'

const activeGuards: RegisteredGuard[] = []
let nextGuardId = 1
let bypassDepth = 0
let bypassUntilMs = 0
let navigationExecutor: NavigationExecutor | null = null
let captureListenerAttached = false

function isBypassing(): boolean {
  return bypassDepth > 0 || Date.now() < bypassUntilMs
}

export function setNavigationExecutor(executor: NavigationExecutor | null): void {
  navigationExecutor = executor
}

export function runBypassingNavigationGuard<T>(fn: () => T): T {
  bypassDepth += 1
  // Giữ cửa sổ bypass ngắn cho các lời gọi router.push bất đồng bộ ngay sau confirm exit
  bypassUntilMs = Math.max(bypassUntilMs, Date.now() + 120)
  try {
    return fn()
  } finally {
    bypassDepth = Math.max(0, bypassDepth - 1)
  }
}

export function hasActiveNavigationGuard(): boolean {
  return activeGuards.length > 0
}

function executeUrlNavigation(url: string, options?: { replace?: boolean }): void {
  if (navigationExecutor) {
    navigationExecutor(url, options)
    return
  }
  if (typeof window !== 'undefined') {
    if (options?.replace) {
      window.location.replace(url)
    } else {
      window.location.assign(url)
    }
  }
}

export function tryInterceptNavigation(proceed: () => void): boolean {
  if (isBypassing() || activeGuards.length === 0) {
    proceed()
    return false
  }

  const topGuard = activeGuards[activeGuards.length - 1]
  let proceeded = false
  const safeProceed = () => {
    if (proceeded) return
    proceeded = true
    runBypassingNavigationGuard(proceed)
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NAVIGATION_GUARD_INTERCEPTED_EVENT))
  }
  topGuard.onAttemptLeave(safeProceed)
  return true
}

function handleDocumentCaptureClick(event: MouseEvent): void {
  if (isBypassing() || activeGuards.length === 0) return
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }

  const target = event.target as Element | null
  const anchor = target?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!anchor) return

  if (
    (anchor.target && anchor.target !== '_self') ||
    anchor.hasAttribute('download') ||
    anchor.getAttribute('data-bypass-nav-guard') === 'true'
  ) {
    return
  }

  const rawHref = anchor.getAttribute('href') || ''
  if (
    !rawHref ||
    rawHref.startsWith('#') ||
    rawHref.startsWith('mailto:') ||
    rawHref.startsWith('tel:') ||
    rawHref.startsWith('javascript:')
  ) {
    return
  }

  try {
    const dest = new URL(anchor.href, window.location.href)
    const curr = new URL(window.location.href)
    if (dest.origin !== curr.origin) return

    const destKey = `${dest.pathname}${dest.search}`
    const currKey = `${curr.pathname}${curr.search}`
    if (destKey === currKey) return

    const destRelative = `${dest.pathname}${dest.search}${dest.hash}`

    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()

    tryInterceptNavigation(() => {
      executeUrlNavigation(destRelative)
    })
  } catch {
    return
  }
}

function syncCaptureListener(): void {
  if (typeof document === 'undefined') return
  if (activeGuards.length > 0 && !captureListenerAttached) {
    document.addEventListener('click', handleDocumentCaptureClick, true)
    captureListenerAttached = true
  } else if (activeGuards.length === 0 && captureListenerAttached) {
    document.removeEventListener('click', handleDocumentCaptureClick, true)
    captureListenerAttached = false
  }
}

export function registerNavigationGuard(
  onAttemptLeave: NavigationGuardHandler,
): () => void {
  const id = nextGuardId++
  activeGuards.push({ id, onAttemptLeave })
  syncCaptureListener()

  return () => {
    const idx = activeGuards.findIndex((g) => g.id === id)
    if (idx !== -1) {
      activeGuards.splice(idx, 1)
    }
    syncCaptureListener()
  }
}

export interface UseNavigationGuardOptions {
  active: boolean
  onAttemptLeave: NavigationGuardHandler
  /** Bật cảnh báo beforeunload của trình duyệt khi đóng/tải lại tab (mặc định: true). */
  beforeUnload?: boolean
}

export function useNavigationGuard({
  active,
  onAttemptLeave,
  beforeUnload = true,
}: UseNavigationGuardOptions): void {
  const handlerRef = useRef<NavigationGuardHandler>(onAttemptLeave)
  handlerRef.current = onAttemptLeave

  useEffect(() => {
    if (!active) return

    const unregister = registerNavigationGuard((proceed) => {
      handlerRef.current(proceed)
    })

    if (!beforeUnload || typeof window === 'undefined') {
      return unregister
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (isBypassing()) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)

    return () => {
      unregister()
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [active, beforeUnload])
}
