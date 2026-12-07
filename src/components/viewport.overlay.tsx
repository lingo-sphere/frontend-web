// Đưa lớp phủ ra body để căn theo màn hình, không bị transform của bố cục trang ảnh hưởng.
'use client'

import { useSyncExternalStore, type HTMLAttributes } from 'react'
import { createPortal } from 'react-dom'

const subscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

export function ViewportOverlay(props: HTMLAttributes<HTMLDivElement>) {
  const mounted = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)

  return mounted ? createPortal(<div {...props} />, document.body) : null
}
