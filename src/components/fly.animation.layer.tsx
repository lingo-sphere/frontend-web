// Lớp hiển thị hiệu ứng đường cong parabol 60fps khi khóa học bay vào giỏ hàng hoặc trái tim bay vào mục yêu thích trên header.
'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import Image from 'next/image'
import { Heart, ShoppingCart } from 'lucide-react'
import {
  completeFlyAnimation,
  useFlyAnimationStore,
  type FlyAnimationItem,
} from '@/store/fly.animation.store'

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const inv = 1 - t
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
}

function easeOutBack(t: number): number {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

function FlyingCourseParticle({ item }: { item: FlyAnimationItem }) {
  const nodeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return

    let frameId = 0
    let finished = false
    const startTime = performance.now()
    const liftY = 14
    const launchX = item.startX
    const launchY = item.startY - liftY
    const dx = item.endX - launchX
    const dy = item.endY - launchY
    const distance = Math.hypot(dx, dy)
    const arcLift = Math.min(190, Math.max(54, distance * 0.25))
    const controlX = launchX + dx * 0.42
    const controlY = Math.max(18, Math.min(launchY, item.endY) - arcLift)
    const minScale = Math.max(0.14, 28 / item.startWidth)
    const directionSign = dx >= 0 ? 1 : -1

    const animate = (now: number) => {
      const elapsed = now - startTime
      const rawT = Math.min(1, elapsed / item.durationMs)

      if (rawT <= 0.14) {
        const p = rawT / 0.14
        const easedPop = easeOutBack(p)
        const currentY = item.startY - liftY * p
        const currentScale = 1 + 0.05 * Math.min(easedPop, 1.15)
        const currentRotate = -3.5 * p * directionSign
        node.style.transform = `translate3d(${item.startX}px, ${currentY}px, 0) scale(${currentScale}) rotate(${currentRotate}deg)`
        node.style.opacity = '1'
      } else {
        const flightT = (rawT - 0.14) / 0.86
        const eased = easeInOutCubic(flightT)
        const x = quadBezier(launchX, controlX, item.endX, eased)
        const y = quadBezier(launchY, controlY, item.endY, eased)
        const scale = 1.05 + (minScale - 1.05) * Math.pow(eased, 0.88)
        const rotate = (-3.5 + Math.sin(flightT * Math.PI) * 11) * directionSign
        const opacity = flightT < 0.78 ? 1 : Math.max(0, 1 - (flightT - 0.78) / 0.22)

        node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`
        node.style.opacity = String(opacity)
      }

      if (rawT < 1) {
        frameId = requestAnimationFrame(animate)
      } else if (!finished) {
        finished = true
        completeFlyAnimation(item.id, 'cart')
      }
    }

    frameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [item])

  return (
    <div
      ref={nodeRef}
      style={{
        width: item.startWidth,
        height: item.startHeight,
        marginLeft: -item.startWidth / 2,
        marginTop: -item.startHeight / 2,
        transform: `translate3d(${item.startX}px, ${item.startY}px, 0)`,
        willChange: 'transform, opacity',
      }}
      className="fixed left-0 top-0 overflow-hidden rounded-[18px] border-2 border-[#5b4df2] bg-white dark:bg-zinc-900 shadow-[0_20px_48px_rgba(91,77,242,0.42)] ring-4 ring-[#5b4df2]/20"
    >
      {item.thumbnailUrl ? (
        <Image
          unoptimized
          fill
          sizes="260px"
          src={item.thumbnailUrl}
          alt={item.title || ''}
          className="object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
          <ShoppingCart size={28} />
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/55 via-transparent to-transparent" />

      <div className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#5b4df2] text-white shadow-lg ring-2 ring-white">
        <ShoppingCart size={13} />
      </div>

      {item.title && (
        <div className="absolute inset-x-2 bottom-2">
          <span className="block truncate rounded-lg bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
            {item.title}
          </span>
        </div>
      )}
    </div>
  )
}

const SPARKLE_VECTORS = [
  { tx: -18, ty: -18 },
  { tx: 18, ty: -16 },
  { tx: -16, ty: 14 },
  { tx: 16, ty: 16 },
] as const

function FlyingHeartParticle({ item }: { item: FlyAnimationItem }) {
  const nodeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const node = nodeRef.current
    if (!node) return

    let frameId = 0
    let finished = false
    const startTime = performance.now()
    const liftY = 14
    const launchX = item.startX
    const launchY = item.startY - liftY
    const dx = item.endX - launchX
    const dy = item.endY - launchY
    const distance = Math.hypot(dx, dy)
    const arcLift = Math.min(185, Math.max(58, distance * 0.26))
    const controlX = launchX + dx * 0.34
    const controlY = Math.max(18, Math.min(launchY, item.endY) - arcLift)

    const animate = (now: number) => {
      const elapsed = now - startTime
      const rawT = Math.min(1, elapsed / item.durationMs)

      if (rawT <= 0.18) {
        const p = rawT / 0.18
        const easedPop = easeOutBack(p)
        const currentY = item.startY - liftY * p
        const currentScale = 0.72 + 0.62 * easedPop
        node.style.transform = `translate3d(${item.startX}px, ${currentY}px, 0) scale(${currentScale}) rotate(${-8 * p}deg)`
        node.style.opacity = '1'
      } else {
        const flightT = (rawT - 0.18) / 0.82
        const eased = easeInOutQuad(flightT)
        const x = quadBezier(launchX, controlX, item.endX, eased)
        const y = quadBezier(launchY, controlY, item.endY, eased)
        const scale = 1.34 + (0.56 - 1.34) * eased
        const rotate = Math.sin(flightT * Math.PI * 2) * 14
        const opacity = flightT < 0.82 ? 1 : Math.max(0, 1 - (flightT - 0.82) / 0.18)

        node.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`
        node.style.opacity = String(opacity)
      }

      if (rawT < 1) {
        frameId = requestAnimationFrame(animate)
      } else if (!finished) {
        finished = true
        completeFlyAnimation(item.id, 'wishlist')
      }
    }

    frameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frameId)
    }
  }, [item])

  return (
    <>
      <div
        style={{
          left: item.startX,
          top: item.startY,
        }}
        className="fixed -translate-x-1/2 -translate-y-1/2"
      >
        {SPARKLE_VECTORS.map((vec, idx) => (
          <span
            key={idx}
            style={
              {
                '--fly-sparkle-x': `${vec.tx}px`,
                '--fly-sparkle-y': `${vec.ty}px`,
              } as CSSProperties
            }
            className="animate-fly-heart-sparkle absolute left-0 top-0 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.85)]"
          />
        ))}
      </div>

      <div
        ref={nodeRef}
        style={{
          width: item.startWidth,
          height: item.startHeight,
          marginLeft: -item.startWidth / 2,
          marginTop: -item.startHeight / 2,
          transform: `translate3d(${item.startX}px, ${item.startY}px, 0)`,
          willChange: 'transform, opacity',
        }}
        className="fixed left-0 top-0 flex items-center justify-center rounded-full bg-rose-500/18 backdrop-blur-2xs"
      >
        <Heart
          size={24}
          className="fill-rose-500 text-rose-500 drop-shadow-[0_4px_12px_rgba(244,63,94,0.65)]"
        />
      </div>
    </>
  )
}

export function FlyAnimationLayer() {
  const items = useFlyAnimationStore((state) => state.items)

  if (items.length === 0) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
    >
      {items.map((item) =>
        item.kind === 'cart' ? (
          <FlyingCourseParticle key={item.id} item={item} />
        ) : (
          <FlyingHeartParticle key={item.id} item={item} />
        )
      )}
    </div>
  )
}
