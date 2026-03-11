import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { ProposalStatusBadge } from '~/components/StatusBadge'
import { fetchProposals } from '~/server/proposals'

export const Route = createFileRoute('/proposals/')({
  loader: () => fetchProposals(),
  component: ProposalsPage,
})

function ProposalsPage() {
  const proposals = Route.useLoaderData()

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">المقترحات</h1>
            <p className="mt-1 text-sm text-gray-500">
              إدارة وتتبع جميع المقترحات المقدمة
            </p>
          </div>
          <Link
            to="/rfps"
            className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
          >
            إنشاء مقترح جديد
          </Link>
        </div>

        {proposals.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-16 text-center shadow-sm">
            <p className="text-lg font-medium text-gray-400">
              لا توجد مقترحات بعد
            </p>
            <p className="mt-2 text-sm text-gray-400">
              ابدأ بتصفح طلبات العروض وإنشاء مقترح جديد
            </p>
            <Link
              to="/rfps"
              className="mt-6 inline-block rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
            >
              تصفح طلبات العروض
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    المقترح
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    طلب العرض
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    الحالة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    المالك
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    مرحلة سير العمل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    آخر تحديث
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {proposals.map((proposal) => {
                  const currentStep =
                    proposal.currentStepIndex >= 0 &&
                    proposal.currentStepIndex < proposal.workflowSteps.length
                      ? proposal.workflowSteps[proposal.currentStepIndex]
                      : null
                  const daysLeft = Math.max(
                    0,
                    Math.ceil(
                      (new Date(proposal.sla.dueDate).getTime() - Date.now()) /
                        (1000 * 60 * 60 * 24),
                    ),
                  )

                  return (
                    <tr key={proposal.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-gray-900">
                          {proposal.title}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-500">
                          {proposal.rfpTitle}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <ProposalStatusBadge status={proposal.status} />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {proposal.owner}
                      </td>
                      <td className="px-6 py-4">
                        {currentStep ? (
                          <div>
                            <p className="text-sm text-gray-900">
                              {currentStep.name}
                            </p>
                            <p className="text-xs text-gray-400">
                              {currentStep.assignee}
                            </p>
                          </div>
                        ) : proposal.status === 'approved' ? (
                          <span className="text-sm text-green-600">مكتمل</span>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm text-gray-500">
                            {new Date(proposal.updatedAt).toLocaleDateString('ar-SA')}
                          </p>
                          {proposal.status === 'in_workflow' && (
                            <p
                              className={`text-xs ${daysLeft <= 2 ? 'text-red-500' : 'text-gray-400'}`}
                            >
                              متبقي {daysLeft} يوم
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Link
                          to="/proposal/$proposalId"
                          params={{ proposalId: proposal.id }}
                          className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                        >
                          عرض
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
