/**
 * @file navigation.ts
 * @description Mã nguồn thành phần navigation.ts
 */

'use client'

import { useCallback } from 'react'
import {
  useRouter as useNextRouter,
  useParams as useNextParams,
  useSearchParams as useNextSearchParams,
  usePathname as useNextPathname,
} from 'next/navigation'
import {
  runBypassingNavigationGuard,
  tryInterceptNavigation,
} from '@/lib/navigation.guard'

export function useNavigate() {
  const router = useNextRouter()
  return useCallback(
    (
      to: string | number,
      options?: { replace?: boolean; bypassGuard?: boolean },
    ) => {
      const execute = () => {
        if (typeof to === 'number') {
          if (to === -1) window.history.back()
          else if (to === 1) window.history.forward()
          return
        }
        if (options?.replace) {
          router.replace(to)
        } else {
          router.push(to)
        }
      }

      if (options?.bypassGuard) {
        runBypassingNavigationGuard(execute)
        return
      }

      if (typeof to === 'string' && typeof window !== 'undefined') {
        try {
          const dest = new URL(to, window.location.href)
          const curr = new URL(window.location.href)
          if (
            dest.origin === curr.origin &&
            `${dest.pathname}${dest.search}` === `${curr.pathname}${curr.search}`
          ) {
            execute()
            return
          }
        } catch {
          // Tiếp tục chạy qua guard nếu không phân tích được URL
        }
      }

      tryInterceptNavigation(execute)
    },
    [router],
  )
}

export function useParams<
  T extends Record<string, string | string[] | undefined> = Record<string, string>,
>() {
  return (useNextParams() || {}) as T
}

export function useSearchParams() {
  return useNextSearchParams()
}

export function useLocation() {
  const pathname = useNextPathname()
  const searchParams = useNextSearchParams()
  return {
    pathname: pathname || '/',
    search: searchParams?.toString() ? `?${searchParams.toString()}` : '',
  }
}
