export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <img className="size-10 shrink-0 object-contain" src="./logo.png" alt="JunYue SEO" />
      {!compact && (
        <div>
          <div className="text-base font-semibold tracking-tight">JunYue SEO</div>
          <div className="text-xs text-sidebar-muted">桌面诊断工作台</div>
        </div>
      )}
    </div>
  )
}
