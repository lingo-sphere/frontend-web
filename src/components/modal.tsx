// Component giao diện Modal nền tảng cho học viên LingoSphere.

import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/button'
import { ViewportOverlay } from '@/components/viewport.overlay'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  zIndexClassName?: string
}

const sizeClasses = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
}

export function Modal({ open, onClose, title, children, footer, size = 'md', zIndexClassName }: ModalProps) {

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose()
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [open, onClose])

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  if (!open) return null

  return (
    <ViewportOverlay
      aria-modal="true"
      className={`fixed inset-0 ${zIndexClassName || 'z-[150]'} flex items-center justify-center`}
      role="dialog"
    >

      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${sizeClasses[size]} mx-4 rounded-2xl border border-border bg-surface shadow-[var(--shadow-popover)]`}
      >

        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-[16px] font-bold text-text-primary">{title}</h2>
          <Button
            aria-label="Close modal"
            className="h-auto w-auto p-1.5 rounded-lg text-text-tertiary hover:bg-surface-hover hover:text-text-primary"
            onClick={onClose}
            variant="ghost"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="px-6 py-4">
          {children}
        </div>

        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </ViewportOverlay>
  )
}
