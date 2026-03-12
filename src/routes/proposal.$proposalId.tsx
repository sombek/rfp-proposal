import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { MarkdownRenderer } from '~/components/MarkdownRenderer'
import {
  ProposalStatusBadge,
  WorkflowStepStatusBadge,
} from '~/components/StatusBadge'
import { fetchProposalById } from '~/server/proposals'

export const Route = createFileRoute('/proposal/$proposalId')({
  loader: ({ params }) =>
    fetchProposalById({ data: { id: params.proposalId } }),
  component: ProposalDashboard,
})

function ProposalDashboard() {
  const proposal = Route.useLoaderData()

  const daysElapsed = Math.ceil(
    (Date.now() - new Date(proposal.sla.startDate).getTime()) /
      (1000 * 60 * 60 * 24),
  )
  const daysLeft = Math.max(
    0,
    Math.ceil(
      (new Date(proposal.sla.dueDate).getTime() - Date.now()) /
        (1000 * 60 * 60 * 24),
    ),
  )
  const progress =
    proposal.workflowSteps.length > 0
      ? Math.round(
          (proposal.workflowSteps.filter(
            (s) => s.status === 'approved',
          ).length /
            proposal.workflowSteps.length) *
            100,
        )
      : 0

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link
            to="/proposals"
            className="hover:text-primary-600 transition-colors"
          >
            المقترحات
          </Link>
          <span>/</span>
          <span className="text-gray-900">{proposal.title}</span>
        </div>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {proposal.title}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              طلب العرض: {proposal.rfpTitle}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <ProposalStatusBadge status={proposal.status} />
            {proposal.status === 'draft' && (
              <Link
                to="/proposal-draft/$proposalId"
                params={{ proposalId: proposal.id }}
                className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
              >
                تعديل المسودة
              </Link>
            )}
            {proposal.status === 'in_workflow' && (
              <Link
                to="/proposal-workflow/$proposalId"
                params={{ proposalId: proposal.id }}
                className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
              >
                عرض سير العمل
              </Link>
            )}
            {proposal.workflowSteps.length > 0 && (
              <Link
                to="/proposal-gantt/$proposalId"
                params={{ proposalId: proposal.id }}
                className="rounded-lg border border-primary-200 bg-primary-50 px-5 py-2.5 text-sm font-medium text-primary-700 shadow-sm hover:bg-primary-100 transition-colors"
              >
                مخطط جانت
              </Link>
            )}
          </div>
        </div>

        {/* SLA Dashboard */}
        <div className="grid gap-6 sm:grid-cols-4">
          <SlaCard
            title="إجمالي أيام SLA"
            value={`${proposal.sla.totalDays} يوم`}
            icon="📅"
          />
          <SlaCard
            title="الأيام المنقضية"
            value={`${daysElapsed} يوم`}
            icon="⏱️"
          />
          <SlaCard
            title="الأيام المتبقية"
            value={`${daysLeft} يوم`}
            icon="⏳"
            alert={daysLeft <= 2}
          />
          <SlaCard
            title="نسبة الإنجاز"
            value={`${progress}%`}
            icon="📊"
          />
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Proposal Content */}
            {proposal.content && (
              <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                  <h2 className="text-lg font-bold text-gray-900">
                    محتوى المقترح
                  </h2>
                  {proposal.status === 'draft' && (
                    <Link
                      to="/proposal-draft/$proposalId"
                      params={{ proposalId: proposal.id }}
                      className="text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors"
                    >
                      تعديل
                    </Link>
                  )}
                </div>
                <div className="max-h-[500px] overflow-y-auto p-6">
                  <MarkdownRenderer content={proposal.content} />
                </div>
              </div>
            )}

            {/* Workflow Progress */}
            {proposal.workflowSteps.length > 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-gray-900">
                  تقدم سير العمل
                </h2>
                <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-primary-500 transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="space-y-3">
                  {proposal.workflowSteps.map((step, i) => (
                    <div
                      key={step.id}
                      className={`flex items-center justify-between rounded-lg border p-4 ${
                        step.status === 'in_progress'
                          ? 'border-primary-200 bg-primary-50'
                          : 'border-gray-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                            step.status === 'approved'
                              ? 'bg-green-100 text-green-700'
                              : step.status === 'in_progress'
                                ? 'bg-primary-100 text-primary-700'
                                : step.status === 'returned'
                                  ? 'bg-orange-100 text-orange-700'
                                  : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {step.status === 'approved'
                            ? '✓'
                            : step.status === 'returned'
                              ? '↩'
                              : i + 1}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {step.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {step.department} - {step.assignee}
                          </p>
                        </div>
                      </div>
                      <WorkflowStepStatusBadge status={step.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* History */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                سجل التغييرات
              </h2>
              <div className="relative">
                <div className="absolute right-4 top-0 h-full w-0.5 bg-gray-200" />
                <div className="space-y-6">
                  {[...proposal.history].reverse().map((entry) => (
                    <div key={entry.id} className="relative flex gap-4 pr-10">
                      <div className="absolute right-2.5 top-1 h-3 w-3 rounded-full border-2 border-primary-500 bg-white" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900">
                            {entry.action}
                          </p>
                          {entry.department && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                              {entry.department}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm text-gray-500">
                          {entry.details}
                        </p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                          <span>{entry.user}</span>
                          <span>
                            {new Date(entry.timestamp).toLocaleString('ar-SA')}
                          </span>
                        </div>
                        {entry.changes && entry.changes.length > 0 && (
                          <div className="mt-2 rounded-lg bg-gray-50 p-3">
                            {entry.changes.map((change, i) => (
                              <div
                                key={i}
                                className="flex items-center gap-2 text-xs"
                              >
                                <span className="font-medium text-gray-600">
                                  {change.field}:
                                </span>
                                <span className="text-red-500 line-through">
                                  {change.oldValue}
                                </span>
                                <span className="text-green-600">
                                  {change.newValue}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                معلومات المقترح
              </h2>
              <dl className="space-y-4">
                <div>
                  <dt className="text-xs font-medium text-gray-400">المالك</dt>
                  <dd className="mt-0.5 text-sm text-gray-900">
                    {proposal.owner}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-400">
                    تاريخ الإنشاء
                  </dt>
                  <dd className="mt-0.5 text-sm text-gray-900">
                    {new Date(proposal.createdAt).toLocaleString('ar-SA')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-400">
                    آخر تحديث
                  </dt>
                  <dd className="mt-0.5 text-sm text-gray-900">
                    {new Date(proposal.updatedAt).toLocaleString('ar-SA')}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-gray-400">
                    الموعد النهائي SLA
                  </dt>
                  <dd className="mt-0.5 text-sm text-gray-900">
                    {new Date(proposal.sla.dueDate).toLocaleDateString('ar-SA')}
                  </dd>
                </div>
              </dl>
            </div>

            {proposal.riskSummary && proposal.riskSummary.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-900">
                  <span>⚠️</span>
                  ملخص المخاطر
                  <span className="mr-auto rounded-full bg-amber-200 px-2 py-0.5 text-xs font-medium text-amber-800">
                    {proposal.riskSummary.length}
                  </span>
                </h2>
                <div className="space-y-2.5">
                  {proposal.riskSummary.map((risk, i) => (
                    <div key={i} className="rounded-lg bg-white border border-amber-100 p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            risk.severity === 'high'
                              ? 'bg-red-100 text-red-700'
                              : risk.severity === 'medium'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {risk.severity === 'high' ? 'عالي' : risk.severity === 'medium' ? 'متوسط' : 'منخفض'}
                        </span>
                        <p className="text-xs font-bold text-gray-900">{risk.title}</p>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed">{risk.description}</p>
                      <div className="mt-1.5 flex items-start gap-1 rounded bg-blue-50 px-2 py-1.5">
                        <span className="text-[10px] text-blue-500 shrink-0 mt-0.5">💡</span>
                        <p className="text-[11px] text-blue-700 leading-relaxed">{risk.mitigation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                إجراءات سريعة
              </h2>
              <div className="space-y-2">
                {proposal.status === 'draft' && (
                  <Link
                    to="/proposal-draft/$proposalId"
                    params={{ proposalId: proposal.id }}
                    className="block w-full rounded-lg border border-gray-200 px-4 py-2.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    تعديل المسودة
                  </Link>
                )}
                {proposal.status === 'in_workflow' && (
                  <Link
                    to="/proposal-workflow/$proposalId"
                    params={{ proposalId: proposal.id }}
                    className="block w-full rounded-lg border border-gray-200 px-4 py-2.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    عرض سير العمل
                  </Link>
                )}
                <Link
                  to="/rfp/$rfpId"
                  params={{ rfpId: proposal.rfpId }}
                  className="block w-full rounded-lg border border-gray-200 px-4 py-2.5 text-center text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  عرض طلب العرض
                </Link>
                {proposal.workflowSteps.length > 0 && (
                  <Link
                    to="/proposal-gantt/$proposalId"
                    params={{ proposalId: proposal.id }}
                    className="block w-full rounded-lg border border-primary-200 bg-primary-50 px-4 py-2.5 text-center text-sm font-medium text-primary-700 hover:bg-primary-100 transition-colors"
                  >
                    مخطط جانت الزمني
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function SlaCard({
  title,
  value,
  icon,
  alert,
}: {
  title: string
  value: string
  icon: string
  alert?: boolean
}) {
  return (
    <div
      className={`rounded-xl border p-5 ${
        alert
          ? 'border-red-200 bg-red-50'
          : 'border-gray-200 bg-white shadow-sm'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xl">{icon}</span>
        <span className="text-xs font-medium text-gray-500">{title}</span>
      </div>
      <p
        className={`text-2xl font-bold ${alert ? 'text-red-600' : 'text-gray-900'}`}
      >
        {value}
      </p>
    </div>
  )
}
