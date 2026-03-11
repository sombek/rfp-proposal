import type { ProposalStatus, WorkflowStepStatus } from '~/lib/types'

const proposalStatusConfig: Record<
  ProposalStatus,
  { label: string; classes: string }
> = {
  draft: {
    label: 'مسودة',
    classes: 'bg-gray-100 text-gray-700 border-gray-200',
  },
  review: {
    label: 'قيد المراجعة',
    classes: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  },
  in_workflow: {
    label: 'في سير العمل',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  approved: {
    label: 'معتمد',
    classes: 'bg-green-50 text-green-700 border-green-200',
  },
  rejected: {
    label: 'مرفوض',
    classes: 'bg-red-50 text-red-700 border-red-200',
  },
  returned: {
    label: 'مُرجع',
    classes: 'bg-orange-50 text-orange-700 border-orange-200',
  },
}

const workflowStepStatusConfig: Record<
  WorkflowStepStatus,
  { label: string; classes: string }
> = {
  pending: {
    label: 'في الانتظار',
    classes: 'bg-gray-100 text-gray-600 border-gray-200',
  },
  in_progress: {
    label: 'قيد التنفيذ',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  approved: {
    label: 'تمت الموافقة',
    classes: 'bg-green-50 text-green-700 border-green-200',
  },
  returned: {
    label: 'مُرجع',
    classes: 'bg-orange-50 text-orange-700 border-orange-200',
  },
  skipped: {
    label: 'تم التخطي',
    classes: 'bg-gray-50 text-gray-500 border-gray-200',
  },
}

export function ProposalStatusBadge({ status }: { status: ProposalStatus }) {
  const config = proposalStatusConfig[status]
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  )
}

export function WorkflowStepStatusBadge({
  status,
}: {
  status: WorkflowStepStatus
}) {
  const config = workflowStepStatusConfig[status]
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${config.classes}`}
    >
      {config.label}
    </span>
  )
}
