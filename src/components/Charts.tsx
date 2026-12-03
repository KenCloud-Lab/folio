import { useId } from 'react'

interface ChartPoint {
  label: string
  value: number
  secondaryValue?: number
}

const compact = (value: number): string => {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}m`
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`
  return `${Math.round(value)}`
}

export function LineChart({
  points,
  ariaLabel,
  height = 220,
  valueFormatter = compact,
  showArea = true,
}: {
  points: ChartPoint[]
  ariaLabel: string
  height?: number
  valueFormatter?: (value: number) => string
  showArea?: boolean
}) {
  const uid = useId().replace(/:/g, '')
  const width = 720
  const padding = { top: 22, right: 22, bottom: 38, left: 46 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const max = Math.max(1, ...points.map((point) => point.value))
  const min = 0
  const yFor = (value: number) =>
    padding.top + chartHeight - ((value - min) / (max - min || 1)) * chartHeight
  const xFor = (index: number) =>
    padding.left + (points.length <= 1 ? chartWidth / 2 : (index / (points.length - 1)) * chartWidth)
  const path = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${xFor(index).toFixed(1)} ${yFor(point.value).toFixed(1)}`)
    .join(' ')
  const area = `${path} L ${xFor(points.length - 1).toFixed(1)} ${padding.top + chartHeight} L ${padding.left} ${padding.top + chartHeight} Z`
  const gridValues = [0, 0.33, 0.66, 1].map((ratio) => min + (max - min) * ratio)
  const labelStep = Math.max(1, Math.ceil(points.length / 6))

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
    >
      <title>{ariaLabel}</title>
      {gridValues.map((value, index) => {
        const y = yFor(value)
        return (
          <g key={`grid-${index}`}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={y}
              y2={y}
              stroke="var(--color-border)"
              strokeWidth="1"
              strokeDasharray={index === 0 ? undefined : '3 5'}
            />
            <text x={padding.left - 12} y={y + 4} textAnchor="end" className="chart__axis-label">
              {valueFormatter(value)}
            </text>
          </g>
        )
      })}
      {showArea ? <path d={area} fill={`url(#${uid}-area)`} /> : null}
      <defs>
        <linearGradient id={`${uid}-area`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="var(--color-accent)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((point, index) => (
        <g key={`${point.label}-${index}`}>
          <circle
            cx={xFor(index)}
            cy={yFor(point.value)}
            r="3.2"
            fill="var(--color-surface)"
            stroke="var(--color-accent)"
            strokeWidth="1.8"
          >
            <title>{`${point.label}: ${valueFormatter(point.value)}`}</title>
          </circle>
          {index % labelStep === 0 || index === points.length - 1 ? (
            <text x={xFor(index)} y={height - 12} textAnchor="middle" className="chart__axis-label">
              {point.label}
            </text>
          ) : null}
        </g>
      ))}
    </svg>
  )
}

export function BarChart({
  points,
  ariaLabel,
  height = 230,
  valueFormatter = compact,
  primaryLabel,
  secondaryLabel,
  showSecondary = false,
}: {
  points: ChartPoint[]
  ariaLabel: string
  height?: number
  valueFormatter?: (value: number) => string
  primaryLabel?: string
  secondaryLabel?: string
  showSecondary?: boolean
}) {
  const width = 720
  const padding = { top: 26, right: 22, bottom: 42, left: 50 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const max = Math.max(1, ...points.flatMap((point) => [point.value, point.secondaryValue ?? 0]))
  const yFor = (value: number) => padding.top + chartHeight - (value / max) * chartHeight
  const slot = chartWidth / Math.max(points.length, 1)
  const barWidth = Math.min(26, slot * (showSecondary ? 0.26 : 0.38))
  const gridValues = [0, 0.25, 0.5, 0.75, 1].map((ratio) => max * ratio)

  return (
    <div className="bar-chart">
      {showSecondary && (primaryLabel || secondaryLabel) ? (
        <div className="chart__legend">
          <span><i className="chart__legend-dot chart__legend-dot--primary" />{primaryLabel}</span>
          <span><i className="chart__legend-dot chart__legend-dot--secondary" />{secondaryLabel}</span>
        </div>
      ) : null}
      <svg className="chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={ariaLabel}>
        <title>{ariaLabel}</title>
        {gridValues.map((value, index) => (
          <g key={`bar-grid-${index}`}>
            <line
              x1={padding.left}
              x2={width - padding.right}
              y1={yFor(value)}
              y2={yFor(value)}
              stroke="var(--color-border)"
              strokeWidth="1"
              strokeDasharray={index === 0 ? undefined : '3 5'}
            />
            <text x={padding.left - 12} y={yFor(value) + 4} textAnchor="end" className="chart__axis-label">
              {valueFormatter(value)}
            </text>
          </g>
        ))}
        {points.map((point, index) => {
          const center = padding.left + slot * index + slot / 2
          const primaryX = showSecondary ? center - barWidth - 3 : center - barWidth / 2
          const secondaryX = center + 3
          return (
            <g key={`${point.label}-${index}`}>
              <rect
                x={primaryX}
                y={yFor(point.value)}
                width={barWidth}
                height={Math.max(2, padding.top + chartHeight - yFor(point.value))}
                rx="3"
                fill="var(--color-accent)"
              >
                <title>{`${point.label}: ${valueFormatter(point.value)}`}</title>
              </rect>
              {showSecondary ? (
                <rect
                  x={secondaryX}
                  y={yFor(point.secondaryValue ?? 0)}
                  width={barWidth}
                  height={Math.max(2, padding.top + chartHeight - yFor(point.secondaryValue ?? 0))}
                  rx="3"
                  fill="var(--color-accent-soft)"
                  stroke="var(--color-border-strong)"
                  strokeWidth="1"
                >
                  <title>{`${point.label}: ${valueFormatter(point.secondaryValue ?? 0)}`}</title>
                </rect>
              ) : null}
              <text x={center} y={height - 14} textAnchor="middle" className="chart__axis-label">
                {point.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function Sparkline({
  values,
  width = 112,
  height = 32,
}: {
  values: number[]
  width?: number
  height?: number
}) {
  const uid = useId().replace(/:/g, '')
  if (!values.length) return null
  const max = Math.max(...values, 1)
  const min = Math.min(...values)
  const points = values
    .map((value, index) => {
      const x = (index / Math.max(1, values.length - 1)) * width
      const y = height - 3 - ((value - min) / (max - min || 1)) * (height - 6)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg className="sparkline" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <polyline points={points} fill="none" stroke={`var(--color-accent)`} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <defs>
        <linearGradient id={`${uid}-spark`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.15" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,${height} ${points} ${width},${height}`} fill={`url(#${uid}-spark)`} />
    </svg>
  )
}
