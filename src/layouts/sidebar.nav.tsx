// Component hiển thị danh mục điều hướng thanh bên giữ nguyên cấu trúc DOM để đóng mở mượt mà không giựt khung.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'
import { useLocation, useNavigate } from '@/lib/navigation'
import { useTranslation } from 'react-i18next'
import { useMounted } from '@/hooks/use.mounted'
import { Icon } from '@/components/icon.map'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/tooltip'
import { SidebarBranchedSubmenu } from '@/layouts/sidebar.branched.submenu'
import { TAB_INDICATOR_TRANSITION } from '@/config/motion.config'
import type { NavGroup, NavItem } from '@/config/navigation.config'

interface SidebarNavProps {
  groups: NavGroup[]
  activeItem?: string
  onNavigate: (id: string) => void
  collapsed?: boolean
  mobile?: boolean
}

const routeMap: Record<string, string> = {
  home: '/home',
  courses: '/courses',
  'courses-all': '/courses?tab=all',
  'courses-my': '/courses?tab=my-courses',
  'courses-liked': '/courses?tab=wishlist',
  'placement-test': '/placement-test',
  toeic: '/toeic',
  vocabulary: '/vocabulary',
  mistakes: '/practice/mistakes',
  listening: '/listening',
  speaking: '/speaking',
  reading: '/reading',
  writing: '/writing',
  grammar: '/grammar',
  ipa: '/ipa',
  translate: '/translate',
  leaderboard: '/leaderboard',
  notes: '/notes',
  'public-decks': '/public-decks',
  topics: '/topics',
  progress: '/progress',
  notifications: '/notifications',
  settings: '/settings',
  profile: '/profile',
}

export function SidebarNav({ groups, onNavigate, collapsed = false, mobile = false }: SidebarNavProps) {
  const { i18n } = useTranslation()
  const mounted = useMounted()
  const location = useLocation()
  const navigate = useNavigate()
  const currentPath = location.pathname
  const currentSearch = location.search
  const activeRailLayoutId = mobile ? 'sidebar-active-rail-mobile' : 'sidebar-active-rail-desktop'

  const isVietnamese = mounted ? i18n.language.toLowerCase().startsWith('vi') : true

  const isChildActive = (child: NavItem) => {
    const tabParam = new URLSearchParams(currentSearch).get('tab')
    if (child.id === 'courses-all') {
      return (currentPath === '/courses' || currentPath.startsWith('/courses/')) && (!tabParam || tabParam === 'all')
    }
    if (child.id === 'courses-my') {
      return (currentPath === '/courses' || currentPath.startsWith('/courses/')) && tabParam === 'my-courses'
    }
    if (child.id === 'courses-liked') {
      return (currentPath === '/courses' || currentPath.startsWith('/courses/')) && tabParam === 'wishlist'
    }
    return currentPath === child.path || `${currentPath}${currentSearch}` === child.path
  }

  const isItemActive = (item: NavItem) => {
    if (item.children && item.children.some((c) => isChildActive(c))) {
      return true
    }
    const itemRoute = routeMap[item.id] || item.path
    if (item.id === 'home') {
      return currentPath === '/home' || currentPath === '/'
    }
    if (item.id === 'courses') {
      return currentPath === '/courses' || currentPath.startsWith('/course/') || currentPath.startsWith('/courses/')
    }
    if (item.id === 'vocabulary') {
      return (
        currentPath === '/vocabulary' ||
        currentPath.startsWith('/vocabulary/') ||
        currentPath === '/topics' ||
        currentPath.startsWith('/topics/') ||
        currentPath === '/public-decks' ||
        currentPath.startsWith('/public-decks/')
      )
    }
    if (item.id === 'placement-test' || item.id === 'toeic') {
      return (
        currentPath === '/placement-test' ||
        currentPath.startsWith('/placement-test/') ||
        currentPath === '/toeic' ||
        currentPath.startsWith('/toeic/')
      )
    }
    return currentPath === itemRoute || (itemRoute !== '/' && currentPath.startsWith(`${itemRoute}/`))
  }

  const [expandedItem, setExpandedItem] = useState<string | null>(() => {
    for (const group of groups) {
      for (const item of group.items) {
        if (item.children && (isItemActive(item) || item.children.some((c) => isChildActive(c)))) {
          return item.id
        }
      }
    }
    return null
  })

  const [prevLocationKey, setPrevLocationKey] = useState(`${currentPath}${currentSearch}`)
  if (prevLocationKey !== `${currentPath}${currentSearch}`) {
    setPrevLocationKey(`${currentPath}${currentSearch}`)
    let foundActiveWithChildren: string | null = null
    for (const group of groups) {
      for (const item of group.items) {
        if (item.children && (isItemActive(item) || item.children.some((c) => isChildActive(c)))) {
          foundActiveWithChildren = item.id
          break
        }
      }
      if (foundActiveWithChildren) break
    }
    setExpandedItem(foundActiveWithChildren)
  }

  const toggleExpand = (id: string) => {
    setExpandedItem((prev) => (prev === id ? null : id))
  }

  const labelTransitionClass = collapsed
    ? 'pointer-events-none -translate-x-2 opacity-0 duration-150'
    : 'translate-x-0 opacity-100 duration-200 delay-75'

  return (
    <nav
      aria-label="Primary navigation"
      className="min-h-0 flex-1 space-y-1 overflow-y-auto overflow-x-hidden py-2 scrollbar-none"
    >
      {groups.map((group, groupIdx) => (
        <div key={group.id} className="space-y-1">
          {groupIdx > 0 && (
            <div className="mx-1.5 my-2 border-t border-border" />
          )}

          {(group.titleVi || group.titleEn) && (
            <div
              aria-hidden={collapsed}
              className={`grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                collapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
              }`}
            >
              <div className="min-h-0 overflow-hidden">
                <div
                  suppressHydrationWarning
                  className="whitespace-nowrap px-3 pb-1 pt-1 text-[10.5px] font-extrabold uppercase tracking-wider text-text-tertiary"
                >
                  {isVietnamese ? group.titleVi : group.titleEn}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {group.items.map((item) => {
              const active = isItemActive(item)
              const hasChildren = Boolean(item.children && item.children.length > 0)
              const isExpanded = expandedItem === item.id
              const showSubmenu = isExpanded && !collapsed
              const label = isVietnamese ? item.labelVi : item.labelEn
              const itemRoute = routeMap[item.id] || item.path

              const iconBoxClass = active
                ? hasChildren && !collapsed
                  ? 'bg-primary/10 text-primary'
                  : 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                : 'bg-surface-subtle text-text-secondary group-hover:bg-primary-soft group-hover:text-primary'

              if (!hasChildren) {
                return (
                  <Tooltip key={item.id} open={collapsed ? undefined : false}>
                    <TooltipTrigger asChild>
                      <Link
                        href={itemRoute}
                        prefetch={true}
                        onClick={() => {
                          setExpandedItem(null)
                          onNavigate(item.id)
                        }}
                        aria-label={label}
                        className={`group relative flex h-11 w-full items-center overflow-hidden rounded-2xl text-xs sm:text-[13px] transition-colors duration-200 cursor-pointer ${
                          active ? 'bg-primary-soft' : 'hover:bg-surface-hover'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={activeRailLayoutId}
                            transition={TAB_INDICATOR_TRANSITION}
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                          />
                        )}

                        <span className="flex w-[47px] shrink-0 items-center justify-center">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 ${iconBoxClass}`}
                          >
                            <Icon className="h-[17px] w-[17px]" name={item.icon} size={17} />
                          </span>
                        </span>

                        <div
                          aria-hidden={collapsed}
                          className={`flex min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden pr-2.5 pl-1 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${labelTransitionClass}`}
                        >
                          <span
                            className={`truncate whitespace-nowrap ${
                              active
                                ? 'font-bold text-primary'
                                : 'font-medium text-text-secondary group-hover:text-text-primary'
                            }`}
                            suppressHydrationWarning
                          >
                            {label}
                          </span>

                          {item.badge && (
                            <span className="shrink-0 rounded-full border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                              {item.badge}
                            </span>
                          )}
                        </div>
                      </Link>
                    </TooltipTrigger>
                    {collapsed && (
                      <TooltipContent side="right" sideOffset={10}>
                        {label}
                      </TooltipContent>
                    )}
                  </Tooltip>
                )
              }

              return (
                <div key={item.id} className="space-y-0.5">
                  <Tooltip open={collapsed ? undefined : false}>
                    <TooltipTrigger asChild>
                      <button
                        className={`group relative flex h-11 w-full items-center overflow-hidden rounded-2xl text-xs sm:text-[13px] transition-colors duration-200 cursor-pointer ${
                          active && collapsed ? 'bg-primary-soft' : 'hover:bg-surface-hover'
                        }`}
                        onClick={() => {
                          if (collapsed) {
                            setExpandedItem(null)
                            onNavigate(item.id)
                            navigate(itemRoute)
                            return
                          }
                          toggleExpand(item.id)
                        }}
                        aria-label={label}
                        type="button"
                      >
                        {active && collapsed && (
                          <motion.span
                            layoutId={activeRailLayoutId}
                            transition={TAB_INDICATOR_TRANSITION}
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                          />
                        )}

                        <span className="flex w-[47px] shrink-0 items-center justify-center">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 ${iconBoxClass}`}
                          >
                            <Icon className="h-[17px] w-[17px]" name={item.icon} size={17} />
                          </span>
                        </span>

                        <div
                          aria-hidden={collapsed}
                          className={`flex min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden pr-2.5 pl-1 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] ${labelTransitionClass}`}
                        >
                          <span
                            className={`truncate whitespace-nowrap ${
                              active
                                ? 'font-bold text-primary'
                                : 'font-medium text-text-secondary group-hover:text-text-primary'
                            }`}
                            suppressHydrationWarning
                          >
                            {label}
                          </span>

                          <span className="flex shrink-0 items-center gap-1.5">
                            {item.badge && (
                              <span className="rounded-full border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                                {item.badge}
                              </span>
                            )}
                            <ChevronDown
                              className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isExpanded
                                  ? 'rotate-0 text-primary opacity-100'
                                  : `-rotate-90 ${active ? 'text-primary opacity-90' : 'text-text-tertiary opacity-60'}`
                              }`}
                            />
                          </span>
                        </div>
                      </button>
                    </TooltipTrigger>
                    {collapsed && (
                      <TooltipContent side="right" sideOffset={10}>
                        <span>{label}</span>
                        <span className="ml-1 opacity-75">({item.children?.length})</span>
                      </TooltipContent>
                    )}
                  </Tooltip>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      showSubmenu
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'pointer-events-none grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <SidebarBranchedSubmenu
                        items={item.children!}
                        isChildActive={isChildActive}
                        onNavigate={onNavigate}
                        isExpanded={showSubmenu}
                        isVietnamese={isVietnamese}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}
