export function RadarIllustration({ scanning = false }: { scanning?: boolean }) {
  return (
    <svg viewBox="0 0 420 330" className="h-full w-full" role="img" aria-label="SEO 页面扫描雷达示意图">
      <defs>
        <linearGradient id="radar-surface" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="hsl(var(--primary) / 0.18)" />
          <stop offset="1" stopColor="hsl(var(--accent) / 0.04)" />
        </linearGradient>
        <linearGradient id="radar-sweep" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="hsl(var(--primary) / 0.5)" />
          <stop offset="1" stopColor="hsl(var(--primary) / 0)" />
        </linearGradient>
      </defs>
      <ellipse cx="210" cy="263" rx="145" ry="25" fill="hsl(var(--foreground) / 0.06)" />
      <g transform="translate(210 176) rotate(-8)">
        <ellipse cx="0" cy="35" rx="132" ry="99" fill="url(#radar-surface)" stroke="hsl(var(--border)" />
        <ellipse cx="0" cy="20" rx="132" ry="99" fill="hsl(var(--surface))" stroke="hsl(var(--border)" />
        <ellipse cx="0" cy="6" rx="96" ry="70" fill="none" stroke="hsl(var(--border)" strokeDasharray="4 5" />
        <ellipse cx="0" cy="6" rx="57" ry="42" fill="none" stroke="hsl(var(--border)" strokeDasharray="4 5" />
        <path d="M-126 6h252M0-88v188" stroke="hsl(var(--border)" strokeDasharray="4 5" />
        <path d="M-126 6 0-88l126 94Z" fill="url(#radar-sweep)" className={scanning ? 'animate-pulse-soft' : undefined} />
        <circle cx="-66" cy="20" r="7" fill="hsl(var(--success))" />
        <circle cx="34" cy="-28" r="7" fill="hsl(var(--warning))" />
        <circle cx="74" cy="38" r="7" fill="hsl(var(--accent))" />
        <circle cx="-28" cy="45" r="5" fill="hsl(var(--primary))" />
        <circle cx="0" cy="6" r="4" fill="hsl(var(--primary-foreground))" />
      </g>
      <g className={scanning ? 'animate-scan-line' : undefined}>
        <rect x="52" y="151" width="316" height="2" rx="1" fill="hsl(var(--primary) / 0.3)" />
      </g>
      <g transform="translate(318 58)">
        <rect width="68" height="54" rx="12" fill="hsl(var(--surface))" stroke="hsl(var(--border))" />
        <rect x="14" y="31" width="10" height="12" rx="3" fill="hsl(var(--primary) / 0.35)" />
        <rect x="29" y="21" width="10" height="22" rx="3" fill="hsl(var(--primary) / 0.6)" />
        <rect x="44" y="12" width="10" height="31" rx="3" fill="hsl(var(--primary))" />
      </g>
      <g transform="translate(34 83)">
        <rect width="74" height="34" rx="17" fill="hsl(var(--surface))" stroke="hsl(var(--border))" />
        <circle cx="18" cy="17" r="5" fill="hsl(var(--success))" />
        <rect x="30" y="13" width="31" height="8" rx="4" fill="hsl(var(--border))" />
      </g>
    </svg>
  )
}
