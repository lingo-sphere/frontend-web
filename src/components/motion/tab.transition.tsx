// Hệ thống component hiệu ứng chuyển tab dùng chung gồm indicator trượt mượt, fade nội dung và giữ state tab đã mở.
'use client'

import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { TAB_INDICATOR_TRANSITION } from '@/config/motion.config'

interface TabIndicatorProps {
  layoutId: string
  className?: string
}

export function TabIndicator({ layoutId, className }: TabIndicatorProps) {
  return (
    <motion.span
      layoutId={layoutId}
      aria-hidden="true"
      transition={TAB_INDICATOR_TRANSITION}
      className={cn('pointer-events-none absolute inset-0 rounded-xl', className)}
    />
  )
}

interface TabPanelContentProps {
  activeKey: string
  children: ReactNode
  className?: string
}

export function TabPanelContent({
  activeKey,
  children,
  className,
}: TabPanelContentProps) {
  return (
    <div key={activeKey} className={cn('animate-tab-enter min-w-0', className)}>
      {children}
    </div>
  )
}

export interface KeepAliveTabItem<T extends string = string> {
  key: T
  render: () => ReactNode
}

interface KeepAliveTabPanelsProps<T extends string = string> {
  activeKey: T
  panels: readonly KeepAliveTabItem<T>[]
  className?: string
  panelClassName?: string
}

export function KeepAliveTabPanels<T extends string = string>({
  activeKey,
  panels,
  className,
  panelClassName,
}: KeepAliveTabPanelsProps<T>) {
  const [visitedKeys, setVisitedKeys] = useState<T[]>(() => [activeKey])

  if (!visitedKeys.includes(activeKey)) {
    setVisitedKeys([...visitedKeys, activeKey])
  }

  return (
    <div className={cn('min-w-0', className)}>
      {panels.map((panel) => {
        if (!visitedKeys.includes(panel.key)) return null
        const isActive = panel.key === activeKey
        return (
          <div
            key={panel.key}
            role="tabpanel"
            hidden={!isActive}
            aria-hidden={!isActive}
            className={cn(isActive && 'animate-tab-enter', panelClassName)}
          >
            {panel.render()}
          </div>
        )
      })}
    </div>
  )
}

interface FadeInProps {
  children: ReactNode
  className?: string
}

export function FadeIn({ children, className }: FadeInProps) {
  return <div className={cn('animate-fade-in-subtle min-w-0', className)}>{children}</div>
}
