// Trình soạn thảo Rich Text dùng chung cho Web Client trên nền tảng react-quill-new (tải động client-only cho Next.js).
'use client'

import { useMemo } from 'react'
import dynamic from 'next/dynamic'
import 'react-quill-new/dist/quill.snow.css'
import { normalizeRichTextValue } from '@/utils/html.utils'

const ReactQuill = dynamic(() => import('react-quill-new'), {
  ssr: false,
  loading: () => (
    <div className="h-[156px] w-full rounded-2xl border border-border bg-surface-subtle/50 animate-pulse" />
  ),
})

interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minHeight?: number
  className?: string
  compact?: boolean
}

const FORMATS = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'color',
  'background',
  'list',
  'align',
  'blockquote',
  'link',
]

export function RichTextEditor({
  value,
  onChange,
  placeholder,
  minHeight = 140,
  className = '',
  compact = false,
}: RichTextEditorProps) {
  const modules = useMemo(
    () => ({
      toolbar: compact
        ? [
            ['bold', 'italic', 'underline', 'strike'],
            [{ color: [] }, { background: [] }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            ['blockquote', 'link'],
            ['clean'],
          ]
        : [
            [{ header: [2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ color: [] }, { background: [] }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ align: [] }],
            ['blockquote', 'link'],
            ['clean'],
          ],
    }),
    [compact],
  )

  return (
    <div
      className={`lingo-quill-editor ${className}`}
      style={{ '--lingo-quill-min-height': `${minHeight}px` } as React.CSSProperties}
    >
      <ReactQuill
        theme="snow"
        value={value}
        onChange={(nextValue) => onChange(normalizeRichTextValue(nextValue))}
        modules={modules}
        formats={FORMATS}
        placeholder={placeholder}
      />
    </div>
  )
}
