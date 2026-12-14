// Khung dock nổi chứa các nút tác vụ nhanh, hỗ trợ người dùng kéo thả tùy chỉnh vị trí theo trục dọc.
'use client'

import React, { useState, useRef, useEffect } from 'react'
import { GripHorizontal } from 'lucide-react'
import { ScrollToTopButton } from '@/components/scroll.to.top.button'
import { AiTutorFloatingButton } from '@/features/ai-learning/components/ai.tutor.floating.button'
import { CommunityChatFloatingButton } from '@/features/community/components/community.chat.floating.button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const DEFAULT_BOTTOM_PX = 104
const MIN_BOTTOM_PX = 20
const TOP_SAFE_OFFSET_PX = 76

export function FloatingActionsDock({ readingMode = false }: { readingMode?: boolean }) {
  useUiLanguage()
  const [bottomPx, setBottomPx] = useState(DEFAULT_BOTTOM_PX)
  const [isDragging, setIsDragging] = useState(false)

  const dragStartYRef = useRef(0)
  const dragStartBottomRef = useRef(DEFAULT_BOTTOM_PX)
  const dockRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleResize = () => {
      setBottomPx((prev) => {
        const dockHeight = dockRef.current?.offsetHeight || 180
        const maxBottom = Math.max(MIN_BOTTOM_PX, window.innerHeight - dockHeight - TOP_SAFE_OFFSET_PX)
        return Math.min(prev, maxBottom)
      })
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    dragStartYRef.current = e.clientY
    dragStartBottomRef.current = bottomPx
    setIsDragging(true)
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {}
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    const deltaY = dragStartYRef.current - e.clientY
    const dockHeight = dockRef.current?.offsetHeight || 180
    const maxBottom = Math.max(MIN_BOTTOM_PX, window.innerHeight - dockHeight - TOP_SAFE_OFFSET_PX)
    const nextBottom = Math.max(MIN_BOTTOM_PX, Math.min(maxBottom, dragStartBottomRef.current + deltaY))
    setBottomPx(nextBottom)
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return
    setIsDragging(false)
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}
  }

  return (
    <div
      ref={dockRef}
      style={{ bottom: `${bottomPx}px` }}
      className={`fixed right-6 z-50 [body:has([data-speaking-workspace])_&]:hidden ${readingMode ? 'hidden xl:flex' : 'flex'} flex-col items-center gap-2.5 ${
        isDragging ? 'transition-none select-none' : 'transition-[bottom] duration-200 ease-out'
      }`}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="flex h-5.5 w-9 items-center justify-center rounded-full border border-border/80 bg-surface/95 text-text-tertiary shadow-sm backdrop-blur-md transition-all hover:border-indigo-500/50 hover:text-indigo-600 hover:shadow-md dark:bg-card/95 dark:hover:text-indigo-400 cursor-grab active:cursor-grabbing touch-none select-none"
            aria-label={tUi('Kéo thả để chỉnh vị trí hiển thị')}
          >
            <GripHorizontal className="h-3.5 w-3.5 stroke-[2.2]" />
          </div>
        </TooltipTrigger>
        <TooltipContent side="left" sideOffset={10}>
          <span className="text-xs font-medium">{tUi('Kéo lên/xuống để chỉnh vị trí')}</span>
        </TooltipContent>
      </Tooltip>

      <ScrollToTopButton embedded />
      <AiTutorFloatingButton embedded />
      <CommunityChatFloatingButton embedded />
    </div>
  )
}
