// Lớp xử lý phím tắt bàn phím chạy nền cho các màn hình luyện tập kỹ năng mà không hiển thị bảng hướng dẫn.
'use client'

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useTranslation } from 'react-i18next'
import { Send } from 'lucide-react'
import { Button } from '@/components/button'
import { practiceKeyAction } from '@/features/practice/lib/practice-keyboard'

type Feature =
  'answers' | 'navigate' | 'check' | 'save' | 'submit' | 'record' | 'audio'
const preference = 'practice-keyboard-characters'
const letterPreference = 'practice-keyboard-letters'
const readLetters = () => {
  try {
    return localStorage.getItem(letterPreference) === 'on'
  } catch {
    return false
  }
}
const changed = 'practice-keyboard-preference'
const readPreference = () => {
  try {
    return localStorage.getItem(preference) !== 'off'
  } catch {
    return true
  }
}
const subscribe = (listener: () => void) => {
  window.addEventListener('storage', listener)
  window.addEventListener(changed, listener)
  return () => {
    window.removeEventListener('storage', listener)
    window.removeEventListener(changed, listener)
  }
}
const visible = (node: HTMLElement) =>
  !node.closest('[hidden],[inert],[aria-hidden="true"]') &&
  node.getClientRects().length > 0
const available = (node: HTMLElement) =>
  visible(node) &&
  !node.matches(':disabled,[aria-disabled="true"]') &&
  !node.closest('fieldset:disabled')
const editable = (node: Element) =>
  !!node.closest(
    'input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"],[role="combobox"],[role="slider"],[role="spinbutton"]',
  )

export function PracticeKeyboard({
  children,
  className,
  as: Tag = 'div',
  enterMode = false,
  withinGroup = false,
  headerSlot,
  features,
  ...props
}: {
  children: ReactNode
  className?: string
  as?: 'div' | 'main'
  features?: Feature[]
  enterMode?: boolean
  withinGroup?: boolean
  headerSlot?: ReactNode
  'data-speaking-workspace'?: boolean
}) {
  void features
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith('vi')
  const root = useRef<HTMLElement | null>(null),
    active = useRef<HTMLElement | null>(null)
  const pending = useRef<HTMLElement | null>(null)
  const [navigationNote, setNavigationNote] = useState('')
  const [confirm, setConfirm] = useState(false)
  const characters = useSyncExternalStore(subscribe, readPreference, () => true)
  const letters = useSyncExternalStore(subscribe, readLetters, () => false)
  const actions = (scope: HTMLElement, action: string) =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(`[data-practice-action="${action}"]`),
    ).find(available)

  useEffect(() => {
    const scope = root.current
    if (!scope) return
    const questions = () =>
      Array.from(
        scope.querySelectorAll<HTMLElement>('[data-practice-question]'),
      ).filter(visible)
    const activate = (node: HTMLElement | undefined, focus = false) => {
      if (!node) return
      for (const item of questions())
        item.toggleAttribute('data-keyboard-current', item === node)
      active.current = node
      if (focus) {
        node.focus({ preventScroll: true })
        node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
    const refresh = () => {
      if (!active.current || !scope.contains(active.current))
        activate(questions()[0])
    }
    const track = (event: Event) => {
      if (event.target instanceof Element) {
        const question = event.target.closest<HTMLElement>(
          '[data-practice-question]',
        )
        if (question) {
          setNavigationNote('')
          activate(question)
        }
      }
    }
    refresh()
    const observer = new MutationObserver(() => {
      const hasChanged = active.current && !scope.contains(active.current)
      refresh()
      if (hasChanged) setNavigationNote('')
    })
    observer.observe(scope, { childList: true, subtree: true })
    const onKey = (event: KeyboardEvent) => {
      const target =
        event.target instanceof Element ? event.target : document.body
      if (
        !scope.contains(target) &&
        target !== document.body &&
        target !== document.documentElement
      )
        return
      if (event.defaultPrevented || event.repeat || event.isComposing) return
      const overlay = Array.from(
        document.querySelectorAll<HTMLElement>(
          '[role="dialog"],[role="alertdialog"],[aria-modal="true"],[data-practice-modal]',
        ),
      )
        .filter(visible)
        .at(-1)
      if (overlay) {
        if (event.key === 'Escape' && scope.contains(overlay)) {
          const dismiss = overlay.querySelector<HTMLElement>(
            '[data-practice-dismiss]',
          )
          if (dismiss && available(dismiss)) {
            event.preventDefault()
            dismiss.click()
          }
        }
        return
      }
      const key = practiceKeyAction(
        event,
        editable(target),
        characters,
        letters,
      )
      if (!key || key.action === 'help') return
      if (
        (key.action === 'enter' || key.action === 'play') &&
        !(
          key.action === 'enter' &&
          enterMode &&
          target.closest('[data-practice-option]')
        ) &&
        target.closest(
          'button,a,[role="button"],audio,video,summary,[role="radio"],[role="checkbox"],[role="menuitem"]',
        )
      )
        return
      if (
        target.closest(
          '[role="menu"],[role="listbox"],[role="radiogroup"],[role="tablist"]',
        )
      )
        return
      let control: HTMLElement | undefined
      if (key.action === 'answer') {
        refresh()
        const container = active.current || scope
        const options = Array.from(
          container.querySelectorAll<HTMLElement>('[data-practice-option]'),
        )
        control = /^\d$/.test(key.answer!)
          ? options[Number(key.answer) - 1]
          : options.find(
              (option) =>
                option.dataset.practiceOption?.toUpperCase() === key.answer,
            )
      } else if (key.action === 'enter') {
        if (!enterMode) return
        control = actions(scope, 'check') || actions(scope, 'next')
      } else if (key.action === 'play') {
        const media = target.closest<HTMLElement>('[data-practice-media]')
        if (!media) return
        control = actions(media, 'play')
      } else if (key.action === 'previous' || key.action === 'next') {
        refresh()
        const list = questions(),
          index = list.indexOf(active.current!)
        const adjacent = list[index + (key.action === 'next' ? 1 : -1)]
        if (withinGroup) {
          event.preventDefault()
          if (adjacent) {
            setNavigationNote('')
            activate(adjacent, true)
          } else {
            const next = key.action === 'next'
            const canChangeGroup = actions(
              scope,
              next ? 'next-group' : 'previous-group',
            )
            setNavigationNote(
              vi
                ? next
                  ? canChangeGroup
                    ? 'Đã đến câu cuối nhóm. Nhấn Shift + → để sang nhóm tiếp theo.'
                    : 'Đây là câu cuối của nhóm cuối cùng.'
                  : canChangeGroup
                    ? 'Đây là câu đầu nhóm. Nhấn Shift + ← để về nhóm trước.'
                    : 'Đây là câu đầu của nhóm đầu tiên.'
                : next
                  ? canChangeGroup
                    ? 'Last question in this group. Press Shift + → for the next group.'
                    : 'Last question in the final group.'
                  : canChangeGroup
                    ? 'First question in this group. Press Shift + ← for the previous group.'
                    : 'First question in the first group.',
            )
          }
          return
        }
        control = actions(scope, key.action)
      } else if (
        key.action === 'previous-group' ||
        key.action === 'next-group'
      ) {
        if (!withinGroup) return
        control = actions(scope, key.action)
      } else control = actions(scope, key.action)
      if (key.action === 'submit' && !control) {
        control = actions(scope, 'submit-review')
        if (control) {
          event.preventDefault()
          control.click()
        }
        return
      }
      if (!control || !available(control)) return
      event.preventDefault()
      if (key.action === 'submit') {
        pending.current = control
        setConfirm(true)
        return
      }
      setNavigationNote('')
      control.click()
      if (
        key.action === 'previous' ||
        key.action === 'next' ||
        key.action === 'previous-group' ||
        key.action === 'next-group' ||
        (key.action === 'enter' && control.dataset.practiceAction === 'next')
      )
        requestAnimationFrame(() => {
          if (root.current === scope) activate(questions()[0], true)
        })
      if (key.action === 'answer') {
        control.focus({ preventScroll: true })
        control.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
    scope.addEventListener('focusin', track)
    scope.addEventListener('pointerdown', track)
    document.addEventListener('keydown', onKey)
    return () => {
      observer.disconnect()
      scope.removeEventListener('focusin', track)
      scope.removeEventListener('pointerdown', track)
      document.removeEventListener('keydown', onKey)
    }
  }, [characters, letters, enterMode, withinGroup, vi])

  return (
    <Tag
      ref={(node) => {
        root.current = node
      }}
      className={`${className || ''} [&_[data-practice-option]:focus-visible]:outline-2 [&_[data-practice-option]:focus-visible]:outline-primary [&_[data-practice-option]:focus-visible]:outline-offset-2`}
      {...props}
      data-practice-workspace
    >
      {headerSlot && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5">
          {headerSlot}
        </div>
      )}
      {withinGroup && navigationNote && (
        <p
          role="status"
          aria-live="polite"
          className="text-sm text-text-secondary"
        >
          {navigationNote}
        </p>
      )}
      {children}
      <Dialog.Root
        open={confirm}
        onOpenChange={(open) => {
          setConfirm(open)
          if (!open) pending.current = null
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[10000] bg-slate-950/50 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-[10001] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Send className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <Dialog.Title className="text-lg font-bold text-text-primary">
                  {vi ? 'Nộp bài để chấm?' : 'Submit for grading?'}
                </Dialog.Title>
                <Dialog.Description className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  {vi
                    ? 'Kiểm tra lại câu trả lời trước khi xác nhận. Phím tắt chưa gửi bài.'
                    : 'Review your answers before confirming. The shortcut has not submitted your work.'}
                </Dialog.Description>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <Dialog.Close asChild>
                <Button variant="outline" className="rounded-xl">
                  {vi ? 'Tiếp tục làm' : 'Keep working'}
                </Button>
              </Dialog.Close>
              <Button
                className="rounded-xl"
                onClick={() => {
                  const button = pending.current
                  pending.current = null
                  setConfirm(false)
                  requestAnimationFrame(() => {
                    if (
                      button &&
                      root.current?.contains(button) &&
                      available(button)
                    )
                      button.click()
                  })
                }}
              >
                {vi ? 'Xác nhận nộp bài' : 'Confirm submission'}
              </Button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Tag>
  )
}

export function PracticeOptionKey({ index }: { index: number }) {
  const enabled = useSyncExternalStore(subscribe, readPreference, () => true)
  return enabled && index < 9 ? (
    <kbd
      aria-hidden="true"
      className="ml-auto inline-flex shrink-0 rounded border border-current/25 px-1.5 py-0.5 font-mono text-[11px] opacity-70"
    >
      {index + 1}
    </kbd>
  ) : null
}

export function PracticeRecordKey() {
  const enabled = useSyncExternalStore(subscribe, readPreference, () => true)
  return enabled ? (
    <kbd
      aria-hidden="true"
      className="ml-2 rounded border border-current/25 px-1.5 py-0.5 font-mono text-xs"
    >
      R
    </kbd>
  ) : null
}
