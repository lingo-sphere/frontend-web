// Wrapper tạo hiệu ứng chuyển trang mượt mà bằng GPU opacity và translateY cho vùng nội dung chính.
'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

interface PageTransitionProps {
  children: ReactNode
  className?: string
}

export function PageTransition({ children, className }: PageTransitionProps) {
  const pathname = usePathname() || '/'

  return (
    <div key={pathname} className={cn('animate-page-enter min-w-0', className)}>
      {children}
    </div>
  )
}
