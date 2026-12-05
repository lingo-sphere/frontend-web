// Thanh điều hướng bên dành cho học viên hỗ trợ thu gọn mượt mà theo phong cách hiện đại.
'use client'

import Image from 'next/image'
import { useTranslation } from 'react-i18next'
import { PanelLeftClose } from 'lucide-react'
import { useNavigate } from '@/lib/navigation'
import { useMounted } from '@/hooks/use.mounted'
import { SidebarNav } from '@/layouts/sidebar.nav'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip'
import { NAV_GROUPS } from '@/config/navigation.config'
import { useApp } from '@/contexts/app.context'

interface SidebarProps {
  mobile?: boolean
}

export function Sidebar({ mobile = false }: SidebarProps) {
  const { t, i18n } = useTranslation()
  const mounted = useMounted()
  const navigate = useNavigate()
  const { sidebarCollapsed, toggleSidebarCollapsed, setMobileSidebarOpen } = useApp()

  const isVietnamese = mounted ? i18n.language === 'vi' : true
  const isCollapsed = sidebarCollapsed && !mobile

  const handleNavigate = () => {
    setMobileSidebarOpen(false)
  }

  const sidebarWidth = isCollapsed ? 'w-[72px]' : 'w-[252px]'
  const collapseLabel = isCollapsed
    ? isVietnamese
      ? 'Mở rộng menu'
      : 'Expand menu'
    : isVietnamese
      ? 'Thu gọn menu'
      : t('common.collapse')

  const content = (
    <div className="flex h-full flex-col justify-between overflow-hidden select-none">
      <div className="flex min-h-0 flex-1 flex-col">
        <button
          onClick={() => {
            handleNavigate()
            navigate('/home')
          }}
          type="button"
          title={isVietnamese ? 'Về trang Tổng quan' : 'Go to Dashboard'}
          className="group flex w-full shrink-0 items-center overflow-hidden border-b border-border pb-3.5 text-left cursor-pointer"
        >
          <div className="flex w-[47px] shrink-0 items-center justify-center">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-tr from-primary/90 to-primary p-1 shadow-md shadow-primary/25 ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-105 group-hover:shadow-primary/40 dark:ring-white/20">
              <Image
                alt="LingoSphere logo"
                width={28}
                height={28}
                className="h-full w-full rounded-lg object-contain"
                src="/assets/lingosphere-logo.png"
              />
            </div>
          </div>

          <div
            aria-hidden={isCollapsed}
            className={`min-w-0 overflow-hidden whitespace-nowrap pl-1.5 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isCollapsed
                ? 'pointer-events-none -translate-x-2 opacity-0 duration-150'
                : 'translate-x-0 opacity-100 duration-200 delay-75'
            }`}
          >
            <p
              className="truncate text-sm font-extrabold tracking-tight text-text-primary transition-colors duration-200 group-hover:text-primary"
              suppressHydrationWarning
            >
              {t('common.appName')}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-primary" />
              <p
                className="truncate text-[10px] font-bold uppercase tracking-wider text-primary"
                suppressHydrationWarning
              >
                {t('nav.englishLearning')}
              </p>
            </div>
          </div>
        </button>

        <SidebarNav
          groups={NAV_GROUPS}
          onNavigate={handleNavigate}
          collapsed={isCollapsed}
        />
      </div>

      <div className="shrink-0 border-t border-border pt-2">
        {!mobile && (
          <Tooltip open={isCollapsed ? undefined : false}>
            <TooltipTrigger asChild>
              <button
                className="flex h-10 w-full items-center overflow-hidden rounded-xl text-xs font-semibold text-text-secondary transition-colors duration-200 hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                onClick={toggleSidebarCollapsed}
                type="button"
                aria-label={collapseLabel}
              >
                <span className="flex w-[47px] shrink-0 items-center justify-center">
                  <PanelLeftClose
                    className={`h-4 w-4 shrink-0 transition-transform duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isCollapsed ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </span>
                <span
                  aria-hidden={isCollapsed}
                  className={`overflow-hidden whitespace-nowrap pl-1 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isCollapsed
                      ? 'pointer-events-none -translate-x-2 opacity-0 duration-150'
                      : 'translate-x-0 opacity-100 duration-200 delay-75'
                  }`}
                  suppressHydrationWarning
                >
                  {isVietnamese ? 'Thu gọn menu' : t('common.collapse')}
                </span>
              </button>
            </TooltipTrigger>
            {isCollapsed && (
              <TooltipContent side="right" sideOffset={10}>
                {collapseLabel}
              </TooltipContent>
            )}
          </Tooltip>
        )}
      </div>
    </div>
  )

  if (mobile) {
    return <aside className="flex h-full flex-col bg-surface px-3 py-4">{content}</aside>
  }

  return (
    <aside
      aria-label="Desktop sidebar"
      className={`fixed inset-y-0 left-0 z-20 hidden flex-col border-r border-border bg-surface px-3 py-4 transition-[width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] [contain:layout_style] lg:flex ${sidebarWidth}`}
    >
      {content}
    </aside>
  )
}
