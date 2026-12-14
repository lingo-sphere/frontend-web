// Component bảo vệ và kiểm soát quyền truy cập toàn bộ các trang nội bộ của Web Client.
'use client'

import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { authService } from '@/features/auth/services/auth.service'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { API_CONFIG } from '@/config/api.config'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const PUBLIC_EXACT_ROUTES = new Set([
  '/',
  '/login',
  '/verify-email',
  '/about',
  '/privacy',
  '/blog',
])

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_EXACT_ROUTES.has(pathname)) return true
  if (pathname.startsWith('/blog/')) return true
  return false
}

const emptySubscribe = () => () => {}

export function GlobalRouteGuard({ children }: { children: ReactNode }) {
  useUiLanguage()
  const pathname = usePathname() || '/'
  const userRole = useAuthStore((state) => state.user?.role)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isLoading = useAuthStore((state) => state.isLoading)
  const isKickedOut = useAuthStore((state) => state.isKickedOut)
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  )

  useEffect(() => {
    const token = authService.getAccessToken()
    if (token && !storage.cookie.get(STORAGE_KEYS.ACCESS_TOKEN)) {
      storage.cookie.set(STORAGE_KEYS.ACCESS_TOKEN, token, { days: 1 })
    }
  }, [])

  const isPublic = isPublicRoute(pathname)

  useEffect(() => {
    if (!mounted || isPublic || isKickedOut) return

    const isAuthed = isAuthenticated || authService.isAuthenticated()
    if (!isAuthed && !isLoading) {
      const search = typeof window !== 'undefined' ? window.location.search : ''
      const returnUrl = encodeURIComponent(`${pathname}${search}`)
      if (typeof window !== 'undefined') {
        window.location.replace(`/login?returnUrl=${returnUrl}`)
      }
    }
  }, [mounted, isPublic, isAuthenticated, isLoading, pathname, isKickedOut])

  if (isPublic) {
    return <>{children}</>
  }

  if (isKickedOut) {
    return <>{children}</>
  }

  if (!mounted || isLoading || (!isAuthenticated && !authService.isAuthenticated())) {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background text-text-primary">
        <div className="relative flex items-center justify-center mb-5">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-tr from-primary/90 to-primary p-2 shadow-xl shadow-primary/25 ring-4 ring-primary/10 animate-pulse">
            <Image
              src="/assets/lingosphere-logo.png"
              alt="LingoSphere logo"
              width={48}
              height={48}
              priority
              className="h-full w-full rounded-2xl object-contain"
            />
          </div>
          <div className="absolute -inset-3 rounded-3xl border-2 border-primary/30 border-t-primary animate-spin" />
        </div>
        <p className="text-sm font-semibold tracking-wide text-text-primary">LingoSphere Security</p>
        <p className="text-xs text-text-secondary mt-1 animate-pulse">{tUi('Đang xác thực phiên học viên...')}</p>
      </div>
    )
  }

  if (userRole === 'ADMIN') {
    const adminUrl = API_CONFIG.ADMIN_WEB_URL
    if (adminUrl && typeof window !== 'undefined') {
      window.location.replace(adminUrl)
    }
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background text-text-primary p-6 text-center">
        <p className="text-sm font-semibold text-rose-500 mb-2">{tUi('Tài khoản Quản trị viên (ADMIN)')}</p>
        <p className="text-xs text-text-secondary max-w-md">{tUi('Tài khoản quản trị không sử dụng giao diện học viên. Đang chuyển hướng sang Trang Quản Trị...')}</p>
      </div>
    )
  }

  return <>{children}</>
}

