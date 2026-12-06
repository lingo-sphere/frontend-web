// Hằng số thời lượng, đường cong easing và cấu hình chuyển động thống nhất toàn bộ Web Client.
import type { Transition } from 'motion/react'

export const MOTION_DURATION = {
  instant: 0.12,
  tabContent: 0.16,
  pageEnter: 0.19,
  tabIndicator: 0.22,
} as const

export const MOTION_EASE = {
  smoothOut: [0.22, 1, 0.36, 1] as const,
}

export const TAB_INDICATOR_TRANSITION: Transition = {
  type: 'spring',
  stiffness: 520,
  damping: 38,
  mass: 0.7,
}

export const SUBTLE_FADE_TRANSITION: Transition = {
  duration: MOTION_DURATION.tabContent,
  ease: MOTION_EASE.smoothOut,
}
