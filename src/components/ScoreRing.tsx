export function ScoreRing({ score, grade, label = 'SEO', compact = false }: { score: number; grade: string; label?: string; compact?: boolean }) {
  return (
    <div
      className={`relative grid shrink-0 place-items-center rounded-full ${compact ? 'size-24' : 'size-32'}`}
      style={{ background: `conic-gradient(hsl(var(--primary)) ${score * 3.6}deg, hsl(var(--surface-soft)) 0deg)` }}
      role="img"
      aria-label={`${label} 评分 ${score} 分，${grade} 级`}
    >
      <div className={`grid place-items-center rounded-full bg-card text-center ${compact ? 'size-20' : 'size-28'}`}>
        <div>
          <div className={`font-semibold tracking-tight ${compact ? 'text-3xl' : 'text-4xl'}`}>{score}</div>
          <div className="mt-1 text-xs text-muted-foreground">{label} · {grade} 级</div>
        </div>
      </div>
    </div>
  )
}
