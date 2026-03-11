import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { ProposalStatusBadge } from '~/components/StatusBadge'
import { fetchProposals } from '~/server/proposals'
import { fetchRfps } from '~/server/rfps'

export const Route = createFileRoute('/dashboard')({
  loader: async () => {
    const [proposals, rfps] = await Promise.all([
      fetchProposals(),
      fetchRfps(),
    ])
    return { proposals, rfps }
  },
  component: Dashboard,
})

function Dashboard() {
  const { proposals, rfps } = Route.useLoaderData()

  const openRfps = rfps.filter((r) => r.status === 'open')
  const activeProposals = proposals.filter(
    (p) => p.status !== 'approved' && p.status !== 'rejected',
  )
  const approvedProposals = proposals.filter((p) => p.status === 'approved')
  const inWorkflow = proposals.filter((p) => p.status === 'in_workflow')

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم</h1>
          <p className="mt-1 text-sm text-gray-500">
            نظرة عامة على طلبات العروض والمقترحات
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="طلبات العروض المفتوحة"
            value={openRfps.length}
            icon="📋"
            color="blue"
          />
          <StatCard
            title="المقترحات النشطة"
            value={activeProposals.length}
            icon="📝"
            color="yellow"
          />
          <StatCard
            title="في سير العمل"
            value={inWorkflow.length}
            icon="🔄"
            color="purple"
          />
          <StatCard
            title="المقترحات المعتمدة"
            value={approvedProposals.length}
            icon="✅"
            color="green"
          />
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                أحدث طلبات العروض
              </h2>
              <Link
                to="/rfps"
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                عرض الكل
              </Link>
            </div>
            <div className="space-y-3">
              {openRfps.slice(0, 4).map((rfp) => (
                <Link
                  key={rfp.id}
                  to="/rfp/$rfpId"
                  params={{ rfpId: rfp.id }}
                  className="block rounded-lg border border-gray-100 p-4 transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{rfp.title}</p>
                      <p className="mt-1 text-sm text-gray-500">{rfp.entity}</p>
                    </div>
                    <span className="rounded-full bg-green-50 border border-green-200 px-2.5 py-0.5 text-xs font-medium text-green-700">
                      مفتوح
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-4 text-xs text-gray-400">
                    <span>الميزانية: {rfp.budget}</span>
                    <span>الموعد النهائي: {new Date(rfp.deadline).toLocaleDateString('ar-SA')}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-gray-900">
                المقترحات الأخيرة
              </h2>
              <Link
                to="/proposals"
                className="text-sm text-primary-600 hover:text-primary-700 font-medium"
              >
                عرض الكل
              </Link>
            </div>
            <div className="space-y-3">
              {proposals.slice(0, 4).map((proposal) => (
                <Link
                  key={proposal.id}
                  to="/proposal/$proposalId"
                  params={{ proposalId: proposal.id }}
                  className="block rounded-lg border border-gray-100 p-4 transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-gray-900">
                        {proposal.title}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {proposal.owner}
                      </p>
                    </div>
                    <ProposalStatusBadge status={proposal.status} />
                  </div>
                  <div className="mt-2 text-xs text-gray-400">
                    آخر تحديث:{' '}
                    {new Date(proposal.updatedAt).toLocaleDateString('ar-SA')}
                  </div>
                </Link>
              ))}
              {proposals.length === 0 && (
                <p className="py-8 text-center text-sm text-gray-400">
                  لا توجد مقترحات بعد
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string
  value: number
  icon: string
  color: 'blue' | 'yellow' | 'green' | 'purple'
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200',
    yellow: 'bg-yellow-50 border-yellow-200',
    green: 'bg-green-50 border-green-200',
    purple: 'bg-purple-50 border-purple-200',
  }

  return (
    <div
      className={`rounded-xl border p-6 ${colorClasses[color]} transition-shadow hover:shadow-sm`}
    >
      <div className="flex items-center justify-between">
        <span className="text-3xl">{icon}</span>
        <span className="text-3xl font-bold text-gray-900">{value}</span>
      </div>
      <p className="mt-3 text-sm font-medium text-gray-600">{title}</p>
    </div>
  )
}
