import { useMemo, useState } from 'react'
import type { GoogleTrendSeries } from '../../shared/types'

const lineClasses = ['stroke-primary', 'stroke-accent', 'stroke-info', 'stroke-warning', 'stroke-danger']
const dotClasses = ['fill-primary', 'fill-accent', 'fill-info', 'fill-warning', 'fill-danger']

export function TrendChart({ series }: { series: GoogleTrendSeries[] }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const chart = useMemo(() => {
    const dates = series[0]?.points.map((point) => point.date) ?? []
    const maxValue = Math.max(1, ...series.flatMap((item) => item.points.map((point) => point.value)))
    const width = 760
    const height = 280
    const left = 44
    const right = 18
    const top = 18
    const bottom = 38
    const plotWidth = width - left - right
    const plotHeight = height - top - bottom
    const x = (index: number) => dates.length <= 1 ? left + plotWidth / 2 : left + (index / (dates.length - 1)) * plotWidth
    const y = (value: number) => top + plotHeight - (value / maxValue) * plotHeight
    return { dates, maxValue, width, height, left, right, top, bottom, plotWidth, plotHeight, x, y }
  }, [series])

  if (series.length === 0 || chart.dates.length === 0) return null

  const selected = selectedIndex === null ? null : chart.dates[selectedIndex]
  return (
    <div>
      <div className="flex flex-wrap gap-4 px-2">
        {series.map((item, index) => (
          <div key={item.keyword} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={`h-0.5 w-5 rounded-full ${lineClasses[index % lineClasses.length]}`} />{item.keyword}
          </div>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="mt-3 h-64 w-full overflow-visible"
        role="img"
        aria-label="关键词搜索热度趋势图，横轴为时间，纵轴为 0 到 100 的相对热度"
        onMouseLeave={() => setSelectedIndex(null)}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          const svgX = ((event.clientX - rect.left) / rect.width) * chart.width
          const ratio = Math.max(0, Math.min(1, (svgX - chart.left) / chart.plotWidth))
          setSelectedIndex(Math.round(ratio * (chart.dates.length - 1)))
        }}
      >
        {[0, 1, 2, 3, 4].map((step) => {
          const value = Math.round((chart.maxValue / 4) * (4 - step))
          const y = chart.top + (chart.plotHeight / 4) * step
          return (
            <g key={step}>
              <line x1={chart.left} x2={chart.width - chart.right} y1={y} y2={y} className="stroke-border" strokeDasharray="3 5" />
              <text x={chart.left - 10} y={y + 4} textAnchor="end" className="fill-muted-foreground text-2xs">{value}</text>
            </g>
          )
        })}
        {[0, Math.floor((chart.dates.length - 1) / 2), chart.dates.length - 1].map((index, labelIndex) => (
          <text key={`${chart.dates[index]}-${labelIndex}`} x={chart.x(index)} y={chart.height - 10} textAnchor={labelIndex === 0 ? 'start' : labelIndex === 2 ? 'end' : 'middle'} className="fill-muted-foreground text-2xs">{chart.dates[index]}</text>
        ))}
        {series.map((item, seriesIndex) => {
          const path = item.points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${chart.x(index)} ${chart.y(point.value)}`).join(' ')
          return (
            <g key={item.keyword}>
              <path d={path} fill="none" className={lineClasses[seriesIndex % lineClasses.length]} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              {selectedIndex !== null && item.points[selectedIndex] && <circle cx={chart.x(selectedIndex)} cy={chart.y(item.points[selectedIndex].value)} r="4.5" className={dotClasses[seriesIndex % dotClasses.length]} stroke="hsl(var(--card))" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
            </g>
          )
        })}
        {selectedIndex !== null && <line x1={chart.x(selectedIndex)} x2={chart.x(selectedIndex)} y1={chart.top} y2={chart.height - chart.bottom} className="stroke-muted-foreground/50" strokeDasharray="3 4" />}
      </svg>
      {selected && (
        <div className="mt-2 rounded-lg border border-border bg-surface-soft px-4 py-3 text-xs">
          <div className="font-medium">{selected}</div>
          <div className="mt-2 flex flex-wrap gap-4">{series.map((item) => <span key={item.keyword}>{item.keyword}：<strong>{item.points[selectedIndex ?? 0]?.value ?? '—'}</strong></span>)}</div>
        </div>
      )}
      <p className="mt-3 px-2 text-xs leading-5 text-muted-foreground">热度为 Google Trends 相对指数（0–100），不代表绝对搜索量。移动鼠标可查看每个时间点的数据。</p>
    </div>
  )
}
