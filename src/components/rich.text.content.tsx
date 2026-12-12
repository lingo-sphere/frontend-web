// Component hiển thị nội dung Rich Text HTML đã làm sạch an toàn cho học viên Web.
'use client'

import { useMemo } from 'react'
import { hasHtmlMarkup, sanitizeRichTextHtml } from '@/utils/html.utils'
import { cn } from '@/lib/utils'

interface RichTextContentProps {
  html?: string | null
  className?: string
}

export function RichTextContent({ html, className }: RichTextContentProps) {
  const trimmed = html?.trim() ?? ''
  const isHtml = hasHtmlMarkup(trimmed)
  const safeHtml = useMemo(
    () => (isHtml ? sanitizeRichTextHtml(trimmed) : ''),
    [isHtml, trimmed],
  )

  if (!trimmed) return null

  if (!isHtml) {
    return (
      <p className={cn('whitespace-pre-line leading-relaxed', className)}>
        {trimmed}
      </p>
    )
  }

  return (
    <div
      className={cn('lingo-rich-text', className)}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  )
}
