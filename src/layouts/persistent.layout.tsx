// Bố cục bền vững giữ cố định sidebar, header và chỉ áp dụng chuyển trang mượt mà cho vùng nội dung chính.
'use client'

import { Suspense, useEffect, type ReactNode } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Sheet, SheetContent } from '@/components/sheet'
import { Sidebar } from '@/layouts/app.sidebar'
import { UtilityHeader } from '@/layouts/app.header'
import { useAppAction, useAppSidebar } from '@/contexts/app.context'
import { PageTransition } from '@/components/motion/page.transition'
import { FloatingActionsDock } from '@/components/floating.actions.dock'
import { ScrollToTopButton } from '@/components/scroll.to.top.button'
import { GlobalRouteGuard } from '@/components/auth/global.route.guard'
import { GlobalCourseMiniPlayer } from '@/features/courses/components/global.course.mini.player'
import { FlyAnimationLayer } from '@/components/fly.animation.layer'
import {
  NAVIGATION_GUARD_INTERCEPTED_EVENT,
  setNavigationExecutor,
} from '@/lib/navigation.guard'

function FloatingActionsDockContainer() {
  const pathname = usePathname() || '/'
  const searchParams = useSearchParams()
  const readingGrammar =
    pathname.startsWith('/grammar/handbook/') ||
    (pathname === '/grammar' && searchParams.get('view') === 'handbook')
  return <FloatingActionsDock readingMode={readingGrammar} />
}

function PersistentLayoutContent({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const { showAction } = useAppAction()
  const { mobileSidebarOpen, setMobileSidebarOpen, sidebarCollapsed } = useAppSidebar()

  useEffect(() => {
    setNavigationExecutor((url, options) => {
      if (options?.replace) {
        router.replace(url)
      } else {
        router.push(url)
      }
    })
    return () => {
      setNavigationExecutor(null)
    }
  }, [router])

  useEffect(() => {
    const handleGuardIntercepted = () => {
      setMobileSidebarOpen(false)
    }
    window.addEventListener(NAVIGATION_GUARD_INTERCEPTED_EVENT, handleGuardIntercepted)
    return () => {
      window.removeEventListener(NAVIGATION_GUARD_INTERCEPTED_EVENT, handleGuardIntercepted)
    }
  }, [setMobileSidebarOpen])

  useEffect(() => {
    const handleOpenAuth = () => {
      router.push('/login')
    }
    window.addEventListener('lingosphere:open-auth-modal', handleOpenAuth)
    return () => {
      window.removeEventListener('lingosphere:open-auth-modal', handleOpenAuth)
    }
  }, [router])

  const isStandalone =
    pathname === '/' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/verify-email') ||
    /^\/course\/[^/]+\/exam(\/|$)/.test(pathname)

  const sidebarMargin = sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[252px]'

  return (
    <>
      {isStandalone ? (
        <>
          <PageTransition>{children}</PageTransition>
          <ScrollToTopButton />
        </>
      ) : (
        <div className="min-h-screen bg-background text-text-primary">
          <Sidebar />
          <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
            <SheetContent className="w-[min(86vw,320px)] border-border bg-surface p-0" side="left">
              <Sidebar mobile />
            </SheetContent>
          </Sheet>
          <div
            className={`min-h-screen ${sidebarMargin} transition-[margin-left] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)]`}
          >
            <UtilityHeader onAction={showAction} />
            <PageTransition>{children}</PageTransition>
          </div>
          <Suspense fallback={null}>
            <FloatingActionsDockContainer />
          </Suspense>
        </div>
      )}
      <GlobalCourseMiniPlayer />
      <FlyAnimationLayer />
    </>
  )
}

export function PersistentLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <GlobalRouteGuard>
        <PersistentLayoutContent>{children}</PersistentLayoutContent>
      </GlobalRouteGuard>
    </Suspense>
  )
}
