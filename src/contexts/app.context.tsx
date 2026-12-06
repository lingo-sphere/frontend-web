// Quản lý tách biệt context giao diện sáng tối, trạng thái thanh bên và thông báo tác vụ nhanh nhằm hạn chế re-render toàn cục.
'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { storage, STORAGE_KEYS } from '@/lib/storage'

export type ThemeMode = 'light' | 'dark'

interface ThemeContextType {
  theme: ThemeMode
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
}

interface SidebarStateContextType {
  sidebarCollapsed: boolean
  mobileSidebarOpen: boolean
}

interface SidebarActionsContextType {
  setSidebarCollapsed: (collapsed: boolean) => void
  toggleSidebarCollapsed: () => void
  setMobileSidebarOpen: (open: boolean) => void
}

interface ActionContextType {
  showAction: (message: string) => void
}

interface AppContextType
  extends ThemeContextType,
    SidebarStateContextType,
    SidebarActionsContextType,
    ActionContextType {
  actionMessage: string
}

const ACTION_EVENT_NAME = 'lingosphere:action-toast'

const applyThemeToDOM = (theme: ThemeMode) => {
  if (typeof window === 'undefined') return
  document.documentElement.dataset.theme = theme
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
    document.documentElement.classList.remove('light')
  } else {
    document.documentElement.classList.add('light')
    document.documentElement.classList.remove('dark')
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#f8fafc' : '#020617')
}

const getInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'light'
  const saved = storage.get<ThemeMode>(STORAGE_KEYS.THEME)
  const theme: ThemeMode = saved === 'dark' ? 'dark' : 'light'
  applyThemeToDOM(theme)
  return theme
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
})

const SidebarStateContext = createContext<SidebarStateContextType>({
  sidebarCollapsed: false,
  mobileSidebarOpen: false,
})

const SidebarActionsContext = createContext<SidebarActionsContextType>({
  setSidebarCollapsed: () => {},
  toggleSidebarCollapsed: () => {},
  setMobileSidebarOpen: () => {},
})

const ActionContext = createContext<ActionContextType>({
  showAction: () => {},
})

export function useAppTheme() {
  return useContext(ThemeContext)
}

export function useAppSidebar() {
  const state = useContext(SidebarStateContext)
  const actions = useContext(SidebarActionsContext)
  return { ...state, ...actions }
}

export function useAppSidebarActions() {
  return useContext(SidebarActionsContext)
}

export function useAppAction() {
  return useContext(ActionContext)
}

export function useApp(): AppContextType {
  const themeCtx = useContext(ThemeContext)
  const sidebarState = useContext(SidebarStateContext)
  const sidebarActions = useContext(SidebarActionsContext)
  const actionCtx = useContext(ActionContext)

  return {
    actionMessage: '',
    ...actionCtx,
    ...themeCtx,
    ...sidebarState,
    ...sidebarActions,
  }
}

function ActionToastBanner() {
  const [message, setMessage] = useState('')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const handleAction = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail
      const nextMessage = detail?.message || ''
      setMessage(nextMessage)
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
      timerRef.current = window.setTimeout(() => {
        setMessage('')
        timerRef.current = null
      }, 2800)
    }

    window.addEventListener(ACTION_EVENT_NAME, handleAction)
    return () => {
      window.removeEventListener(ACTION_EVENT_NAME, handleAction)
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  if (!message) return null

  return (
    <div
      aria-live="polite"
      className="animate-tab-enter fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-border bg-surface px-4 py-3 text-[13px] font-semibold text-text-primary shadow-[var(--shadow-popover)]"
    >
      {message}
    </div>
  )
}

interface AppProviderProps {
  children: ReactNode
}

export function AppProvider({ children }: AppProviderProps) {
  const [theme, setThemeState] = useState<ThemeMode>(getInitialTheme)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    storage.set(STORAGE_KEYS.THEME, nextTheme)
    applyThemeToDOM(nextTheme)
    setThemeState(nextTheme)
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((current) => {
      const next: ThemeMode = current === 'light' ? 'dark' : 'light'
      storage.set(STORAGE_KEYS.THEME, next)
      applyThemeToDOM(next)
      return next
    })
  }, [])

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev)
  }, [])

  useEffect(() => {
    applyThemeToDOM(theme)
  }, [theme])

  const showAction = useCallback((message: string) => {
    if (typeof window === 'undefined') return
    window.dispatchEvent(
      new CustomEvent(ACTION_EVENT_NAME, { detail: { message } })
    )
  }, [])

  const themeValue = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme]
  )

  const sidebarStateValue = useMemo(
    () => ({ sidebarCollapsed, mobileSidebarOpen }),
    [sidebarCollapsed, mobileSidebarOpen]
  )

  const sidebarActionsValue = useMemo(
    () => ({ setSidebarCollapsed, toggleSidebarCollapsed, setMobileSidebarOpen }),
    [toggleSidebarCollapsed]
  )

  const actionValue = useMemo(() => ({ showAction }), [showAction])

  return (
    <ActionContext.Provider value={actionValue}>
      <ThemeContext.Provider value={themeValue}>
        <SidebarActionsContext.Provider value={sidebarActionsValue}>
          <SidebarStateContext.Provider value={sidebarStateValue}>
            {children}
            <ActionToastBanner />
          </SidebarStateContext.Provider>
        </SidebarActionsContext.Provider>
      </ThemeContext.Provider>
    </ActionContext.Provider>
  )
}
