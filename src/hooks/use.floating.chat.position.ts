// Căn khung chat theo icon mở tương ứng, kể cả khi kéo dock hoặc đổi kích thước màn hình.
'use client'

import { useEffect, useState, type CSSProperties, type RefObject } from 'react'

export function useFloatingChatPosition(anchor: RefObject<HTMLDivElement | null>, open: boolean): CSSProperties | undefined {
  const [position, setPosition] = useState<CSSProperties>()

  useEffect(() => {
    if (!open) return
    let frame = 0
    let previous = ''
    const measure = () => {
      const element = anchor.current
      if (element) {
        const rect = element.getBoundingClientRect()
        const bottom = Math.max(16, window.innerHeight - rect.bottom)
        const right = window.innerWidth < 640 ? 16 : Math.max(16, window.innerWidth - rect.left + 12)
        const maxHeight = Math.min(820, Math.max(0, window.innerHeight - bottom - 16))
        const signature = `${bottom}:${right}:${maxHeight}`
        if (signature !== previous) {
          previous = signature
          setPosition({ bottom, right, maxHeight, transitionProperty: 'opacity, transform, width, height' })
        }
      }
      frame = window.requestAnimationFrame(measure)
    }
    measure()
    return () => window.cancelAnimationFrame(frame)
  }, [anchor, open])

  return position
}
