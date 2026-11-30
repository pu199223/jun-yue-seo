import { Check, CircleAlert, Info, OctagonAlert } from 'lucide-react'
import type { IssueSeverity } from '../../shared/types'
import { severityLabels } from '@/lib/format'

const icons = {
  critical: OctagonAlert,
  warning: CircleAlert,
  info: Info,
  passed: Check,
}

export function StatusBadge({ severity }: { severity: IssueSeverity }) {
  const Icon = icons[severity]
  return (
    <span className={`status-pill status-${severity}`}>
      <Icon className="size-3.5" aria-hidden="true" />
      {severityLabels[severity]}
    </span>
  )
}
