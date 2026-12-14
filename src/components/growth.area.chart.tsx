// Biểu đồ miền SVG trực quan hóa đường tăng trưởng điểm số học tập hỗ trợ đơn dòng và đa dòng.
// Vẽ theo đúng kích thước thật của khung (không co giãn viewBox) nên chữ luôn sắc nét, nhãn không bị tràn.
'use client'

import { useState, useMemo, useCallback, useId, useLayoutEffect, useRef } from 'react'
import { useLanguage } from '@/hooks/use.language'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export interface GrowthChartDataPoint {
  id?: string
  timestamp?: string
  label: string
  value: number
  date?: string
  tag?: string
  tooltipTitle?: string
  tooltipSubtitle?: string
  details?: Array<{ label: string; value: string | number }>
}

export interface GrowthChartSeries {
  id: string
  name: string
  color: string
  data: GrowthChartDataPoint[]
  colorTheme?: 'indigo' | 'emerald' | 'purple' | 'teal'
}

export interface GrowthAreaChartProps {
  data?: GrowthChartDataPoint[]
  series?: GrowthChartSeries[]
  height?: number
  minVal?: number
  maxVal?: number
  targetValue?: number
  targetLabel?: string
  baselineValue?: number
  baselineLabel?: string
  colorTheme?: 'indigo' | 'emerald' | 'purple' | 'teal'
  valueSuffix?: string
  yAxisTicks?: number[]
  emptyMessage?: string
  strokeWidth?: number
}

interface ChartCoordinate {
  x: number
  y: number
  item: GrowthChartDataPoint
  idx: number
  seriesId: string
  seriesName: string
  color: string
}

const THEME_LINE: Record<NonNullable<GrowthAreaChartProps['colorTheme']>, string> = {
  indigo: '#6366F1',
  emerald: '#4F46E5',
  purple: '#A855F7',
  teal: '#2563EB',
}

const PADDING = { left: 44, right: 16, top: 18, bottom: 12 }
const X_LABEL_HEIGHT = 40
const MAX_X_TICKS = 6

function getSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]

    const dx = p2.x - p1.x
    if (dx <= 0.5) {
      d += ` L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
      continue
    }

    const cp1x = p1.x + dx * 0.38
    const cp2x = p2.x - dx * 0.38
    const dy1 = (p2.y - p0.y) * 0.16
    const dy2 = (p3.y - p1.y) * 0.16
    // Kẹp điểm điều khiển trong khoảng hai đầu để đường cong không vọt quá giá trị thật
    const minY = Math.min(p1.y, p2.y)
    const maxY = Math.max(p1.y, p2.y)
    const cp1y = Math.max(minY, Math.min(maxY, p1.y + dy1))
    const cp2y = Math.max(minY, Math.min(maxY, p2.y - dy2))

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }
  return d
}

function getAreaPath(points: { x: number; y: number }[], bottomY: number): string {
  if (points.length === 0) return ''
  const curve = getSmoothCurvePath(points)
  const last = points[points.length - 1]
  const first = points[0]
  return `${curve} L ${last.x.toFixed(1)} ${bottomY.toFixed(1)} L ${first.x.toFixed(1)} ${bottomY.toFixed(1)} Z`
}

/** Tách nhãn dạng "12/12 · Chương 1 · Cuối chương · Lần 1/3" thành dòng phụ (ngày) và dòng chính. */
function splitTickLabel(label: string): { main: string; sub?: string } {
  const parts = label.split(' · ')
  if (parts.length >= 2 && /^\d{1,2}\/\d{1,2}/.test(parts[0])) {
    return { sub: parts[0], main: parts.slice(1).join(' · ') }
  }
  return { main: label }
}

function pickTickIndices(total: number): Set<number> {
  if (total <= MAX_X_TICKS) return new Set(Array.from({ length: total }, (_, i) => i))
  const step = (total - 1) / (MAX_X_TICKS - 1)
  const indices = new Set<number>()
  for (let i = 0; i < MAX_X_TICKS; i++) indices.add(Math.round(i * step))
  return indices
}

export function GrowthAreaChart({
  data,
  series,
  height = 280,
  minVal = 0,
  maxVal,
  targetValue,
  targetLabel,
  baselineValue,
  baselineLabel,
  colorTheme = 'indigo',
  valueSuffix = '',
  yAxisTicks,
  emptyMessage = tUi('Chưa có đủ dữ liệu để vẽ biểu đồ miền'),
  strokeWidth = 2.5,
}: GrowthAreaChartProps) {
  useUiLanguage()
  const { isVietnamese: isVi } = useLanguage()
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null)
  const [lastActiveCoord, setLastActiveCoord] = useState<ChartCoordinate | null>(null)

  // Theo dõi bề rộng thật của khung để vẽ SVG đúng pixel
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => setWidth(Math.round(el.getBoundingClientRect().width))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const lineColor = THEME_LINE[colorTheme]

  const activeSeriesList = useMemo<GrowthChartSeries[]>(() => {
    if (series && series.length > 0) return series.filter((s) => s.data.length > 0)
    if (data && data.length > 0) {
      return [{ id: 'default', name: '', color: lineColor, colorTheme, data }]
    }
    return []
  }, [series, data, lineColor, colorTheme])

  const allPoints = useMemo(() => activeSeriesList.flatMap((s) => s.data), [activeSeriesList])

  const computedMax = useMemo(() => {
    if (typeof maxVal === 'number' && maxVal > 0) return maxVal
    if (allPoints.length === 0) return 100
    const highest = Math.max(...allPoints.map((d) => d.value), targetValue || 0, baselineValue || 0)
    return Math.max(10, Math.ceil((highest * 1.15) / 50) * 50)
  }, [allPoints, maxVal, targetValue, baselineValue])

  const computedMin = useMemo(
    () => Math.min(minVal, ...allPoints.map((d) => d.value), baselineValue || 0),
    [allPoints, minVal, baselineValue],
  )

  const ticks = useMemo(() => {
    if (yAxisTicks && yAxisTicks.length > 0) return yAxisTicks
    const step = (computedMax - computedMin) / 4
    return [0, 1, 2, 3, 4].map((i) => Math.round(computedMin + step * i))
  }, [yAxisTicks, computedMin, computedMax])

  const svgWidth = Math.max(width, 280)
  // Tổng chiều cao (SVG + hàng nhãn trục X) giữ bằng prop height như trước
  const svgHeight = Math.max(140, height - X_LABEL_HEIGHT + PADDING.bottom)
  const plotWidth = svgWidth - PADDING.left - PADDING.right
  const plotHeight = svgHeight - PADDING.top - PADDING.bottom
  const plotBottom = PADDING.top + plotHeight
  // Chừa lề trong để điểm đầu/cuối và nhãn trục X không dính sát mép
  const innerInset = Math.min(36, plotWidth * 0.06)
  const xStart = PADDING.left + innerInset
  const xSpan = plotWidth - innerInset * 2

  const getY = useCallback(
    (val: number) => {
      const range = computedMax - computedMin || 1
      const clamped = Math.max(computedMin, Math.min(computedMax, val))
      return PADDING.top + plotHeight - ((clamped - computedMin) / range) * plotHeight
    },
    [computedMax, computedMin, plotHeight],
  )

  const xAt = useCallback(
    (idx: number, total: number) => (total <= 1 ? xStart + xSpan / 2 : xStart + (idx / (total - 1)) * xSpan),
    [xStart, xSpan],
  )

  const isSingleSeries = activeSeriesList.length === 1

  const timelineKeys = useMemo(() => {
    if (isSingleSeries) return []
    const seen = new Set<string>()
    const list: Array<{ key: string; label: string; sortVal: number }> = []
    activeSeriesList.forEach((s) => {
      s.data.forEach((p) => {
        const key = p.id || (p.date ? `${p.date}__${p.label}` : p.label)
        if (seen.has(key)) return
        seen.add(key)
        const parsed = p.timestamp || p.date ? Date.parse(p.timestamp || p.date!) : NaN
        list.push({ key, label: p.label, sortVal: Number.isNaN(parsed) ? 0 : parsed })
      })
    })
    if (list.some((item) => item.sortVal > 0)) list.sort((a, b) => a.sortVal - b.sortVal)
    return list
  }, [activeSeriesList, isSingleSeries])

  const seriesRenderData = useMemo(() => {
    const timelineX = new Map<string, number>()
    timelineKeys.forEach((item, idx) => timelineX.set(item.key, xAt(idx, timelineKeys.length)))

    return activeSeriesList.map((s) => {
      let lastX = PADDING.left - 1
      const coords: ChartCoordinate[] = s.data.map((item, idx) => {
        let x: number
        if (isSingleSeries) {
          x = xAt(idx, s.data.length)
        } else {
          const key = item.id || (item.date ? `${item.date}__${item.label}` : item.label)
          x = timelineX.get(key) ?? xStart
          if (x <= lastX) x = lastX + 8
          lastX = x
        }
        return { x, y: getY(item.value), item, idx, seriesId: s.id, seriesName: s.name, color: s.color }
      })
      return {
        series: s,
        coords,
        areaPath: coords.length > 1 ? getAreaPath(coords, plotBottom) : '',
        curvePath: coords.length > 0 ? getSmoothCurvePath(coords) : '',
      }
    })
  }, [activeSeriesList, isSingleSeries, timelineKeys, xAt, xStart, getY, plotBottom])

  const allCoords = useMemo(() => seriesRenderData.flatMap((s) => s.coords), [seriesRenderData])

  const xTicks = useMemo(() => {
    if (isSingleSeries) {
      const s = activeSeriesList[0]
      const keep = pickTickIndices(s.data.length)
      return s.data
        .map((p, idx) => ({ key: `${s.id}_tick_${idx}`, label: p.label, x: xAt(idx, s.data.length), idx }))
        .filter((t) => keep.has(t.idx))
    }
    const keep = pickTickIndices(timelineKeys.length)
    return timelineKeys
      .map((item, idx) => ({ key: item.key, label: item.label, x: xAt(idx, timelineKeys.length), idx }))
      .filter((t) => keep.has(t.idx))
  }, [isSingleSeries, activeSeriesList, timelineKeys, xAt])

  if (activeSeriesList.length === 0 || allPoints.length === 0) {
    return (
      <div
        style={{ height }}
        className="flex w-full items-center justify-center rounded-2xl border border-dashed border-border/70 bg-surface-subtle/40 p-6 text-center"
      >
        <p className="text-xs font-medium text-text-secondary">{emptyMessage}</p>
      </div>
    )
  }

  const activeCoord = hoveredPointId
    ? allCoords.find((c) => `${c.seriesId}_${c.idx}` === hoveredPointId) || null
    : null
  const currentCoord = activeCoord || lastActiveCoord
  const lastPointIds = new Set(
    seriesRenderData.map(({ series: s, coords }) => `${s.id}_${coords.length - 1}`),
  )

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (allCoords.length === 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    if (mx < PADDING.left - 8 || mx > PADDING.left + plotWidth + 8) {
      setHoveredPointId(null)
      return
    }
    // Một đường: bắt điểm gần nhất theo trục X để rê chuột mượt; nhiều đường: theo khoảng cách 2D
    let closest = allCoords[0]
    let best = Infinity
    for (const c of allCoords) {
      const dist = isSingleSeries ? Math.abs(c.x - mx) : Math.hypot(c.x - mx, c.y - my)
      if (dist < best) {
        best = dist
        closest = c
      }
    }
    const id = `${closest.seriesId}_${closest.idx}`
    if (id !== hoveredPointId) {
      setHoveredPointId(id)
      setLastActiveCoord(closest)
    }
  }

  const targetY = typeof targetValue === 'number' && targetValue > 0 ? getY(targetValue) : null
  const baselineY = typeof baselineValue === 'number' && baselineValue > 0 ? getY(baselineValue) : null
  const targetColor = '#F59E0B'

  // Tooltip: lật xuống dưới khi điểm ở nửa trên, căn lề khi sát mép
  const tooltipBelow = currentCoord ? currentCoord.y < svgHeight * 0.45 : false
  const tooltipShift = currentCoord
    ? currentCoord.x > svgWidth - 150
      ? '-100%'
      : currentCoord.x < 150
        ? '0%'
        : '-50%'
    : '-50%'

  const passedTarget = (v: number) => typeof targetValue === 'number' && targetValue > 0 && v >= targetValue

  return (
    <div ref={containerRef} className="relative w-full select-none" style={{ minHeight: height }}>
      <style>{`
        @keyframes growth-draw-${uid} { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
        @keyframes growth-fade-${uid} { from { opacity: 0; } to { opacity: 1; } }
        @keyframes growth-pulse-${uid} { 0% { r: 6; opacity: .55; } 100% { r: 16; opacity: 0; } }
      `}</style>

      {width > 0 && (
        <svg
          width={svgWidth}
          height={svgHeight}
          className="block overflow-visible"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoveredPointId(null)}
        >
          <defs>
            {seriesRenderData.map(({ series: s }) => (
              <linearGradient key={s.id} id={`area-${uid}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
                <stop offset="70%" stopColor={s.color} stopOpacity="0.06" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
            <filter id={`glow-${uid}`} x="-10%" y="-30%" width="120%" height="160%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.22" />
            </filter>
          </defs>

          {/* Vùng đạt ngưỡng (từ đường ngưỡng trở lên) */}
          {targetY !== null && (
            <rect
              x={PADDING.left}
              y={PADDING.top}
              width={plotWidth}
              height={Math.max(0, targetY - PADDING.top)}
              rx="10"
              className="fill-emerald-500/[0.05] dark:fill-emerald-400/[0.06]"
            />
          )}

          {/* Lưới ngang + nhãn trục Y */}
          {ticks.map((tickVal, i) => {
            const y = getY(tickVal)
            return (
              <g key={i}>
                <line
                  x1={PADDING.left}
                  y1={y}
                  x2={PADDING.left + plotWidth}
                  y2={y}
                  className={i === 0 ? 'stroke-border' : 'stroke-border/50 dark:stroke-border/30'}
                  strokeWidth="1"
                  strokeDasharray={i === 0 ? undefined : '3 5'}
                />
                <text
                  x={PADDING.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-text-tertiary text-[11px] font-semibold tabular-nums"
                >
                  {tickVal}
                  {valueSuffix}
                </text>
              </g>
            )
          })}

          {baselineY !== null && (
            <line
              x1={PADDING.left}
              y1={baselineY}
              x2={PADDING.left + plotWidth}
              y2={baselineY}
              stroke="#94A3B8"
              strokeWidth="1.25"
              strokeDasharray="5 5"
            />
          )}

          {targetY !== null && (
            <line
              x1={PADDING.left}
              y1={targetY}
              x2={PADDING.left + plotWidth}
              y2={targetY}
              stroke={targetColor}
              strokeWidth="1.5"
              strokeDasharray="6 5"
            />
          )}

          {/* Miền + đường */}
          {seriesRenderData.map(({ series: s, areaPath }) =>
            areaPath ? (
              <path
                key={`area-${s.id}`}
                d={areaPath}
                fill={`url(#area-${uid}-${s.id})`}
                style={{ animation: `growth-fade-${uid} 700ms ease-out both` }}
              />
            ) : null,
          )}

          {/* Đường dóng dọc theo điểm đang rê */}
          {currentCoord && (
            <line
              x1={0}
              y1={PADDING.top}
              x2={0}
              y2={plotBottom}
              stroke={currentCoord.color}
              strokeWidth="1"
              strokeDasharray="3 4"
              style={{
                transform: `translateX(${currentCoord.x}px)`,
                opacity: activeCoord ? 0.55 : 0,
                transition: 'transform 260ms cubic-bezier(.22,1,.36,1), opacity 180ms ease-out',
              }}
            />
          )}

          {seriesRenderData.map(({ series: s, curvePath }) =>
            curvePath ? (
              <path
                key={`curve-${s.id}`}
                d={curvePath}
                fill="none"
                stroke={s.color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={1}
                filter={`url(#glow-${uid})`}
                style={{
                  color: s.color,
                  strokeDasharray: 1,
                  animation: `growth-draw-${uid} 900ms cubic-bezier(.22,1,.36,1) both`,
                }}
              />
            ) : null,
          )}

          {/* Điểm dữ liệu */}
          {seriesRenderData.map(({ series: s, coords }) => (
            <g key={`dots-${s.id}`}>
              {coords.map((c) => {
                const pointId = `${s.id}_${c.idx}`
                const isHovered = hoveredPointId === pointId
                const isLatest = lastPointIds.has(pointId)
                const reached = passedTarget(c.item.value)
                return (
                  <g key={pointId}>
                    {isLatest && !isHovered && (
                      <circle
                        cx={c.x}
                        cy={c.y}
                        r="6"
                        fill={s.color}
                        style={{ animation: `growth-pulse-${uid} 1.8s ease-out infinite` }}
                      />
                    )}
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isHovered ? 12 : 0}
                      fill={s.color}
                      fillOpacity="0.16"
                      style={{ transition: 'r 220ms cubic-bezier(.22,1,.36,1)' }}
                    />
                    <circle
                      cx={c.x}
                      cy={c.y}
                      r={isHovered ? 6 : isLatest ? 5 : 3.75}
                      fill={isHovered || isLatest ? s.color : '#FFFFFF'}
                      stroke={isHovered || isLatest ? '#FFFFFF' : reached ? '#10B981' : s.color}
                      strokeWidth={isHovered || isLatest ? 2.5 : 2}
                      className="dark:[fill:var(--dot-fill)]"
                      style={
                        {
                          '--dot-fill': isHovered || isLatest ? s.color : '#0F172A',
                          transition: 'r 220ms cubic-bezier(.22,1,.36,1), fill 160ms, stroke 160ms',
                          filter: isHovered ? `drop-shadow(0 2px 6px ${s.color}66)` : undefined,
                        } as React.CSSProperties
                      }
                    />
                  </g>
                )
              })}
            </g>
          ))}
        </svg>
      )}

      {/* Nhãn đường ngưỡng / mốc gốc: HTML tự co theo chữ, không bị tràn */}
      {width > 0 && targetY !== null && (
        <div
          className="pointer-events-none absolute right-4 flex -translate-y-1/2 items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 shadow-2xs dark:border-amber-700/60 dark:bg-amber-950/70 dark:text-amber-300"
          style={{ top: targetY }}
        >
          <span className="size-1.5 rounded-full bg-amber-500" />
          {targetValue}
          {valueSuffix} · {targetLabel || tUi('Mục tiêu')}
        </div>
      )}
      {width > 0 && baselineY !== null && (
        <div
          className="pointer-events-none absolute left-14 flex -translate-y-1/2 items-center gap-1 rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[10.5px] font-bold text-slate-600 shadow-2xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          style={{
            top:
              targetY !== null && Math.abs(targetY - baselineY) < 22
                ? baselineY + (baselineY >= targetY ? 14 : -14)
                : baselineY,
          }}
        >
          {baselineValue}
          {valueSuffix} · {baselineLabel || 'Baseline'}
        </div>
      )}

      {/* Nhãn trục X: hai dòng (ngày + nội dung), tự cắt bớt theo bề rộng mỗi cột */}
      {width > 0 && (
        <div className="relative" style={{ height: X_LABEL_HEIGHT }}>
          {xTicks.map((t, i) => {
            const { main, sub } = splitTickLabel(t.label)
            const colWidth = Math.max(70, Math.min(180, xSpan / Math.max(1, xTicks.length - 1) - 8))
            const isActive = currentCoord ? Math.abs(currentCoord.x - t.x) < 4 && Boolean(activeCoord) : false
            const align = xTicks.length > 1 && i === 0 && t.x - colWidth / 2 < 0
              ? 'start'
              : xTicks.length > 1 && i === xTicks.length - 1 && t.x + colWidth / 2 > svgWidth
                ? 'end'
                : 'center'
            return (
              <div
                key={t.key}
                className={`absolute top-1.5 text-center leading-tight transition-colors duration-200 ${
                  align === 'start' ? 'text-left' : align === 'end' ? 'text-right' : 'text-center'
                }`}
                style={{
                  width: colWidth,
                  left: t.x,
                  transform:
                    align === 'start' ? 'translateX(-12px)' : align === 'end' ? 'translateX(calc(-100% + 12px))' : 'translateX(-50%)',
                }}
                title={t.label}
              >
                {sub && (
                  <div
                    className={`text-[10px] font-semibold tabular-nums ${
                      isActive ? 'text-primary' : 'text-text-tertiary'
                    }`}
                  >
                    {sub}
                  </div>
                )}
                <div
                  className={`truncate text-[11px] font-bold ${
                    isActive ? 'text-primary' : 'text-text-secondary'
                  }`}
                >
                  {main}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Tooltip trượt mượt theo điểm */}
      {currentCoord && width > 0 && (
        <div
          className="pointer-events-none absolute left-0 top-0 z-30"
          style={{
            transform: `translate(${currentCoord.x}px, ${currentCoord.y}px)`,
            transition: 'transform 260ms cubic-bezier(.22,1,.36,1)',
          }}
        >
          <div
            style={{
              transform: `translate(${tooltipShift}, ${tooltipBelow ? '16px' : 'calc(-100% - 16px)'}) scale(${activeCoord ? 1 : 0.96})`,
              opacity: activeCoord ? 1 : 0,
              transition: 'opacity 180ms ease-out, transform 260ms cubic-bezier(.22,1,.36,1)',
            }}
            className="min-w-[180px] max-w-[260px] space-y-1.5 rounded-2xl border border-border/80 bg-surface/95 px-3.5 py-2.5 text-left shadow-xl ring-1 ring-black/[0.03] backdrop-blur-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="max-w-[140px] truncate rounded-md px-1.5 py-0.5 text-[10px] font-extrabold uppercase"
                style={{ backgroundColor: `${currentCoord.color}1F`, color: currentCoord.color }}
              >
                {currentCoord.seriesName || currentCoord.item.tag || splitTickLabel(currentCoord.item.label).main}
              </span>
              {(currentCoord.item.date || splitTickLabel(currentCoord.item.label).sub) && (
                <span className="shrink-0 text-[10px] font-medium text-text-tertiary">
                  {currentCoord.item.date || splitTickLabel(currentCoord.item.label).sub}
                </span>
              )}
            </div>

            <div className="line-clamp-2 text-xs font-bold text-text-primary">
              {currentCoord.item.tooltipTitle || splitTickLabel(currentCoord.item.label).main}
            </div>

            {currentCoord.item.tooltipSubtitle && (
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-text-secondary">
                <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: currentCoord.color }} />
                <span className="truncate">{currentCoord.item.tooltipSubtitle}</span>
              </div>
            )}

            <div className="flex items-end justify-between gap-3">
              <span className="text-xl font-black tabular-nums leading-none" style={{ color: currentCoord.color }}>
                {currentCoord.item.value}
                {valueSuffix}
              </span>
              {typeof targetValue === 'number' && targetValue > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                    passedTarget(currentCoord.item.value)
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {passedTarget(currentCoord.item.value) ? '✓ ' : ''}
                  {currentCoord.item.value - targetValue >= 0 ? '+' : ''}
                  {Math.round((currentCoord.item.value - targetValue) * 10) / 10}
                  {valueSuffix} {isVi ? 'so với ngưỡng' : 'vs threshold'}
                </span>
              )}
            </div>

            {currentCoord.item.details && currentCoord.item.details.length > 0 && (
              <div className="space-y-1 border-t border-border/50 pt-1.5">
                {currentCoord.item.details.map((det, dIdx) => (
                  <div key={dIdx} className="flex items-center justify-between gap-3 text-[10px] text-text-secondary">
                    <span className="shrink-0">{det.label}:</span>
                    <span className="max-w-[150px] truncate text-right font-bold text-text-primary">{det.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
